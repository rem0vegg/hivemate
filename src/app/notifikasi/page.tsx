import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tandaiSemuaDibaca } from "./actions";
import SegmenAktivitas from "../aktivitas/segmen";

export default function NotifikasiPage() {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat notifikasi...</p>}>
      <Daftar />
    </Suspense>
  );
}

type Notif = {
  id: string;
  message: string;
  read_at: string | null;
  created_at: string;
  competition_id: string | null;
};

async function Daftar() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data } = await supabase
    .from("notifications")
    .select("id, message, read_at, created_at, competition_id")
    .order("created_at", { ascending: false })
    .limit(50);
  const daftar = (data ?? []) as Notif[];
  const belumDibaca = daftar.filter((n) => !n.read_at).length;

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <div className="mt-4">
        <SegmenAktivitas aktif="notifikasi" />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Notifikasi</h1>
          <p className="mt-2 text-sm text-[#B8B5D9]">
            {belumDibaca > 0 ? `${belumDibaca} belum dibaca` : "Semua sudah dibaca"}
          </p>
        </div>
        {belumDibaca > 0 && (
          <form action={tandaiSemuaDibaca}>
            <button type="submit" className="h-11 rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
              Tandai semua dibaca
            </button>
          </form>
        )}
      </div>

      {daftar.length === 0 ? (
        <p className="mt-8 text-sm text-[#B8B5D9]">Belum ada notifikasi.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {daftar.map((n) => (
            <li key={n.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
              <div className="flex items-start justify-between gap-4">
                <p className={n.read_at ? "text-sm text-[#B8B5D9]" : "text-sm font-semibold text-[#F5F3FF]"}>
                  {!n.read_at && <span className="mr-2 text-xs text-[#818CE4]">Baru</span>}
                  {n.message}
                </p>
                <time className="shrink-0 text-xs text-[#B8B5D9]" dateTime={n.created_at}>
                  {new Date(n.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                </time>
              </div>
              {n.competition_id && (
                <Link href={`/lomba/${n.competition_id}`} className="mt-3 inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
                  Lihat lomba
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
