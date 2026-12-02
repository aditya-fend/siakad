"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api, ApiError } from "@/lib/api";
import { clockWIB, initials } from "@/lib/format";
import type {
  Bimbingan,
  BimbinganResponse,
  DosenDashboardResponse,
  DosenKelas,
  DosenKelasResponse,
  DosenMeResponse,
} from "@/lib/types";
import {
  CalendarIcon,
  ChevronIcon,
  HomeIcon,
  KrsIcon,
  LogoutIcon,
  UserIcon,
} from "@/components/Icons";
import DosenBeranda from "./panels/DosenBeranda";
import Perwalian from "./panels/Perwalian";
import KelasMengajar from "./panels/KelasMengajar";
import ProfilDosen from "./panels/ProfilDosen";

gsap.registerPlugin(useGSAP);

const NAV = [
  { id: "beranda", label: "Beranda", num: "01", icon: HomeIcon },
  { id: "perwalian", label: "Perwalian", num: "02", icon: KrsIcon },
  { id: "kelas", label: "Kelas", num: "03", icon: CalendarIcon },
  { id: "profil", label: "Profil", num: "04", icon: UserIcon },
] as const;

type Loaded = {
  me: DosenMeResponse;
  dashboard: DosenDashboardResponse;
  bimbingan: BimbinganResponse;
  kelas: DosenKelasResponse;
};

type Toast = { id: number; message: string; tone: "ok" | "error" };

