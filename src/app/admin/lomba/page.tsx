import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Plus, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba, labelKeadaan } from "@/lib/lomba";
import NavAdmin from "@/components/nav-admin";
import FilterAdminLomba, { type ItemLombaAdmin } from "@/components/filter-admin-lomba";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";
import { GAYA } from "@/lib/gaya";

export default function AdminLombaPage() {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-5xl" kartu={4} kolom={1} label="Memuat daftar lomba..." />}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await connection();
  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const [{ data, error }, { data: timData }, usulanRes, laporanRes] = await Promise.all([
    supabase
      .from("competitions")
      .select("id, name, organizer, event_date, register_deadline, prize_pool, status")
      .order("event_date", { ascending: false }),
    supabase.from("teams").select("competition_id").neq("status", "ditangguhkan"),
    supabase
      .from("competition_proposals")
      .select("id", { count: "exact", head: true })
      .eq("status", "menunggu"),
    supabase
      .from("team_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "menunggu"),
  ]);

  const jumlahTim = new Map<string, number>();
  for (const t of timData ?? []) {
    jumlahTim.set(t.competition_id, (jumlahTim.get(t.competition_id) ?? 0) + 1);
  }

  const daftar = (data ?? []) as {
    id: string;
    name: string;
    organizer: string;
    event_date: string;
    register_deadline: string;
    prize_pool: string | null;
    status: string;
  }[];

  const items: ItemLombaAdmin[] = daftar.map((l) => {
    const keadaan = keadaanLomba(l, hariIni);
    return {
      ...l,
      keadaan,
      labelKeadaan: labelKeadaan(keadaan, l, hariIni),
      jumlahTim: jumlahTim.get(l.id) ?? 0,
    };
  });

  return (
    <>
      <NavAdmin
        aktif="lomba"
        usulanMenunggu={usulanRes.count ?? 0}
        laporanMenunggu={laporanRes.count ?? 0}
        lebar="max-w-5xl"
      />
      <main id="main-content" className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Admin</p>
            <h1 className="mt-2 text-3xl font-semibold text-foreground">Lomba</h1>
            <p className="mt-2 text-sm text-muted-foreground">Semua lomba, termasuk yang sudah selesai.</p>
          </div>
          <Link href="/admin/lomba/tambah" className={GAYA.primer}>
            <Plus aria-hidden="true" className="size-4" />
            <span>Tambah lomba</span>
          </Link>
        </div>

        {error && <PesanAksi teks="Lomba belum bisa dimuat. Coba muat ulang halaman." />}

        {!error && items.length === 0 && (
          <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <span
              aria-hidden="true"
              className="inline-flex size-12 items-center justify-center rounded-xl border border-border bg-secondary text-accent-link"
            >
              <Trophy className="size-6" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-foreground">Belum ada lomba di katalog</h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Tambahkan lomba CTF pertama agar mahasiswa dapat membentuk tim dan mulai mencari rekan.
            </p>
            <Link href="/admin/lomba/tambah" className={`mt-6 ${GAYA.primer}`}>
              <Plus aria-hidden="true" className="size-4" />
              <span>Tambah lomba pertama</span>
            </Link>
          </div>
        )}

        {!error && items.length > 0 && <FilterAdminLomba daftar={items} />}
      </main>
    </>
  );
}
