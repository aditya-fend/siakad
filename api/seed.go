package main

import (
	"context"
	"fmt"
	"log"
	"time"

	"golang.org/x/crypto/bcrypt"

	"siakad/api/db"
)

type prodiSeed struct {
	id, kode, nama, jenjang, gelar, fakultas string
}

type courseSeed struct {
	id        string
	kode      string
	nama      string
	sks       int
	semester  int
	deskripsi string
}

type periodSeed struct {
	tahun    string
	semester string
}

var periods = map[int]periodSeed{
	1: {"2024/2025", "GANJIL"},
	2: {"2024/2025", "GENAP"},
	3: {"2025/2026", "GANJIL"},
	4: {"2025/2026", "GENAP"},
	5: {"2026/2027", "GANJIL"},
}

var scheduleSlots = []struct {
	hari, mulai, selesai, ruang string
}{
	{"Senin", "08:00", "09:40", "Lab Komputer 1"},
	{"Senin", "10:00", "11:40", "Ruang 2.1"},
	{"Senin", "13:00", "14:40", "Ruang 2.2"},
	{"Selasa", "08:00", "09:40", "Lab Komputer 2"},
	{"Selasa", "10:00", "11:40", "Ruang 2.1"},
	{"Selasa", "13:00", "14:40", "Ruang 3.1"},
	{"Rabu", "08:00", "09:40", "Lab Komputer 1"},
	{"Rabu", "10:00", "11:40", "Ruang 2.2"},
	{"Rabu", "13:00", "14:40", "Ruang 3.1"},
	{"Kamis", "08:00", "09:40", "Lab Komputer 2"},
	{"Kamis", "10:00", "11:40", "Ruang 2.1"},
	{"Kamis", "13:00", "14:40", "Ruang 3.2"},
	{"Jumat", "08:00", "09:40", "Ruang 2.1"},
	{"Jumat", "10:00", "11:40", "Lab Komputer 1"},
}

var courses = []courseSeed{
	{"mk-101", "IF1101", "Pengantar Ilmu Komputer", 3, 1, "Sejarah, konsep dasar, dan etika teknologi informasi."},
	{"mk-102", "IF1102", "Algoritma dan Pemrograman", 4, 1, "Logika algoritma, tipe data, kontrol, dan fungsi."},
	{"mk-103", "IF1103", "Matematika Diskrit", 3, 1, "Himpunan, relasi, kombinatorika, dan graf."},
	{"mk-104", "IF1104", "Bahasa Inggris Akademik", 2, 1, "Membaca dan menulis teks akademik berbahasa Inggris."},
	{"mk-105", "IF1105", "Pendidikan Pancasila", 2, 1, "Pancasila dalam konteks kebangsaan dan akademik."},
	{"mk-201", "IF1201", "Struktur Data", 4, 2, "Array, linked list, stack, queue, tree, dan graph."},
	{"mk-202", "IF1202", "Basis Data", 4, 2, "Pemodelan data relasional, SQL, dan normalisasi."},
	{"mk-203", "IF1203", "Sistem Operasi", 3, 2, "Proses, memori, penjadwalan, dan sistem berkas."},
	{"mk-204", "IF1204", "Pemrograman Web", 3, 2, "HTML, CSS, JavaScript, dan arsitektur aplikasi web."},
	{"mk-205", "IF1205", "Kewirausahaan", 2, 2, "Ide bisnis digital, validasi, dan model bisnis."},
	{"mk-301", "IF1301", "Pemrograman Berorientasi Objek", 4, 3, "Objek, kelas, pewarisan, polimorfisme, dan desain."},
	{"mk-302", "IF1302", "Jaringan Komputer", 3, 3, "Model OSI, TCP/IP, routing, dan keamanan jaringan."},
	{"mk-303", "IF1303", "Analisis dan Perancangan Sistem", 3, 3, "Kebutuhan, DFD, ERD, dan perancangan sistem."},
	{"mk-304", "IF1304", "Statistika", 3, 3, "Statistika deskriptif, inferensia, dan visualisasi data."},
	{"mk-305", "IF1305", "Bahasa Indonesia", 2, 3, "Karya tulis ilmiah dan komunikasi akademik."},
	{"mk-401", "IF1401", "Rekayasa Perangkat Lunak", 4, 4, "Proses, arsitektur, pengujian, dan manajemen mutu."},
	{"mk-402", "IF1402", "Kecerdasan Buatan", 3, 4, "Pencarian, representasi pengetahuan, dan pembelajaran mesin."},
	{"mk-403", "IF1403", "Keamanan Informasi", 3, 4, "Kriptografi, autentikasi, dan manajemen risiko."},
	{"mk-404", "IF1404", "Pemrograman Mobile", 3, 4, "Perancangan dan pengembangan aplikasi mobile."},
	{"mk-405", "IF1405", "Manajemen Proyek TI", 2, 4, "Perencanaan, risiko, dan kolaborasi proyek TI."},
	{"mk-501", "IF1501", "Machine Learning", 3, 5, "Regresi, klasifikasi, clustering, dan evaluasi model."},
	{"mk-502", "IF1502", "Cloud Computing", 3, 5, "Virtualisasi, kontainer, dan arsitektur cloud."},
	{"mk-503", "IF1503", "UI/UX Design", 3, 5, "Riset pengguna, wireframe, prototipe, dan usability."},
	{"mk-504", "IF1504", "Data Mining", 3, 5, "Praproses, pola asosiasi, dan analisis data besar."},
	{"mk-505", "IF1505", "Sistem Terdistribusi", 3, 5, "Konsensus, replikasi, dan komunikasi antar layanan."},
	{"mk-506", "IF1506", "Etika Profesi TI", 2, 5, "Etika, regulasi, dan tanggung jawab profesi."},
	{"mk-507", "IF1507", "Capstone Project I", 3, 5, "Perancangan solusi nyata bersama mitra."},
	{"mk-508", "IF1508", "Technopreneurship", 2, 5, "Produk digital, pasar, dan strategi pertumbuhan."},
	{"mk-509", "IF1509", "Digital Marketing", 2, 5, "Kanal digital, analitik, dan kampanye produk."},
}

