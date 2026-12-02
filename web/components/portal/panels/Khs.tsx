"use client";

import { useState } from "react";
import type { KhsResponse } from "@/lib/types";
import { gradeTone, ipkFormat } from "@/lib/format";
import { PanelHead } from "../ui";

export default function KhsPanel({ khs }: { khs: KhsResponse }) {
  const firstGraded = khs.periods.findIndex((p) => p.sks > 0);
  const [index, setIndex] = useState(firstGraded >= 0 ? firstGraded : 0);
  const period = khs.periods[index];

  return (
    <div className="panel-inner">
      <PanelHead
        index="03"
        label="KHS"
        aside={`IPK ${ipkFormat(khs.ipk)} / 4.00`}
        title={
          <>
            Hasil studi, <em>terukur.</em>
          </>
        }
      >
        <p className="panel-lede">
          Rekam nilai per semester, lengkap dengan indeks prestasi. Pilih periode untuk membaca rinciannya.
        </p>
      </PanelHead>

      <div className="khs-top">
        <div className="khs-ipk" data-stagger>
          <span className="mono">Indeks prestasi kumulatif</span>
          <div>
            <strong data-count={khs.ipk} data-decimals="2">
              {ipkFormat(khs.ipk)}
            </strong>
            <span>/ 4.00</span>
          </div>
          <small>{khs.sksLulus} SKS dinyatakan lulus</small>
        </div>
        <div className="khs-stat" data-stagger>
          <span className="mono">Total SKS bernilai</span>
          <strong>{khs.totalSks}</strong>
          <span>dari 144 SKS kurikulum</span>
        </div>
        <div className="khs-stat" data-stagger>
          <span className="mono">Periode tercatat</span>
          <strong>{khs.periods.length}</strong>
          <span>semester akademik</span>
        </div>
      </div>

      <div className="khs-grid">
        <aside className="period-picker" data-stagger>
          <span className="mono period-picker__label">Pilih periode</span>
          <div>
            {khs.periods.map((p, i) => (
              <button
                key={`${p.tahunAkademik}-${p.semester}`}
                type="button"
                onClick={() => setIndex(i)}
                data-active={i === index ? "true" : undefined}
              >
                <span className="period-picker__label-text">{p.label}</span>
                <span className="mono">{p.sks > 0 ? `${p.sks} SKS · IPS ${ipkFormat(p.ips)}` : "Belum dinilai"}</span>
                <span className="period-picker__arrow" aria-hidden>
                  {i === index ? "●" : "○"}
                </span>
              </button>
            ))}
          </div>
          <p className="period-picker__note mono">
            Nilai akhir semester mengikuti bobot A=4,0 hingga E=0.
          </p>
        </aside>

        <section className="khs-sheet" data-stagger>
          <header>
            <div>
              <span className="mono">Rekap nilai</span>
              <h2>{period?.label ?? "Belum ada data"}</h2>
            </div>
            <div className="khs-sheet__score">
              <span className="mono">IPS</span>
              <strong>{period && period.sks > 0 ? ipkFormat(period.ips) : "—"}</strong>
              <span className="mono">{period?.sks ?? 0} SKS</span>
            </div>
          </header>

          <div className="table-wrap">
            <table className="grade-table">
              <thead>
                <tr>
                  <th>Mata kuliah</th>
                  <th>SKS</th>
                  <th>Angka</th>
                  <th>Huruf</th>
                  <th>Bobot</th>
                </tr>
              </thead>
              <tbody>
                {period?.entries.map((entry) => (
                  <tr key={`${period.label}-${entry.kode}`} data-empty={!entry.nilaiHuruf ? "true" : undefined}>
                    <td>
                      <strong>{entry.mataKuliah}</strong>
                      <span className="mono">{entry.kode}</span>
                    </td>
                    <td>{entry.sks}</td>
                    <td>{entry.nilaiAngka !== null ? entry.nilaiAngka.toFixed(0) : "—"}</td>
                    <td>
                      {entry.nilaiHuruf ? (
                        <span className="grade-badge" data-tone={gradeTone(entry.nilaiHuruf)}>
                          {entry.nilaiHuruf}
                        </span>
                      ) : (
                        <span className="mono">—</span>
                      )}
                    </td>
                    <td>{entry.nilaiHuruf ? entry.bobot.toFixed(1) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {period && period.sks === 0 ? (
            <p className="khs-empty mono">Nilai semester ini belum dipublikasikan. Kembali setelah masa penginputan.</p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
