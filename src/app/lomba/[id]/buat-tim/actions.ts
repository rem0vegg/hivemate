"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES } from "@/lib/constants";
import { keadaanLomba } from "@/lib/lomba";
import { ambilKategori } from "@/lib/kategori";

const schema = z.object({
  name: z.string().trim().min(2, "Nama tim minimal 2 karakter.").max(40, "Nama tim maksimal 40 karakter."),
  categories: z
    .array(z.enum(CATEGORIES, { message: "Pilih kategori yang valid." }))
    .min(1, "Pilih minimal satu kategori.")
    .max(5, "Pilih paling banyak lima kategori."),
  // Anggota yang dicari selain ketua. Slot total = ketua + yang dicari, jadi 2 sampai 3 orang.
  cari: z.coerce.number().int().min(1, "Pilih minimal 1 anggota yang dicari.").max(2, "Tim maksimal 3 orang termasuk ketua."),
  // Opsional. Kosong disimpan sebagai null. Yang diterima hanya https.
  link_kontak: z
    .string()
    .trim()
    .max(300, "Link kontak maksimal 300 karakter.")
    .refine((v) => v === "" || v.startsWith("https://"), "Link kontak harus diawali https://.")
    .refine((v) => {
      if (v === "") return true;
      try {
        return new URL(v).protocol === "https:";
      } catch {
        return false;
      }
    }, "Link kontak tidak valid."),
});

export type BuatTimState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  // Isian dikembalikan saat validasi gagal supaya tidak hilang.
  nilai?: { name: string; cari: string; link_kontak: string; categories: string[] };
};

export async function buatTim(competitionId: string, _prev: BuatTimState, formData: FormData): Promise<BuatTimState> {
  const nilai = {
    name: String(formData.get("name") ?? ""),
    categories: ambilKategori(formData),
    cari: String(formData.get("cari") ?? ""),
    link_kontak: String(formData.get("link_kontak") ?? ""),
  };
  const parsed = schema.safeParse({
    name: formData.get("name"),
    categories: nilai.categories,
    cari: formData.get("cari"),
    link_kontak: formData.get("link_kontak") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Periksa lagi isian kamu.", fieldErrors, nilai };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Cek keadaan lomba di server, karena form bisa dikirim langsung tanpa lewat tombol.
  const { data: lomba } = await supabase
    .from("competitions")
    .select("status, event_date, register_deadline")
    .eq("id", competitionId)
    .maybeSingle();
  if (!lomba || keadaanLomba(lomba) !== "tayang") {
    return { error: "Pendaftaran untuk lomba ini sudah ditutup.", nilai };
  }

  // Satu pemain satu posisi per lomba: anggota tim lain atau pelamar yang menunggu tidak bisa membuat tim.
  const [{ data: tergabung }, { data: lamaranAktif }] = await Promise.all([
    supabase
      .from("team_members")
      .select("team_id, teams!inner(competition_id)")
      .eq("user_id", user.id)
      .eq("teams.competition_id", competitionId)
      .limit(1),
    supabase
      .from("team_applications")
      .select("id")
      .eq("competition_id", competitionId)
      .eq("user_id", user.id)
      .eq("status", "menunggu")
      .limit(1),
  ]);
  if (tergabung && tergabung.length > 0) {
    return { error: "Kamu sudah tergabung di sebuah tim di lomba ini. Keluar dari tim itu dulu kalau mau membuat tim baru.", nilai };
  }
  if (lamaranAktif && lamaranAktif.length > 0) {
    return { error: "Kamu masih punya lamaran yang menunggu di lomba ini. Batalkan lamaran itu dulu kalau mau membuat tim baru.", nilai };
  }

  const { data: team, error: errTeam } = await supabase
    .from("teams")
    .insert({
      competition_id: competitionId,
      leader_id: user.id,
      name: parsed.data.name,
      categories: parsed.data.categories,
      slot_total: parsed.data.cari + 1,
      link_kontak_tim: parsed.data.link_kontak || null,
    })
    .select("id")
    .single();

  if (errTeam || !team) {
    // Kode 23505 = unique violation: user sudah jadi ketua di lomba ini.
    if (errTeam?.code === "23505") return { error: "Kamu sudah menjadi ketua tim di lomba ini.", nilai };
    // 42501 = ditolak RLS: kamu sudah punya posisi di lomba ini atau pendaftaran sudah ditutup.
    if (errTeam?.code === "42501") {
      return { error: "Tim tidak bisa dibuat. Kamu mungkin sudah punya tim atau lamaran aktif di lomba ini, atau pendaftaran sudah ditutup.", nilai };
    }
    console.error("[buat-tim] insert team gagal:", errTeam?.code, errTeam?.message);
    return { error: "Tim belum bisa dibuat. Coba lagi sebentar.", nilai };
  }

  const { error: errMember } = await supabase
    .from("team_members")
    .insert({ team_id: team.id, user_id: user.id, role: "ketua" });

  if (errMember) {
    // Batalkan tim supaya tidak ada tim tanpa ketua.
    await supabase.from("teams").delete().eq("id", team.id);
    console.error("[buat-tim] insert ketua gagal:", errMember.code, errMember.message);
    return { error: "Tim belum bisa dibuat. Coba lagi sebentar.", nilai };
  }

  redirect(`/lomba/${competitionId}?pesan=tim-dibuat`);
}
