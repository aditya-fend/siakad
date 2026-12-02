"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { ArrowIcon } from "@/components/Icons";
import type { LoginResponse } from "@/lib/types";

export function LoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ nim: identifier.trim(), password }),
      });
      router.push(res.role === "dosen" ? "/dosen" : "/portal");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Tidak dapat terhubung ke server.");
      setLoading(false);
    }
  }

  function fillStudent() {
    setIdentifier("202401001");
    setPassword("unan2026");
    setError("");
  }

  function fillDosen() {
    setIdentifier("0612019001");
    setPassword("dosen2026");
    setError("");
  }

  return (
    <div className="login-card">
      <div className="login-card__head">
        <span className="mono">Akses mahasiswa &amp; dosen</span>
        <span className="login-card__dot" aria-hidden />
      </div>
      <form onSubmit={submit} className="login-form">
        <label htmlFor="identifier">
          <span>NIM / NIDN</span>
          <input
            id="identifier"
            name="identifier"
            inputMode="numeric"
            autoComplete="username"
            placeholder="202401001 atau 0612019001"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </label>
        <label htmlFor="password">
          <span>Kata sandi</span>
          <div className="password-field">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
              {showPassword ? "Tutup" : "Lihat"}
            </button>
          </div>
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="button button--solid" disabled={loading}>
          <span>{loading ? "Memeriksa..." : "Masuk ke portal"}</span>
          <ArrowIcon size={18} />
        </button>
      </form>
      <div className="login-card__foot">
        <button type="button" onClick={fillStudent}>
          Isi akun mahasiswa
        </button>
        <button type="button" onClick={fillDosen}>
          Isi akun dosen
        </button>
      </div>
    </div>
  );
}
