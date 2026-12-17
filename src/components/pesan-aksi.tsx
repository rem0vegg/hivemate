import { AlertCircle, CheckCircle2 } from "lucide-react";

// Pesan hasil aksi. Berhasil: hijau dan role="status". Gagal: merah dan role="alert".
// Warna punya satu arti di seluruh aplikasi, dan ikon memperkuat perbedaan status.
export default function PesanAksi({
  teks,
  sukses = false,
  className = "",
  id,
}: {
  teks: string | null | undefined;
  sukses?: boolean;
  className?: string;
  id?: string;
}) {
  if (!teks) return null;
  return sukses ? (
    <div
      id={id}
      role="status"
      className={`flex items-start gap-2.5 rounded-xl border border-[#4ADE80]/40 bg-[#4ADE80]/10 px-4 py-3 text-sm text-[#4ADE80] ${className}`}
    >
      <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>{teks}</p>
    </div>
  ) : (
    <div
      id={id}
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border border-[#FF5C7A]/40 bg-[#FF5C7A]/10 px-4 py-3 text-sm text-[#FF8FA3] ${className}`}
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>{teks}</p>
    </div>
  );
}
