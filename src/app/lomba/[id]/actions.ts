"use server";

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

// Semua aksi berakhir dengan redirect ke halaman lomba membawa kode pesan. Teksnya ada di page.tsx,
// jadi tidak ada teks bebas dari database yang masuk ke URL.
function selesai(competitionId: string, kode: string): never {
  redirect(`/lomba/${competitionId}?pesan=${kode}`);
}

// Pesan dari fungsi database dipetakan ke kode, bukan ditampilkan apa adanya.
const KODE_DB: [string, string][] = [
  ["lamaran tidak aktif", "lamaran-tidak-aktif"],
  ["pendaftaran sudah ditutup", "tutup"],
  ["tim sudah penuh", "tim-penuh"],
  ["tim tidak menerima", "tim-tutup"],
  ["ditangguhkan", "tim-ditangguhkan"],
  ["hanya ketua", "bukan-ketua"],
  ["ketua tidak bisa dikeluarkan", "ketua-tetap"],
  ["ketua tidak bisa keluar", "ketua-tidak-keluar"],
  ["bukan anggota", "bukan-anggota"],
  ["anggota tidak ditemukan", "anggota-hilang"],
  ["tim tidak ditemukan", "tim-hilang"],
  ["lowongan hanya bisa dibuka", "lowongan-sudah-buka"],
  ["recruitment tidak bisa ditutup", "recruitment-status"],
];

function kodeDb(message: string | undefined): string {
  const m = (message ?? "").toLowerCase();
  return KODE_DB.find(([kunci]) => m.includes(kunci))?.[1] ?? "gagal";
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
  if (!lomba || keadaanLomba(lomba) !== "tayang") selesai(competitionId, "tutup");

  // Satu pemain satu posisi per lomba: yang sudah jadi ketua atau anggota tim tidak bisa melamar lagi.
  const { data: tergabung } = await supabase
    .from("team_members")
    .select("team_id, teams!inner(competition_id)")
    .eq("user_id", user.id)
    .eq("teams.competition_id", competitionId)
    .limit(1);
  if (tergabung && tergabung.length > 0) selesai(competitionId, "sudah-punya-tim");

  const { error } = await supabase
    .from("team_applications")
    .insert({ team_id: teamId, competition_id: competitionId, user_id: user.id });

  if (error) {
    console.error("[lamar] insert gagal:", error.code, error.message);
    // 23505 = unique violation: sudah punya lamaran aktif. 42501 = ditolak RLS: aturan lomba dilanggar.
    selesai(
      competitionId,
      error.code === "23505" ? "sudah-aktif" : error.code === "42501" ? "tidak-bisa-melamar" : "gagal",
    );
  }
  selesai(competitionId, "lamaran-terkirim");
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
  if (error) {
    console.error("[batal-lamar] update gagal:", error.code, error.message);
    selesai(competitionId, "gagal");
  }
  // Tidak ada baris yang berubah: lamaran sudah diputuskan ketua atau sudah dibatalkan.
  if (count === 0) selesai(competitionId, "lamaran-tidak-aktif");
  selesai(competitionId, "lamaran-dibatalkan");
}

export async function terimaLamaran(competitionId: string, formData: FormData) {
  const id = String(formData.get("application_id") ?? "");
  const { supabase } = await ambilUser();

  const { error } = await supabase.rpc("terima_lamaran", { p_application_id: id });
  if (error) {
    console.error("[terima-lamaran] rpc gagal:", error.code, error.message);
    selesai(competitionId, kodeDb(error.message));
  }
  selesai(competitionId, "lamaran-diterima");
}

export async function tolakLamaran(competitionId: string, formData: FormData) {
  const id = String(formData.get("application_id") ?? "");
  const { supabase } = await ambilUser();

  const { error, count } = await supabase
    .from("team_applications")
    .update({ status: "ditolak" }, { count: "exact" })
    .eq("id", id)
    .eq("status", "menunggu");
  if (error) {
    console.error("[tolak-lamaran] update gagal:", error.code, error.message);
    selesai(competitionId, "gagal");
  }
  if (count === 0) selesai(competitionId, "lamaran-tidak-aktif");
  selesai(competitionId, "lamaran-ditolak");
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
    selesai(competitionId, error.code === "23505" ? "sudah-lapor" : "gagal");
  }
  selesai(competitionId, "laporan-terkirim");
}

const ubahSchema = z.object({
  name: z.string().trim().min(2, "Nama tim 2–40 karakter.").max(40, "Nama tim 2–40 karakter."),
  link_kontak: z
    .string()
    .trim()
    .max(300, "Link kontak maksimal 300 karakter.")
    .refine((v) => {
      if (v === "") return true;
      try {
        return new URL(v).protocol === "https:";
      } catch {
        return false;
      }
    }, "Link kontak harus diawali https://."),
  // Satu sampai lima kategori, sama dengan buat tim dan profil.
  categories: z
    .array(z.enum(["Binary Exploitation", "Cryptography", "Digital Forensics", "Web Exploitation", "Miscellaneous"]))
    .min(1, "Pilih minimal satu kategori.")
    .max(5, "Pilih paling banyak lima kategori."),
  // Jumlah anggota yang masih dicari. Slot total dihitung dari anggota yang sudah ada.
  cari: z.coerce.number().int().min(0, "Pilihan jumlah anggota belum valid.").max(2, "Pilihan jumlah anggota belum valid."),
});

