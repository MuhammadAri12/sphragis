# Mengaktifkan fitur Fase 3

Semua fitur ini **mati** sampai kuncinya diisi. Isi kunci rahasia sendiri di
Vercel → Project `sphragis` → Settings → Environment Variables (Production), lalu deploy ulang.
Jangan tempel kunci rahasia di chat.

## 0. Migrasi database (wajib, urut)

Jalankan di Supabase → SQL Editor, satu per satu:
`0005_work_meta.sql`, `0006_versions_collaborators.sql`, `0007_public_profile.sql`,
`0008_similar_images.sql`, `0009_paid_quota.sql` (folder `web/supabase/migrations/`).

## 1. Login Google

1. Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID → Web application.
2. Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   (lihat persisnya di Supabase → Authentication → Sign In / Providers → Google).
3. Salin Client ID dan Client Secret ke Supabase → Authentication → Providers → Google, lalu Enable.
4. Supabase → Authentication → URL Configuration: pastikan `https://sphragis.ariwzz.site/auth/callback` ada di Redirect URLs.
5. Vercel: `NEXT_PUBLIC_GOOGLE_LOGIN=1`, lalu deploy ulang. Tombol "Continue with Google" muncul di /login.

## 2. Email "karya sudah tercatat" (Resend)

1. Buat akun di resend.com, tambahkan domain `ariwzz.site` (atau subdomain) dan pasang record DNS yang diminta.
2. Buat API key (Sending access).
3. Vercel: `RESEND_API_KEY=<key>`, `EMAIL_FROM=Sphragis <notify@ariwzz.site>`, `SITE_URL=https://sphragis.ariwzz.site`.
   Email dikirim oleh relayer setiap kali karya berstatus "Recorded".

## 3. Deteksi gambar mirip

Tidak perlu akun. Aktif setelah migrasi 0008. Hanya untuk gambar; peringatan bersifat saran,
pengguna tetap boleh mencatat. Gambar lama (sebelum fitur ini) tidak punya sidik jari visual.

## 4. Kuota tambahan berbayar (Midtrans)

1. Daftar di midtrans.com. Mulai dengan **Sandbox**.
2. Dashboard Midtrans → Settings → Access Keys: salin Server Key.
3. Settings → Configuration → Payment Notification URL:
   `https://sphragis.ariwzz.site/api/payment/notify`
4. Vercel:
   - `MIDTRANS_SERVER_KEY=<server key>`
   - `QUOTA_PACKAGE_PRICE_IDR=<harga, mis. 15000>` dan `QUOTA_PACKAGE_WORKS=<jumlah karya, mis. 5>`
   - `MIDTRANS_IS_PRODUCTION` kosongkan untuk sandbox; isi `1` hanya setelah akun Production disetujui.
5. Tombol "Add N works" muncul di My works saat kuota hampir habis.
   Kuota hanya bertambah setelah Midtrans mengonfirmasi pembayaran lunas.
