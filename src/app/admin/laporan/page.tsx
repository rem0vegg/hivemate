import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { abaikanLaporan, tangguhkanTim } from "./actions";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import { GAYA } from "@/lib/gaya";

const tanggal = (d: string) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const PESAN: Record<string, string> = {
  ditangguhkan: "Tim ditangguhkan. Ketua mendapat notifikasi.",
  diabaikan: "Laporan diabaikan.",
  "sudah-ditinjau": "Laporan ini sudah ditinjau. Daftar sudah diperbarui.",
  "alasan-pendek": "Alasan penangguhan minimal 5 karakter.",
  "belum-konfirmasi": "Centang konfirmasi dulu sebelum menangguhkan tim.",
  gagal: "Aksi belum berhasil. Muat ulang halaman, lalu coba lagi.",
};
const SUKSES = new Set(["ditangguhkan", "diabaikan"]);

export default function AdminLaporanPage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat laporan...</p>}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

type Laporan = {
  id: string;
  reason: string;
  created_at: string;
  team: { name: string; status: string; leader: { display_name: string } | null } | null;
};

async function Isi({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  await connection();
  const { pesan } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const { data } = await supabase
    .from("team_reports")
    .select("id, reason, created_at, team:teams!team_id(name, status, leader:profiles!leader_id(display_name))")
    .eq("status", "menunggu")
    .order("created_at", { ascending: true });
  const daftar = (data ?? []) as unknown as Laporan[];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/admin/dashboard" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Dashboard</Link>
        <Link href="/admin/usulan" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Usulan lomba</Link>
        <Link href="/admin/lomba/tambah" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Tambah lomba</Link>
        <Link href="/lomba" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Katalog</Link>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold">Laporan tim menunggu</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">{daftar.length} laporan belum ditinjau.</p>
      </div>

      <PesanAksi teks={pesan ? PESAN[pesan] : null} sukses={!!pesan && SUKSES.has(pesan)} />

      {daftar.length === 0 ? (
        <p className="text-sm text-[#B8B5D9]">Tidak ada laporan yang menunggu.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {daftar.map((l) => (
            <li key={l.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
              <p className="text-xs text-[#B8B5D9]">Ketua: {l.team?.leader?.display_name ?? "—"} · Dilaporkan {tanggal(l.created_at)}{l.team?.status === "ditangguhkan" ? " · Tim sudah ditangguhkan" : ""}</p>
              <h2 className="mt-1 font-semibold">{l.team?.name ?? "Tim tidak ditemukan"}</h2>
              <p className="mt-3 text-sm text-[#F5F3FF]">Alasan pelapor: {l.reason}</p>

              <form action={tangguhkanTim} className="mt-4 flex flex-col gap-2 border-t border-[#353566] pt-4">
                <input type="hidden" name="id" value={l.id} />
                <label htmlFor={`alasan-${l.id}`} className="text-sm font-medium">Alasan penangguhan (wajib)</label>
                <textarea
                  id={`alasan-${l.id}`}
                  name="alasan"
                  required
                  minLength={5}
                  rows={2}
                  className="rounded-lg border border-[#353566] bg-[#1C1C3A] p-3 text-sm text-[#F5F3FF]"
                />
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input type="checkbox" name="konfirmasi" required className="h-5 w-5" />
                  Saya yakin tim ini ditangguhkan. Ketua akan mendapat notifikasi.
                </label>
                <TombolAksi className={`self-start ${GAYA.bahaya}`} teksPending="Menangguhkan...">Tangguhkan tim</TombolAksi>
              </form>

              <form action={abaikanLaporan} className="mt-3">
                <input type="hidden" name="id" value={l.id} />
                <TombolAksi className={GAYA.sekunder} teksPending="Mengabaikan...">Abaikan laporan</TombolAksi>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
