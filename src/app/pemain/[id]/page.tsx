import Link from "next/link";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Award, GraduationCap, Mail, Pencil, Tag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { labelBatch } from "@/lib/batch";
import { BUCKET_FOTO, MASA_BERLAKU_URL } from "@/lib/foto";
import { ambilKonteksNav } from "@/lib/nav";
import { GAYA } from "@/lib/gaya";
import NavigasiUtama from "@/components/nav-utama";
import KerangkaHalaman from "@/components/kerangka-halaman";
import LencanaStatus from "@/components/lencana-status";
import TombolSalin from "@/components/tombol-salin";

// Profil pemain (STATES_LOMBA.md, 6h): bisa dilihat semua user yang sudah masuk.
// Email BINUS ikut ditampilkan ke semua user yang login (keputusan produk). Kolom diisi trigger dari auth.users.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function gayaLevel(level: string): string {
  switch (level) {
    case "Mahir":
      return "border-warning/40 bg-warning/10 text-warning";
    case "Menengah":
      return "border-accent-link/50 bg-chip-active/60 text-foreground";
    default:
      return "border-ring bg-muted text-foreground";
  }
}

export default function PemainPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dari?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-2xl" kartu={1} kolom={1} label="Memuat profil pemain..." />}>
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

  const adalahProfilSaya = id === user.id;
  const daftarKategori: string[] = Array.isArray(pemain.categories) ? pemain.categories : [];
  const inisial = pemain.display_name.trim().slice(0, 1).toLocaleUpperCase("id-ID") || "?";

  return (
    <>
      <NavigasiUtama belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-5xl" />
      <main id="main-content" className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:p-6">
        <nav aria-label="Navigasi halaman profil" className="flex flex-wrap items-center justify-between gap-3">
          <Link href={dariLomba ? `/lomba/${dariLomba}` : "/lomba"} className={GAYA.tautan}>
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
            <span>{dariLomba ? "Kembali ke lomba" : "Kembali ke daftar lomba"}</span>
          </Link>

          {adalahProfilSaya && (
            <Link href="/profil" className={GAYA.sekunder}>
              <Pencil aria-hidden="true" className="size-4 shrink-0" />
              <span>Ubah profil</span>
            </Link>
          )}
        </nav>

        <article
          aria-labelledby="judul-profil-pemain"
          className="overflow-hidden rounded-2xl border border-border bg-card"
        >
          <header className="border-b border-border p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ring bg-muted">
                {fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoUrl} alt={`Foto ${pemain.display_name}`} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-2xl font-semibold text-muted-foreground" aria-hidden="true">
                    {inisial}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    Profil pemain
                  </p>
                  {adalahProfilSaya && <LencanaStatus jenis="sukses">Ini profil kamu</LencanaStatus>}
                </div>

                <h1
                  id="judul-profil-pemain"
                  className="mt-1 break-words text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
                >
                  {pemain.display_name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-ring/70 bg-secondary px-3 py-1 text-xs font-medium text-foreground">
                    <GraduationCap aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
                    <span className="text-muted-foreground">Angkatan</span>
                    <span className="font-semibold">{labelBatch(pemain.batch_year)}</span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${gayaLevel(pemain.level)}`}
                  >
                    <Award aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="opacity-80">Level</span>
                    <span className="font-semibold">{pemain.level}</span>
                  </span>
                </div>
              </div>
            </div>
          </header>

          <section aria-labelledby="heading-keahlian" className="border-b border-border p-5 sm:p-6">
            <h2
              id="heading-keahlian"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground"
            >
              <Tag aria-hidden="true" className="size-4 shrink-0 text-accent-link" />
              <span>Kategori keahlian</span>
            </h2>

            {daftarKategori.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {daftarKategori.map((c) => (
                  <li
                    key={c}
                    className="inline-flex items-center rounded-lg border border-ring/60 bg-secondary px-3 py-1.5 text-sm font-medium text-foreground"
                  >
                    {c}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Belum memilih kategori keahlian.</p>
            )}
          </section>

          <section aria-labelledby="heading-kontak" className="p-5 sm:p-6">
            <h2
              id="heading-kontak"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground"
            >
              <Mail aria-hidden="true" className="size-4 shrink-0 text-accent-link" />
              <span>Kontak internal BINUS</span>
            </h2>

            <div className="mt-3 rounded-xl border border-border bg-secondary/45 p-4">
              {pemain.email ? (
                <>
                  <p className="text-xs font-medium text-muted-foreground">Email BINUS</p>
                  <p className="mt-1 break-all text-sm font-medium text-foreground">{pemain.email}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Terlihat oleh pengguna BINUS yang sudah masuk untuk koordinasi tim.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <TombolSalin teks={pemain.email} label="Salin email" labelTersalin="Tersalin!" />
                    <a href={`mailto:${pemain.email}`} className={GAYA.sekunder}>
                      <Mail aria-hidden="true" className="size-4 shrink-0" />
                      <span>Kirim email</span>
                    </a>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Email BINUS belum tersedia untuk akun ini.</p>
              )}
            </div>
          </section>
        </article>
      </main>
    </>
  );
}
