"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { JadwalResponse, Semester } from "@/lib/types";
import { PanelHead } from "../ui";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];

export default function JadwalPanel({
  initial,
  semesters,
  notify,
}: {
  initial: JadwalResponse;
  semesters: Semester[];
  notify: (message: string, tone?: "ok" | "error") => void;
}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const key = `${data.periode.tahunAkademik}|${data.periode.semester}`;
  const today = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "Asia/Jakarta" }).format(new Date());
  const sessions = data.days.reduce((sum, d) => sum + d.items.length, 0);
  const totalSks = data.days.reduce((sum, d) => sum + d.items.reduce((s, i) => s + i.sks, 0), 0);

  async function changePeriod(value: string) {
    const [tahun, semester] = value.split("|");
    setLoading(true);
    try {
      const next = await api<JadwalResponse>(`/api/jadwal?tahun=${encodeURIComponent(tahun)}&semester=${encodeURIComponent(semester)}`);
      setData(next);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Jadwal gagal dimuat.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel-inner">
      <PanelHead
        index="04"
        label="Jadwal"
        aside={
          <span className="period-select">
            <label htmlFor="jadwal-periode" className="mono">
              Periode
            </label>
            <select id="jadwal-periode" value={key} onChange={(e) => changePeriod(e.target.value)} disabled={loading}>
              {semesters.map((s) => (
                <option key={`${s.tahunAkademik}-${s.semester}`} value={`${s.tahunAkademik}|${s.semester}`}>
                  {s.label}
                </option>
              ))}
            </select>
          </span>
        }
        title={
          <>
            Pekan kuliah, <em>satu pandangan.</em>
          </>
        }
      >
        <p className="panel-lede">Kelas yang kamu ambil pada periode ini, tersusun dari Senin sampai Jumat.</p>
      </PanelHead>

      <div className="schedule-summary">
        <div data-stagger>
          <span className="mono">Sesi kuliah</span>
          <strong>{sessions}</strong>
        </div>
        <div data-stagger>
          <span className="mono">Beban SKS</span>
          <strong>{totalSks}</strong>
        </div>
        <div data-stagger>
          <span className="mono">Hari aktif</span>
          <strong>{data.days.length}</strong>
        </div>
        <div data-stagger>
          <span className="mono">Status</span>
          <strong className="schedule-summary__word">{loading ? "Memuat..." : data.days.length > 0 ? "Terjadwal" : "Kosong"}</strong>
        </div>
      </div>

      <div className="week-grid" data-loading={loading ? "true" : undefined}>
        {DAYS.map((day) => {
          const items = data.days.find((d) => d.hari === day)?.items ?? [];
          return (
            <section className="day-col" key={day} data-today={day === today ? "true" : undefined} data-empty={items.length === 0 ? "true" : undefined} data-stagger>
              <header>
                <h2>{day}</h2>
                <span className="mono">{items.length > 0 ? `${items.length} sesi` : "—"}</span>
              </header>
              <div className="day-col__items">
                {items.length > 0 ? (
                  items.map((item, i) => (
                    <article className="schedule-card" key={item.id} data-accent={String(i % 3)}>
                      <span className="mono schedule-card__time">
                        {item.jadwal?.jamMulai}–{item.jadwal?.jamSelesai}
                      </span>
                      <strong>{item.mataKuliah}</strong>
                      <span className="schedule-card__meta mono">
                        {item.kode} · {item.jadwal?.ruang}
                      </span>
                      <span className="schedule-card__dosen">{item.dosen}</span>
                    </article>
                  ))
                ) : (
                  <span className="day-col__empty mono">Tidak ada kelas</span>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
