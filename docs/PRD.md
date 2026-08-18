# Product Requirements Document (PRD)

## Aplikasi Iuran Pengelolaan Lingkungan (IPL) — Paniisan

| | |
|---|---|
| **Versi** | 1.0.0 |
| **Status** | Draft |
| **Tanggal** | 17 Agustus 2026 |
| **Tim** | Paniisan |

---

## 1. Ringkasan Eksekutif

### 1.1 Latar Belakang

Pengelolaan iuran lingkungan di Perumahan Paniisan saat ini masih dilakukan secara manual. Warga membagikan foto bukti transfer melalui WhatsApp grup kepada pengurus, yang kemudian mencatat setiap pemasukan ke dalam buku catatan fisik. Proses ini rentan terhadap kesalahan pencatatan, sulit diaudit, dan tidak transparan bagi warga.

### 1.2 Solusi yang Diusulkan

Membangun aplikasi web **Paniisan IPL** yang memungkinkan warga melaporkan pembayaran iuran secara digital. Sistem dilengkapi OCR untuk mengekstraksi data dari bukti transfer, alur validasi oleh pengurus, dan pelaporan keuangan yang dapat diunduh.

### 1.3 Tujuan Bisnis

- Mengurangi beban kerja pengurus dalam mencatat dan memverifikasi iuran.
- Meningkatkan transparansi dan akuntabilitas pengelolaan keuangan lingkungan.
- Memberikan kemudahan bagi warga untuk melaporkan dan memantau riwayat pembayaran mereka.
- Menciptakan basis data pembayaran yang dapat diaudit dan dilaporkan setiap saat.

---

## 2. Pengguna & Peran

### 2.1 Definisi Peran

| Peran | Deskripsi |
|---|---|
| **Administrator** | Level tertinggi. Memiliki semua akses Officer ditambah kemampuan mengelola akun pengguna, mengubah peran, dan menonaktifkan akun. |
| **Officer (Pengurus)** | Menerima dan memvalidasi laporan pembayaran iuran, melihat seluruh riwayat transaksi, serta mengunduh laporan keuangan. |
| **User (Warga)** | Mendaftarkan diri, mengunggah bukti transfer, memantau status dan riwayat pembayaran pribadi. |

### 2.2 Matriks Akses

| Fitur | Administrator | Officer | User |
|---|:---:|:---:|:---:|
| Login & Registrasi | ✅ | ✅ | ✅ |
| Lapor Pembayaran (Form + OCR) | — | — | ✅ |
| Melihat Riwayat Pribadi | ✅ | ✅ | ✅ |
| Melihat Semua Transaksi | ✅ | ✅ | ❌ |
| Validasi Transaksi (Terima/Tolak) | ✅ | ✅ | ❌ |
| Unduh Laporan PDF | ✅ | ✅ | ❌ |
| Melihat Daftar Pengguna | ✅ | ✅ | ❌ |
| Mengubah Peran Pengguna | ✅ | ❌ | ❌ |
| Menonaktifkan Pengguna | ✅ | ✅ | ❌ |
| Mengelola Profil Sendiri | ✅ | ✅ | ✅ |

---

## 3. Fitur & Persyaratan Fungsional

### 3.1 Autentikasi & Manajemen Akun

**FR-AUTH-01:** Warga dapat mendaftar akun dengan Nama Lengkap, Nomor Rumah, Alamat Email, dan Password minimal 6 karakter.

**FR-AUTH-02:** Pengguna dapat masuk menggunakan kombinasi Email dan Password.

**FR-AUTH-03:** Sistem membuat profil pengguna dengan peran `user` pada saat pendaftaran berhasil.

**FR-AUTH-04:** Setelah login, sistem mengarahkan pengguna ke dashboard yang sesuai dengan perannya.

**FR-AUTH-05:** Akun yang dinonaktifkan oleh Admin tidak dapat login dan sesi aktifnya harus dihentikan.

> Catatan implementasi: mekanisme autentikasi ditentukan oleh Technical Design. PRD tidak mengharuskan database trigger atau provider autentikasi tertentu.

### 3.2 Pelaporan Pembayaran Iuran

**FR-PAY-01:** Warga dapat memilih satu atau lebih tipe iuran menggunakan checkbox:
- Iuran Sosial
- Iuran Sampah
- Iuran Keamanan

