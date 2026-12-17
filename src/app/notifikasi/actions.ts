"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function tandaiSemuaDibaca() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);

  if (error) {
    console.error("[notifikasi] tandai dibaca gagal:", error.code, error.message);
    redirect("/notifikasi?pesan=gagal");
  }
  revalidatePath("/notifikasi");
  revalidatePath("/lomba");
  redirect("/notifikasi?pesan=dibaca");
}
