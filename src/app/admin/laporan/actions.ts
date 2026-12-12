"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function tangguhkanTim(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const alasan = String(formData.get("alasan") ?? "");
  const konfirmasi = formData.get("konfirmasi") === "on";
  if (!konfirmasi) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("tangguhkan_tim", { p_report_id: id, p_alasan: alasan });
  if (error) console.error("[admin] tangguhkan gagal:", error.code, error.message);
  revalidatePath("/admin/laporan");
  revalidatePath("/lomba");
}

export async function abaikanLaporan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("abaikan_laporan", { p_report_id: id });
  if (error) console.error("[admin] abaikan gagal:", error.code, error.message);
  revalidatePath("/admin/laporan");
}