**FR-PAY-02:** Warga dapat mengunggah bukti transfer dalam format JPG, PNG, atau WEBP melalui file picker atau drag-and-drop.

**FR-PAY-03:** Setelah gambar diunggah, sistem memproses OCR untuk mengekstraksi:
- Nominal transfer: angka terbesar yang ditemukan dalam format uang.
- Tanggal transfer: tanggal pertama yang ditemukan dalam format DD/MM/YYYY.

**FR-PAY-04:** Sistem menampilkan Mode Tinjau (Preview) berisi hasil OCR. Warga dapat mengoreksi nominal dan tanggal secara manual.

**FR-PAY-05:** Setelah konfirmasi, sistem menyimpan laporan dengan status awal `pending`.

**FR-PAY-06:** Bukti transfer disimpan pada object storage dan referensinya disimpan bersama transaksi.

### 3.3 Dashboard & Riwayat Warga

**FR-HIST-01:** Warga dapat melihat seluruh riwayat pembayaran miliknya beserta status Pending / Diterima / Ditolak.

**FR-HIST-02:** Warga tidak dapat melihat riwayat pembayaran warga lain.

### 3.4 Manajemen Transaksi

**FR-TX-01:** Officer/Admin dapat melihat seluruh laporan pembayaran dalam tabel.

**FR-TX-02:** Officer/Admin dapat memfilter transaksi berdasarkan Bulan dan Tahun.

**FR-TX-03:** Officer/Admin dapat mencari transaksi berdasarkan Nomor Rumah.

**FR-TX-04:** Untuk transaksi `pending`, Officer/Admin dapat:
- **Terima** → status `approved`.
- **Tolak** → status `rejected`.

**FR-TX-05:** Officer/Admin dapat melihat bukti transfer asli.

**FR-TX-06:** Officer/Admin dapat mengunduh laporan PDF sesuai filter aktif.

### 3.5 Laporan PDF

**FR-PDF-01:** Laporan PDF berisi tanggal cetak, filter yang digunakan, serta kolom:
- Tanggal Transfer
- Nama Warga
- Nomor Rumah
- Tipe Iuran
- Nominal

**FR-PDF-02:** Laporan PDF hanya mencakup transaksi berstatus `approved`.

### 3.6 Manajemen Pengguna

**FR-USER-01:** Officer/Admin dapat melihat seluruh akun beserta status aktif/nonaktif.

**FR-USER-02:** Officer/Admin dapat menonaktifkan akun pengguna (soft delete). Akun nonaktif tidak dapat login.

**FR-USER-03:** Hanya Administrator yang dapat mengubah role antara `user`, `officer`, dan `administrator`.

### 3.7 Manajemen Profil

**FR-PROF-01:** Semua pengguna dapat mengubah Nama Lengkap dan Nomor Rumah.

**FR-PROF-02:** Semua pengguna dapat mengganti password.

**FR-PROF-03:** Semua pengguna dapat mengunggah dan mengganti foto profil (avatar), yang ditampilkan di header/topbar.

### 3.8 Dashboard Ringkasan Officer/Admin

**FR-DASH-01:** Dashboard menampilkan empat metrik:
1. Total Pengguna Aktif.
2. Menunggu Konfirmasi: jumlah transaksi `pending`.
3. Pemasukan Bulan Ini: total nominal transaksi `approved` pada bulan berjalan.
4. Total Pemasukan Keseluruhan: total nominal seluruh transaksi `approved`.

---

## 4. Persyaratan Non-Fungsional

### 4.1 Performa

- Halaman utama ditargetkan termuat dalam < 3 detik pada koneksi internet standar.
- OCR untuk gambar normal (< 5 MB) ditargetkan selesai dalam < 15 detik.

### 4.2 Keamanan

- Semua dashboard memerlukan autentikasi.
- Role-Based Access Control wajib mencegah User mengakses area Officer/Admin.
- User tidak boleh melihat transaksi milik warga lain.
- Data pembayaran harus diperlakukan sebagai data privat.
- Akun nonaktif tidak dapat digunakan untuk login.
- Object storage dan bukti transfer tidak boleh diekspos secara publik tanpa kontrol akses yang sesuai.

### 4.3 Responsivitas

- Aplikasi harus dapat digunakan pada desktop, tablet, dan ponsel.
- Target minimum viewport adalah 320px.
- Sidebar pada mobile dapat dibuka/tutup.

