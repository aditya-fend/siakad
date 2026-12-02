package main

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"

	"siakad/api/db"
)

const (
	cookieName    = "siakad_session"
	roleMahasiswa = "MAHASISWA"
	roleDosen     = "DOSEN"
)

type ctxKey string

const (
	studentIDKey ctxKey = "studentID"
	dosenIDKey   ctxKey = "dosenID"
)

type sessionClaims struct {
	Role string `json:"role"`
	jwt.RegisteredClaims
}

func (a *app) issueSession(w http.ResponseWriter, id, role string) error {
	now := time.Now()
	claims := sessionClaims{
		Role: role,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   id,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(8 * time.Hour)),
		},
	}
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(a.jwtSecret)
	if err != nil {
		return err
	}
	http.SetCookie(w, &http.Cookie{
		Name:     cookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		Secure:   a.secure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   8 * 60 * 60,
		Expires:  now.Add(8 * time.Hour),
	})
	return nil
}

func (a *app) clearSession(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     cookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   a.secure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
}

func (a *app) session(r *http.Request) (id string, role string, err error) {
	cookie, err := r.Cookie(cookieName)
	if err != nil || cookie.Value == "" {
		return "", "", errors.New("sesi tidak ditemukan")
	}
	token, err := jwt.ParseWithClaims(cookie.Value, &sessionClaims{}, func(t *jwt.Token) (any, error) {
		if t.Method != jwt.SigningMethodHS256 {
			return nil, errors.New("metode token tidak valid")
		}
		return a.jwtSecret, nil
	})
	if err != nil || !token.Valid {
		return "", "", errors.New("sesi kedaluwarsa")
	}
	claims, ok := token.Claims.(*sessionClaims)
	if !ok || claims.Subject == "" {
		return "", "", errors.New("sesi tidak valid")
	}
	role = claims.Role
	if role == "" {
		role = roleMahasiswa
	}
	return claims.Subject, role, nil
}

func (a *app) requireRole(want string, key ctxKey, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, role, err := a.session(r)
		if err != nil || role != want {
			writeErr(w, http.StatusUnauthorized, "Sesi tidak valid")
			return
		}
		ctx := context.WithValue(r.Context(), key, id)
		next(w, r.WithContext(ctx))
	}
}

func (a *app) requireAuth(next http.HandlerFunc) http.HandlerFunc {
	return a.requireRole(roleMahasiswa, studentIDKey, next)
}

func (a *app) requireDosen(next http.HandlerFunc) http.HandlerFunc {
	return a.requireRole(roleDosen, dosenIDKey, next)
}

func currentStudentID(r *http.Request) string {
	id, _ := r.Context().Value(studentIDKey).(string)
	return id
}

func currentDosenID(r *http.Request) string {
	id, _ := r.Context().Value(dosenIDKey).(string)
	return id
}

type loginRequest struct {
	Nim      string `json:"nim"`
	Password string `json:"password"`
}

func (a *app) handleLogin(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	identifier := strings.TrimSpace(req.Nim)
	if identifier == "" || req.Password == "" {
		writeErr(w, http.StatusBadRequest, "NIM/NIDN dan kata sandi wajib diisi")
		return
	}

	m, err := a.db.Mahasiswa.FindUnique(db.Mahasiswa.Nim.Equals(identifier)).Exec(r.Context())
	if err == nil {
		if bcrypt.CompareHashAndPassword([]byte(m.Password), []byte(req.Password)) != nil {
			writeErr(w, http.StatusUnauthorized, "NIM/NIDN atau kata sandi salah")
			return
		}
		if !strings.EqualFold(m.Status, "AKTIF") {
			writeErr(w, http.StatusForbidden, "Akun mahasiswa tidak aktif")
			return
		}
		if err := a.issueSession(w, m.ID, roleMahasiswa); err != nil {
			writeErr(w, http.StatusInternalServerError, "Gagal membuat sesi")
			return
		}
		student, err := a.studentDTO(r.Context(), m.ID)
		if err != nil {
			writeErr(w, http.StatusInternalServerError, "Gagal memuat profil")
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"role": "mahasiswa", "student": student})
		return
	}

	d, err := a.db.Dosen.FindUnique(db.Dosen.Nidn.Equals(identifier)).Exec(r.Context())
	if err != nil {
		writeErr(w, http.StatusUnauthorized, "NIM/NIDN atau kata sandi salah")
		return
	}
	hash, ok := d.Password()
	if !ok || bcrypt.CompareHashAndPassword([]byte(hash), []byte(req.Password)) != nil {
		writeErr(w, http.StatusUnauthorized, "NIM/NIDN atau kata sandi salah")
		return
	}
	if err := a.issueSession(w, d.ID, roleDosen); err != nil {
		writeErr(w, http.StatusInternalServerError, "Gagal membuat sesi")
		return
	}
	dosen, err := a.dosenDTO(r.Context(), d.ID)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "Gagal memuat profil dosen")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"role": "dosen", "dosen": dosen})
}

func (a *app) handleLogout(w http.ResponseWriter, r *http.Request) {
	a.clearSession(w)
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (a *app) handleMe(w http.ResponseWriter, r *http.Request) {
	student, err := a.studentDTO(r.Context(), currentStudentID(r))
	if err != nil {
		writeErr(w, http.StatusUnauthorized, "Sesi tidak valid")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"student":   student,
		"periode":   a.activeSemester(),
		"semesters": a.semesterList(r.Context()),
	})
}
