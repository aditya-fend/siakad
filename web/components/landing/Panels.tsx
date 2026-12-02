import { ArrowIcon } from "@/components/Icons";
import { LoginForm } from "./LoginForm";

type PanelProps = { onMasuk: () => void };

export function Seal() {
  return (
    <svg className="seal" viewBox="0 0 320 320" role="img" aria-label="Lambang tekstual Universitas An Nuur">
      <circle cx="160" cy="160" r="154" fill="none" stroke="currentColor" strokeWidth="1" opacity=".45" />
      <circle className="seal__ring" cx="160" cy="160" r="140" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 7" />
      <defs>
        <path id="seal-circle" d="M160,160 m-112,0 a112,112 0 1,1 224,0 a112,112 0 1,1 -224,0" />
      </defs>
      <text className="seal__arc">
        <textPath href="#seal-circle" startOffset="2%">
          UNIVERSITAS AN NUUR · PURWODADI · SEJAK 1996 ·
        </textPath>
      </text>
      <line x1="78" y1="118" x2="242" y2="118" stroke="currentColor" strokeWidth=".6" opacity=".4" />
      <line x1="78" y1="204" x2="242" y2="204" stroke="currentColor" strokeWidth=".6" opacity=".4" />
      <text className="seal__big" x="160" y="172" textAnchor="middle">
        UNAN
      </text>
      <text className="seal__small" x="160" y="196" textAnchor="middle">
        SIAKAD · 2026
      </text>
      <circle cx="160" cy="54" r="3" fill="currentColor" />
      <circle cx="160" cy="266" r="3" fill="currentColor" />
    </svg>
  );
}

export function HeroPanel({ onMasuk }: PanelProps) {
  return (
    <section className="panel panel--hero" data-panel="hero" aria-labelledby="hero-title">
      <div className="panel-tag">
        <span>01</span>
        <span>Beranda</span>
      </div>
      <div className="hero-grid">
        <div className="hero-main">
          <p className="eyebrow hero-fade" data-reveal>
            Sistem Informasi Akademik · Universitas An Nuur
          </p>
          <h1 className="hero-title" id="hero-title">
            <span className="hero-line">
              <span>SIAKAD</span>
            </span>
            <span className="hero-line hero-line--outline">
              <span>UNAN</span>
            </span>
          </h1>
          <p className="hero-script hero-fade" data-reveal>
            akademik, tanpa jarak.
          </p>
        </div>
        <aside className="hero-side">
          <div className="status-chip hero-fade" data-reveal>
            <i aria-hidden />
            Portal aktif · 2026/2027
          </div>
          <p className="hero-side__lead hero-fade" data-reveal>
            Satu ruang untuk merencanakan studi, membaca hasil, dan menjaga ritme perkuliahan. Dibuat untuk
            mahasiswa yang bergerak cepat.
          </p>
          <dl className="hero-meta hero-fade" data-reveal>
            <div>
              <dt>Fakultas</dt>
              <dd>02</dd>
            </div>
            <div>
              <dt>Program studi</dt>
              <dd>10</dd>
            </div>
            <div>
              <dt>Visi</dt>
              <dd>2043</dd>
            </div>
          </dl>
          <button type="button" className="text-link hero-fade" data-reveal onClick={onMasuk}>
            Masuk ke portal
            <ArrowIcon size={18} />
          </button>
        </aside>
      </div>
      <div className="hero-foot">
        <span className="mono">Scroll untuk menjelajah</span>
        <span className="scroll-line" aria-hidden>
          <span />
        </span>
        <span className="mono">Purwodadi · Grobogan · Jawa Tengah</span>
      </div>
      <div className="hero-stamp mono" aria-hidden>
        UNIVERSITAS
        <br />
        AN NUUR
        <br />
        1996 — 2043
      </div>
    </section>
  );
}

