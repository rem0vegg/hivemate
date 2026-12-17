import { Suspense } from "react";
import { connection } from "next/server";
import { tahunSekarangWib } from "@/lib/batch";
import KerangkaHalaman from "@/components/kerangka-halaman";
import FormLengkapi from "./form-lengkapi";

export default function LengkapiProfilPage() {
  return (
    <Suspense fallback={<KerangkaHalaman lebar="max-w-md" kartu={1} kolom={1} label="Memuat form profil..." />}>
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await connection();
  return <FormLengkapi tahunIni={tahunSekarangWib()} />;
}
