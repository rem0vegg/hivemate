import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import FormProfil from "./form-profil";
import FormFoto from "./foto/form-foto";
import { BUCKET_FOTO, MASA_BERLAKU_URL } from "@/lib/foto";
import { tahunSekarangWib } from "@/lib/batch";
import { ambilKonteksNav } from "@/lib/nav";
import { keluar } from "./lengkapi/actions";
import NavigasiUtama from "@/components/nav-utama";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import KerangkaHalaman from "@/components/kerangka-halaman";
import { GAYA } from "@/lib/gaya";

export default function ProfilPage({
  searchParams,
}: {
  searchParams: Promise<{ tersimpan?: string; foto?: string }>;
}) {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-5xl" kartu={2} kolom={2} label="Memuat profil..." />}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({ searchParams }: { searchParams: Promise<{ tersimpan?: string; foto?: string }> }) {
  await connection();
  const { tersimpan, foto } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const [nav, { data: profil }] = await Promise.all([
    ambilKonteksNav(supabase, user.id),
    supabase
      .from("profiles")
      .select("display_name, batch_year, level, categories, foto_path")
      .eq("id", user.id)
      .maybeSingle(),
  ]);
  if (!profil) redirect("/profil/lengkapi");

  const fotoUrl = profil.foto_path
    ? (await supabase.storage.from(BUCKET_FOTO).createSignedUrl(profil.foto_path, MASA_BERLAKU_URL)).data?.signedUrl ?? null
    : null;

  const pesanTeks = tersimpan
    ? "Perubahan profil tersimpan."
    : foto === "dihapus"
      ? "Foto profil dihapus."
      : foto === "gagal-hapus"
        ? "Foto profil belum bisa dihapus. Muat ulang halaman, lalu coba lagi."
        : null;

  return (
    <>
      <NavigasiUtama aktif="profil" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-5xl" />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Profil</p>
          <h1 className="mt-2 text-3xl font-semibold">Profil kamu</h1>
        </div>

        <PesanAksi teks={pesanTeks} sukses={Boolean(tersimpan) || foto === "dihapus"} />

        {/* Desktop: foto dan akun di kiri, form di kanan. Di bawah lg semuanya menumpuk satu kolom. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
          <div className="flex flex-col gap-6">
            {/* Email dari akun BINUS: hanya tampilan, tidak bisa diubah. Labelnya menyebut siapa yang bisa melihatnya. */}
            <div className="flex flex-col gap-1 rounded-xl border border-dashed border-[#5C5C94] px-4 py-3">
              <p className="text-xs text-[#B8B5D9]">
                Email BINUS · tidak bisa diubah · terlihat oleh pengguna lain yang sudah masuk
              </p>
              <p className="break-all text-sm text-[#F5F3FF]">{user.email ?? "—"}</p>
            </div>

            <FormFoto fotoUrl={fotoUrl} />

            <div className="border-t border-[#353566] pt-6">
              <KonfirmasiAksi label="Keluar">
                <p className="text-sm text-[#B8B5D9]">
                  Untuk masuk lagi nanti, kamu perlu meminta kode verifikasi baru lewat email BINUS.
                </p>
                <form action={keluar}>
                  <TombolAksi className={GAYA.sekunder} teksPending="Keluar...">
                    Ya, keluar
                  </TombolAksi>
                </form>
              </KonfirmasiAksi>
            </div>
          </div>

          <section aria-labelledby="judul-data-profil" className="rounded-2xl border border-[#353566] bg-[#14142B] p-5 sm:p-6">
            <h2 id="judul-data-profil" className="mb-5 text-lg font-semibold">Data profil</h2>
            <FormProfil nilai={profil} tahunIni={tahunSekarangWib()} />
          </section>
        </div>
      </main>
    </>
  );
}
