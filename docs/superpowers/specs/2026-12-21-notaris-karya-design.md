# Notaris Karya — Desain

Tanggal: 2026-12-21
Status: disetujui (pendekatan B)

## Maksud dan alasan

Notaris karya pribadi untuk desainer dan penulis. Pengguna mencatat sidik digital (hash) karyanya beserta waktu,
sehingga kalau karyanya dijiplak, ada bukti bahwa file itu sudah ada lebih dulu. Bukti dicatat di blockchain publik
agar tetap ada dan bisa diperiksa siapa saja, **walaupun website ini suatu hari tutup**.

## Tujuan

- Mencatat karya semudah drag-and-drop, tanpa perlu wallet atau kripto.
- Bukti dapat diverifikasi langsung ke blockchain, tanpa harus memercayai server kita.
- Sertifikat yang bisa ditunjukkan ke klien, platform, atau pihak hukum.

## Bukan tujuan (versi 1)

- Deteksi jiplakan otomatis (perceptual hash, monitoring internet).
- Menyimpan file asli karya.
- NFT sertifikat soulbound (masuk fase 2).
- Pengganti pencatatan ciptaan di DJKI. Layanan ini pelengkap, dan halaman situs menyatakannya dengan jujur.

## Anti-tujuan (gagal walau secara teknis jalan)

- Pengguna non-kripto berhenti karena diminta memasang wallet atau membeli token.
- Data pribadi (nama, judul karya) tertulis permanen di blockchain.
- Bukti hanya bisa diperiksa lewat server kita, sehingga ikut hilang kalau situs mati.

## Pendekatan yang dipertimbangkan

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| A. Pengguna memakai wallet sendiri dan membayar gas | Paling terdesentralisasi; bukti terikat ke alamat pengguna | Sebagian besar desainer/penulis tidak punya wallet, sehingga banyak yang berhenti di awal |
| **B. Situs membayar gas (relayer), login email; wallet opsional** | Mulus untuk orang awam; biaya di L2 sangat kecil | Server memegang kunci relayer dan menanggung biaya gas |
| C. Hanya OpenTimestamps (anchor ke Bitcoin) | Gratis | Konfirmasi butuh berjam-jam; tidak ada kontrak yang bisa dibaca langsung dari web |

**Dipilih: B**, karena pasar utamanya bukan orang kripto. Pengguna yang punya wallet tetap bisa mencatat langsung ke kontrak.

## Alur pengguna

1. **Catat karya.** Pengguna login dengan email, menyeret file ke halaman, lalu mengisi judul (opsional). Hash SHA-256
   dihitung **di browser**; file tidak di-upload. Status awal: "Menunggu dicatat".
2. **Pencatatan.** Server mengumpulkan hash yang menunggu, lalu setiap beberapa menit mengirim satu transaksi
   `registerBatch` ke kontrak. Status berubah jadi "Tercatat" lengkap dengan hash transaksi dan nomor blok.
3. **Sertifikat.** PDF berisi nama pemilik, judul, hash, waktu blok (WIB dan UTC), jaringan, alamat kontrak,
   hash transaksi, dan QR code ke halaman verifikasi.
4. **Verifikasi (publik, tanpa login).** Siapa saja menaruh file atau menempel hash. Browser membaca kontrak
   **langsung lewat RPC publik** dan menampilkan waktu pencatatan, atau "belum pernah tercatat".
5. **Dashboard.** Daftar karya milik pengguna: judul, hash, status, link explorer, unduh sertifikat.
6. **Jalur wallet (opsional).** Pengguna dengan MetaMask bisa memanggil `register` sendiri; pencatat yang tersimpan
   adalah alamat wallet mereka.

## Smart contract `KaryaRegistry`

- `mapping(bytes32 hash => Record)`; `Record { uint64 timestamp; address registrant; bytes32 ownerRef; }`
- `ownerRef` = hash dari ID pengguna + salt rahasia server. Ini mengikat karya ke akun tanpa membuka identitas di chain.
- `register(bytes32 hash, bytes32 ownerRef)`: terbuka untuk siapa saja (jalur wallet).
- `registerBatch(bytes32[] hashes, bytes32[] ownerRefs)`: hanya relayer (role dari OpenZeppelin `AccessControl`).
- Hash yang sudah tercatat **tidak ditimpa**: pencatatan pertama yang menang, dan event tetap dipancarkan sebagai
  `AlreadyRegistered` agar batch tidak gagal seluruhnya.
- `get(bytes32 hash) view returns (Record)` untuk verifikasi.
- Event `Registered(hash, registrant, ownerRef, timestamp)`.
- Tidak upgradeable: kontrak yang tidak bisa diubah justru memperkuat nilai buktinya.

## Keputusan teknis (keputusan saya, bisa dikoreksi)

- **Jaringan:** Base Sepolia (testnet) untuk pengembangan, lalu Base mainnet untuk produksi. Biaya per hash di Base
  sangat kecil, dan alat EVM-nya sama dengan proyek NFT kartu nama.
- **Kontrak:** Hardhat + OpenZeppelin, mengikuti pola proyek `nft-kartu-nama`.
- **Frontend + API:** Next.js di Vercel (halaman dan serverless function dalam satu proyek).
- **Auth + database:** Supabase (login email magic link + Postgres) untuk akun, judul karya, dan status antrean.
- **Relayer:** Vercel Cron memanggil endpoint batch setiap 5 menit; kunci privat relayer disimpan di environment variable Vercel.
- **Baca chain:** `viem` di browser untuk verifikasi; wagmi untuk jalur wallet.
- **Sertifikat:** PDF dibuat di browser (`pdf-lib`) dari data yang sudah tercatat di chain.
- **Lokasi proyek:** `F:\WEB3\notaris-karya`, repo git tersendiri.

## Batasan yang harus disampaikan di situs

- Hash membuktikan file sudah ada pada waktu tertentu, bukan otomatis membuktikan siapa penciptanya.
- Perubahan satu byte pada file menghasilkan hash berbeda; pengguna harus menyimpan file asli yang persis sama.
- Disarankan mencatat setiap versi (draf hingga final) sebagai jejak proses kreatif.

## Fase berikutnya (di luar versi 1)

- NFT sertifikat soulbound (ERC-721 non-transferable) untuk pengguna wallet.
- Versioning/proyek yang mengelompokkan draf.
- Perceptual hash dan pencarian kemiripan.
- Paket berbayar dan API.

## Diserahkan ke pembangun

Struktur folder, desain visual, ukuran batch maksimum, penanganan relayer kehabisan saldo (minimal: notifikasi dan
antrean tetap tersimpan), serta teks halaman.
