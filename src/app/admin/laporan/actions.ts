"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function selesai(kode: string): never {
  revalidatePath("/admin/laporan");
  revalidatePath("/lomba");
  redirect(`/admin/laporan?pesan=${kode}`);
}

function kodeGalat(message: string | undefined): string {
  return (message ?? "").includes("tidak menunggu") ? "sudah-ditinjau" : "gagal";
}

export async function tangguhkanTim(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const alasan = String(formData.get("alasan") ?? "").trim();
  if (formData.get("konfirmasi") !== "on") selesai("belum-konfirmasi");
  if (alasan.length < 5) selesai("alasan-pendek");

  const supabase = await createClient();
  const { error } = await supabase.rpc("tangguhkan_tim", { p_report_id: id, p_alasan: alasan });
  if (error) {
    console.error("[admin] tangguhkan gagal:", error.code, error.message);
    selesai(kodeGalat(error.message));
  }
  selesai("ditangguhkan");
}

export async function abaikanLaporan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("abaikan_laporan", { p_report_id: id });
  if (error) {
    console.error("[admin] abaikan gagal:", error.code, error.message);
    selesai(kodeGalat(error.message));
  }
  selesai("diabaikan");
}
