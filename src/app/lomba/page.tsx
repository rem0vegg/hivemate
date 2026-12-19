import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Plus, RotateCcw, SearchX, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { URUTAN_LOMBA, keadaanLomba, pembandingLomba, type KeadaanLomba } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import FilterLomba from "@/components/filter-lomba";
import KartuLomba, { type DataKartuLomba } from "@/components/kartu-lomba";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";

// Nilai di luar daftar ini dianggap tidak valid dan kembali ke nilai awal (STATES_LOMBA.md, bagian 6f).
const STATUS_FILTER = ["semua", "tayang", "ditutup", "selesai"] as const;

type StatusFilter = (typeof STATUS_FILTER)[number];

const KEADAAN_DARI_FILTER: Record<Exclude<StatusFilter, "semua">, KeadaanLomba> = {
  tayang: "tayang",
  ditutup: "pendaftaran-ditutup",
  selesai: "selesai",
};

const LABEL_STATUS_EMPTY: Record<Exclude<StatusFilter, "semua">, string> = {
  tayang: "Dibuka",
  ditutup: "Ditutup",
  selesai: "Selesai",
};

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

  const semua = (data ?? []) as DataKartuLomba[];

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

  const deskripsiKosongFilter =
    q && status !== "semua"
      ? `Tidak ada lomba berstatus "${LABEL_STATUS_EMPTY[status]}" yang cocok dengan "${q}". Coba ubah kata kunci atau reset filter.`
      : q
        ? `Tidak ada lomba yang cocok dengan "${q}". Periksa ejaan atau gunakan kata kunci yang lebih umum.`
        : status !== "semua"
          ? `Belum ada lomba dengan status "${LABEL_STATUS_EMPTY[status]}" saat ini. Coba tampilkan semua status.`
          : "Coba ubah filter atau pencarian yang digunakan.";

  return (
    <>
      <NavigasiUtama aktif="lomba" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-5xl" />
      <main id="main-content" className="mx-auto w-full max-w-5xl p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Daftar lomba</p>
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
          jumlahTampil={lomba.length}
          jumlahTotal={semua.length}
          adaError={Boolean(error)}
        />

        {error && (
          <PesanAksi teks="Lomba belum bisa dimuat. Coba muat ulang halaman." className="mt-6" />
        )}

        {!error && lomba.length === 0 && (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <span
              aria-hidden="true"
              className="inline-flex size-12 items-center justify-center rounded-xl border border-border bg-secondary text-accent-link"
            >
              {semua.length === 0 ? <Trophy className="size-6" /> : <SearchX className="size-6" />}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-foreground">
              {semua.length === 0 ? "Belum ada lomba yang tayang" : "Tidak ada lomba yang cocok"}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              {semua.length === 0
                ? "Punya informasi kompetisi CTF terbaru? Usulkan agar bisa tampil di daftar lomba dan tim lain bisa ikut bergabung."
                : deskripsiKosongFilter}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {semua.length === 0 ? (
                <Link href="/usulan" className={GAYA.primer}>
                  <Plus aria-hidden="true" className="size-4" />
                  <span>Usulkan lomba baru</span>
                </Link>
              ) : (
                <>
                  <Link href="/lomba" className={GAYA.primer}>
                    <RotateCcw aria-hidden="true" className="size-4" />
                    <span>Reset semua filter</span>
                  </Link>
                  <Link href="/usulan" className={GAYA.tautan}>
                    Usulkan lomba baru
                  </Link>
                </>
              )}
            </div>
          </div>
        )}

        {!error && lomba.length > 0 && (
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lomba.map((l, i) => (
              <KartuLomba
                key={l.id}
                lomba={l}
                keadaan={keadaanLomba(l, hariIni)}
                hariIni={hariIni}
                totalTim={jumlahTim.get(l.id) ?? 0}
                timTerbuka={timTerbuka.get(l.id) ?? 0}
                mode="katalog"
                index={i}
              />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
