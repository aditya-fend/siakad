"use client";

import { useState } from "react";
import type { KhsResponse } from "@/lib/types";
import { gradeTone, ipkFormat } from "@/lib/format";
import { PanelHead } from "../ui";

export default function NilaiPanel({ khs }: { khs: KhsResponse }) {
  const firstGraded = khs.periods.findIndex((p) => p.sks > 0);
  const [index, setIndex] = useState(firstGraded >= 0 ? firstGraded : 0);
  const period = khs.periods[index];
  const graded = khs.periods.flatMap((p) => p.entries.filter((e) => e.nilaiHuruf));
  const groups = [
    { label: "A", range: "A / A-", count: graded.filter((e) => e.nilaiHuruf.startsWith("A")).length, tone: "excellent" },
    { label: "B", range: "B+ / B / B-", count: graded.filter((e) => e.nilaiHuruf.startsWith("B")).length, tone: "good" },
    { label: "C", range: "C+ / C", count: graded.filter((e) => e.nilaiHuruf.startsWith("C")).length, tone: "fair" },
    { label: "D/E", range: "Perlu perbaikan", count: graded.filter((e) => e.nilaiHuruf.startsWith("D") || e.nilaiHuruf.startsWith("E")).length, tone: "low" },
  ];
  const max = Math.max(1, ...groups.map((g) => g.count));

  return (
    <div className="panel-inner">
      <PanelHead
        index="05"
        label="Nilai"
        aside={`${graded.length} mata kuliah bernilai`}
        title={
          <>
            Angka menjadi <em>cerita.</em>
          </>
        }
      >
        <p className="panel-lede">Baca capaianmu dari dua sisi: indeks yang ringkas dan rincian yang jujur.</p>
      </PanelHead>

      <div className="nilai-top">
        <article className="nilai-hero" data-stagger>
          <span className="mono">Indeks prestasi kumulatif</span>
          <div className="nilai-hero__number">
            <strong data-count={khs.ipk} data-decimals="2">
              {ipkFormat(khs.ipk)}
            </strong>
            <span>/ 4.00</span>
          </div>
          <div className="nilai-hero__meta">
            <div>
              <span className="mono">SKS lulus</span>
              <strong>{khs.sksLulus}</strong>
            </div>
            <div>
              <span className="mono">Total mutu</span>
              <strong>{khs.periods.reduce((sum, p) => sum + p.mutu, 0).toFixed(1)}</strong>
            </div>
            <div>
              <span className="mono">Periode</span>
              <strong>{khs.periods.length}</strong>
            </div>
          </div>
          <span className="nilai-hero__mark mono" aria-hidden>
            NILAI
          </span>
        </article>

        <article className="nilai-dist" data-stagger>
          <header className="block-head">
            <div>
              <span className="mono">Distribusi mutu</span>
              <h2>Sebaran huruf</h2>
            </div>
            <span className="mono">Semua periode</span>
          </header>
          <div className="dist-bars">
            {groups.map((g) => (
              <div className="dist-row" key={g.label}>
                <span className="dist-row__grade" data-tone={g.tone}>
                  {g.label}
                </span>
                <div className="dist-row__track" aria-hidden>
                  <span style={{ width: `${Math.max(4, (g.count / max) * 100)}%` }} data-tone={g.tone} />
                </div>
                <span className="dist-row__count mono">
                  {g.count} <small>{g.range}</small>
                </span>
              </div>
            ))}
          </div>
        </article>
      </div>

      <section className="nilai-sheet" data-stagger>
        <header className="nilai-sheet__head">
          <div>
            <span className="mono">Rincian nilai</span>
            <h2>{period?.label ?? "Belum ada data"}</h2>
          </div>
          <div className="nilai-tabs" role="tablist" aria-label="Pilih periode nilai">
            {khs.periods.map((p, i) => (
              <button
                key={`${p.tahunAkademik}-${p.semester}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                data-active={i === index ? "true" : undefined}
                onClick={() => setIndex(i)}
              >
                <span className="mono">{p.semester === "GANJIL" ? "Ganjil" : "Genap"}</span>
                <span>{p.tahunAkademik.split("/")[0]}</span>
              </button>
            ))}
          </div>
        </header>

        <div className="table-wrap">
          <table className="grade-table grade-table--nilai">
            <thead>
              <tr>
                <th>Mata kuliah</th>
                <th>SKS</th>
                <th>Angka</th>
                <th>Huruf</th>
                <th>Bobot</th>
                <th>Mutu</th>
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
                  <td>{entry.nilaiHuruf ? (entry.bobot * entry.sks).toFixed(1) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer className="nilai-sheet__foot mono">
          <span>IPS {period && period.sks > 0 ? ipkFormat(period.ips) : "—"}</span>
          <span>{period?.sks ?? 0} SKS bernilai</span>
          <span>Bobot A=4,0 · E=0</span>
        </footer>
      </section>
    </div>
  );
}
