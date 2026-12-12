import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tambahLomba } from "./actions";

export default function TambahLombaPage({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-2xl p-6 text-sm text-[#B8B5D9]">Memuat...</p>}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const pesan = typeof params.pesan === "string" ? params.pesan.slice(0, 200) : null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <Link href="/admin/usulan" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Usulan lomba
      </Link>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold">Tambah lomba</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">Lomba langsung tayang di katalog.</p>
      </div>

      {pesan && <p role="alert" className="text-sm text-[#FF8FA3]">{pesan}</p>}

      <form action={tambahLomba} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium">Nama lomba (3–80 karakter)</label>
          <input id="name" name="name" required minLength={3} maxLength={80} className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="organizer" className="text-sm font-medium">Penyelenggara (2–80 karakter)</label>
          <input id="organizer" name="organizer" required minLength={2} maxLength={80} className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="event_date" className="text-sm font-medium">Tanggal lomba</label>
          <input id="event_date" name="event_date" type="date" required className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="register_deadline" className="text-sm font-medium">Deadline pendaftaran</label>
          <input id="register_deadline" name="register_deadline" type="date" required className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="prize_pool" className="text-sm font-medium">Prize pool (opsional)</label>
          <input id="prize_pool" name="prize_pool" maxLength={80} className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="link_resmi" className="text-sm font-medium">Link resmi (opsional, https)</label>
          <input id="link_resmi" name="link_resmi" type="url" maxLength={300} placeholder="https://" className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]" />
        </div>
        <button type="submit" className="h-11 self-start rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069]">
          Simpan lomba
        </button>
      </form>
    </main>
  );
}
