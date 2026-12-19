import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AlertCircle, CalendarClock, Clock, Info, Lightbulb } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalWaktu } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import FormUsulan from "./form";
import { batalkanUsulan } from "./actions";
import SegmenAktivitas from "../aktivitas/segmen";
import NavigasiUtama from "@/components/nav-utama";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import { GAYA } from "@/lib/gaya";

const KUOTA_MAKS = 3;

const LENCANA_USULAN: Record<string, { label: string; jenis: JenisStatus }> = {
  menunggu: { label: "Menunggu ditinjau", jenis: "peringatan" },
  tayang: { label: "Disetujui · Tayang", jenis: "sukses" },
  ditolak: { label: "Ditolak", jenis: "bahaya" },
  dibatalkan: { label: "Dibatalkan", jenis: "netral" },
};

export default function UsulanPage({
  searchParams,
}: {
  searchParams: Promise<{ terkirim?: string; pesan?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <KerangkaHalaman
          lebar="max-w-5xl"
          kartu={4}
          kolom={2}
          label="Memuat usulan..."
        />
      }
    >
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

type Usulan = {
  id: string;
  name: string;
  status: string;
  rejection_reason: string | null;
  created_at: string;
};

async function Isi({
  searchParams,
}: {
  searchParams: Promise<{ terkirim?: string; pesan?: string }>;
}) {
  await connection();
  const { terkirim, pesan } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const [nav, { data }, { count: lamaranMenunggu }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("competition_proposals")
      .select("id, name, status, rejection_reason, created_at")
      // Admin bisa membaca semua usulan lewat RLS. Halaman ini hanya untuk usulan milik sendiri.
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("team_applications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "menunggu"),
  ]);

  const daftar = (data ?? []) as Usulan[];
  const usulanMenunggu = daftar.filter((u) => u.status === "menunggu").length;

  const hariIniWib = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const bulanIniWib = hariIniWib.slice(0, 7);
  const terpakaiBulanIni = daftar.filter(
    (u) =>
      new Date(u.created_at)
        .toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
        .slice(0, 7) === bulanIniWib,
  ).length;
  const sisaKuota = Math.max(0, KUOTA_MAKS - terpakaiBulanIni);
  const kuotaPenuh = terpakaiBulanIni >= KUOTA_MAKS;

  const jenisBadgeKuota: JenisStatus = kuotaPenuh
    ? "bahaya"
    : terpakaiBulanIni === 2
      ? "peringatan"
      : "sukses";
  const warnaSegmenAktif = kuotaPenuh
    ? "bg-danger-border"
    : terpakaiBulanIni === 2
      ? "bg-warning"
      : "bg-accent-link";

  return (
    <>
      <NavigasiUtama
        aktif="aktivitas"
        belumDibaca={nav.belumDibaca}
        adalahAdmin={nav.adalahAdmin}
        lebar="max-w-5xl"
      />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6"
      >
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Aktivitas
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground">
            Usulkan lomba baru
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Bagikan info lomba yang belum ada di daftar lomba. Admin akan meninjau
            usulan sebelum lomba tayang.
          </p>
        </div>

        <SegmenAktivitas
          aktif="usulan"
          jumlahMenunggu={{
            lamaran: lamaranMenunggu ?? 0,
            usulan: usulanMenunggu,
            notifikasi: nav.belumDibaca,
          }}
        />

        <PesanAksi
          sukses={Boolean(terkirim) || pesan === "usulan-dibatalkan"}
          teks={
            terkirim
              ? "Usulan terkirim dan menunggu ditinjau admin."
              : pesan === "usulan-dibatalkan"
                ? "Usulan dibatalkan. Usulan ini tetap dihitung ke kuota bulan ini."
                : pesan === "gagal"
                  ? "Usulan ini sudah tidak menunggu, misalnya sudah ditinjau admin. Muat ulang halaman."
                  : null
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:grid-rows-[auto_1fr] lg:items-start">
          {/* Ringkasan kuota bulanan di atas kolom kanan (di atas form pada layar kecil) */}
          <section
            aria-labelledby="judul-kuota"
            className="rounded-2xl border border-border bg-card p-5 lg:col-start-2 lg:row-start-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="judul-kuota"
                className="text-base font-semibold text-foreground"
              >
                Kuota usulan bulan ini
              </h2>
              <LencanaStatus jenis={jenisBadgeKuota} className="tabular-nums">
                {terpakaiBulanIni} / {KUOTA_MAKS} terpakai
              </LencanaStatus>
            </div>

            <div
              role="meter"
              aria-label="Kuota usulan bulan ini"
              aria-valuenow={Math.min(terpakaiBulanIni, KUOTA_MAKS)}
              aria-valuemin={0}
              aria-valuemax={KUOTA_MAKS}
              aria-valuetext={`${terpakaiBulanIni} dari ${KUOTA_MAKS} kuota usulan terpakai bulan ini`}
              className="mt-4 grid grid-cols-3 gap-2"
            >
              {Array.from({ length: KUOTA_MAKS }, (_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`h-2.5 rounded-full transition-colors ${
                    i < terpakaiBulanIni
                      ? warnaSegmenAktif
                      : "border border-border bg-muted"
                  }`}
                />
              ))}
            </div>

            <p className="mt-3.5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <Info
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-accent-link"
              />
              <span>
                {kuotaPenuh
                  ? "Batas 3 usulan bulan ini (termasuk yang dibatalkan) sudah habis. Kuota direset otomatis pada awal bulan depan."
                  : `Tersisa ${sisaKuota} kuota untuk bulan ini. Usulan yang dibatalkan tetap dihitung ke batas ${KUOTA_MAKS} usulan per bulan.`}
              </span>
            </p>
          </section>

          {/* Kolom kiri: formulir usulan atau empty state saat kuota penuh */}
          <section
            aria-labelledby="judul-form"
            className="min-w-0 rounded-2xl border border-border bg-card p-6 lg:col-start-1 lg:row-span-2 lg:row-start-1"
          >
            {kuotaPenuh ? (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <div className="flex size-12 items-center justify-center rounded-full border border-danger-border/35 bg-danger-border/10 text-destructive">
                  <CalendarClock aria-hidden="true" className="size-6" />
                </div>
                <h2
                  id="judul-form"
                  className="text-lg font-semibold text-foreground"
                >
                  Kuota usulan bulan ini sudah habis
                </h2>
                <p className="max-w-md text-sm text-muted-foreground">
                  Kamu sudah memakai semua {KUOTA_MAKS} kuota usulan bulan ini,
                  termasuk usulan yang dibatalkan. Kuota akan kembali tersedia
                  pada awal bulan depan.
                </p>
                <Link href="/lomba" className={`mt-2 ${GAYA.primer}`}>
                  Jelajahi daftar lomba
                </Link>
              </div>
            ) : (
              <>
                <div>
                  <h2
                    id="judul-form"
                    className="text-lg font-semibold text-foreground"
                  >
                    Formulir usulan lomba
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Lengkapi data lomba di bawah atau gunakan bantu isi otomatis
                    dari caption.
                  </p>
                </div>
                <div className="mt-5">
                  <FormUsulan
                    hariIni={hariIniWib}
                    terpakaiBulanIni={terpakaiBulanIni}
                    kuotaMaks={KUOTA_MAKS}
                  />
                </div>
              </>
            )}
          </section>

          {/* Kolom kanan bawah: riwayat usulan */}
          <section
            aria-labelledby="judul-riwayat"
            className="min-w-0 lg:col-start-2 lg:row-start-2"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="judul-riwayat"
                className="text-lg font-semibold text-foreground"
              >
                Usulan kamu
              </h2>
              <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                {daftar.length}
              </span>
            </div>

            {daftar.length === 0 ? (
              <div className="mt-3 flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-card p-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-full border border-border bg-secondary text-accent-link">
                  <Lightbulb aria-hidden="true" className="size-5" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Belum ada usulan lomba
                </p>
                <p className="text-xs text-muted-foreground">
                  Usulan yang kamu kirim akan tampil di sini beserta status
                  peninjauan admin.
                </p>
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {daftar.map((u) => {
                  const badge = LENCANA_USULAN[u.status] ?? {
                    label: u.status,
                    jenis: "netral" as JenisStatus,
                  };
                  return (
                    <li
                      key={u.id}
                      className="rounded-2xl border border-border bg-card p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-semibold text-foreground">
                            {u.name}
                          </p>
                          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                            <time dateTime={u.created_at}>
                              Dikirim {formatTanggalWaktu(u.created_at)}
                            </time>
                          </p>
                        </div>
                        <LencanaStatus jenis={badge.jenis} className="shrink-0">
                          {badge.label}
                        </LencanaStatus>
                      </div>

                      {u.status === "ditolak" && (
                        <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-danger-border/35 bg-danger-border/10 p-3.5">
                          <AlertCircle
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-destructive"
                          />
                          <div className="flex flex-col gap-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
                              Alasan penolakan
                            </p>
                            <p className="text-sm text-foreground">
                              {u.rejection_reason ??
                                "Usulan belum memenuhi kriteria daftar lomba."}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Perbaiki data lalu ajukan ulang selama kuota bulan
                              ini masih tersedia.
                            </p>
                          </div>
                        </div>
                      )}

                      {u.status === "menunggu" && (
                        <KonfirmasiAksi label="Batalkan usulan" className="mt-4">
                          <p className="text-sm text-muted-foreground">
                            Usulan yang dibatalkan tetap dihitung ke batas{" "}
                            {KUOTA_MAKS} usulan per bulan.
                          </p>
                          <form action={batalkanUsulan}>
                            <input type="hidden" name="id" value={u.id} />
                            <TombolAksi
                              className={GAYA.bahaya}
                              teksPending="Membatalkan..."
                            >
                              Ya, batalkan usulan
                            </TombolAksi>
                          </form>
                        </KonfirmasiAksi>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
