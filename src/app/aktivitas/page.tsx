import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalWaktu } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { batalLamarSaya } from "./actions";
import SegmenAktivitas from "./segmen";
import NavigasiUtama from "@/components/nav-utama";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import { GAYA } from "@/lib/gaya";

// Segment di Aktivitas (STATES_LOMBA.md, bagian 6g). Usulan dan notifikasi punya rutenya sendiri.
const TAB = ["lamaran", "usulan", "notifikasi"] as const;
type Tab = (typeof TAB)[number];

const LABEL_STATUS: Record<string, string> = {
  menunggu: "Menunggu keputusan ketua",
  diterima: "Diterima. Kamu sudah jadi anggota.",
  ditolak: "Belum diterima. Kamu bisa melamar tim lain selama pendaftaran dibuka.",
  dibatalkan: "Dibatalkan oleh kamu",
};

const LENCANA_STATUS: Record<string, { label: string; jenis: JenisStatus }> = {
  menunggu: { label: "Menunggu", jenis: "peringatan" },
  diterima: { label: "Diterima", jenis: "sukses" },
  ditolak: { label: "Ditolak", jenis: "bahaya" },
  dibatalkan: { label: "Dibatalkan", jenis: "netral" },
};

type Lamaran = {
  id: string;
  team_id: string;
  status: string;
  created_at: string;
  team: {
    name: string;
    categories: string[];
    competition: { id: string; name: string } | null;
  } | null;
};

export default function AktivitasPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; pesan?: string }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={3} kolom={1} label="Memuat aktivitas..." />}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; pesan?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const tab: Tab = typeof params.tab === "string" && (TAB as readonly string[]).includes(params.tab)
    ? (params.tab as Tab)
    : "lamaran";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  // Usulan dan notifikasi punya halaman sendiri. Segment ini mengarahkan ke sana.
  if (tab === "usulan") redirect("/usulan");
  if (tab === "notifikasi") redirect("/notifikasi");

  const [nav, { data }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("team_applications")
      .select("id, team_id, status, created_at, team:teams!team_id(name, categories, competition:competitions!competition_id(id, name))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);
  const daftar = (data ?? []) as unknown as Lamaran[];

  // Berhasil tampil hijau, gagal merah. Penyebab gagal disebut, bukan "coba lagi sebentar".
  const pesanTeks = params.pesan === "lamaran-dibatalkan"
    ? "Lamaran dibatalkan. Kamu bisa melamar tim lain."
    : params.pesan === "gagal"
      ? "Lamaran ini sudah tidak aktif, misalnya sudah diputuskan ketua. Muat ulang halaman."
      : null;

  return (
    <>
      <NavigasiUtama aktif="aktivitas" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Aktivitas</p>
          <h1 className="mt-2 text-3xl font-semibold">Lamaran, usulan, dan notifikasi</h1>
        </div>

        <SegmenAktivitas aktif="lamaran" />

        <PesanAksi teks={pesanTeks} sukses={params.pesan === "lamaran-dibatalkan"} />

        {daftar.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#353566] bg-[#14142B] p-6">
            <p className="text-sm text-[#B8B5D9]">Kamu belum pernah melamar tim.</p>
            <Link href="/lomba" className={GAYA.primer}>Cari tim di daftar lomba</Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {daftar.map((l) => {
              const badge = LENCANA_STATUS[l.status] ?? { label: l.status, jenis: "netral" as JenisStatus };
              return (
                <li key={l.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#B8B5D9]">{l.team?.competition?.name ?? "Lomba tidak ditemukan"}</p>
                      <h2 className="mt-1 text-lg font-semibold">{l.team?.name ?? "Tim sudah tidak ada"}</h2>
                      {l.team?.categories?.length ? (
                        <p className="mt-1 text-xs text-[#B8B5D9]">{l.team.categories.join(" · ")}</p>
                      ) : null}
                    </div>
                    <LencanaStatus jenis={badge.jenis}>{badge.label}</LencanaStatus>
                  </div>

                  <p className="mt-3 text-sm text-[#B8B5D9]">{LABEL_STATUS[l.status] ?? l.status}</p>
                  <p className="mt-1 text-xs text-[#B8B5D9]">
                    Dikirim {formatTanggalWaktu(l.created_at)}
                  </p>

                  {l.team?.competition?.id && (
                    <Link
                      href={`/lomba/${l.team.competition.id}#tim-${l.team_id}`}
                      className={`mt-2 ${GAYA.tautan}`}
                    >
                      Buka tim di halaman lomba
                    </Link>
                  )}

                  {l.status === "menunggu" && (
                    <KonfirmasiAksi label="Batalkan lamaran" className="mt-3">
                      <p className="text-sm text-[#B8B5D9]">
                        Slot tidak lagi dikunci untukmu, dan kamu bisa melamar lagi selama tim masih terbuka.
                      </p>
                      <form action={batalLamarSaya}>
                        <input type="hidden" name="application_id" value={l.id} />
                        <input type="hidden" name="competition_id" value={l.team?.competition?.id ?? ""} />
                        <TombolAksi className={GAYA.sekunder} teksPending="Membatalkan...">
                          Ya, batalkan lamaran
                        </TombolAksi>
                      </form>
                    </KonfirmasiAksi>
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
