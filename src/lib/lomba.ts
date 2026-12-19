// Keadaan lomba untuk user (lihat STATES_LOMBA.md, bagian 3).
// Status dari admin (ditutup/selesai) menang. Kalau tidak, keadaan dihitung dari tanggal.

export type KeadaanLomba = "tayang" | "pendaftaran-ditutup" | "selesai";

type LombaTanggal = {
  status: string;
  event_date: string;
  register_deadline: string;
};

// Tanggal hari ini (YYYY-MM-DD) di zona WIB. Format ini bisa dibandingkan sebagai string.
function hariIniWib(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// Format tanggal kalender (YYYY-MM-DD) secara konsisten di UTC agar tidak bergeser satu hari.
export function formatTanggal(iso: string, opts?: { tahun?: boolean }): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    ...(opts?.tahun === false ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

// Format timestamp penuh (created_at) ke tanggal WIB dengan tahun agar konteks waktu selalu jelas.
export function formatTanggalWaktu(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

// Format timestamp penuh (created_at) ke tanggal dan jam WIB, misal "17 Des 2026, 14:30 WIB".
export function formatTanggalJamWib(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const tanggal = dt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const jam = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).format(dt);
  return `${tanggal}, ${jam} WIB`;
}

export function keadaanLomba(l: LombaTanggal, hariIni: string = hariIniWib()): KeadaanLomba {
  if (l.status === "selesai" || hariIni > l.event_date) return "selesai";
  if (l.status === "ditutup" || hariIni > l.register_deadline) return "pendaftaran-ditutup";
  return "tayang";
}

// Urutan bawaan katalog: yang pendaftarannya masih dibuka di atas (deadline terdekat dulu), lalu yang
// pendaftarannya sudah ditutup (lomba terdekat dulu), lalu yang sudah selesai (terbaru dulu).
const URUTAN_KEADAAN: Record<KeadaanLomba, number> = { tayang: 0, "pendaftaran-ditutup": 1, selesai: 2 };

export function bandingkanTerdekat(a: LombaTanggal, b: LombaTanggal, hariIni: string = hariIniWib()): number {
  const ka = keadaanLomba(a, hariIni);
  const kb = keadaanLomba(b, hariIni);
  if (ka !== kb) return URUTAN_KEADAAN[ka] - URUTAN_KEADAAN[kb];
  if (ka === "tayang") {
    return a.register_deadline.localeCompare(b.register_deadline) || a.event_date.localeCompare(b.event_date);
  }
  if (ka === "pendaftaran-ditutup") {
    return a.event_date.localeCompare(b.event_date) || a.register_deadline.localeCompare(b.register_deadline);
  }
  return b.event_date.localeCompare(a.event_date);
}

// Pilihan "Urutkan" di katalog. Nilai ini dipakai di URL (?urutkan=...).
export const URUTAN_LOMBA = ["terdekat", "tanggal", "ramai", "az"] as const;
export type UrutanLomba = (typeof URUTAN_LOMBA)[number];

type LombaUrut = LombaTanggal & { id: string; name: string };

// Pembanding untuk semua pilihan urutan. Selain "az", lomba selalu dikelompokkan dulu:
// dibuka, lalu pendaftaran ditutup, lalu selesai. Urutan yang dipilih berlaku di dalam kelompok.
//  - terdekat: deadline pendaftaran terdekat (lihat bandingkanTerdekat)
//  - tanggal : tanggal lomba terdekat (yang selesai: terbaru dulu)
//  - ramai   : jumlah tim terbanyak, lalu deadline terdekat
//  - az      : nama A-Z, tanpa pengelompokan
export function pembandingLomba(urutan: UrutanLomba, hariIni: string, jumlahTim: ReadonlyMap<string, number>) {
  return (a: LombaUrut, b: LombaUrut): number => {
    if (urutan === "az") return a.name.localeCompare(b.name, "id");
    const ka = keadaanLomba(a, hariIni);
    const kb = keadaanLomba(b, hariIni);
    if (ka !== kb) return URUTAN_KEADAAN[ka] - URUTAN_KEADAAN[kb];
    if (urutan === "ramai") {
      return (jumlahTim.get(b.id) ?? 0) - (jumlahTim.get(a.id) ?? 0) || bandingkanTerdekat(a, b, hariIni);
    }
    if (urutan === "tanggal") {
      const selisih = ka === "selesai" ? b.event_date.localeCompare(a.event_date) : a.event_date.localeCompare(b.event_date);
      return selisih || a.register_deadline.localeCompare(b.register_deadline);
    }
    return bandingkanTerdekat(a, b, hariIni);
  };
}

// Link resmi hanya ditampilkan kalau benar-benar https. Selain itu (javascript:, http:, teks biasa) dibuang.
export function linkResmiAman(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function labelKeadaan(k: KeadaanLomba, l: LombaTanggal, hariIni: string = hariIniWib()): string {
  if (k === "selesai") return "Lomba sudah selesai";
  if (k === "pendaftaran-ditutup") {
    return `Pendaftaran ditutup ${formatTanggal(l.register_deadline)}`;
  }
  const sisa = sisaHari(l.register_deadline, hariIni);
  if (sisa <= 0) return "Pendaftaran dibuka · Tutup hari ini";
  return `Pendaftaran dibuka · Sisa ${sisa} hari`;
}

// Hitung mundur: jumlah hari dari hari ini (WIB) sampai deadline. Keduanya format YYYY-MM-DD.
export function sisaHari(deadline: string, hariIni: string = hariIniWib()): number {
  const selisih = Date.parse(`${deadline}T00:00:00Z`) - Date.parse(`${hariIni}T00:00:00Z`);
  return Math.round(selisih / 86_400_000);
}
