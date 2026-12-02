"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckIcon } from "@/components/Icons";
import { ApiError } from "@/lib/api";
import type { Kelas, KrsResponse } from "@/lib/types";
import { scheduleConflict, statusLabel } from "@/lib/format";
import { PanelHead, StatusPill } from "../ui";

type Notify = (message: string, tone?: "ok" | "error") => void;

export default function KrsPanel({
  krs,
  onSave,
  notify,
}: {
  krs: KrsResponse;
  onSave: (ids: string[]) => Promise<KrsResponse>;
  notify: Notify;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<"save" | null>(null);

  const initialIds = useMemo(
    () => krs.classes.filter((c) => c.selected).map((c) => c.id),
    [krs],
  );

  useEffect(() => {
    setSelected(new Set(initialIds));
  }, [initialIds]);

  const chosen = krs.classes.filter((c) => selected.has(c.id));
  const total = chosen.reduce((sum, c) => sum + c.sks, 0);
  const conflicts = useMemo(() => {
    const pairs: Array<[Kelas, Kelas]> = [];
    for (let i = 0; i < chosen.length; i++) {
      for (let j = i + 1; j < chosen.length; j++) {
        if (scheduleConflict(chosen[i].jadwal, chosen[j].jadwal)) {
          pairs.push([chosen[i], chosen[j]]);
        }
      }
    }
    return pairs;
  }, [chosen]);
  const conflictIds = useMemo(() => new Set(conflicts.flatMap(([a, b]) => [a.id, b.id])), [conflicts]);
  const over = total > krs.maxSks;
  const empty = chosen.length === 0;
  const initialKey = [...initialIds].sort().join("|");
  const currentKey = [...selected].sort().join("|");
  const dirty = initialKey !== currentKey;
  const canSubmit = dirty && !empty && !over && conflicts.length === 0 && busy === null;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    if (!canSubmit) return;
    setBusy("save");
    try {
      await onSave([...selected]);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "KRS gagal disimpan.", "error");
    } finally {
      setBusy(null);
    }
  }

  const semesterLabel = krs.classes[0]?.semester ?? 5;

  return (
    <div className="panel-inner">
      <PanelHead
        index="02"
        label="KRS"
        aside={krs.periode.label}
        title={
          <>
            Rencana studi, <em>tanpa bentrok.</em>
          </>
        }
      >
        <div className="panel-meta-line">
          <StatusPill status={krs.status} />
          <span className="mono">
            {krs.entries.length} mata kuliah tercatat · maksimal {krs.maxSks} SKS
          </span>
        </div>
      </PanelHead>

      <div className="krs-layout">
        <section className="krs-list" data-stagger>
          <header className="krs-list__head">
            <div>
              <span className="mono">Kelas tersedia / semester {semesterLabel}</span>
              <h2>Pilih mata kuliah</h2>
            </div>
            <span className="mono">{krs.classes.length} kelas</span>
          </header>

          <div className="course-list">
            {krs.classes.map((c) => {
              const active = selected.has(c.id);
              const conflict = conflictIds.has(c.id);
              return (
                <label
                  key={c.id}
                  className="course-row"
                  data-selected={active ? "true" : undefined}
                  data-conflict={conflict ? "true" : undefined}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggle(c.id)}
                    aria-label={`Pilih ${c.mataKuliah}`}
                  />
                  <span className="course-check" aria-hidden>
                    {active ? <CheckIcon size={14} /> : null}
                  </span>
                  <span className="course-code mono">{c.kodeMk}</span>
                  <span className="course-main">
                    <strong>{c.mataKuliah}</strong>
                    <span className="mono">{c.dosen}</span>
                  </span>
                  <span className="course-schedule mono">
                    {c.jadwal ? (
                      <>
                        <strong>{c.jadwal.hari}</strong>
                        <span>
                          {c.jadwal.jamMulai}–{c.jadwal.jamSelesai}
                        </span>
                        <span>{c.jadwal.ruang}</span>
                      </>
                    ) : (
                      <span>Jadwal menyusul</span>
                    )}
                  </span>
                  <span className="course-sks mono">
                    <strong>{c.sks}</strong> SKS
                  </span>
                  <span className="course-seat mono" data-full={c.terisi >= c.kapasitas ? "true" : undefined}>
                    {c.terisi}/{c.kapasitas}
                  </span>
                  {conflict ? <span className="course-flag mono">Bentrok</span> : null}
                </label>
              );
            })}
          </div>
        </section>

        <aside className="krs-summary" data-stagger>
          <div className="krs-summary__head">
            <span className="mono">Ringkasan rencana</span>
            <StatusPill status={krs.status} />
          </div>
          <div className="krs-sks">
            <strong>{total}</strong>
            <span>
              / {krs.maxSks} SKS
              <small>{empty ? "belum ada pilihan" : `${chosen.length} mata kuliah`}</small>
            </span>
          </div>
          <div className="meter meter--large" aria-hidden>
            <span style={{ width: `${Math.min(100, (total / krs.maxSks) * 100)}%` }} data-over={over ? "true" : undefined} />
          </div>

          {over ? <p className="krs-warning">Total melebihi batas {krs.maxSks} SKS. Kurangi satu mata kuliah.</p> : null}
          {conflicts.length > 0 ? (
            <div className="krs-warning" role="alert">
              <strong>Jadwal bentrok.</strong>
              <ul>
                {conflicts.map(([a, b]) => (
                  <li key={`${a.id}-${b.id}`}>
                    {a.mataKuliah} × {b.mataKuliah}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <ul className="picked-list">
            {chosen.length > 0 ? (
              chosen.map((c) => (
                <li key={c.id}>
                  <span className="mono">{c.kodeMk}</span>
                  <span>{c.mataKuliah}</span>
                  <span className="mono">{c.sks}</span>
                </li>
              ))
            ) : (
              <li className="picked-list__empty">Belum ada mata kuliah dipilih.</li>
            )}
          </ul>

          {krs.catatan ? <p className="krs-note">Catatan DPA: {krs.catatan}</p> : null}

          <div className="krs-actions">
            <button type="button" className="button button--solid" onClick={save} disabled={!canSubmit}>
              {busy === "save" ? "Menyimpan..." : dirty ? "Ajukan KRS" : "KRS tersimpan"}
            </button>
          </div>
          <p className="krs-hint mono">
            {krs.status === "DISETUJUI"
              ? "KRS sudah disetujui dosen pembimbing akademik. Ubah pilihan untuk mengajukan ulang."
              : krs.status === "DITOLAK"
                ? "KRS ditolak. Perbaiki pilihan lalu ajukan ulang."
                : krs.status === "DIAJUKAN"
                  ? "Menunggu persetujuan dosen pembimbing akademik."
                  : "Pengajuan akan berstatus menunggu persetujuan dosen pembimbing akademik."}
          </p>
          <span className="krs-summary__stamp mono" aria-hidden>
            {statusLabel(krs.status)}
          </span>
        </aside>
      </div>
    </div>
  );
}
