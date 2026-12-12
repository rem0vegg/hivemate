import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { simpanPostinganResmi, ubahLomba } from "./actions";

export default function UbahLombaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-2xl p-6 text-sm text-[#B8B5D9]">Memuat...</p>}>
      <Isi params={params} searchParams={searchParams} />
    </Suspense>
  );
}

type Lomba = {
  id: string; name: string; organizer: string; event_date: string; register_deadline: string; prize_pool: string | null; link_resmi: string | null;
  jadwal: string | null; kualifikasi: string | null; poster_url: string | null; postingan_resmi: string | null;
};

async function Isi({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  await connection();
  const { id } = await params;
  const sp = await searchParams;
  // Pesan hanya dari nilai yang sudah ditentukan, atau teks galat dari database yang dipotong.
  const pesan = sp.pesan === "tersimpan"
    ? "Perubahan lomba tersimpan."
    : sp.pesan === "postingan-tersimpan"
      ? "Postingan resmi tersimpan."
      : typeof sp.pesan === "string" ? sp.pesan.slice(0, 200).replace(/[<>]/g, "") : null;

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

  const pesanSukses = sp.pesan === "tersimpan" || sp.pesan === "postingan-tersimpan";
  const kelas = "h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]";
  const ubahDenganId = ubahLomba.bind(null, l.id);
  const postinganDenganId = simpanPostinganResmi.bind(null, l.id);

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <Link href="/admin/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke daftar lomba
      </Link>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold">Ubah lomba</h1>
      </div>

      {pesan && (
        <p role={pesanSukses ? "status" : "alert"} className={`text-sm ${pesanSukses ? "text-[#4ADE80]" : "text-[#FF8FA3]"}`}>{pesan}</p>
      )}

      <form action={ubahDenganId} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium">Nama lomba (3–80 karakter)</label>
          <input id="name" name="name" required minLength={3} maxLength={80} defaultValue={l.name} className={kelas} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="organizer" className="text-sm font-medium">Penyelenggara (2–80 karakter)</label>
          <input id="organizer" name="organizer" required minLength={2} maxLength={80} defaultValue={l.organizer} className={kelas} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="event_date" className="text-sm font-medium">Tanggal lomba</label>
          <input id="event_date" name="event_date" type="date" required defaultValue={l.event_date} className={kelas} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="register_deadline" className="text-sm font-medium">Deadline pendaftaran</label>
          <input id="register_deadline" name="register_deadline" type="date" required defaultValue={l.register_deadline} className={kelas} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="prize_pool" className="text-sm font-medium">Prize pool (opsional)</label>
          <input id="prize_pool" name="prize_pool" maxLength={80} defaultValue={l.prize_pool ?? ""} className={kelas} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="link_resmi" className="text-sm font-medium">Link resmi (opsional, https)</label>
          <input id="link_resmi" name="link_resmi" type="url" maxLength={300} defaultValue={l.link_resmi ?? ""} placeholder="https://" className={kelas} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="poster_url" className="text-sm font-medium">Poster (opsional, link gambar https)</label>
          <input id="poster_url" name="poster_url" type="url" maxLength={300} placeholder="https://" defaultValue={l.poster_url ?? ""} className={kelas} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="jadwal" className="text-sm font-medium">Jadwal (opsional, satu baris per item, maks 1000 karakter)</label>
          <textarea id="jadwal" name="jadwal" rows={4} maxLength={1000} defaultValue={l.jadwal ?? ""} className="rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 py-2 text-sm text-[#F5F3FF]" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="kualifikasi" className="text-sm font-medium">Kualifikasi (opsional, satu baris per item, maks 1000 karakter)</label>
          <textarea id="kualifikasi" name="kualifikasi" rows={4} maxLength={1000} defaultValue={l.kualifikasi ?? ""} className="rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 py-2 text-sm text-[#F5F3FF]" />
        </div>
        <button type="submit" className="h-11 self-start rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069]">
          Simpan perubahan
        </button>
      </form>

      <form action={postinganDenganId} className="flex flex-col gap-4 border-t border-[#353566] pt-6">
        <div className="flex flex-col gap-2">
          <label htmlFor="postingan_url" className="text-sm font-medium">Postingan resmi (opsional, link https pengumuman penyelenggara)</label>
          <input id="postingan_url" name="postingan_url" type="url" maxLength={300} placeholder="https://" defaultValue={l.postingan_resmi ?? ""} className={kelas} />
        </div>
        <button type="submit" className="h-11 self-start rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
          Simpan postingan resmi
        </button>
      </form>
    </main>
  );
}
