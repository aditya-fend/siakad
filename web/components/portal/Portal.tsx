"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api, ApiError } from "@/lib/api";
import { clockWIB, initials } from "@/lib/format";
import type {
  DashboardResponse,
  JadwalResponse,
  KhsResponse,
  KrsResponse,
  MeResponse,
  Student,
} from "@/lib/types";
import {
  CalendarIcon,
  ChevronIcon,
  GradeIcon,
  HomeIcon,
  KhsIcon,
  KrsIcon,
  LogoutIcon,
  UserIcon,
} from "@/components/Icons";
import BerandaPanel from "./panels/Beranda";
import KrsPanel from "./panels/Krs";
import KhsPanel from "./panels/Khs";
import JadwalPanel from "./panels/Jadwal";
import NilaiPanel from "./panels/Nilai";
import ProfilPanel from "./panels/Profil";

gsap.registerPlugin(useGSAP);

const NAV = [
  { id: "beranda", label: "Beranda", num: "01", icon: HomeIcon },
  { id: "krs", label: "KRS", num: "02", icon: KrsIcon },
  { id: "khs", label: "KHS", num: "03", icon: KhsIcon },
  { id: "jadwal", label: "Jadwal", num: "04", icon: CalendarIcon },
  { id: "nilai", label: "Nilai", num: "05", icon: GradeIcon },
  { id: "profil", label: "Profil", num: "06", icon: UserIcon },
] as const;

type Loaded = {
  me: MeResponse;
  dashboard: DashboardResponse;
  krs: KrsResponse;
  khs: KhsResponse;
  jadwal: JadwalResponse;
};

type Toast = { id: number; message: string; tone: "ok" | "error" };

export default function Portal() {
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
        const me = await api<MeResponse>("/api/me");
        const [dashboard, krs, khs, jadwal] = await Promise.all([
          api<DashboardResponse>("/api/dashboard"),
          api<KrsResponse>("/api/krs"),
          api<KhsResponse>("/api/khs"),
          api<JadwalResponse>("/api/jadwal"),
        ]);
        if (!cancelled) setData({ me, dashboard, krs, khs, jadwal });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          window.location.replace("/");
          return;
        }
        setError(err instanceof Error ? err.message : "Portal tidak dapat dimuat.");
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

  const reduceMotion = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useGSAP(
    () => {
      if (!data) return;
      const panel = root.current?.querySelector<HTMLElement>(`.portal-panel[data-index="${active}"]`);
      if (!panel) return;
      if (reduceMotion()) {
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

  async function reloadDashboard() {
    const dashboard = await api<DashboardResponse>("/api/dashboard");
    setData((prev) => (prev ? { ...prev, dashboard } : prev));
  }

  async function saveKrs(kelasIds: string[]) {
    const krs = await api<KrsResponse>("/api/krs", {
      method: "PUT",
      body: JSON.stringify({ kelasIds }),
    });
    setData((prev) => (prev ? { ...prev, krs } : prev));
    await reloadDashboard();
    notify("KRS berhasil diajukan dan menunggu persetujuan DPA.");
    return krs;
  }

  async function updateProfile(payload: Record<string, string>) {
    const res = await api<{ student: Student }>("/api/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setData((prev) =>
      prev
        ? {
            ...prev,
            me: { ...prev.me, student: res.student },
            dashboard: { ...prev.dashboard, student: res.student },
          }
        : prev,
    );
    notify("Profil berhasil diperbarui.");
    return res.student;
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
        <span className="mono">SIAKAD / UNAN</span>
        <h1>Portal tidak dapat dimuat.</h1>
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
          <span>Portal mahasiswa</span>
        </div>
        <span className="portal-loader__mark">UNAN</span>
        <div className="portal-loader__bar">
          <span />
        </div>
        <span className="portal-loader__label mono">Menyiapkan data akademik ...</span>
      </div>
    );
  }

  const student = data.me.student;
  const current = NAV[active];

  return (
    <div className="portal" ref={root}>
      <aside className="rail">
        <div className="rail__brand" aria-label="SIAKAD Universitas An Nuur">
          <span className="rail__mark">UN</span>
          <span className="rail__brand-text">
            <strong>SIAKAD</strong>
            <span>UNAN</span>
          </span>
        </div>
        <nav className="rail__nav" aria-label="Modul portal">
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
            <span className="avatar">{initials(student.nama)}</span>
            <span className="rail__user-text">
              <strong>{student.nama}</strong>
              <span className="mono">{student.nim}</span>
            </span>
          </div>
          <button type="button" className="rail__logout" onClick={logout} aria-label="Keluar dari portal">
            <LogoutIcon size={18} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <main className="portal-main">
        <header className="portal-top">
          <div className="portal-top__left">
            <span className="portal-mobile-brand mono">SIAKAD / UNAN</span>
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
            <section className="portal-panel" data-index="0" data-active={active === 0 ? "true" : undefined} aria-label="Beranda">
              <BerandaPanel
                dashboard={data.dashboard}
                student={student}
                onNavigate={(index) => setActive(index)}
              />
            </section>
            <section className="portal-panel" data-index="1" data-active={active === 1 ? "true" : undefined} aria-label="Kartu Rencana Studi">
              <KrsPanel krs={data.krs} onSave={saveKrs} notify={notify} />
            </section>
            <section className="portal-panel" data-index="2" data-active={active === 2 ? "true" : undefined} aria-label="Kartu Hasil Studi">
              <KhsPanel khs={data.khs} />
            </section>
            <section className="portal-panel" data-index="3" data-active={active === 3 ? "true" : undefined} aria-label="Jadwal kuliah">
              <JadwalPanel initial={data.jadwal} semesters={data.me.semesters} notify={notify} />
            </section>
            <section className="portal-panel" data-index="4" data-active={active === 4 ? "true" : undefined} aria-label="Nilai">
              <NilaiPanel khs={data.khs} />
            </section>
            <section className="portal-panel" data-index="5" data-active={active === 5 ? "true" : undefined} aria-label="Profil">
              <ProfilPanel student={student} onUpdate={updateProfile} notify={notify} />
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
