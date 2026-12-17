import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, keadaanLomba, labelKeadaan, type KeadaanLomba } from "@/lib/lomba";
import NavAdmin from "@/components/nav-admin";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import PesanAksi from "@/components/pesan-aksi";
import { GAYA } from "@/lib/gaya";

const JENIS_KEADAAN: Record<KeadaanLomba, JenisStatus> = {
  tayang: "sukses",
  "pendaftaran-ditutup": "peringatan",
  selesai: "netral",
};

export default function AdminLombaPage() {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={4} kolom={1} label="Memuat daftar lomba..." />}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const { data, error } = await supabase
    .from("competitions")
    .select("id, name, organizer, event_date, register_deadline, prize_pool, status")
    .order("event_date", { ascending: false });
  const daftar = (data ?? []) as {
    id: string;
    name: string;
    organizer: string;
    event_date: string;
    register_deadline: string;
    prize_pool: string | null;
    status: string;
  }[];

  return (
    <>
      <NavAdmin aktif="lomba" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Admin</p>
            <h1 className="mt-2 text-3xl font-semibold">Lomba</h1>
            <p className="mt-2 text-sm text-[#B8B5D9]">Semua lomba, termasuk yang sudah selesai.</p>
          </div>
          <Link href="/admin/lomba/tambah" className={GAYA.primer}>
            Tambah lomba
          </Link>
        </div>

        {error && <PesanAksi teks="Lomba belum bisa dimuat. Coba muat ulang halaman." />}

        {!error && daftar.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#353566] bg-[#14142B] p-6">
            <p className="text-sm text-[#B8B5D9]">Belum ada lomba di katalog.</p>
            <Link href="/admin/lomba/tambah" className={GAYA.primer}>
              Tambah lomba pertama
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {daftar.map((l) => {
              const keadaan = keadaanLomba(l);
              return (
                <li
                  key={l.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#353566] bg-[#14142B] p-5"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs text-[#B8B5D9]">{l.organizer}</p>
                      <LencanaStatus jenis={JENIS_KEADAAN[keadaan]}>{labelKeadaan(keadaan, l)}</LencanaStatus>
                    </div>
                    <p className="text-lg font-semibold">{l.name}</p>
                    <p className="text-xs text-[#B8B5D9]">
                      Lomba {formatTanggal(l.event_date)} · Deadline {formatTanggal(l.register_deadline)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/lomba/${l.id}`} className={GAYA.sekunder}>
                      Lihat
                    </Link>
                    <Link href={`/admin/lomba/${l.id}`} className={GAYA.sekunder}>
                      Ubah
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