export default function DosenPortal() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [active, setActive] = useState(0);
  const [desktop, setDesktop] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const notify = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    document.body.classList.add("portal-body");
    return () => document.body.classList.remove("portal-body");
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 960px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError("");
    (async () => {
      try {
        const me = await api<DosenMeResponse>("/api/dosen/me");
        const [dashboard, bimbingan, kelas] = await Promise.all([
          api<DosenDashboardResponse>("/api/dosen/dashboard"),
          api<BimbinganResponse>("/api/dosen/bimbingan"),
          api<DosenKelasResponse>("/api/dosen/kelas"),
        ]);
        if (!cancelled) setData({ me, dashboard, bimbingan, kelas });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          window.location.replace("/");
          return;
        }
        setError(err instanceof Error ? err.message : "Portal dosen tidak dapat dimuat.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!data || !desktop) return;
    const element = track.current;
    const frame = viewport.current;
    if (!element || !frame) return;
    const tween = gsap.to(element, {
      x: -active * frame.clientWidth,
      duration: 0.85,
      ease: "power3.inOut",
      overwrite: true,
    });
    return () => {
      tween.kill();
    };
  }, [active, data, desktop]);

  useEffect(() => {
    if (!data) return;
    const onResize = () => {
      if (desktop && track.current && viewport.current) {
        gsap.set(track.current, { x: -active * viewport.current.clientWidth });
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [active, data, desktop]);

  useEffect(() => {
    if (!data) return;
    const target = root.current?.querySelector<HTMLElement>(`.portal-panel[data-index="${active}"]`);
    target?.scrollTo({ top: 0, behavior: "smooth" });
  }, [active, data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (e.key === "ArrowRight") setActive((i) => Math.min(NAV.length - 1, i + 1));
      if (e.key === "ArrowLeft") setActive((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useGSAP(
    () => {
      if (!data) return;
      const panel = root.current?.querySelector<HTMLElement>(`.portal-panel[data-index="${active}"]`);
      if (!panel) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(panel.querySelectorAll("[data-stagger]"), { clearProps: "all" });
        return;
      }
      gsap.fromTo(
        panel.querySelectorAll("[data-stagger]"),
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity" },
      );
      panel.querySelectorAll<HTMLElement>("[data-count]").forEach((node) => {
        const target = Number(node.dataset.count ?? 0);
        const decimals = Number(node.dataset.decimals ?? 0);
        const value = { current: 0 };
        gsap.to(value, {
          current: target,
          duration: 1,
          ease: "power2.out",
          onUpdate: () => {
            node.textContent = value.current.toFixed(decimals);
          },
        });
      });
    },
    { dependencies: [active, data], scope: root },
  );

  async function decide(mahasiswaId: string, action: "approve" | "reject", catatan = "") {
    const result = await api<{ mahasiswa: Bimbingan }>(`/api/dosen/krs/${action}`, {
      method: "POST",
      body: JSON.stringify({ mahasiswaId, catatan }),
    });
    const [dashboard, kelas] = await Promise.all([
      api<DosenDashboardResponse>("/api/dosen/dashboard"),
      api<DosenKelasResponse>("/api/dosen/kelas"),
    ]);
    setData((prev) =>
      prev
        ? {
            ...prev,
            dashboard,
            kelas,
            bimbingan: {
              ...prev.bimbingan,
              bimbingan: prev.bimbingan.bimbingan.map((item) =>
                item.mahasiswaId === mahasiswaId ? result.mahasiswa : item,
              ),
            },
          }
        : prev,
    );
    notify(
      action === "approve"
        ? `KRS ${result.mahasiswa.nama} disetujui.`
        : `KRS ${result.mahasiswa.nama} ditolak dan dikembalikan untuk revisi.`,
    );
    return result.mahasiswa;
  }

  async function saveGrades(kelasId: string, nilai: Array<{ krsId: string; nilaiAngka: number }>) {
    const result = await api<{ kelas: DosenKelas }>(`/api/dosen/kelas/${kelasId}/nilai`, {
      method: "PUT",
      body: JSON.stringify({ nilai }),
    });
    setData((prev) =>
      prev
        ? {
            ...prev,
            kelas: {
              ...prev.kelas,
              kelas: prev.kelas.kelas.map((item) => (item.id === kelasId ? result.kelas : item)),
            },
          }
        : prev,
    );
    notify(`Nilai ${result.kelas.mataKuliah} tersimpan.`);
    return result.kelas;
  }

  async function logout() {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.replace("/");
    }
  }

  if (error) {
    return (
      <div className="portal-fallback">
        <span className="mono">SIAKAD / UNAN · DOSEN</span>
        <h1>Portal dosen tidak dapat dimuat.</h1>
        <p>{error}</p>
        <div className="portal-fallback__actions">
          <button className="button button--solid" onClick={() => setReloadKey((v) => v + 1)}>
            Coba lagi
          </button>
          <button className="text-link" onClick={() => window.location.replace("/")}>
            Kembali ke beranda
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="portal-loader" aria-live="polite">
        <div className="portal-loader__top mono">
          <span>Universitas An Nuur</span>
          <span>Portal dosen</span>
        </div>
        <span className="portal-loader__mark">UNAN</span>
        <div className="portal-loader__bar">
          <span />
        </div>
        <span className="portal-loader__label mono">Menyiapkan ruang perwalian ...</span>
      </div>
    );
  }

  const dosen = data.me.dosen;
  const current = NAV[active];
  const pending = data.bimbingan.bimbingan.filter((item) => item.krs.status === "DIAJUKAN").length;

  return (
    <div className="portal portal--dosen" ref={root}>
      <aside className="rail">
        <div className="rail__brand" aria-label="SIAKAD Universitas An Nuur">
          <span className="rail__mark">UN</span>
          <span className="rail__brand-text">
            <strong>SIAKAD</strong>
            <span>DOSEN</span>
          </span>
        </div>
        <nav className="rail__nav" aria-label="Modul portal dosen">
          {NAV.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className="rail__item"
                data-active={index === active ? "true" : undefined}
                aria-current={index === active ? "page" : undefined}
                onClick={() => setActive(index)}
              >
                <span className="rail__num mono">{item.num}</span>
                <Icon size={19} />
                <span className="rail__label">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="rail__foot">
          <div className="rail__user">
            <span className="avatar">{initials(dosen.nama)}</span>
            <span className="rail__user-text">
              <strong>{dosen.nama}</strong>
              <span className="mono">{dosen.nidn}</span>
            </span>
          </div>
          <button type="button" className="rail__logout" onClick={logout} aria-label="Keluar dari portal dosen">
            <LogoutIcon size={18} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <main className="portal-main">
        <header className="portal-top">
          <div className="portal-top__left">
            <span className="portal-mobile-brand mono">SIAKAD / UNAN · DOSEN</span>
            <span className="mono portal-top__index">
              {current.num} / {String(NAV.length).padStart(2, "0")}
            </span>
            <strong>{current.label}</strong>
          </div>
          <div className="portal-top__right">
            <span className="mono portal-top__period">{data.me.periode.label}</span>
            <span className="mono portal-top__clock">
              {now ? clockWIB(now) : "--:--:--"} <small>WIB</small>
            </span>
            <div className="portal-pager">
              <button
                type="button"
                onClick={() => setActive((i) => Math.max(0, i - 1))}
                disabled={active === 0}
                aria-label="Modul sebelumnya"
              >
                <ChevronIcon size={16} className="flip" />
              </button>
              <button
                type="button"
                onClick={() => setActive((i) => Math.min(NAV.length - 1, i + 1))}
                disabled={active === NAV.length - 1}
                aria-label="Modul berikutnya"
              >
                <ChevronIcon size={16} />
              </button>
            </div>
          </div>
        </header>

        <div className="portal-viewport" ref={viewport}>
          <div className="portal-track" ref={track}>
            <section className="portal-panel" data-index="0" data-active={active === 0 ? "true" : undefined} aria-label="Beranda dosen">
              <DosenBeranda dashboard={data.dashboard} pending={pending} onNavigate={setActive} />
            </section>
            <section className="portal-panel" data-index="1" data-active={active === 1 ? "true" : undefined} aria-label="Perwalian akademik">
              <Perwalian
                items={data.bimbingan.bimbingan}
                periode={data.bimbingan.periode}
                onDecide={decide}
                notify={notify}
              />
            </section>
            <section className="portal-panel" data-index="2" data-active={active === 2 ? "true" : undefined} aria-label="Kelas yang diajar">
              <KelasMengajar classes={data.kelas.kelas} periode={data.kelas.periode} onSave={saveGrades} notify={notify} />
            </section>
            <section className="portal-panel" data-index="3" data-active={active === 3 ? "true" : undefined} aria-label="Profil dosen">
              <ProfilDosen dosen={dosen} dashboard={data.dashboard} />
            </section>
          </div>
        </div>
      </main>

      <div className="portal-toast" data-tone={toast?.tone} role="status" aria-live="polite">
        {toast ? (
          <>
            <span className="portal-toast__dot" aria-hidden />
            <span>{toast.message}</span>
          </>
        ) : null}
      </div>
    </div>
  );
}
