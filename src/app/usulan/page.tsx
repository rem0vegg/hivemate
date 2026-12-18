import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalWaktu } from "@/lib/lomba";
import { ambilKonteksNav } from "@/lib/nav";
import FormUsulan from "./form";
import { batalkanUsulan } from "./actions";
import SegmenAktivitas from "../aktivitas/segmen";
import NavigasiUtama from "@/components/nav-utama";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import { GAYA } from "@/lib/gaya";

const LENCANA_USULAN: Record<string, { label: string; jenis: JenisStatus }> = {
  menunggu: { label: "Menunggu ditinjau", jenis: "peringatan" },
  tayang: { label: "Disetujui · Tayang", jenis: "sukses" },
  ditolak: { label: "Ditolak", jenis: "bahaya" },
  dibatalkan: { label: "Dibatalkan", jenis: "netral" },
};

export default function UsulanPage({ searchParams }: { searchParams: Promise<{ terkirim?: string; pesan?: string }> }) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={3} kolom={1} label="Memuat usulan..." />}>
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

async function Isi({ searchParams }: { searchParams: Promise<{ terkirim?: string; pesan?: string }> }) {
  await connection();
  const { terkirim, pesan } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const [nav, { data }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("competition_proposals")
      .select("id, name, status, rejection_reason, created_at")
      // Admin bisa membaca semua usulan lewat RLS. Halaman ini hanya untuk usulan milik sendiri.
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const daftar = (data ?? []) as Usulan[];
  const bulanIniWib = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).slice(0, 7);
  const terpakaiBulanIni = daftar.filter(
    (u) => new Date(u.created_at).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).slice(0, 7) === bulanIniWib,
  ).length;
  const kuotaPenuh = terpakaiBulanIni >= 3;

  return (
    <>
      <NavigasiUtama aktif="aktivitas" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-3xl" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Aktivitas</p>
          <h1 className="mt-2 text-3xl font-semibold">Lamaran, usulan, dan notifikasi</h1>
        </div>

        <SegmenAktivitas aktif="usulan" />

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#353566] bg-[#14142B] px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold">Usulkan lomba baru</h2>
              <p className="mt-1 text-sm text-[#B8B5D9]">Admin meninjau usulan sebelum lomba tayang di daftar lomba.</p>
            </div>
            <LencanaStatus jenis={kuotaPenuh ? "bahaya" : "netral"}>
              Kuota bulan ini: {terpakaiBulanIni} / 3 terpakai
            </LencanaStatus>
          </div>

          <PesanAksi
            sukses={!!terkirim || pesan === "usulan-dibatalkan"}
            teks={
              terkirim
                ? "Usulan terkirim dan menunggu ditinjau."
                : pesan === "usulan-dibatalkan"
                  ? "Usulan dibatalkan."
                  : pesan === "gagal"
                    ? "Usulan ini sudah tidak menunggu, misalnya sudah ditinjau admin. Muat ulang halaman."
                    : null
            }
          />

          {kuotaPenuh ? (
            <PesanAksi
              teks="Kuota usulan bulan ini (3 usulan, termasuk yang dibatalkan) sudah habis. Kamu bisa mengusulkan lagi di awal bulan depan."
            />
          ) : (
            <div className="max-w-xl rounded-2xl border border-[#353566] bg-[#14142B] p-6">
              <FormUsulan />
            </div>
          )}
        </div>

        <section>
          <h2 className="text-xl font-semibold">Usulan kamu</h2>
          {daftar.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-[#353566] bg-[#14142B] p-6 text-sm text-[#B8B5D9]">
              Belum ada usulan yang kamu kirim.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {daftar.map((u) => {
                const badge = LENCANA_USULAN[u.status] ?? { label: u.status, jenis: "netral" as JenisStatus };
                return (
                  <li key={u.id} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{u.name}</p>
                        <p className="mt-1 text-xs text-[#B8B5D9]">Dikirim {formatTanggalWaktu(u.created_at)}</p>
                      </div>
                      <LencanaStatus jenis={badge.jenis} className="shrink-0">
                        {badge.label}
                      </LencanaStatus>
                    </div>
                    {u.status === "ditolak" && u.rejection_reason && (
                      <p className="mt-3 rounded-lg border border-[#FF5C7A]/30 bg-[#FF5C7A]/10 px-3 py-2 text-sm text-[#FF8FA3]">
                        Alasan penolakan: {u.rejection_reason}
                      </p>
                    )}
                    {u.status === "menunggu" && (
                      <KonfirmasiAksi label="Batalkan usulan" className="mt-4">
                        <p className="text-sm text-[#B8B5D9]">
                          Usulan ini tetap dihitung ke batas 3 usulan per bulan.
                        </p>
                        <form action={batalkanUsulan}>
                          <input type="hidden" name="id" value={u.id} />
                          <TombolAksi className={GAYA.sekunder} teksPending="Membatalkan...">
                            Ya, batalkan usulan
                          </TombolAksi>
                        </form>
                      </KonfirmasiAksi>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
