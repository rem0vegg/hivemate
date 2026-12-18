import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import NavAdmin from "@/components/nav-admin";
import KerangkaHalaman from "@/components/kerangka-halaman";
import FormTambah from "./form-tambah";

export default function TambahLombaPage() {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-3xl" kartu={1} kolom={1} label="Memuat form tambah lomba..." />}>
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
    <>
      <NavAdmin aktif="tambah" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold">Tambah lomba</h1>
          <p className="mt-2 text-sm text-[#B8B5D9]">Lomba langsung tayang di daftar lomba.</p>
        </div>

        <div className="max-w-2xl rounded-2xl border border-[#353566] bg-[#14142B] p-6">
          <FormTambah />
        </div>
      </main>
    </>
  );
}
