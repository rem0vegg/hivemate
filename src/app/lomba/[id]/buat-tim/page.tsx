import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";
import FormBuatTim from "./form";

export default function BuatTimPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-md" kartu={1} kolom={1} label="Memuat form buat tim..." />}>
      <Isi params={params} />
    </Suspense>
  );
}

async function Isi({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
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
  const tutup = keadaanLomba(lomba) !== "tayang";
  const blokir = tutup
    ? "Pendaftaran untuk lomba ini sudah ditutup, jadi tim baru tidak bisa dibuat."
    : timKetua
      ? "Kamu sudah menjadi ketua tim di lomba ini. Satu akun hanya bisa memimpin satu tim per lomba."
      : timDiikuti
        ? "Kamu sudah tergabung di sebuah tim di lomba ini. Keluar dari tim itu dulu kalau mau membuat tim baru."
        : lamaranAktif && lamaranAktif.length > 0
          ? "Kamu masih punya lamaran yang menunggu di lomba ini. Batalkan lamaran itu dulu kalau mau membuat tim baru."
          : null;

  return (
    <>
      <NavigasiUtama belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-md" />
      <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-6">
        <Link href={`/lomba/${id}`} className={`self-start ${GAYA.tautan}`}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Kembali ke lomba</span>
        </Link>

        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">{lomba.name}</p>
          <h1 className="mt-2 text-3xl font-semibold">Buat tim baru</h1>
          <p className="mt-2 text-sm text-[#B8B5D9]">Kamu jadi ketua. Tim maksimal 3 orang, termasuk kamu.</p>
        </div>

        {blokir ? (
          <div className="flex flex-col items-start gap-4">
            <PesanAksi teks={blokir} />
            <Link href={timDiikuti ? `/lomba/${id}#tim-${timDiikuti}` : `/lomba/${id}`} className={GAYA.primer}>
              {timDiikuti ? "Lihat tim kamu" : "Kembali ke halaman lomba"}
            </Link>
          </div>
        ) : (
          <FormBuatTim competitionId={id} />
        )}
      </main>
    </>
  );
}
