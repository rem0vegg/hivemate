import Link from "next/link";
import { Shield } from "lucide-react";

export type TabUtama = "lomba" | "arsip" | "aktivitas" | "profil";

const ITEM: { key: TabUtama; href: string; label: string }[] = [
  { key: "lomba", href: "/lomba", label: "Lomba" },
  { key: "arsip", href: "/arsip", label: "Arsip" },
  { key: "aktivitas", href: "/aktivitas", label: "Aktivitas" },
  { key: "profil", href: "/profil", label: "Profil" },
];

// Header navigasi persisten untuk seluruh halaman pengguna agar orientasi dan perpindahan antar fitur konsisten.
export default function NavigasiUtama({
  aktif,
  belumDibaca = 0,
  adalahAdmin = false,
  lebar = "max-w-3xl",
}: {
  aktif?: TabUtama;
  belumDibaca?: number;
  adalahAdmin?: boolean;
  lebar?: "max-w-md" | "max-w-2xl" | "max-w-3xl" | "max-w-5xl";
}) {
  return (
    <header className="border-b border-[#353566] bg-[#0B0B1A]/95">
      <div className={`mx-auto flex w-full ${lebar} flex-wrap items-center justify-between gap-3 px-6 py-3`}>
        <Link
          href="/lomba"
          className="inline-flex min-h-11 items-center gap-2.5 rounded-lg pr-2 text-sm font-semibold tracking-tight text-[#F5F3FF] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-hivemate.png" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
          <span>Hivemate</span>
        </Link>

        {/* Ponsel: menu satu baris penuh (bisa digeser kalau tidak muat). Dari sm ke atas: sejajar dengan logo. */}
        <nav
          aria-label="Navigasi utama"
          className="flex w-full items-center justify-between gap-0 overflow-x-auto min-[360px]:gap-1 sm:w-auto sm:flex-wrap sm:justify-start sm:gap-1.5 sm:overflow-visible"
        >
          {ITEM.map((item) => {
            const on = item.key === aktif;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border px-1.5 text-sm font-medium transition-colors min-[360px]:px-2 min-[400px]:px-2.5 sm:px-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 ${
                  on
                    ? "border-[#818CE4] bg-[#1F2B8F] text-[#F5F3FF]"
                    : "border-transparent text-[#B8B5D9] hover:border-[#353566] hover:bg-[#1C1C3A] hover:text-[#F5F3FF]"
                }`}
              >
                <span>{item.label}</span>
                {item.key === "aktivitas" && belumDibaca > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      on ? "bg-[#0B0B1A]/60 text-[#F5F3FF]" : "bg-[#1F2B8F] text-[#F5F3FF]"
                    }`}
                    aria-label={`${belumDibaca} notifikasi belum dibaca`}
                  >
                    {belumDibaca}
                  </span>
                )}
              </Link>
            );
          })}
          {adalahAdmin && (
            <Link
              href="/admin/dashboard"
              aria-label="Admin"
              className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#6E6EA8] px-2.5 text-sm sm:px-3.5 font-medium text-[#F5F3FF] transition-colors hover:bg-[#272750] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80"
            >
              <Shield aria-hidden="true" className="size-4 text-[#818CE4]" />
              <span className="sr-only sm:not-sr-only">Admin</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
