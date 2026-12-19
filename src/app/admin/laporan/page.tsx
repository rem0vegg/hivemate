import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Inbox,
  Info,
  LayoutDashboard,
  MessageSquareWarning,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalJamWib } from "@/lib/lomba";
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
  team_id: string;
  reason: string;
  created_at: string;
  team: {
    id: string;
    competition_id: string;
    name: string;
    status: string;
    leader: { display_name: string } | null;
    competition: { name: string } | null;
  } | null;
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

  const [laporanRes, usulanRes, ditangguhkanRes, catatanRes] = await Promise.all([
    supabase
      .from("team_reports")
      .select(
        "id, team_id, reason, created_at, team:teams!team_id(id, competition_id, name, status, leader:profiles!leader_id(display_name), competition:competitions!competition_id(name))",
      )
      .eq("status", "menunggu")
      .order("created_at", { ascending: true }),
    supabase
      .from("competition_proposals")
      .select("id", { count: "exact", head: true })
      .eq("status", "menunggu"),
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
  const daftar = (laporanRes.data ?? []) as unknown as Laporan[];
  const usulanMenunggu = usulanRes.count ?? 0;
  const gagalMuat = Boolean(laporanRes.error);
  const timDitangguhkan = (ditangguhkanRes.data ?? []) as unknown as TimDitangguhkan[];
  // Alasan terbaru per tim, supaya admin tahu mengapa tim ditangguhkan sebelum memulihkannya.
  const alasanTim = new Map<string, string>();
  for (const c of (catatanRes.data ?? []) as { team_id: string; admin_note: string | null }[]) {
    if (c.admin_note && !alasanTim.has(c.team_id)) alasanTim.set(c.team_id, c.admin_note);
  }

  return (
    <>
      <NavAdmin
        aktif="laporan"
        usulanMenunggu={usulanMenunggu}
        laporanMenunggu={daftar.length}
      />
      <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Laporan tim menunggu</h1>
          <p className="mt-2 text-sm tabular-nums text-muted-foreground">
            {daftar.length === 0 ? "Semua laporan sudah ditinjau." : `${daftar.length} laporan belum ditinjau.`}
          </p>
        </div>

        <PesanAksi teks={pesan ? PESAN[pesan] : null} sukses={!!pesan && SUKSES.has(pesan)} />
        {gagalMuat && <PesanAksi teks="Laporan belum bisa dimuat. Coba muat ulang halaman." />}

        {!gagalMuat && daftar.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <span
              aria-hidden="true"
              className="inline-flex size-12 items-center justify-center rounded-xl border border-success/30 bg-success/10 text-success"
            >
              <ShieldCheck className="size-6" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-foreground">Tidak ada laporan yang menunggu</h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Semua laporan tim sudah ditinjau. Kamu bisa kembali memantau ringkasan aktivitas atau meninjau antrean usulan lomba.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/admin/dashboard" className={GAYA.primer}>
                <LayoutDashboard aria-hidden="true" className="size-4" />
                <span>Kembali ke Dashboard</span>
              </Link>
              <Link href="/admin/usulan" className={GAYA.sekunder}>
                <Inbox aria-hidden="true" className="size-4" />
                <span>
                  Lihat antrean usulan{usulanMenunggu > 0 ? ` (${usulanMenunggu})` : ""}
                </span>
              </Link>
            </div>
          </div>
        ) : !gagalMuat ? (
          <ul className="flex flex-col gap-4">
            {daftar.map((l) => {
              const sudahDitangguhkan = l.team?.status === "ditangguhkan";
              return (
                <li key={l.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-xs text-muted-foreground">
                        Ketua: {l.team?.leader?.display_name ?? "—"}
                        {l.team?.competition?.name ? ` · Lomba: ${l.team.competition.name}` : ""}
                        {" · "}Dilaporkan {formatTanggalJamWib(l.created_at)}
                      </p>
                      <h2 className="mt-1 break-words text-lg font-semibold text-foreground">
                        {l.team?.name ?? "Tim tidak ditemukan"}
                      </h2>
                    </div>
                    {sudahDitangguhkan && (
                      <LencanaStatus jenis="bahaya" className="shrink-0">
                        Sudah ditangguhkan
                      </LencanaStatus>
                    )}
                  </div>

                  <div className="mt-4 rounded-xl border border-border bg-secondary/60 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      <MessageSquareWarning aria-hidden="true" className="size-3.5 shrink-0 text-warning" />
                      <span>Alasan laporan</span>
                    </p>
                    <blockquote className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                      {l.reason}
                    </blockquote>
                  </div>

                  {l.team?.competition_id && l.team?.id && (
                    <div className="mt-3">
                      <Link
                        href={`/lomba/${l.team.competition_id}#tim-${l.team.id}`}
                        className={GAYA.tautan}
                      >
                        <span>Periksa tim di halaman lomba</span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                      </Link>
                    </div>
                  )}

                  {sudahDitangguhkan && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-border bg-secondary/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-link" />
                      <p>Tim ini sudah ditangguhkan. Kamu bisa mengabaikan/menutup laporan duplikat ini.</p>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-border pt-4">
                    {!sudahDitangguhkan ? (
                      <>
                        <KonfirmasiAksi label="Tangguhkan tim" bahaya className="open:w-full">
                          <form action={tangguhkanTim} className="flex flex-col gap-3">
                            <input type="hidden" name="id" value={l.id} />
                            <label htmlFor={`alasan-${l.id}`} className="text-sm font-medium text-foreground">
                              Alasan penangguhan (minimal 5 karakter)
                            </label>
                            <TeksBerhitung
                              id={`alasan-${l.id}`}
                              name="alasan"
                              minLength={5}
                              maxLength={300}
                              rows={3}
                              required
                              placeholder="Jelaskan alasan penangguhan tim..."
                            />
                            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-foreground">
                              <input
                                type="checkbox"
                                name="konfirmasi"
                                required
                                className="mt-0.5 h-5 w-5 shrink-0 accent-destructive"
                              />
                              <span>
                                Saya yakin tim ini ditangguhkan. Tim akan disembunyikan dan ketua mendapat notifikasi.
                              </span>
                            </label>
                            <TombolAksi className={`self-start ${GAYA.bahaya}`} teksPending="Menangguhkan...">
                              Ya, tangguhkan tim
                            </TombolAksi>
                          </form>
                        </KonfirmasiAksi>

                        <KonfirmasiAksi label="Abaikan laporan" className="open:w-full">
                          <p className="text-sm text-muted-foreground">
                            Laporan ditandai selesai tanpa menangguhkan tim.
                          </p>
                          <form action={abaikanLaporan}>
                            <input type="hidden" name="id" value={l.id} />
                            <TombolAksi className={GAYA.sekunder} teksPending="Mengabaikan...">
                              Ya, abaikan laporan
                            </TombolAksi>
                          </form>
                        </KonfirmasiAksi>
                      </>
                    ) : (
                      <KonfirmasiAksi label="Tutup laporan" className="open:w-full">
                        <p className="text-sm text-muted-foreground">
                          Laporan duplikat ini akan ditandai selesai. Status penangguhan tim tidak berubah.
                        </p>
                        <form action={abaikanLaporan}>
                          <input type="hidden" name="id" value={l.id} />
                          <TombolAksi className={GAYA.primer} teksPending="Menutup...">
                            Ya, tutup laporan
                          </TombolAksi>
                        </form>
                      </KonfirmasiAksi>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}

        <section aria-labelledby="judul-ditangguhkan" className="flex flex-col gap-4">
          <div>
            <h2 id="judul-ditangguhkan" className="text-xl font-semibold text-foreground">
              Tim ditangguhkan
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {timDitangguhkan.length} tim sedang disembunyikan dari pengguna. Pulihkan kalau penangguhan keliru atau masalahnya sudah selesai.
            </p>
          </div>

          {timDitangguhkan.length === 0 ? (
            <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
              Tidak ada tim yang sedang ditangguhkan.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {timDitangguhkan.map((t) => (
                <li key={t.id} className="rounded-2xl border border-border bg-card p-5">
                  <p className="text-xs text-muted-foreground">
                    {t.competition?.name ?? "Lomba"} · Ketua: {t.leader?.display_name ?? "—"}
                  </p>
                  <h3 className="mt-1 break-words text-lg font-semibold text-foreground">{t.name}</h3>
                  {alasanTim.get(t.id) && (
                    <p className="mt-3 text-sm text-foreground">
                      Alasan penangguhan: {alasanTim.get(t.id)}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-border pt-4">
                    <Link href={`/lomba/${t.competition_id}#tim-${t.id}`} className={GAYA.sekunder}>
                      Lihat tim
                    </Link>
                    <KonfirmasiAksi label="Pulihkan tim" className="open:w-full">
                      <p className="text-sm text-muted-foreground">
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
