"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function selesai(kode: string): never {
  revalidatePath("/admin/usulan");
  revalidatePath("/lomba");
  redirect(`/admin/usulan?pesan=${kode}`);
}

// Pesan fungsi database dipetakan ke kode. "tidak menunggu keputusan" berarti admin lain sudah meninjau.
function kodeGalat(message: string | undefined): string {
  return (message ?? "").includes("tidak menunggu") ? "sudah-ditinjau" : "gagal";
}

export async function setujuiUsulan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("setujui_usulan", { p_id: id });
  if (error) {
    console.error("[admin] setujui gagal:", error.code, error.message);
    selesai(kodeGalat(error.message));
  }
  selesai("disetujui");
}

export async function tolakUsulan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const alasan = String(formData.get("alasan") ?? "").trim();
  if (alasan.length < 5) selesai("alasan-pendek");
  const supabase = await createClient();
  const { error } = await supabase.rpc("tolak_usulan", { p_id: id, p_alasan: alasan });
  if (error) {
    console.error("[admin] tolak gagal:", error.code, error.message);
    selesai(kodeGalat(error.message));
  }
  selesai("ditolak");
}
