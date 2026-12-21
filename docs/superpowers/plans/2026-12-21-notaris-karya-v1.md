# Notaris Karya v1 — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Situs tempat desainer/penulis mencatat hash karyanya ke kontrak `KaryaRegistry` di Base, dengan gas dibayar situs, verifikasi publik langsung ke chain, dan sertifikat PDF.

**Architecture:** Satu repo dengan dua bagian: `contracts/` (Hardhat, kontrak + deploy) dan `web/` (Next.js App Router di Vercel). Browser menghitung hash dan membaca chain lewat viem; API Next.js menyimpan antrean di Supabase; Vercel Cron memanggil relayer yang mengirim `registerBatch`.

**Tech Stack:** Solidity ^0.8.24, Hardhat 2 + `@nomicfoundation/hardhat-toolbox`, OpenZeppelin 5 (`AccessControl`), Next.js 15 (TypeScript), viem 2, wagmi 2, Supabase (`@supabase/ssr`, Postgres), `hash-wasm`, `pdf-lib`, `qrcode`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-notaris-karya-design.md`

## Global Constraints

- Jaringan dev: Base Sepolia (chainId 84532). Produksi: Base (chainId 8453). Dipilih lewat env `NEXT_PUBLIC_CHAIN_ID`.
- File karya **tidak pernah** dikirim ke server; hanya hash.
- Di chain hanya ada `hash`, `registrant`, `ownerRef`, `timestamp`. Nama/judul/email tidak pernah masuk ke transaksi.
- `ownerRef = keccak256(utf8(userId + ":" + OWNER_REF_SALT))`, dengan `OWNER_REF_SALT` sebagai env rahasia server.
- Format hash di seluruh kode: string `0x` + 64 hex huruf kecil (`Hex`). Input pengguna dinormalisasi ke format ini.
- Pencatatan pertama menang; kontrak tidak pernah menimpa record.
- Kontrak tidak upgradeable.
- Waktu ditampilkan dalam WIB (`Asia/Jakarta`) dan UTC, diambil dari `timestamp` blok, bukan jam server.
- Ukuran batch maksimum: 200 hash per transaksi.
- Teks UI berbahasa Indonesia. Halaman utama dan verifikasi memuat tiga batasan dari spec (bagian "Batasan yang harus disampaikan di situs").
- Secret (`RELAYER_PRIVATE_KEY`, `OWNER_REF_SALT`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`) hanya di env server, tidak pernah berawalan `NEXT_PUBLIC_`, dan `.env*` masuk `.gitignore`.

## Review Focus

1. **File yang sama dicatat dua akun berbeda.** Akun kedua harus melihat "Sudah tercatat sejak <waktu> oleh pihak lain", bukan klaim sukses palsu. → Tes di Task 5 (`POST /api/works` dengan hash yang sudah ada di chain) dan Task 6 (status `duplicate` setelah batch).
2. **Cron berjalan tumpang-tindih atau transaksi timeout,** sehingga hash yang sama dikirim dua kali atau tertahan di `submitting` selamanya. → Tes di Task 6 (klaim atomik + pemulihan `submitting` lebih dari 15 menit).
3. **File besar (ratusan MB) di browser.** Hashing tidak boleh memuat seluruh file ke memori sekaligus. → Tes di Task 3 (hash per potongan sama dengan hash utuh).
4. **Hash yang ditempel dengan huruf besar, tanpa `0x`, atau dengan spasi.** Harus tetap diterima; yang bukan 64 hex harus ditolak dengan pesan jelas. → Tes di Task 3 (`normalizeHash`).
5. **Saldo relayer habis.** Antrean tetap `pending` (tidak `failed`), dan endpoint cron mengembalikan error yang terlihat di log. → Tes di Task 6.

---

## Struktur file

