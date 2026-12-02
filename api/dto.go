package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"siakad/api/db"
)

const maxSKS = 24

type semesterDTO struct {
	TahunAkademik string `json:"tahunAkademik"`
	Semester      string `json:"semester"`
	Label         string `json:"label"`
	Aktif         bool   `json:"aktif"`
}

type fakultasDTO struct {
	Kode string `json:"kode"`
	Nama string `json:"nama"`
}

type prodiDTO struct {
	Kode     string      `json:"kode"`
	Nama     string      `json:"nama"`
	Jenjang  string      `json:"jenjang"`
	Gelar    string      `json:"gelar"`
	Fakultas fakultasDTO `json:"fakultas"`
}

type dosenRefDTO struct {
	Nama    string `json:"nama"`
	Nidn    string `json:"nidn"`
	Email   string `json:"email"`
	Jabatan string `json:"jabatan"`
}

type mahasiswaDTO struct {
	ID           string       `json:"id"`
	Nim          string       `json:"nim"`
	Nama         string       `json:"nama"`
	Email        string       `json:"email"`
	Telepon      string       `json:"telepon"`
	Alamat       string       `json:"alamat"`
	TempatLahir  string       `json:"tempatLahir"`
	TanggalLahir string       `json:"tanggalLahir"`
	Angkatan     int          `json:"angkatan"`
	Semester     int          `json:"semester"`
	Status       string       `json:"status"`
	Prodi        prodiDTO     `json:"prodi"`
	DosenWali    *dosenRefDTO `json:"dosenWali"`
}

type jadwalDTO struct {
	Hari       string `json:"hari"`
	JamMulai   string `json:"jamMulai"`
	JamSelesai string `json:"jamSelesai"`
	Ruang      string `json:"ruang"`
}

type kelasRingkasDTO struct {
	ID         string     `json:"id"`
	Kode       string     `json:"kode"`
	MataKuliah string     `json:"mataKuliah"`
	KodeMK     string     `json:"kodeMk"`
	SKS        int        `json:"sks"`
	Semester   int        `json:"semester"`
	Dosen      string     `json:"dosen"`
	Jadwal     *jadwalDTO `json:"jadwal"`
	Kapasitas  int        `json:"kapasitas"`
	Terisi     int        `json:"terisi"`
	Selected   bool       `json:"selected"`
}

type nilaiEntryDTO struct {
	Kode       string   `json:"kode"`
	MataKuliah string   `json:"mataKuliah"`
	SKS        int      `json:"sks"`
	NilaiAngka *float64 `json:"nilaiAngka"`
	NilaiHuruf string   `json:"nilaiHuruf"`
	Bobot      float64  `json:"bobot"`
}

func (a *app) studentDTO(ctx context.Context, id string) (*mahasiswaDTO, error) {
	m, err := a.db.Mahasiswa.FindUnique(db.Mahasiswa.ID.Equals(id)).With(
		db.Mahasiswa.Prodi.Fetch().With(db.Prodi.Fakultas.Fetch()),
		db.Mahasiswa.DosenWali.Fetch(),
	).Exec(ctx)
	if err != nil {
		return nil, err
	}
	telepon, _ := m.Telepon()
	alamat, _ := m.Alamat()
	tempatLahir, _ := m.TempatLahir()
	gelar, _ := m.Prodi().Gelar()
	prodi := m.Prodi()
	fakultas := prodi.Fakultas()
	out := &mahasiswaDTO{
		ID:          m.ID,
		Nim:         m.Nim,
		Nama:        m.Nama,
		Email:       m.Email,
		Telepon:     telepon,
		Alamat:      alamat,
		TempatLahir: tempatLahir,
		Angkatan:    m.Angkatan,
		Semester:    m.Semester,
		Status:      m.Status,
		Prodi: prodiDTO{
			Kode:    prodi.Kode,
			Nama:    prodi.Nama,
			Jenjang: prodi.Jenjang,
			Gelar:   gelar,
			Fakultas: fakultasDTO{
				Kode: fakultas.Kode,
				Nama: fakultas.Nama,
			},
		},
	}
	if t, ok := m.TanggalLahir(); ok {
		out.TanggalLahir = t.Format("2006-01-02")
	}
	if d, ok := m.DosenWali(); ok {
		out.DosenWali = &dosenRefDTO{
			Nama:    d.Nama,
			Nidn:    d.Nidn,
			Email:   d.Email,
			Jabatan: d.Jabatan,
		}
	}
	return out, nil
}

type dosenDTO struct {
	ID      string   `json:"id"`
	Nidn    string   `json:"nidn"`
	Nama    string   `json:"nama"`
	Email   string   `json:"email"`
	Jabatan string   `json:"jabatan"`
	Prodi   prodiDTO `json:"prodi"`
}

func (a *app) dosenDTO(ctx context.Context, id string) (*dosenDTO, error) {
	d, err := a.db.Dosen.FindUnique(db.Dosen.ID.Equals(id)).With(
		db.Dosen.Prodi.Fetch().With(db.Prodi.Fakultas.Fetch()),
	).Exec(ctx)
	if err != nil {
		return nil, err
	}
	gelar, _ := d.Prodi().Gelar()
	prodi := d.Prodi()
	fakultas := prodi.Fakultas()
	return &dosenDTO{
		ID:      d.ID,
		Nidn:    d.Nidn,
		Nama:    d.Nama,
		Email:   d.Email,
		Jabatan: d.Jabatan,
		Prodi: prodiDTO{
			Kode:    prodi.Kode,
			Nama:    prodi.Nama,
			Jenjang: prodi.Jenjang,
			Gelar:   gelar,
			Fakultas: fakultasDTO{
				Kode: fakultas.Kode,
				Nama: fakultas.Nama,
			},
		},
	}, nil
}

type app struct {
	db        *db.PrismaClient
	jwtSecret []byte
	secure    bool
	active    semesterDTO
	loc       *time.Location
}

func semesterLabel(tahun, semester string) string {
	if strings.EqualFold(semester, "GANJIL") {
		return tahun + " · Ganjil"
	}
	return tahun + " · Genap"
}

func (a *app) activeSemester() semesterDTO {
	return semesterDTO{
		TahunAkademik: a.active.TahunAkademik,
		Semester:      a.active.Semester,
		Label:         semesterLabel(a.active.TahunAkademik, a.active.Semester),
		Aktif:         true,
	}
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("encode response: %v", err)
	}
}

func writeErr(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func decodeJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return errors.New("format permintaan tidak valid")
	}
	return nil
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func envBool(key string) bool {
	v, err := strconv.ParseBool(os.Getenv(key))
	return err == nil && v
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}
