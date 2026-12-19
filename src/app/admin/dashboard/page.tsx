import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, Flag, Inbox, Pencil, Plus, Trophy, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba } from "@/lib/lomba";
import { GAYA } from "@/lib/gaya";
import NavAdmin from "@/components/nav-admin";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";

// Dashboard admin (STATES_LOMBA.md, bagian 6h): triase antrean moderasi, grafik usulan, status usulan, dan lamaran per lomba.
const JUMLAH_MINGGU = 8;
const HARI_PER_MINGGU = 7;

const STATUS_USULAN: readonly {
  key: "menunggu" | "tayang" | "ditolak" | "dibatalkan";
  label: string;
  keterangan: string;
  dot: string;
  border: string;
}[] = [
  {
    key: "menunggu",
    label: "Menunggu",
    keterangan: "Belum ditinjau",
    dot: "bg-warning",
    border: "border-warning/40",
  },
  {
    key: "tayang",
    label: "Tayang",
    keterangan: "Disetujui ke katalog",
    dot: "bg-success",
    border: "border-success/40",
  },
  {
    key: "ditolak",
    label: "Ditolak",
    keterangan: "Tidak disetujui",
    dot: "bg-danger-border",
    border: "border-danger-border/40",
  },
  {
    key: "dibatalkan",
    label: "Dibatalkan",
    keterangan: "Ditarik pengusul",
    dot: "bg-muted-foreground",
    border: "border-ring",
  },
];

const FOKUS_KARTU =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-5xl" kartu={4} kolom={2} label="Memuat dashboard..." />}>
      <Isi />
    </Suspense>
  );
}

