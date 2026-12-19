import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, Bell, CheckCheck, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalJamWib } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { tandaiSemuaDibaca } from "./actions";
import SegmenAktivitas from "../aktivitas/segmen";
import NavigasiUtama from "@/components/nav-utama";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import KerangkaHalaman from "@/components/kerangka-halaman";
import { GAYA } from "@/lib/gaya";

type NotifikasiSearchParams = Promise<{
  pesan?: string | string[];
  filter?: string | string[];
}>;

export default function NotifikasiPage({ searchParams }: { searchParams: NotifikasiSearchParams }) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={3} kolom={1} label="Memuat notifikasi..." />}>
      <Daftar searchParams={searchParams} />
    </Suspense>
  );
}

type Notif = {
  id: string;
  message: string;
  read_at: string | null;
  created_at: string;
  competition_id: string | null;
};

async function Daftar({ searchParams }: { searchParams: NotifikasiSearchParams }) {
  await connection();
  const params = await searchParams;
  const pesan = typeof params.pesan === "string" ? params.pesan : undefined;
  const hanyaBelumDibaca = params.filter === "belum-dibaca";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  let queryNotif = supabase
    .from("notifications")
    .select("id, message, read_at, created_at, competition_id", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(50);

  if (hanyaBelumDibaca) {
    queryNotif = queryNotif.is("read_at", null);
  }

  const [nav, { data, count }, resTotal] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    queryNotif,
    hanyaBelumDibaca
      ? supabase.from("notifications").select("id", { count: "exact", head: true })
      : Promise.resolve(null),
  ]);

  const daftar = (data ?? []) as Notif[];
  const belumDibaca = nav.belumDibaca;
  const totalNotifikasi = hanyaBelumDibaca
    ? (resTotal?.count ?? daftar.length)
    : (count ?? daftar.length);

  return (
    <>
      <NavigasiUtama aktif="aktivitas" belumDibaca={belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Aktivitas</p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground">Notifikasi</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Pantau pembaruan terbaru soal lamaran tim, usulan lomba, dan aktivitas penting lainnya.
          </p>
        </div>

        <SegmenAktivitas aktif="notifikasi" jumlahMenunggu={{ notifikasi: belumDibaca }} />

        <PesanAksi
          sukses={pesan === "dibaca"}
          teks={
            pesan === "dibaca"
              ? "Semua notifikasi ditandai sudah dibaca."
              : pesan === "gagal"
                ? "Notifikasi belum bisa ditandai. Muat ulang halaman, lalu coba lagi."
                : null
          }
        />

        {(totalNotifikasi > 0 || hanyaBelumDibaca) && (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/70 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <nav aria-label="Filter notifikasi" className="flex flex-wrap items-center gap-2">
              <Link
                href="/notifikasi"
                scroll={false}
                aria-current={!hanyaBelumDibaca ? "true" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 ${
                  !hanyaBelumDibaca
                    ? "border-accent-link bg-chip-active text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-ring hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span>Semua</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                    !hanyaBelumDibaca ? "bg-background/50 text-foreground" : "bg-muted/80 text-muted-foreground"
                  }`}
                >
                  {totalNotifikasi}
                </span>
              </Link>
              <Link
                href="/notifikasi?filter=belum-dibaca"
                scroll={false}
                aria-current={hanyaBelumDibaca ? "true" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 ${
                  hanyaBelumDibaca
                    ? "border-accent-link bg-chip-active text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-ring hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span>Belum dibaca</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                    hanyaBelumDibaca ? "bg-background/50 text-foreground" : "bg-muted/80 text-muted-foreground"
                  }`}
                >
                  {belumDibaca}
                </span>
              </Link>
            </nav>

            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-muted-foreground">
                {belumDibaca > 0 ? `${belumDibaca} notifikasi belum dibaca` : "Semua notifikasi sudah dibaca"}
              </p>
              {belumDibaca > 0 && (
                <form action={tandaiSemuaDibaca} className="w-full sm:w-auto">
                  <TombolAksi className={`w-full sm:w-auto ${GAYA.sekunder}`} teksPending="Menandai...">
                    <CheckCheck aria-hidden="true" className="size-4" />
                    <span>Tandai semua dibaca</span>
                  </TombolAksi>
                </form>
              )}
            </div>
          </div>
        )}

        {totalNotifikasi === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full border border-border bg-secondary text-accent-link">
              <Bell aria-hidden="true" className="size-5" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">Belum ada notifikasi</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Kabar tentang lamaran tim dan usulan lombamu akan muncul di sini begitu ada pembaruan.
            </p>
            <Link href="/lomba" className={`mt-2 ${GAYA.primer}`}>
              <span>Jelajahi katalog lomba</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        ) : hanyaBelumDibaca && daftar.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full border border-border bg-secondary text-accent-link">
              <Bell aria-hidden="true" className="size-5" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">Semua notifikasi sudah dibaca</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Tidak ada notifikasi belum dibaca saat ini. Kamu bisa meninjau riwayat lengkap atau mencari lomba baru.
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <Link href="/notifikasi" scroll={false} className={GAYA.sekunder}>
                Lihat semua notifikasi
              </Link>
              <Link href="/lomba" className={GAYA.primer}>
                <span>Jelajahi katalog lomba</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {daftar.map((n) => {
              const belum = !n.read_at;
              return (
                <li
                  key={n.id}
                  className={
                    belum
                      ? "rounded-2xl border border-ring/70 border-l-4 border-l-accent-link bg-secondary p-5 shadow-sm shadow-black/20"
                      : "rounded-2xl border border-border/70 bg-card/70 p-5"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {belum ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-link/50 bg-primary/50 px-2.5 py-0.5 text-xs font-medium text-foreground">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-link" />
                        Baru
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-muted-foreground/80">Dibaca</span>
                    )}
                    <time
                      className={`inline-flex items-center gap-1.5 text-xs tabular-nums ${
                        belum ? "text-foreground/85" : "text-muted-foreground"
                      }`}
                      dateTime={n.created_at}
                    >
                      <Clock aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                      <span>{formatTanggalJamWib(n.created_at)}</span>
                    </time>
                  </div>

                  <p
                    className={
                      belum
                        ? "mt-2.5 text-sm leading-relaxed font-semibold text-foreground"
                        : "mt-2.5 text-sm leading-relaxed text-muted-foreground"
                    }
                  >
                    {n.message}
                  </p>

                  {n.competition_id && (
                    <div className="mt-4 flex items-center justify-start border-t border-border/70 pt-3">
                      <Link href={`/lomba/${n.competition_id}`} className={`${GAYA.tautan} font-medium`}>
                        <span>Lihat lomba</span>
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
