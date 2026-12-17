"use client";

import { useActionState, useState } from "react";
import { kirimKode, verifikasiKode, type ActionState } from "./actions";
import LogoInteraktif from "./logo-interaktif";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const awal: ActionState = { step: "email" };

const TAUTAN = "inline-flex h-11 items-center text-sm text-[#818CE4] underline-offset-4 hover:underline disabled:opacity-60";

export default function MasukPage() {
  // Mengganti kunci memasang ulang form dari awal, jadi "Ganti email" kembali ke langkah email
  // dengan alamat sebelumnya sudah terisi dan semua galat lama hilang.
  const [kunci, setKunci] = useState(0);
  const [emailAwal, setEmailAwal] = useState("");

  return (
    <main className="min-h-screen md:grid md:grid-cols-2">
      {/* Kiri: logo interaktif (motion.dev). */}
      <section className="flex items-center justify-center md:min-h-screen">
        <LogoInteraktif />
      </section>

      {/* Kanan: form login. Satu aksi utama per langkah, label eksplisit, pesan status terlihat. */}
      <section className="flex flex-col justify-center gap-6 p-6 md:p-12">
        <FormMasuk
          key={kunci}
          emailAwal={emailAwal}
          onGanti={(e) => {
            setEmailAwal(e);
            setKunci((k) => k + 1);
          }}
        />
      </section>
    </main>
  );
}

function FormMasuk({ emailAwal, onGanti }: { emailAwal: string; onGanti: (email: string) => void }) {
  const [stateEmail, aksiEmail, pendingEmail] = useActionState(kirimKode, awal);
  const [stateKode, aksiKode, pendingKode] = useActionState(verifikasiKode, awal);
  const [stateUlang, aksiUlang, pendingUlang] = useActionState(kirimKode, awal);
  const state = stateKode.step === "kode" && stateKode.error ? stateKode : stateEmail.step === "kode" ? stateEmail : stateKode;
  const langkah = state.step;
  const email = state.email ?? "";

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#F5F3FF]">Masuk</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">
          {langkah === "email"
            ? "Pakai email BINUS kamu. Kami kirim kode 6 digit ke email itu. Akun dibuat otomatis kalau belum ada."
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
                // Email yang sudah diketik dipertahankan saat galat, supaya tidak perlu mengetik ulang.
                defaultValue={stateEmail.email ?? emailAwal}
                aria-invalid={!!stateEmail.error}
                aria-describedby={stateEmail.error ? "err-email" : undefined}
              />
            </div>
            {stateEmail.error && (
              <p id="err-email" role="alert" className="text-sm text-[#FF8FA3]">
                {stateEmail.error}
              </p>
            )}
            <Button type="submit" disabled={pendingEmail} className="h-11 bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]">
              {pendingEmail ? "Mengirim kode..." : "Kirim kode"}
            </Button>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <form action={aksiKode} className="flex flex-col gap-4">
              <input type="hidden" name="email" value={email} />
              <div className="flex flex-col gap-2">
                <Label htmlFor="kode">Kode verifikasi</Label>
                <Input
                  id="kode"
                  name="kode"
                  inputMode="numeric"
                  placeholder="6 digit"
                  required
                  autoComplete="one-time-code"
                  autoFocus
                  aria-invalid={!!stateKode.error}
                  aria-describedby={stateKode.error ? "err-kode" : undefined}
                />
              </div>
              {stateKode.error && (
                <p id="err-kode" role="alert" className="text-sm text-[#FF8FA3]">
                  {stateKode.error}
                </p>
              )}
              <Button type="submit" disabled={pendingKode} className="h-11 bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]">
                {pendingKode ? "Memeriksa..." : "Masuk"}
              </Button>
            </form>

            {/* Jalan keluar: kode tidak datang atau email salah ketik. */}
            <div className="flex flex-col gap-1 border-t border-[#353566] pt-4">
              <p className="text-sm text-[#B8B5D9]">Kode belum datang? Cek folder spam, atau minta kode baru.</p>
              <div className="flex flex-wrap gap-x-5">
                <form action={aksiUlang}>
                  <input type="hidden" name="email" value={email} />
                  <button type="submit" disabled={pendingUlang} className={TAUTAN}>
                    {pendingUlang ? "Mengirim..." : "Kirim ulang kode"}
                  </button>
                </form>
                <button type="button" onClick={() => onGanti(email)} className={TAUTAN}>
                  Ganti email
                </button>
              </div>
              {stateUlang !== awal &&
                (stateUlang.step === "kode" ? (
                  <p role="status" className="text-sm text-[#4ADE80]">Kode baru dikirim. Pakai kode yang terbaru.</p>
                ) : (
                  stateUlang.error && <p role="alert" className="text-sm text-[#FF8FA3]">{stateUlang.error}</p>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
