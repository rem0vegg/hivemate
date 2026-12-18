"use client";

import Link from "next/link";
import { GAYA } from "@/lib/gaya";

export default function GlobalPageError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 p-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#FF8FA3]">Kendala memuat</p>
        <h1 className="mt-2 text-3xl font-semibold text-[#F5F3FF]">Terjadi kendala</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">
          Halaman belum bisa dimuat saat ini. Coba muat ulang atau kembali ke daftar lomba.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={GAYA.primer}>
          Coba lagi
        </button>
        <Link href="/lomba" className={GAYA.sekunder}>
          Kembali ke daftar lomba
        </Link>
      </div>
    </main>
  );
}
