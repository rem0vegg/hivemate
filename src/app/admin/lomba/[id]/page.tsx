import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import NavAdmin from "@/components/nav-admin";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";
import FormUbahLomba from "./form-ubah";
import { GAYA } from "@/lib/gaya";

export default function UbahLombaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={1} kolom={1} label="Memuat data lomba..." />}>
      <Isi params={params} searchParams={searchParams} />
    </Suspense>
  );
}

type Lomba = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
  link_resmi: string | null;
  jadwal: string | null;
  kualifikasi: string | null;
  poster_url: string | null;
  postingan_resmi: string | null;
};

async function Isi({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tersimpan = sp.pesan === "tersimpan";
  const sebagian = sp.pesan === "sebagian";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const { data: lomba } = await supabase
    .from("competitions")
    .select("id, name, organizer, event_date, register_deadline, prize_pool, link_resmi, jadwal, kualifikasi, poster_url, postingan_resmi")
    .eq("id", id)
    .maybeSingle();
  if (!lomba) notFound();
  const l = lomba as Lomba;

  return (
    <>
      <NavAdmin aktif="lomba" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/admin/lomba" className={GAYA.tautan}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span>Kembali ke daftar lomba</span>
          </Link>
          <Link href={`/lomba/${l.id}`} className={GAYA.sekunder}>
            <span>Lihat di daftar lomba</span>
            <ExternalLink aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold">Ubah lomba</h1>
        </div>

        {tersimpan && <PesanAksi teks="Perubahan lomba tersimpan." sukses />}
        {sebagian && (
          <PesanAksi teks="Lomba sudah dibuat, tetapi sebagian isian (poster, jadwal, kualifikasi, atau postingan resmi) belum tersimpan. Periksa isian di bawah, lengkapi, lalu simpan." />
        )}

        <div className="max-w-2xl rounded-2xl border border-[#353566] bg-[#14142B] p-6">
          <FormUbahLomba
            awal={{
              id: l.id,
              name: l.name,
              organizer: l.organizer,
              event_date: l.event_date,
              register_deadline: l.register_deadline,
              prize_pool: l.prize_pool ?? "",
              link_resmi: l.link_resmi ?? "",
              poster_url: l.poster_url ?? "",
              jadwal: l.jadwal ?? "",
              kualifikasi: l.kualifikasi ?? "",
              postingan_resmi: l.postingan_resmi ?? "",
            }}
          />
        </div>
      </main>
    </>
  );
}
