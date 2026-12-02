import type { Metadata } from "next";
import Portal from "@/components/portal/Portal";

export const metadata: Metadata = {
  title: "Portal Mahasiswa — SIAKAD UNAN",
  description: "Portal akademik mahasiswa Universitas An Nuur.",
};

export default function PortalPage() {
  return <Portal />;
}