### 4.4 Aksesibilitas

- Semua input form memiliki label yang jelas.
- Kontras warna teks terhadap latar memenuhi WCAG AA, minimal rasio 4.5:1.

### 4.5 Ketersediaan

- Target uptime aplikasi: 99% per bulan.

---

## 5. Arsitektur Produk & Data

### 5.1 Stack yang Ditentukan untuk Self-Hosted MVP

| Lapisan | Teknologi |
|---|---|
| Frontend & Backend | Next.js 16, App Router, TypeScript |
| Styling | Tailwind CSS v4 |
| UI Icons | Lucide React |
| Autentikasi | NextAuth.js |
| Database | MariaDB |
| ORM & Migration | Prisma |
| Object Storage | MinIO (S3-compatible) |
| OCR | Tesseract.js |
| PDF | jsPDF + jspdf-autotable |
| Dark Mode | next-themes |
| Runtime/Deployment | Docker + Docker Compose |

### 5.2 Konsep Data Utama

PRD mendefinisikan konsep berikut sebagai kebutuhan produk:

```text
User
├── full name
├── house number
├── email
├── password/auth identity
├── role
├── avatar
└── active/inactive status

Transaction
├── user
├── amount
├── transfer date
├── receipt
├── payment types
├── status
└── timestamps
```

Relasi dan tipe database final ditentukan oleh `TECHNICAL-DESIGN.md` dan Prisma schema.

### 5.3 Alur Sistem Pembayaran

```text
Warga memilih tipe iuran
        │
        ▼
Upload foto bukti transfer
        │
        ▼
OCR
→ ekstrak nominal & tanggal
        │
        ▼
Mode Tinjau
→ warga mengoreksi jika perlu
        │
        ▼
Submit
→ simpan transaksi sebagai pending
→ simpan bukti ke object storage
        │
        ▼
Officer/Admin meninjau
        │
     ┌──┴──┐
     ▼     ▼
 approved rejected
```

---

## 6. Antarmuka Pengguna

### 6.1 Halaman & Navigasi

| Route | Akses | Deskripsi |
|---|---|---|
| `/login` | Publik | Halaman masuk |
| `/register` | Publik | Pendaftaran warga |
| `/dashboard/user` | User | Form lapor pembayaran & riwayat |
| `/dashboard/admin` | Officer, Admin | Ringkasan & 4 stat cards |
| `/dashboard/admin/transactions` | Officer, Admin | Daftar & validasi transaksi |
| `/dashboard/admin/users` | Officer, Admin | Manajemen pengguna |
| `/dashboard/profile` | Semua | Pengaturan profil pribadi |

### 6.2 Prinsip Desain

- Tema aksen: Sky Blue `#0EA5E9`.
- Dark Mode tersedia melalui toggle pada topbar.
- Tipografi: Geist Sans.
- Kartu menggunakan sudut membulat, shadow halus, dan border tipis.
- Antarmuka harus mobile-friendly.

---

## 7. Acceptance Criteria

### 7.1 MVP

MVP dianggap siap digunakan apabila:

- [ ] Registrasi dan login berjalan dengan role yang sesuai.
- [ ] User dapat melaporkan pembayaran dengan checklist tipe iuran.
- [ ] User dapat mengunggah bukti transfer.
- [ ] OCR mengekstraksi minimal nominal dan tanggal.
- [ ] User dapat meninjau dan mengoreksi hasil OCR.
- [ ] Submission tersimpan dengan status `pending`.
- [ ] Bukti transfer tersimpan di object storage.
- [ ] Officer/Admin dapat menerima atau menolak transaksi.
- [ ] User dapat melihat riwayat pembayarannya sendiri.
- [ ] User tidak dapat melihat transaksi user lain.
- [ ] Officer/Admin dapat mengunduh PDF laporan.
- [ ] PDF hanya memasukkan transaksi `approved`.
- [ ] Administrator dapat mengubah role pengguna.
- [ ] Officer/Admin dapat menonaktifkan pengguna.
- [ ] Profil dapat dikelola sesuai role.
- [ ] Semua halaman utama responsif.

### 7.2 Kriteria Kualitas

- Tidak ada error kritis yang memblokir alur pembayaran utama.
- Halaman dapat digunakan pada layar ponsel minimal 375px untuk acceptance testing.
- Laporan pembayaran tersimpan ke database dan bukti transfer tersimpan ke object storage.

