"use server";

import { revalidatePath } from "next/cache";
import { ambilKategori } from "@/lib/kategori";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { keadaanLomba } from "@/lib/lomba";

async function ambilUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");
  return { supabase, user };
}

function gagal(competitionId: string, kode: string): never {
  redirect(`/lomba/${competitionId}?pesan=${kode}`);
}

export async function lamar(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const { supabase, user } = await ambilUser();

  // Cek keadaan lomba di server, karena form bisa dikirim langsung tanpa lewat tombol.
  const { data: lomba } = await supabase
    .from("competitions")
    .select("status, event_date, register_deadline")
    .eq("id", competitionId)
    .maybeSingle();
  if (!lomba || keadaanLomba(lomba) !== "tayang") gagal(competitionId, "tutup");

  const { error } = await supabase
    .from("team_applications")
    .insert({ team_id: teamId, competition_id: competitionId, user_id: user.id });

  if (error) {
    console.error("[lamar] insert gagal:", error.code, error.message);
    // 23505 = unique violation: sudah punya lamaran aktif di lomba ini.
    gagal(competitionId, error.code === "23505" ? "sudah-aktif" : "gagal");
  }
  revalidatePath(`/lomba/${competitionId}`);
}

export async function batalLamar(competitionId: string, formData: FormData) {
  const id = String(formData.get("application_id") ?? "");
  const { supabase } = await ambilUser();

  // RLS hanya mengizinkan pelamar membatalkan lamarannya sendiri yang masih menunggu.
  const { error, count } = await supabase
    .from("team_applications")
    .update({ status: "dibatalkan" }, { count: "exact" })
    .eq("id", id)
    .eq("status", "menunggu");
  if (error || count === 0) {
    console.error("[batal-lamar] update gagal:", error?.code, error?.message, count);
    gagal(competitionId, "gagal");
  }
  revalidatePath(`/lomba/${competitionId}`);
}

export async function terimaLamaran(competitionId: string, formData: FormData) {
  const id = String(formData.get("application_id") ?? "");
  const { supabase } = await ambilUser();

  const { error } = await supabase.rpc("terima_lamaran", { p_application_id: id });
  if (error) {
    console.error("[terima-lamaran] rpc gagal:", error.code, error.message);
    gagal(competitionId, error.message.includes("penuh") ? "tim-penuh" : "gagal");
  }
  revalidatePath(`/lomba/${competitionId}`);
}

export async function laporTim(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const alasan = String(formData.get("alasan") ?? "").trim();
  const { supabase, user } = await ambilUser();

  const { error } = await supabase
    .from("team_reports")
    .insert({ team_id: teamId, reporter_id: user.id, reason: alasan });

  if (error) {
    console.error("[lapor-tim] insert gagal:", error.code, error.message);
    // 23505 = unique violation: sudah pernah melaporkan tim ini.
    gagal(competitionId, error.code === "23505" ? "sudah-lapor" : "gagal");
  }
  redirect(`/lomba/${competitionId}?pesan=laporan-terkirim`);
}

const ubahSchema = z.object({
  name: z.string().trim().min(2).max(40),
  link_kontak: z
    .string()
    .trim()
    .max(300)
    .refine((v) => {
      if (v === "") return true;
      try {
        return new URL(v).protocol === "https:";
      } catch {
        return false;
      }
    }),
  // Satu sampai lima kategori, sama dengan buat tim dan profil.
  categories: z
    .array(z.enum(["Binary Exploitation", "Cryptography", "Digital Forensics", "Web Exploitation", "Miscellaneous"]))
    .min(1)
    .max(5),
  // Jumlah anggota yang masih dicari. Slot total dihitung dari anggota yang sudah ada.
  cari: z.coerce.number().int().min(0).max(2),
});

