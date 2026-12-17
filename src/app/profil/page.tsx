import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import FormProfil from "./form-profil";
import FormFoto from "./foto/form-foto";
import { BUCKET_FOTO, MASA_BERLAKU_URL } from "@/lib/foto";
import { keluar } from "./lengkapi/actions";

export default function ProfilPage({ searchParams }: { searchParams: Promise<{ tersimpan?: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-md p-6 text-sm text-[#B8B5D9]">Memuat profil...</p>}>
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({ searchParams }: { searchParams: Promise<{ tersimpan?: string }> }) {
  await connection();
  const { tersimpan } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase
    .from("profiles")
    .select("display_name, batch_year, level, categories, foto_path")
    .eq("id", user.id)
    .maybeSingle();
  if (!profil) redirect("/profil/lengkapi");

  const fotoUrl = profil.foto_path
    ? (await supabase.storage.from(BUCKET_FOTO).createSignedUrl(profil.foto_path, MASA_BERLAKU_URL)).data?.signedUrl ?? null
    : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 p-6">
      <Link href="/lomba" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Kembali ke katalog
      </Link>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Profil</p>
        <h1 className="mt-2 text-3xl font-semibold">Profil kamu</h1>
        {tersimpan && <p role="status" className="mt-3 text-sm text-[#4ADE80]">Perubahan tersimpan.</p>}
      </div>

      {/* Email dari akun BINUS: hanya tampilan, tidak bisa diubah. Labelnya menyebut siapa yang bisa melihatnya. */}
      <div className="flex flex-col gap-1 rounded-lg border border-dashed border-[#5C5C94] px-4 py-3">
        <p className="text-xs text-[#B8B5D9]">Email BINUS · tidak bisa diubah · terlihat oleh pengguna lain yang sudah masuk</p>
        <p className="break-all text-sm text-[#F5F3FF]">{user.email ?? "—"}</p>
      </div>

      <FormFoto fotoUrl={fotoUrl} />

      <FormProfil nilai={profil} />

      <form action={keluar} className="border-t border-[#353566] pt-6">
        <button type="submit" className="h-11 rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750]">
          Keluar
        </button>
      </form>
    </main>
  );
}
