import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ChevronRight } from "lucide-react";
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
      <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
        <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link
            href="/admin/dashboard"
            className="inline-flex min-h-11 shrink-0 items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
          >
            Admin
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <Link
            href="/admin/lomba"
            className="inline-flex min-h-11 shrink-0 items-center rounded text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:decoration-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
          >
            Lomba
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span aria-current="page" className="shrink-0 font-medium text-foreground">
            Tambah lomba
          </span>
        </nav>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Tambah lomba</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Lomba yang disimpan akan langsung tayang di katalog publik.
          </p>
        </div>

        <section
          aria-label="Formulir tambah lomba"
          className="w-full rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <FormTambah />
        </section>
      </main>
    </>
  );
}
