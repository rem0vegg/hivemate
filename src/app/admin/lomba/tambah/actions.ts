"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type TambahState = {
  error?: string;
  // Isian dikembalikan supaya form tidak kosong setelah galat.
  nilai?: Record<string, string>;
};

const KOLOM = ["name", "organizer", "event_date", "register_deadline", "prize_pool", "link_resmi"] as const;

export async function tambahLomba(_prev: TambahState, formData: FormData): Promise<TambahState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const nilai: Record<string, string> = {};
  for (const k of KOLOM) nilai[k] = String(formData.get(k) ?? "");

  const { data, error } = await supabase.rpc("tambah_lomba", {
    p_name: nilai.name,
    p_organizer: nilai.organizer,
    p_event_date: nilai.event_date,
    p_register_deadline: nilai.register_deadline,
    p_prize_pool: nilai.prize_pool,
    p_link_resmi: nilai.link_resmi,
  });

  if (error) {
    console.error("[admin-tambah-lomba] rpc gagal:", error.code, error.message);
    // Pesan fungsi database ditulis untuk pengguna, tetapi huruf kecil dan tanpa titik. Dirapikan di sini.
    const rapi = error.message ? error.message.charAt(0).toUpperCase() + error.message.slice(1) + "." : "";
    return {
      error: error.code === "P0001" && rapi ? rapi : "Lomba belum bisa disimpan. Coba lagi sebentar.",
      nilai,
    };
  }
  redirect(`/lomba/${data}`);
}
