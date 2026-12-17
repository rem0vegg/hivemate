"use client";

import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import { GAYA } from "@/lib/gaya";

// Konfirmasi ringan untuk aksi yang berdampak besar. Tombol pertama membuka penjelasan dampak dan tombol
// konfirmasi serta tombol "Batal" yang eksplisit supaya pengguna selalu punya jalan keluar.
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
  const detailRef = useRef<HTMLDetailsElement>(null);

  return (
    <details ref={detailRef} className={`group ${className}`}>
      <summary
        className={`list-none [&::-webkit-details-marker]:hidden ${bahaya ? GAYA.bahaya : GAYA.sekunder}`}
      >
        <span>{label}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 transition-transform duration-150 group-open:rotate-180"
        />
      </summary>
      <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#353566] bg-[#1C1C3A]/80 p-4">
        {children}
        <button
          type="button"
          onClick={() => {
            if (detailRef.current) detailRef.current.open = false;
          }}
          className={`self-start ${GAYA.tautan} min-h-9 text-xs text-[#B8B5D9] decoration-[#B8B5D9]/50 hover:text-[#F5F3FF] hover:decoration-[#F5F3FF]`}
        >
          Batal
        </button>
      </div>
    </details>
  );
}
