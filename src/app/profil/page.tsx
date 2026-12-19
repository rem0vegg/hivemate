import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Eye, Mail } from "lucide-react";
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

  const kunciProfil = `${profil.display_name}|${profil.batch_year}|${profil.level}|${(profil.categories ?? []).join(",")}`;

  return (
    <>
      <NavigasiUtama aktif="profil" belumDibaca={nav.belumDibaca} adalahAdmin={nav.adalahAdmin} lebar="max-w-5xl" />
      <main id="main-content" className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Profil</p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground">Profil kamu</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Kelola foto, detail pemain CTF, dan pengaturan akun BINUS kamu.
            </p>
          </div>
          <Link href={`/pemain/${user.id}`} className={GAYA.sekunder}>
            <Eye aria-hidden="true" className="size-4" />
            <span>Lihat profil publik</span>
          </Link>
        </div>

        <PesanAksi teks={pesanTeks} sukses={Boolean(tersimpan) || foto === "dihapus"} />

        <div className="grid items-start gap-6 lg:grid-cols-[20rem_1fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <FormFoto fotoUrl={fotoUrl} namaTampil={profil.display_name} />

            <section
              aria-labelledby="heading-akun"
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <h2 id="heading-akun" className="text-base font-semibold text-foreground">
                Akun &amp; Sesi
              </h2>

              {/* Email dari akun BINUS: hanya tampilan, tidak bisa diubah. Labelnya menyebut siapa yang bisa melihatnya. */}
              <div className="rounded-xl border border-dashed border-ring bg-secondary/45 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Mail aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
                  <span>Email BINUS</span>
                </div>
                <p className="mt-1 break-all text-sm font-medium text-foreground">{user.email ?? "—"}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Tidak bisa diubah · terlihat oleh pengguna BINUS yang sudah masuk.
                </p>
              </div>

              <div className="flex flex-col gap-3 border-t border-border pt-4">
                <p className="text-xs text-muted-foreground">
                  Keluar dari sesi aktif di perangkat ini.
                </p>
                <KonfirmasiAksi label="Keluar">
                  <p className="text-sm text-muted-foreground">
                    Untuk masuk lagi nanti, kamu perlu meminta kode verifikasi baru lewat email BINUS.
                  </p>
                  <form action={keluar}>
                    <TombolAksi className={GAYA.sekunder} teksPending="Keluar...">
                      Ya, keluar
                    </TombolAksi>
                  </form>
                </KonfirmasiAksi>
              </div>
            </section>
          </div>

          <div className="min-w-0">
            <FormProfil key={kunciProfil} nilai={profil} tahunIni={tahunSekarangWib()} />
          </div>
        </div>
      </main>
    </>
  );
}