export function UniversityPanel() {
  return (
    <section className="panel panel--university" data-panel="university" aria-labelledby="univ-title">
      <div className="panel-tag">
        <span>02</span>
        <span>Universitas</span>
      </div>
      <div className="univ-grid">
        <div className="univ-copy">
          <h2 className="display display--dark" id="univ-title" data-reveal>
            Tumbuh dari <em>akar</em>
            <br />
            Purwodadi.
          </h2>
          <p className="lead" data-reveal>
            Berdiri sejak 1996 sebagai akademi keperawatan, Universitas An Nuur kini menaungi dua fakultas dan
            sepuluh program studi. SIAKAD menjadi ruang kerja harian mahasiswa: dari KRS pertama sampai transkrip
            terakhir.
          </p>
          <div className="univ-points" data-reveal>
            <span>Pendidikan kesehatan</span>
            <span>Sains &amp; teknologi</span>
            <span>Bisnis &amp; pendidikan</span>
          </div>
        </div>
        <div className="univ-side">
          <div data-reveal>
            <Seal />
          </div>
          <address data-reveal>
            <span className="mono">Kampus utama</span>
            Jl. Gajah Mada No. 7, Kuripan,
            <br />
            Purwodadi, Grobogan, Jawa Tengah 58112
          </address>
        </div>
      </div>
      <div className="univ-stats">
        <div data-reveal>
          <strong>1996</strong>
          <span>Mulai berakar</span>
        </div>
        <div data-reveal>
          <strong>02</strong>
          <span>Fakultas</span>
        </div>
        <div data-reveal>
          <strong>10</strong>
          <span>Program studi</span>
        </div>
        <div data-reveal>
          <strong>2043</strong>
          <span>Cakrawala visi</span>
        </div>
      </div>
    </section>
  );
}

const steps = [
  { n: "01", title: "Login", text: "NIM dan kata sandi mahasiswa.", meta: "Autentikasi" },
  { n: "02", title: "Validasi", text: "Sesi diperiksa, profil dimuat.", meta: "Keamanan" },
  { n: "03", title: "Beranda", text: "Ringkasan akademik hari ini.", meta: "Dasbor" },
  { n: "04", title: "Layanan", text: "KRS, KHS, jadwal, nilai, profil.", meta: "Enam modul" },
  { n: "05", title: "Selesai", text: "Logout dan sesi ditutup aman.", meta: "Keluar" },
];

