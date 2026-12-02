"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Student } from "@/lib/types";
import { initials } from "@/lib/format";
import { PanelHead, StatusPill } from "../ui";

export default function ProfilPanel({
  student,
  onUpdate,
  notify,
}: {
  student: Student;
  onUpdate: (payload: Record<string, string>) => Promise<Student>;
  notify: (message: string, tone?: "ok" | "error") => void;
}) {
  const [form, setForm] = useState({
    email: student.email,
    telepon: student.telepon,
    tempatLahir: student.tempatLahir,
    tanggalLahir: student.tanggalLahir,
    alamat: student.alamat,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setForm({
      email: student.email,
      telepon: student.telepon,
      tempatLahir: student.tempatLahir,
      tanggalLahir: student.tanggalLahir,
      alamat: student.alamat,
    });
  }, [student]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (form.alamat.length > 255) {
      setError("Alamat maksimal 255 karakter.");
      return;
    }
    setBusy(true);
    try {
      await onUpdate(form);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Profil gagal disimpan.";
      setError(message);
      notify(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel-inner">
      <PanelHead
        index="06"
        label="Profil"
        aside={`NIM ${student.nim}`}
        title={
          <>
            Identitas, <em>milikmu.</em>
          </>
        }
      >
        <p className="panel-lede">Periksa data akademik dan perbarui kontak agar akademik selalu bisa menghubungimu.</p>
      </PanelHead>

      <div className="profile-grid">
        <aside className="profile-id" data-stagger>
          <div className="profile-id__top">
            <span className="profile-avatar">{initials(student.nama)}</span>
            <StatusPill status={student.status} />
          </div>
          <h2>{student.nama}</h2>
          <p className="profile-id__prodi">
            {student.prodi.nama} · {student.prodi.jenjang}
          </p>
          <span className="mono profile-id__nim">{student.nim}</span>

          <dl className="profile-facts">
            <div>
              <dt className="mono">Fakultas</dt>
              <dd>{student.prodi.fakultas.nama}</dd>
            </div>
            <div>
              <dt className="mono">Jenjang</dt>
              <dd>{student.prodi.jenjang}</dd>
            </div>
            <div>
              <dt className="mono">Angkatan</dt>
              <dd>{student.angkatan}</dd>
            </div>
            <div>
              <dt className="mono">Semester</dt>
              <dd>{student.semester}</dd>
            </div>
          </dl>

          <div className="profile-dpa">
            <span className="mono">Dosen pembimbing akademik</span>
            <strong>{student.dosenWali?.nama ?? "Belum ditetapkan"}</strong>
            {student.dosenWali ? (
              <a href={`mailto:${student.dosenWali.email}`} className="mono">
                {student.dosenWali.email}
              </a>
            ) : null}
            {student.dosenWali ? <span className="mono">{student.dosenWali.jabatan}</span> : null}
          </div>
          <span className="profile-id__mark mono" aria-hidden>
            {student.prodi.gelar}
          </span>
        </aside>

        <form className="profile-form" onSubmit={submit} data-stagger>
          <fieldset>
            <legend className="mono">Kontak &amp; domisili</legend>
            <div className="form-grid">
              <label className="field">
                <span>Email</span>
                <input type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
              </label>
              <label className="field">
                <span>Telepon</span>
                <input type="tel" value={form.telepon} onChange={(e) => set("telepon", e.target.value)} />
              </label>
              <label className="field">
                <span>Tempat lahir</span>
                <input value={form.tempatLahir} onChange={(e) => set("tempatLahir", e.target.value)} />
              </label>
              <label className="field">
                <span>Tanggal lahir</span>
                <input type="date" value={form.tanggalLahir} onChange={(e) => set("tanggalLahir", e.target.value)} />
              </label>
              <label className="field field--full">
                <span>Alamat</span>
                <textarea rows={3} value={form.alamat} onChange={(e) => set("alamat", e.target.value)} />
                <small className="mono">{form.alamat.length}/255</small>
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mono">Data akademik</legend>
            <div className="readonly-grid">
              <div>
                <span className="mono">NIM</span>
                <strong>{student.nim}</strong>
              </div>
              <div>
                <span className="mono">Program studi</span>
                <strong>{student.prodi.nama}</strong>
              </div>
              <div>
                <span className="mono">Gelar</span>
                <strong>{student.prodi.gelar}</strong>
              </div>
              <div>
                <span className="mono">Status</span>
                <strong>{student.status}</strong>
              </div>
            </div>
            <p className="form-help mono">
              Data akademik hanya dapat diubah oleh Bagian Akademik. Hubungi akademik@unan.ac.id bila ada kekeliruan.
            </p>
          </fieldset>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="profile-actions">
            <button type="submit" className="button button--solid" disabled={busy}>
              {busy ? "Menyimpan..." : "Simpan perubahan"}
            </button>
            <button
              type="button"
              className="button button--ghost"
              onClick={() =>
                setForm({
                  email: student.email,
                  telepon: student.telepon,
                  tempatLahir: student.tempatLahir,
                  tanggalLahir: student.tanggalLahir,
                  alamat: student.alamat,
                })
              }
            >
              Batalkan
            </button>
            <span className="mono profile-actions__note">Tersinkron ke PostgreSQL</span>
          </div>
        </form>
      </div>
    </div>
  );
}
