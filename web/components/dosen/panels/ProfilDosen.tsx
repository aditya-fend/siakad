"use client";

import type { Dosen, DosenDashboardResponse } from "@/lib/types";
import { initials } from "@/lib/format";
import { PanelHead, StatusPill } from "../../portal/ui";

export default function ProfilDosen({ dosen, dashboard }: { dosen: Dosen; dashboard: DosenDashboardResponse }) {
  return (
    <div className="panel-inner">
      <PanelHead
        index="04"
        label="Profil"
        aside={`NIDN ${dosen.nidn}`}
        title={
          <>
            Identitas, <em>peran.</em>
          </>
        }
      >
        <p className="panel-lede">
          Data kepegawaian dan peran akademik Anda. Perubahan data dosen dilayani oleh Bagian Akademik.
        </p>
      </PanelHead>

      <div className="profile-grid">
        <aside className="profile-id" data-stagger>
          <div className="profile-id__top">
            <span className="profile-avatar">{initials(dosen.nama)}</span>
            <StatusPill status="AKTIF" />
          </div>
          <h2>{dosen.nama}</h2>
          <p className="profile-id__prodi">{dosen.jabatan}</p>
          <span className="mono profile-id__nim">{dosen.nidn}</span>

          <dl className="profile-facts">
            <div>
              <dt className="mono">Program studi</dt>
              <dd>{dosen.prodi.nama}</dd>
            </div>
            <div>
              <dt className="mono">Fakultas</dt>
              <dd>{dosen.prodi.fakultas.nama}</dd>
            </div>
            <div>
              <dt className="mono">Mahasiswa bimbingan</dt>
              <dd>{dashboard.bimbingan}</dd>
            </div>
            <div>
              <dt className="mono">Kelas aktif</dt>
              <dd>{dashboard.kelas}</dd>
            </div>
          </dl>

          <div className="profile-dpa">
            <span className="mono">Kontak akademik</span>
            <a href={`mailto:${dosen.email}`} className="mono">
              {dosen.email}
            </a>
            <span className="mono">Gunakan surel institusi untuk komunikasi resmi.</span>
          </div>
          <span className="profile-id__mark mono" aria-hidden>
            DOSEN
          </span>
        </aside>

        <div className="profile-form" data-stagger>
          <fieldset>
            <legend className="mono">Data dosen</legend>
            <div className="readonly-grid">
              <div>
                <span className="mono">NIDN</span>
                <strong>{dosen.nidn}</strong>
              </div>
              <div>
                <span className="mono">Nama lengkap</span>
                <strong>{dosen.nama}</strong>
              </div>
              <div>
                <span className="mono">Jabatan</span>
                <strong>{dosen.jabatan}</strong>
              </div>
              <div>
                <span className="mono">Surel</span>
                <strong>{dosen.email}</strong>
              </div>
              <div>
                <span className="mono">Program studi</span>
                <strong>{dosen.prodi.nama}</strong>
              </div>
              <div>
                <span className="mono">Fakultas</span>
                <strong>{dosen.prodi.fakultas.nama}</strong>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mono">Peran akademik</legend>
            <div className="readonly-grid">
              <div>
                <span className="mono">Dosen pembimbing akademik</span>
                <strong>{dashboard.bimbingan} mahasiswa</strong>
              </div>
              <div>
                <span className="mono">KRS menunggu</span>
                <strong>{dashboard.menunggu}</strong>
              </div>
              <div>
                <span className="mono">Kelas diampu</span>
                <strong>{dashboard.kelas}</strong>
              </div>
              <div>
                <span className="mono">Periode aktif</span>
                <strong>{dashboard.periode.label}</strong>
              </div>
            </div>
            <p className="form-help mono">
              Persetujuan KRS dan input nilai dilakukan melalui panel Perwalian dan Kelas.
            </p>
          </fieldset>

          <div className="profile-actions">
            <a className="button button--ghost" href={`mailto:${dosen.email}`}>
              Hubungi surel
            </a>
            <span className="mono profile-actions__note">Data tersinkron dari PostgreSQL</span>
          </div>
        </div>
      </div>
    </div>
  );
}
