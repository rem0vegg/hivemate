import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Calendar, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, keadaanLomba, labelKeadaan, linkResmiAman } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import LencanaStatus from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";

type Lomba = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
  status: string;
  poster_url: string | null;
};

function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return kata.map((k) => k[0]?.toLocaleUpperCase("id-ID") ?? "").join("") || "?";
}

export default function ArsipPage() {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-5xl" kartu={6} kolom={3} label="Memuat arsip..." />}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  // Arsip berisi lomba yang sudah selesai. Lomba ini hanya bisa dilihat, tidak bisa didaftar (STATES_LOMBA.md, bagian 6j).
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const [nav, { data, error }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("competitions")
      .select("id, name, organizer, event_date, register_deadline, prize_pool, status, poster_url")
      .order("event_date", { ascending: false }),
  ]);

  const arsip = ((data ?? []) as Lomba[]).filter((l) => keadaanLomba(l) === "selesai");

  return (
    <>
      <NavigasiUtama aktif="arsip" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-5xl" />
      <main className="mx-auto w-full max-w-5xl p-6">
        <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Arsip</p>
        <h1 className="mt-2 text-3xl font-semibold">Lomba yang sudah selesai</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">Hanya untuk dilihat. Pendaftaran dan pembuatan tim sudah ditutup.</p>

        {error && (
          <PesanAksi teks="Arsip belum bisa dimuat. Coba muat ulang halaman." className="mt-6" />
        )}

        {!error && arsip.length === 0 && (
          <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-[#353566] bg-[#14142B] p-6">
            <p className="text-sm text-[#B8B5D9]">Belum ada lomba di arsip.</p>
            <Link href="/lomba" className={GAYA.primer}>
              Lihat katalog lomba
            </Link>
          </div>
        )}

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {arsip.map((l) => (
            <li
              key={l.id}
              className="relative flex flex-col rounded-2xl border border-[#353566] bg-[#14142B] p-5 transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[#5C5C94] focus-within:border-[#818CE4] motion-reduce:transform-none"
            >
              {linkResmiAman(l.poster_url) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={linkResmiAman(l.poster_url)!}
                  alt={`Poster ${l.name}`}
                  loading="lazy"
                  className="mb-4 h-40 w-full rounded-lg border border-[#353566] object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="mb-4 flex h-40 w-full items-end rounded-lg border border-[#353566] bg-[radial-gradient(circle_at_30%_20%,rgba(34,229,255,0.22),transparent_55%),linear-gradient(135deg,#1F2B8F,#14142B)] p-4"
                >
                  <span className="text-4xl font-semibold tracking-tight text-[#F5F3FF]/70">
                    {inisial(l.organizer)}
                  </span>
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-[#B8B5D9]">{l.organizer}</p>
                <LencanaStatus jenis="netral" className="shrink-0">
                  Selesai
                </LencanaStatus>
              </div>

              <h2 className="mt-1.5 text-lg font-semibold">
                <Link
                  href={`/lomba/${l.id}`}
                  className="outline-none after:absolute after:inset-0 focus-visible:underline"
                >
                  {l.name}
                </Link>
              </h2>

              <div className="mt-3 flex flex-col gap-1.5 text-sm text-[#B8B5D9]">
                <p className="flex items-center gap-2">
                  <Calendar aria-hidden="true" className="size-3.5 shrink-0 text-[#818CE4]" />
                  <span>Lomba {formatTanggal(l.event_date)}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Trophy aria-hidden="true" className="size-3.5 shrink-0 text-[#818CE4]" />
                  <span>{l.prize_pool ?? "Prize pool belum diumumkan"}</span>
                </p>
              </div>

              <p className="mt-auto pt-4 text-xs text-[#B8B5D9]">{labelKeadaan(keadaanLomba(l), l)}</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
