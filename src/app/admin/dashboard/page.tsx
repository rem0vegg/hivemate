import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Dashboard admin (STATES_LOMBA.md, bagian 6h): grafik usulan per minggu dan ringkasan status usulan.
const JUMLAH_MINGGU = 8;
const HARI_PER_MINGGU = 7;

const LABEL_STATUS: Record<string, string> = {
  menunggu: "Menunggu",
  tayang: "Tayang",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat dashboard...</p>}>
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

  const { data } = await supabase
    .from("competition_proposals")
    .select("status, created_at");
  const usulan = (data ?? []) as { status: string; created_at: string }[];

  // Senin minggu ini (WIB), lalu mundur sampai JUMLAH_MINGGU minggu.
  const seninIni = seninDari(tanggalWib(new Date()));
  const minggu: { senin: string; jumlah: number }[] = [];
  for (let i = JUMLAH_MINGGU - 1; i >= 0; i--) {
    const senin = new Date(Date.parse(`${seninIni}T00:00:00Z`) - i * HARI_PER_MINGGU * 86_400_000).toISOString().slice(0, 10);
    minggu.push({ senin, jumlah: 0 });
  }
  const indeks = new Map(minggu.map((m, i) => [m.senin, i]));
  const perStatus: Record<string, number> = {};
  for (const u of usulan) {
    perStatus[u.status] = (perStatus[u.status] ?? 0) + 1;
    const idx = indeks.get(seninDari(tanggalWib(new Date(u.created_at))));
    if (idx !== undefined) minggu[idx].jumlah += 1;
  }
  const maks = Math.max(1, ...minggu.map((m) => m.jumlah));

  // Lamaran per lomba (lamaran aktif: menunggu dan diterima). Butuh migrasi 0014 supaya admin bisa membaca.
  const { data: lamaranData } = await supabase
    .from("team_applications")
    .select("status, competition:competitions!competition_id(id, name)")
    .in("status", ["menunggu", "diterima"]);
  const perLomba = new Map<string, { id: string; nama: string; menunggu: number; diterima: number }>();
  for (const l of (lamaranData ?? []) as unknown as { status: string; competition: { id: string; name: string } | null }[]) {
    if (!l.competition) continue;
    const item = perLomba.get(l.competition.id) ?? { id: l.competition.id, nama: l.competition.name, menunggu: 0, diterima: 0 };
    if (l.status === "menunggu") item.menunggu += 1;
    if (l.status === "diterima") item.diterima += 1;
    perLomba.set(l.competition.id, item);
  }
  const daftarLomba = [...perLomba.values()].sort((a, b) => (b.menunggu + b.diterima) - (a.menunggu + a.diterima) || a.nama.localeCompare(b.nama, "id")).slice(0, 10);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/admin/usulan" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Usulan lomba</Link>
        <Link href="/admin/laporan" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Laporan</Link>
        <Link href="/admin/lomba" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Lomba</Link>
        <Link href="/admin/lomba/tambah" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Tambah lomba</Link>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold">Dashboard</h1>
      </div>

      <section aria-labelledby="usulan-minggu">
        <h2 id="usulan-minggu" className="text-xl font-semibold">Usulan per minggu</h2>
        <p className="mt-1 text-sm text-[#B8B5D9]">{JUMLAH_MINGGU} minggu terakhir, dihitung dari Senin (WIB).</p>
        <ul className="mt-4 flex flex-col gap-2">
          {minggu.map((m) => (
            <li key={m.senin} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-sm">
              <span className="text-[#B8B5D9]">Minggu {labelMinggu(m.senin)}</span>
              <div className="h-4 rounded bg-[#1C1C3A]" aria-hidden="true">
                <div className="h-4 rounded bg-[#818CE4]" style={{ width: `${(m.jumlah / maks) * 100}%` }} />
              </div>
              <span className="text-right text-[#F5F3FF]">{m.jumlah}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="usulan-status">
        <h2 id="usulan-status" className="text-xl font-semibold">Usulan per status</h2>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Object.keys(LABEL_STATUS).map((s) => (
            <div key={s} className="rounded-2xl border border-[#353566] bg-[#14142B] p-4">
              <dt className="text-xs text-[#B8B5D9]">{LABEL_STATUS[s]}</dt>
              <dd className="mt-1 text-2xl font-semibold">{perStatus[s] ?? 0}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="lamaran-lomba">
        <h2 id="lamaran-lomba" className="text-xl font-semibold">Lamaran per lomba</h2>
        <p className="mt-1 text-sm text-[#B8B5D9]">10 lomba dengan lamaran aktif terbanyak.</p>
        {daftarLomba.length === 0 ? (
          <p className="mt-4 text-sm text-[#B8B5D9]">Belum ada lamaran aktif.</p>
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-[#B8B5D9]">
              <tr>
                <th scope="col" className="py-2 font-medium">Lomba</th>
                <th scope="col" className="py-2 text-right font-medium">Menunggu</th>
                <th scope="col" className="py-2 text-right font-medium">Diterima</th>
              </tr>
            </thead>
            <tbody>
              {daftarLomba.map((l) => (
                <tr key={l.id} className="border-t border-[#353566]">
                  <td className="py-2">{l.nama}</td>
                  <td className="py-2 text-right">{l.menunggu}</td>
                  <td className="py-2 text-right">{l.diterima}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
