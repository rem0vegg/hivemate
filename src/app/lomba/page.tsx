import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Calendar, Flag, Plus, Trophy, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  URUTAN_LOMBA,
  formatTanggal,
  keadaanLomba,
  labelKeadaan,
  linkResmiAman,
  pembandingLomba,
  type KeadaanLomba,
} from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import FilterLomba from "@/components/filter-lomba";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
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

// Nilai di luar daftar ini dianggap tidak valid dan kembali ke nilai awal (STATES_LOMBA.md, bagian 6f).
const STATUS_FILTER = ["semua", "tayang", "ditutup", "selesai"] as const;

type StatusFilter = (typeof STATUS_FILTER)[number];

const KEADAAN_DARI_FILTER: Record<Exclude<StatusFilter, "semua">, KeadaanLomba> = {
  tayang: "tayang",
  ditutup: "pendaftaran-ditutup",
  selesai: "selesai",
};

const JENIS_KEADAAN: Record<KeadaanLomba, JenisStatus> = {
  tayang: "sukses",
  "pendaftaran-ditutup": "peringatan",
  selesai: "netral",
};

// Dua huruf pertama dari dua kata pertama penyelenggara, mis. "Binus Cyber Security" -> "BC".
function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return kata.map((k) => k[0]?.toLocaleUpperCase("id-ID") ?? "").join("") || "?";
}

function pilih<T extends readonly string[]>(nilai: string | string[] | undefined, pilihan: T, awal: T[number]): T[number] {
  // Parameter yang berulang (?status=a&status=b) juga dianggap tidak valid.
  if (typeof nilai !== "string") return awal;
  return (pilihan as readonly string[]).includes(nilai) ? (nilai as T[number]) : awal;
}

export default function LombaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; urutkan?: string | string[]; q?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-5xl" kartu={6} kolom={3} label="Memuat lomba..." />}>
      <Katalog searchParams={searchParams} />
    </Suspense>
  );
}

