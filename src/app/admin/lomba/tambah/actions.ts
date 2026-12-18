"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type TambahState = {
  error?: string;
  // Isian dikembalikan supaya form tidak kosong setelah galat.
  nilai?: Record<string, string>;
};

const KOLOM = [
  "name",
  "organizer",
  "event_date",
  "register_deadline",
  "prize_pool",
  "link_resmi",
  "postingan_resmi",
  "poster_url",
  "jadwal",
  "kualifikasi",
] as const;

function urlHttpsValid(v: string): boolean {
  if (!v) return true;
  if (v.length > 300) return false;
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
}

export async function tambahLomba(_prev: TambahState, formData: FormData): Promise<TambahState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const nilai: Record<string, string> = {};
  for (const k of KOLOM) nilai[k] = String(formData.get(k) ?? "");

  if (!urlHttpsValid(nilai.link_resmi.trim())) {
    return { error: "Link resmi harus berupa URL https:// maksimal 300 karakter.", nilai };
  }
  if (!urlHttpsValid(nilai.postingan_resmi.trim())) {
    return { error: "Postingan resmi harus berupa URL https:// maksimal 300 karakter.", nilai };
  }
  if (!urlHttpsValid(nilai.poster_url.trim())) {
    return { error: "Poster harus berupa URL https:// maksimal 300 karakter.", nilai };
  }
  if (nilai.jadwal.length > 1000) {
    return { error: "Jadwal maksimal 1000 karakter.", nilai };
  }
  if (nilai.kualifikasi.length > 1000) {
    return { error: "Kualifikasi maksimal 1000 karakter.", nilai };
  }

  if (!nilai.event_date || !nilai.register_deadline) {
    return { error: "Isi tanggal lomba dan deadline pendaftaran.", nilai };
  }

  const { data, error } = await supabase.rpc("tambah_lomba", {
    p_name: nilai.name,
    p_organizer: nilai.organizer,
    p_event_date: nilai.event_date,
    p_register_deadline: nilai.register_deadline,
    p_prize_pool: nilai.prize_pool,
    p_link_resmi: nilai.link_resmi,
  });

  if (error || !data) {
    console.error("[admin-tambah-lomba] rpc gagal:", error?.code, error?.message);
    const rapi = error?.message ? error.message.charAt(0).toUpperCase() + error.message.slice(1) + "." : "";
    return {
      error: error?.code === "P0001" && rapi ? rapi : "Lomba belum bisa disimpan. Coba lagi sebentar.",
      nilai,
    };
  }

  // Lomba sudah dibuat di langkah di atas. Kalau bagian lanjutan gagal, admin dibawa ke halaman Ubah
  // dengan peringatan, bukan ke halaman lomba seolah semuanya tersimpan.
  let sebagian = false;
  if (nilai.poster_url.trim() || nilai.jadwal.trim() || nilai.kualifikasi.trim()) {
    const { error: errUbah } = await supabase.rpc("admin_ubah_lomba", {
      p_id: data,
      p_name: nilai.name,
      p_organizer: nilai.organizer,
      p_event_date: nilai.event_date,
      p_register_deadline: nilai.register_deadline,
      p_prize_pool: nilai.prize_pool,
      p_link_resmi: nilai.link_resmi,
      p_jadwal: nilai.jadwal,
      p_kualifikasi: nilai.kualifikasi,
      p_poster_url: nilai.poster_url,
    });
    if (errUbah) {
      sebagian = true;
      console.error("[admin-tambah-lomba] simpan opsional gagal:", errUbah.code, errUbah.message);
    }
  }

  if (nilai.postingan_resmi.trim()) {
    const { error: errPost } = await supabase.rpc("admin_set_postingan_resmi", {
      p_id: data,
      p_url: nilai.postingan_resmi,
    });
    if (errPost) {
      sebagian = true;
      console.error("[admin-tambah-lomba] simpan postingan gagal:", errPost.code, errPost.message);
    }
  }

  revalidatePath("/lomba");
  revalidatePath("/admin/lomba");
  if (sebagian) redirect(`/admin/lomba/${data}?pesan=sebagian`);
  redirect(`/lomba/${data}`);
}
