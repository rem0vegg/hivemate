import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowDown,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  ListChecks,
  Pencil,
  Plus,
  Trophy,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggal,
  keadaanLomba,
  labelKeadaan,
  linkResmiAman,
  sisaHari,
  type KeadaanLomba,
} from "@/lib/lomba";
import { BUCKET_FOTO, MASA_BERLAKU_URL } from "@/lib/foto";
import { CATEGORIES } from "@/lib/constants";
import { ambilKonteksNav } from "@/lib/nav";
import {
  batalLamar,
  bubarkanTim,
  bukaLowongan,
  keluarkanAnggota,
  keluarTim,
  laporTim,
  lamar,
  terimaLamaran,
  tolakLamaran,
  tutupRecruitment,
} from "./actions";
import { BagianUbahTim } from "./form-ubah-tim";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import NavigasiUtama from "@/components/nav-utama";
import TeksBerhitung from "@/components/teks-berhitung";
import { GAYA } from "@/lib/gaya";

// Link kontak tim memakai aturan yang sama dengan link resmi: hanya https.
const linkAman = linkResmiAman;

// Pesan keberhasilan tampil hijau. Selebihnya (galat) tampil merah.
const PESAN_SUKSES = new Set([
  "tim-dibuat",
  "lamaran-terkirim",
  "lamaran-dibatalkan",
  "lamaran-diterima",
  "lamaran-ditolak",
  "laporan-terkirim",
  "tim-dibubarkan",
  "anggota-dikeluarkan",
  "keluar-tim",
  "tim-diubah",
  "recruitment-ditutup",
  "lowongan-dibuka",
]);

const PESAN: Record<string, string> = {
  // Berhasil
  "tim-dibuat": "Tim berhasil dibuat. Kamu menjadi ketua tim ini.",
  "lamaran-terkirim": "Lamaran terkirim. Ketua tim mendapat notifikasi.",
  "lamaran-dibatalkan": "Lamaran dibatalkan. Kamu bisa melamar tim lain.",
  "lamaran-diterima": "Lamaran diterima. Pelamar sudah masuk ke tim.",
  "lamaran-ditolak": "Lamaran ditolak. Pelamar mendapat notifikasi.",
  "laporan-terkirim": "Laporan kamu sudah dikirim dan akan ditinjau admin.",
  "tim-dibubarkan": "Tim sudah dibubarkan. Lowongannya ikut ditutup.",
  "recruitment-ditutup": "Lowongan ditutup. Tim tidak lagi menerima lamaran baru.",
  "lowongan-dibuka": "Lowongan tim dibuka lagi.",
  "anggota-dikeluarkan": "Anggota sudah dikeluarkan dari tim.",
  "keluar-tim": "Kamu sudah keluar dari tim. Kamu bisa melamar tim lain selama pendaftaran dibuka.",
  "tim-diubah": "Perubahan tim tersimpan.",
  // Gagal, dengan penyebab dan langkah berikutnya
  "sudah-aktif": "Kamu sudah punya lamaran aktif di lomba ini. Batalkan dulu kalau mau melamar tim lain.",
  "sudah-punya-tim": "Kamu sudah tergabung di sebuah tim di lomba ini, jadi tidak bisa melamar tim lain. Keluar dari timmu dulu kalau mau pindah.",
  "tidak-bisa-melamar": "Lamaran tidak bisa dikirim. Kamu mungkin sudah punya tim atau lamaran aktif di lomba ini. Muat ulang halaman untuk melihat statusmu.",
  "tim-penuh": "Tim ini sudah penuh.",
  "tim-tutup": "Tim ini tidak menerima anggota baru.",
  "tim-ditangguhkan": "Tim ini sedang ditangguhkan admin.",
  tutup: "Pendaftaran untuk lomba ini sudah ditutup.",
  "sudah-lapor": "Kamu sudah melaporkan tim ini.",
  "lamaran-tidak-aktif": "Lamaran ini sudah tidak aktif, misalnya sudah diputuskan atau dibatalkan. Muat ulang halaman.",
  "bukan-ketua": "Hanya ketua tim yang bisa melakukan ini.",
  "ketua-tetap": "Ketua tidak bisa dikeluarkan dari tim.",
  "ketua-tidak-keluar": "Ketua tidak bisa keluar dari tim. Bubarkan tim kalau perlu.",
  "bukan-anggota": "Kamu bukan anggota tim ini.",
  "anggota-hilang": "Anggota itu sudah tidak ada di tim ini. Muat ulang halaman.",
  "tim-hilang": "Tim tidak ditemukan. Muat ulang halaman.",
  "lowongan-sudah-buka": "Lowongan tim ini sudah terbuka.",
  "recruitment-status": "Lowongan tidak bisa ditutup dari status tim sekarang.",
  "belum-konfirmasi": "Centang konfirmasi dulu sebelum melanjutkan.",
  gagal: "Aksi belum berhasil. Muat ulang halaman, lalu coba lagi.",
};

