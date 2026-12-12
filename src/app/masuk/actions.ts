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
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { step: "email", error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: true },
  });
  if (error) {
    // Alasan asli dicatat di terminal untuk debugging; user hanya melihat pesan umum.
    console.error("[masuk] signInWithOtp gagal:", error.status, error.message);
    return { step: "email", error: "Kode belum bisa dikirim. Coba lagi sebentar." };
  }

  return { step: "kode", email: parsed.data };
}

export async function verifikasiKode(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = emailSchema.safeParse(formData.get("email"));
  const token = otpSchema.safeParse(formData.get("kode"));
  if (!email.success) return { step: "email", error: email.error.issues[0].message };
  if (!token.success) return { step: "kode", email: email.data, error: token.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: email.data, token: token.data, type: "email" });
  if (error) return { step: "kode", email: email.data, error: "Kode salah atau sudah kedaluwarsa." };

  redirect("/lomba");
}
