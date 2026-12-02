"use client";

import { useEffect, useState } from "react";
import type { DosenKelas, Semester } from "@/lib/types";
import { firstName } from "@/lib/format";
import { PanelHead, StatusPill } from "../../portal/ui";

type Notify = (message: string, tone?: "ok" | "error") => void;

export default function KelasMengajar({
  classes,
  periode,
  onSave,
  notify,
}: {
  classes: DosenKelas[];
  periode: Semester;
  onSave: (kelasId: string, nilai: Array<{ krsId: string; nilaiAngka: number }>) => Promise<DosenKelas>;
  notify: Notify;
}) {
  const [selectedId, setSelectedId] = useState(classes[0]?.id ?? "");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!classes.some((k) => k.id === selectedId)) {
      setSelectedId(classes[0]?.id ?? "");
    }
  }, [classes, selectedId]);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const kelas of classes) {
      for (const m of kelas.mahasiswa ?? []) {
        next[m.krsId] = m.nilaiAngka === null ? "" : String(m.nilaiAngka);
      }
    }
    setDrafts(next);
  }, [classes]);

  const current = classes.find((k) => k.id === selectedId) ?? classes[0];
  const students = current?.mahasiswa ?? [];
  const graded = students.filter((m) => m.nilaiHuruf).length;

  async function save() {
    if (!current) return;
    const values: Array<{ krsId: string; nilaiAngka: number }> = [];
    for (const m of current.mahasiswa ?? []) {
      if (m.status !== "DISETUJUI") continue;
      const raw = drafts[m.krsId]?.trim() ?? "";
      if (raw === "") continue;
      const angka = Number(raw);
      if (!Number.isFinite(angka) || angka < 0 || angka > 100) {
        notify(`Nilai ${firstName(m.nama)} harus berupa angka 0–100.`, "error");
        return;
      }
      values.push({ krsId: m.krsId, nilaiAngka: angka });
    }
    if (values.length === 0) {
      notify("Isi minimal satu nilai sebelum menyimpan.", "error");
      return;
    }
    setBusy(true);
    try {
      await onSave(current.id, values);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Nilai gagal disimpan.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel-inner">
      <PanelHead
        index="03"
        label="Kelas"
        aside={periode.label}
        title={
          <>
            Ajar, nilai, <em>tuntaskan.</em>
          </>
        }
      >
        <p className="panel-lede">
          Daftar kelas yang Anda ampu pada periode aktif. Nilai hanya dapat diisi untuk mahasiswa yang KRS-nya sudah disetujui.
        </p>
      </PanelHead>

      {classes.length === 0 ? (
        <div className="empty-note" data-stagger>
          <strong>Belum ada kelas.</strong>
          <p>Penugasan mengajar akan tampil di sini setelah diatur Bagian Akademik.</p>
        </div>
      ) : (
        <div className="class-layout">
          <aside className="class-list" data-stagger>
            <header className="class-list__head">
              <span className="mono">Kelas aktif</span>
              <span className="mono">{classes.length} kelas</span>
            </header>
            {classes.map((kelas) => (
              <button
                key={kelas.id}
                type="button"
                className="class-item"
                data-active={kelas.id === current?.id ? "true" : undefined}
                onClick={() => setSelectedId(kelas.id)}
              >
                <span className="mono class-item__code">{kelas.kodeMk}</span>
                <strong>{kelas.mataKuliah}</strong>
                <span className="mono class-item__meta">
                  {kelas.jadwal ? `${kelas.jadwal.hari} · ${kelas.jadwal.jamMulai}–${kelas.jadwal.jamSelesai} · ${kelas.jadwal.ruang}` : "Jadwal menyusul"}
                </span>
                <span className="class-item__count mono">
                  {kelas.terisi}/{kelas.kapasitas} mahasiswa
                </span>
              </button>
            ))}
          </aside>

          {current ? (
            <section className="class-detail" data-stagger>
              <header className="class-detail__head">
                <div>
                  <span className="mono">{current.kode}</span>
                  <h2>{current.mataKuliah}</h2>
                  <p className="mono">
                    {current.sks} SKS · semester {current.semester}
                    {current.jadwal ? ` · ${current.jadwal.hari} ${current.jadwal.jamMulai}–${current.jadwal.jamSelesai} · ${current.jadwal.ruang}` : ""}
                  </p>
                </div>
                <div className="class-detail__stat">
                  <strong>{students.length}</strong>
                  <span className="mono">peserta</span>
                </div>
              </header>

              {students.length === 0 ? (
                <div className="empty-note">
                  <strong>Belum ada peserta.</strong>
                  <p>Mahasiswa yang mengambil kelas ini akan tampil setelah KRS diajukan.</p>
                </div>
              ) : (
                <>
                  <div className="table-wrap">
                    <table className="grade-table roster-table">
                      <thead>
                        <tr>
                          <th>Mahasiswa</th>
                          <th>Status KRS</th>
                          <th>Nilai angka</th>
                          <th>Huruf</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((m) => {
                          const locked = m.status !== "DISETUJUI";
                          return (
                            <tr key={m.krsId} data-empty={locked ? "true" : undefined}>
                              <td>
                                <strong>{m.nama}</strong>
                                <span className="mono">{m.nim}</span>
                              </td>
                              <td>
                                <StatusPill status={m.status} />
                              </td>
                              <td>
                                <input
                                  className="nilai-input"
                                  type="number"
                                  min={0}
                                  max={100}
                                  step={1}
                                  inputMode="numeric"
                                  aria-label={`Nilai angka ${m.nama}`}
                                  placeholder="—"
                                  value={drafts[m.krsId] ?? ""}
                                  disabled={locked}
                                  onChange={(e) => setDrafts((prev) => ({ ...prev, [m.krsId]: e.target.value }))}
                                />
                              </td>
                              <td>
                                {m.nilaiHuruf ? <span className="grade-badge">{m.nilaiHuruf}</span> : <span className="mono">—</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <footer className="class-detail__foot">
                    <span className="mono">
                      {graded}/{students.length} mahasiswa bernilai · skala 0–100
                    </span>
                    <button type="button" className="button button--solid" onClick={save} disabled={busy}>
                      {busy ? "Menyimpan..." : "Simpan nilai"}
                    </button>
                  </footer>
                </>
              )}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
