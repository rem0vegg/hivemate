import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ChevronRight, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, keadaanLomba, type KeadaanLomba } from "@/lib/lomba";
import NavAdmin from "@/components/nav-admin";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";
import FormUbahLomba from "./form-ubah";
import { GAYA } from "@/lib/gaya";

const KONFIG_STATUS: Record<KeadaanLomba, { jenis: JenisStatus; label: string }> = {
  tayang: { jenis: "sukses", label: "Dibuka" },
  "pendaftaran-ditutup": { jenis: "peringatan", label: "Ditutup" },
  selesai: { jenis: "netral", label: "Selesai" },
};

export default function UbahLombaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={3} kolom={1} label="Memuat data lomba..." />}>
      <Isi params={params} searchParams={searchParams} />
    </Suspense>
  );
}

type Lomba = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
  link_resmi: string | null;
  jadwal: string | null;
  kualifikasi: string | null;
  poster_url: string | null;
  postingan_resmi: string | null;
  status: string;
};

async function Isi({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  await connection();
  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tersimpan = sp.pesan === "tersimpan";
  const sebagian = sp.pesan === "sebagian";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const [{ data: lomba }, usulanRes, laporanRes] = await Promise.all([
    supabase
      .from("competitions")
      .select(
        "id, name, organizer, event_date, register_deadline, prize_pool, link_resmi, jadwal, kualifikasi, poster_url, postingan_resmi, status",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("competition_proposals")
      .select("id", { count: "exact", head: true })
      .eq("status", "menunggu"),
    supabase
      .from("team_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "menunggu"),
  ]);

  if (!lomba) notFound();
  const l = lomba as Lomba;
  const keadaan = keadaanLomba(l, hariIni);
  const statusBadge = KONFIG_STATUS[keadaan];

  const nilaiAwal = {
    id: l.id,
    name: l.name,
    organizer: l.organizer,
    event_date: l.event_date,
    register_deadline: l.register_deadline,
    prize_pool: l.prize_pool ?? "",
    link_resmi: l.link_resmi ?? "",
    poster_url: l.poster_url ?? "",
    jadwal: l.jadwal ?? "",
    kualifikasi: l.kualifikasi ?? "",
    postingan_resmi: l.postingan_resmi ?? "",
  };

  return (
    <>
      <NavAdmin
        aktif="lomba"
        usulanMenunggu={usulanRes.count ?? 0}
        laporanMenunggu={laporanRes.count ?? 0}
        lebar="max-w-3xl"
      />
      <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link
            href="/admin/dashboard"
            className="inline-flex min-h-11 shrink-0 items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
          >
            Admin
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <Link
            href="/admin/lomba"
            className="inline-flex min-h-11 shrink-0 items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
          >
            Lomba
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <Link
            href={`/lomba/${l.id}`}
            className="inline-flex min-h-11 min-w-0 max-w-[14rem] items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 sm:max-w-[20rem]"
          >
            <span className="truncate">{l.name}</span>
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span aria-current="page" className="shrink-0 font-medium text-foreground">
            Ubah
          </span>
        </nav>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Ubah lomba
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {l.name}
              </h1>
              <LencanaStatus jenis={statusBadge.jenis} className="shrink-0 whitespace-nowrap">
                {statusBadge.label}
              </LencanaStatus>
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {l.organizer} · Lomba {formatTanggal(l.event_date)} · Deadline{" "}
              {formatTanggal(l.register_deadline)}
            </p>
          </div>
          <Link href={`/lomba/${l.id}`} className={`shrink-0 ${GAYA.sekunder}`}>
            <span>Lihat di daftar lomba</span>
            <ExternalLink aria-hidden="true" className="size-4" />
          </Link>
        </header>

        {tersimpan && <PesanAksi teks="Perubahan lomba tersimpan." sukses />}
        {sebagian && (
          <PesanAksi teks="Lomba sudah dibuat, tetapi sebagian isian (poster, jadwal, kualifikasi, atau postingan resmi) belum tersimpan. Periksa isian di bawah, lengkapi, lalu simpan." />
        )}

        <FormUbahLomba key={JSON.stringify(nilaiAwal)} awal={nilaiAwal} />
      </main>
    </>
  );
}
