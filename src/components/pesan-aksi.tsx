// Pesan hasil aksi. Berhasil: hijau dan role="status". Gagal: merah dan role="alert".
// Warna punya satu arti di seluruh aplikasi, dan teks tetap menjelaskan hasilnya.
export default function PesanAksi({
  teks,
  sukses = false,
  className = "",
}: {
  teks: string | null | undefined;
  sukses?: boolean;
  className?: string;
}) {
  if (!teks) return null;
  return sukses ? (
    <p role="status" className={`text-sm text-[#4ADE80] ${className}`}>{teks}</p>
  ) : (
    <p role="alert" className={`text-sm text-[#FF8FA3] ${className}`}>{teks}</p>
  );
}
