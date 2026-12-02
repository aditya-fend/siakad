"use client";

import { ArrowIcon } from "@/components/Icons";
import type { DashboardResponse, Student } from "@/lib/types";
import { dateLong, firstName, greeting, ipkFormat, statusLabel } from "@/lib/format";
import { PanelHead, StatusPill } from "../ui";

export default function BerandaPanel({
  dashboard,
  student,
  onNavigate,
}: {
  dashboard: DashboardResponse;
  student: Student;
  onNavigate: (index: number) => void;
}) {
  const next = dashboard.jadwalHariIni.length > 0 ? dashboard.jadwalHariIni : (dashboard.jadwalBerikutnya ?? []);
  const nextLabel = dashboard.jadwalHariIni.length > 0 ? "Jadwal hari ini" : `Kelas berikutnya · ${next[0]?.jadwal?.hari ?? "—"}`;
  const sksPercent = Math.min(100, Math.round((dashboard.sksAktif / 24) * 100));

  return (
    <div className="panel-inner dash">
      <PanelHead
        index="01"
        label="Beranda"
        aside={dateLong()}
        title={
          <>
            {greeting()}, <em>{firstName(student.nama)}</em>.
          </>
        }
      >
        <p className="panel-lede">
          Semester {student.semester} berjalan. Ini ringkasan akademikmu per {dateLong().toLowerCase()}.
        </p>
      </PanelHead>

      <div className="dash-hero">
        <article className="dash-card dash-card--status" data-stagger>
          <div className="dash-card__top mono">
            <span>KRS / {dashboard.periode.label}</span>
            <StatusPill status={dashboard.statusKrs} />
          </div>
          <div className="dash-status__big">
            <strong data-count={dashboard.sksAktif} data-decimals="0">
              {dashboard.sksAktif}
            </strong>
            <span>
              SKS diambil
              <br />
              dari 24 SKS
            </span>
          </div>
          <div className="meter" aria-hidden>
            <span style={{ width: `${sksPercent}%` }} />
          </div>
          <div className="dash-status__foot">
            <span className="mono">Beban {sksPercent}% dari batas</span>
            <button type="button" className="text-link" onClick={() => onNavigate(1)}>
              Kelola KRS <ArrowIcon size={16} />
            </button>
          </div>
        </article>

        <article className="dash-card dash-card--ipk" data-stagger>
          <span className="mono">Indeks prestasi kumulatif</span>
          <div className="dash-ipk__number">
            <strong data-count={dashboard.ipk} data-decimals="2">
              {ipkFormat(dashboard.ipk)}
            </strong>
            <span>/ 4.00</span>
          </div>
          <p>
            {dashboard.sksLulus} SKS lulus dari {dashboard.sks} SKS bernilai. Pertahankan ritme, {firstName(student.nama)}.
          </p>
          <button type="button" className="text-link text-link--light" onClick={() => onNavigate(4)}>
            Lihat rekap nilai <ArrowIcon size={16} />
          </button>
          <span className="dash-ipk__ghost mono" aria-hidden>
            IPK
          </span>
        </article>
      </div>

      <div className="dash-kpis">
        <div data-stagger>
          <span className="mono">SKS lulus</span>
          <strong data-count={dashboard.sksLulus}>{dashboard.sksLulus}</strong>
          <span>dari 144 SKS</span>
        </div>
        <div data-stagger>
          <span className="mono">Semester</span>
          <strong data-count={student.semester}>{student.semester}</strong>
          <span>angkatan {student.angkatan}</span>
        </div>
        <div data-stagger>
          <span className="mono">Dosen wali</span>
          <strong className="dash-kpis__word">{firstName(student.dosenWali?.nama ?? "—")}</strong>
          <span>pembimbing akademik</span>
        </div>
        <div data-stagger>
          <span className="mono">Status akademik</span>
          <strong className="dash-kpis__word">{student.status}</strong>
          <span>aktif terdaftar</span>
        </div>
      </div>

      <div className="dash-columns">
        <section className="dash-block" data-stagger>
          <header className="block-head">
            <div>
              <span className="mono">Agenda</span>
              <h2>{nextLabel}</h2>
            </div>
            <button type="button" className="block-link mono" onClick={() => onNavigate(3)}>
              Jadwal penuh ↗
            </button>
          </header>
          {next.length > 0 ? (
            <ul className="agenda">
              {next.slice(0, 4).map((item, i) => (
                <li key={`${item.id}-${i}`}>
                  <span className="agenda__time mono">
                    {item.jadwal?.jamMulai}
                    <small>{item.jadwal?.jamSelesai}</small>
                  </span>
                  <span className="agenda__main">
                    <strong>{item.mataKuliah}</strong>
                    <span className="mono">
                      {item.kode} · {item.jadwal?.ruang}
                    </span>
                  </span>
                  <ArrowIcon size={16} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-note">
              <strong>Tidak ada kelas.</strong>
              <p>Jadwal perkuliahan belum tersedia untuk periode ini.</p>
            </div>
          )}
        </section>

        <section className="dash-block dash-news" data-stagger>
          <header className="block-head">
            <div>
              <span className="mono">Kabar kampus</span>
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
          Isi / ubah KRS
        </button>
        <button type="button" onClick={() => onNavigate(2)}>
          Buka KHS
        </button>
        <button type="button" onClick={() => onNavigate(5)}>
          Perbarui profil
        </button>
        <span className="dash-shortcuts__status mono">Status KRS: {statusLabel(dashboard.statusKrs)}</span>
      </div>
    </div>
  );
}
