"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Eye, LogOut, Mail } from "lucide-react";
import { CATEGORIES, LEVELS } from "@/lib/constants";
import { keluar, simpanProfil, type ProfilState } from "./actions";
import { PilihBatch } from "@/components/pilih-batch";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const awal: ProfilState = {};
const MAKS_USERNAME = 30;
const MIN_USERNAME = 2;

const DESKRIPSI_LEVEL: Record<(typeof LEVELS)[number], string> = {
  Pemula: "Baru belajar dasar CTF dan ingin mulai berlatih bersama tim.",
  Menengah: "Sudah beberapa kali ikut CTF dan nyaman menyelesaikan tantangan secara mandiri.",
  Mahir: "Berpengalaman ikut kompetisi CTF dan fokus mendalam di kategori tertentu.",
};

function isLevelValid(nilai: string): nilai is (typeof LEVELS)[number] {
  return (LEVELS as readonly string[]).includes(nilai);
}

function PesanGalatField({ id, pesan }: { id: string; pesan?: string }) {
  if (!pesan) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm text-[#FF8FA3]">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{pesan}</span>
    </p>
  );
}

export default function FormLengkapi({ tahunIni, email }: { tahunIni: number; email: string }) {
  const [state, aksi, pending] = useActionState(simpanProfil, awal);
  const err = state.fieldErrors ?? {};
  // Setelah error, isian dari server dipakai lagi supaya tidak hilang.
  const v = state.nilai ?? { display_name: "", batch_year: "", level: "", categories: [] as string[] };

  // State terkontrol agar reset form otomatis React 19 setelah server action tidak menghapus isian pengguna.
  const [displayName, setDisplayName] = useState(v.display_name);
  const [selectedLevel, setSelectedLevel] = useState(v.level);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(v.categories);

  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const fieldErrors = state.fieldErrors;
    if (!fieldErrors || !formRef.current) return;

    if (fieldErrors.display_name) {
      formRef.current.querySelector<HTMLElement>("#display_name")?.focus();
    } else if (fieldErrors.batch_year) {
      formRef.current.querySelector<HTMLElement>("#batch_year")?.focus();
    } else if (fieldErrors.level) {
      formRef.current.querySelector<HTMLElement>('input[name="level"]')?.focus();
    } else if (fieldErrors.categories) {
      formRef.current.querySelector<HTMLElement>('input[name="categories"]')?.focus();
    }
  }, [state]);

  const toggleCategory = (kategori: string) => {
    setSelectedCategories((sebelumnya) =>
      sebelumnya.includes(kategori)
        ? sebelumnya.filter((item) => item !== kategori)
        : [...sebelumnya, kategori],
    );
  };

  const usernameTerpotongPendek = displayName.trim().length > 0 && displayName.trim().length < MIN_USERNAME;
  const levelAktifDeskripsi = isLevelValid(selectedLevel) ? DESKRIPSI_LEVEL[selectedLevel] : null;

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-5 px-4 py-8 sm:px-6 sm:py-10"
    >
      {/* Jangkar identitas Hivemate dan orientasi langkah onboarding. */}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Image
            src="/brand/logo-hivemate.png"
            alt=""
            width={28}
            height={28}
            className="size-7 shrink-0"
            priority
          />
          <span className="text-base font-semibold tracking-tight text-foreground">Hivemate</span>
        </div>
        <span className="text-xs font-medium text-muted-foreground">Langkah 2 dari 2 · Profil pemain</span>
      </header>

      <div className="animate-masuk flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-lg shadow-black/20 sm:p-8">
        {/* Indikator progres 2 langkah yang selaras dengan halaman /masuk. */}
        <nav aria-label="Langkah pendaftaran">
          <ol className="flex items-center gap-2 sm:gap-3">
            <li className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium sm:gap-2 sm:text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-[#4ADE80]/40 bg-[#4ADE80]/15 text-[#4ADE80]">
                <Check aria-hidden="true" className="size-3.5" />
                <span className="sr-only">Selesai: </span>
              </span>
              <span className="text-[#4ADE80]">1. Email BINUS</span>
            </li>

            <li aria-hidden="true" className="h-px min-w-2 flex-1 bg-[#818CE4]/60" />

            <li
              aria-current="step"
              className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium sm:gap-2 sm:text-sm"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground ring-2 ring-[#818CE4]/40">
                2
              </span>
              <span className="text-foreground">2. Profil pemain</span>
            </li>
          </ol>
        </nav>

        {/* Identitas akun aktif + jalan keluar yang diletakkan di luar <form> profil agar tidak bersarang. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-border/80 bg-secondary/60 px-3.5 py-1.5 text-xs">
          <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
            <Mail aria-hidden="true" className="size-3.5 shrink-0 text-[#818CE4]" />
            <p className="min-w-0 leading-snug">
              Masuk sebagai{" "}
              <span className="break-all font-medium text-foreground">{email || "akun BINUS"}</span>
            </p>
          </div>
          <form action={keluar} className="shrink-0">
            <TombolAksi
              teksPending="Keluar..."
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded text-xs font-medium text-[#818CE4] underline decoration-[#818CE4]/50 underline-offset-4 transition-colors hover:decoration-[#818CE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut aria-hidden="true" className="size-3.5" />
              <span>Keluar</span>
            </TombolAksi>
          </form>
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Lengkapi profil dulu.
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Isi sekitar satu menit supaya calon rekan tim mudah mengenalmu.
          </p>
        </div>

        {/* Pemberitahuan privasi dipisahkan sebagai callout tenang dengan ikon. */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/45 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground"
        >
          <Eye aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#818CE4]" />
          <p>
            <span className="font-medium text-foreground">Terlihat oleh pengguna BINUS yang masuk:</span>{" "}
            username, angkatan, level, kategori, dan email BINUS kamu.
          </p>
        </div>

        <form ref={formRef} action={aksi} className="flex flex-col gap-5" noValidate>
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-[#FF8FA3]" aria-hidden="true">
              *
            </span>{" "}
            Menandakan kolom wajib diisi.
          </p>

          <div className="flex flex-col gap-2">
            <Label htmlFor="display_name">
              Username{" "}
              <span className="text-[#FF8FA3]" aria-hidden="true">
                *
              </span>
              <span className="sr-only">(wajib diisi)</span>
            </Label>
            <Input
              id="display_name"
              name="display_name"
              maxLength={MAKS_USERNAME}
              required
              placeholder="mis. ken_pwn"
              autoComplete="nickname"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              aria-invalid={!!err.display_name}
              aria-describedby={err.display_name ? "hint-display_name err-display_name" : "hint-display_name"}
            />
            <div className="flex items-start justify-between gap-3 text-xs">
              <p
                id="hint-display_name"
                className={usernameTerpotongPendek ? "text-[#FBBF24]" : "text-muted-foreground"}
              >
                {usernameTerpotongPendek
                  ? `Minimal ${MIN_USERNAME} karakter.`
                  : "2–30 karakter, tampil di profil dan daftar tim."}
              </p>
              <span
                aria-live="polite"
                className={`shrink-0 tabular-nums ${
                  displayName.length >= MAKS_USERNAME ? "text-[#FBBF24]" : "text-muted-foreground"
                }`}
              >
                {displayName.length} / {MAKS_USERNAME}
              </span>
            </div>
            <PesanGalatField id="err-display_name" pesan={err.display_name} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="batch_year">
              Angkatan{" "}
              <span className="text-[#FF8FA3]" aria-hidden="true">
                *
              </span>
              <span className="sr-only">(wajib diisi)</span>
            </Label>
            <PilihBatch
              key={v.batch_year}
              id="batch_year"
              defaultValue={v.batch_year}
              invalid={!!err.batch_year}
              describedBy={err.batch_year ? "hint-batch_year err-batch_year" : "hint-batch_year"}
              tahunIni={tahunIni}
            />
            <p id="hint-batch_year" className="text-xs text-muted-foreground">
              Pilih kode binusian sesuai tahun masuk kamu.
            </p>
            <PesanGalatField id="err-batch_year" pesan={err.batch_year} />
          </div>

          <fieldset
            className="flex flex-col gap-2"
            aria-describedby={err.level ? "hint-level err-level" : "hint-level"}
          >
            <legend className="mb-1 text-sm font-medium text-foreground">
              Level{" "}
              <span className="text-[#FF8FA3]" aria-hidden="true">
                *
              </span>
              <span className="sr-only">(wajib diisi)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {LEVELS.map((l) => {
                const aktif = selectedLevel === l;
                return (
                  <label
                    key={l}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#818CE4]/80 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card ${
                      aktif
                        ? "border-[#818CE4] bg-[#1B267E] font-medium text-[#F5F3FF]"
                        : err.level
                          ? "border-[#FF8FA3]/60 bg-[#1C1C3A]/50 text-[#F5F3FF] hover:border-[#FF8FA3]"
                          : "border-[#6E6EA8] bg-[#1C1C3A]/50 text-[#F5F3FF] hover:border-[#A5A5D8]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="level"
                      value={l}
                      checked={aktif}
                      onChange={() => setSelectedLevel(l)}
                      required
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        aktif
                          ? "border-[#818CE4] bg-[#818CE4] text-[#0B0B1A]"
                          : "border-[#5C5C94] bg-transparent"
                      }`}
                    >
                      {aktif && <Check className="size-3 stroke-[3]" />}
                    </span>
                    <span>{l}</span>
                  </label>
                );
              })}
            </div>
            <p id="hint-level" aria-live="polite" className="text-xs leading-relaxed text-muted-foreground">
              {levelAktifDeskripsi ? (
                <>
                  <span className="font-medium text-foreground">{selectedLevel}:</span> {levelAktifDeskripsi}
                </>
              ) : (
                "Pilih level pengalaman CTF kamu untuk membantu pencocokan tim."
              )}
            </p>
            <PesanGalatField id="err-level" pesan={err.level} />
          </fieldset>

          <fieldset
            className="flex flex-col gap-2"
            aria-describedby={err.categories ? "hint-categories err-categories" : "hint-categories"}
          >
            <legend className="mb-1 w-full text-sm font-medium text-foreground">
              <span className="flex w-full items-center justify-between gap-2">
                <span>
                  Kategori{" "}
                  <span className="text-[#FF8FA3]" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only">(wajib diisi)</span>
                </span>
                <span
                  aria-live="polite"
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                    selectedCategories.length > 0
                      ? "border-[#818CE4]/60 bg-[#1B267E] text-[#F5F3FF]"
                      : "border-border bg-secondary text-muted-foreground"
                  }`}
                >
                  {selectedCategories.length} dipilih
                </span>
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const aktif = selectedCategories.includes(c);
                return (
                  <label
                    key={c}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#818CE4]/80 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card ${
                      aktif
                        ? "border-[#818CE4] bg-[#1B267E] font-medium text-[#F5F3FF]"
                        : err.categories
                          ? "border-[#FF8FA3]/60 bg-[#1C1C3A]/50 text-[#F5F3FF] hover:border-[#FF8FA3]"
                          : "border-[#6E6EA8] bg-[#1C1C3A]/50 text-[#F5F3FF] hover:border-[#A5A5D8]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="categories"
                      value={c}
                      checked={aktif}
                      onChange={() => toggleCategory(c)}
                      className="sr-only"
                      aria-invalid={!!err.categories}
                    />
                    <span
                      aria-hidden="true"
                      className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                        aktif
                          ? "border-[#818CE4] bg-[#818CE4] text-[#0B0B1A]"
                          : "border-[#5C5C94] bg-transparent"
                      }`}
                    >
                      {aktif && <Check className="size-3 stroke-[3]" />}
                    </span>
                    <span>{c}</span>
                  </label>
                );
              })}
            </div>
            <p id="hint-categories" className="text-xs leading-relaxed text-muted-foreground">
              Pilih minimal satu kategori CTF yang kamu minati atau kuasai.
            </p>
            <PesanGalatField id="err-categories" pesan={err.categories} />
          </fieldset>

          {state.error && <PesanAksi teks={state.error} />}

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Menyimpan..." : "Mulai cari tim"}
          </Button>
        </form>
      </div>
    </main>
  );
}
