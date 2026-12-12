"use client";

import { useActionState } from "react";
import { kirimKode, verifikasiKode, type ActionState } from "./actions";
import LogoInteraktif from "./logo-interaktif";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const awal: ActionState = { step: "email" };

export default function MasukPage() {
  const [stateEmail, aksiEmail, pendingEmail] = useActionState(kirimKode, awal);
  const [stateKode, aksiKode, pendingKode] = useActionState(verifikasiKode, awal);
  const state = stateKode.step === "kode" && stateKode.error ? stateKode : stateEmail.step === "kode" ? stateEmail : stateKode;
  const langkah = state.step;
  const email = state.email ?? "";

  return (
    <main className="min-h-screen md:grid md:grid-cols-2">
      {/* Kiri: logo interaktif (motion.dev). */}
      <section className="flex items-center justify-center md:min-h-screen">
        <LogoInteraktif />
      </section>

      {/* Kanan: form login. Satu aksi utama per langkah, label eksplisit, pesan status terlihat. */}
      <section className="flex flex-col justify-center gap-6 p-6 md:p-12">
        <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold text-[#F5F3FF]">Masuk</h1>
            <p className="mt-2 text-sm text-[#B8B5D9]">
              {langkah === "email"
                ? "Pakai email BINUS kamu. Kami kirim kode 6 digit ke email itu."
                : <>Masukkan kode yang dikirim ke <span className="text-[#F5F3FF]">{email}</span>.</>}
            </p>
          </div>

          {/* Setiap pindah langkah, form masuk ulang: user tahu sistem sudah menerima email. */}
          <div key={langkah} className="animate-masuk">
          {langkah === "email" ? (
            <form action={aksiEmail} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email BINUS</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="nama@binus.ac.id"
                  required
                  autoComplete="email"
                  autoFocus
                />
              </div>
              {stateEmail.error && (
                <p role="alert" className="text-sm text-[#FF8FA3]">
                  {stateEmail.error}
                </p>
              )}
              <Button type="submit" disabled={pendingEmail} className="h-11 bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]">
                {pendingEmail ? "Mengirim kode..." : "Kirim kode"}
              </Button>
            </form>
          ) : (
            <form action={aksiKode} className="flex flex-col gap-4">
              <input type="hidden" name="email" value={email} />
              <div className="flex flex-col gap-2">
                <Label htmlFor="kode">Kode verifikasi</Label>
                <Input
                  id="kode"
                  name="kode"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6 digit"
                  required
                  autoComplete="one-time-code"
                  autoFocus
                />
              </div>
              {stateKode.error && (
                <p role="alert" className="text-sm text-[#FF8FA3]">
                  {stateKode.error}
                </p>
              )}
              <Button type="submit" disabled={pendingKode} className="h-11 bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]">
                {pendingKode ? "Memeriksa..." : "Masuk"}
              </Button>
            </form>
          )}
          </div>
        </div>
      </section>
    </main>
  );
}
