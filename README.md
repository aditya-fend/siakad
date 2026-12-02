# SIAKAD Universitas An Nuur

Sistem Informasi Akademik untuk Universitas An Nuur, Purwodadi, Grobogan. Antarmuka publik dibuat sebagai pengalaman editorial horizontal dengan GSAP, sedangkan portal mahasiswa menyediakan KRS, KHS, jadwal, nilai, dan profil.

## Tumpukan

| Lapisan | Teknologi |
| --- | --- |
| Web | Next.js 16 (App Router), React 19, TypeScript |
| Animasi | GSAP 3 + ScrollTrigger, Lenis, `@gsap/react` |
| API | Go 1.23, `net/http`, JWT HttpOnly cookie |
| Data | PostgreSQL 16, Prisma 6.19.3 |
| Klien data Go | `github.com/steebchen/prisma-client-go` |
| Wadah | Docker Compose (db, migrate, api, web) |

## Menjalankan dengan Docker

```bash
cp .env.example .env
docker compose up --build
```

Buka `http://localhost:3000`.

Urutan start: PostgreSQL sehat → `prisma db push` menyiapkan tabel → API Go berjalan dan mengisi data demo bila database kosong → web Next.js.

Port dapat diubah lewat `.env` (`WEB_PORT`, `API_PORT`, `DB_PORT`). Untuk mesin yang port-nya sudah terpakai:

```bash
WEB_PORT=3100 API_PORT=8080 DB_PORT=5436 docker compose up --build
```

Menghentikan dan menghapus data:

```bash
docker compose down -v
```

## Akun demo

Kedua akun memakai halaman login yang sama; sistem mengarahkan ke portal sesuai peran.

**Mahasiswa**

| Field | Nilai |
| --- | --- |
| NIM | `202401001` |
| Kata sandi | `unan2026` |
| Nama | Aisyah Nur Fadhilah |
| Program studi | S1 Ilmu Komputer |
| Semester | 5 |
| Periode aktif | 2026/2027 · Ganjil |

**Dosen (DPA)**

| Field | Nilai |
| --- | --- |
| NIDN | `0612019001` |
| Kata sandi | `dosen2026` |
| Nama | Rizal Ardiansyah, M.Kom. |
| Peran | Dosen Pembimbing Akademik Aisyah |
| Kelas diampu | Cloud Computing, Technopreneurship |

Data awal: 2 fakultas, 10 program studi, 6 dosen, 29 mata kuliah, 29 kelas, KRS 20 SKS berstatus `DIAJUKAN` agar alur persetujuan DPA dapat dicoba, dan 60 SKS nilai historis dengan IPK 3.65.

## Pengembangan lokal

Prasyarat: Node.js 22+, Go 1.23+, PostgreSQL 16.

```bash
# 1. Database
docker run --name siakad-db -e POSTGRES_USER=siakad -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=siakad -p 5435:5432 -d postgres:16-alpine

# 2. Tabel
cd api
DATABASE_URL='postgresql://siakad:postgres@localhost:5435/siakad?schema=public' \
  npx prisma@6.19.3 db push --skip-generate --schema prisma/schema.prisma

# 3. API Go (seed otomatis saat database kosong)
DATABASE_URL='postgresql://siakad:postgres@localhost:5435/siakad?schema=public' \
  PORT=8085 JWT_SECRET=testsecret go run . -seed

# 4. Web (terminal lain)
cd web
API_URL=http://localhost:8085 npm install
API_URL=http://localhost:8085 npm run dev
```

`API_URL` dibaca saat build. Untuk `npm run build`, set nilainya sebelum build atau gunakan build arg Docker `API_URL=http://api:8080`.

## Alur mahasiswa

1. Login dengan NIM dan kata sandi.
2. Sesi JWT diperiksa; API mengembalikan profil, periode aktif, dan ringkasan akademik.
3. Portal menampilkan enam panel: Beranda, KRS, KHS, Jadwal, Nilai, Profil.
4. KRS: pilih kelas, cek total SKS dan bentrok jadwal, lalu ajukan. Status berubah menjadi `DIAJUKAN` sampai dosen DPA menyetujui atau menolak dengan catatan.
5. Jadwal: ganti periode untuk melihat jadwal semester lain.
6. Profil: ubah kontak dan domisili; data akademik bersifat baca-saja.
7. Logout menghapus cookie sesi.

## Alur dosen

1. Login dengan NIDN dan kata sandi; sistem mengarahkan ke `/dosen`.
2. Beranda menampilkan jumlah mahasiswa bimbingan, KRS menunggu, kelas aktif, dan agenda mengajar.
3. Perwalian: tinjau mata kuliah pilihan mahasiswa, lalu setujui KRS atau tolak dengan catatan revisi.
4. Kelas: pilih kelas yang diampu, isi nilai angka 0–100, dan simpan. Nilai hanya dapat diisi untuk KRS yang sudah disetujui.
5. Profil menampilkan data kepegawaian dan peran akademik (baca-saja).

## Skema data

Sembilan entitas Prisma di `api/prisma/schema.prisma`:

`fakultas` → `prodi` → `mahasiswa` / `dosen` / `mata_kuliah` → `kelas` → `krs`, `jadwal`, `nilai`.

