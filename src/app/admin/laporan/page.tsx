import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { abaikanLaporan, tangguhkanTim } from "./actions";

export default function AdminLaporanPage() {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat laporan...</p>}>
      <Isi />
    </Suspense>
  );
}

type Laporan = {
  id: string;
  reason: string;
  created_at: string;
  team: { name: string; status: string; leader: { display_name: string } | null } | null;
};

async function Isi() {
  await connection();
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

      {daftar.length === 0 ? (
        <p className="text-sm text-[#B8B5D9]">Tidak ada laporan yang menunggu.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {daftar.map((l) => (
            <li key={l.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
              <p className="text-xs text-[#B8B5D9]">Ketua: {l.team?.leader?.display_name ?? "—"}</p>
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
                <button type="submit" className="h-11 self-start rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069]">
                  Tangguhkan tim
                </button>
              </form>

              <form action={abaikanLaporan} className="mt-3">
                <input type="hidden" name="id" value={l.id} />
                <button type="submit" className="h-11 rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
                  Abaikan laporan
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
