package main

import (
	"context"
	"net/http"
	"sort"
	"strings"
	"time"

	"siakad/api/db"
)

type bimbinganDTO struct {
	MahasiswaID string      `json:"mahasiswaId"`
	Nim         string      `json:"nim"`
	Nama        string      `json:"nama"`
	Email       string      `json:"email"`
	Status      string      `json:"status"`
	Angkatan    int         `json:"angkatan"`
	Semester    int         `json:"semester"`
	KRS         krsResponse `json:"krs"`
}

type dosenMahasiswaNilaiDTO struct {
	KrsID       string   `json:"krsId"`
	MahasiswaID string   `json:"mahasiswaId"`
	Nim         string   `json:"nim"`
	Nama        string   `json:"nama"`
	Status      string   `json:"status"`
	NilaiAngka  *float64 `json:"nilaiAngka"`
	NilaiHuruf  string   `json:"nilaiHuruf"`
	Bobot       float64  `json:"bobot"`
}

type dosenKelasDTO struct {
	ID         string                   `json:"id"`
	Kode       string                   `json:"kode"`
	MataKuliah string                   `json:"mataKuliah"`
	KodeMK     string                   `json:"kodeMk"`
	SKS        int                      `json:"sks"`
	Semester   int                      `json:"semester"`
	Jadwal     *jadwalDTO               `json:"jadwal"`
	Kapasitas  int                      `json:"kapasitas"`
	Terisi     int                      `json:"terisi"`
	Mahasiswa  []dosenMahasiswaNilaiDTO `json:"mahasiswa,omitempty"`
}

type dosenDashboardDTO struct {
	Dosen            *dosenDTO       `json:"dosen"`
	Periode          semesterDTO     `json:"periode"`
	Bimbingan        int             `json:"bimbingan"`
	Menunggu         int             `json:"menunggu"`
	Kelas            int             `json:"kelas"`
	JadwalHariIni    []dosenKelasDTO `json:"jadwalHariIni"`
	JadwalBerikutnya []dosenKelasDTO `json:"jadwalBerikutnya"`
	Pengumuman       []string        `json:"pengumuman"`
}

func (a *app) handleDosenMe(w http.ResponseWriter, r *http.Request) {
	dosen, err := a.dosenDTO(r.Context(), currentDosenID(r))
	if err != nil {
		serverError(w, "Gagal memuat profil dosen", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"dosen":   dosen,
		"periode": a.activeSemester(),
	})
}

func (a *app) bimbinganData(ctx context.Context, dosenID string) ([]bimbinganDTO, error) {
	rows, err := a.db.Mahasiswa.FindMany(
		db.Mahasiswa.DosenWaliID.Equals(dosenID),
	).OrderBy(db.Mahasiswa.Nama.Order(db.SortOrderAsc)).Exec(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]bimbinganDTO, 0, len(rows))
	for _, m := range rows {
		krs, err := a.krsData(ctx, m.ID)
		if err != nil {
			return nil, err
		}
		out = append(out, bimbinganDTO{
			MahasiswaID: m.ID,
			Nim:         m.Nim,
			Nama:        m.Nama,
			Email:       m.Email,
			Status:      m.Status,
			Angkatan:    m.Angkatan,
			Semester:    m.Semester,
			KRS:         *krs,
		})
	}
	return out, nil
}

func (a *app) handleDosenBimbingan(w http.ResponseWriter, r *http.Request) {
	items, err := a.bimbinganData(r.Context(), currentDosenID(r))
	if err != nil {
		serverError(w, "Gagal memuat bimbingan", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"periode":   a.activeSemester(),
		"bimbingan": items,
	})
}

