import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalWaktu } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { tandaiSemuaDibaca } from "./actions";
import SegmenAktivitas from "../aktivitas/segmen";
import NavigasiUtama from "@/components/nav-utama";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import KerangkaHalaman from "@/components/kerangka-halaman";
import { GAYA } from "@/lib/gaya";

export default function NotifikasiPage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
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

async function Daftar({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  await connection();
  const { pesan } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const [nav, { data }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("notifications")
      .select("id, message, read_at, created_at, competition_id")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const daftar = (data ?? []) as Notif[];
  const belumDibaca = nav.belumDibaca;

  return (
    <>
      <NavigasiUtama aktif="aktivitas" belumDibaca={belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Aktivitas</p>
          <h1 className="mt-2 text-3xl font-semibold">Lamaran, usulan, dan notifikasi</h1>
        </div>

        <SegmenAktivitas aktif="notifikasi" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#B8B5D9]">
            {belumDibaca > 0 ? `${belumDibaca} notifikasi belum dibaca` : "Semua notifikasi sudah dibaca"}
          </p>
          {belumDibaca > 0 && (
            <form action={tandaiSemuaDibaca}>
              <TombolAksi className={GAYA.sekunder} teksPending="Menandai...">
                Tandai semua dibaca
              </TombolAksi>
            </form>
          )}
        </div>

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

        {daftar.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#353566] bg-[#14142B] p-6">
            <p className="text-sm text-[#B8B5D9]">Belum ada notifikasi.</p>
            <Link href="/lomba" className={GAYA.primer}>Jelajahi katalog lomba</Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {daftar.map((n) => (
              <li
                key={n.id}
                className={`rounded-2xl border p-5 ${
                  n.read_at
                    ? "border-[#353566] bg-[#14142B]"
                    : "border-[#5C5C94] bg-[#181834]"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    {!n.read_at && (
                      <span className="self-start rounded-md border border-[#818CE4]/50 bg-[#1F2B8F]/40 px-2 py-0.5 text-xs font-medium text-[#F5F3FF]">
                        Baru
                      </span>
                    )}
                    <p className={n.read_at ? "text-sm text-[#B8B5D9]" : "text-sm font-semibold text-[#F5F3FF]"}>
                      {n.message}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-[#B8B5D9]" dateTime={n.created_at}>
                    {formatTanggalWaktu(n.created_at)}
                  </time>
                </div>
                {n.competition_id && (
                  <Link href={`/lomba/${n.competition_id}`} className={`mt-2 ${GAYA.tautan}`}>
                    Lihat lomba
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