```
notaris-karya/
  contracts/
    contracts/KaryaRegistry.sol
    test/KaryaRegistry.test.js
    scripts/deploy.js            # deploy + tulis ABI & alamat ke web/lib/contract.generated.ts
    hardhat.config.js
    package.json
  web/
    app/page.tsx                 # landing + batasan
    app/catat/page.tsx           # catat karya (login wajib)
    app/verifikasi/page.tsx      # verifikasi publik
    app/dashboard/page.tsx
    app/login/page.tsx
    app/api/works/route.ts       # POST: masukkan ke antrean
    app/api/cron/anchor/route.ts # GET: dipanggil Vercel Cron
    lib/hash.ts                  # hashFile, normalizeHash
    lib/chain.ts                 # publicClient, lookupHash
    lib/ownerRef.ts
    lib/relayer.ts               # claimBatch, anchorBatch, reconcile
    lib/certificate.ts           # buildCertificate
    lib/wallet.ts                # konfigurasi wagmi + registerWithWallet
    lib/contract.generated.ts    # dibuat oleh deploy.js
    lib/supabase/{server,client,admin}.ts
    supabase/migrations/0001_works.sql
    tests/*.test.ts
    vercel.json
  .gitignore
  README.md
```

---

### Task 1: Kontrak `KaryaRegistry`

**Files:**
- Create: `contracts/contracts/KaryaRegistry.sol`, `contracts/test/KaryaRegistry.test.js`, `contracts/hardhat.config.js`, `contracts/package.json`, `.gitignore`

**Interfaces:**
- Produces:
  - `struct Record { uint64 timestamp; address registrant; bytes32 ownerRef; }`
  - `bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE")`
  - `constructor(address admin, address relayer)`: memberi `DEFAULT_ADMIN_ROLE` ke admin, `RELAYER_ROLE` ke relayer
  - `function register(bytes32 hash, bytes32 ownerRef) external` (revert `AlreadyRegisteredError(hash)` bila sudah ada; revert `ZeroHash()` bila hash = 0)
  - `function registerBatch(bytes32[] calldata hashes, bytes32[] calldata ownerRefs) external onlyRole(RELAYER_ROLE)` (revert `LengthMismatch()`; hash yang sudah ada atau nol dilewati dengan event `AlreadyRegistered(hash)`)
  - `function get(bytes32 hash) external view returns (Record memory)`: timestamp 0 berarti belum tercatat
  - `event Registered(bytes32 indexed hash, address indexed registrant, bytes32 indexed ownerRef, uint64 timestamp)`
  - `event AlreadyRegistered(bytes32 indexed hash)`

- [ ] **Step 1:** `git init` di `notaris-karya/`. Buat `.gitignore` (`node_modules`, `.env*`, `!.env.example`, `artifacts`, `cache`, `.next`, `.vercel`). Buat `contracts/package.json` dan `hardhat.config.js` seperti di proyek `nft-kartu-nama`, ditambah network `baseSepolia` (`https://sepolia.base.org`, chainId 84532) dan `base` (chainId 8453) dari env `DEPLOYER_PRIVATE_KEY`.
- [ ] **Step 2: Tulis tes yang gagal** di `KaryaRegistry.test.js`:
  - `register mencatat timestamp blok, msg.sender, dan ownerRef`: `get(h)` sama dengan `{timestamp: block.timestamp, registrant: user, ownerRef: r}`; event `Registered` dipancarkan.
  - `register kedua kali revert AlreadyRegisteredError dan record lama tetap`.
  - `register hash nol revert ZeroHash`.
  - `registerBatch oleh non-relayer revert` (`AccessControlUnauthorizedAccount`).
  - `registerBatch mencatat semua hash baru dan melewati yang sudah ada`: batch `[h1, h2]` dengan h1 sudah dicatat user lain → h1 tetap milik user lain, h2 milik relayer, event `AlreadyRegistered(h1)`.
  - `registerBatch dengan panjang array berbeda revert LengthMismatch`.
  - `get hash yang belum ada mengembalikan timestamp 0`.
