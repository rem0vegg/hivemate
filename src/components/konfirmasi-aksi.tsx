import { GAYA } from "@/lib/gaya";

// Konfirmasi ringan untuk aksi yang tidak bisa diurungkan dari aplikasi. Tombol pertama hanya membuka
// penjelasan dampak, dan aksi baru berjalan setelah tombol "Ya, ..." di dalamnya ditekan. Tanpa JavaScript.
// Aksi yang lebih berat (bubarkan tim) tetap memakai centang di halamannya.
export default function KonfirmasiAksi({
  label,
  bahaya = false,
  className = "",
  children,
}: {
  label: string;
  bahaya?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <details className={className}>
      <summary className={`inline-flex cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden ${bahaya ? GAYA.bahaya : GAYA.sekunder}`}>
        {label}
      </summary>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </details>
  );
}
