import Link from "next/link";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Profil pemain (STATES_LOMBA.md, 6h): bisa dilihat semua user yang sudah masuk.
// Email BINUS ikut ditampilkan ke semua user yang login (keputusan produk). Kolom diisi trigger dari auth.users.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PemainPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-md p-6 text-sm text-[#B8B5D9]">Memuat profil...</p>}>
      <Isi params={params} />
    </Suspense>
  );
}

async function Isi({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: pemain, error } = await supabase
    .from("profiles")
    .select("display_name, email, batch_year, level, categories")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Gagal memuat profil pemain.");
  if (!pemain) notFound();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Pemain</p>
        <h1 className="mt-2 text-3xl font-semibold">{pemain.display_name}</h1>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
        <dt className="text-[#B8B5D9]">Email</dt>
        <dd className="break-all">{pemain.email ?? "—"}</dd>
        <dt className="text-[#B8B5D9]">Angkatan</dt>
        <dd>{pemain.batch_year}</dd>
        <dt className="text-[#B8B5D9]">Level</dt>
        <dd>{pemain.level}</dd>
        <dt className="text-[#B8B5D9]">Kategori</dt>
        <dd>{(pemain.categories ?? []).join(", ") || "—"}</dd>
      </dl>
    </main>
  );
}
