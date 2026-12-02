import type { Metadata, Viewport } from "next";
import "@fontsource/anton/400.css";
import "@fontsource-variable/manrope";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIAKAD UNAN — Universitas An Nuur",
  description:
    "Sistem Informasi Akademik Universitas An Nuur, Purwodadi. KRS, KHS, jadwal kuliah, nilai, dan profil mahasiswa dalam satu ruang.",
  applicationName: "SIAKAD UNAN",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0B1410",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
