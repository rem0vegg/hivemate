import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalWaktu } from "@/lib/lomba";
import Link from "next/link";
import { abaikanLaporan, pulihkanTim, tangguhkanTim } from "./actions";
import NavAdmin from "@/components/nav-admin";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import LencanaStatus from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import TeksBerhitung from "@/components/teks-berhitung";
import { GAYA } from "@/lib/gaya";

const PESAN: Record<string, string> = {
  ditangguhkan: "Tim ditangguhkan. Ketua mendapat notifikasi.",
  dipulihkan: "Penangguhan dicabut. Tim tampil lagi di daftar lomba dan ketua mendapat notifikasi.",
  "bukan-ditangguhkan": "Tim ini sudah tidak ditangguhkan. Daftar sudah diperbarui.",
  diabaikan: "Laporan diabaikan.",
  "sudah-ditinjau": "Laporan ini sudah ditinjau. Daftar sudah diperbarui.",
  "alasan-pendek": "Alasan penangguhan minimal 5 karakter.",
  "belum-konfirmasi": "Centang konfirmasi dulu sebelum menangguhkan tim.",
  gagal: "Aksi belum berhasil. Muat ulang halaman, lalu coba lagi.",
};
const SUKSES = new Set(["ditangguhkan", "dipulihkan", "diabaikan"]);

export default function AdminLaporanPage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={3} kolom={1} label="Memuat laporan..." />}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

type Laporan = {
  id: string;
  reason: string;
  created_at: string;
  team: { id: string; name: string; status: string; competition_id: string; leader: { display_name: string } | null } | null;
};

