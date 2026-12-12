import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { keadaanLomba, labelKeadaan } from "@/lib/lomba";

type Lomba = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
  status: string;
};

export default function ArsipPage() {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-5xl p-6 text-sm text-[#B8B5D9]">Memuat arsip...</p>}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  // Arsip berisi lomba yang sudah selesai. Lomba ini hanya bisa dilihat, tidak bisa didaftar (STATES_LOMBA.md, bagian 6j).
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const { data, error } = await supabase
    .from("competitions")
    .select("id, name, organizer, event_date, register_deadline, prize_pool, status")
    .order("event_date", { ascending: false });

  const arsip = ((data ?? []) as Lomba[]).filter((l) => keadaanLomba(l) === "selesai");

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <p className="mt-4 text-xs uppercase tracking-[0.06em] text-[#818CE4]">Arsip</p>
      <h1 className="mt-2 text-3xl font-semibold">Lomba yang sudah selesai</h1>
      <p className="mt-2 text-sm text-[#B8B5D9]">Hanya untuk dilihat. Pendaftaran dan pembuatan tim sudah ditutup.</p>

      {error && (
        <p role="alert" className="mt-6 text-sm text-[#FF8FA3]">
          Arsip belum bisa dimuat. Coba muat ulang halaman.
        </p>
      )}

      {!error && arsip.length === 0 && (
        <p className="mt-6 text-sm text-[#B8B5D9]">Belum ada lomba di arsip.</p>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {arsip.map((l) => (
          <li key={l.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
            <p className="text-xs text-[#B8B5D9]">{l.organizer}</p>
            <h2 className="mt-1 text-lg font-semibold">
              <Link href={`/lomba/${l.id}`} className="underline-offset-4 hover:underline">{l.name}</Link>
            </h2>
            <p className="mt-3 text-sm text-[#B8B5D9]">
              Lomba {new Date(l.event_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
            </p>
            <p className="mt-2 text-xs text-[#818CE4]">{labelKeadaan(keadaanLomba(l), l)}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
