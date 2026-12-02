package main

import (
	"context"
	"net/http"
	"net/mail"
	"sort"
	"strings"
	"time"

	"siakad/api/db"
)

type krsEntryDTO struct {
	ID         string     `json:"id"`
	KelasID    string     `json:"kelasId"`
	Kode       string     `json:"kode"`
	MataKuliah string     `json:"mataKuliah"`
	SKS        int        `json:"sks"`
	Dosen      string     `json:"dosen"`
	Jadwal     *jadwalDTO `json:"jadwal"`
	Status     string     `json:"status"`
	NilaiHuruf string     `json:"nilaiHuruf"`
}

type krsResponse struct {
	Periode semesterDTO       `json:"periode"`
	Status  string            `json:"status"`
	Catatan string            `json:"catatan"`
	SKS     int               `json:"sks"`
	MaxSKS  int               `json:"maxSks"`
	Entries []krsEntryDTO     `json:"entries"`
	Classes []kelasRingkasDTO `json:"classes"`
}

func (a *app) semesterList(ctx context.Context) []semesterDTO {
	rows, err := a.db.Kelas.FindMany().Exec(ctx)
	if err != nil {
		return []semesterDTO{a.activeSemester()}
	}
	seen := map[string]bool{}
	var out []semesterDTO
	for _, k := range rows {
		key := k.TahunAkademik + "|" + k.Semester
		if seen[key] {
			continue
		}
		seen[key] = true
		out = append(out, semesterDTO{
			TahunAkademik: k.TahunAkademik,
			Semester:      k.Semester,
			Label:         semesterLabel(k.TahunAkademik, k.Semester),
			Aktif:         k.TahunAkademik == a.active.TahunAkademik && k.Semester == a.active.Semester,
		})
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].TahunAkademik != out[j].TahunAkademik {
			return out[i].TahunAkademik > out[j].TahunAkademik
		}
		return out[i].Semester == "GENAP" && out[j].Semester != "GENAP"
	})
	if len(out) == 0 {
		out = append(out, a.activeSemester())
	}
	return out
}

func (a *app) handleSemesters(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"semesters": a.semesterList(r.Context())})
}

func (a *app) krsRows(ctx context.Context, id, tahun, semester string) ([]db.KrsModel, error) {
	return a.db.Krs.FindMany(
		db.Krs.MahasiswaID.Equals(id),
		db.Krs.TahunAkademik.Equals(tahun),
		db.Krs.Semester.Equals(semester),
	).With(
		db.Krs.Kelas.Fetch().With(
			db.Kelas.MataKuliah.Fetch(),
			db.Kelas.Dosen.Fetch(),
			db.Kelas.Jadwal.Fetch(),
		),
		db.Krs.Nilai.Fetch(),
	).OrderBy(db.Krs.CreatedAt.Order(db.SortOrderAsc)).Exec(ctx)
}

func kelasJadwal(k *db.KelasModel) *db.JadwalModel {
	if k == nil {
		return nil
	}
	j, ok := k.Jadwal()
	if !ok {
		return nil
	}
	return j
}

func toJadwal(j *db.JadwalModel) *jadwalDTO {
	if j == nil {
		return nil
	}
	return &jadwalDTO{Hari: j.Hari, JamMulai: j.JamMulai, JamSelesai: j.JamSelesai, Ruang: j.Ruang}
}

func toKrsEntry(row db.KrsModel) krsEntryDTO {
	k := row.Kelas()
	mk := k.MataKuliah()
	out := krsEntryDTO{
		ID:         row.ID,
		KelasID:    k.ID,
		Kode:       mk.Kode,
		MataKuliah: mk.Nama,
		SKS:        mk.Sks,
		Dosen:      k.Dosen().Nama,
		Jadwal:     toJadwal(kelasJadwal(k)),
		Status:     row.Status,
	}
	if n, ok := row.Nilai(); ok {
		out.NilaiHuruf = n.NilaiHuruf
	}
	return out
}

