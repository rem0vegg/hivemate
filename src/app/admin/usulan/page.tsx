import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { setujuiUsulan, tolakUsulan } from "./actions";

export default function AdminUsulanPage() {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat usulan...</p>}>
      <Isi />
    </Suspense>
  );
}

type Usulan = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
};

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
    .select("id, name, organizer, event_date, register_deadline, prize_pool")
    .eq("status", "menunggu")
    .order("created_at", { ascending: true });
  const daftar = (data ?? []) as Usulan[];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold">Usulan lomba menunggu</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">{daftar.length} usulan belum ditinjau.</p>
      </div>

      {daftar.length === 0 ? (
        <p className="text-sm text-[#B8B5D9]">Tidak ada usulan yang menunggu.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {daftar.map((u) => (
            <li key={u.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
              <p className="text-xs text-[#B8B5D9]">{u.organizer}</p>
              <h2 className="mt-1 font-semibold">{u.name}</h2>
              <p className="mt-2 text-sm text-[#B8B5D9]">
                Acara {u.event_date} · Deadline {u.register_deadline} · Prize pool: {u.prize_pool ?? "Belum diumumkan"}
              </p>

              <div className="mt-4 flex flex-wrap gap-3">
                <form action={setujuiUsulan}>
                  <input type="hidden" name="id" value={u.id} />
                  <button type="submit" className="h-11 rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069]">
                    Setujui
                  </button>
                </form>
              </div>

              <form action={tolakUsulan} className="mt-4 flex flex-col gap-2 border-t border-[#353566] pt-4">
                <input type="hidden" name="id" value={u.id} />
                <label htmlFor={`alasan-${u.id}`} className="text-sm font-medium">Alasan penolakan</label>
                <textarea
                  id={`alasan-${u.id}`}
                  name="alasan"
                  required
                  minLength={5}
                  rows={2}
                  className="rounded-lg border border-[#353566] bg-[#1C1C3A] p-3 text-sm text-[#F5F3FF]"
                />
                <button type="submit" className="h-11 self-start rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
                  Tolak usulan
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
