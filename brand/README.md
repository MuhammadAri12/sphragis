# Sphragis — panduan logo singkat

**Sphragis** (Yunani kuno σφραγίς): segel, cincin stempel. Dalam puisi Yunani kuno, *sphragis* adalah
"tanda tangan" penyair di dalam karyanya, penanda siapa pengarangnya. Itu persis fungsi situs ini.

**Simbol:** cincin stempel dilihat dari atas. Lingkaran tebal (karyamu) dibuka di kanan dan dikunci oleh
satu permata wajik (momen pencatatan). Bentuknya sekaligus sigma kuno (Ϲ), huruf awal nama.

## File

| Folder | Isi |
|---|---|
| `logo/` | Master SVG: simbol (tinta, merah segel, putih, versi kecil), wordmark, lockup horizontal dan bertumpuk |
| `export/` | Varian satu warna, PNG, `favicon.ico`, ikon aplikasi, set ikon web, `site.webmanifest` |
| `board/` | Papan presentasi (`sphragis-board.html`) dan slide PNG |
| `src/` | `build_logo.py` (membangun ulang semua master) dan font Fraunces sumbernya |

Ubah geometri hanya lewat `src/build_logo.py`, lalu jalankan `python brand/src/build_logo.py` dari root repo.

## Warna

| Nama | HEX | RGB | Pakai untuk |
|---|---|---|---|
| Merah segel | `#b3261e` | 179 38 30 | Simbol, aksen, latar ikon aplikasi |
| Tinta | `#16130f` | 22 19 15 | Wordmark, teks |
| Kertas | `#f6f3ec` | 246 243 236 | Latar utama |
| Lilin | `#fff7f2` | 255 247 242 | Simbol di atas merah segel |

Merah segel di atas kertas: kontras 6,0:1 (lolos WCAG AA untuk teks). Versi satu warna (tinta atau putih)
selalu boleh dipakai bila warna tidak tersedia.

## Tipografi

Wordmark: **Fraunces 700**, diubah jadi path (tidak butuh font terpasang). Lisensi SIL OFL, boleh untuk logo.
Teks situs: Fraunces (judul), IBM Plex Sans (isi), IBM Plex Mono (hash).

## Aturan pakai

- **Ruang kosong:** minimal setebal cincin di semua sisi.
- **Ukuran minimum:** simbol 16 px (pakai `sphragis-symbol-small.svg` di bawah 24 px); lockup horizontal 96 px lebar.
- **Latar yang disetujui:** kertas, putih, tinta (pakai versi putih), merah segel (pakai simbol warna lilin).
- **Jangan:** memutar simbol, mengganti wajik dengan bentuk lain, menambah bayangan atau gradasi, meregangkan,
  mengubah jarak simbol dan nama, atau menaruh simbol merah di atas foto yang ramai.

## Catatan terbuka

- Belum ada pengecekan merek dagang. Lakukan pencarian di PDKI (DJKI) dan basis data merek internasional
  sebelum peluncuran.
