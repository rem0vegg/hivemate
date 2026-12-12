"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function tandaiSemuaDibaca() {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);

  if (error) console.error("[notifikasi] tandai dibaca gagal:", error.code, error.message);
  revalidatePath("/notifikasi");
  revalidatePath("/lomba");
}
