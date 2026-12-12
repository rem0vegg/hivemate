import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import FormUsulan from "./form";
import { batalkanUsulan } from "./actions";
import SegmenAktivitas from "../aktivitas/segmen";

const LABEL: Record<string, string> = {
  menunggu: "Menunggu ditinjau",
  tayang: "Disetujui, tayang di katalog",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};

export default function UsulanPage({ searchParams }: { searchParams: Promise<{ terkirim?: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-md p-6 text-sm text-[#B8B5D9]">Memuat usulan...</p>}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

type Usulan = {
  id: string;
  name: string;
  status: string;
  rejection_reason: string | null;
  created_at: string;
};

async function Isi({ searchParams }: { searchParams: Promise<{ terkirim?: string }> }) {
  await connection();
  const { terkirim } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data } = await supabase
    .from("competition_proposals")
    .select("id, name, status, rejection_reason, created_at")
    .order("created_at", { ascending: false });
  const daftar = (data ?? []) as Usulan[];

  return (
    <main className="mx-auto flex max-w-md flex-col gap-8 p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <SegmenAktivitas aktif="usulan" />

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Usulan lomba</p>
        <h1 className="mt-2 text-3xl font-semibold">Usulkan lomba baru</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">Maksimal 3 usulan per bulan. Admin meninjau sebelum lomba tayang.</p>
        {terkirim && <p role="status" className="mt-3 text-sm text-[#4ADE80]">Usulan terkirim dan menunggu ditinjau.</p>}
      </div>

      <FormUsulan />

      <section>
        <h2 className="text-xl font-semibold">Usulan kamu</h2>
        {daftar.length === 0 ? (
          <p className="mt-4 text-sm text-[#B8B5D9]">Belum ada usulan.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {daftar.map((u) => (
              <li key={u.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-semibold">{u.name}</p>
                  <span className="shrink-0 text-xs text-[#818CE4]">{LABEL[u.status] ?? u.status}</span>
                </div>
                {u.status === "ditolak" && u.rejection_reason && (
                  <p className="mt-2 text-sm text-[#B8B5D9]">Alasan: {u.rejection_reason}</p>
                )}
                {u.status === "menunggu" && (
                  <form action={batalkanUsulan} className="mt-4">
                    <input type="hidden" name="id" value={u.id} />
                    <button type="submit" className="h-11 rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
                      Batalkan usulan
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
