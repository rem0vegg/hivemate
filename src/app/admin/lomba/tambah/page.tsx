import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import FormTambah from "./form-tambah";

export default function TambahLombaPage() {
  return (
    <Suspense fallback={<p className="mx-auto mt-6 max-w-2xl p-6 text-sm text-[#B8B5D9]">Memuat...</p>}>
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

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <Link href="/admin/usulan" className="inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline">
        Usulan lomba
      </Link>

      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold">Tambah lomba</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">Lomba langsung tayang di katalog.</p>
      </div>

      <FormTambah />
    </main>
  );
}
