// Foto profil: aturan yang dipakai server dan klien. Hanya file gambar raster yang dikenali dari isi byte-nya,
// bukan dari nama atau tipe yang dikirim browser. SVG, HTML, dan format lain ditolak.

export const BATAS_UKURAN_FOTO = 2 * 1024 * 1024; // 2 MB, sebelum diproses
export const SISI_FOTO = 256; // hasil akhir persegi 256 x 256
export const BUCKET_FOTO = "foto-profil";
export const MASA_BERLAKU_URL = 60 * 60; // detik

export type FormatGambar = "jpeg" | "png" | "webp";

// Tanda awal file (magic bytes) untuk tiap format.
export function deteksiFormatGambar(bytes: Uint8Array): FormatGambar | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

// Satu berkas per user. Folder pertama harus UUID user, supaya RLS storage bisa mengecek kepemilikan.
export function jalurFotoProfil(userId: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    throw new Error("id user tidak valid");
  }
  return `${userId}/avatar.webp`;
}
