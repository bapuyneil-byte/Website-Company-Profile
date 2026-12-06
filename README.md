# Sistem Informasi Company Profile & Pengelolaan Data Konsumen
## PT. Govasma Solagracya Baba (Laporan KKP — Universitas Pamulang Kampus Serang)

Website sesuai isi laporan KKP: modul **company profile (area publik)** dan modul
**pengelolaan data konsumen (area internal)** dalam satu platform website,
mengikuti tahapan metode **Waterfall**, dengan autentikasi & otorisasi berbasis
role, log aktivitas, serta batas 50 data konsumen sesuai ruang lingkup KKP.

---

## 1. Persyaratan

- **Node.js versi 16 atau lebih baru** (cek dengan perintah `node -v`).
  Unduh gratis di https://nodejs.org
- Tidak perlu instal library tambahan — backend memakai modul bawaan Node.js saja
  (`http`, `fs`, `crypto`, `path`).

## 2. Struktur Proyek

```
kkp-project/
├── package.json
├── backend/
│   ├── server.js      → Server HTTP + seluruh REST API + proteksi akses
│   └── db.js          → "Basis data" (file JSON), hash password scrypt, seed akun
├── data/
│   └── database.json  → Dibuat otomatis saat server pertama kali dijalankan
└── public/            → Frontend
    ├── index.html, profil.html, layanan.html, kegiatan.html, galeri.html, kontak.html
    ├── login.html, dashboard.html, data-konsumen.html
    ├── css/style.css
    ├── js/public.js, js/login.js, js/dashboard.js, js/konsumen.js
    └── img/ (gambar galeri)
```

## 3. Langkah Menjalankan Website

### Langkah 1 — Salin folder
Salin seluruh folder `kkp-project` ke komputer Anda, misalnya ke
`C:\kkp-project` (Windows) atau `~/kkp-project` (Mac/Linux).

### Langkah 2 — Buka terminal / command prompt di folder proyek
- Windows: buka folder di File Explorer → ketik `cmd` di address bar → Enter.
- Mac/Linux: buka Terminal, lalu `cd` ke folder proyek.

### Langkah 3 — Jalankan server
```
node backend/server.js
```
(jika memakai npm: `npm start`)

Muncul pesan:
```
Sistem Informasi PT. Govasma Solagracya Baba berjalan di http://localhost:3000
```

### Langkah 4 — Buka di browser
Alamat website: **http://localhost:3000**
- Halaman publik: Beranda, Profil, Layanan, Kegiatan, Galeri, Kontak
- Halaman internal: tombol **Login Internal** di kanan atas

### Langkah 5 — Masuk modul internal
| Username   | Password      | Role / Hak akses |
|------------|---------------|------------------|
| admin      | admin123      | Admin — kelola konten & data konsumen, lihat log aktivitas |
| marketing  | marketing123  | Marketing — kelola konten (tanpa akses data konsumen) |
| dataadmin  | data123       | User Internal — kelola data konsumen |

### Langkah 6 — Mematikan server
Tekan `Ctrl + C` di terminal tempat server berjalan.

## 4. Fitur

**Area publik (tanpa login):** beranda, profil + visi–misi, layanan, kegiatan,
galeri, kontak. Data konsumen tidak pernah tampil di area publik.

**Area internal (admin & user internal):** dashboard ringkasan (total data,
baru/diperbarui 7 hari), pencarian data konsumen berdasarkan nama/nomor HP,
tambah, ubah, hapus data konsumen; validasi input server-side; batas 50 data;
log aktivitas (admin).

**Keamanan:** password disimpan sebagai hash scrypt + salt (tidak polos),
sesi login berbasis cookie HttpOnly dengan waktu kedaluwarsa 8 jam,
otorisasi per-role (marketing ditolak di API data konsumen, log hanya untuk admin),
semua endpoint `/api/konsumen*` wajib login.

**API utama:**
- `POST /api/login`, `POST /api/logout`, `GET /api/me`
- `GET /api/company-profile`
- `GET/POST /api/konsumen`, `GET/PUT/DELETE /api/konsumen/:id`
- `GET /api/dashboard`, `GET /api/log`

## 5. Data

Data tersimpan pada `data/database.json` (otomatis dibuat). Untuk mengembalikan
ke kondisi awal, matikan server, hapus file `data/database.json`, lalu jalankan
lagi server. Password hash dibuat ulang otomatis oleh seed.
