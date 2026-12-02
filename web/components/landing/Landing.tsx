"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import { ArrowIcon } from "@/components/Icons";
import {
  DataPanel,
  FlowPanel,
  HeroPanel,
  LoginPanel,
  ModulesPanel,
  UniversityPanel,
} from "./Panels";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const chapters = ["Beranda", "Universitas", "Alur", "Modul", "Data", "Akses"];

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const preloader = useRef<HTMLDivElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const horizontalST = useRef<ScrollTrigger | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const chapterNum = useRef<HTMLSpanElement>(null);
  const chapterName = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 980px) and (prefers-reduced-motion: no-preference)").matches) return;
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh).catch(() => {});

    return () => {
      lenis.off("scroll", onScroll);
      lenis.destroy();
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenisRef.current = null;
    };
  }, []);

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const heroLines = gsap.utils.toArray<HTMLElement>(".hero-line > span");
      const heroFades = gsap.utils.toArray<HTMLElement>(".hero-fade");

      if (reduce) {
        gsap.set(preloader.current, { display: "none" });
        gsap.set([heroLines, heroFades], { clearProps: "all" });
        gsap.set(heroLines, { yPercent: 0 });
        gsap.set(heroFades, { opacity: 1, y: 0 });
        return;
      }

      const counter = { value: 0 };
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro
        .to(counter, {
          value: 100,
          duration: 1.15,
          ease: "power2.inOut",
          onUpdate: () => {
            if (percent.current) percent.current.textContent = String(Math.round(counter.value)).padStart(2, "0");
          },
        })
        .to(".preloader__bar span", { width: "100%", duration: 1.15, ease: "power2.inOut" }, 0)
        .to(preloader.current, { yPercent: -100, duration: 0.9, ease: "power4.inOut" }, "+=0.2")
        .fromTo(heroLines, { yPercent: 110 }, { yPercent: 0, duration: 1.05, stagger: 0.08, ease: "power4.out" }, "-=0.6")
        .fromTo(heroFades, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.07 }, "-=0.75")
        .from(".landing-head", { y: -24, opacity: 0, duration: 0.7 }, "-=0.8")
        .set(preloader.current, { display: "none" });

      const mm = gsap.matchMedia();

      mm.add("(min-width: 980px)", () => {
        const panels = gsap.utils.toArray<HTMLElement>(".panel");
        const getAmount = () => {
          if (!track.current) return 0;
          return track.current.scrollWidth - window.innerWidth;
        };

        const tween = gsap.to(track.current, {
          x: () => -getAmount(),
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: () => `+=${getAmount()}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progress.current) progress.current.style.transform = `scaleX(${self.progress})`;
              const index = Math.min(chapters.length, Math.max(1, Math.floor(self.progress * chapters.length) + 1));
              if (chapterNum.current) chapterNum.current.textContent = String(index).padStart(2, "0");
              if (chapterName.current) chapterName.current.textContent = chapters[index - 1];
            },
          },
        });
        horizontalST.current = tween.scrollTrigger ?? null;

        gsap.utils.toArray<HTMLElement>(".panel[data-panel]:not(.panel--hero)").forEach((panel) => {
          gsap.from(panel.querySelectorAll("[data-reveal]"), {
            y: 44,
            opacity: 0,
            duration: 0.9,
            stagger: 0.055,
            ease: "power3.out",
            scrollTrigger: {
              trigger: panel,
              containerAnimation: tween,
              start: "left 72%",
              end: "left 20%",
              toggleActions: "play none none reverse",
            },
          });
        });

        return () => {
          horizontalST.current = null;
        };
      });

      mm.add("(max-width: 979px)", () => {
        gsap.utils.toArray<HTMLElement>("section.panel").forEach((panel) => {
          gsap.from(panel.querySelectorAll("[data-reveal]"), {
            y: 28,
            opacity: 0,
            duration: 0.7,
            stagger: 0.04,
            ease: "power2.out",
            scrollTrigger: { trigger: panel, start: "top 85%", toggleActions: "play none none reverse" },
          });
        });
      });
    },
    { scope: root },
  );

  function goToLogin() {
    const st = horizontalST.current;
    if (st) {
      const target = Math.max(0, st.end - 4);
      if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.6 });
      else window.scrollTo({ top: target, behavior: "smooth" });
      return;
    }
    document.getElementById("akses")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="landing" ref={root}>
      <div className="preloader" ref={preloader} aria-hidden>
        <div className="preloader__top mono">
          <span>Universitas An Nuur</span>
          <span>SIAKAD / 2026</span>
        </div>
        <div className="preloader__center">
          <span className="preloader__mark">UNAN</span>
          <span className="preloader__percent" ref={percent}>
            00
          </span>
        </div>
        <div className="preloader__bar">
          <span />
        </div>
        <div className="preloader__bottom mono">
          <span>Purwodadi, Grobogan</span>
          <span>Memuat ruang akademik</span>
        </div>
      </div>

      <header className="landing-head">
        <button type="button" className="brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <span className="brand__mark" aria-hidden>
            UN
          </span>
          <span className="brand__text">
            <strong>SIAKAD</strong>
            <span>Universitas An Nuur</span>
          </span>
        </button>
        <div className="landing-head__meta">
          <span className="mono">Purwodadi, ID</span>
          <span className="landing-head__dot" aria-hidden />
          <span className="mono">Est. 1996</span>
        </div>
        <div className="landing-head__chapter" aria-hidden>
          <span ref={chapterNum}>01</span>
          <span className="landing-head__slash">/</span>
          <span>06</span>
          <span className="landing-head__chapter-name" ref={chapterName}>
            Beranda
          </span>
        </div>
        <button type="button" className="head-cta" onClick={goToLogin}>
          Masuk
          <ArrowIcon size={16} />
        </button>
        <span className="landing-progress" aria-hidden>
          <span ref={progress} />
        </span>
      </header>

      <main>
        <section className="h-section" ref={section} aria-label="Perkenalan SIAKAD Universitas An Nuur">
          <div className="h-track" ref={track}>
            <HeroPanel onMasuk={goToLogin} />
            <UniversityPanel />
            <FlowPanel />
            <ModulesPanel onMasuk={goToLogin} />
            <DataPanel />
            <LoginPanel />
          </div>
        </section>

        <footer className="landing-footer">
          <div className="marquee" aria-hidden>
            <div className="marquee__row">
              <span>UNAN · SIAKAD · SEJAK 1996 · PURWODADI · GROBOGAN ·</span>
              <span>UNAN · SIAKAD · SEJAK 1996 · PURWODADI · GROBOGAN ·</span>
            </div>
          </div>
          <div className="footer-grid">
            <div className="footer-brand">
              <span className="footer-brand__mark">UNAN</span>
              <strong>SIAKAD</strong>
              <span>Universitas An Nuur</span>
            </div>
            <div>
              <span className="mono footer-label">Kampus</span>
              <p>
                Jl. Gajah Mada No. 7, Kuripan,
                <br />
                Purwodadi, Grobogan, Jawa Tengah 58112
              </p>
            </div>
            <div>
              <span className="mono footer-label">Kontak</span>
              <p>
                <a href="https://unan.ac.id" target="_blank" rel="noreferrer">
                  unan.ac.id
                </a>
                <br />
                0823-2667-5060
                <br />
                @annur_pwd
              </p>
            </div>
            <div>
              <span className="mono footer-label">Catatan</span>
              <p>
                Purwarupa akademik independen. Seluruh data pada demo ini bersifat fiktif.
              </p>
            </div>
          </div>
          <div className="footer-bottom mono">
            <span>© 2026 SIAKAD UNAN</span>
            <span>Next.js · Go · Prisma · PostgreSQL</span>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              Kembali ke atas ↑
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