export async function ubahTim(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const parsed = ubahSchema.safeParse({
    name: formData.get("name") ?? "",
    link_kontak: formData.get("link_kontak") ?? "",
    categories: ambilKategori(formData),
    cari: formData.get("cari") ?? "",
  });
  if (!parsed.success) gagal(competitionId, "tim-tidak-valid");
  const { supabase } = await ambilUser();

  // Slot total = anggota yang sudah masuk + yang masih dicari. Dihitung ulang di server, bukan dari form.
  const { count, error: errHitung } = await supabase
    .from("team_members")
    .select("user_id", { count: "exact", head: true })
    .eq("team_id", teamId);
  if (errHitung || count === null) gagal(competitionId, "gagal");

  // Fungsi database mengecek ulang semua aturan (ketua, ditangguhkan, deadline, slot, format).
  const { error } = await supabase.rpc("ubah_tim", {
    p_team_id: teamId,
    p_name: parsed.data.name,
    p_link: parsed.data.link_kontak,
    p_categories: parsed.data.categories,
    p_slot_total: count + parsed.data.cari,
  });

  if (error) {
    console.error("[ubah-tim] rpc gagal:", error.code, error.message);
    // Pesan P0001 ditulis untuk pengguna di fungsi database. Selain itu dianggap gagal umum.
    if (error.code === "P0001") {
      redirect(`/lomba/${competitionId}?galat=${encodeURIComponent(error.message.slice(0, 200))}`);
    }
    gagal(competitionId, "gagal");
  }
  redirect(`/lomba/${competitionId}?pesan=tim-diubah`);
}

export async function bukaLowongan(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const { supabase } = await ambilUser();

  // Fungsi database mengecek ketua, status ditutup, dan deadline pendaftaran.
  const { error } = await supabase.rpc("buka_lowongan", { p_team_id: teamId });
  if (error) {
    console.error("[buka-lowongan] rpc gagal:", error.code, error.message);
    if (error.code === "P0001") {
      redirect(`/lomba/${competitionId}?galat=${encodeURIComponent(error.message.slice(0, 200))}`);
    }
    gagal(competitionId, "gagal");
  }
  redirect(`/lomba/${competitionId}?pesan=lowongan-dibuka`);
}

export async function tutupRecruitment(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const konfirmasi = formData.get("konfirmasi") === "on";
  if (!konfirmasi) gagal(competitionId, "gagal");
  const { supabase } = await ambilUser();

  // Fungsi database mengecek ketua dan status tim.
  const { error } = await supabase.rpc("tutup_recruitment", { p_team_id: teamId });
  if (error) {
    console.error("[tutup-recruitment] rpc gagal:", error.code, error.message);
    gagal(competitionId, "gagal");
  }
  redirect(`/lomba/${competitionId}?pesan=recruitment-ditutup`);
}

export async function keluarkanAnggota(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const userId = String(formData.get("user_id") ?? "");
  const { supabase } = await ambilUser();

  const { error } = await supabase.rpc("keluarkan_anggota", { p_team_id: teamId, p_user_id: userId });
  if (error) {
    console.error("[keluarkan-anggota] rpc gagal:", error.code, error.message);
    gagal(competitionId, "gagal");
  }
  redirect(`/lomba/${competitionId}?pesan=anggota-dikeluarkan`);
}

export async function bubarkanTim(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const konfirmasi = formData.get("konfirmasi") === "on";
  if (!konfirmasi) gagal(competitionId, "gagal");
  const { supabase } = await ambilUser();

  // RLS hanya mengizinkan ketua menghapus timnya sendiri (policy "ketua menghapus timnya").
  const { error, count } = await supabase
    .from("teams")
    .delete({ count: "exact" })
    .eq("id", teamId);
  if (error || count === 0) {
    console.error("[bubarkan-tim] delete gagal:", error?.code, error?.message, count);
    gagal(competitionId, "gagal");
  }
  // Redirect supaya pesan lama (misalnya "gagal" dari percobaan sebelumnya) tidak tertinggal di URL.
  redirect(`/lomba/${competitionId}?pesan=tim-dibubarkan`);
}

export async function tolakLamaran(competitionId: string, formData: FormData) {
  const id = String(formData.get("application_id") ?? "");
  const { supabase } = await ambilUser();

  const { error } = await supabase
    .from("team_applications")
    .update({ status: "ditolak" })
    .eq("id", id);
  if (error) {
    console.error("[tolak-lamaran] update gagal:", error.code, error.message);
    gagal(competitionId, "gagal");
  }
  revalidatePath(`/lomba/${competitionId}`);
}
