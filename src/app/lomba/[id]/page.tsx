import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba, labelKeadaan, linkResmiAman } from "@/lib/lomba";
import { BUCKET_FOTO, MASA_BERLAKU_URL } from "@/lib/foto";

// Link kontak tim memakai aturan yang sama dengan link resmi: hanya https.
const linkAman = linkResmiAman;
import { batalLamar, bubarkanTim, bukaLowongan, keluarkanAnggota, keluarTim, laporTim, lamar, terimaLamaran, tolakLamaran, tutupRecruitment } from "./actions";
import FormUbahTim from "./form-ubah-tim";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import { GAYA } from "@/lib/gaya";

// Pesan keberhasilan tampil hijau. Selebihnya (galat) tampil merah.
const PESAN_SUKSES = new Set([
  "lamaran-terkirim", "lamaran-dibatalkan", "lamaran-diterima", "lamaran-ditolak", "laporan-terkirim",
  "tim-dibubarkan", "anggota-dikeluarkan", "keluar-tim", "tim-diubah", "recruitment-ditutup", "lowongan-dibuka",
]);

const PESAN: Record<string, string> = {
  // Berhasil
  "lamaran-terkirim": "Lamaran terkirim. Ketua tim mendapat notifikasi.",
  "lamaran-dibatalkan": "Lamaran dibatalkan. Kamu bisa melamar tim lain.",
  "lamaran-diterima": "Lamaran diterima. Pelamar sudah masuk ke tim.",
  "lamaran-ditolak": "Lamaran ditolak. Pelamar mendapat notifikasi.",
  "laporan-terkirim": "Laporan kamu sudah dikirim dan akan ditinjau admin.",
  "tim-dibubarkan": "Tim sudah dibubarkan. Lowongannya ikut ditutup.",
  "recruitment-ditutup": "Recruitment ditutup. Tim tidak lagi menerima lamaran baru.",
  "lowongan-dibuka": "Lowongan tim dibuka lagi.",
  "anggota-dikeluarkan": "Anggota sudah dikeluarkan dari tim.",
  "keluar-tim": "Kamu sudah keluar dari tim. Kamu bisa melamar tim lain selama pendaftaran dibuka.",
  "tim-diubah": "Perubahan tim tersimpan.",
  // Gagal, dengan penyebab dan langkah berikutnya
  "sudah-aktif": "Kamu sudah punya lamaran aktif di lomba ini. Batalkan dulu kalau mau melamar tim lain.",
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
  "recruitment-status": "Recruitment tidak bisa ditutup dari status tim sekarang.",
  "belum-konfirmasi": "Centang konfirmasi dulu sebelum melanjutkan.",
  gagal: "Aksi belum berhasil. Muat ulang halaman, lalu coba lagi.",
};