- [ ] **Step 3:** Jalankan `npx hardhat test` di `contracts/`. Expected: FAIL (kontrak belum ada).
- [ ] **Step 4:** Implementasikan `KaryaRegistry.sol` sesuai Interfaces.
- [ ] **Step 5:** Jalankan `npx hardhat test`. Expected: 7 passing.
- [ ] **Step 6:** Commit `feat(contracts): KaryaRegistry dengan register dan registerBatch`.

### Task 2: Deploy ke Base Sepolia + ekspor ABI

**Files:**
- Create: `contracts/scripts/deploy.js`, `contracts/.env.example`, `web/lib/contract.generated.ts` (output)

**Interfaces:**
- Consumes: kontrak dari Task 1.
- Produces: `web/lib/contract.generated.ts` mengekspor `export const KARYA_REGISTRY = { address: "0x…" as const, chainId: number, deployBlock: bigint, abi: [...] as const }`.

- [ ] **Step 1:** Tulis `deploy.js`: deploy dengan `admin = deployer`, `relayer = env RELAYER_ADDRESS`, tunggu 2 konfirmasi, lalu tulis `contract.generated.ts` (ABI dari artifact). Tambah script npm `deploy:local` dan `deploy:baseSepolia`.
- [ ] **Step 2:** Jalankan `npx hardhat node` lalu `npm run deploy:local`. Expected: file generated berisi alamat dan `chainId: 31337`.
- [ ] **Step 3:** Isi `.env` (DEPLOYER_PRIVATE_KEY, RELAYER_ADDRESS) dengan wallet testnet yang punya ETH Base Sepolia, lalu `npm run deploy:baseSepolia`. Expected: alamat kontrak terlihat di sepolia.basescan.org. *(Butuh pengguna: wallet testnet dan faucet.)*
- [ ] **Step 4:** Commit `feat(contracts): skrip deploy dan ekspor ABI`.

### Task 3: Scaffold web + hashing

**Files:**
- Create: `web/` (Next.js, TypeScript, App Router), `web/lib/hash.ts`, `web/tests/hash.test.ts`, `web/vitest.config.ts`

**Interfaces:**
- Produces:
  - `type Hex32 = \`0x${string}\``
  - `hashFile(file: Blob, onProgress?: (fraction: number) => void): Promise<Hex32>`: SHA-256 per potongan 8 MB lewat `createSHA256()` dari `hash-wasm`
  - `normalizeHash(input: string): Hex32`: trim, hapus spasi, tambahkan `0x` bila belum ada, ubah ke huruf kecil; lempar `Error("Hash harus 64 karakter heksadesimal")` bila tidak valid

