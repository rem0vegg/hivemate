// Angkatan (batch) BINUS: B{nn} = tahun masuk − 1996. Contoh: B28 masuk 2024, B30 masuk 2026.
// Semua fungsi di sini murni (tidak membaca jam sendiri kecuali tahunSekarangWib), supaya mudah diuji.

export const BASIS_BATCH = 1996;
// B01 = masuk 1997. Batas bawah ini dipakai juga oleh constraint database (lihat migrasi 0021).
export const TAHUN_MASUK_MIN = BASIS_BATCH + 1;

// Tahun kalender di Jakarta (WIB). Dipakai untuk menentukan batch terbaru.
export function tahunSekarangWib(now: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Jakarta", year: "numeric" }).format(now));
}

export function labelBatch(tahunMasuk: number): string {
  return `B${String(tahunMasuk - BASIS_BATCH).padStart(2, "0")}`;
}

// Daftar pilihan dari batch terbaru ke terlama. Tidak ada batas atas selain tahun berjalan.
export function opsiBatch(tahunIni: number): { tahun: number; label: string }[] {
  const hasil: { tahun: number; label: string }[] = [];
  for (let t = tahunIni; t >= TAHUN_MASUK_MIN; t--) {
    hasil.push({ tahun: t, label: labelBatch(t) });
  }
  return hasil;
}

export type HasilParseBatch = { ok: true; tahun: number } | { ok: false; pesan: string };

// Hanya menerima empat digit tahun yang ada di daftar. Input bebas (mis. "B28", "28", "2024a") ditolak.
export function parseTahunMasuk(raw: unknown, tahunIni: number): HasilParseBatch {
  if (typeof raw !== "string") return { ok: false, pesan: "Pilih angkatan dulu." };
  const s = raw.trim();
  if (!/^\d{4}$/.test(s)) return { ok: false, pesan: "Pilih angkatan dari daftar." };
  const tahun = Number(s);
  if (tahun < TAHUN_MASUK_MIN || tahun > tahunIni) return { ok: false, pesan: "Angkatan di luar daftar." };
  return { ok: true, tahun };
}