func (a *app) dosenKelasData(ctx context.Context, dosenID string) ([]dosenKelasDTO, error) {
	classes, err := a.db.Kelas.FindMany(
		db.Kelas.DosenID.Equals(dosenID),
		db.Kelas.TahunAkademik.Equals(a.active.TahunAkademik),
		db.Kelas.Semester.Equals(a.active.Semester),
	).With(
		db.Kelas.MataKuliah.Fetch(),
		db.Kelas.Jadwal.Fetch(),
	).OrderBy(db.Kelas.Kode.Order(db.SortOrderAsc)).Exec(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]dosenKelasDTO, 0, len(classes))
	byID := make(map[string]int, len(classes))
	ids := make([]string, 0, len(classes))
	for i, k := range classes {
		mk := k.MataKuliah()
		byID[k.ID] = i
		ids = append(ids, k.ID)
		out = append(out, dosenKelasDTO{
			ID:         k.ID,
			Kode:       k.Kode,
			MataKuliah: mk.Nama,
			KodeMK:     mk.Kode,
			SKS:        mk.Sks,
			Semester:   mk.Semester,
			Jadwal:     toJadwal(kelasJadwal(&k)),
			Kapasitas:  k.Kapasitas,
		})
	}
	if len(ids) == 0 {
		return out, nil
	}
	rows, err := a.db.Krs.FindMany(
		db.Krs.KelasID.In(ids),
	).With(
		db.Krs.Mahasiswa.Fetch(),
		db.Krs.Nilai.Fetch(),
	).Exec(ctx)
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		idx, ok := byID[row.KelasID]
		if !ok {
			continue
		}
		m := row.Mahasiswa()
		item := dosenMahasiswaNilaiDTO{
			KrsID:       row.ID,
			MahasiswaID: m.ID,
			Nim:         m.Nim,
			Nama:        m.Nama,
			Status:      row.Status,
		}
		if n, ok := row.Nilai(); ok {
			if angka, ok := n.NilaiAngka(); ok {
				item.NilaiAngka = &angka
			}
			item.NilaiHuruf = n.NilaiHuruf
			item.Bobot = n.Bobot
		}
		out[idx].Mahasiswa = append(out[idx].Mahasiswa, item)
	}
	for i := range out {
		sort.Slice(out[i].Mahasiswa, func(x, y int) bool {
			return out[i].Mahasiswa[x].Nama < out[i].Mahasiswa[y].Nama
		})
		out[i].Terisi = len(out[i].Mahasiswa)
	}
	return out, nil
}

func (a *app) handleDosenKelas(w http.ResponseWriter, r *http.Request) {
	items, err := a.dosenKelasData(r.Context(), currentDosenID(r))
	if err != nil {
		serverError(w, "Gagal memuat kelas", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"periode": a.activeSemester(),
		"kelas":   items,
	})
}

func dayOffset(from, to int) int {
	offset := (to - from + 7) % 7
	if offset == 0 {
		offset = 7
	}
	return offset
}

func (a *app) handleDosenDashboard(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	dosenID := currentDosenID(r)
	dosen, err := a.dosenDTO(ctx, dosenID)
	if err != nil {
		serverError(w, "Gagal memuat profil dosen", err)
		return
	}
	bimbingan, err := a.bimbinganData(ctx, dosenID)
	if err != nil {
		serverError(w, "Gagal memuat bimbingan", err)
		return
	}
	kelas, err := a.dosenKelasData(ctx, dosenID)
	if err != nil {
		serverError(w, "Gagal memuat kelas", err)
		return
	}
	menunggu := 0
	for _, b := range bimbingan {
		if b.KRS.Status == "DIAJUKAN" {
			menunggu++
		}
	}

	dayOrder := map[string]int{"Senin": 0, "Selasa": 1, "Rabu": 2, "Kamis": 3, "Jumat": 4, "Sabtu": 5, "Minggu": 6}
	todayName := [...]string{"Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"}[time.Now().In(a.loc).Weekday()]
	hariIni := make([]dosenKelasDTO, 0)
	bestOffset := 8
	for _, k := range kelas {
		if k.Jadwal == nil {
			continue
		}
		if k.Jadwal.Hari == todayName {
			hariIni = append(hariIni, k)
		} else {
			if offset := dayOffset(dayOrder[todayName], dayOrder[k.Jadwal.Hari]); offset < bestOffset {
				bestOffset = offset
			}
		}
	}
	sort.Slice(hariIni, func(i, j int) bool { return hariIni[i].Jadwal.JamMulai < hariIni[j].Jadwal.JamMulai })
	berikutnya := make([]dosenKelasDTO, 0)
	if bestOffset < 8 {
		for _, k := range kelas {
			if k.Jadwal == nil || k.Jadwal.Hari == todayName {
				continue
			}
			if dayOffset(dayOrder[todayName], dayOrder[k.Jadwal.Hari]) == bestOffset {
				berikutnya = append(berikutnya, k)
			}
		}
		sort.Slice(berikutnya, func(i, j int) bool {
			return berikutnya[i].Jadwal.JamMulai < berikutnya[j].Jadwal.JamMulai
		})
	}

	writeJSON(w, http.StatusOK, dosenDashboardDTO{
		Dosen:            dosen,
		Periode:          a.activeSemester(),
		Bimbingan:        len(bimbingan),
		Menunggu:         menunggu,
		Kelas:            len(kelas),
		JadwalHariIni:    hariIni,
		JadwalBerikutnya: berikutnya,
		Pengumuman: []string{
			"Batas persetujuan KRS Semester Ganjil 2026/2027: 30 Oktober 2026.",
			"Input nilai dapat dilakukan setelah KRS mahasiswa disetujui.",
			"Perubahan nilai setelah periode penilaian ditutup dilayani Bagian Akademik.",
		},
	})
}