func krsStatus(entries []krsEntryDTO) string {
	if len(entries) == 0 {
		return "BELUM"
	}
	status := "DISETUJUI"
	for _, e := range entries {
		if e.Status == "DITOLAK" {
			return "DITOLAK"
		}
		if e.Status == "DIAJUKAN" {
			status = "DIAJUKAN"
		}
	}
	return status
}

func (a *app) krsData(ctx context.Context, id string) (*krsResponse, error) {
	rows, err := a.krsRows(ctx, id, a.active.TahunAkademik, a.active.Semester)
	if err != nil {
		return nil, err
	}
	entries := make([]krsEntryDTO, 0, len(rows))
	totalSKS := 0
	for _, row := range rows {
		e := toKrsEntry(row)
		entries = append(entries, e)
		totalSKS += e.SKS
	}
	selected := map[string]bool{}
	for _, e := range entries {
		selected[e.KelasID] = true
	}

	student, err := a.db.Mahasiswa.FindUnique(db.Mahasiswa.ID.Equals(id)).Exec(ctx)
	if err != nil {
		return nil, err
	}
	allClasses, err := a.db.Kelas.FindMany(
		db.Kelas.TahunAkademik.Equals(a.active.TahunAkademik),
		db.Kelas.Semester.Equals(a.active.Semester),
	).With(
		db.Kelas.MataKuliah.Fetch(),
		db.Kelas.Dosen.Fetch(),
		db.Kelas.Jadwal.Fetch(),
	).Exec(ctx)
	if err != nil {
		return nil, err
	}
	allKrs, err := a.db.Krs.FindMany(
		db.Krs.TahunAkademik.Equals(a.active.TahunAkademik),
		db.Krs.Semester.Equals(a.active.Semester),
	).Exec(ctx)
	if err != nil {
		return nil, err
	}
	filled := map[string]int{}
	for _, k := range allKrs {
		filled[k.KelasID]++
	}
	classes := make([]kelasRingkasDTO, 0, len(allClasses))
	for _, k := range allClasses {
		mk := k.MataKuliah()
		if mk.ProdiID != student.ProdiID {
			continue
		}
		classes = append(classes, kelasRingkasDTO{
			ID:         k.ID,
			Kode:       k.Kode,
			MataKuliah: mk.Nama,
			KodeMK:     mk.Kode,
			SKS:        mk.Sks,
			Semester:   mk.Semester,
			Dosen:      k.Dosen().Nama,
			Jadwal:     toJadwal(kelasJadwal(&k)),
			Kapasitas:  k.Kapasitas,
			Terisi:     filled[k.ID],
			Selected:   selected[k.ID],
		})
	}
	sort.Slice(classes, func(i, j int) bool {
		if classes[i].Semester != classes[j].Semester {
			return classes[i].Semester < classes[j].Semester
		}
		return classes[i].KodeMK < classes[j].KodeMK
	})
	catatan := ""
	if len(rows) > 0 {
		if c, ok := rows[0].Catatan(); ok {
			catatan = c
		}
	}
	return &krsResponse{
		Periode: a.activeSemester(),
		Status:  krsStatus(entries),
		Catatan: catatan,
		SKS:     totalSKS,
		MaxSKS:  maxSKS,
		Entries: entries,
		Classes: classes,
	}, nil
}

func (a *app) handleKRS(w http.ResponseWriter, r *http.Request) {
	data, err := a.krsData(r.Context(), currentStudentID(r))
	if err != nil {
		serverError(w, "Gagal memuat KRS", err)
		return
	}
	writeJSON(w, http.StatusOK, data)
}

type saveKRSRequest struct {
	KelasIDs []string `json:"kelasIds"`
}