- `mahasiswa` menyimpan NIM, angkatan, semester, status, dan dosen wali.
- `kelas` menghubungkan mata kuliah, dosen, jadwal, kapasitas, dan semester.
- `krs` menyimpan baris pilihan kelas dan status pengajuan.
- `nilai` menyimpan nilai angka/huruf per mata kuliah.

## Endpoint API

| Metode | Path | Keterangan |
| --- | --- | --- |
| POST | `/api/auth/login` | Login, set cookie `siakad_session` |
| POST | `/api/auth/logout` | Hapus cookie sesi |
| GET | `/api/me` | Profil mahasiswa yang sedang login |
| PATCH | `/api/me` | Perbarui email, telepon, tempat/tanggal lahir, alamat |
| GET | `/api/semesters` | Daftar periode akademik |
| GET | `/api/dashboard` | Ringkasan IPK, SKS, KRS, jadwal terdekat, pengumuman |
| GET | `/api/krs` | Kelas tersedia + pilihan KRS |
| PUT | `/api/krs` | Simpan pengajuan KRS |
| GET | `/api/khs` | Rekap nilai per semester |
| GET | `/api/jadwal` | Jadwal per periode (`?tahun=&semester=`) |
| GET | `/api/dosen/me` | Profil dosen yang sedang login |
| GET | `/api/dosen/dashboard` | Ringkasan bimbingan, KRS menunggu, kelas, agenda |
| GET | `/api/dosen/bimbingan` | Mahasiswa bimbingan beserta KRS dan catatan DPA |
| POST | `/api/dosen/krs/approve` | Setujui KRS mahasiswa bimbingan |
| POST | `/api/dosen/krs/reject` | Tolak KRS dan simpan catatan revisi |
| GET | `/api/dosen/kelas` | Kelas yang diampu beserta peserta |
| PUT | `/api/dosen/kelas/{kelasId}/nilai` | Simpan nilai peserta kelas |

Semua endpoint selain login/logout membutuhkan cookie sesi. Endpoint mahasiswa menolak sesi dosen dan sebaliknya. Cookie memakai `HttpOnly`, `SameSite=Lax`, dan masa berlaku 8 jam.

## Struktur

```
.
├── api/                 # API Go, seed, schema Prisma
│   ├── db/              # klien Prisma Go yang di-generate
│   ├── prisma/          # schema.prisma
│   ├── auth.go          # JWT per peran + middleware
│   ├── handlers.go      # endpoint akademik mahasiswa
│   ├── dosen.go         # endpoint perwalian, kelas, nilai
│   └── seed.go          # data demo
├── web/                 # Next.js
│   ├── app/             # layout, halaman publik, portal, dosen, CSS global
│   ├── components/      # landing, portal, dosen, ikon
│   └── lib/             # API client, format, tipe
├── deploy/              # Dockerfile migrasi
├── docker-compose.yml
└── .env.example
```

## Catatan desain

- Palet: ink `#0B1410`, paper `#F2ECDE`, teal, amber `#E8A51B`, rust `#C94F32`.
- Tipografi: Anton (display), Manrope (teks), IBM Plex Mono (label), Instrument Serif (aksen italic). Semua font dilayani lokal lewat Fontsource.
- Landing memakai pin horizontal enam panel. Di bawah 980px atau saat `prefers-reduced-motion: reduce`, panel ditumpuk vertikal dan animasi dihentikan.
- Portal memakai track horizontal di desktop dan panel aktif + navigasi bawah di layar kecil.
- Tombol panah kiri/kanan berpindah panel portal saat fokus tidak berada di input.

## Keterbatasan

- **Prisma Client Go sudah deprecated.** Proyek ini memakai `github.com/steebchen/prisma-client-go` v0.47.0 karena tugas mensyaratkan Prisma + Go. Untuk produksi, pertimbangkan Prisma Client JS dengan layanan terpisah, atau ORM Go seperti sqlc/pgx.
- Migrasi memakai `prisma db push`, bukan riwayat migrasi. Cocok untuk demo, belum untuk produksi.
- Peran yang tersedia baru mahasiswa dan dosen (sebagai DPA). Belum ada peran admin/bagian akademik, penugasan DPA, dan audit log; data dosen, kelas, dan jadwal diatur lewat seed.
- Data nilai, jadwal, dan pengumuman adalah data demo di `api/seed.go`.
- Referensi Figma tidak dapat diakses saat pengerjaan (rate limit/CloudFront), sehingga desain merupakan interpretasi brief dan referensi visual yang tersedia.
- Halaman publik memakai animasi horizontal; pengguna yang mematikan JavaScript tetap melihat seluruh panel karena fallback CSS vertical.

## Verifikasi

```bash
cd web && npx tsc --noEmit && npm run build
cd ../api && go vet ./... && go build ./...
```

Login mahasiswa dan dosen, isolasi peran, pengajuan KRS, persetujuan/penolakan DPA, input nilai, KHS mahasiswa, jadwal antar-semester, profil, logout, tampilan 375px, dan `prefers-reduced-motion` sudah diuji lewat browser otomatis.
# siakad
