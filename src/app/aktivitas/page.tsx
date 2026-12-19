import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, Clock, Filter, Send, Trophy } from "lucide-react";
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

const FILTER_STATUS = ["semua", "menunggu", "diterima", "ditolak", "dibatalkan"] as const;
type FilterStatus = (typeof FILTER_STATUS)[number];

const LABEL_FILTER: Record<FilterStatus, string> = {
  semua: "Semua",
  menunggu: "Menunggu",
  diterima: "Diterima",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};

const LABEL_STATUS: Record<string, string> = {
  menunggu: "Menunggu keputusan ketua tim. Slot akan dikonfirmasi setelah diterima.",
  diterima: "Lamaran diterima. Kamu sudah terdaftar sebagai anggota tim ini.",
  ditolak: "Belum diterima kali ini. Kamu tetap bisa melamar tim lain selama pendaftaran masih dibuka.",
  dibatalkan: "Lamaran ini sudah kamu batalkan. Kamu bisa melamar lagi jika tim masih membuka lowongan.",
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
  searchParams: Promise<{ tab?: string | string[]; status?: string | string[]; pesan?: string }>;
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
  searchParams: Promise<{ tab?: string | string[]; status?: string | string[]; pesan?: string }>;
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

  const statusAktif: FilterStatus =
    typeof params.status === "string" && (FILTER_STATUS as readonly string[]).includes(params.status)
      ? (params.status as FilterStatus)
      : "semua";

  const [nav, { data }, { count: usulanMenunggu }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("team_applications")
      .select("id, team_id, status, created_at, team:teams!team_id(name, categories, competition:competitions!competition_id(id, name))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("competition_proposals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "menunggu"),
  ]);
  const daftar = (data ?? []) as unknown as Lamaran[];

  const hitunganStatus: Record<FilterStatus, number> = {
    semua: daftar.length,
    menunggu: 0,
    diterima: 0,
    ditolak: 0,
    dibatalkan: 0,
  };
  for (const l of daftar) {
    if (l.status === "menunggu" || l.status === "diterima" || l.status === "ditolak" || l.status === "dibatalkan") {
      hitunganStatus[l.status] += 1;
    }
  }

  const daftarTersaring =
    statusAktif === "semua" ? daftar : daftar.filter((l) => l.status === statusAktif);

  // Berhasil tampil hijau, gagal merah. Penyebab gagal disebut, bukan "coba lagi sebentar".
  const pesanTeks = params.pesan === "lamaran-dibatalkan"
    ? "Lamaran dibatalkan. Kamu bisa melamar tim lain."
    : params.pesan === "gagal"
      ? "Lamaran ini sudah tidak aktif, misalnya sudah diputuskan ketua. Muat ulang halaman."
      : null;

  return (
    <>
      <NavigasiUtama aktif="aktivitas" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Aktivitas</p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground">Lamaran tim kamu</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Pantau status lamaran yang kamu kirim, lanjutkan ke halaman tim saat diterima, atau batalkan lamaran yang masih menunggu.
          </p>
        </div>

        <SegmenAktivitas
          aktif="lamaran"
          jumlahMenunggu={{
            lamaran: hitunganStatus.menunggu,
            usulan: usulanMenunggu ?? 0,
            notifikasi: nav.belumDibaca,
          }}
        />

        <PesanAksi teks={pesanTeks} sukses={params.pesan === "lamaran-dibatalkan"} />

        {daftar.length > 0 && (
          <nav aria-label="Filter status lamaran" className="flex flex-wrap items-center gap-2">
            {FILTER_STATUS.map((s) => {
              const aktif = s === statusAktif;
              const href = s === "semua" ? "/aktivitas" : `/aktivitas?status=${s}`;
              return (
                <Link
                  key={s}
                  href={href}
                  scroll={false}
                  aria-current={aktif ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                    aktif
                      ? "border-accent-link bg-chip-active text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-ring hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <span>{LABEL_FILTER[s]}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      aktif ? "bg-background/50 text-foreground" : "bg-muted/80 text-muted-foreground"
                    }`}
                  >
                    {hitunganStatus[s]}
                  </span>
                </Link>
              );
            })}
          </nav>
        )}

        {daftar.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full border border-border bg-secondary text-accent-link">
              <Send aria-hidden="true" className="size-5" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">Belum ada lamaran tim</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Temukan lomba yang sedang dibuka di daftar lomba, pilih tim dengan slot tersedia, lalu kirim lamaran pertamamu.
            </p>
            <Link href="/lomba" className={`mt-2 ${GAYA.primer}`}>
              Cari tim di daftar lomba
            </Link>
          </div>
        ) : daftarTersaring.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full border border-border bg-secondary text-accent-link">
              <Filter aria-hidden="true" className="size-5" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              Tidak ada lamaran berstatus {LABEL_FILTER[statusAktif].toLowerCase()}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Coba pilih filter status lain untuk melihat seluruh riwayat lamaranmu.
            </p>
            <Link href="/aktivitas" scroll={false} className={`mt-1 ${GAYA.sekunder}`}>
              Tampilkan semua lamaran
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {daftarTersaring.map((l) => {
              const badge = LENCANA_STATUS[l.status] ?? { label: l.status, jenis: "netral" as JenisStatus };
              const compId = l.team?.competition?.id;
              const adaFooter = Boolean(compId) || l.status === "menunggu";
              return (
                <li key={l.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Trophy aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
                        <span>{l.team?.competition?.name ?? "Lomba tidak ditemukan"}</span>
                      </p>
                      <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">
                        {l.team?.name ?? "Tim sudah tidak ada"}
                      </h2>
                      {l.team?.categories?.length ? (
                        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Kategori tim">
                          {l.team.categories.map((kat) => (
                            <li
                              key={kat}
                              className="rounded-md border border-border bg-secondary/70 px-2 py-0.5 text-xs text-muted-foreground"
                            >
                              {kat}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    <LencanaStatus jenis={badge.jenis} className="shrink-0">
                      {badge.label}
                    </LencanaStatus>
                  </div>

                  <div className="mt-3.5 flex flex-col gap-1.5">
                    <p className="text-sm text-muted-foreground">{LABEL_STATUS[l.status] ?? l.status}</p>
                    <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                      <time dateTime={l.created_at}>Dikirim {formatTanggalWaktu(l.created_at)}</time>
                    </p>
                  </div>

                  {adaFooter && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                      {compId ? (
                        l.status === "diterima" ? (
                          <Link href={`/lomba/${compId}#tim-${l.team_id}`} className={GAYA.primer}>
                            <span>Lihat tim &amp; chat</span>
                            <ArrowRight aria-hidden="true" className="size-4" />
                          </Link>
                        ) : l.status === "menunggu" ? (
                          <Link href={`/lomba/${compId}#tim-${l.team_id}`} className={GAYA.tautan}>
                            <span>Lihat tim</span>
                            <ArrowRight aria-hidden="true" className="size-4" />
                          </Link>
                        ) : (
                          <Link href={`/lomba/${compId}`} className={GAYA.tautan}>
                            <span>Cari tim lain di lomba ini</span>
                            <ArrowRight aria-hidden="true" className="size-4" />
                          </Link>
                        )
                      ) : null}

                      {l.status === "menunggu" && (
                        <KonfirmasiAksi label="Batalkan lamaran" className="open:w-full">
                          <p className="text-sm text-muted-foreground">
                            Slot tidak lagi dikunci untukmu, dan kamu bisa melamar lagi selama tim masih terbuka.
                          </p>
                          <form action={batalLamarSaya}>
                            <input type="hidden" name="application_id" value={l.id} />
                            <input type="hidden" name="competition_id" value={compId ?? ""} />
                            <TombolAksi className={GAYA.bahaya} teksPending="Membatalkan...">
                              Ya, batalkan lamaran
                            </TombolAksi>
                          </form>
                        </KonfirmasiAksi>
                      )}
                    </div>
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