func (a *app) handleSaveKRS(w http.ResponseWriter, r *http.Request) {
	var req saveKRSRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	id := currentStudentID(r)
	student, err := a.db.Mahasiswa.FindUnique(db.Mahasiswa.ID.Equals(id)).Exec(r.Context())
	if err != nil {
		writeErr(w, http.StatusUnauthorized, "Sesi tidak valid")
		return
	}
	existing, err := a.krsRows(r.Context(), id, a.active.TahunAkademik, a.active.Semester)
	if err != nil {
		serverError(w, "Gagal membaca KRS", err)
		return
	}
	for _, row := range existing {
		if _, ok := row.Nilai(); ok {
			writeErr(w, http.StatusConflict, "KRS sudah dinilai dan tidak dapat diubah")
			return
		}
	}

	ids := uniqueStrings(req.KelasIDs)
	classes := make([]db.KelasModel, 0, len(ids))
	for _, kelasID := range ids {
		k, err := a.db.Kelas.FindUnique(db.Kelas.ID.Equals(kelasID)).With(
			db.Kelas.MataKuliah.Fetch(),
			db.Kelas.Jadwal.Fetch(),
		).Exec(r.Context())
		if err != nil {
			writeErr(w, http.StatusBadRequest, "Kelas tidak ditemukan")
			return
		}
		if k.TahunAkademik != a.active.TahunAkademik || k.Semester != a.active.Semester {
			writeErr(w, http.StatusBadRequest, "Kelas bukan bagian dari periode aktif")
			return
		}
		mk := k.MataKuliah()
		if mk.ProdiID != student.ProdiID {
			writeErr(w, http.StatusBadRequest, "Kelas bukan milik program studi Anda")
			return
		}
		classes = append(classes, *k)
	}

	total := 0
	for _, k := range classes {
		total += k.MataKuliah().Sks
	}
	if total > maxSKS {
		writeErr(w, http.StatusBadRequest, "Total SKS melebihi batas 24 SKS")
		return
	}
	for i := 0; i < len(classes); i++ {
		for j := i + 1; j < len(classes); j++ {
			if schedulesConflict(kelasJadwal(&classes[i]), kelasJadwal(&classes[j])) {
				writeErr(w, http.StatusConflict, "Jadwal bentrok: "+classes[i].MataKuliah().Nama+" dan "+classes[j].MataKuliah().Nama)
				return
			}
		}
	}

	queries := make([]db.PrismaTransaction, 0, len(classes)+1)
	queries = append(queries, a.db.Krs.FindMany(
		db.Krs.MahasiswaID.Equals(id),
		db.Krs.TahunAkademik.Equals(a.active.TahunAkademik),
		db.Krs.Semester.Equals(a.active.Semester),
	).Delete().Tx())
	for _, k := range classes {
		queries = append(queries, a.db.Krs.CreateOne(
			db.Krs.TahunAkademik.Set(a.active.TahunAkademik),
			db.Krs.Semester.Set(a.active.Semester),
			db.Krs.Mahasiswa.Link(db.Mahasiswa.ID.Equals(id)),
			db.Krs.Kelas.Link(db.Kelas.ID.Equals(k.ID)),
			db.Krs.Status.Set("DIAJUKAN"),
		).Tx())
	}
	if err := a.db.Prisma.Transaction(queries...).Exec(r.Context()); err != nil {
		serverError(w, "Gagal menyimpan KRS", err)
		return
	}
	data, err := a.krsData(r.Context(), id)
	if err != nil {
		serverError(w, "KRS tersimpan tetapi gagal dimuat ulang", err)
		return
	}
	writeJSON(w, http.StatusOK, data)
}

func schedulesConflict(a, b *db.JadwalModel) bool {
	if a == nil || b == nil || !strings.EqualFold(a.Hari, b.Hari) {
		return false
	}
	return minutes(a.JamMulai) < minutes(b.JamSelesai) && minutes(b.JamMulai) < minutes(a.JamSelesai)
}

func minutes(hhmm string) int {
	t, err := time.Parse("15:04", hhmm)
	if err != nil {
		return 0
	}
	return t.Hour()*60 + t.Minute()
}