var prodis = []prodiSeed{
	{"prod-01", "Kebidanan-D3", "D3 Kebidanan", "D3", "Ahli Madya Kebidanan", "fak-01"},
	{"prod-02", "Keperawatan-D3", "D3 Keperawatan", "D3", "Ahli Madya Keperawatan", "fak-01"},
	{"prod-03", "Kebidanan-S1", "S1 Kebidanan", "S1", "S.Keb.", "fak-01"},
	{"prod-04", "Keperawatan-S1", "S1 Keperawatan", "S1", "S.Kep.", "fak-01"},
	{"prod-05", "Farmasi-S1", "S1 Farmasi", "S1", "S.Farm.", "fak-01"},
	{"prod-06", "Ilmu-Komputer-S1", "S1 Ilmu Komputer", "S1", "S.Kom.", "fak-01"},
	{"prod-07", "Ners", "Profesi Ners", "Profesi", "Ners", "fak-01"},
	{"prod-08", "Bidan", "Profesi Bidan", "Profesi", "Bd.", "fak-01"},
	{"prod-09", "Manajemen-S1", "S1 Manajemen", "S1", "S.M.", "fak-02"},
	{"prod-10", "PBI-S1", "S1 Pendidikan Bahasa Inggris", "S1", "S.Pd.", "fak-02"},
}

var dosens = []struct {
	id, nidn, nama, email, jabatan string
}{
	{"dsn-01", "0612019001", "Rizal Ardiansyah, M.Kom.", "rizal.ardiansyah@unan.ac.id", "Lektor · Dosen Wali"},
	{"dsn-02", "0625028801", "Nadia Puspita, M.Kom.", "nadia.puspita@unan.ac.id", "Lektor"},
	{"dsn-03", "0608079102", "Bagas Prakoso, M.T.", "bagas.prakoso@unan.ac.id", "Lektor"},
	{"dsn-04", "0630119201", "Sinta Maharani, M.Sc.", "sinta.maharani@unan.ac.id", "Asisten Ahli"},
	{"dsn-05", "0615098502", "Yusuf Hidayat, M.Kom.", "yusuf.hidayat@unan.ac.id", "Lektor"},
	{"dsn-06", "0623048901", "Larasati Dewi, M.Kom.", "larasati.dewi@unan.ac.id", "Asisten Ahli"},
}

var grades = map[string]float64{
	"A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7,
	"C+": 2.3, "C": 2.0, "D": 1.0, "E": 0.0,
}

var angka = map[string]float64{
	"A": 92, "A-": 85, "B+": 80, "B": 75, "B-": 68, "C+": 62, "C": 58, "D": 45, "E": 35,
}

var pastGrades = map[int][]string{
	1: {"A", "A-", "B+", "A", "B"},
	2: {"B+", "A", "A-", "B", "A"},
	3: {"A", "A-", "A", "B+", "B+"},
	4: {"A", "B+", "A-", "A", "B+"},
}