// Tanggal YYYY-MM-DD di zona WIB, dan Senin dari minggu tanggal itu.
function tanggalWib(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function seninDari(tanggal: string): string {
  const hari = new Date(`${tanggal}T00:00:00Z`).getUTCDay(); // 0 = Minggu
  const mundur = (hari + 6) % 7;
  return new Date(Date.parse(`${tanggal}T00:00:00Z`) - mundur * 86_400_000).toISOString().slice(0, 10);
}

function labelMinggu(senin: string): string {
  return new Date(`${senin}T00:00:00Z`).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
}

async function Isi() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const hariIni = tanggalWib(new Date());

  const [usulanRes, laporanRes, lombaRes, lamaranRes] = await Promise.all([
    supabase.from("competition_proposals").select("status, created_at"),
    supabase.from("team_reports").select("id", { count: "exact", head: true }).eq("status", "menunggu"),
    supabase.from("competitions").select("status, event_date, register_deadline"),
    supabase
      .from("team_applications")
      .select("status, competition:competitions!competition_id(id, name)")
      .in("status", ["menunggu", "diterima"]),
  ]);

  const adaError = Boolean(usulanRes.error || laporanRes.error || lombaRes.error || lamaranRes.error);

  const usulan = (usulanRes.data ?? []) as { status: string; created_at: string }[];

  // Senin minggu ini (WIB), lalu mundur sampai JUMLAH_MINGGU minggu.
  const seninIni = seninDari(hariIni);
  const minggu: { senin: string; jumlah: number }[] = [];
  for (let i = JUMLAH_MINGGU - 1; i >= 0; i--) {
    const senin = new Date(Date.parse(`${seninIni}T00:00:00Z`) - i * HARI_PER_MINGGU * 86_400_000)
      .toISOString()
      .slice(0, 10);
    minggu.push({ senin, jumlah: 0 });
  }
  const indeks = new Map(minggu.map((m, i) => [m.senin, i]));
  const perStatus: Record<string, number> = {};
  for (const u of usulan) {
    perStatus[u.status] = (perStatus[u.status] ?? 0) + 1;
    const idx = indeks.get(seninDari(tanggalWib(new Date(u.created_at))));
    if (idx !== undefined) minggu[idx].jumlah += 1;
  }

  const totalUsulan8Minggu = minggu.reduce((s, m) => s + m.jumlah, 0);
  const maks = Math.max(1, ...minggu.map((m) => m.jumlah));
  const usulanMenunggu = perStatus["menunggu"] ?? 0;
  const laporanMenunggu = laporanRes.count ?? 0;

  const semuaLomba = (lombaRes.data ?? []) as { status: string; event_date: string; register_deadline: string }[];
  const totalLomba = semuaLomba.length;
  let lombaAktif = 0;
  let lombaDibuka = 0;
  for (const l of semuaLomba) {
    const keadaan = keadaanLomba(l, hariIni);
    if (keadaan !== "selesai") lombaAktif += 1;
    if (keadaan === "tayang") lombaDibuka += 1;
  }

  // Lamaran per lomba (lamaran aktif: menunggu dan diterima). Butuh migrasi 0014 supaya admin bisa membaca.
  let totalLamaranMenunggu = 0;
  let totalLamaranDiterima = 0;
  const perLomba = new Map<string, { id: string; nama: string; menunggu: number; diterima: number }>();
  for (const l of (lamaranRes.data ?? []) as unknown as {
    status: string;
    competition: { id: string; name: string } | null;
  }[]) {
    if (l.status === "menunggu") totalLamaranMenunggu += 1;
    if (l.status === "diterima") totalLamaranDiterima += 1;
    if (!l.competition) continue;
    const item = perLomba.get(l.competition.id) ?? {
      id: l.competition.id,
      nama: l.competition.name,
      menunggu: 0,
      diterima: 0,
    };
    if (l.status === "menunggu") item.menunggu += 1;
    if (l.status === "diterima") item.diterima += 1;
    perLomba.set(l.competition.id, item);
  }
  const totalLamaranAktif = totalLamaranMenunggu + totalLamaranDiterima;

  const daftarLomba = [...perLomba.values()]
    .sort((a, b) => b.menunggu + b.diterima - (a.menunggu + a.diterima) || a.nama.localeCompare(b.nama, "id"))
    .slice(0, 10);

  const ringkasanGrafik =
    totalUsulan8Minggu === 0
      ? `Grafik usulan per minggu selama ${JUMLAH_MINGGU} minggu terakhir: belum ada usulan yang masuk (semua minggu bernilai 0).`
      : `Grafik usulan per minggu selama ${JUMLAH_MINGGU} minggu terakhir, total ${totalUsulan8Minggu} usulan. ${minggu
          .map((m) => `Minggu ${labelMinggu(m.senin)}${m.senin === seninIni ? " (minggu ini)" : ""}: ${m.jumlah} usulan`)
          .join("; ")}.`;

  const subteksLomba =
    lombaAktif > 0
      ? `${lombaDibuka} buka pendaftaran`
      : totalLomba > 0
        ? `Dari ${totalLomba} total lomba`
        : "Belum ada lomba di katalog";

  return (
    <>
      <NavAdmin aktif="dashboard" />
      <main id="main-content" className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Admin</p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground">Dashboard</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Ringkasan antrean moderasi, katalog lomba, dan aktivitas lamaran tim.
            </p>
          </div>
          <Link href="/admin/lomba/tambah" className={GAYA.primer}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Tambah lomba</span>
          </Link>
        </div>

        {adaError && <PesanAksi teks="Sebagian data dashboard belum bisa dimuat. Coba muat ulang halaman." />}

        {/* 1. Action KPI Grid: triase antrean moderasi di posisi teratas */}
        <section aria-labelledby="ringkasan-aksi">
          <h2 id="ringkasan-aksi" className="sr-only">
            Ringkasan aksi dan metrik utama
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Link
              href="/admin/usulan"
              className={`group flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors sm:p-5 ${FOKUS_KARTU} ${
                usulanMenunggu > 0
                  ? "border-warning/50 bg-warning/[0.08] hover:border-warning/80 hover:bg-warning/[0.12]"
                  : "border-border bg-card hover:border-ring hover:bg-secondary/70"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Usulan menunggu</span>
                <Inbox
                  aria-hidden="true"
                  className={`size-4 shrink-0 ${usulanMenunggu > 0 ? "text-warning" : "text-muted-foreground"}`}
                />
              </div>
              <div>
                <p
                  className={`text-3xl font-semibold tabular-nums tracking-tight ${
                    usulanMenunggu > 0 ? "text-warning" : "text-foreground"
                  }`}
                >
                  {usulanMenunggu}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {usulanMenunggu > 0 ? "Perlu ditinjau admin" : "Semua sudah ditinjau"}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  usulanMenunggu > 0 ? "text-warning" : "text-accent-link"
                }`}
              >
                <span>{usulanMenunggu > 0 ? "Tinjau usulan" : "Buka antrean"}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </span>
            </Link>

            <Link
              href="/admin/laporan"
              className={`group flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors sm:p-5 ${FOKUS_KARTU} ${
                laporanMenunggu > 0
                  ? "border-danger-border/60 bg-danger-border/[0.08] hover:border-danger-border hover:bg-danger-border/[0.14]"
                  : "border-border bg-card hover:border-ring hover:bg-secondary/70"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Laporan menunggu</span>
                <Flag
                  aria-hidden="true"
                  className={`size-4 shrink-0 ${laporanMenunggu > 0 ? "text-destructive" : "text-muted-foreground"}`}
                />
              </div>
              <div>
                <p
                  className={`text-3xl font-semibold tabular-nums tracking-tight ${
                    laporanMenunggu > 0 ? "text-destructive" : "text-foreground"
                  }`}
                >
                  {laporanMenunggu}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {laporanMenunggu > 0 ? "Perlu tindakan segera" : "Tidak ada laporan"}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  laporanMenunggu > 0 ? "text-destructive" : "text-accent-link"
                }`}
              >
                <span>{laporanMenunggu > 0 ? "Tinjau laporan" : "Buka laporan"}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </span>
            </Link>

            <Link
              href="/admin/lomba"
              className={`group flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-ring hover:bg-secondary/70 sm:p-5 ${FOKUS_KARTU}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Lomba aktif</span>
                <Trophy aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </div>
              <div>
                <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">{lombaAktif}</p>
                <p className="mt-1 text-xs text-muted-foreground">{subteksLomba}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-link">
                <span>Kelola lomba</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </span>
            </Link>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Lamaran aktif</span>
                <Users aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </div>
              <div>
                <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                  {totalLamaranAktif}
                </p>
                <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                  {totalLamaranMenunggu} menunggu · {totalLamaranDiterima} diterima
                </p>
              </div>
              <span className="text-xs text-muted-foreground">Lintas semua lomba</span>
            </div>
          </div>
        </section>

        {/* 2. Usulan per minggu */}
        <section
          aria-labelledby="usulan-minggu"
          className="rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="usulan-minggu" className="text-xl font-semibold text-foreground">
                Usulan per minggu
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {JUMLAH_MINGGU} minggu terakhir, dihitung dari Senin (WIB).
              </p>
            </div>
            <span className="inline-flex items-center rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
              Total {totalUsulan8Minggu} usulan
            </span>
          </div>

          <div role="img" aria-label={ringkasanGrafik}>
            <ul aria-hidden="true" className="mt-5 flex flex-col gap-1.5">
              {minggu.map((m) => {
                const mingguIni = m.senin === seninIni;
                return (
                  <li
                    key={m.senin}
                    className={`grid grid-cols-[8.25rem_1fr_2rem] items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm sm:grid-cols-[12rem_1fr_2.5rem] sm:gap-3 ${
                      mingguIni ? "bg-accent-link/10 ring-1 ring-inset ring-accent-link/30" : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
                      <span className={mingguIni ? "font-medium text-foreground" : "text-muted-foreground"}>
                        {labelMinggu(m.senin)}
                      </span>
                      {mingguIni && (
                        <span className="rounded bg-accent-link/20 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-accent-link">
                          Minggu ini
                        </span>
                      )}
                    </span>
                    <div className="h-3.5 overflow-hidden rounded-full bg-secondary">
                      <div
                        className={`h-3.5 rounded-full transition-all ${mingguIni ? "bg-accent-link" : "bg-accent-link/75"}`}
                        style={{ width: m.jumlah > 0 ? `${Math.max(4, (m.jumlah / maks) * 100)}%` : "0%" }}
                      />
                    </div>
                    <span
                      className={`text-right tabular-nums ${
                        m.jumlah > 0 ? "font-medium text-foreground" : "text-muted-foreground/70"
                      }`}
                    >
                      {m.jumlah}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {totalUsulan8Minggu === 0 && (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
              Belum ada usulan lomba masuk dalam 8 minggu terakhir. Aktivitas akan tampil otomatis begitu mahasiswa
              mengirim usulan baru.
            </p>
          )}
        </section>

        {/* 3. Usulan per status */}
        <section aria-labelledby="usulan-status">
          <h2 id="usulan-status" className="text-xl font-semibold text-foreground">
            Usulan per status
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {STATUS_USULAN.map((s) => (
              <div key={s.key} className={`rounded-2xl border bg-card p-4 ${s.border}`}>
                <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${s.dot}`} />
                  <span>{s.label}</span>
                </dt>
                <dd className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                  {perStatus[s.key] ?? 0}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">{s.keterangan}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 4. Lamaran per lomba */}
        <section aria-labelledby="lamaran-lomba">
          <h2 id="lamaran-lomba" className="text-xl font-semibold text-foreground">
            Lamaran per lomba
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">10 lomba dengan lamaran aktif terbanyak.</p>
          {daftarLomba.length === 0 ? (
            <div className="mt-4 flex flex-col items-start gap-1.5 rounded-2xl border border-border bg-card p-6">
              <p className="text-sm font-medium text-foreground">Belum ada lamaran aktif.</p>
              <p className="text-sm text-muted-foreground">
                Lomba dengan lamaran berstatus menunggu atau diterima akan tercantum di sini.
              </p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[28rem] text-sm">
                <thead className="border-b border-border bg-secondary/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-3 pl-5 pr-3 font-medium">
                      Lomba
                    </th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">
                      Menunggu
                    </th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">
                      Diterima
                    </th>
                    <th scope="col" className="py-3 pl-3 pr-5 text-right font-medium">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {daftarLomba.map((l) => (
                    <tr key={l.id} className="border-t border-border transition-colors first:border-t-0 hover:bg-secondary/35">
                      <td className="py-1 pl-5 pr-3">
                        <Link
                          href={`/lomba/${l.id}`}
                          className="inline-flex min-h-11 items-center rounded font-medium text-foreground underline-offset-4 transition-colors hover:text-accent-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
                        >
                          {l.nama}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-foreground">{l.menunggu}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-foreground">{l.diterima}</td>
                      <td className="py-1 pl-3 pr-5 text-right">
                        <Link
                          href={`/admin/lomba/${l.id}`}
                          aria-label={`Ubah lomba ${l.nama}`}
                          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-transparent px-3 text-xs font-medium text-accent-link transition-colors hover:border-ring hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
                        >
                          <Pencil aria-hidden="true" className="size-3.5" />
                          <span>Ubah</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
