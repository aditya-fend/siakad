"use client";

import { ArrowIcon } from "@/components/Icons";
import type { DosenDashboardResponse } from "@/lib/types";
import { dateLong, firstName, greeting } from "@/lib/format";
import { PanelHead } from "../../portal/ui";

export default function DosenBeranda({
  dashboard,
  pending,
  onNavigate,
}: {
  dashboard: DosenDashboardResponse;
  pending: number;
  onNavigate: (index: number) => void;
}) {
  const dosen = dashboard.dosen;
  const next = dashboard.jadwalHariIni.length > 0 ? dashboard.jadwalHariIni : dashboard.jadwalBerikutnya;
  const nextLabel =
    dashboard.jadwalHariIni.length > 0
      ? "Jadwal mengajar hari ini"
      : `Kelas berikutnya · ${next[0]?.jadwal?.hari ?? "—"}`;

  return (
    <div className="panel-inner dash">
      <PanelHead
        index="01"
        label="Beranda"
        aside={dateLong()}
        title={
          <>
            {greeting()}, <em>{firstName(dosen.nama)}</em>.
          </>
        }
      >
        <p className="panel-lede">
          {dashboard.bimbingan} mahasiswa dalam perwalian Anda. {pending > 0 ? `${pending} KRS menunggu persetujuan.` : "Tidak ada KRS yang menunggu."}
        </p>
      </PanelHead>

      <div className="dash-hero">
        <article className="dash-card dash-card--status" data-stagger>
          <div className="dash-card__top mono">
            <span>Perwalian / {dashboard.periode.label}</span>
            <span className="status-pill" data-tone={pending > 0 ? "wait" : "ok"}>
              <i aria-hidden />
              {pending > 0 ? `${pending} menunggu` : "Bersih"}
            </span>
          </div>
          <div className="dash-status__big">
            <strong data-count={pending} data-decimals="0">
              {pending}
            </strong>
            <span>
              KRS menunggu
              <br />
              persetujuan DPA
            </span>
          </div>
          <div className="meter" aria-hidden>
            <span style={{ width: `${dashboard.bimbingan > 0 ? Math.round((pending / dashboard.bimbingan) * 100) : 0}%` }} />
          </div>
          <div className="dash-status__foot">
            <span className="mono">{dashboard.bimbingan} mahasiswa bimbingan</span>
            <button type="button" className="text-link" onClick={() => onNavigate(1)}>
              Buka perwalian <ArrowIcon size={16} />
            </button>
          </div>
        </article>

        <article className="dash-card dash-card--ipk" data-stagger>
          <span className="mono">Kelas yang Anda ampu</span>
          <div className="dash-ipk__number">
            <strong data-count={dashboard.kelas} data-decimals="0">
              {dashboard.kelas}
            </strong>
            <span>kelas</span>
          </div>
          <p>
            {next[0]
              ? `${next[0].mataKuliah} · ${next[0].jadwal?.hari}, ${next[0].jadwal?.jamMulai} di ${next[0].jadwal?.ruang}.`
              : "Belum ada jadwal mengajar pada periode ini."}
          </p>
          <button type="button" className="text-link text-link--light" onClick={() => onNavigate(2)}>
            Kelola kelas &amp; nilai <ArrowIcon size={16} />
          </button>
          <span className="dash-ipk__ghost mono" aria-hidden>
            AJAR
          </span>
        </article>
      </div>

      <div className="dash-kpis">
        <div data-stagger>
          <span className="mono">Mahasiswa bimbingan</span>
          <strong data-count={dashboard.bimbingan}>{dashboard.bimbingan}</strong>
          <span>perwalian akademik</span>
        </div>
        <div data-stagger>
          <span className="mono">Menunggu persetujuan</span>
          <strong data-count={pending}>{pending}</strong>
          <span>KRS perlu ditinjau</span>
        </div>
        <div data-stagger>
          <span className="mono">Kelas aktif</span>
          <strong data-count={dashboard.kelas}>{dashboard.kelas}</strong>
          <span>semester berjalan</span>
        </div>
        <div data-stagger>
          <span className="mono">Jadwal hari ini</span>
          <strong data-count={dashboard.jadwalHariIni.length}>{dashboard.jadwalHariIni.length}</strong>
          <span>sesi mengajar</span>
        </div>
      </div>

      <div className="dash-columns">
        <section className="dash-block" data-stagger>
          <header className="block-head">
            <div>
              <span className="mono">Agenda mengajar</span>
              <h2>{nextLabel}</h2>
            </div>
            <button type="button" className="block-link mono" onClick={() => onNavigate(2)}>
              Semua kelas ↗
            </button>
          </header>
          {next.length > 0 ? (
            <ul className="agenda">
              {next.slice(0, 4).map((item) => (
                <li key={item.id}>
                  <span className="agenda__time mono">
                    {item.jadwal?.jamMulai}
                    <small>{item.jadwal?.jamSelesai}</small>
                  </span>
                  <span className="agenda__main">
                    <strong>{item.mataKuliah}</strong>
                    <span className="mono">
                      {item.jadwal?.hari} · {item.jadwal?.ruang} · {item.terisi} mahasiswa
                    </span>
                  </span>
                  <ArrowIcon size={16} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-note">
              <strong>Tidak ada kelas.</strong>
              <p>Jadwal mengajar belum tersedia untuk periode ini.</p>
            </div>
          )}
        </section>

        <section className="dash-block dash-news" data-stagger>
          <header className="block-head">
            <div>
              <span className="mono">Kabar akademik</span>
              <h2>Pengumuman</h2>
            </div>
            <span className="mono">{dashboard.pengumuman.length} baru</span>
          </header>
          <ol>
            {dashboard.pengumuman.map((text, i) => (
              <li key={text}>
                <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="dash-shortcuts" data-stagger>
        <span className="mono">Aksi cepat</span>
        <button type="button" onClick={() => onNavigate(1)}>
          Setujui KRS
        </button>
        <button type="button" onClick={() => onNavigate(2)}>
          Input nilai
        </button>
        <button type="button" onClick={() => onNavigate(3)}>
          Lihat profil
        </button>
        <span className="dash-shortcuts__status mono">Periode: {dashboard.periode.label}</span>
      </div>
    </div>
  );
}