type krsDecisionRequest struct {
	MahasiswaID string `json:"mahasiswaId"`
	Catatan     string `json:"catatan"`
}

func (a *app) advisedStudent(ctx context.Context, dosenID, mahasiswaID string) (*db.MahasiswaModel, error) {
	return a.db.Mahasiswa.FindFirst(
		db.Mahasiswa.ID.Equals(mahasiswaID),
		db.Mahasiswa.DosenWaliID.Equals(dosenID),
	).Exec(ctx)
}

func (a *app) bimbinganItem(ctx context.Context, m *db.MahasiswaModel) (*bimbinganDTO, error) {
	krs, err := a.krsData(ctx, m.ID)
	if err != nil {
		return nil, err
	}
	return &bimbinganDTO{
		MahasiswaID: m.ID,
		Nim:         m.Nim,
		Nama:        m.Nama,
		Email:       m.Email,
		Status:      m.Status,
		Angkatan:    m.Angkatan,
		Semester:    m.Semester,
		KRS:         *krs,
	}, nil
}

func (a *app) decideKRS(w http.ResponseWriter, r *http.Request, status string) {
	var req krsDecisionRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	catatan := strings.TrimSpace(req.Catatan)
	if status == "DITOLAK" && catatan == "" {
		writeErr(w, http.StatusBadRequest, "Catatan penolakan wajib diisi")
		return
	}
	if len(catatan) > 255 {
		writeErr(w, http.StatusBadRequest, "Catatan maksimal 255 karakter")
		return
	}
	ctx := r.Context()
	m, err := a.advisedStudent(ctx, currentDosenID(r), strings.TrimSpace(req.MahasiswaID))
	if err != nil {
		writeErr(w, http.StatusForbidden, "Mahasiswa bukan bimbingan Anda")
		return
	}
	rows, err := a.krsRows(ctx, m.ID, a.active.TahunAkademik, a.active.Semester)
	if err != nil {
		serverError(w, "Gagal membaca KRS", err)
		return
	}
	if len(rows) == 0 {
		writeErr(w, http.StatusBadRequest, "Mahasiswa belum mengajukan KRS")
		return
	}
	if krsStatus(entriesOf(rows)) != "DIAJUKAN" {
		writeErr(w, http.StatusConflict, "Tidak ada KRS yang menunggu persetujuan")
		return
	}
	params := []db.KrsSetParam{db.Krs.Status.Set(status)}
	if catatan != "" {
		params = append(params, db.Krs.Catatan.Set(catatan))
	}
	if _, err := a.db.Krs.FindMany(
		db.Krs.MahasiswaID.Equals(m.ID),
		db.Krs.TahunAkademik.Equals(a.active.TahunAkademik),
		db.Krs.Semester.Equals(a.active.Semester),
	).Update(params...).Exec(ctx); err != nil {
		serverError(w, "Gagal memperbarui KRS", err)
		return
	}
	item, err := a.bimbinganItem(ctx, m)
	if err != nil {
		serverError(w, "KRS tersimpan tetapi gagal dimuat ulang", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"mahasiswa": item})
}