type TimDitangguhkan = {
  id: string;
  name: string;
  competition_id: string;
  competition: { name: string } | null;
  leader: { display_name: string } | null;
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

  const [{ data }, { data: ditangguhkan }, { data: catatan }] = await Promise.all([
    supabase
      .from("team_reports")
      .select("id, reason, created_at, team:teams!team_id(id, name, status, competition_id, leader:profiles!leader_id(display_name))")
      .eq("status", "menunggu")
      .order("created_at", { ascending: true }),
    supabase
      .from("teams")
      .select("id, name, competition_id, competition:competitions!competition_id(name), leader:profiles!leader_id(display_name)")
      .eq("status", "ditangguhkan")
      .order("name", { ascending: true }),
    supabase
      .from("team_reports")
      .select("team_id, admin_note, created_at")
      .eq("status", "ditangguhkan")
      .order("created_at", { ascending: false }),
  ]);
  const daftar = (data ?? []) as unknown as Laporan[];
  const timDitangguhkan = (ditangguhkan ?? []) as unknown as TimDitangguhkan[];
  // Alasan terbaru per tim, supaya admin tahu mengapa tim ditangguhkan sebelum memulihkannya.
  const alasanTim = new Map<string, string>();
  for (const c of (catatan ?? []) as { team_id: string; admin_note: string | null }[]) {
    if (c.admin_note && !alasanTim.has(c.team_id)) alasanTim.set(c.team_id, c.admin_note);
  }

  return (
    <>
      <NavAdmin aktif="laporan" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold">Laporan tim menunggu</h1>
          <p className="mt-2 text-sm text-[#B8B5D9]">{daftar.length} laporan belum ditinjau.</p>
        </div>

        <PesanAksi teks={pesan ? PESAN[pesan] : null} sukses={!!pesan && SUKSES.has(pesan)} />

        {daftar.length === 0 ? (
          <p className="rounded-2xl border border-[#353566] bg-[#14142B] p-6 text-sm text-[#B8B5D9]">
            Tidak ada laporan yang menunggu.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {daftar.map((l) => (
              <li key={l.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#B8B5D9]">
                      Ketua: {l.team?.leader?.display_name ?? "—"} · Dilaporkan {formatTanggalWaktu(l.created_at)}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold">{l.team?.name ?? "Tim tidak ditemukan"}</h2>
                  </div>
                  {l.team?.status === "ditangguhkan" && <LencanaStatus jenis="bahaya">Sudah ditangguhkan</LencanaStatus>}
                </div>

                {l.team && (
                  <Link href={`/lomba/${l.team.competition_id}#tim-${l.team.id}`} className={`mt-3 ${GAYA.tautan}`}>
                    Lihat tim di halaman lomba
                  </Link>
                )}

                <p className="mt-3 text-sm text-[#F5F3FF]">Alasan pelapor: {l.reason}</p>

                <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-[#353566] pt-4">
                  {l.team?.status !== "ditangguhkan" && (
                  <KonfirmasiAksi label="Tangguhkan tim" bahaya>
                    <form action={tangguhkanTim} className="flex flex-col gap-3">
                      <input type="hidden" name="id" value={l.id} />
                      <label htmlFor={`alasan-${l.id}`} className="text-sm font-medium">
                        Alasan penangguhan (minimal 5 karakter)
                      </label>
                      <TeksBerhitung
                        id={`alasan-${l.id}`}
                        name="alasan"
                        minLength={5}
                        maxLength={300}
                        rows={2}
                        required
                        placeholder="Jelaskan alasan penangguhan tim..."
                      />
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                        <input type="checkbox" name="konfirmasi" required className="h-5 w-5 accent-[#FF8FA3]" />
                        Saya yakin tim ini ditangguhkan. Ketua akan mendapat notifikasi.
                      </label>
                      <TombolAksi className={`self-start ${GAYA.bahaya}`} teksPending="Menangguhkan...">
                        Ya, tangguhkan tim
                      </TombolAksi>
                    </form>
                  </KonfirmasiAksi>
                  )}

                  <KonfirmasiAksi label="Abaikan laporan">
                    <p className="text-sm text-[#B8B5D9]">
                      Laporan ditandai selesai tanpa menangguhkan tim.
                    </p>
                    <form action={abaikanLaporan}>
                      <input type="hidden" name="id" value={l.id} />
                      <TombolAksi className={GAYA.sekunder} teksPending="Mengabaikan...">
                        Ya, abaikan laporan
                      </TombolAksi>
                    </form>
                  </KonfirmasiAksi>
                </div>
              </li>
            ))}
          </ul>
        )}

        <section aria-labelledby="judul-ditangguhkan" className="flex flex-col gap-4">
          <div>
            <h2 id="judul-ditangguhkan" className="text-xl font-semibold">Tim ditangguhkan</h2>
            <p className="mt-1 text-sm text-[#B8B5D9]">
              {timDitangguhkan.length} tim sedang disembunyikan dari pengguna. Pulihkan kalau penangguhan keliru atau masalahnya sudah selesai.
            </p>
          </div>

          {timDitangguhkan.length === 0 ? (
            <p className="rounded-2xl border border-[#353566] bg-[#14142B] p-6 text-sm text-[#B8B5D9]">
              Tidak ada tim yang sedang ditangguhkan.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {timDitangguhkan.map((t) => (
                <li key={t.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
                  <p className="text-xs text-[#B8B5D9]">
                    {t.competition?.name ?? "Lomba"} · Ketua: {t.leader?.display_name ?? "—"}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold">{t.name}</h3>
                  {alasanTim.get(t.id) && (
                    <p className="mt-3 text-sm text-[#F5F3FF]">Alasan penangguhan: {alasanTim.get(t.id)}</p>
                  )}
                  <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-[#353566] pt-4">
                    <Link href={`/lomba/${t.competition_id}#tim-${t.id}`} className={GAYA.sekunder}>
                      Lihat tim
                    </Link>
                    <KonfirmasiAksi label="Pulihkan tim">
                      <p className="text-sm text-[#B8B5D9]">
                        Tim tampil lagi di daftar lomba dan ketua mendapat notifikasi. Status kembali ke terbuka, atau penuh kalau slotnya sudah terisi.
                      </p>
                      <form action={pulihkanTim}>
                        <input type="hidden" name="id" value={t.id} />
                        <TombolAksi className={GAYA.primer} teksPending="Memulihkan...">
                          Ya, pulihkan tim
                        </TombolAksi>
                      </form>
                    </KonfirmasiAksi>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
