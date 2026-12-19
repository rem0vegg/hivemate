"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent, type ClipboardEvent } from "react";
import { Check, ShieldCheck, Trophy, Users } from "lucide-react";
import { kirimKode, verifikasiKode, type ActionState } from "./actions";
import LogoInteraktif from "./logo-interaktif";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PesanAksi from "@/components/pesan-aksi";
import { GAYA } from "@/lib/gaya";

const awal: ActionState = { step: "email" };
const COOLDOWN_DETIK = 45;
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const KEUNGGULAN = [
  {
    ikon: ShieldCheck,
    judul: "Khusus mahasiswa BINUS",
    deskripsi: "Masuk cepat tanpa kata sandi menggunakan email @binus.ac.id.",
  },
  {
    ikon: Users,
    judul: "Cari atau buat tim (maks. 3 orang)",
    deskripsi: "Temukan rekan sesuai peran Web, Crypto, Pwn, Reverse, atau Forensics.",
  },
  {
    ikon: Trophy,
    judul: "Katalog lomba CTF terkurasi",
    deskripsi: "Pantau jadwal lomba aktif dan bentuk tim sebelum pendaftaran tutup.",
  },
] as const;

function validasiEmail(nilai: string): string | null {
  const bersih = nilai.trim().toLowerCase();
  if (!bersih) return "Masukkan email BINUS kamu.";
  if (!POLA_EMAIL.test(bersih)) return "Format email belum benar.";
  if (!bersih.endsWith("@binus.ac.id")) return "Gunakan email @binus.ac.id.";
  return null;
}

function bersihkanKode(mentah: string): string {
  return mentah.replace(/\D/g, "").slice(0, 6);
}

