import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { setujuiUsulan, tolakUsulan } from "./actions";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import { GAYA } from "@/lib/gaya";
import { linkResmiAman } from "@/lib/lomba";

const tanggal = (d: string) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const PESAN: Record<string, string> = {
  disetujui: "Usulan disetujui dan sudah tayang di katalog.",
  ditolak: "Usulan ditolak. Pengusul bisa melihat alasannya di halaman Usulan.",
  "sudah-ditinjau": "Usulan ini sudah ditinjau. Daftar sudah diperbarui.",
  "alasan-pendek": "Alasan penolakan minimal 5 karakter.",
  gagal: "Aksi belum berhasil. Muat ulang halaman, lalu coba lagi.",
};
const SUKSES = new Set(["disetujui", "ditolak"]);

export default function AdminUsulanPage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-3xl p-6 text-sm text-[#B8B5D9]">Memuat usulan...</p>}>
      <Isi searchParams={searchParams} />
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
  postingan_resmi: string | null;
};

async function Isi({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  await connection();
  const { pesan } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const { data } = await supabase
    .from("competition_proposals")
    .select("id, name, organizer, event_date, register_deadline, prize_pool, postingan_resmi")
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

      <PesanAksi teks={pesan ? PESAN[pesan] : null} sukses={!!pesan && SUKSES.has(pesan)} />

      {daftar.length === 0 ? (
        <p className="text-sm text-[#B8B5D9]">Tidak ada usulan yang menunggu.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {daftar.map((u) => (
            <li key={u.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
              <p className="text-xs text-[#B8B5D9]">{u.organizer}</p>
              <h2 className="mt-1 font-semibold">{u.name}</h2>
              <p className="mt-2 text-sm text-[#B8B5D9]">
                Lomba {tanggal(u.event_date)} · Deadline daftar {tanggal(u.register_deadline)} · Prize pool: {u.prize_pool ?? "Belum diumumkan"}
              </p>
              {linkResmiAman(u.postingan_resmi) ? (
                <a href={linkResmiAman(u.postingan_resmi)!} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
                  Buka postingan lomba untuk memverifikasi
                </a>
              ) : (
                <p className="mt-2 text-xs text-[#B8B5D9]">Usulan ini dikirim tanpa link postingan.</p>
              )}

              <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-[#353566] pt-4">
                <form action={setujuiUsulan}>
                  <input type="hidden" name="id" value={u.id} />
                  <TombolAksi className={GAYA.primer} teksPending="Menyetujui...">Setujui dan tayangkan</TombolAksi>
                </form>
                <KonfirmasiAksi label="Tolak usulan" bahaya>
                  <form action={tolakUsulan} className="flex flex-col gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <label htmlFor={`alasan-${u.id}`} className="text-sm font-medium">Alasan penolakan (pengusul bisa membacanya)</label>
                    <textarea
                      id={`alasan-${u.id}`}
                      name="alasan"
                      required
                      minLength={5}
                      rows={2}
                      className="rounded-lg border border-[#353566] bg-[#1C1C3A] p-3 text-sm text-[#F5F3FF]"
                    />
                    <TombolAksi className={`self-start ${GAYA.bahaya}`} teksPending="Menolak...">Ya, tolak usulan</TombolAksi>
                  </form>
                </KonfirmasiAksi>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