export default function DetailLombaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string }>;
}) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat lomba...</p>}>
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
  searchParams: Promise<{ pesan?: string }>;
}) {
  await connection();
  const { id } = await params;
  const { pesan } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: lomba } = await supabase
    .from("competitions")
    .select("id, name, organizer, event_date, register_deadline, prize_pool, status, link_resmi, jadwal, kualifikasi, poster_url, postingan_resmi")
    .eq("id", id)
    .maybeSingle();
  if (!lomba) notFound();
  const keadaan = keadaanLomba(lomba);

  const { data: tim } = await supabase
    .from("teams")
    .select("id, name, categories, slot_total, status, leader_id, link_kontak_tim, leader:profiles!leader_id(display_name), team_members(user_id, role, profiles:profiles!user_id(display_name, foto_path))")
    .eq("competition_id", id)
    .order("created_at", { ascending: true });
  // Tim yang ditangguhkan admin hanya terlihat oleh ketuanya (STATES_LOMBA.md, bagian 4).
  const daftarTim = ((tim ?? []) as unknown as Tim[]).filter(
    (t) => t.status !== "ditangguhkan" || t.leader_id === user?.id,
  );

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

  // Lamaran aktif milik user di lomba ini (satu pemain = satu slot).
  const { data: lamaranSaya } = user
    ? await supabase
        .from("team_applications")
        .select("id, team_id, status")
        .eq("competition_id", id)
        .eq("user_id", user.id)
        .in("status", ["menunggu", "diterima"])
        .maybeSingle()
    : { data: null };

  // Pelamar yang menunggu. RLS hanya mengembalikan lamaran untuk tim yang diketuai user.
  const { data: pelamar } = user
    ? await supabase
        .from("team_applications")
        .select("id, team_id, user_id, profiles:profiles!user_id(display_name, level)")
        .eq("competition_id", id)
        .eq("status", "menunggu")
        .order("created_at", { ascending: true })
    : { data: [] };
  const daftarPelamar = (pelamar ?? []) as unknown as Pelamar[];

  const bisaDaftar = keadaan === "tayang";
  const pesanTeks = pesan ? PESAN[pesan] : null;
  // Ketua yang sudah punya tim di lomba ini tidak bisa membuat tim baru (STATES_LOMBA.md, bagian 4).
  const timSaya = daftarTim.find((t) => t.leader_id === user?.id);

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <p className="mt-4 text-xs uppercase tracking-[0.06em] text-[#818CE4]">{lomba.organizer}</p>
      <h1 className="mt-2 text-3xl font-semibold">{lomba.name}</h1>
      <p className="mt-3 text-sm text-[#B8B5D9]">
        Daftar s.d. {new Date(lomba.register_deadline).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · Prize pool: {lomba.prize_pool ?? "Belum diumumkan"}
      </p>

      <PesanAksi teks={pesanTeks} sukses={!!pesan && PESAN_SUKSES.has(pesan)} className="mt-4" />

      <p className="mt-3 text-sm font-medium text-[#818CE4]">{labelKeadaan(keadaan, lomba)}</p>

      {linkResmiAman(lomba.poster_url) && (
        // Poster dari link https yang diisi admin. Lewat <img> biasa supaya tidak perlu daftar domain di konfigurasi.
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
            className="inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
          >
            Buka situs resmi lomba
          </a>
        )}

        {linkResmiAman(lomba.postingan_resmi) && (
          <a
            href={linkResmiAman(lomba.postingan_resmi)!}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
          >
            Lihat postingan resmi
          </a>
        )}

        {timSaya ? (
          <Link
            href={`#tim-${timSaya.id}`}
            className="inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
          >
            Lihat tim kamu
          </Link>
        ) : (
          bisaDaftar && user && (
            <Link
              href={`/lomba/${lomba.id}/buat-tim`}
              className="inline-flex h-11 items-center rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069]"
            >
              Buat tim
            </Link>
          )
        )}
      </div>

      {lamaranSaya && (
        <p className="mt-4 text-sm text-[#B8B5D9]">
          {lamaranSaya.status === "diterima"
            ? "Kamu sudah jadi anggota tim di lomba ini."
            : "Kamu punya lamaran yang menunggu di lomba ini."}
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Tim yang sudah terbentuk</h2>
        {daftarTim.length === 0 ? (
          <p className="mt-4 text-sm text-[#B8B5D9]">Belum ada tim. Jadilah ketua pertama.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {daftarTim.map((t) => {
              const adalahKetua = user?.id === t.leader_id;
              const adalahAnggota = t.team_members.some((m) => m.user_id === user?.id);
              const lamarKeSini = lamaranSaya?.team_id === t.id;
              const sisa = t.slot_total - t.team_members.length;
              const pelamarTim = daftarPelamar.filter((p) => p.team_id === t.id);

              return (
                <li key={t.id} id={`tim-${t.id}`} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-semibold">{t.name}</h3>
                    <span className="text-xs text-[#818CE4]">{t.categories.join(" · ")}</span>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-[#B8B5D9]">
                    <span>Ketua: {t.leader?.display_name ?? "—"} · {t.team_members.length} / {t.slot_total} anggota</span>
                    {t.status === "terbuka" && <span className="text-[#4ADE80]">· {sisa} slot tersisa</span>}
                    {t.status === "penuh" && <span className="rounded-md border border-[#5C5C94] px-2 py-0.5 text-xs font-medium text-[#F5F3FF]">Penuh</span>}
                    {t.status === "ditutup" && <span className="rounded-md border border-[#5C5C94] px-2 py-0.5 text-xs font-medium text-[#F5F3FF]">Ditutup</span>}
                  </p>
                  <div className="mt-3 flex gap-1.5" aria-hidden="true">
                    {Array.from({ length: t.slot_total }, (_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${i < t.team_members.length ? "bg-[#818CE4]" : "bg-[#272750]"}`}
                      />
                    ))}
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Anggota ${t.name}`}>
                    {t.team_members.map((m) => (
                      <li
                        key={m.user_id}
                        className="inline-flex items-center gap-2 rounded-full border border-[#353566] bg-[#1C1C3A] py-1 pl-1 pr-3 text-xs text-[#F5F3FF]"
                      >
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#272750] text-[10px] font-semibold text-[#B8B5D9]" aria-hidden="true">
                          {(m.profiles?.display_name ?? "?").slice(0, 1).toLocaleUpperCase("id-ID")}
                        </span>
                        {m.profiles?.display_name ?? "—"}
                        {m.role === "ketua" && <span className="text-[#818CE4]">· ketua</span>}
                      </li>
                    ))}
                  </ul>
                  {bisaDaftar && user && !adalahKetua && !adalahAnggota && t.status === "terbuka" && !lamaranSaya && (
                    <form action={lamar.bind(null, id)} className="mt-4">
                      <input type="hidden" name="team_id" value={t.id} />
                      <TombolAksi className={GAYA.primer} teksPending="Mengirim lamaran...">Lamar tim ini</TombolAksi>
                    </form>
                  )}

                  {bisaDaftar && user && !adalahKetua && !adalahAnggota && t.status !== "terbuka" && !lamaranSaya && (
                    <div className="mt-4 flex flex-col gap-2">
                      <button type="button" disabled className="h-11 self-start rounded-lg bg-[#272750] px-5 text-sm font-medium text-[#B8B5D9] disabled:opacity-100">
                        {t.status === "penuh" ? "Tim penuh" : "Lowongan ditutup"}
                      </button>
                      <p className="text-xs text-[#B8B5D9]">
                        {t.status === "penuh"
                          ? "Semua slot sudah terisi. Tim ini tidak menerima lamaran baru."
                          : "Ketua menutup lowongan tim ini. Pilih tim lain."}
                      </p>
                    </div>
                  )}

                  {(adalahKetua || adalahAnggota) && linkAman(t.link_kontak_tim) && (
                    <a
                      href={linkAman(t.link_kontak_tim)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
                    >
                      Buka chat tim
                    </a>
                  )}

                  {user && !adalahKetua && !adalahAnggota && (
                    <details className="mt-4">
                      <summary className="inline-flex h-11 cursor-pointer items-center text-sm text-[#B8B5D9] underline-offset-4 hover:underline">
                        Laporkan tim ini
                      </summary>
                      <form action={laporTim.bind(null, id)} className="mt-3 flex flex-col gap-2">
                        <input type="hidden" name="team_id" value={t.id} />
                        <label htmlFor={`alasan-tim-${t.id}`} className="text-sm font-medium">Alasan (10–300 karakter)</label>
                        <textarea
                          id={`alasan-tim-${t.id}`}
                          name="alasan"
                          required
                          minLength={10}
                          maxLength={300}
                          rows={3}
                          className="rounded-lg border border-[#353566] bg-[#1C1C3A] p-3 text-sm text-[#F5F3FF]"
                        />
                        <TombolAksi className={`self-start ${GAYA.sekunder}`} teksPending="Mengirim laporan...">Kirim laporan</TombolAksi>
                      </form>
                    </details>
                  )}

                  {lamarKeSini && lamaranSaya?.status === "menunggu" && (
                    <KonfirmasiAksi label="Batalkan lamaran" className="mt-4">
                      <p className="text-sm text-[#B8B5D9]">Slot tidak lagi dikunci untukmu, dan kamu bisa melamar lagi selama tim masih terbuka.</p>
                      <form action={batalLamar.bind(null, id)}>
                        <input type="hidden" name="application_id" value={lamaranSaya.id} />
                        <TombolAksi className={GAYA.sekunder} teksPending="Membatalkan...">Ya, batalkan lamaran</TombolAksi>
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
                        <TombolAksi className={GAYA.bahaya} teksPending="Keluar...">Ya, keluar dari tim</TombolAksi>
                      </form>
                    </KonfirmasiAksi>
                  )}

                  {adalahKetua && (
                    <div className="mt-5 border-t border-[#353566] pt-4">
                      <details className="mb-6">
                        <summary className="inline-flex h-11 cursor-pointer items-center text-sm font-medium text-[#818CE4] underline-offset-4 hover:underline">
                          Ubah tim
                        </summary>
                        <FormUbahTim
                          competitionId={id}
                          timId={t.id}
                          awal={{ name: t.name, link_kontak: t.link_kontak_tim ?? "", categories: t.categories, cari: String(Math.max(0, t.slot_total - t.team_members.length)) }}
                          pilihanCari={[0, 1, 2].filter((c) => t.team_members.length + c >= 2 && t.team_members.length + c <= 3)}
                        />
                      </details>

                      <h4 className="text-sm font-semibold">Anggota</h4>
                      <ul className="mt-3 flex flex-col gap-3">
                        {t.team_members.map((m) => (
                          <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3">
                            <span className="text-sm">
                              <Link href={`/pemain/${m.user_id}`} className="underline-offset-4 hover:underline">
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
                                  <TombolAksi className={GAYA.bahaya} teksPending="Mengeluarkan...">Ya, keluarkan</TombolAksi>
                                </form>
                              </KonfirmasiAksi>
                            )}
                          </li>
                        ))}
                      </ul>

                      <h4 className="mt-6 text-sm font-semibold">Pelamar</h4>
                      {pelamarTim.length === 0 ? (
                        <p className="mt-2 text-sm text-[#B8B5D9]">Belum ada pelamar.</p>
                      ) : (
                        <>
                        {sisa <= 0 && (
                          <p className="mt-2 text-xs text-[#B8B5D9]">Slot penuh, jadi Terima nonaktif. Tambah slot lewat Ubah tim, atau keluarkan anggota.</p>
                        )}
                        <ul className="mt-3 flex flex-col gap-3">
                          {pelamarTim.map((p) => (
                            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3">
                              <span className="text-sm">
                                <Link href={`/pemain/${p.user_id}`} className="underline-offset-4 hover:underline">
                                  {p.profiles?.display_name ?? "—"}
                                </Link>{" "}
                                <span className="text-[#B8B5D9]">· {p.profiles?.level ?? ""}</span>
                              </span>
                              <div className="flex flex-wrap items-start gap-2">
                                <form action={terimaLamaran.bind(null, id)}>
                                  <input type="hidden" name="application_id" value={p.id} />
                                  <TombolAksi className={GAYA.primer} teksPending="Menerima..." disabled={sisa <= 0}>Terima</TombolAksi>
                                </form>
                                <KonfirmasiAksi label="Tolak" bahaya>
                                  <p className="text-sm text-[#B8B5D9]">
                                    {p.profiles?.display_name ?? "Pelamar ini"} mendapat notifikasi bahwa lamarannya ditolak.
                                  </p>
                                  <form action={tolakLamaran.bind(null, id)}>
                                    <input type="hidden" name="application_id" value={p.id} />
                                    <TombolAksi className={GAYA.bahaya} teksPending="Menolak...">Ya, tolak</TombolAksi>
                                  </form>
                                </KonfirmasiAksi>
                              </div>
                            </li>
                          ))}
                        </ul>
                        </>
                      )}

                      {(t.status === "terbuka" || t.status === "penuh") && (
                        <details className="mt-8 border-t border-[#353566] pt-4">
                          <summary className="inline-flex h-11 cursor-pointer items-center text-sm font-medium text-[#F5F3FF] underline-offset-4 hover:underline">
                            Tutup recruitment
                          </summary>
                          <form action={tutupRecruitment.bind(null, id)} className="mt-3 flex flex-col gap-3">
                            <input type="hidden" name="team_id" value={t.id} />
                            <p className="text-sm text-[#B8B5D9]">
                              Tim tidak lagi menerima lamaran baru. Anggota yang ada tetap di tim. Lamaran yang masih menunggu tidak otomatis diterima.
                            </p>
                            <label className="flex min-h-11 items-center gap-3 text-sm">
                              <input type="checkbox" name="konfirmasi" required className="h-5 w-5" />
                              Saya yakin ingin menutup recruitment tim ini.
                            </label>
                            <button type="submit" className="h-11 self-start rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
                              Tutup recruitment
                            </button>
                          </form>
                        </details>
                      )}

                      {t.status === "ditutup" && (
                        <form action={bukaLowongan.bind(null, id)} className="mt-8 flex flex-col gap-3 border-t border-[#353566] pt-4">
                          <input type="hidden" name="team_id" value={t.id} />
                          <p className="text-sm text-[#B8B5D9]">
                            Lowongan sedang ditutup. Buka lagi kalau masih mau cari anggota.
                          </p>
                          <TombolAksi className={`self-start ${GAYA.primer}`} teksPending="Membuka...">Buka lowongan</TombolAksi>
                        </form>
                      )}

                      <details className="mt-8 border-t border-[#353566] pt-4">
                        <summary className="inline-flex h-11 cursor-pointer items-center text-sm font-medium text-[#FF8FA3] underline-offset-4 hover:underline">
                          Bubarkan tim
                        </summary>
                        <form action={bubarkanTim.bind(null, id)} className="mt-3 flex flex-col gap-3">
                          <input type="hidden" name="team_id" value={t.id} />
                          <p className="text-sm text-[#B8B5D9]">
                            Tim dibubarkan, anggota dikeluarkan, dan semua lowongan ditutup. Tindakan ini tidak bisa dibatalkan.
                          </p>
                          <label className="flex min-h-11 items-center gap-3 text-sm">
                            <input type="checkbox" name="konfirmasi" required className="h-5 w-5" />
                            Saya yakin ingin membubarkan tim ini.
                          </label>
                          <button type="submit" className="h-11 self-start rounded-lg border border-[#FF5C7A] px-5 text-sm font-medium text-[#FF8FA3] hover:bg-[#3A1020]">
                            Bubarkan tim
                          </button>
                        </form>
                      </details>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
