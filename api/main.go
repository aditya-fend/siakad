package main

import (
	"context"
	"flag"
	"log"
	"net/http"
	"os"
	"runtime/debug"
	"time"

	"siakad/api/db"
)

func main() {
	seedFlag := flag.Bool("seed", false, "reset dan isi ulang data demo")
	flag.Parse()

	client := db.NewClient()
	if err := connectWithRetry(client); err != nil {
		log.Fatalf("database tidak dapat dihubungi: %v", err)
	}
	defer func() {
		if err := client.Prisma.Disconnect(); err != nil {
			log.Printf("disconnect: %v", err)
		}
	}()

	loc, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		loc = time.FixedZone("WIB", 7*60*60)
	}
	a := &app{
		db:        client,
		jwtSecret: []byte(env("JWT_SECRET", "unan-siakad-dev-secret")),
		secure:    envBool("COOKIE_SECURE"),
		active: semesterDTO{
			TahunAkademik: env("ACTIVE_TAHUN", "2026/2027"),
			Semester:      env("ACTIVE_SEMESTER", "GANJIL"),
			Aktif:         true,
		},
		loc: loc,
	}

	ctx := context.Background()
	count, err := client.Mahasiswa.FindMany().Exec(ctx)
	must(err)
	if *seedFlag || len(count) == 0 {
		log.Println("menyiapkan data demo SIAKAD UNAN...")
		if err := seed(ctx, client); err != nil {
			log.Fatalf("seed gagal: %v", err)
		}
		log.Println("data demo siap. Login mahasiswa: 202401001 / unan2026 · dosen: 0612019001 / dosen2026")
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "service": "siakad-unan-api", "time": time.Now().In(loc)})
	})
	mux.HandleFunc("POST /api/auth/login", a.handleLogin)
	mux.HandleFunc("POST /api/auth/logout", a.handleLogout)
	mux.HandleFunc("GET /api/me", a.requireAuth(a.handleMe))
	mux.HandleFunc("PATCH /api/me", a.requireAuth(a.handleUpdateProfile))
	mux.HandleFunc("GET /api/semesters", a.requireAuth(a.handleSemesters))
	mux.HandleFunc("GET /api/dashboard", a.requireAuth(a.handleDashboard))
	mux.HandleFunc("GET /api/krs", a.requireAuth(a.handleKRS))
	mux.HandleFunc("PUT /api/krs", a.requireAuth(a.handleSaveKRS))
	mux.HandleFunc("GET /api/khs", a.requireAuth(a.handleKHS))
	mux.HandleFunc("GET /api/jadwal", a.requireAuth(a.handleJadwal))
	mux.HandleFunc("GET /api/dosen/me", a.requireDosen(a.handleDosenMe))
	mux.HandleFunc("GET /api/dosen/dashboard", a.requireDosen(a.handleDosenDashboard))
	mux.HandleFunc("GET /api/dosen/bimbingan", a.requireDosen(a.handleDosenBimbingan))
	mux.HandleFunc("POST /api/dosen/krs/approve", a.requireDosen(a.handleDosenApproveKRS))
	mux.HandleFunc("POST /api/dosen/krs/reject", a.requireDosen(a.handleDosenRejectKRS))
	mux.HandleFunc("GET /api/dosen/kelas", a.requireDosen(a.handleDosenKelas))
	mux.HandleFunc("PUT /api/dosen/kelas/{kelasId}/nilai", a.requireDosen(a.handleSaveNilai))

	srv := &http.Server{
		Addr:              ":" + env("PORT", "8080"),
		Handler:           recoverer(logger(mux)),
		ReadHeaderTimeout: 5 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("SIAKAD UNAN API berjalan di %s", srv.Addr)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}

func connectWithRetry(client *db.PrismaClient) error {
	var err error
	for i := 0; i < 20; i++ {
		if err = client.Prisma.Connect(); err == nil {
			return nil
		}
		time.Sleep(time.Second)
	}
	return err
}

func must(err error) {
	if err != nil {
		log.Fatal(err)
	}
}

func serverError(w http.ResponseWriter, msg string, err error) {
	log.Printf("%s: %v", msg, err)
	writeErr(w, http.StatusInternalServerError, msg)
}

func logger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start).Round(time.Millisecond))
	})
}

func recoverer(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				log.Printf("panic: %v\n%s", v, debug.Stack())
				writeErr(w, http.StatusInternalServerError, "Terjadi kesalahan pada server")
			}
		}()
		next.ServeHTTP(w, r)
	})
}

var _ = os.Getenv
