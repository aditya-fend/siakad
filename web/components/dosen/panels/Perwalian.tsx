"use client";

import { useState } from "react";
import type { Bimbingan, Semester } from "@/lib/types";
import { initials } from "@/lib/format";
import { PanelHead, StatusPill } from "../../portal/ui";

type Notify = (message: string, tone?: "ok" | "error") => void;

export default function Perwalian({
  items,
  periode,
  onDecide,
  notify,
}: {
  items: Bimbingan[];
  periode: Semester;
  onDecide: (mahasiswaId: string, action: "approve" | "reject", catatan?: string) => Promise<Bimbingan>;
  notify: Notify;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const pending = items.filter((item) => item.krs.status === "DIAJUKAN").length;

  async function approve(item: Bimbingan) {
    setBusy(item.mahasiswaId);
    try {
      await onDecide(item.mahasiswaId, "approve");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Persetujuan KRS gagal.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function reject(item: Bimbingan) {
    const catatan = window.prompt(`Catatan revisi KRS ${item.nama}:`, "");
    if (catatan === null) return;
    if (!catatan.trim()) {
      notify("Catatan penolakan wajib diisi.", "error");
      return;
    }
    setBusy(item.mahasiswaId);
    try {
      await onDecide(item.mahasiswaId, "reject", catatan.trim());
    } catch (err) {
      notify(err instanceof Error ? err.message : "Penolakan KRS gagal.", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="panel-inner">
      <PanelHead
        index="02"
        label="Perwalian"
        aside={periode.label}
        title={
          <>
            Tinjau rencana, <em>beri arah.</em>
          </>
        }
      >
        <div className="panel-meta-line">
          <span className="mono">
            {items.length} mahasiswa bimbingan · {pending} KRS menunggu
          </span>
        </div>
      </PanelHead>

      {items.length === 0 ? (
        <div className="empty-note" data-stagger>
          <strong>Belum ada mahasiswa bimbingan.</strong>
          <p>Bagian Akademik akan menetapkan mahasiswa perwalian Anda di sini.</p>
        </div>
      ) : (
        <div className="advise-list">
          {items.map((item) => {
            const krs = item.krs;
            const waiting = krs.status === "DIAJUKAN";
            return (
              <article className="advise-card" key={item.mahasiswaId} data-stagger>
                <header className="advise-card__head">
                  <span className="advise-avatar">{initials(item.nama)}</span>
                  <div className="advise-card__id">
                    <span className="mono">
                      {item.nim} · semester {item.semester} · angkatan {item.angkatan}
                    </span>
                    <h2>{item.nama}</h2>
                    <a href={`mailto:${item.email}`} className="mono">
                      {item.email}
                    </a>
                  </div>
                  <StatusPill status={krs.status} large />
                </header>

                <div className="advise-summary">
                  <div>
                    <span className="mono">Beban KRS</span>
                    <strong>{krs.sks} SKS</strong>
                    <small>dari maksimal {krs.maxSks}</small>
                  </div>
                  <div>
                    <span className="mono">Mata kuliah</span>
                    <strong>{krs.entries.length}</strong>
                    <small>{krs.periode.label}</small>
                  </div>
                  <div>
                    <span className="mono">Status akademik</span>
                    <strong>{item.status}</strong>
                    <small>{item.email.endsWith("@student.unan.ac.id") ? "mahasiswa aktif" : "terdaftar"}</small>
                  </div>
                </div>

                <ul className="advise-courses">
                  {krs.entries.map((entry) => (
                    <li key={entry.id}>
                      <span className="mono">{entry.kode}</span>
                      <strong>{entry.mataKuliah}</strong>
                      <span className="mono">
                        {entry.sks} SKS
                        {entry.jadwal ? ` · ${entry.jadwal.hari} ${entry.jadwal.jamMulai}–${entry.jadwal.jamSelesai} · ${entry.jadwal.ruang}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>

                {krs.catatan ? <p className="advise-note">Catatan DPA: {krs.catatan}</p> : null}

                <footer className="advise-actions">
                  {waiting ? (
                    <>
                      <button
                        type="button"
                        className="button button--solid"
                        onClick={() => approve(item)}
                        disabled={busy === item.mahasiswaId}
                      >
                        {busy === item.mahasiswaId ? "Memproses..." : "Setujui KRS"}
                      </button>
                      <button
                        type="button"
                        className="button button--ghost"
                        onClick={() => reject(item)}
                        disabled={busy === item.mahasiswaId}
                      >
                        Tolak &amp; minta revisi
                      </button>
                    </>
                  ) : (
                    <p className="mono advise-actions__note">
                      {krs.status === "DISETUJUI"
                        ? "KRS sudah disetujui. Nilai dapat diisi melalui panel Kelas."
                        : krs.status === "DITOLAK"
                          ? "Menunggu mahasiswa memperbaiki dan mengajukan ulang."
                          : "Mahasiswa belum mengajukan KRS pada periode ini."}
                    </p>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
