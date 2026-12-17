"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format email belum benar.")
  .refine((v) => v.endsWith("@binus.ac.id"), "Gunakan email @binus.ac.id.");

const otpSchema = z.string().trim().regex(/^\d{6}$/, "Kode harus 6 digit angka.");

export type ActionState = { error?: string; email?: string; step: "email" | "kode" };

export async function kirimKode(_prev: ActionState, formData: FormData): Promise<ActionState> {
  // Email mentah ikut dikembalikan saat galat, supaya form tidak kosong.
  const mentah = String(formData.get("email") ?? "");
  const parsed = emailSchema.safeParse(mentah);
  if (!parsed.success) return { step: "email", email: mentah, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: true },
  });
  if (error) {
    // Alasan asli dicatat di terminal untuk debugging; user hanya melihat pesan umum.
    console.error("[masuk] signInWithOtp gagal:", error.status, error.message);
    // 429 = terlalu sering meminta kode.
    const pesan = error.status === 429
      ? "Terlalu sering meminta kode. Tunggu sebentar, lalu coba lagi."
      : "Kode belum bisa dikirim. Coba lagi, dan pastikan alamat email benar.";
    return { step: "email", email: parsed.data, error: pesan };
  }

  return { step: "kode", email: parsed.data };
}

export async function verifikasiKode(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = emailSchema.safeParse(formData.get("email"));
  // Spasi dan tanda hubung dibuang, jadi kode yang ditempel seperti "123 456" tetap diterima.
  const token = otpSchema.safeParse(String(formData.get("kode") ?? "").replace(/\D/g, ""));
  if (!email.success) return { step: "email", error: email.error.issues[0].message };
  if (!token.success) return { step: "kode", email: email.data, error: token.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: email.data, token: token.data, type: "email" });
  if (error) return { step: "kode", email: email.data, error: "Kode salah atau sudah kedaluwarsa. Minta kode baru di bawah." };

  redirect("/lomba");
}
