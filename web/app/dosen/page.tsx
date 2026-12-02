import type { Metadata } from "next";
import DosenPortal from "@/components/dosen/DosenPortal";

export const metadata: Metadata = {
  title: "Portal Dosen — SIAKAD UNAN",
  description: "Portal akademik dosen Universitas An Nuur.",
};

export default function DosenPage() {
  return <DosenPortal />;
}
