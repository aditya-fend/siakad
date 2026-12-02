import type { ReactNode } from "react";
import { statusLabel } from "@/lib/format";

export function PanelHead({
  index,
  label,
  title,
  aside,
  children,
}: {
  index: string;
  label: string;
  title: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="panel-head" data-stagger>
      <div className="panel-head__kicker mono">
        <span>
          {index} / {label}
        </span>
        {aside ? <span>{aside}</span> : null}
      </div>
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export function StatusPill({ status, large = false }: { status: string; large?: boolean }) {
  const tone =
    status === "DISETUJUI" || status === "AKTIF"
      ? "ok"
      : status === "DIAJUKAN"
        ? "wait"
        : status === "DITOLAK"
          ? "bad"
          : "muted";
  return (
    <span className="status-pill" data-tone={tone} data-large={large ? "true" : undefined}>
      <i aria-hidden />
      {statusLabel(status)}
    </span>
  );
}

export function PanelNote({ children }: { children: ReactNode }) {
  return <p className="panel-note mono">{children}</p>;
}