async function Katalog({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; urutkan?: string | string[]; q?: string | string[] }>;
}) {
  // Akun baru harus melengkapi profil dulu sebelum melihat katalog.
  await connection();
  const params = await searchParams;
  const status = pilih(params.status, STATUS_FILTER, "semua");
  const urutan = pilih(params.urutkan, URUTAN_LOMBA, "terdekat");
  // Pencarian: teks biasa, maksimal 80 karakter. Parameter berulang dianggap kosong.
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const qKecil = q.toLocaleLowerCase("id-ID");
  // Hari ini di WIB, dipakai untuk hitung mundur. Dihitung sekali per permintaan.
  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
    if (!profil) redirect("/profil/lengkapi");
  }

  const [nav, { data, error }, { data: tim }] = await Promise.all([
    ambilKonteksNav(supabase, user?.id),
    supabase
      .from("competitions")
      .select("id, name, organizer, event_date, register_deadline, prize_pool, status, poster_url")
      .order("register_deadline", { ascending: true }),
    supabase.from("teams").select("competition_id, status").neq("status", "ditangguhkan"),
  ]);

  const semua = (data ?? []) as Lomba[];

  // Jumlah tim dan jumlah tim yang masih membuka lowongan per lomba.
  const jumlahTim = new Map<string, number>();
  const timTerbuka = new Map<string, number>();
  for (const t of tim ?? []) {
    jumlahTim.set(t.competition_id, (jumlahTim.get(t.competition_id) ?? 0) + 1);
    if (t.status === "terbuka") {
      timTerbuka.set(t.competition_id, (timTerbuka.get(t.competition_id) ?? 0) + 1);
    }
  }

  // Pencarian dulu, supaya jumlah di tiap chip Status mengikuti kata yang dicari.
  const cocok = qKecil
    ? semua.filter((l) =>
        l.name.toLocaleLowerCase("id-ID").includes(qKecil) ||
        l.organizer.toLocaleLowerCase("id-ID").includes(qKecil),
      )
    : semua;

  const jumlahStatus: Record<StatusFilter, number> = { semua: cocok.length, tayang: 0, ditutup: 0, selesai: 0 };
  for (const l of cocok) {
    const k = keadaanLomba(l, hariIni);
    if (k === "tayang") jumlahStatus.tayang += 1;
    else if (k === "pendaftaran-ditutup") jumlahStatus.ditutup += 1;
    else jumlahStatus.selesai += 1;
  }

  const lomba = (status === "semua"
    ? [...cocok]
    : cocok.filter((l) => keadaanLomba(l, hariIni) === KEADAAN_DARI_FILTER[status])
  ).sort(pembandingLomba(urutan, hariIni, jumlahTim));

  return (
    <>
      <NavigasiUtama aktif="lomba" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-5xl" />
      <main className="mx-auto w-full max-w-5xl p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Daftar lomba</p>
            <h1 className="mt-2 text-3xl font-semibold">Pilih lomba, lalu cari tim.</h1>
          </div>
          <Link href="/usulan" className={GAYA.sekunder}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Usulkan lomba</span>
          </Link>
        </div>

        <FilterLomba
          qAwal={q}
          statusAwal={status}
          urutanAwal={urutan}
          jumlah={jumlahStatus}
        />

        {!error && semua.length > 0 && (
          <p role="status" className="mt-4 text-sm text-[#B8B5D9]">
            {lomba.length === semua.length
              ? `${semua.length} lomba`
              : `Menampilkan ${lomba.length} dari ${semua.length} lomba`}
          </p>
        )}

        {error && (
          <PesanAksi teks="Lomba belum bisa dimuat. Coba muat ulang halaman." className="mt-6" />
        )}

        {!error && lomba.length === 0 && (
          <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-[#353566] bg-[#14142B] p-6">
            <p className="text-sm text-[#B8B5D9]">
              {semua.length === 0
                ? "Belum ada lomba yang tayang."
                : "Tidak ada lomba dengan filter atau pencarian ini."}
            </p>
            {semua.length === 0 ? (
              <Link href="/usulan" className={GAYA.primer}>
                Usulkan lomba baru
              </Link>
            ) : (
              <Link href="/lomba" className={GAYA.sekunder}>
                Reset filter
              </Link>
            )}
          </div>
        )}

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lomba.map((l, i) => {
            const keadaan = keadaanLomba(l, hariIni);
            const totalTim = jumlahTim.get(l.id) ?? 0;
            const terbuka = timTerbuka.get(l.id) ?? 0;
            const ringkasanTim =
              totalTim === 0
                ? "Belum ada tim"
                : terbuka > 0
                  ? `${totalTim} tim · ${terbuka} cari anggota`
                  : `${totalTim} tim · semua penuh`;

            return (
              <li
                key={l.id}
                className="animate-masuk relative flex flex-col rounded-2xl border border-[#353566] bg-[#14142B] p-5 transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[#5C5C94] focus-within:border-[#818CE4] motion-reduce:transform-none"
                style={{ animationDelay: `${Math.min(i, 7) * 60}ms` }}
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
                  <LencanaStatus jenis={JENIS_KEADAAN[keadaan]} className="shrink-0">
                    {keadaan === "tayang" ? "Dibuka" : keadaan === "pendaftaran-ditutup" ? "Ditutup" : "Selesai"}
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
                    <span>Daftar s.d. {formatTanggal(l.register_deadline)}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Flag aria-hidden="true" className="size-3.5 shrink-0 text-[#818CE4]" />
                    <span>Lomba {formatTanggal(l.event_date)}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Trophy aria-hidden="true" className="size-3.5 shrink-0 text-[#818CE4]" />
                    <span>{l.prize_pool ?? "Prize pool belum diumumkan"}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Users aria-hidden="true" className="size-3.5 shrink-0 text-[#818CE4]" />
                    <span>{ringkasanTim}</span>
                  </p>
                </div>

                <p className="mt-auto pt-4 text-xs text-[#B8B5D9]">
                  {labelKeadaan(keadaan, l, hariIni)}
                </p>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