---

## 8. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Akurasi OCR rendah pada foto buruk | Tinggi | Mode Tinjau memungkinkan koreksi manual. |
| Format bukti transfer tidak standar | Sedang | OCR gagal secara graceful dan user dapat mengisi data secara manual melalui Mode Tinjau. |
| Akun tidak aktif memenuhi database | Rendah | Soft delete menggunakan status aktif/nonaktif. |
| Kebocoran data pembayaran antar warga | Tinggi | Enforce authorization pada server/application layer dan database access pattern sesuai Technical Design. |
| Kehilangan object storage | Tinggi | Persistent MinIO volume dan backup sesuai deployment design. |

---

## 9. Metrik Keberhasilan (KPIs)

| Metrik | Target |
|---|---|
| Tingkat adopsi warga dalam 3 bulan pertama | ≥ 60% dari total KK |
| Waktu rata-rata pengurus untuk validasi 1 transaksi | < 2 menit |
| Pengurangan pertanyaan "sudah dicatat belum?" di WhatsApp | ≥ 80% |
| Akurasi data OCR (nominal benar tanpa koreksi) | ≥ 70% |
| Uptime aplikasi per bulan | ≥ 99% |

---

## 10. MVP vs Future Roadmap

### MVP

Scope MVP mencakup:
- Authentication & roles
- Payment reporting
- Receipt upload
- OCR
- Review/edit OCR result
- Transaction status
- User history
- Officer/Admin transaction management
- User management
- Profile management
- PDF reporting
- Dashboard summary

### Future Roadmap

| Versi | Fitur |
|---|---|
| **v1.1** | Notifikasi in-app atau email ketika laporan diterima/ditolak |
| **v1.2** | Filter per warga di laporan PDF; cetak tagihan tunggakan |
| **v1.3** | Dashboard Analytics: grafik pemasukan per bulan |
| **v2.0** | Aplikasi mobile (PWA atau React Native) |
| **v2.1** | Notifikasi WhatsApp/Telegram otomatis ke pengurus ketika ada laporan baru |
| **v3.0** | Modul pengeluaran untuk pencatatan biaya operasional lingkungan |

---

## 11. Out of Scope untuk MVP

Fitur berikut tidak termasuk MVP kecuali secara eksplisit ditambahkan melalui perubahan requirement:

- Notifikasi WhatsApp/Telegram otomatis.
- Modul expense tracking.
- Mobile native application.
- Analytics dashboard lanjutan.
- Sistem tagihan/tunggakan otomatis.
- Integrasi payment gateway.
- Automatic bank reconciliation.

---

## 12. Business Rules

1. User biasa hanya dapat membuat dan melihat transaksi miliknya sendiri.
2. Transaksi baru selalu dimulai dengan status `pending`.
3. Hanya Officer/Admin yang dapat memvalidasi transaksi.
4. Transaksi `pending` dapat diubah menjadi `approved` atau `rejected`.
5. Hanya transaksi `approved` yang dihitung sebagai pemasukan pada dashboard dan laporan PDF.
6. Akun yang dinonaktifkan tidak dapat login.
7. Hanya Administrator yang dapat mengubah role pengguna.
8. Bukti transfer harus tetap tersedia bagi Officer/Admin yang berwenang untuk validasi.
9. Hasil OCR bukan sumber kebenaran final; user harus dapat mengoreksi hasil OCR sebelum submission.
10. Perubahan teknis terhadap business rules harus terlebih dahulu tercermin dalam PRD dan/atau Technical Design.

---

## 13. Transaction Lifecycle

```text
                 ┌──────────┐
                 │  DRAFT   │
                 └────┬─────┘
                      │ Submit
                      ▼
                 ┌──────────┐
                 │ PENDING  │
                 └────┬─────┘
                  ┌───┴───┐
                  ▼       ▼
            ┌────────┐ ┌─────────┐
            │APPROVED│ │REJECTED │
            └────────┘ └─────────┘
```

`DRAFT` adalah state UI sebelum submission dan tidak harus disimpan sebagai transaction status di database. Status persisted minimum adalah `pending`, `approved`, dan `rejected`.

---

## 14. Error & Edge Cases

### OCR