export type UbahTimState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  // Isian dikembalikan supaya form tidak kosong setelah galat.
  nilai?: { name: string; link_kontak: string; categories: string[]; cari: string };
};

// Pesan fungsi database untuk ubah tim, ditulis ulang dalam bahasa pengguna.
const TEKS_UBAH: [string, string][] = [
  ["hanya ketua", "Hanya ketua tim yang bisa mengubah tim."],
  ["ditangguhkan", "Tim sedang ditangguhkan admin, jadi tidak bisa diubah."],
  ["pendaftaran sudah ditutup", "Pendaftaran lomba sudah ditutup, jadi tim tidak bisa diubah."],
  ["slot tidak boleh kurang", "Jumlah slot tidak boleh kurang dari anggota saat ini."],
  ["slot tim harus", "Tim harus berisi 2 atau 3 orang."],
  ["nama tim", "Nama tim 2–40 karakter."],
  ["link kontak", "Link kontak harus diawali https://."],
  ["kategori", "Pilih 1 sampai 5 kategori yang valid."],
];

export async function ubahTim(competitionId: string, _prev: UbahTimState, formData: FormData): Promise<UbahTimState> {
  const teamId = String(formData.get("team_id") ?? "");
  const mentah = {
    name: String(formData.get("name") ?? ""),
    link_kontak: String(formData.get("link_kontak") ?? ""),
    categories: ambilKategori(formData),
    cari: String(formData.get("cari") ?? ""),
  };
  const parsed = ubahSchema.safeParse(mentah);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Periksa lagi isian kamu.", fieldErrors, nilai: mentah };
  }
  const { supabase } = await ambilUser();

  // Slot total = anggota yang sudah masuk + yang masih dicari. Dihitung ulang di server, bukan dari form.
  const { count, error: errHitung } = await supabase
    .from("team_members")
    .select("user_id", { count: "exact", head: true })
    .eq("team_id", teamId);
  if (errHitung || count === null) {
    return { error: "Perubahan belum tersimpan. Muat ulang halaman, lalu coba lagi.", nilai: mentah };
  }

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
    const m = (error.message ?? "").toLowerCase();
    const teks = TEKS_UBAH.find(([kunci]) => m.includes(kunci))?.[1];
    return { error: teks ?? "Perubahan belum tersimpan. Muat ulang halaman, lalu coba lagi.", nilai: mentah };
  }
  selesai(competitionId, "tim-diubah");
}

export async function bukaLowongan(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const { supabase } = await ambilUser();

  // Fungsi database mengecek ketua, status ditutup, dan deadline pendaftaran.
  const { error } = await supabase.rpc("buka_lowongan", { p_team_id: teamId });
  if (error) {
    console.error("[buka-lowongan] rpc gagal:", error.code, error.message);
    selesai(competitionId, kodeDb(error.message));
  }
  selesai(competitionId, "lowongan-dibuka");
}

export async function tutupRecruitment(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const konfirmasi = formData.get("konfirmasi") === "on";
  if (!konfirmasi) selesai(competitionId, "belum-konfirmasi");
  const { supabase } = await ambilUser();

  // Fungsi database mengecek ketua dan status tim.
  const { error } = await supabase.rpc("tutup_recruitment", { p_team_id: teamId });
  if (error) {
    console.error("[tutup-recruitment] rpc gagal:", error.code, error.message);
    selesai(competitionId, kodeDb(error.message));
  }
  selesai(competitionId, "recruitment-ditutup");
}

export async function keluarkanAnggota(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const userId = String(formData.get("user_id") ?? "");
  const { supabase } = await ambilUser();

  const { error } = await supabase.rpc("keluarkan_anggota", { p_team_id: teamId, p_user_id: userId });
  if (error) {
    console.error("[keluarkan-anggota] rpc gagal:", error.code, error.message);
    selesai(competitionId, kodeDb(error.message));
  }
  selesai(competitionId, "anggota-dikeluarkan");
}

// Anggota keluar sendiri. Dulu hanya ketua yang bisa mengeluarkan, sehingga anggota tidak punya jalan keluar.
export async function keluarTim(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const { supabase } = await ambilUser();

  const { error } = await supabase.rpc("keluar_tim", { p_team_id: teamId });
  if (error) {
    console.error("[keluar-tim] rpc gagal:", error.code, error.message);
    selesai(competitionId, kodeDb(error.message));
  }
  selesai(competitionId, "keluar-tim");
}

export async function bubarkanTim(competitionId: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const konfirmasi = formData.get("konfirmasi") === "on";
  if (!konfirmasi) selesai(competitionId, "belum-konfirmasi");
  const { supabase } = await ambilUser();

  // RLS hanya mengizinkan ketua menghapus timnya sendiri (policy "ketua menghapus timnya").
  const { error, count } = await supabase
    .from("teams")
    .delete({ count: "exact" })
    .eq("id", teamId);
  if (error || count === 0) {
    console.error("[bubarkan-tim] delete gagal:", error?.code, error?.message, count);
    selesai(competitionId, "gagal");
  }
  // Redirect supaya pesan lama (misalnya "gagal" dari percobaan sebelumnya) tidak tertinggal di URL.
  selesai(competitionId, "tim-dibubarkan");
}