func seed(ctx context.Context, client *db.PrismaClient) error {
	wipe := []func() error{
		func() error { _, err := client.Nilai.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.Krs.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.Jadwal.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.Kelas.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.MataKuliah.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.Mahasiswa.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.Dosen.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.Prodi.FindMany().Delete().Exec(ctx); return err },
		func() error { _, err := client.Fakultas.FindMany().Delete().Exec(ctx); return err },
	}
	for _, fn := range wipe {
		if err := fn(); err != nil {
			return fmt.Errorf("wipe: %w", err)
		}
	}

	if _, err := client.Fakultas.CreateOne(
		db.Fakultas.Kode.Set("FSK"),
		db.Fakultas.Nama.Set("Fakultas Sains dan Kesehatan"),
		db.Fakultas.ID.Set("fak-01"),
		db.Fakultas.Dekan.Set("Dr. Rosdiana, S.KM., M.Kes."),
	).Exec(ctx); err != nil {
		return fmt.Errorf("fakultas: %w", err)
	}
	if _, err := client.Fakultas.CreateOne(
		db.Fakultas.Kode.Set("FBPT"),
		db.Fakultas.Nama.Set("Fakultas Bisnis, Pendidikan, dan Terapan"),
		db.Fakultas.ID.Set("fak-02"),
		db.Fakultas.Dekan.Set("Dr. H. Ahmad Fauzi, M.M."),
	).Exec(ctx); err != nil {
		return fmt.Errorf("fakultas: %w", err)
	}

	for _, p := range prodis {
		if _, err := client.Prodi.CreateOne(
			db.Prodi.Kode.Set(p.kode),
			db.Prodi.Nama.Set(p.nama),
			db.Prodi.Jenjang.Set(p.jenjang),
			db.Prodi.Fakultas.Link(db.Fakultas.ID.Equals(p.fakultas)),
			db.Prodi.ID.Set(p.id),
			db.Prodi.Gelar.Set(p.gelar),
		).Exec(ctx); err != nil {
			return fmt.Errorf("prodi %s: %w", p.kode, err)
		}
	}

	dosenHash, err := bcrypt.GenerateFromPassword([]byte("dosen2026"), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	for _, d := range dosens {
		if _, err := client.Dosen.CreateOne(
			db.Dosen.Nidn.Set(d.nidn),
			db.Dosen.Nama.Set(d.nama),
			db.Dosen.Email.Set(d.email),
			db.Dosen.Jabatan.Set(d.jabatan),
			db.Dosen.Prodi.Link(db.Prodi.ID.Equals("prod-06")),
			db.Dosen.Password.Set(string(dosenHash)),
			db.Dosen.ID.Set(d.id),
		).Exec(ctx); err != nil {
			return fmt.Errorf("dosen %s: %w", d.nama, err)
		}
	}

	for _, c := range courses {
		if _, err := client.MataKuliah.CreateOne(
			db.MataKuliah.Kode.Set(c.kode),
			db.MataKuliah.Nama.Set(c.nama),
			db.MataKuliah.Sks.Set(c.sks),
			db.MataKuliah.Semester.Set(c.semester),
			db.MataKuliah.Prodi.Link(db.Prodi.ID.Equals("prod-06")),
			db.MataKuliah.ID.Set(c.id),
			db.MataKuliah.Deskripsi.Set(c.deskripsi),
		).Exec(ctx); err != nil {
			return fmt.Errorf("mata kuliah %s: %w", c.kode, err)
		}
	}

	hash, err := bcrypt.GenerateFromPassword([]byte("unan2026"), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	birth, _ := time.Parse("2006-01-02", "2006-04-12")
	if _, err := client.Mahasiswa.CreateOne(
		db.Mahasiswa.Nim.Set("202401001"),
		db.Mahasiswa.Nama.Set("Aisyah Nur Fadhilah"),
		db.Mahasiswa.Email.Set("aisyah.nur@student.unan.ac.id"),
		db.Mahasiswa.Password.Set(string(hash)),
		db.Mahasiswa.Angkatan.Set(2024),
		db.Mahasiswa.Semester.Set(5),
		db.Mahasiswa.Prodi.Link(db.Prodi.ID.Equals("prod-06")),
		db.Mahasiswa.ID.Set("mhs-01"),
		db.Mahasiswa.Telepon.Set("0812-3456-7890"),
		db.Mahasiswa.Alamat.Set("Jl. Gajah Mada No. 7, Kuripan, Purwodadi, Grobogan"),
		db.Mahasiswa.TempatLahir.Set("Purwodadi"),
		db.Mahasiswa.TanggalLahir.Set(db.DateTime(birth)),
		db.Mahasiswa.DosenWali.Link(db.Dosen.ID.Equals("dsn-01")),
	).Exec(ctx); err != nil {
		return fmt.Errorf("mahasiswa: %w", err)
	}

	classByCourse := map[string]string{}
	slot := map[string]int{}
	for idx, c := range courses {
		period := periods[c.semester]
		key := period.tahun + "|" + period.semester
		s := scheduleSlots[slot[key]%len(scheduleSlots)]
		slot[key]++
		classID := fmt.Sprintf("kls-%s-%d", c.id, c.semester)
		dosen := dosens[(c.semester*3+idx)%len(dosens)].id
		if _, err := client.Kelas.CreateOne(
			db.Kelas.Kode.Set(fmt.Sprintf("KLS-%s-%s", c.kode, period.semester[:3])),
			db.Kelas.TahunAkademik.Set(period.tahun),
			db.Kelas.Semester.Set(period.semester),
			db.Kelas.MataKuliah.Link(db.MataKuliah.ID.Equals(c.id)),
			db.Kelas.Dosen.Link(db.Dosen.ID.Equals(dosen)),
			db.Kelas.ID.Set(classID),
			db.Kelas.Kapasitas.Set(40),
		).Exec(ctx); err != nil {
			return fmt.Errorf("kelas %s: %w", c.kode, err)
		}
		if _, err := client.Jadwal.CreateOne(
			db.Jadwal.Hari.Set(s.hari),
			db.Jadwal.JamMulai.Set(s.mulai),
			db.Jadwal.JamSelesai.Set(s.selesai),
			db.Jadwal.Ruang.Set(s.ruang),
			db.Jadwal.Kelas.Link(db.Kelas.ID.Equals(classID)),
			db.Jadwal.ID.Set("jdw-"+classID),
		).Exec(ctx); err != nil {
			return fmt.Errorf("jadwal %s: %w", c.kode, err)
		}
		classByCourse[c.id] = classID
	}

	gradeIndex := map[int]int{}
	for _, c := range courses {
		if c.semester >= 5 {
			continue
		}
		period := periods[c.semester]
		classID := classByCourse[c.id]
		krsID := "krs-" + c.id
		if _, err := client.Krs.CreateOne(
			db.Krs.TahunAkademik.Set(period.tahun),
			db.Krs.Semester.Set(period.semester),
			db.Krs.Mahasiswa.Link(db.Mahasiswa.ID.Equals("mhs-01")),
			db.Krs.Kelas.Link(db.Kelas.ID.Equals(classID)),
			db.Krs.ID.Set(krsID),
			db.Krs.Status.Set("DISETUJUI"),
		).Exec(ctx); err != nil {
			return fmt.Errorf("krs %s: %w", c.kode, err)
		}
		huruf := pastGrades[c.semester][gradeIndex[c.semester]]
		gradeIndex[c.semester]++
		if _, err := client.Nilai.CreateOne(
			db.Nilai.NilaiHuruf.Set(huruf),
			db.Nilai.Bobot.Set(grades[huruf]),
			db.Nilai.Krs.Link(db.Krs.ID.Equals(krsID)),
			db.Nilai.NilaiAngka.Set(angka[huruf]),
		).Exec(ctx); err != nil {
			return fmt.Errorf("nilai %s: %w", c.kode, err)
		}
	}

	for _, c := range courses {
		if c.semester != 5 || c.id == "mk-508" || c.id == "mk-509" {
			continue
		}
		period := periods[c.semester]
		if _, err := client.Krs.CreateOne(
			db.Krs.TahunAkademik.Set(period.tahun),
			db.Krs.Semester.Set(period.semester),
			db.Krs.Mahasiswa.Link(db.Mahasiswa.ID.Equals("mhs-01")),
			db.Krs.Kelas.Link(db.Kelas.ID.Equals(classByCourse[c.id])),
			db.Krs.ID.Set("krs-"+c.id),
			db.Krs.Status.Set("DIAJUKAN"),
		).Exec(ctx); err != nil {
			return fmt.Errorf("krs aktif %s: %w", c.kode, err)
		}
	}

	log.Printf("seed: %d prodi, %d mata kuliah, %d kelas, 60+ SKS historis", len(prodis), len(courses), len(courses))
	log.Println("login mahasiswa: 202401001 / unan2026 · login dosen: 0612019001 / dosen2026")
	return nil
}
