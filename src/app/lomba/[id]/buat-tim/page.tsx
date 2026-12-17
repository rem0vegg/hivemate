import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import FormBuatTim from "./form";

export default function BuatTimPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <Suspense fallback={null}>
        <KembaliKeLomba params={params} />
      </Suspense>
      <div>
        <p className="text-xs uppercase tracking-[0.06em] text-[#818CE4]">Buat tim</p>
        <h1 className="mt-2 text-3xl font-semibold">Buat tim untuk lomba ini.</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">Kamu jadi ketua. Tim maksimal 3 orang, termasuk kamu.</p>
      </div>
      <Suspense fallback={<p className="text-sm text-[#B8B5D9]">Memuat form...</p>}>
        <FormLoader params={params} />
      </Suspense>
    </main>
  );
}

// Kembali ke halaman lomba, bukan ke katalog: pengguna datang dari sana.
async function KembaliKeLomba({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return (
    <Link href={`/lomba/${id}`} className="inline-flex h-11 items-center self-start text-sm text-[#818CE4] underline-offset-4 hover:underline">
      Kembali ke lomba
    </Link>
  );
}

async function FormLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <FormBuatTim competitionId={id} />;
}