- [ ] **Step 1:** `npx create-next-app@latest web --ts --app --eslint --no-tailwind --src-dir=false`; pasang `viem wagmi @tanstack/react-query hash-wasm pdf-lib qrcode @supabase/ssr @supabase/supabase-js` dan dev `vitest`. Tambah script `"test": "vitest run"`.
- [ ] **Step 2: Tulis tes yang gagal:**
  - `hashFile("abc") = 0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`
  - `hashFile untuk Blob 20 MB acak sama dengan crypto.subtle.digest atas buffer utuh` (Review Focus 3), dan `onProgress` dipanggil terakhir dengan nilai 1
  - `normalizeHash("  BA7816BF…015AD ")` mengembalikan bentuk `0x` huruf kecil; input `"0xBA78…"` juga diterima (Review Focus 4)
  - `normalizeHash("xyz")` dan string 63 hex melempar pesan di atas
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4:** Implementasikan `lib/hash.ts`.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat(web): scaffold Next.js dan hashing file`.

### Task 4: Verifikasi publik

**Files:**
- Create: `web/lib/chain.ts`, `web/app/verifikasi/page.tsx`, `web/lib/format.ts`, `web/tests/chain.test.ts`, `web/tests/format.test.ts`

**Interfaces:**
- Consumes: `KARYA_REGISTRY` (Task 2), `hashFile`, `normalizeHash` (Task 3).
- Produces:
  - `publicClient` (viem, chain dari `NEXT_PUBLIC_CHAIN_ID`, RPC dari `NEXT_PUBLIC_RPC_URL`, fallback RPC publik)
  - `type ChainRecord = { hash: Hex32; timestamp: number; registrant: \`0x${string}\`; ownerRef: Hex32 }`
  - `lookupHash(hash: Hex32, client?: PublicClient): Promise<ChainRecord | null>`: null bila timestamp 0
  - `formatWaktu(unixSeconds: number): { wib: string; utc: string }`, contoh `1766300000` → `{ wib: "21 Des 2025 13.53.20 WIB", utc: "21 Des 2025 06.53.20 UTC" }`

- [ ] **Step 1: Tulis tes yang gagal:** `lookupHash` terhadap Hardhat node lokal (`globalSetup` Vitest menjalankan node + deploy): hash yang dicatat → record benar; hash acak → `null`. Lalu tes `formatWaktu` dengan nilai di atas.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementasikan `chain.ts` dan `format.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Buat halaman `/verifikasi`: area drop file atau kolom tempel hash; hasilnya "Tercatat sejak <WIB> (<UTC>)" + pencatat + link explorer, atau "Belum pernah tercatat". Tampilkan tiga batasan dari spec. Tidak perlu login. Uji manual di `npm run dev` dengan hash dari Step 1.
- [ ] **Step 6:** Commit `feat(web): halaman verifikasi publik`.

### Task 5: Akun, database, dan antrean pencatatan

**Files:**
- Create: `web/supabase/migrations/0001_works.sql`, `web/lib/supabase/{server,client,admin}.ts`, `web/lib/ownerRef.ts`, `web/app/login/page.tsx`, `web/app/auth/callback/route.ts`, `web/app/api/works/route.ts`, `web/app/catat/page.tsx`, `web/middleware.ts`, `web/tests/works-api.test.ts`, `web/tests/ownerRef.test.ts`

**Interfaces:**
- Consumes: `normalizeHash`, `lookupHash`.
- Produces:
  - Tabel `works`: `id uuid pk`, `user_id uuid → auth.users`, `title text null`, `hash text not null`, `status text check in ('pending','submitting','anchored','duplicate','failed') default 'pending'`, `tx_hash text`, `block_number bigint`, `block_time timestamptz`, `registrant text`, `error text`, `claimed_at timestamptz`, `created_at timestamptz default now()`, `unique(user_id, hash)`. RLS: pengguna hanya bisa `select` baris miliknya; insert/update hanya lewat service role.
  - `ownerRefFor(userId: string, salt = process.env.OWNER_REF_SALT!): Hex32`
  - `POST /api/works` body `{ hash: string, title?: string }` →
    - `201 { id, status: "pending" }`
    - `409 { code: "ALREADY_ON_CHAIN", record: ChainRecord, mine: boolean }` bila hash sudah ada di chain (`mine` = `record.ownerRef === ownerRefFor(user.id)`)
    - `409 { code: "ALREADY_QUEUED", id }` bila pengguna sudah punya baris dengan hash itu
    - `400` bila hash tidak valid, `401` bila belum login

- [ ] **Step 1: Tulis tes yang gagal:**
  - `ownerRefFor("u1", "s")` sama dengan `keccak256(toBytes("u1:s"))` dan berbeda untuk salt lain.
  - Route handler, dengan Supabase dan `lookupHash` di-mock: tanpa sesi → 401; hash `"xyz"` → 400; hash baru → 201 dan insert dipanggil dengan hash ternormalisasi; hash yang `lookupHash`-nya mengembalikan record milik ownerRef lain → 409 `ALREADY_ON_CHAIN` dengan `mine: false` (Review Focus 1); insert yang melanggar unique (`23505`) → 409 `ALREADY_QUEUED`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Tulis migrasi dan terapkan ke proyek Supabase (`supabase db push` atau SQL editor). *(Butuh pengguna: proyek Supabase gratis dengan email magic link aktif.)*
- [ ] **Step 4:** Implementasikan klien Supabase, `ownerRef.ts`, dan route `POST /api/works`.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Buat `/login` (magic link), callback, `middleware.ts` yang melindungi `/catat` dan `/dashboard`, serta halaman `/catat` (drop file → `hashFile` dengan progress → judul opsional → kirim). Untuk respons 409 `ALREADY_ON_CHAIN` dengan `mine: false`, tampilkan "Sudah tercatat sejak <WIB> oleh pihak lain". Uji manual alur login → catat.
- [ ] **Step 7:** Commit `feat(web): login, tabel works, dan antrean pencatatan`.

### Task 6: Relayer dan cron

**Files:**
- Create: `web/lib/relayer.ts`, `web/app/api/cron/anchor/route.ts`, `web/vercel.json`, `web/tests/relayer.test.ts`
- Modify: `web/supabase/migrations/` (tambah `0002_claim_batch.sql`)

**Interfaces:**
- Consumes: `KARYA_REGISTRY`, `ownerRefFor`, `lookupHash`, tabel `works`.
- Produces:
  - Fungsi SQL `claim_batch(max int) returns setof works`: dalam satu transaksi, kembalikan baris `pending` ke `pending` bila `submitting` dengan `claimed_at < now() - interval '15 minutes'`, lalu pilih hingga `max` baris `pending` terlama (`for update skip locked`), set `status='submitting', claimed_at=now()`, dan kembalikan
  - `anchorBatch(deps: { db, walletClient, publicClient, maxBatch?: number }): Promise<{ submitted: number; anchored: number; duplicate: number; txHash?: Hex32 }>`
  - `GET /api/cron/anchor`: wajib header `Authorization: Bearer ${CRON_SECRET}` (401 bila salah); memanggil `anchorBatch`; 200 dengan ringkasan, 500 dengan `{ error }` bila gagal
  - `vercel.json`: `{"crons":[{"path":"/api/cron/anchor","schedule":"*/5 * * * *"}]}`

Alur `anchorBatch`: `claim_batch(200)` → kosong? return 0 → hitung `ownerRefs` per user → `registerBatch` → tunggu receipt → untuk tiap hash, `lookupHash`: bila `ownerRef` cocok, update `anchored` + tx/blok/waktu/registrant; bila tidak, `duplicate` + data record yang ada. Bila gagal **sebelum** transaksi terkirim (misalnya saldo kurang atau RPC mati), kembalikan baris ke `pending`, simpan `error`, lalu lempar. Bila gagal **setelah** tx hash didapat, biarkan `submitting` (pemulihan 15 menit + `lookupHash` akan merekonsiliasi).

- [ ] **Step 1: Tulis tes yang gagal** (Hardhat node lokal + db in-memory palsu yang mengimplementasikan `claimBatch`/`update`):
  - `3 hash pending → 1 transaksi, ketiganya anchored dengan block_time dari blok`.
  - `hash yang sudah dicatat wallet lain → duplicate, record lama tidak berubah` (Review Focus 1).
  - `dua anchorBatch paralel tidak mengirim hash yang sama dua kali` (claim atomik; Review Focus 2).
  - `baris submitting berumur > 15 menit dan sudah ada di chain → anchored tanpa transaksi baru` (Review Focus 2).
  - `walletClient yang melempar "insufficient funds" → baris kembali pending dengan error terisi, fungsi melempar` (Review Focus 5).
  - `250 pending → transaksi pertama berisi 200`.
  - Route: tanpa/dengan bearer yang salah → 401.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Tulis `0002_claim_batch.sql` lalu terapkan.
- [ ] **Step 4:** Implementasikan `relayer.ts` dan route cron.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat(web): relayer batch dan cron Vercel`.

### Task 7: Dashboard dan sertifikat PDF

**Files:**
- Create: `web/lib/certificate.ts`, `web/app/dashboard/page.tsx`, `web/tests/certificate.test.ts`

**Interfaces:**
- Consumes: `formatWaktu`, `KARYA_REGISTRY`, baris `works`.
- Produces: `buildCertificate(input: { ownerName: string; title: string | null; hash: Hex32; blockTime: number; blockNumber: bigint; txHash: Hex32; chainName: string; contractAddress: string; verifyUrl: string }): Promise<Uint8Array>`. PDF A4 satu halaman, memuat seluruh field + waktu WIB dan UTC + QR ke `verifyUrl` (`/verifikasi?hash=<hash>`) + satu kalimat batasan "Sertifikat ini membuktikan file dengan hash di atas sudah ada pada waktu tersebut."

- [ ] **Step 1: Tulis tes yang gagal:** PDF yang dihasilkan diawali `%PDF`; teks yang diekstrak (`pdf-lib` tidak mengekstrak, jadi simpan field ke metadata `Subject`/`Keywords` dan cek dari sana) memuat hash, tx hash, dan string WIB; judul `null` ditampilkan "Tanpa judul".
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementasikan `certificate.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Buat `/dashboard`: tabel judul, hash (disingkat, bisa disalin), status (Menunggu / Tercatat / Sudah dicatat pihak lain / Gagal), link explorer, dan tombol "Unduh sertifikat" untuk status `anchored`. `/verifikasi` membaca `?hash=` untuk langsung memeriksa. Uji manual.
- [ ] **Step 6:** Commit `feat(web): dashboard dan sertifikat PDF`.

### Task 8: Jalur wallet (opsional)

**Files:**
- Create: `web/lib/wallet.ts`, `web/app/providers.tsx`
- Modify: `web/app/catat/page.tsx`, `web/app/layout.tsx`

**Interfaces:**
- Consumes: `KARYA_REGISTRY`, `hashFile`, `lookupHash`.
- Produces: `registerWithWallet(hash: Hex32): Promise<Hex32 /* txHash */>`, yang memanggil `register(hash, 0x0…0)` lewat wagmi `writeContract` dan menunggu receipt.

- [ ] **Step 1:** Konfigurasi wagmi (connector `injected`) di `providers.tsx`.
- [ ] **Step 2:** Di `/catat`, tambahkan tab "Pakai wallet saya" yang tidak butuh login: hash → cek `lookupHash` dulu (bila sudah ada, tampilkan pesan yang sama seperti Task 5) → `registerWithWallet` → tampilkan hasil + tombol sertifikat (nama pemilik = alamat wallet).
- [ ] **Step 3:** Uji manual dengan MetaMask di Base Sepolia: transaksi sukses dan `/verifikasi` menampilkan alamat wallet sebagai pencatat; mencatat hash yang sama lagi langsung memunculkan "sudah tercatat" tanpa membuka MetaMask.
- [ ] **Step 4:** Commit `feat(web): pencatatan langsung lewat wallet`.

### Task 9: Halaman utama dan deploy

**Files:**
- Create/Modify: `web/app/page.tsx`, `web/app/layout.tsx`, `README.md`, `web/.env.example`

- [ ] **Step 1:** Halaman utama: apa layanan ini, tiga langkah (Catat → Tercatat di blockchain → Verifikasi), tiga batasan dari spec, catatan bahwa ini pelengkap pencatatan DJKI, dan tombol ke `/catat` serta `/verifikasi`.
- [ ] **Step 2:** `README.md`: cara menjalankan lokal, daftar env, dan cara deploy.
- [ ] **Step 3:** `npm run build` di `web/` → sukses tanpa error tipe. `npx hardhat test` dan `npm test` → semua PASS.
- [ ] **Step 4:** Deploy ke Vercel (root `web/`), isi env di dashboard Vercel, dan pastikan cron terdaftar. *(Butuh pengguna: akun Vercel; mengisi secret dilakukan pengguna.)* Uji ujung-ke-ujung di URL preview: login → catat → tunggu ≤ 5 menit → Tercatat → unduh sertifikat → verifikasi dari jendela incognito.
- [ ] **Step 5:** Commit `docs: halaman utama, README, dan konfigurasi deploy`.
