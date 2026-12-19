import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export type TabAdmin = "dashboard" | "usulan" | "laporan" | "lomba" | "tambah";

const ITEM: { key: TabAdmin; href: string; label: string }[] = [
  { key: "dashboard", href: "/admin/dashboard", label: "Dashboard" },
  { key: "usulan", href: "/admin/usulan", label: "Usulan" },
  { key: "laporan", href: "/admin/laporan", label: "Laporan" },
  { key: "lomba", href: "/admin/lomba", label: "Lomba" },
  { key: "tambah", href: "/admin/lomba/tambah", label: "Tambah lomba" },
];

// Navigasi admin tunggal untuk semua halaman /admin/* agar perpindahan rute selalu konsisten.
export default function NavAdmin({
  aktif,
  usulanMenunggu = 0,
  laporanMenunggu = 0,
  lebar = "max-w-3xl",
}: {
  aktif?: TabAdmin;
  usulanMenunggu?: number;
  laporanMenunggu?: number;
  lebar?: "max-w-3xl" | "max-w-5xl";
}) {
  return (
    <header className="border-b border-[#353566] bg-[#0B0B1A]/95">
      <div className={`mx-auto flex w-full ${lebar} flex-wrap items-center justify-between gap-3 px-6 py-3`}>
        <nav aria-label="Navigasi admin" className="flex flex-wrap items-center gap-1.5">
          {ITEM.map((item) => {
            const on = item.key === aktif;
            const count =
              item.key === "usulan"
                ? usulanMenunggu
                : item.key === "laporan"
                  ? laporanMenunggu
                  : 0;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`inline-flex h-11 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 ${
                  on
                    ? "border-[#818CE4] bg-[#1F2B8F] text-[#F5F3FF]"
                    : "border-transparent text-[#B8B5D9] hover:border-[#353566] hover:bg-[#1C1C3A] hover:text-[#F5F3FF]"
                }`}
              >
                <span>{item.label}</span>
                {count > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                        on
                          ? "bg-[#0B0B1A]/60 text-[#F5F3FF]"
                          : item.key === "laporan"
                            ? "border border-[#FF5C7A]/40 bg-[#FF5C7A]/15 text-[#FF8FA3]"
                            : "border border-[#FBBF24]/35 bg-[#FBBF24]/15 text-[#FBBF24]"
                      }`}
                    >
                      {count}
                    </span>
                    <span className="sr-only">
                      {" "}({count} {item.key === "usulan" ? "usulan" : "laporan"} menunggu)
                    </span>
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/lomba"
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#5C5C94] px-3.5 text-sm font-medium text-[#F5F3FF] transition-colors hover:bg-[#272750] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Katalog</span>
        </Link>
      </div>
    </header>
  );
}
