import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

// Segmen Aktivitas (STATES_LOMBA.md, bagian 6g): Lamaran, Usulan, Notifikasi.
// Dipakai di /aktivitas, /usulan, dan /notifikasi supaya tiga tab selalu konsisten.
export type Segmen = "lamaran" | "usulan" | "notifikasi";

const TUJUAN: Record<Segmen, string> = {
  lamaran: "/aktivitas?tab=lamaran",
  usulan: "/usulan",
  notifikasi: "/notifikasi",
};

const TEKS: Record<Segmen, string> = {
  lamaran: "Lamaran",
  usulan: "Usulan",
  notifikasi: "Notifikasi",
};

export default async function SegmenAktivitas({ aktif }: { aktif: Segmen }) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);

  return (
    <nav aria-label="Segmen aktivitas" className="flex flex-wrap gap-2 border-b border-[#353566]">
      {(Object.keys(TUJUAN) as Segmen[]).map((t) => {
        const on = t === aktif;
        return (
          <Link
            key={t}
            href={TUJUAN[t]}
            aria-current={on ? "page" : undefined}
            className={`inline-flex h-11 items-center gap-2 border-b-2 px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 ${
              on
                ? "border-[#818CE4] text-[#F5F3FF]"
                : "border-transparent text-[#B8B5D9] hover:text-[#F5F3FF]"
            }`}
          >
            <span>{TEKS[t]}</span>
            {t === "notifikasi" && count ? (
              <span
                className="rounded-full bg-[#1F2B8F] px-2 py-0.5 text-xs tabular-nums text-[#F5F3FF]"
                aria-label={`${count} belum dibaca`}
              >
                {count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
