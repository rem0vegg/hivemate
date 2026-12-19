import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Archive, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import FilterArsip from "@/components/filter-arsip";
import { type DataKartuLomba } from "@/components/kartu-lomba";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";

export default function ArsipPage() {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-5xl" kartu={6} kolom={3} label="Memuat arsip..." />}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  // Arsip berisi lomba yang sudah selesai. Lomba ini hanya bisa dilihat, tidak bisa didaftar (STATES_LOMBA.md, bagian 6j).
  await connection();
  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const [nav, { data, error }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("competitions")
      .select("id, name, organizer, event_date, register_deadline, prize_pool, status, poster_url")
      .order("event_date", { ascending: false }),
  ]);

  const arsip = ((data ?? []) as DataKartuLomba[]).filter((l) => keadaanLomba(l, hariIni) === "selesai");

  return (
    <>
      <NavigasiUtama aktif="arsip" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-5xl" />
      <main id="main-content" className="mx-auto w-full max-w-5xl p-6">
        <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Arsip</p>
        <h1 className="mt-2 text-3xl font-semibold text-foreground">Lomba yang sudah selesai</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Hanya untuk dilihat. Pendaftaran dan pembuatan tim sudah ditutup.
        </p>

        {error && (
          <PesanAksi teks="Arsip belum bisa dimuat. Coba muat ulang halaman." className="mt-6" />
        )}

        {!error && arsip.length === 0 && (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <span
              aria-hidden="true"
              className="inline-flex size-12 items-center justify-center rounded-xl border border-border bg-secondary text-accent-link"
            >
              <Archive className="size-6" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-foreground">Belum ada lomba di arsip</h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Lomba CTF yang telah melewati tanggal pelaksanaan atau ditandai selesai akan tampil di sini sebagai catatan historis tim.
            </p>
            <div className="mt-6">
              <Link href="/lomba" className={GAYA.primer}>
                <span>Lihat katalog lomba</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        )}

        {!error && arsip.length > 0 && <FilterArsip arsip={arsip} hariIni={hariIni} />}
      </main>
    </>
  );
}