- Jika OCR tidak menemukan nominal, user harus dapat memasukkan nominal secara manual.
- Jika OCR tidak menemukan tanggal, user harus dapat memasukkan tanggal secara manual.
- Jika format gambar tidak didukung, submission harus ditolak dengan pesan yang jelas.
- Jika gambar terlalu besar, user harus menerima pesan error yang jelas.
- OCR yang gagal tidak boleh menyebabkan aplikasi crash.

### Transaction

- Submission tidak boleh dibuat tanpa minimal satu tipe iuran.
- Submission tidak boleh dibuat tanpa nominal dan tanggal transfer yang valid.
- User tidak boleh memvalidasi transaksi sendiri.
- User tidak boleh mengubah transaksi milik user lain.
- Transaksi yang sudah `approved` atau `rejected` tidak boleh kembali ke `pending` melalui UI normal.

### Account

- User nonaktif tidak dapat login.
- User tanpa permission tidak dapat mengakses endpoint/resource admin.
- Perubahan role hanya dapat dilakukan Administrator.

---

## 15. Security & Privacy Requirements

- Password harus ditangani oleh authentication system dan tidak boleh disimpan plaintext oleh application tables.
- Session harus dikelola menggunakan NextAuth.js sesuai Technical Design.
- Authorization harus diperiksa pada server, bukan hanya dengan menyembunyikan UI.
- Semua akses transaksi harus dibatasi berdasarkan ownership atau role.
- Bukti transfer merupakan data privat dan object storage harus menggunakan akses terkontrol.
- Secret, database password, dan MinIO credentials tidak boleh di-commit.
- Development credentials tidak boleh digunakan untuk production.
- Admin actions yang berdampak pada role/account/transaction sebaiknya dapat diaudit sesuai Technical Design.

---

## 16. Open Questions / TBD

Requirement berikut belum ditentukan secara eksplisit oleh source PRD dan harus diputuskan sebelum implementasi fitur terkait:

1. Berapa nominal resmi untuk masing-masing tipe iuran?
2. Apakah satu transaksi boleh berisi kombinasi tipe iuran dengan satu nominal total, atau nominal harus dipecah per tipe iuran?
3. Apakah Nomor Rumah harus unik?
4. Apakah email harus diverifikasi sebelum akun dapat digunakan?
5. Siapa yang membuat akun Administrator pertama?
6. Apakah Officer boleh menonaktifkan Administrator?
7. Apakah Officer/Admin dapat mengedit transaksi selain status?
8. Apakah rejection membutuhkan alasan penolakan?
9. Apakah transaksi yang ditolak dapat dikirim ulang sebagai transaksi baru?
10. Berapa batas maksimum ukuran file bukti transfer?
11. Berapa lama bukti transfer dan data transaksi harus disimpan?
12. Apakah PDF membutuhkan logo/nama resmi lingkungan?
13. Apakah PDF membutuhkan nomor laporan atau nomor transaksi?
14. Apakah ada periode pembayaran bulanan yang wajib divalidasi?
15. Apakah satu rumah dapat memiliki lebih dari satu akun User?
16. Apakah avatar wajib disimpan di MinIO atau boleh menggunakan external URL?

**AI coding agent tidak boleh mengambil keputusan bisnis untuk pertanyaan TBD di atas tanpa persetujuan product owner.**

---

## 17. Source of Truth & Change Management

Dokumen ini adalah **Product Requirements Document** dan menjadi sumber kebenaran untuk kebutuhan produk.

Prioritas dokumentasi:

1. `docs/PRD.md` — kebutuhan dan business rules.
2. `docs/TECHNICAL-DESIGN.md` — keputusan arsitektur dan implementasi.
3. `docs/DEVELOPMENT-PLAN.md` — urutan fase implementasi.
4. `AGENTS.md` — aturan kerja AI coding agent.

Jika implementasi membutuhkan perubahan terhadap business requirement:
- Jangan mengubah requirement secara diam-diam.
- Tandai sebagai pertanyaan/TBD.
- Minta keputusan product owner.
- Update PRD sebelum mengimplementasikan perubahan tersebut.

---

## 18. Definition of Done — MVP

MVP dinyatakan selesai apabila seluruh acceptance criteria terpenuhi, seluruh critical user journeys dapat digunakan, authorization telah diuji untuk setiap role, data transaksi tersimpan dengan benar, bukti transfer tersimpan dengan akses yang aman, PDF reporting bekerja, dan deployment self-hosted dapat dijalankan menggunakan Docker sesuai Technical Design.
