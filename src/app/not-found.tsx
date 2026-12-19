import Link from "next/link";
import { GAYA } from "@/lib/gaya";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 p-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-[#F5F3FF]">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">
          Halaman yang kamu buka tidak ada atau sudah dipindahkan.
        </p>
      </div>
      <Link href="/lomba" className={`self-start ${GAYA.primer}`}>
        Kembali ke daftar lomba
      </Link>
    </main>
  );
}