const TAUTAN_UTILITAS =
  "inline-flex h-11 items-center gap-1.5 rounded-lg border border-transparent px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-border hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80";

function konfigBadgeLomba(
  keadaan: KeadaanLomba,
  lomba: { status: string; event_date: string; register_deadline: string },
): { jenis: JenisStatus; label: string; mendesak: boolean } {
  const label = labelKeadaan(keadaan, lomba);
  if (keadaan !== "tayang") {
    return { jenis: "netral", label, mendesak: false };
  }
  const sisa = sisaHari(lomba.register_deadline);
  if (sisa <= 3) {
    return { jenis: "peringatan", label, mendesak: true };
  }
  return { jenis: "sukses", label, mendesak: false };
}

export default function DetailLombaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string; kategori?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={3} kolom={1} label="Memuat lomba..." />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

type Tim = {
  id: string;
  leader_id: string;
  name: string;
  categories: string[];
  slot_total: number;
  status: string;
  link_kontak_tim: string | null;
  leader: { display_name: string } | null;
  team_members: { user_id: string; role: string; profiles: { display_name: string; foto_path: string | null } | null }[];
};

type Pelamar = {
  id: string;
  team_id: string;
  user_id: string;
  profiles: { display_name: string; level: string } | null;
};

async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string; kategori?: string | string[] }>;
}) {
  await connection();
  const { id } = await params;
  const { pesan, kategori: rawKategori } = await searchParams;
  const kategoriFilter =
    typeof rawKategori === "string" && (CATEGORIES as readonly string[]).includes(rawKategori)
      ? rawKategori
      : null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
    if (!profil) redirect("/profil/lengkapi");
  }

  const [nav, { data: lomba }, { data: tim }] = await Promise.all([
    ambilKonteksNav(supabase, user?.id),
    supabase
      .from("competitions")
      .select("id, name, organizer, event_date, register_deadline, prize_pool, status, link_resmi, jadwal, kualifikasi, poster_url, postingan_resmi")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("id, name, categories, slot_total, status, leader_id, link_kontak_tim, leader:profiles!leader_id(display_name), team_members(user_id, role, profiles:profiles!user_id(display_name, foto_path))")
      .eq("competition_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (!lomba) notFound();
  const keadaan = keadaanLomba(lomba);
  const badgeLomba = konfigBadgeLomba(keadaan, lomba);
  const posterAman = linkResmiAman(lomba.poster_url);
  const linkResmi = linkResmiAman(lomba.link_resmi);
  const postinganResmi = linkResmiAman(lomba.postingan_resmi);

  // Tim yang ditangguhkan admin hanya terlihat oleh ketuanya dan admin (STATES_LOMBA.md, bagian 4).
  const daftarTim = ((tim ?? []) as unknown as Tim[]).filter(
    (t) => t.status !== "ditangguhkan" || t.leader_id === user?.id || nav.adalahAdmin,
  );
  const timTersaring = kategoriFilter
    ? daftarTim.filter((t) => t.categories.includes(kategoriFilter))
    : daftarTim;

  // Hitung jumlah tim per kategori untuk mencegah pengguna memilih kategori kosong.
  const hitungKategori = new Map<string, number>();
  for (const kat of CATEGORIES) {
    hitungKategori.set(kat, 0);
  }
  for (const t of daftarTim) {
    for (const kat of t.categories) {
      if (hitungKategori.has(kat)) {
        hitungKategori.set(kat, (hitungKategori.get(kat) ?? 0) + 1);
      }
    }
  }

  // Foto anggota: bucket privat, jadi dibuatkan signed URL sementara di server.
  const jalurFoto = [
    ...new Set(
      daftarTim.flatMap((t) => t.team_members.map((m) => m.profiles?.foto_path).filter((p): p is string => !!p)),
    ),
  ];
  const urlFoto = new Map<string, string>();
  if (jalurFoto.length > 0) {
    const { data: signed } = await supabase.storage.from(BUCKET_FOTO).createSignedUrls(jalurFoto, MASA_BERLAKU_URL);
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) urlFoto.set(s.path, s.signedUrl);
    }
  }

  // Lamaran aktif milik user & pelamar tim yang diketuai user.
  const [{ data: lamaranSaya }, { data: pelamar }] = user
    ? await Promise.all([
        supabase
          .from("team_applications")
          .select("id, team_id, status")
          .eq("competition_id", id)
          .eq("user_id", user.id)
          .in("status", ["menunggu", "diterima"])
          .maybeSingle(),
        supabase
          .from("team_applications")
          .select("id, team_id, user_id, profiles:profiles!user_id(display_name, level)")
          .eq("competition_id", id)
          .eq("status", "menunggu")
          .order("created_at", { ascending: true }),
      ])
    : [{ data: null }, { data: [] }];

  const daftarPelamar = (pelamar ?? []) as unknown as Pelamar[];

  const bisaDaftar = keadaan === "tayang";
  const pesanTeks = pesan ? PESAN[pesan] : null;
  // Satu pemain satu posisi per lomba (STATES_LOMBA.md, bagian 4 dan 5): ketua, anggota, atau pelamar yang
  // menunggu tidak bisa membuat tim baru, dan yang sudah punya tim tidak bisa melamar tim lain.
  const timSaya = daftarTim.find((t) => t.leader_id === user?.id);
  const timDiikuti = user ? daftarTim.find((t) => t.team_members.some((m) => m.user_id === user.id)) : undefined;
  const sudahPunyaPosisi = Boolean(timDiikuti || lamaranSaya);
  const timAnggotaSaya =
    user && !timSaya
      ? (daftarTim.find(
          (t) => t.leader_id !== user.id && t.team_members.some((m) => m.user_id === user.id),
        ) ??
        (lamaranSaya?.status === "diterima"
          ? daftarTim.find((t) => t.id === lamaranSaya.team_id)
          : undefined))
      : undefined;
  const timLamaranSaya =
    !timSaya && !timAnggotaSaya && lamaranSaya?.status === "menunggu"
      ? daftarTim.find((t) => t.id === lamaranSaya.team_id)
      : undefined;

  const statusKamu: {
    label: string;
    jenis: JenisStatus;
    namaTim: string;
    catatan: string;
    href: string;
  } | null = (() => {
    const buatHref = (teamId: string | undefined) => {
      if (!teamId) return "#daftar-tim";
      const tampil = timTersaring.some((t) => t.id === teamId);
      if (tampil) return `#tim-${teamId}`;
      const ada = daftarTim.some((t) => t.id === teamId);
      return ada ? `/lomba/${id}#tim-${teamId}` : "#daftar-tim";
    };

    if (timSaya) {
      const pelamarMenunggu = daftarPelamar.filter((p) => p.team_id === timSaya.id).length;
      return {
        label: "Ketua tim",
        jenis: "sukses",
        namaTim: timSaya.name,
        catatan:
          pelamarMenunggu > 0
            ? `${pelamarMenunggu} pelamar menunggu keputusanmu.`
            : "Kamu mengelola tim ini.",
        href: buatHref(timSaya.id),
      };
    }

    if (timAnggotaSaya || lamaranSaya?.status === "diterima") {
      return {
        label: "Anggota tim",
        jenis: "sukses",
        namaTim: timAnggotaSaya?.name ?? "Tim kamu",
        catatan: "Kamu sudah bergabung di tim ini.",
        href: buatHref(timAnggotaSaya?.id ?? lamaranSaya?.team_id),
      };
    }

    if (lamaranSaya?.status === "menunggu") {
      return {
        label: "Lamaran menunggu",
        jenis: "peringatan",
        namaTim: timLamaranSaya?.name ?? "Tim yang kamu lamar",
        catatan: "Menunggu keputusan ketua tim. Batalkan lamaran dulu kalau mau membuat tim sendiri.",
        href: buatHref(lamaranSaya.team_id),
      };
    }

    return null;
  })();

  const barisJadwal = lomba.jadwal
    ? lomba.jadwal.split("\n").filter((b: string) => b.trim())
    : [];
  const barisKualifikasi = lomba.kualifikasi
    ? lomba.kualifikasi.split("\n").filter((b: string) => b.trim())
    : [];
  const adaInfoTambahan = barisJadwal.length > 0 || barisKualifikasi.length > 0;
  const tampilBuatTim = !sudahPunyaPosisi && bisaDaftar && !!user;
  const adaBarisAksiHero = tampilBuatTim || !!linkResmi || !!postinganResmi;

  return (
    <>
      <NavigasiUtama aktif="lomba" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main id="main-content" className="mx-auto w-full max-w-3xl p-6">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <Link
            href="/lomba"
            className="inline-flex min-h-11 shrink-0 items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
          >
            Lomba
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span aria-current="page" className="min-w-0 truncate font-medium text-foreground">
            {lomba.name}
          </span>
        </nav>

        <PesanAksi teks={pesanTeks} sukses={!!pesan && PESAN_SUKSES.has(pesan)} className="mt-3" />

        <section
          aria-labelledby="judul-lomba"
          className="mt-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          <div className={posterAman ? "grid gap-6 md:grid-cols-[minmax(0,1fr)_220px] md:items-start" : ""}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    {lomba.organizer}
                  </p>
                  <LencanaStatus jenis={badgeLomba.jenis} className="gap-1">
                    {badgeLomba.mendesak && <Clock aria-hidden="true" className="size-3 shrink-0" />}
                    <span>{badgeLomba.label}</span>
                  </LencanaStatus>
                </div>

                {nav.adalahAdmin && (
                  <Link
                    href={`/admin/lomba/${lomba.id}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
                  >
                    <Pencil aria-hidden="true" className="size-3.5 text-accent-link" />
                    <span>Ubah lomba (Admin)</span>
                  </Link>
                )}
              </div>

              <h1
                id="judul-lomba"
                className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
              >
                {lomba.name}
              </h1>

              {adaBarisAksiHero && (
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  {tampilBuatTim && (
                    <Link href={`/lomba/${lomba.id}/buat-tim`} className={GAYA.primer}>
                      <Plus aria-hidden="true" className="size-4" />
                      <span>Buat tim</span>
                    </Link>
                  )}

                  {linkResmi && (
                    <a
                      href={linkResmi}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={TAUTAN_UTILITAS}
                    >
                      <span>Buka situs resmi lomba</span>
                      <ExternalLink aria-hidden="true" className="size-4 text-accent-link" />
                    </a>
                  )}

                  {postinganResmi && (
                    <a
                      href={postinganResmi}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={TAUTAN_UTILITAS}
                    >
                      <span>Lihat postingan resmi</span>
                      <ExternalLink aria-hidden="true" className="size-4 text-accent-link" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {posterAman && (
              <div className="flex items-center justify-center overflow-hidden rounded-xl border border-border bg-secondary/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={posterAman}
                  alt={`Poster ${lomba.name}`}
                  className="max-h-80 w-full object-contain"
                />
              </div>
            )}
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-border pt-5 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Clock aria-hidden="true" className="size-3.5 text-accent-link" />
                <span>Deadline daftar</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-foreground">
                {formatTanggal(lomba.register_deadline)}
              </dd>
            </div>

            <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Calendar aria-hidden="true" className="size-3.5 text-accent-link" />
                <span>Tanggal lomba</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-foreground">
                {formatTanggal(lomba.event_date)}
              </dd>
            </div>

            <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Trophy aria-hidden="true" className="size-3.5 text-accent-link" />
                <span>Prize pool</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-foreground">
                {lomba.prize_pool ?? "Belum diumumkan"}
              </dd>
            </div>
          </dl>
        </section>

        {adaInfoTambahan && (
          <section
            aria-label="Jadwal dan kualifikasi lomba"
            className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6"
          >
            <div
              className={`grid grid-cols-1 gap-6 ${
                barisJadwal.length > 0 && barisKualifikasi.length > 0 ? "sm:grid-cols-2" : ""
              }`}
            >
              {barisJadwal.length > 0 && (
                <div aria-labelledby="jadwal-lomba">
                  <h2 id="jadwal-lomba" className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Calendar aria-hidden="true" className="size-4 text-accent-link" />
                    <span>Jadwal</span>
                  </h2>
                  <ul className="mt-3 flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
                    {barisJadwal.map((b: string, i: number) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-link"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {barisKualifikasi.length > 0 && (
                <div aria-labelledby="kualifikasi-lomba">
                  <h2
                    id="kualifikasi-lomba"
                    className="flex items-center gap-2 text-sm font-semibold text-foreground"
                  >
                    <ListChecks aria-hidden="true" className="size-4 text-accent-link" />
                    <span>Kualifikasi</span>
                  </h2>
                  <ul className="mt-3 flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
                    {barisKualifikasi.map((b: string, i: number) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-link"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {statusKamu && (
          <div
            role="region"
            aria-label="Status kamu di lomba ini"
            className="sticky top-3 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent-link/50 bg-[#161B45]/95 px-4 py-3.5 shadow-lg shadow-black/30 backdrop-blur-md"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <LencanaStatus jenis={statusKamu.jenis}>{statusKamu.label}</LencanaStatus>
                <span className="truncate text-sm font-semibold text-foreground">{statusKamu.namaTim}</span>
              </div>
              <p className="text-xs text-muted-foreground">{statusKamu.catatan}</p>
            </div>

            <Link
              href={statusKamu.href}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-accent-link/60 bg-chip-active px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
            >
              <span>Lompat ke tim kamu</span>
              <ArrowDown aria-hidden="true" className="size-4" />
            </Link>
          </div>
        )}

        <section id="daftar-tim" className="mt-8 scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-foreground">Tim yang sudah terbentuk</h2>
            {daftarTim.length > 0 && (
              <span className="text-sm tabular-nums text-muted-foreground">
                {timTersaring.length} dari {daftarTim.length} tim
              </span>
            )}
          </div>

          {daftarTim.length > 0 && (
            <nav aria-label="Filter kategori tim" className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/lomba/${id}`}
                scroll={false}
                aria-current={!kategoriFilter ? "true" : undefined}
                className={`inline-flex min-h-11 items-center rounded-lg border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 ${
                  !kategoriFilter
                    ? "border-accent-link bg-chip-active text-foreground"
                    : "border-[#6E6EA8] bg-secondary/50 text-muted-foreground hover:border-[#A5A5D8] hover:text-foreground"
                }`}
              >
                {!kategoriFilter && <Check aria-hidden="true" className="mr-1.5 size-4" />}
                Semua kategori ({daftarTim.length})
              </Link>
              {CATEGORIES.map((kat) => {
                const aktif = kategoriFilter === kat;
                const jumlah = hitungKategori.get(kat) ?? 0;
                const kosong = jumlah === 0;
                return (
                  <Link
                    key={kat}
                    href={`/lomba/${id}?kategori=${encodeURIComponent(kat)}`}
                    scroll={false}
                    aria-current={aktif ? "true" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-lg border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 ${
                      aktif
                        ? "border-accent-link bg-chip-active text-foreground"
                        : kosong
                          ? "border-border/50 bg-secondary/20 text-muted-foreground/50 hover:border-border hover:text-muted-foreground"
                          : "border-[#6E6EA8] bg-secondary/50 text-muted-foreground hover:border-[#A5A5D8] hover:text-foreground"
                    }`}
                  >
                    {aktif && <Check aria-hidden="true" className="mr-1.5 size-4" />}
                    <span>
                      {kat}{" "}
                      <span className="tabular-nums">({jumlah})</span>
                    </span>
                  </Link>
                );
              })}
            </nav>
          )}

          {daftarTim.length === 0 ? (
            <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-6">
              <p className="text-sm text-muted-foreground">Belum ada tim di lomba ini.</p>
              {bisaDaftar && user && !sudahPunyaPosisi && (
                <Link href={`/lomba/${lomba.id}/buat-tim`} className={GAYA.primer}>
                  Jadilah ketua pertama
                </Link>
              )}
            </div>
          ) : timTersaring.length === 0 ? (
            <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-6">
              <p className="text-sm text-muted-foreground">Belum ada tim untuk kategori {kategoriFilter}.</p>
              <Link href={`/lomba/${id}`} scroll={false} className={GAYA.sekunder}>
                Tampilkan semua tim
              </Link>
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-4">
              {timTersaring.map((t) => {
                const adalahKetua = user?.id === t.leader_id;
                const adalahAnggota = t.team_members.some((m) => m.user_id === user?.id);
                const lamarKeSini = lamaranSaya?.team_id === t.id;
                const sisa = t.slot_total - t.team_members.length;
                const pelamarTim = daftarPelamar.filter((p) => p.team_id === t.id);

                const bisaLamar =
                  bisaDaftar && user && !adalahKetua && !adalahAnggota && !timDiikuti && t.status === "terbuka" && !lamaranSaya;
                const tampilSudahPunyaTimInfo =
                  bisaDaftar && user && Boolean(timDiikuti) && !adalahKetua && !adalahAnggota && t.status === "terbuka";
                const tampilTutupInfo =
                  bisaDaftar && user && !adalahKetua && !adalahAnggota && !timDiikuti && t.status !== "terbuka" && !lamaranSaya;
                const urlChat = linkAman(t.link_kontak_tim);
                const tampilChat = (adalahKetua || adalahAnggota) && !!urlChat;
                const tampilLapor = !!user && !adalahKetua && !adalahAnggota;
                const tampilBatalLamar = lamarKeSini && lamaranSaya?.status === "menunggu";
                const tampilKeluarTim = adalahAnggota && !adalahKetua;
                const adaAksiKartu =
                  bisaLamar ||
                  tampilSudahPunyaTimInfo ||
                  tampilTutupInfo ||
                  tampilChat ||
                  tampilLapor ||
                  tampilBatalLamar ||
                  tampilKeluarTim;

                return (
                  <li
                    key={t.id}
                    id={`tim-${t.id}`}
                    className="scroll-mt-24 rounded-2xl border border-border bg-card p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-semibold text-foreground">{t.name}</h3>
                        {t.categories.length > 0 && (
                          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={`Kategori ${t.name}`}>
                            {t.categories.map((kat) => (
                              <li
                                key={kat}
                                className="rounded-md border border-border bg-secondary/70 px-2 py-0.5 text-xs text-muted-foreground"
                              >
                                {kat}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      {t.status === "terbuka" && (
                        <LencanaStatus jenis="sukses">Terbuka · {sisa} slot tersisa</LencanaStatus>
                      )}
                      {t.status === "penuh" && <LencanaStatus jenis="peringatan">Penuh</LencanaStatus>}
                      {t.status === "ditutup" && <LencanaStatus jenis="netral">Lowongan ditutup</LencanaStatus>}
                      {t.status === "ditangguhkan" && <LencanaStatus jenis="bahaya">Ditangguhkan</LencanaStatus>}
                    </div>

                    <p className="mt-3 text-sm text-muted-foreground">
                      Ketua: {t.leader?.display_name ?? "—"} ·{" "}
                      <span className="tabular-nums">
                        {t.team_members.length} / {t.slot_total}
                      </span>{" "}
                      anggota
                    </p>

                    <div
                      role="progressbar"
                      aria-valuenow={t.team_members.length}
                      aria-valuemin={0}
                      aria-valuemax={t.slot_total}
                      aria-label={`Slot tim ${t.name}: ${t.team_members.length} dari ${t.slot_total} anggota terisi`}
                      className="mt-3 flex gap-1.5"
                    >
                      {Array.from({ length: t.slot_total }, (_, i) => (
                        <span
                          key={i}
                          aria-hidden="true"
                          className={`h-2 flex-1 rounded-full ${
                            i < t.team_members.length ? "bg-accent-link" : "bg-muted"
                          }`}
                        />
                      ))}
                    </div>

                    <ul className="mt-4 flex flex-wrap gap-2" aria-label={`Anggota ${t.name}`}>
                      {t.team_members.map((m) => {
                        const foto = m.profiles?.foto_path ? urlFoto.get(m.profiles.foto_path) : undefined;
                        const nama = m.profiles?.display_name ?? "—";
                        return (
                          <li key={m.user_id}>
                            <Link
                              href={`/pemain/${m.user_id}?dari=${id}`}
                              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-secondary py-1.5 pl-1.5 pr-3.5 text-xs text-foreground transition-colors hover:border-ring hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
                            >
                              {foto ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={foto}
                                  alt=""
                                  className="h-7 w-7 rounded-full object-cover"
                                />
                              ) : (
                                <span
                                  className="grid h-7 w-7 place-items-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground"
                                  aria-hidden="true"
                                >
                                  {nama.slice(0, 1).toLocaleUpperCase("id-ID")}
                                </span>
                              )}
                              <span>{nama}</span>
                              {m.role === "ketua" && <span className="text-accent-link">· Ketua</span>}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>

                    {adaAksiKartu && (
                      <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-border/70 pt-4">
                        {bisaLamar && (
                          <form action={lamar.bind(null, id)}>
                            <input type="hidden" name="team_id" value={t.id} />
                            <TombolAksi className={GAYA.primer} teksPending="Mengirim lamaran...">
                              Lamar tim ini
                            </TombolAksi>
                          </form>
                        )}

                        {tampilSudahPunyaTimInfo && (
                          <p className="w-full text-xs text-muted-foreground">
                            Kamu sudah tergabung di tim lain di lomba ini, jadi tidak bisa melamar ke sini.
                          </p>
                        )}

                        {tampilTutupInfo && (
                          <p className="w-full text-xs text-muted-foreground">
                            {t.status === "penuh"
                              ? "Semua slot sudah terisi. Tim ini tidak menerima lamaran baru."
                              : "Ketua menutup lowongan tim ini. Pilih tim lain."}
                          </p>
                        )}

                        {tampilChat && urlChat && (
                          <a
                            href={urlChat}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={GAYA.sekunder}
                          >
                            <span>Buka chat tim</span>
                            <ExternalLink aria-hidden="true" className="size-4" />
                          </a>
                        )}

                        {tampilBatalLamar && lamaranSaya && (
                          <KonfirmasiAksi label="Batalkan lamaran" className="open:w-full">
                            <p className="text-sm text-muted-foreground">
                              Slot tidak lagi dikunci untukmu, dan kamu bisa melamar lagi selama tim masih terbuka.
                            </p>
                            <form action={batalLamar.bind(null, id)}>
                              <input type="hidden" name="application_id" value={lamaranSaya.id} />
                              <TombolAksi className={GAYA.sekunder} teksPending="Membatalkan...">
                                Ya, batalkan lamaran
                              </TombolAksi>
                            </form>
                          </KonfirmasiAksi>
                        )}

                        {tampilKeluarTim && (
                          <KonfirmasiAksi label="Keluar dari tim" bahaya className="open:w-full">
                            <p className="text-sm text-muted-foreground">
                              Slotmu dibuka lagi dan ketua mendapat notifikasi. Kamu bisa melamar tim lain selama pendaftaran masih dibuka.
                            </p>
                            <form action={keluarTim.bind(null, id)}>
                              <input type="hidden" name="team_id" value={t.id} />
                              <TombolAksi className={GAYA.bahaya} teksPending="Keluar...">
                                Ya, keluar dari tim
                              </TombolAksi>
                            </form>
                          </KonfirmasiAksi>
                        )}

                        {tampilLapor && (
                          <KonfirmasiAksi label="Laporkan tim ini" className="open:w-full">
                            <form action={laporTim.bind(null, id)} className="flex flex-col gap-3">
                              <input type="hidden" name="team_id" value={t.id} />
                              <label htmlFor={`alasan-tim-${t.id}`} className="text-sm font-medium text-foreground">
                                Alasan laporan (10–300 karakter)
                              </label>
                              <TeksBerhitung
                                id={`alasan-tim-${t.id}`}
                                name="alasan"
                                minLength={10}
                                maxLength={300}
                                rows={3}
                                required
                                placeholder="Jelaskan masalahnya secara singkat..."
                              />
                              <TombolAksi className={`self-start ${GAYA.sekunder}`} teksPending="Mengirim laporan...">
                                Kirim laporan
                              </TombolAksi>
                            </form>
                          </KonfirmasiAksi>
                        )}
                      </div>
                    )}

                    {adalahKetua && (
                      <section
                        aria-label={`Kelola tim ${t.name}`}
                        className="mt-6 flex flex-col gap-5 rounded-xl border border-border bg-background/80 p-4 sm:p-5"
                      >
                        <BagianUbahTim
                          competitionId={id}
                          timId={t.id}
                          jumlahPelamar={pelamarTim.length}
                          awal={{
                            name: t.name,
                            link_kontak: t.link_kontak_tim ?? "",
                            categories: t.categories,
                            cari: String(Math.max(0, t.slot_total - t.team_members.length)),
                          }}
                          pilihanCari={[0, 1, 2].filter(
                            (c) => t.team_members.length + c >= 2 && t.team_members.length + c <= 3,
                          )}
                        />

                        <div>
                          <h5 className="text-sm font-semibold text-foreground">
                            Anggota{" "}
                            <span className="tabular-nums text-muted-foreground">
                              ({t.team_members.length}/{t.slot_total})
                            </span>
                          </h5>
                          <ul className="mt-3 flex flex-col gap-3">
                            {t.team_members.map((m) => (
                              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3">
                                <span className="text-sm">
                                  <Link href={`/pemain/${m.user_id}?dari=${id}`} className={GAYA.tautan}>
                                    {m.profiles?.display_name ?? "—"}
                                  </Link>{" "}
                                  <span className="text-muted-foreground">
                                    · {m.role === "ketua" ? "Ketua" : "Anggota"}
                                  </span>
                                </span>
                                {m.role === "anggota" && (
                                  <KonfirmasiAksi label="Keluarkan" bahaya className="open:w-full">
                                    <p className="text-sm text-muted-foreground">
                                      {m.profiles?.display_name ?? "Anggota ini"} dikeluarkan dari tim dan mendapat notifikasi. Slotnya dibuka lagi.
                                    </p>
                                    <form action={keluarkanAnggota.bind(null, id)}>
                                      <input type="hidden" name="team_id" value={t.id} />
                                      <input type="hidden" name="user_id" value={m.user_id} />
                                      <TombolAksi className={GAYA.bahaya} teksPending="Mengeluarkan...">
                                        Ya, keluarkan
                                      </TombolAksi>
                                    </form>
                                  </KonfirmasiAksi>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="border-t border-border pt-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <h5 className="text-sm font-semibold text-foreground">Pelamar</h5>
                            <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
                              {pelamarTim.length}
                            </span>
                          </div>
                          {pelamarTim.length === 0 ? (
                            <p className="mt-2 text-sm text-muted-foreground">Belum ada pelamar.</p>
                          ) : (
                            <>
                              {sisa <= 0 && (
                                <p className="mt-2 text-xs text-warning">
                                  Slot penuh, jadi Terima nonaktif. Tambah slot lewat Ubah tim, atau keluarkan anggota.
                                </p>
                              )}
                              <ul className="mt-3 flex flex-col gap-3">
                                {pelamarTim.map((p) => (
                                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3">
                                    <span className="text-sm">
                                      <Link href={`/pemain/${p.user_id}?dari=${id}`} className={GAYA.tautan}>
                                        {p.profiles?.display_name ?? "—"}
                                      </Link>{" "}
                                      <span className="text-muted-foreground">· {p.profiles?.level ?? ""}</span>
                                    </span>
                                    <div className="flex flex-wrap items-start gap-2">
                                      <form action={terimaLamaran.bind(null, id)}>
                                        <input type="hidden" name="application_id" value={p.id} />
                                        <TombolAksi
                                          className={GAYA.primer}
                                          teksPending="Menerima..."
                                          disabled={sisa <= 0}
                                        >
                                          Terima
                                        </TombolAksi>
                                      </form>
                                      <KonfirmasiAksi label="Tolak" bahaya>
                                        <p className="text-sm text-muted-foreground">
                                          {p.profiles?.display_name ?? "Pelamar ini"} mendapat notifikasi bahwa lamarannya ditolak.
                                        </p>
                                        <form action={tolakLamaran.bind(null, id)}>
                                          <input type="hidden" name="application_id" value={p.id} />
                                          <TombolAksi className={GAYA.bahaya} teksPending="Menolak...">
                                            Ya, tolak
                                          </TombolAksi>
                                        </form>
                                      </KonfirmasiAksi>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </>
                          )}
                        </div>

                        <div className="border-t border-border pt-4">
                          <h5 className="text-sm font-semibold text-foreground">Lowongan tim</h5>
                          <div className="mt-3">
                            {(t.status === "terbuka" || t.status === "penuh") && (
                              <KonfirmasiAksi label="Tutup lowongan">
                                <form action={tutupRecruitment.bind(null, id)} className="flex flex-col gap-3">
                                  <input type="hidden" name="team_id" value={t.id} />
                                  <p className="text-sm text-muted-foreground">
                                    Tim tidak lagi menerima lamaran baru. Anggota yang ada tetap di tim. Lamaran yang masih menunggu tidak otomatis diterima.
                                  </p>
                                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground">
                                    <input
                                      type="checkbox"
                                      name="konfirmasi"
                                      required
                                      className="h-5 w-5 accent-[#818CE4]"
                                    />
                                    Saya yakin ingin menutup lowongan tim ini.
                                  </label>
                                  <TombolAksi className={`self-start ${GAYA.sekunder}`} teksPending="Menutup...">
                                    Ya, tutup lowongan
                                  </TombolAksi>
                                </form>
                              </KonfirmasiAksi>
                            )}

                            {t.status === "ditutup" && (
                              <form action={bukaLowongan.bind(null, id)} className="flex flex-col gap-3">
                                <input type="hidden" name="team_id" value={t.id} />
                                <p className="text-sm text-muted-foreground">
                                  Lowongan sedang ditutup. Buka lagi kalau masih mau cari anggota.
                                </p>
                                <TombolAksi className={`self-start ${GAYA.primer}`} teksPending="Membuka...">
                                  Buka lowongan
                                </TombolAksi>
                              </form>
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl border border-danger-border/40 bg-danger-hover/25 p-4">
                          <h5 className="flex items-center gap-2 text-sm font-semibold text-destructive">
                            <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
                            <span>Zona Berbahaya</span>
                          </h5>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            Membubarkan tim bersifat permanen dan tidak bisa dibatalkan.
                          </p>
                          <KonfirmasiAksi label="Bubarkan tim" bahaya className="mt-3">
                            <form action={bubarkanTim.bind(null, id)} className="flex flex-col gap-3">
                              <input type="hidden" name="team_id" value={t.id} />
                              <p className="text-sm text-muted-foreground">
                                Tim dibubarkan, anggota dikeluarkan, dan semua lowongan ditutup. Tindakan ini tidak bisa dibatalkan.
                              </p>
                              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground">
                                <input
                                  type="checkbox"
                                  name="konfirmasi"
                                  required
                                  className="h-5 w-5 accent-[#FF8FA3]"
                                />
                                Saya yakin ingin membubarkan tim ini.
                              </label>
                              <TombolAksi className={`self-start ${GAYA.bahaya}`} teksPending="Membubarkan...">
                                Ya, bubarkan tim
                              </TombolAksi>
                            </form>
                          </KonfirmasiAksi>
                        </div>
                      </section>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
