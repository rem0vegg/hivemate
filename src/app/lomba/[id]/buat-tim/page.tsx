import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ChevronRight, Lock, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import KerangkaHalaman from "@/components/kerangka-halaman";
import FormBuatTim from "./form";

export default function BuatTimPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-2xl" kartu={1} kolom={1} label="Memuat form buat tim..." />}>
      <Isi params={params} />
    </Suspense>
  );
}

async function Isi({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const [nav, { data: lomba }, { data: timKetua }, { data: keanggotaan }, { data: lamaranAktif }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase.from("competitions").select("id, name, status, event_date, register_deadline").eq("id", id).maybeSingle(),
    supabase.from("teams").select("id").eq("competition_id", id).eq("leader_id", user.id).maybeSingle(),
    supabase
      .from("team_members")
      .select("team_id, teams!inner(competition_id)")
      .eq("user_id", user.id)
      .eq("teams.competition_id", id)
      .limit(1),
    supabase
      .from("team_applications")
      .select("id")
      .eq("competition_id", id)
      .eq("user_id", user.id)
      .eq("status", "menunggu")
      .limit(1),
  ]);

  if (!lomba) notFound();

  // Satu pemain satu posisi per lomba (STATES_LOMBA.md, bagian 5).
  const timDiikuti = timKetua?.id ?? keanggotaan?.[0]?.team_id ?? null;
  const punyaLamaran = Boolean(lamaranAktif && lamaranAktif.length > 0);
  const tutup = keadaanLomba(lomba) !== "tayang";
  const terblokir = tutup || Boolean(timDiikuti) || punyaLamaran;

  const judulBlokir = tutup
    ? "Pendaftaran lomba sudah ditutup"
    : timKetua
      ? "Kamu sudah memimpin tim di lomba ini"
      : timDiikuti
        ? "Kamu sudah tergabung di tim di lomba ini"
        : "Kamu masih punya lamaran yang menunggu";
  const pesanBlokir = tutup
    ? "Pendaftaran untuk lomba ini sudah ditutup, jadi tim baru tidak bisa dibuat."
    : timKetua
      ? "Kamu sudah menjadi ketua tim di lomba ini. Satu akun hanya bisa memimpin satu tim per lomba."
      : timDiikuti
        ? "Kamu sudah tergabung di sebuah tim di lomba ini. Keluar dari tim itu dulu kalau mau membuat tim baru."
        : "Kamu masih punya lamaran yang menunggu di lomba ini. Batalkan lamaran itu dulu kalau mau membuat tim baru.";

  return (
    <>
      <NavigasiUtama aktif="lomba" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main id="main-content" className="mx-auto flex w-full max-w-xl flex-col gap-6 p-6">
        <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link
            href="/lomba"
            className="inline-flex min-h-11 shrink-0 items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
          >
            Lomba
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <Link
            href={`/lomba/${id}`}
            className="inline-flex min-h-11 min-w-0 max-w-[14rem] items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 sm:max-w-[20rem]"
          >
            <span className="truncate">{lomba.name}</span>
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span aria-current="page" className="shrink-0 font-medium text-foreground">
            Buat tim
          </span>
        </nav>

        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">{lomba.name}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Buat tim baru</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Kamu otomatis menjadi ketua tim. Setiap tim berisi 2 sampai 3 orang termasuk kamu.
          </p>
        </div>

        {terblokir ? (
          <section
            aria-labelledby="judul-terblokir"
            className="flex flex-col items-start gap-5 rounded-2xl border border-border bg-card p-6"
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl border ${
                  tutup
                    ? "border-danger-border/40 bg-danger-border/10 text-destructive"
                    : "border-warning/40 bg-warning/10 text-warning"
                }`}
                aria-hidden="true"
              >
                {tutup ? <Lock className="size-5" /> : <Users className="size-5" />}
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 id="judul-terblokir" className="text-lg font-semibold text-foreground">
                  {judulBlokir}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{pesanBlokir}</p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center">
              {tutup ? (
                <>
                  <Link href={`/lomba/${id}`} className={`${GAYA.primer} w-full sm:w-auto`}>
                    Kembali ke halaman lomba
                  </Link>
                  <Link href="/lomba" className={`${GAYA.sekunder} w-full sm:w-auto`}>
                    Jelajahi daftar lomba
                  </Link>
                </>
              ) : timDiikuti ? (
                <>
                  <Link href={`/lomba/${id}#tim-${timDiikuti}`} className={`${GAYA.primer} w-full sm:w-auto`}>
                    Lihat tim kamu
                  </Link>
                  <Link href={`/lomba/${id}`} className={`${GAYA.sekunder} w-full sm:w-auto`}>
                    Kembali ke halaman lomba
                  </Link>
                </>
              ) : (
                <Link href={`/lomba/${id}`} className={`${GAYA.primer} w-full sm:w-auto`}>
                  Kembali ke halaman lomba
                </Link>
              )}
            </div>
          </section>
        ) : (
          <section aria-label="Formulir buat tim" className="rounded-2xl border border-border bg-card p-6">
            <FormBuatTim competitionId={id} />
          </section>
        )}
      </main>
    </>
  );
}