func uniqueStrings(in []string) []string {
	seen := map[string]bool{}
	out := make([]string, 0, len(in))
	for _, s := range in {
		s = strings.TrimSpace(s)
		if s != "" && !seen[s] {
			seen[s] = true
			out = append(out, s)
		}
	}
	return out
}

type dashboardDTO struct {
	Student          *mahasiswaDTO `json:"student"`
	Periode          semesterDTO   `json:"periode"`
	IPK              float64       `json:"ipk"`
	SKS              int           `json:"sks"`
	SKSLulus         int           `json:"sksLulus"`
	SKSAktif         int           `json:"sksAktif"`
	StatusKRS        string        `json:"statusKrs"`
	JadwalHariIni    []krsEntryDTO `json:"jadwalHariIni"`
	JadwalBerikutnya []krsEntryDTO `json:"jadwalBerikutnya"`
	Pengumuman       []string      `json:"pengumuman"`
}

func (a *app) handleDashboard(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	id := currentStudentID(r)
	student, err := a.studentDTO(ctx, id)
	if err != nil {
		serverError(w, "Gagal memuat profil", err)
		return
	}
	rows, err := a.krsRows(ctx, id, a.active.TahunAkademik, a.active.Semester)
	if err != nil {
		serverError(w, "Gagal memuat KRS", err)
		return
	}
	entries := make([]krsEntryDTO, 0, len(rows))
	for _, row := range rows {
		entries = append(entries, toKrsEntry(row))
	}
	all, err := a.db.Krs.FindMany(
		db.Krs.MahasiswaID.Equals(id),
		db.Krs.Status.Equals("DISETUJUI"),
	).With(
		db.Krs.Kelas.Fetch().With(db.Kelas.MataKuliah.Fetch()),
		db.Krs.Nilai.Fetch(),
	).Exec(ctx)
	if err != nil {
		serverError(w, "Gagal menghitung indeks", err)
		return
	}
	ipk, totalSKS, lulus := calculateIPK(all)
	todayName := [...]string{"Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"}[time.Now().In(a.loc).Weekday()]
	hariIni := make([]krsEntryDTO, 0)
	for _, row := range rows {
		if j := kelasJadwal(row.Kelas()); j != nil && j.Hari == todayName {
			hariIni = append(hariIni, toKrsEntry(row))
		}
	}
	sort.Slice(hariIni, func(i, j int) bool {
		if hariIni[i].Jadwal == nil || hariIni[j].Jadwal == nil {
			return false
		}
		return hariIni[i].Jadwal.JamMulai < hariIni[j].Jadwal.JamMulai
	})
	dayOrder := map[string]int{"Senin": 0, "Selasa": 1, "Rabu": 2, "Kamis": 3, "Jumat": 4, "Sabtu": 5, "Minggu": 6}
	todayIdx := dayOrder[todayName]
	bestOffset := 8
	for _, row := range rows {
		if j := kelasJadwal(row.Kelas()); j != nil {
			offset := (dayOrder[j.Hari] - todayIdx + 7) % 7
			if offset == 0 {
				offset = 7
			}
			if offset < bestOffset {
				bestOffset = offset
			}
		}
	}
	berikutnya := make([]krsEntryDTO, 0)
	if bestOffset < 8 {
		for _, row := range rows {
			j := kelasJadwal(row.Kelas())
			if j == nil {
				continue
			}
			offset := (dayOrder[j.Hari] - todayIdx + 7) % 7
			if offset == 0 {
				offset = 7
			}
			if offset == bestOffset {
				berikutnya = append(berikutnya, toKrsEntry(row))
			}
		}
		sort.Slice(berikutnya, func(i, j int) bool {
			if berikutnya[i].Jadwal == nil || berikutnya[j].Jadwal == nil {
				return false
			}
			return berikutnya[i].Jadwal.JamMulai < berikutnya[j].Jadwal.JamMulai
		})
	}
	writeJSON(w, http.StatusOK, dashboardDTO{
		Student:          student,
		Periode:          a.activeSemester(),
		IPK:              ipk,
		SKS:              totalSKS,
		SKSLulus:         lulus,
		SKSAktif:         sumSKS(entries),
		StatusKRS:        krsStatus(entries),
		JadwalHariIni:    hariIni,
		JadwalBerikutnya: berikutnya,
		Pengumuman: []string{
			"Revisi KRS Semester Ganjil 2026/2027 dilayani hingga 30 Oktober 2026.",
			"Ujian Tengah Semester dimulai 9 November 2026. Cek jadwal per mata kuliah.",
			"Beasiswa prestasi UNAN dibuka sampai 15 November 2026 melalui kemahasiswaan.",
		},
	})
}