func entriesOf(rows []db.KrsModel) []krsEntryDTO {
	out := make([]krsEntryDTO, 0, len(rows))
	for _, row := range rows {
		out = append(out, toKrsEntry(row))
	}
	return out
}

func (a *app) handleDosenApproveKRS(w http.ResponseWriter, r *http.Request) {
	a.decideKRS(w, r, "DISETUJUI")
}

func (a *app) handleDosenRejectKRS(w http.ResponseWriter, r *http.Request) {
	a.decideKRS(w, r, "DITOLAK")
}

type nilaiInput struct {
	KrsID      string  `json:"krsId"`
	NilaiAngka float64 `json:"nilaiAngka"`
}

type nilaiRequest struct {
	Nilai []nilaiInput `json:"nilai"`
}

func gradeFromScore(score float64) (string, float64) {
	switch {
	case score >= 85:
		return "A", 4.0
	case score >= 80:
		return "A-", 3.7
	case score >= 75:
		return "B+", 3.3
	case score >= 70:
		return "B", 3.0
	case score >= 65:
		return "B-", 2.7
	case score >= 60:
		return "C+", 2.3
	case score >= 55:
		return "C", 2.0
	case score >= 40:
		return "D", 1.0
	default:
		return "E", 0.0
	}
}

func (a *app) handleSaveNilai(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	kelasID := r.PathValue("kelasId")
	kelas, err := a.db.Kelas.FindUnique(db.Kelas.ID.Equals(kelasID)).Exec(ctx)
	if err != nil || kelas.DosenID != currentDosenID(r) {
		writeErr(w, http.StatusForbidden, "Kelas bukan milik Anda")
		return
	}
	var req nilaiRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	if len(req.Nilai) == 0 {
		writeErr(w, http.StatusBadRequest, "Tidak ada nilai yang dikirim")
		return
	}

	queries := make([]db.PrismaTransaction, 0, len(req.Nilai))
	seen := map[string]bool{}
	for _, item := range req.Nilai {
		if seen[item.KrsID] {
			continue
		}
		seen[item.KrsID] = true
		if item.NilaiAngka < 0 || item.NilaiAngka > 100 {
			writeErr(w, http.StatusBadRequest, "Nilai harus berada di antara 0 dan 100")
			return
		}
		row, err := a.db.Krs.FindUnique(db.Krs.ID.Equals(item.KrsID)).Exec(ctx)
		if err != nil || row.KelasID != kelasID {
			writeErr(w, http.StatusBadRequest, "Peserta tidak terdaftar pada kelas ini")
			return
		}
		if row.Status != "DISETUJUI" {
			writeErr(w, http.StatusConflict, "Nilai hanya dapat diisi untuk KRS yang sudah disetujui")
			return
		}
		huruf, bobot := gradeFromScore(item.NilaiAngka)
		queries = append(queries, a.db.Nilai.UpsertOne(
			db.Nilai.KrsID.Equals(item.KrsID),
		).Create(
			db.Nilai.NilaiHuruf.Set(huruf),
			db.Nilai.Bobot.Set(bobot),
			db.Nilai.Krs.Link(db.Krs.ID.Equals(item.KrsID)),
			db.Nilai.NilaiAngka.Set(item.NilaiAngka),
		).Update(
			db.Nilai.NilaiHuruf.Set(huruf),
			db.Nilai.Bobot.Set(bobot),
			db.Nilai.NilaiAngka.Set(item.NilaiAngka),
		).Tx())
	}
	if err := a.db.Prisma.Transaction(queries...).Exec(ctx); err != nil {
		serverError(w, "Gagal menyimpan nilai", err)
		return
	}
	classes, err := a.dosenKelasData(ctx, currentDosenID(r))
	if err != nil {
		serverError(w, "Nilai tersimpan tetapi gagal dimuat ulang", err)
		return
	}
	for _, k := range classes {
		if k.ID == kelasID {
			writeJSON(w, http.StatusOK, map[string]any{"kelas": k})
			return
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}