export default function MasukPage() {
  // Mengganti kunci memasang ulang form dari awal, jadi "Ganti email" kembali ke langkah email
  // dengan alamat sebelumnya sudah terisi dan semua galat lama hilang.
  const [kunci, setKunci] = useState(0);
  const [emailAwal, setEmailAwal] = useState("");

  return (
    <main id="main-content" className="min-h-screen bg-background md:grid md:grid-cols-2">
      {/* Kiri / atas: identitas produk + logo interaktif (ringkas di mobile agar form langsung terlihat). */}
      <section
        aria-label="Tentang Hivemate"
        className="flex items-center px-5 pt-6 pb-2 md:min-h-screen md:justify-center md:border-r md:border-border/60 md:bg-[radial-gradient(ellipse_at_top_left,rgba(31,43,143,0.18),transparent_60%)] md:px-10 md:py-12 lg:px-16"
      >
        <div className="mx-auto flex w-full max-w-md flex-row items-center gap-4 md:flex-col md:items-start md:gap-6">
          <div className="shrink-0 md:self-center">
            <LogoInteraktif />
          </div>

          <div className="flex flex-col gap-1 md:gap-3">
            <p className="text-xl font-semibold tracking-tight text-foreground md:text-3xl">Hivemate</p>
            <p className="text-xs leading-relaxed text-muted-foreground md:text-base">
              Platform cari tim Capture The Flag (CTF) untuk mahasiswa BINUS.
            </p>
          </div>

          <ul className="hidden w-full flex-col gap-4 border-t border-border/60 pt-6 md:flex">
            {KEUNGGULAN.map(({ ikon: Ikon, judul, deskripsi }) => (
              <li key={judul} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-[#818CE4]">
                  <Ikon aria-hidden="true" className="size-4" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium text-foreground">{judul}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{deskripsi}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Kanan / bawah: kartu form masuk dengan indikator 2 langkah. */}
      <section
        aria-label="Form masuk"
        className="flex flex-col justify-center px-4 py-5 sm:px-6 md:min-h-screen md:p-12"
      >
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

function IndikatorLangkah({ langkah }: { langkah: "email" | "kode" }) {
  const selesaiEmail = langkah === "kode";

  return (
    <nav aria-label="Langkah masuk" className="mb-6">
      <ol className="flex items-center gap-2.5 sm:gap-3">
        <li
          aria-current={langkah === "email" ? "step" : undefined}
          className="flex items-center gap-2 whitespace-nowrap text-xs font-medium sm:text-sm"
        >
          <span
            className={
              selesaiEmail
                ? "flex size-6 shrink-0 items-center justify-center rounded-full border border-[#4ADE80]/40 bg-[#4ADE80]/15 text-[#4ADE80]"
                : "flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground ring-2 ring-[#818CE4]/40"
            }
          >
            {selesaiEmail ? (
              <>
                <Check aria-hidden="true" className="size-3.5" />
                <span className="sr-only">Selesai: </span>
              </>
            ) : (
              "1"
            )}
          </span>
          <span className={selesaiEmail ? "text-[#4ADE80]" : "text-foreground"}>1. Email BINUS</span>
        </li>

        <li
          aria-hidden="true"
          className={`h-px min-w-4 flex-1 transition-colors ${selesaiEmail ? "bg-[#818CE4]/60" : "bg-border"}`}
        />

        <li
          aria-current={langkah === "kode" ? "step" : undefined}
          className="flex items-center gap-2 whitespace-nowrap text-xs font-medium sm:text-sm"
        >
          <span
            className={
              langkah === "kode"
                ? "flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground ring-2 ring-[#818CE4]/40"
                : "flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-xs font-semibold text-muted-foreground"
            }
          >
            2
          </span>
          <span className={langkah === "kode" ? "text-foreground" : "text-muted-foreground"}>
            2. Verifikasi kode
          </span>
        </li>
      </ol>
    </nav>
  );
}

function FormMasuk({ emailAwal, onGanti }: { emailAwal: string; onGanti: (email: string) => void }) {
  const [stateEmail, aksiEmail, pendingEmail] = useActionState(kirimKode, awal);
  const [emailInput, setEmailInput] = useState(emailAwal);
  const [clientEmailError, setClientEmailError] = useState<string | null>(null);
  const [sudahUbahEmail, setSudahUbahEmail] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const langkah = stateEmail.step;
  const emailTerkirim = stateEmail.email ?? "";
  const pesanGalatEmail = clientEmailError ?? (sudahUbahEmail ? undefined : stateEmail.error);

  const saatSubmitEmail = (e: FormEvent<HTMLFormElement>) => {
    const galat = validasiEmail(emailInput);
    if (galat) {
      e.preventDefault();
      setClientEmailError(galat);
      emailRef.current?.focus();
      return;
    }
    setClientEmailError(null);
    setSudahUbahEmail(false);
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-lg shadow-black/20 sm:p-8">
      <IndikatorLangkah langkah={langkah} />

      {/* Setiap pindah langkah, form masuk ulang: user tahu sistem sudah menerima email. */}
      <div key={langkah} className="animate-masuk flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {langkah === "email" ? "Masuk ke Hivemate" : "Masukkan kode verifikasi"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {langkah === "email" ? (
              "Kami kirim kode 6 digit ke email BINUS kamu. Akun dibuat otomatis kalau belum ada."
            ) : (
              <>
                Kode telah dikirim ke <span className="font-medium text-foreground break-all">{emailTerkirim}</span>.
              </>
            )}
          </p>
        </div>

        {langkah === "email" ? (
          <form action={aksiEmail} onSubmit={saatSubmitEmail} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email BINUS</Label>
              <Input
                ref={emailRef}
                id="email"
                name="email"
                type="email"
                placeholder="nama@binus.ac.id"
                required
                autoComplete="email"
                autoFocus
                value={emailInput}
                onChange={(e) => {
                  const nilai = e.target.value;
                  setEmailInput(nilai);
                  setSudahUbahEmail(true);
                  if (clientEmailError) {
                    setClientEmailError(nilai.trim() ? validasiEmail(nilai) : null);
                  }
                }}
                onBlur={() => {
                  if (emailInput.trim().length > 0) {
                    setClientEmailError(validasiEmail(emailInput));
                  }
                }}
                aria-invalid={Boolean(pesanGalatEmail)}
                aria-describedby={pesanGalatEmail ? "hint-email err-email" : "hint-email"}
              />
              <p id="hint-email" className="text-xs text-muted-foreground">
                Gunakan email mahasiswa BINUS (@binus.ac.id), contoh: nama@binus.ac.id.
              </p>
            </div>
            <PesanAksi id="err-email" teks={pesanGalatEmail} />
            <Button type="submit" disabled={pendingEmail} className="w-full">
              {pendingEmail ? "Mengirim kode..." : "Kirim kode"}
            </Button>
          </form>
        ) : (
          <LangkahKode email={emailTerkirim} onGanti={onGanti} />
        )}
      </div>
    </div>
  );
}

function LangkahKode({ email, onGanti }: { email: string; onGanti: (email: string) => void }) {
  const [stateKode, aksiKode, pendingKode] = useActionState(verifikasiKode, awal);
  const [kodeInput, setKodeInput] = useState("");
  const [clientKodeError, setClientKodeError] = useState<string | null>(null);
  const [sudahUbahKode, setSudahUbahKode] = useState(false);
  const [sisaDetik, setSisaDetik] = useState(COOLDOWN_DETIK);
  const [tampilkanInfoUlang, setTampilkanInfoUlang] = useState(false);
  const kodeRef = useRef<HTMLInputElement>(null);

  const [stateUlang, aksiUlang, pendingUlang] = useActionState(
    async (prev: ActionState, fd: FormData): Promise<ActionState> => {
      if (sisaDetik > 0) return prev;
      const hasil = await kirimKode(prev, fd);
      if (hasil.step === "kode") {
        setSisaDetik(COOLDOWN_DETIK);
        setClientKodeError(null);
        setSudahUbahKode(true);
        kodeRef.current?.focus();
      }
      setTampilkanInfoUlang(true);
      return hasil;
    },
    awal
  );

  const sedangCooldown = sisaDetik > 0;
  useEffect(() => {
    if (!sedangCooldown) return;
    const id = window.setInterval(() => {
      setSisaDetik((detik) => (detik > 1 ? detik - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [sedangCooldown]);

  const pesanGalatKode = clientKodeError ?? (sudahUbahKode ? undefined : stateKode.error);

  const saatTempelKode = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const bersih = bersihkanKode(e.clipboardData.getData("text"));
    setKodeInput(bersih);
    setSudahUbahKode(true);
    if (clientKodeError) {
      setClientKodeError(bersih.length === 6 ? null : "Kode harus 6 digit angka.");
    }
  };

  const saatSubmitKode = (e: FormEvent<HTMLFormElement>) => {
    setTampilkanInfoUlang(false);
    if (kodeInput.length !== 6) {
      e.preventDefault();
      setClientKodeError("Kode harus 6 digit angka.");
      kodeRef.current?.focus();
      return;
    }
    setClientKodeError(null);
    setSudahUbahKode(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <form action={aksiKode} onSubmit={saatSubmitKode} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="email" value={email} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="kode">Kode verifikasi</Label>
          <Input
            ref={kodeRef}
            id="kode"
            name="kode"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="000000"
            required
            autoComplete="one-time-code"
            autoFocus
            value={kodeInput}
            onChange={(e) => {
              const bersih = bersihkanKode(e.target.value);
              setKodeInput(bersih);
              setSudahUbahKode(true);
              if (clientKodeError && (bersih.length === 6 || bersih.length === 0)) {
                setClientKodeError(null);
              }
            }}
            onPaste={saatTempelKode}
            className="h-13 pl-[calc(0.75rem+0.4em)] text-center font-mono text-xl font-semibold tracking-[0.4em] placeholder:font-normal placeholder:text-placeholder/50"
            aria-invalid={Boolean(pesanGalatKode)}
            aria-describedby={pesanGalatKode ? "hint-kode err-kode" : "hint-kode"}
          />
          <p id="hint-kode" className="text-xs text-muted-foreground">
            Hanya angka 6 digit. Kamu bisa langsung tempel (paste) kode dari email.
          </p>
        </div>
        <PesanAksi id="err-kode" teks={pesanGalatKode} />
        <Button type="submit" disabled={pendingKode} className="w-full">
          {pendingKode ? "Memeriksa..." : "Masuk"}
        </Button>
      </form>

      {/* Jalan keluar: kode tidak datang atau email salah ketik. */}
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">Kode belum datang? Cek folder spam, atau minta kode baru.</p>
        <div className="flex flex-wrap items-center gap-x-5">
          <form action={aksiUlang}>
            <input type="hidden" name="email" value={email} />
            <button
              type="submit"
              disabled={pendingUlang || sedangCooldown}
              className={`${GAYA.tautan} tabular-nums`}
            >
              {pendingUlang
                ? "Mengirim ulang..."
                : sedangCooldown
                  ? `Kirim ulang dalam ${sisaDetik} detik`
                  : "Kirim ulang kode"}
            </button>
          </form>
          <button type="button" onClick={() => onGanti(email)} className={GAYA.tautan}>
            Ganti email
          </button>
        </div>
        {tampilkanInfoUlang &&
          stateUlang !== awal &&
          (stateUlang.step === "kode" ? (
            <PesanAksi teks="Kode baru dikirim. Pakai kode yang terbaru." sukses />
          ) : (
            <PesanAksi teks={stateUlang.error} />
          ))}
      </div>
    </div>
  );
}
