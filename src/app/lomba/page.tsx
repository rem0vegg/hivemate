import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba, labelKeadaan, linkResmiAman, type KeadaanLomba } from "@/lib/lomba";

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
const URUTAN = ["terdekat", "ramai", "az"] as const;

type StatusFilter = (typeof STATUS_FILTER)[number];

const KEADAAN_DARI_FILTER: Record<Exclude<StatusFilter, "semua">, KeadaanLomba> = {
  tayang: "tayang",
  ditutup: "pendaftaran-ditutup",
  selesai: "selesai",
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
    <Suspense fallback={<KatalogMemuat />}>
      <Katalog searchParams={searchParams} />
    </Suspense>
  );
}

// Skeleton yang meniru susunan katalog (header, filter, kartu) supaya layout tidak loncat saat data datang.
// Pulsa halus menandakan sistem sedang bekerja; teks sr-only memberi tahu pembaca layar.
function KatalogMemuat() {
  const blok = "animate-pulse rounded-lg bg-[#272750]";
  return (
    <main className="mx-auto max-w-5xl p-6" aria-busy="true">
      <span className="sr-only" role="status">Memuat lomba</span>
      <div className="flex items-start gap-4">
        <div className={`${blok} h-14 w-14 shrink-0`} />
        <div className="flex flex-1 flex-col gap-3">
          <div className={`${blok} h-3 w-28`} />
          <div className={`${blok} h-8 w-72 max-w-full`} />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <div className={`${blok} h-11 min-w-[220px] flex-1`} />
        <div className={`${blok} h-11 w-36`} />
        <div className={`${blok} h-11 w-36`} />
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li key={i} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
            <div className={`${blok} h-3 w-24`} />
            <div className={`${blok} mt-3 h-5 w-4/5`} />
            <div className={`${blok} mt-4 h-3 w-40`} />
            <div className={`${blok} mt-2 h-3 w-32`} />
          </li>
        ))}
      </ul>
    </main>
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
  const urutan = pilih(params.urutkan, URUTAN, "terdekat");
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

  const { data, error } = await supabase
    .from("competitions")
    .select("id, name, organizer, event_date, register_deadline, prize_pool, status, poster_url")
    .order("register_deadline", { ascending: true });

  const semua = (data ?? []) as Lomba[];

  // Jumlah tim per lomba untuk urutan "Paling ramai". Tim yang ditangguhkan tidak dihitung.
  const { data: tim } = await supabase.from("teams").select("competition_id").neq("status", "ditangguhkan");
  const jumlahTim = new Map<string, number>();
  for (const t of tim ?? []) {
    jumlahTim.set(t.competition_id, (jumlahTim.get(t.competition_id) ?? 0) + 1);
  }

  // Katalog default hanya lomba yang masih aktif. Lomba selesai ada di filter "Selesai" dan di arsip.
  let lomba = status === "semua"
    ? semua.filter((l) => keadaanLomba(l) !== "selesai")
    : semua.filter((l) => keadaanLomba(l) === KEADAAN_DARI_FILTER[status]);

  if (qKecil) {
    lomba = lomba.filter((l) =>
      l.name.toLocaleLowerCase("id-ID").includes(qKecil) ||
      l.organizer.toLocaleLowerCase("id-ID").includes(qKecil),
    );
  }

  lomba = [...lomba].sort((a, b) => {
    if (urutan === "ramai") {
      return (jumlahTim.get(b.id) ?? 0) - (jumlahTim.get(a.id) ?? 0)
        || a.register_deadline.localeCompare(b.register_deadline);
    }
    if (urutan === "az") return a.name.localeCompare(b.name, "id");
    return a.register_deadline.localeCompare(b.register_deadline);
  });

  // Papan skor: lima lomba dengan tim terbanyak (hanya yang sudah punya tim), dari seluruh lomba, bukan hasil filter.
  const papanSkor = semua
    .map((l) => ({ ...l, jumlah: jumlahTim.get(l.id) ?? 0 }))
    .filter((l) => l.jumlah > 0)
    .sort((a, b) => b.jumlah - a.jumlah || a.register_deadline.localeCompare(b.register_deadline))
    .slice(0, 5);

  const { count: belumDibaca } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);

  return (
    <main className="animate-muncul mx-auto max-w-5xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-hivemate.png" alt="Hivemate" width={56} height={56} className="h-14 w-14 shrink-0" />
          <div>
            <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Katalog lomba</p>
            <h1 className="mt-2 text-3xl font-semibold">Pilih lomba, lalu cari tim.</h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
        <Link
          href="/arsip"
          className="inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-4 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
        >
          Arsip
        </Link>
        <Link
          href="/usulan"
          className="inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-4 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
        >
          Usulkan lomba
        </Link>
        <Link
          href="/profil"
          className="inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-4 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
        >
          Profil
        </Link>
        <Link
          href="/aktivitas"
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#5C5C94] px-4 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]"
        >
          Aktivitas
          {belumDibaca ? (
            <span className="rounded-full bg-[#1F2B8F] px-2 py-0.5 text-xs" aria-label={`${belumDibaca} belum dibaca`}>
              {belumDibaca}
            </span>
          ) : null}
        </Link>
        </div>
      </div>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex min-w-[220px] flex-1 flex-col gap-1">
          <label htmlFor="cari-lomba" className="text-sm font-medium">Cari lomba</label>
          <input
            id="cari-lomba"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={80}
            placeholder="Nama lomba atau penyelenggara"
            className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-status" className="text-sm font-medium">Status</label>
          <select id="filter-status" name="status" defaultValue={status} className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]">
            <option value="semua">Aktif</option>
            <option value="tayang">Tayang</option>
            <option value="ditutup">Ditutup</option>
            <option value="selesai">Selesai</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-urutkan" className="text-sm font-medium">Urutkan</label>
          <select id="filter-urutkan" name="urutkan" defaultValue={urutan} className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]">
            <option value="terdekat">Terdekat</option>
            <option value="ramai">Paling ramai</option>
            <option value="az">A–Z</option>
          </select>
        </div>
        <button type="submit" className="h-11 rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069]">
          Terapkan
        </button>
      </form>

      {q && (
        <p className="mt-3 text-sm text-[#B8B5D9]">
          Hasil untuk &ldquo;{q}&rdquo;.{" "}
          <Link href={`/lomba?status=${status}&urutkan=${urutan}`} className="text-[#818CE4] underline-offset-4 hover:underline">
            Hapus pencarian
          </Link>
        </p>
      )}

      {error && (
        <p role="alert" className="mt-6 text-sm text-[#FF8FA3]">
          Lomba belum bisa dimuat. Coba muat ulang halaman.
        </p>
      )}

      {!error && lomba.length === 0 && (
        <p className="mt-6 text-sm text-[#B8B5D9]">
          {semua.length === 0 ? "Belum ada lomba yang tayang." : "Tidak ada lomba dengan filter atau pencarian ini."}
        </p>
      )}

      {papanSkor.length > 0 && (
        <section aria-labelledby="papan-skor" className="mt-6 rounded-2xl border border-[#353566] bg-[#14142B] p-5">
          <h2 id="papan-skor" className="text-sm font-semibold">Papan skor: lomba paling ramai</h2>
          <ol className="mt-4 flex flex-col gap-3">
            {papanSkor.map((l, i) => {
              const jumlah = jumlahTim.get(l.id) ?? 0;
              const persen = Math.round((jumlah / papanSkor[0].jumlah) * 100);
              return (
                <li key={l.id} className="grid grid-cols-[2rem_1fr_auto] items-center gap-3">
                  <span className="text-lg font-semibold tabular-nums text-[#818CE4]">{i + 1}</span>
                  <div className="min-w-0">
                    <Link href={`/lomba/${l.id}`} className="block truncate text-sm font-medium underline-offset-4 hover:underline">{l.name}</Link>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#272750]" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-[#818CE4] transition-[width] duration-500 ease-out motion-reduce:transition-none"
                        style={{ width: `${persen}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm tabular-nums text-[#B8B5D9]">{jumlah} tim</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Kartu muncul bertahap (maks. 8 kartu, 60 ms per kartu) agar user cepat memindai; sisanya langsung tampil.
            Saat disorot, kartu naik sedikit dan bingkainya menyala sebagai petunjuk bisa dibuka. */}
        {lomba.map((l, i) => (
          <li
            key={l.id}
            className="animate-masuk rounded-2xl border border-[#353566] bg-[#14142B] p-5 transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[#5C5C94] motion-reduce:transform-none"
            style={{ animationDelay: `${Math.min(i, 7) * 60}ms` }}
          >
            {linkResmiAman(l.poster_url) && (
              // Poster dari link https yang diisi admin. <img> biasa supaya tidak perlu daftar domain di konfigurasi.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={linkResmiAman(l.poster_url)!}
                alt={`Poster ${l.name}`}
                loading="lazy"
                className="mb-4 h-40 w-full rounded-lg border border-[#353566] object-cover"
              />
            )}
            {!linkResmiAman(l.poster_url) && (
              // Lomba tanpa poster tetap punya jangkar visual: gradien dengan inisial penyelenggara.
              <div
                aria-hidden="true"
                className="mb-4 flex h-40 w-full items-end rounded-lg border border-[#353566] bg-[radial-gradient(circle_at_30%_20%,rgba(34,229,255,0.22),transparent_55%),linear-gradient(135deg,#1F2B8F,#14142B)] p-4"
              >
                <span className="text-4xl font-semibold tracking-tight text-[#F5F3FF]/70">
                  {inisial(l.organizer)}
                </span>
              </div>
            )}
            <p className="text-xs text-[#B8B5D9]">{l.organizer}</p>
            <h2 className="mt-1 text-lg font-semibold">
              <Link href={`/lomba/${l.id}`} className="underline-offset-4 hover:underline">{l.name}</Link>
            </h2>
            <p className="mt-3 text-sm text-[#B8B5D9]">
              Daftar s.d. {new Date(l.register_deadline).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
            </p>
            <p className="text-sm text-[#B8B5D9]">Prize pool: {l.prize_pool ?? "Belum diumumkan"}</p>
            <p className="mt-2 text-xs text-[#818CE4]">{labelKeadaan(keadaanLomba(l), l, hariIni)}</p>
            <p className="mt-1 text-xs text-[#B8B5D9]">{jumlahTim.get(l.id) ?? 0} tim</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
