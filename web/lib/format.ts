export const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export function ipkFormat(value: number) {
  return value.toFixed(2);
}

export function dateLong(date = new Date()) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function greeting(date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("id-ID", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }).format(date),
  );
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

export function clockWIB(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function firstName(name: string) {
  return name.split(" ")[0];
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function statusLabel(status: string) {
  switch (status) {
    case "DISETUJUI":
      return "Disetujui";
    case "DIAJUKAN":
      return "Menunggu persetujuan";
    case "DITOLAK":
      return "Ditolak";
    case "AKTIF":
      return "Aktif";
    case "BELUM":
      return "Belum diisi";
    default:
      return status;
  }
}

export function scheduleConflict(a: { hari: string; jamMulai: string; jamSelesai: string } | null, b: { hari: string; jamMulai: string; jamSelesai: string } | null) {
  if (!a || !b || a.hari !== b.hari) return false;
  return a.jamMulai < b.jamSelesai && b.jamMulai < a.jamSelesai;
}

export function gradeTone(huruf: string) {
  if (huruf.startsWith("A")) return "excellent";
  if (huruf.startsWith("B")) return "good";
  if (huruf.startsWith("C")) return "fair";
  if (huruf) return "low";
  return "empty";
}
