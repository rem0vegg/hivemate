import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Calendar, Check, ChevronDown, ExternalLink, Pencil, Plus, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, keadaanLomba, labelKeadaan, linkResmiAman, type KeadaanLomba } from "@/lib/lomba";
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
import FormUbahTim from "./form-ubah-tim";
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

const JENIS_KEADAAN: Record<KeadaanLomba, JenisStatus> = {
  tayang: "sukses",
  "pendaftaran-ditutup": "peringatan",
  selesai: "netral",
};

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
  const { data: { user } } = await supabase.auth.getUser();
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

  // Tim yang ditangguhkan admin hanya terlihat oleh ketuanya dan admin (STATES_LOMBA.md, bagian 4).
  const daftarTim = ((tim ?? []) as unknown as Tim[]).filter(
    (t) => t.status !== "ditangguhkan" || t.leader_id === user?.id || nav.adalahAdmin,
  );
  const timTersaring = kategoriFilter
    ? daftarTim.filter((t) => t.categories.includes(kategoriFilter))
    : daftarTim;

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
  const timDiikuti = user ? daftarTim.find((t) => t.team_members.some((m) => m.user_id === user.id)) : undefined;
  const sudahPunyaPosisi = Boolean(timDiikuti || lamaranSaya);

  return (
    <>
      <NavigasiUtama belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main className="mx-auto w-full max-w-3xl p-6">
        <Link href="/lomba" className={GAYA.tautan}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Kembali ke daftar lomba</span>
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">{lomba.organizer}</p>
          <LencanaStatus jenis={JENIS_KEADAAN[keadaan]}>{labelKeadaan(keadaan, lomba)}</LencanaStatus>
        </div>

        <h1 className="mt-2 text-3xl font-semibold">{lomba.name}</h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#B8B5D9]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar aria-hidden="true" className="size-4 text-[#818CE4]" />
            <span>Daftar s.d. {formatTanggal(lomba.register_deadline)} · Lomba {formatTanggal(lomba.event_date)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Trophy aria-hidden="true" className="size-4 text-[#818CE4]" />
            <span>Prize pool: {lomba.prize_pool ?? "Belum diumumkan"}</span>
          </span>
        </div>

        <PesanAksi teks={pesanTeks} sukses={!!pesan && PESAN_SUKSES.has(pesan)} className="mt-5" />

        {linkResmiAman(lomba.poster_url) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={linkResmiAman(lomba.poster_url)!}
            alt={`Poster ${lomba.name}`}
            className="mt-6 max-h-96 w-auto rounded-2xl border border-[#353566]"
          />
        )}

        {lomba.jadwal && (
          <section className="mt-6" aria-labelledby="jadwal-lomba">
            <h2 id="jadwal-lomba" className="text-sm font-semibold">Jadwal</h2>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-[#B8B5D9]">
              {lomba.jadwal.split("\n").filter((b: string) => b.trim()).map((b: string, i: number) => <li key={i}>{b}</li>)}
            </ul>
          </section>
        )}

        {lomba.kualifikasi && (
          <section className="mt-6" aria-labelledby="kualifikasi-lomba">
            <h2 id="kualifikasi-lomba" className="text-sm font-semibold">Kualifikasi</h2>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-[#B8B5D9]">
              {lomba.kualifikasi.split("\n").filter((b: string) => b.trim()).map((b: string, i: number) => <li key={i}>{b}</li>)}
            </ul>
          </section>
        )}

        {/* Tombol aksi dibungkus flex dengan jarak yang sama, supaya tidak saling menempel (mobile: wrap). */}
        <div className="mt-6 flex flex-wrap gap-3">
          {linkResmiAman(lomba.link_resmi) && (
            <a
              href={linkResmiAman(lomba.link_resmi)!}
              target="_blank"
              rel="noopener noreferrer"
              className={GAYA.sekunder}
            >
              <span>Buka situs resmi lomba</span>
              <ExternalLink aria-hidden="true" className="size-4" />
            </a>
          )}

          {linkResmiAman(lomba.postingan_resmi) && (
            <a
              href={linkResmiAman(lomba.postingan_resmi)!}
              target="_blank"
              rel="noopener noreferrer"
              className={GAYA.sekunder}
            >
              <span>Lihat postingan resmi</span>
              <ExternalLink aria-hidden="true" className="size-4" />
            </a>
          )}

          {timDiikuti ? (
            <Link href={`/lomba/${lomba.id}#tim-${timDiikuti.id}`} className={GAYA.sekunder}>
              Lihat tim kamu
            </Link>
          ) : (
            bisaDaftar && user && !sudahPunyaPosisi && (
              <Link href={`/lomba/${lomba.id}/buat-tim`} className={GAYA.primer}>
                <Plus aria-hidden="true" className="size-4" />
                <span>Buat tim</span>
              </Link>
            )
          )}

          {nav.adalahAdmin && (
            <Link href={`/admin/lomba/${lomba.id}`} className={GAYA.sekunder}>
              <Pencil aria-hidden="true" className="size-4" />
              <span>Ubah lomba (Admin)</span>
            </Link>
          )}
        </div>

        {lamaranSaya && (
          <p className="mt-4 text-sm text-[#B8B5D9]">
            {lamaranSaya.status === "diterima"
              ? "Kamu sudah jadi anggota tim di lomba ini."
              : "Kamu punya lamaran yang menunggu di lomba ini. Batalkan dulu lamaran itu kalau mau membuat tim sendiri."}
          </p>
        )}

        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Tim yang sudah terbentuk</h2>
            {daftarTim.length > 0 && (
              <span className="text-sm text-[#B8B5D9]">{timTersaring.length} dari {daftarTim.length} tim</span>
            )}
          </div>

          {daftarTim.length > 0 && (
            <nav aria-label="Filter kategori tim" className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/lomba/${id}`}
                aria-current={!kategoriFilter ? "true" : undefined}
                className={`inline-flex min-h-11 items-center rounded-lg border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 ${
                  !kategoriFilter
                    ? "border-[#818CE4] bg-[#1B267E] text-[#F5F3FF]"
                    : "border-[#6E6EA8] bg-[#1C1C3A]/50 text-[#B8B5D9] hover:border-[#A5A5D8] hover:text-[#F5F3FF]"
                }`}
              >
                {!kategoriFilter && <Check aria-hidden="true" className="mr-1.5 size-4" />}
                Semua kategori
              </Link>
              {CATEGORIES.map((kat) => {
                const aktif = kategoriFilter === kat;
                return (
                  <Link
                    key={kat}
                    href={`/lomba/${id}?kategori=${encodeURIComponent(kat)}`}
                    aria-current={aktif ? "true" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-lg border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 ${
                      aktif
                        ? "border-[#818CE4] bg-[#1B267E] text-[#F5F3FF]"
                        : "border-[#6E6EA8] bg-[#1C1C3A]/50 text-[#B8B5D9] hover:border-[#A5A5D8] hover:text-[#F5F3FF]"
                    }`}
                  >
                    {aktif && <Check aria-hidden="true" className="mr-1.5 size-4" />}
                    {kat}
                  </Link>
                );
              })}
            </nav>
          )}

          {daftarTim.length === 0 ? (
            <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl border border-[#353566] bg-[#14142B] p-6">
              <p className="text-sm text-[#B8B5D9]">Belum ada tim di lomba ini.</p>
              {bisaDaftar && user && !sudahPunyaPosisi && (
                <Link href={`/lomba/${lomba.id}/buat-tim`} className={GAYA.primer}>
                  Jadilah ketua pertama
                </Link>
              )}
            </div>
          ) : timTersaring.length === 0 ? (
            <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl border border-[#353566] bg-[#14142B] p-6">
              <p className="text-sm text-[#B8B5D9]">Belum ada tim untuk kategori {kategoriFilter}.</p>
              <Link href={`/lomba/${id}`} className={GAYA.sekunder}>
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

                return (
                  <li key={t.id} id={`tim-${t.id}`} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">{t.name}</h3>
                        <p className="mt-1 text-xs text-[#B8B5D9]">{t.categories.join(" · ")}</p>
                      </div>
                      {t.status === "terbuka" && (
                        <LencanaStatus jenis="sukses">Terbuka · {sisa} slot tersisa</LencanaStatus>
                      )}
                      {t.status === "penuh" && <LencanaStatus jenis="peringatan">Penuh</LencanaStatus>}
                      {t.status === "ditutup" && <LencanaStatus jenis="netral">Lowongan ditutup</LencanaStatus>}
                      {t.status === "ditangguhkan" && <LencanaStatus jenis="bahaya">Ditangguhkan</LencanaStatus>}
                    </div>

                    <p className="mt-3 text-sm text-[#B8B5D9]">
                      Ketua: {t.leader?.display_name ?? "—"} · {t.team_members.length} / {t.slot_total} anggota
                    </p>

                    <div className="mt-3 flex gap-1.5" aria-hidden="true">
                      {Array.from({ length: t.slot_total }, (_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 flex-1 rounded-full ${i < t.team_members.length ? "bg-[#818CE4]" : "bg-[#272750]"}`}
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
                              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#353566] bg-[#1C1C3A] py-1.5 pl-1.5 pr-3.5 text-xs text-[#F5F3FF] transition-colors hover:border-[#5C5C94] hover:bg-[#272750] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80"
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
                                  className="grid h-7 w-7 place-items-center rounded-full bg-[#272750] text-[11px] font-semibold text-[#B8B5D9]"
                                  aria-hidden="true"
                                >
                                  {nama.slice(0, 1).toLocaleUpperCase("id-ID")}
                                </span>
                              )}
                              <span>{nama}</span>
                              {m.role === "ketua" && <span className="text-[#818CE4]">· Ketua</span>}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>

                    {bisaDaftar && user && !adalahKetua && !adalahAnggota && !timDiikuti && t.status === "terbuka" && !lamaranSaya && (
                      <form action={lamar.bind(null, id)} className="mt-4">
                        <input type="hidden" name="team_id" value={t.id} />
                        <TombolAksi className={GAYA.primer} teksPending="Mengirim lamaran...">
                          Lamar tim ini
                        </TombolAksi>
                      </form>
                    )}

                    {bisaDaftar && user && timDiikuti && !adalahKetua && !adalahAnggota && t.status === "terbuka" && (
                      <p className="mt-4 text-xs text-[#B8B5D9]">
                        Kamu sudah tergabung di tim lain di lomba ini, jadi tidak bisa melamar ke sini.
                      </p>
                    )}

                    {bisaDaftar && user && !adalahKetua && !adalahAnggota && !timDiikuti && t.status !== "terbuka" && !lamaranSaya && (
                      <p className="mt-4 text-xs text-[#B8B5D9]">
                        {t.status === "penuh"
                          ? "Semua slot sudah terisi. Tim ini tidak menerima lamaran baru."
                          : "Ketua menutup lowongan tim ini. Pilih tim lain."}
                      </p>
                    )}

                    {(adalahKetua || adalahAnggota) && linkAman(t.link_kontak_tim) && (
                      <a
                        href={linkAman(t.link_kontak_tim)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`mt-4 ${GAYA.sekunder}`}
                      >
                        <span>Buka chat tim</span>
                        <ExternalLink aria-hidden="true" className="size-4" />
                      </a>
                    )}

                    {user && !adalahKetua && !adalahAnggota && (
                      <details className="group mt-4">
                        <summary className={`list-none [&::-webkit-details-marker]:hidden ${GAYA.tautan} text-[#B8B5D9] decoration-[#B8B5D9]/50 hover:text-[#F5F3FF] hover:decoration-[#F5F3FF]`}>
                          <span>Laporkan tim ini</span>
                          <ChevronDown aria-hidden="true" className="size-4 transition-transform duration-150 group-open:rotate-180" />
                        </summary>
                        <form action={laporTim.bind(null, id)} className="mt-3 flex flex-col gap-3 rounded-xl border border-[#353566] bg-[#1C1C3A]/80 p-4">
                          <input type="hidden" name="team_id" value={t.id} />
                          <label htmlFor={`alasan-tim-${t.id}`} className="text-sm font-medium">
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
                      </details>
                    )}

                    {lamarKeSini && lamaranSaya?.status === "menunggu" && (
                      <KonfirmasiAksi label="Batalkan lamaran" className="mt-4">
                        <p className="text-sm text-[#B8B5D9]">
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

                    {adalahAnggota && !adalahKetua && (
                      <KonfirmasiAksi label="Keluar dari tim" bahaya className="mt-4">
                        <p className="text-sm text-[#B8B5D9]">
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

                    {adalahKetua && (
                      <section
                        aria-label={`Kelola tim ${t.name}`}
                        className="mt-6 flex flex-col gap-5 rounded-xl border border-[#353566] bg-[#0F0F23] p-4"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[#353566] pb-3">
                          <h4 className="text-sm font-semibold uppercase tracking-[0.04em] text-[#B8B5D9]">
                            Kelola tim
                          </h4>
                          <details className="group">
                            <summary className={`list-none [&::-webkit-details-marker]:hidden ${GAYA.tautan} min-h-9`}>
                              <span>Ubah tim</span>
                              <ChevronDown aria-hidden="true" className="size-4 transition-transform duration-150 group-open:rotate-180" />
                            </summary>
                            <div className="mt-3">
                              <FormUbahTim
                                competitionId={id}
                                timId={t.id}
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
                            </div>
                          </details>
                        </div>

                        <div>
                          <h5 className="text-sm font-semibold">Anggota</h5>
                          <ul className="mt-3 flex flex-col gap-3">
                            {t.team_members.map((m) => (
                              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3">
                                <span className="text-sm">
                                  <Link href={`/pemain/${m.user_id}?dari=${id}`} className={GAYA.tautan}>
                                    {m.profiles?.display_name ?? "—"}
                                  </Link>{" "}
                                  <span className="text-[#B8B5D9]">· {m.role === "ketua" ? "Ketua" : "Anggota"}</span>
                                </span>
                                {m.role === "anggota" && (
                                  <KonfirmasiAksi label="Keluarkan" bahaya>
                                    <p className="text-sm text-[#B8B5D9]">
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

                        <div className="border-t border-[#353566] pt-4">
                          <h5 className="text-sm font-semibold">Pelamar</h5>
                          {pelamarTim.length === 0 ? (
                            <p className="mt-2 text-sm text-[#B8B5D9]">Belum ada pelamar.</p>
                          ) : (
                            <>
                              {sisa <= 0 && (
                                <p className="mt-2 text-xs text-[#FBBF24]">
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
                                      <span className="text-[#B8B5D9]">· {p.profiles?.level ?? ""}</span>
                                    </span>
                                    <div className="flex flex-wrap items-start gap-2">
                                      <form action={terimaLamaran.bind(null, id)}>
                                        <input type="hidden" name="application_id" value={p.id} />
                                        <TombolAksi className={GAYA.primer} teksPending="Menerima..." disabled={sisa <= 0}>
                                          Terima
                                        </TombolAksi>
                                      </form>
                                      <KonfirmasiAksi label="Tolak" bahaya>
                                        <p className="text-sm text-[#B8B5D9]">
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

                        <div className="flex flex-col gap-4 border-t border-[#353566] pt-4">
                          {(t.status === "terbuka" || t.status === "penuh") && (
                            <KonfirmasiAksi label="Tutup lowongan">
                              <form action={tutupRecruitment.bind(null, id)} className="flex flex-col gap-3">
                                <input type="hidden" name="team_id" value={t.id} />
                                <p className="text-sm text-[#B8B5D9]">
                                  Tim tidak lagi menerima lamaran baru. Anggota yang ada tetap di tim. Lamaran yang masih menunggu tidak otomatis diterima.
                                </p>
                                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                                  <input type="checkbox" name="konfirmasi" required className="h-5 w-5 accent-[#818CE4]" />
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
                              <p className="text-sm text-[#B8B5D9]">
                                Lowongan sedang ditutup. Buka lagi kalau masih mau cari anggota.
                              </p>
                              <TombolAksi className={`self-start ${GAYA.primer}`} teksPending="Membuka...">
                                Buka lowongan
                              </TombolAksi>
                            </form>
                          )}

                          <KonfirmasiAksi label="Bubarkan tim" bahaya>
                            <form action={bubarkanTim.bind(null, id)} className="flex flex-col gap-3">
                              <input type="hidden" name="team_id" value={t.id} />
                              <p className="text-sm text-[#B8B5D9]">
                                Tim dibubarkan, anggota dikeluarkan, dan semua lowongan ditutup. Tindakan ini tidak bisa dibatalkan.
                              </p>
                              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                                <input type="checkbox" name="konfirmasi" required className="h-5 w-5 accent-[#FF8FA3]" />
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
