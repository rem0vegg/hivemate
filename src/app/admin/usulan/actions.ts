"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setujuiUsulan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("setujui_usulan", { p_id: id });
  if (error) console.error("[admin] setujui gagal:", error.code, error.message);
  revalidatePath("/admin/usulan");
  revalidatePath("/lomba");
}

export async function tolakUsulan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const alasan = String(formData.get("alasan") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("tolak_usulan", { p_id: id, p_alasan: alasan });
  if (error) console.error("[admin] tolak gagal:", error.code, error.message);
  revalidatePath("/admin/usulan");
}
