"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const hariIni = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

const schema = z
  .object({
    name: z.string().trim().min(3, "Nama lomba minimal 3 karakter.").max(80, "Nama lomba maksimal 80 karakter."),
    organizer: z.string().trim().min(2, "Penyelenggara minimal 2 karakter.").max(80, "Penyelenggara maksimal 80 karakter."),
    event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal acara belum valid."),
    register_deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Deadline pendaftaran belum valid."),
    // Link wajib dan hanya https. Penyimpanan ke kolom usulan menunggu migrasi (lihat catatan).
    postingan_resmi: z
      .string()
      .trim()
      .min(1, "Link postingan lomba wajib diisi.")
      .max(300, "Link postingan maksimal 300 karakter.")
      .refine((v) => {
        try {
          return new URL(v).protocol === "https:";
        } catch {
          return false;
        }
      }, "Link postingan harus diawali https://."),
  })
  .refine((d) => d.register_deadline <= d.event_date, {
    message: "Deadline pendaftaran tidak boleh melewati tanggal acara.",
    path: ["register_deadline"],
  })
  .refine((d) => d.event_date >= hariIni(), {
    message: "Lomba yang sudah lewat tanggalnya tidak bisa diusulkan.",
    path: ["event_date"],
  });

export type UsulanState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  // Jika nama mirip sudah ada, pengguna diarahkan ke lomba itu.
  lombaMirip?: { id: string; name: string };
};

export async function ajukanUsulan(_prev: UsulanState, formData: FormData): Promise<UsulanState> {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    organizer: formData.get("organizer"),
    event_date: formData.get("event_date"),
    register_deadline: formData.get("register_deadline"),
    postingan_resmi: formData.get("postingan_resmi") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Periksa lagi isian kamu.", fieldErrors };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Cek duplikat sebelum kirim: nama yang mirip sudah ada di katalog.
  const { data: mirip } = await supabase
    .from("competitions")
    .select("id, name")
    .ilike("name", `%${parsed.data.name}%`)
    .limit(1)
    .maybeSingle();
  if (mirip) {
    return { error: "Lomba dengan nama mirip sudah ada.", lombaMirip: mirip };
  }

  const { error } = await supabase.from("competition_proposals").insert({
    user_id: user.id,
    name: parsed.data.name,
    organizer: parsed.data.organizer,
    event_date: parsed.data.event_date,
    register_deadline: parsed.data.register_deadline,
    prize_pool: null,
  });
  if (error) {
    console.error("[usulan] insert gagal:", error.code, error.message);
    return { error: "Usulan belum bisa dikirim. Pastikan kamu belum mencapai batas 3 usulan bulan ini." };
  }

  revalidatePath("/usulan");
  redirect("/usulan?terkirim=1");
}

export async function batalkanUsulan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("competition_proposals")
    .update({ status: "dibatalkan" })
    .eq("id", id);
  if (error) console.error("[usulan] batal gagal:", error.code, error.message);
  revalidatePath("/usulan");
}
