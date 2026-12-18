import Link from "next/link";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { labelBatch } from "@/lib/batch";
import { BUCKET_FOTO, MASA_BERLAKU_URL } from "@/lib/foto";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import KerangkaHalaman from "@/components/kerangka-halaman";

// Profil pemain (STATES_LOMBA.md, 6h): bisa dilihat semua user yang sudah masuk.
// Email BINUS ikut ditampilkan ke semua user yang login (keputusan produk). Kolom diisi trigger dari auth.users.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PemainPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dari?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-md" kartu={1} kolom={1} label="Memuat profil pemain..." />}>
      <Isi params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dari?: string | string[] }>;
}) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const dariLomba = typeof sp.dari === "string" && UUID.test(sp.dari) ? sp.dari : null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profilSaya } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profilSaya) redirect("/profil/lengkapi");

  const [nav, { data: pemain, error }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("profiles")
      .select("display_name, email, batch_year, level, categories, foto_path")
      .eq("id", id)
      .maybeSingle(),
  ]);

  if (error) throw new Error("Gagal memuat profil pemain.");
  if (!pemain) notFound();

  const fotoUrl = pemain.foto_path
    ? (await supabase.storage.from(BUCKET_FOTO).createSignedUrl(pemain.foto_path, MASA_BERLAKU_URL)).data?.signedUrl ?? null
    : null;

  return (
    <>
      <NavigasiUtama belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-md" />
      <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-6">
        <Link href={dariLomba ? `/lomba/${dariLomba}` : "/lomba"} className={`self-start ${GAYA.tautan}`}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>{dariLomba ? "Kembali ke lomba" : "Kembali ke daftar lomba"}</span>
        </Link>

        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#5C5C94] bg-[#272750]">
            {fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotoUrl} alt={`Foto ${pemain.display_name}`} className="h-full w-full object-cover" />
            ) : (
              <span className="text-2xl font-semibold text-[#B8B5D9]" aria-hidden="true">
                {pemain.display_name.slice(0, 1).toLocaleUpperCase("id-ID")}
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Pemain</p>
            <h1 className="mt-1 text-3xl font-semibold">{pemain.display_name}</h1>
          </div>
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-4 rounded-2xl border border-[#353566] bg-[#14142B] p-5 text-sm">
          <dt className="text-[#B8B5D9]">Email</dt>
          <dd className="break-all text-[#F5F3FF]">{pemain.email ?? "—"}</dd>
          <dt className="text-[#B8B5D9]">Angkatan</dt>
          <dd className="text-[#F5F3FF]">{labelBatch(pemain.batch_year)}</dd>
          <dt className="text-[#B8B5D9]">Level</dt>
          <dd className="text-[#F5F3FF]">{pemain.level}</dd>
          <dt className="text-[#B8B5D9]">Kategori</dt>
          <dd className="flex flex-wrap gap-1.5">
            {(pemain.categories ?? []).length > 0 ? (
              pemain.categories.map((c: string) => (
                <span
                  key={c}
                  className="rounded-lg border border-[#353566] bg-[#1C1C3A] px-2.5 py-1 text-xs text-[#F5F3FF]"
                >
                  {c}
                </span>
              ))
            ) : (
              <span>—</span>
            )}
          </dd>
        </dl>
      </main>
    </>
  );
}
