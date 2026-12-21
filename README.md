<p><img src="brand/logo/sphragis-horizontal.svg" alt="Sphragis" width="280"></p>

# Sphragis

*Sphragis* (Yunani kuno: segel) adalah notaris karya pribadi untuk desainer, penulis, dan programmer. Sidik digital (SHA-256) sebuah file dicatat ke
kontrak `KaryaRegistry` di blockchain Base beserta waktu bloknya. Kalau karyamu dijiplak, siapa pun bisa memeriksa
bahwa file aslimu sudah ada lebih dulu, bahkan kalau situs ini suatu hari tutup.

- **Catat lewat akun** (login email, gratis): hash masuk antrean, lalu relayer situs mencatatnya dalam satu transaksi batch.
- **Catat lewat wallet** (MetaMask, dsb.): tanpa akun, pengguna membayar gas sendiri.
- **Verifikasi publik**: browser membaca kontrak langsung lewat RPC publik.
- **Sertifikat PDF** dengan QR ke halaman verifikasi.

Desain: [`docs/superpowers/specs/2026-12-21-notaris-karya-design.md`](docs/superpowers/specs/2026-12-21-notaris-karya-design.md)

## Struktur

```
contracts/   Hardhat: KaryaRegistry.sol, tes, skrip deploy
web/         Next.js 16: halaman, API, relayer, tes (Vitest)
```

## Menjalankan di komputer sendiri

Butuh Node.js 22 atau lebih baru.

```powershell
cd contracts; npm install; npx hardhat test
```

```powershell
cd web; npm install; npm test
```

Uji coba lokal penuh (tiga terminal):

```powershell
cd contracts; npx hardhat node
```

```powershell
cd contracts; npm run deploy:local; npx hardhat run scripts/seed-local.js --network localhost
```

```powershell
cd web; npm run dev
```

Buka http://localhost:3000/verify. File berisi teks `abc` akan tampil "Recorded". Tanpa Supabase, halaman
verifikasi dan tab wallet tetap jalan; login dan dashboard menampilkan pesan "Login belum aktif".

## Menyiapkan layanan (dilakukan pemilik proyek)

1. **Wallet testnet.** Buat dua wallet baru khusus testnet: *deployer* dan *relayer*. Isi keduanya dengan ETH
   Base Sepolia dari faucet. Jangan pakai wallet yang berisi aset sungguhan.
2. **Deploy kontrak.** Salin `contracts/.env.example` ke `contracts/.env`, isi `DEPLOYER_PRIVATE_KEY` dan
   `RELAYER_ADDRESS`, lalu jalankan `npm run deploy:baseSepolia`. Skrip menulis alamat dan ABI ke
   `web/lib/contract.generated.ts`; commit file itu.
3. **Supabase.** Buat proyek gratis, aktifkan login Email (magic link), dan tambahkan URL situs ke
   *Authentication → URL Configuration*. Jalankan `web/supabase/migrations/0001_works.sql` lalu `0002_claim_batch.sql`
   di SQL Editor.

   **Wajib sebelum dibuka untuk umum: pasang SMTP sendiri.** Email bawaan Supabase hanya mengirim 2 email per jam
   dan hanya ke anggota tim proyekmu, jadi orang lain tidak akan menerima tautan login. Caranya:
   1. Buat akun di layanan email yang punya paket gratis (misalnya Resend atau Brevo), lalu verifikasi domain
      pengirimmu di sana. Siapkan juga host, port, username, dan password SMTP-nya.
   2. Di Supabase buka *Authentication → Emails → SMTP Settings*, aktifkan *Custom SMTP*, lalu isi data dari
      langkah 1 beserta alamat pengirim (misalnya `no-reply@domainmu.id`).
   3. Buka *Authentication → Rate Limits* dan naikkan batas email per jam sesuai kuota layanan emailmu
      (setelah SMTP aktif, nilai awalnya sekitar 30 per jam).
   4. Coba login dengan email yang bukan anggota tim proyek untuk memastikan tautannya sampai.

   Catatan: proyek Supabase gratis **dijeda otomatis setelah 1 minggu tanpa aktivitas**. Kalau situs sepi,
   nyalakan lagi dari dashboard, atau pakai paket berbayar untuk situs yang sudah dipakai serius.
4. **Env web.** Salin `web/.env.example` ke `web/.env.local` dan isi semuanya. `OWNER_REF_SALT` dan `CRON_SECRET`
   berupa string acak panjang. Jangan mengganti `OWNER_REF_SALT` setelah ada data produksi.
5. **Vercel.** Impor repo dengan *Root Directory* `web`, isi env yang sama di dashboard Vercel, lalu deploy.

### Catatan cron

`web/vercel.json` menjadwalkan relayer setiap 5 menit. **Paket Vercel Hobby (gratis) hanya mengizinkan cron sekali
sehari.** Pilihannya: paket Pro, atau pemicu eksternal (misalnya GitHub Actions terjadwal) yang memanggil
`GET /api/cron/anchor` dengan header `Authorization: Bearer <CRON_SECRET>`.

### Pindah ke mainnet

Ulangi langkah 2 dengan `npm run deploy:base` dan wallet mainnet yang berisi sedikit ETH di Base, lalu ubah
`NEXT_PUBLIC_CHAIN_ID` menjadi `8453`. Kontrak tidak bisa di-upgrade, dan memang disengaja begitu.

## Batasan

- Hash membuktikan file sudah ada pada waktu tertentu, bukan otomatis membuktikan siapa penciptanya.
- Perubahan satu byte menghasilkan hash berbeda, jadi simpan file asli yang persis sama.
- Layanan ini pelengkap, bukan pengganti, pendaftaran hak cipta resmi di negara mana pun.

## Logo

Master logo, ikon, warna, dan aturan pakai ada di [`brand/`](brand/README.md).

## Keamanan repo

Repo ini punya penjaga rahasia di `.githooks/`. Penjaga ini menolak commit atau push yang membawa file `.env`, kunci
privat, kunci Supabase `service_role`/`sb_secret_`, token GitHub, atau baris seperti `PRIVATE_KEY=...`. Aktifkan
sekali setelah clone:

```sh
git config core.hooksPath .githooks
```

Simpan semua nilai rahasia di `web/.env.local` dan `contracts/.env` (keduanya diabaikan git). Dependabot aktif di
GitHub untuk memberi tahu paket yang punya celah keamanan.