func sumSKS(entries []krsEntryDTO) int {
	total := 0
	for _, e := range entries {
		total += e.SKS
	}
	return total
}

func calculateIPK(rows []db.KrsModel) (ipk float64, totalSKS, lulus int) {
	var mutu, sks float64
	for _, row := range rows {
		n, ok := row.Nilai()
		if !ok {
			continue
		}
		s := row.Kelas().MataKuliah().Sks
		sks += float64(s)
		mutu += n.Bobot * float64(s)
		totalSKS += s
		if n.NilaiHuruf != "E" {
			lulus += s
		}
	}
	if sks > 0 {
		ipk = mutu / sks
	}
	return
}

type khsPeriodDTO struct {
	Tahun    string          `json:"tahunAkademik"`
	Semester string          `json:"semester"`
	Label    string          `json:"label"`
	IPS      float64         `json:"ips"`
	SKS      int             `json:"sks"`
	Mutu     float64         `json:"mutu"`
	Entries  []nilaiEntryDTO `json:"entries"`
}

func (a *app) handleKHS(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	id := currentStudentID(r)
	rows, err := a.db.Krs.FindMany(
		db.Krs.MahasiswaID.Equals(id),
	).With(
		db.Krs.Kelas.Fetch().With(db.Kelas.MataKuliah.Fetch()),
		db.Krs.Nilai.Fetch(),
	).Exec(ctx)
	if err != nil {
		serverError(w, "Gagal memuat KHS", err)
		return
	}
	groups := map[string]*khsPeriodDTO{}
	for _, row := range rows {
		key := row.TahunAkademik + "|" + row.Semester
		p := groups[key]
		if p == nil {
			p = &khsPeriodDTO{
				Tahun:    row.TahunAkademik,
				Semester: row.Semester,
				Label:    semesterLabel(row.TahunAkademik, row.Semester),
			}
			groups[key] = p
		}
		mk := row.Kelas().MataKuliah()
		e := nilaiEntryDTO{Kode: mk.Kode, MataKuliah: mk.Nama, SKS: mk.Sks}
		if n, ok := row.Nilai(); ok {
			if v, ok := n.NilaiAngka(); ok {
				e.NilaiAngka = &v
			}
			e.NilaiHuruf = n.NilaiHuruf
			e.Bobot = n.Bobot
			p.Mutu += n.Bobot * float64(mk.Sks)
			p.SKS += mk.Sks
		}
		p.Entries = append(p.Entries, e)
	}
	periods := make([]*khsPeriodDTO, 0, len(groups))
	for _, p := range groups {
		if p.SKS > 0 {
			p.IPS = p.Mutu / float64(p.SKS)
		}
		periods = append(periods, p)
	}
	sort.Slice(periods, func(i, j int) bool {
		if periods[i].Tahun != periods[j].Tahun {
			return periods[i].Tahun > periods[j].Tahun
		}
		return periods[i].Semester == "GENAP" && periods[j].Semester != "GENAP"
	})
	ipk, totalSKS, lulus := calculateIPK(rows)
	writeJSON(w, http.StatusOK, map[string]any{
		"periods":  periods,
		"ipk":      ipk,
		"totalSks": totalSKS,
		"sksLulus": lulus,
	})
}

