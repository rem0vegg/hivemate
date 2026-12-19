import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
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
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data: profil } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (profil) redirect("/lomba");

  return <FormLengkapi tahunIni={tahunSekarangWib()} email={user.email ?? ""} />;
}
