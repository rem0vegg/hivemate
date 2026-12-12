"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function batalLamarSaya(formData: FormData) {
  const id = String(formData.get("application_id") ?? "");
  const competitionId = String(formData.get("competition_id") ?? "");
  // Pembatalan wajib dikonfirmasi (STATES_LOMBA.md, 6h). Form tanpa centang tidak diproses.
  if (formData.get("konfirmasi") !== "on") redirect("/aktivitas?pesan=gagal");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // RLS hanya mengizinkan pelamar mengubah lamarannya sendiri yang masih menunggu, dan hanya menjadi dibatalkan.
  const { error, count } = await supabase
    .from("team_applications")
    .update({ status: "dibatalkan" }, { count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "menunggu");

  if (error || count === 0) {
    console.error("[batal-lamar-saya] update gagal:", error?.code, error?.message, count);
    redirect("/aktivitas?pesan=gagal");
  }
  revalidatePath("/aktivitas");
  if (competitionId) revalidatePath(`/lomba/${competitionId}`);
  redirect("/aktivitas?pesan=lamaran-dibatalkan");
}
