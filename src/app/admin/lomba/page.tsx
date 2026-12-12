import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba, labelKeadaan } from "@/lib/lomba";

export default function AdminLombaPage() {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat lomba...</p>}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const { data, error } = await supabase
    .from("competitions")
    .select("id, name, organizer, event_date, register_deadline, prize_pool, status")
    .order("event_date", { ascending: false });
  const daftar = (data ?? []) as {
    id: string; name: string; organizer: string; event_date: string; register_deadline: string; prize_pool: string | null; status: string;
  }[];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/admin/dashboard" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Dashboard</Link>
        <Link href="/admin/lomba/tambah" className="inline-flex h-11 items-center text-[#818CE4] underline-offset-4 hover:underline">Tambah lomba</Link>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold">Lomba</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">Semua lomba, termasuk yang sudah selesai.</p>
      </div>

      {error && <p role="alert" className="text-sm text-[#FF8FA3]">Lomba belum bisa dimuat. Coba muat ulang halaman.</p>}

      <ul className="flex flex-col gap-3">
        {daftar.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#353566] bg-[#14142B] p-5">
            <div>
              <p className="text-xs text-[#B8B5D9]">{l.organizer}</p>
              <p className="font-semibold">{l.name}</p>
              <p className="mt-1 text-xs text-[#818CE4]">{labelKeadaan(keadaanLomba(l), l)}</p>
            </div>
            <Link href={`/admin/lomba/${l.id}`} className="inline-flex h-11 items-center rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
              Ubah
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
