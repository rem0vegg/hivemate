import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { batalLamarSaya } from "./actions";
import SegmenAktivitas from "./segmen";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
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

type Lamaran = {
  id: string;
  status: string;
  created_at: string;
  team: {
    name: string;
    competition: { id: string; name: string } | null;
  } | null;
};

export default function AktivitasPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; pesan?: string }>;
}) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat aktivitas...</p>}>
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

  // Usulan dan notifikasi masih punya halaman sendiri. Segment ini mengarahkan ke sana.
  if (tab === "usulan") redirect("/usulan");
  if (tab === "notifikasi") redirect("/notifikasi");

  const { data } = await supabase
    .from("team_applications")
    .select("id, status, created_at, team:teams!team_id(name, competition:competitions!competition_id(id, name))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const daftar = (data ?? []) as unknown as Lamaran[];

  // Berhasil tampil hijau, gagal merah. Penyebab gagal disebut, bukan "coba lagi sebentar".
  const pesanTeks = params.pesan === "lamaran-dibatalkan"
    ? "Lamaran dibatalkan. Kamu bisa melamar tim lain."
    : params.pesan === "gagal"
      ? "Lamaran ini sudah tidak aktif, misalnya sudah diputuskan ketua. Muat ulang halaman."
      : null;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Aktivitas</p>
        <h1 className="mt-2 text-3xl font-semibold">Lamaran, usulan, dan notifikasi</h1>
      </div>

      <SegmenAktivitas aktif="lamaran" />

      <PesanAksi teks={pesanTeks} sukses={params.pesan === "lamaran-dibatalkan"} />

      {daftar.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-[#B8B5D9]">Kamu belum pernah melamar tim.</p>
          <Link href="/lomba" className={`inline-flex items-center ${GAYA.primer}`}>Cari tim di katalog</Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {daftar.map((l) => (
            <li key={l.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
              <p className="text-xs text-[#818CE4]">{l.team?.competition?.name ?? "Lomba tidak ditemukan"}</p>
              <h2 className="mt-1 font-semibold">{l.team?.name ?? "Tim sudah tidak ada"}</h2>
              <p className="mt-2 text-sm text-[#B8B5D9]">{LABEL_STATUS[l.status] ?? l.status}</p>
              <p className="mt-1 text-xs text-[#B8B5D9]">
                Dikirim {new Date(l.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
              </p>
              {l.team?.competition?.id && (
                <Link href={`/lomba/${l.team.competition.id}`} className="mt-2 inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
                  Buka halaman lomba
                </Link>
              )}

              {l.status === "menunggu" && (
                <KonfirmasiAksi label="Batalkan lamaran" className="mt-2">
                  <p className="text-sm text-[#B8B5D9]">Slot tidak lagi dikunci untukmu, dan kamu bisa melamar lagi selama tim masih terbuka.</p>
                  <form action={batalLamarSaya}>
                    <input type="hidden" name="application_id" value={l.id} />
                    <input type="hidden" name="competition_id" value={l.team?.competition?.id ?? ""} />
                    <TombolAksi className={GAYA.sekunder} teksPending="Membatalkan...">Ya, batalkan lamaran</TombolAksi>
                  </form>
                </KonfirmasiAksi>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