export function FlowPanel() {
  return (
    <section className="panel panel--flow" data-panel="flow" aria-labelledby="flow-title">
      <div className="panel-tag">
        <span>03</span>
        <span>Alur mahasiswa</span>
      </div>
      <div className="flow-head">
        <h2 className="display display--light" id="flow-title" data-reveal>
          Lima langkah.
          <br />
          <em>Satu</em> tujuan.
        </h2>
        <p className="flow-intro" data-reveal>
          Alur yang sama setiap semester. Dirancang agar tidak ada mahasiswa yang tersesat di tengah proses.
        </p>
      </div>
      <ol className="flow-list">
        {steps.map((step) => (
          <li key={step.n} data-reveal data-ghost={step.n}>
            <div className="flow-step__top">
              <span className="flow-step__num">{step.n}</span>
              <span className="flow-step__meta mono">{step.meta}</span>
            </div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="flow-foot mono" data-reveal>
        <span>Login</span>
        <span aria-hidden>→</span>
        <span>Validasi</span>
        <span aria-hidden>→</span>
        <span>Beranda</span>
        <span aria-hidden>→</span>
        <span>Layanan</span>
        <span aria-hidden>→</span>
        <span>Logout</span>
      </div>
    </section>
  );
}

const modules = [
  { n: "01", name: "Beranda", desc: "IPK, SKS, status KRS, dan jadwal hari ini." },
  { n: "02", name: "KRS", desc: "Pilih kelas, cek konflik, ajukan rencana studi." },
  { n: "03", name: "KHS", desc: "Rekap nilai per semester dan indeks kumulatif." },
  { n: "04", name: "Jadwal", desc: "Peta kuliah mingguan beserta ruang." },
  { n: "05", name: "Nilai", desc: "Rincian angka, huruf, dan distribusi mutu." },
  { n: "06", name: "Profil", desc: "Data pribadi, akademik, dan dosen wali." },
];

export function ModulesPanel({ onMasuk }: PanelProps) {
  return (
    <section className="panel panel--modules" data-panel="modules" aria-labelledby="modules-title">
      <div className="panel-tag">
        <span>04</span>
        <span>Modul portal</span>
      </div>
      <div className="modules-grid">
        <div className="modules-head">
          <h2 className="display display--dark" id="modules-title" data-reveal>
            Satu akun.
            <br />
            <em>Enam</em> ruang.
          </h2>
          <p className="lead" data-reveal>
            Semua yang dibutuhkan untuk satu semester, tanpa berpindah aplikasi. Pilih ruang, kerjakan, kembali ke
            ritme.
          </p>
          <span className="modules-note mono" data-reveal>
            Portal mahasiswa / UNAN
          </span>
        </div>
        <ul className="module-list">
          {modules.map((m) => (
            <li key={m.n} data-reveal>
              <button type="button" onClick={onMasuk} aria-label={`Masuk untuk membuka ${m.name}`}>
                <span className="module-list__num mono">{m.n}</span>
                <span className="module-list__name">{m.name}</span>
                <span className="module-list__desc">{m.desc}</span>
                <span className="module-list__arrow" aria-hidden>
                  ↗
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const entities = [
  { name: "Fakultas", fields: "kode · nama · dekan" },
  { name: "Prodi", fields: "jenjang · gelar" },
  { name: "Mahasiswa", fields: "nim · semester · status" },
  { name: "Dosen", fields: "nidn · jabatan" },
  { name: "Mata Kuliah", fields: "kode · sks · semester" },
  { name: "Kelas", fields: "tahun · kapasitas" },
  { name: "Jadwal", fields: "hari · jam · ruang" },
  { name: "KRS", fields: "status · periode" },
  { name: "Nilai", fields: "angka · huruf · bobot" },
];

export function DataPanel() {
  return (
    <section className="panel panel--data" data-panel="data" aria-labelledby="data-title">
      <div className="panel-tag">
        <span>05</span>
        <span>Arsitektur data</span>
      </div>
      <div className="data-grid">
        <div className="data-copy">
          <h2 className="display display--light" id="data-title" data-reveal>
            Data yang
            <br />
            <em>berbicara.</em>
          </h2>
          <p className="lead" data-reveal>
            Sembilan entitas relasional menjaga satu kebenaran: mahasiswa, kelas, KRS, dan nilai tidak pernah
            bercerita berbeda.
          </p>
          <ul className="stack-list" data-reveal>
            <li>
              <span>Next.js</span>
              <span className="mono">Antarmuka</span>
            </li>
            <li>
              <span>Go</span>
              <span className="mono">API</span>
            </li>
            <li>
              <span>Prisma</span>
              <span className="mono">ORM</span>
            </li>
            <li>
              <span>PostgreSQL</span>
              <span className="mono">Basis data</span>
            </li>
            <li>
              <span>Docker</span>
              <span className="mono">Rilis</span>
            </li>
          </ul>
        </div>
        <div className="schema" data-reveal>
          <div className="schema__head">
            <span className="mono">ERD / 09 entitas</span>
            <span className="mono">Relasional</span>
          </div>
          <div className="schema__grid">
            {entities.map((e, i) => (
              <div className="schema__card" key={e.name} data-hot={i === 2 ? "true" : undefined}>
                <span className="schema__index mono">{String(i + 1).padStart(2, "0")}</span>
                <strong>{e.name}</strong>
                <span className="mono">{e.fields}</span>
              </div>
            ))}
          </div>
          <div className="schema__foot mono">
            <span>FK · konsisten</span>
            <span>1 sumber kebenaran</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LoginPanel() {
  return (
    <section className="panel panel--login" data-panel="login" id="akses" aria-labelledby="login-title">
      <div className="panel-tag">
        <span>06</span>
        <span>Akses</span>
      </div>
      <div className="panel--login__word" aria-hidden>
        MASUK
      </div>
      <div className="login-grid">
        <div className="login-copy">
          <h2 className="display display--light" id="login-title" data-reveal>
            Mulai dari
            <br />
            <em>sini.</em>
          </h2>
          <p className="lead" data-reveal>
            Gunakan NIM untuk mahasiswa atau NIDN untuk dosen. Sesi berakhir otomatis dalam delapan jam.
          </p>
          <div className="login-demo" data-reveal>
            <span className="mono">Mahasiswa</span>
            <strong>202401001</strong>
            <span className="mono">/ unan2026</span>
          </div>
          <div className="login-demo" data-reveal>
            <span className="mono">Dosen</span>
            <strong>0612019001</strong>
            <span className="mono">/ dosen2026</span>
          </div>
          <p className="login-help mono" data-reveal>
            Lupa kata sandi? Hubungi Bagian Akademik UNAN.
          </p>
        </div>
        <div className="login-form-wrap" data-reveal>
          <LoginForm />
        </div>
      </div>
    </section>
  );
}

