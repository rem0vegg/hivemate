import Link from "next/link";
import { Bell, Lightbulb, Send, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

// Segmen Aktivitas (STATES_LOMBA.md, bagian 6g): Lamaran, Usulan, Notifikasi.
// Dipakai di /aktivitas, /usulan, dan /notifikasi supaya tiga tab selalu konsisten.
export type Segmen = "lamaran" | "usulan" | "notifikasi";

export type JumlahMenunggu = {
  lamaran?: number;
  usulan?: number;
  notifikasi?: number;
};

const KONFIG_SEGMEN: Record<
  Segmen,
  { href: string; label: string; icon: LucideIcon; ariaBadge: (n: number) => string }
> = {
  lamaran: {
    href: "/aktivitas",
    label: "Lamaran",
    icon: Send,
    ariaBadge: (n) => `${n} lamaran menunggu`,
  },
  usulan: {
    href: "/usulan",
    label: "Usulan",
    icon: Lightbulb,
    ariaBadge: (n) => `${n} usulan menunggu`,
  },
  notifikasi: {
    href: "/notifikasi",
    label: "Notifikasi",
    icon: Bell,
    ariaBadge: (n) => `${n} notifikasi belum dibaca`,
  },
};

const URUTAN: Segmen[] = ["lamaran", "usulan", "notifikasi"];

export default async function SegmenAktivitas({
  aktif,
  jumlahMenunggu,
}: {
  aktif: Segmen;
  jumlahMenunggu?: JumlahMenunggu;
}) {
  const perluLamaran = !(typeof jumlahMenunggu?.lamaran === "number" && Number.isFinite(jumlahMenunggu.lamaran));
  const perluUsulan = !(typeof jumlahMenunggu?.usulan === "number" && Number.isFinite(jumlahMenunggu.usulan));
  const perluNotifikasi = !(typeof jumlahMenunggu?.notifikasi === "number" && Number.isFinite(jumlahMenunggu.notifikasi));

  let lamaran = perluLamaran ? 0 : Math.max(0, Math.floor(jumlahMenunggu!.lamaran!));
  let usulan = perluUsulan ? 0 : Math.max(0, Math.floor(jumlahMenunggu!.usulan!));
  let notifikasi = perluNotifikasi ? 0 : Math.max(0, Math.floor(jumlahMenunggu!.notifikasi!));

  if (perluLamaran || perluUsulan || perluNotifikasi) {
    const supabase = await createClient();
    const user =
      perluLamaran || perluUsulan
        ? (await supabase.auth.getUser()).data.user
        : null;

    const [resLamaran, resUsulan, resNotifikasi] = await Promise.all([
      perluLamaran && user
        ? supabase
            .from("team_applications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id)
            .eq("status", "menunggu")
        : Promise.resolve(null),
      perluUsulan && user
        ? supabase
            .from("competition_proposals")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id)
            .eq("status", "menunggu")
        : Promise.resolve(null),
      perluNotifikasi
        ? supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .is("read_at", null)
        : Promise.resolve(null),
    ]);

    if (resLamaran) lamaran = resLamaran.count ?? 0;
    if (resUsulan) usulan = resUsulan.count ?? 0;
    if (resNotifikasi) notifikasi = resNotifikasi.count ?? 0;
  }

  const jumlah: Record<Segmen, number> = { lamaran, usulan, notifikasi };

  return (
    <nav aria-label="Segmen aktivitas" className="flex flex-wrap gap-1 border-b border-border">
      {URUTAN.map((t) => {
        const on = t === aktif;
        const { href, label, icon: Ikon, ariaBadge } = KONFIG_SEGMEN[t];
        const count = jumlah[t];
        return (
          <Link
            key={t}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 ${
              on
                ? "border-accent-link text-foreground"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
            }`}
          >
            <Ikon
              aria-hidden="true"
              className={`size-4 shrink-0 ${on ? "text-accent-link" : "text-muted-foreground"}`}
            />
            <span>{label}</span>
            {count > 0 ? (
              <>
                <span
                  aria-hidden="true"
                  className={
                    t === "notifikasi"
                      ? "rounded-full bg-primary px-2 py-0.5 text-xs font-medium tabular-nums text-primary-foreground"
                      : "rounded-full border border-warning/35 bg-warning/15 px-2 py-0.5 text-xs font-medium tabular-nums text-warning"
                  }
                >
                  {count}
                </span>
                <span className="sr-only"> ({ariaBadge(count)})</span>
              </>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