func (a *app) handleJadwal(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	id := currentStudentID(r)
	tahun := r.URL.Query().Get("tahun")
	semester := r.URL.Query().Get("semester")
	if tahun == "" || semester == "" {
		tahun, semester = a.active.TahunAkademik, a.active.Semester
	}
	rows, err := a.krsRows(ctx, id, tahun, semester)
	if err != nil {
		serverError(w, "Gagal memuat jadwal", err)
		return
	}
	days := []string{"Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"}
	items := map[string][]krsEntryDTO{}
	for _, row := range rows {
		e := toKrsEntry(row)
		if e.Jadwal != nil {
			items[e.Jadwal.Hari] = append(items[e.Jadwal.Hari], e)
		}
	}
	type dayDTO struct {
		Hari  string        `json:"hari"`
		Items []krsEntryDTO `json:"items"`
	}
	out := make([]dayDTO, 0, len(days))
	for _, d := range days {
		if len(items[d]) == 0 {
			continue
		}
		sort.Slice(items[d], func(i, j int) bool { return items[d][i].Jadwal.JamMulai < items[d][j].Jadwal.JamMulai })
		out = append(out, dayDTO{Hari: d, Items: items[d]})
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"periode": semesterDTO{TahunAkademik: tahun, Semester: semester, Label: semesterLabel(tahun, semester)},
		"days":    out,
	})
}

type updateProfileRequest struct {
	Email        *string `json:"email"`
	Telepon      *string `json:"telepon"`
	Alamat       *string `json:"alamat"`
	TempatLahir  *string `json:"tempatLahir"`
	TanggalLahir *string `json:"tanggalLahir"`
}

func (a *app) handleUpdateProfile(w http.ResponseWriter, r *http.Request) {
	var req updateProfileRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	id := currentStudentID(r)
	var params []db.MahasiswaSetParam
	if req.Email != nil {
		email := strings.TrimSpace(*req.Email)
		if _, err := mail.ParseAddress(email); err != nil || !strings.Contains(email, ".") {
			writeErr(w, http.StatusBadRequest, "Alamat email tidak valid")
			return
		}
		other, err := a.db.Mahasiswa.FindFirst(db.Mahasiswa.Email.Equals(email), db.Mahasiswa.ID.Not(id)).Exec(r.Context())
		if err == nil && other != nil {
			writeErr(w, http.StatusConflict, "Email sudah dipakai mahasiswa lain")
			return
		}
		params = append(params, db.Mahasiswa.Email.Set(email))
	}
	if req.Telepon != nil {
		if len(*req.Telepon) > 25 {
			writeErr(w, http.StatusBadRequest, "Nomor telepon terlalu panjang")
			return
		}
		params = append(params, db.Mahasiswa.Telepon.Set(strings.TrimSpace(*req.Telepon)))
	}
	if req.Alamat != nil {
		if len(*req.Alamat) > 255 {
			writeErr(w, http.StatusBadRequest, "Alamat terlalu panjang")
			return
		}
		params = append(params, db.Mahasiswa.Alamat.Set(strings.TrimSpace(*req.Alamat)))
	}
	if req.TempatLahir != nil {
		params = append(params, db.Mahasiswa.TempatLahir.Set(strings.TrimSpace(*req.TempatLahir)))
	}
	if req.TanggalLahir != nil && *req.TanggalLahir != "" {
		t, err := time.Parse("2006-01-02", *req.TanggalLahir)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "Tanggal lahir tidak valid")
			return
		}
		params = append(params, db.Mahasiswa.TanggalLahir.Set(db.DateTime(t)))
	}
	if len(params) == 0 {
		writeErr(w, http.StatusBadRequest, "Tidak ada perubahan")
		return
	}
	if _, err := a.db.Mahasiswa.FindUnique(db.Mahasiswa.ID.Equals(id)).Update(params...).Exec(r.Context()); err != nil {
		serverError(w, "Gagal menyimpan profil", err)
		return
	}
	student, err := a.studentDTO(r.Context(), id)
	if err != nil {
		serverError(w, "Profil tersimpan tetapi gagal dimuat", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"student": student})
}
