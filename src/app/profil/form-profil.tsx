"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, RotateCcw } from "lucide-react";
import { simpanProfil, type ProfilState } from "./lengkapi/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIES, LEVELS } from "@/lib/constants";
import { PilihBatch } from "@/components/pilih-batch";
import LencanaStatus from "@/components/lencana-status";
import PesanAksi from "@/components/pesan-aksi";

export type NilaiProfil = {
  display_name: string;
  batch_year: number;
  level: string;
  categories: string[];
};

const awal: ProfilState = {};
const MIN_USERNAME = 2;
const MAKS_USERNAME = 30;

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
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{pesan}</span>
    </p>
  );
}

export default function FormProfil({ nilai, tahunIni }: { nilai: NilaiProfil; tahunIni: number }) {
  const [state, aksi, pending] = useActionState(simpanProfil, awal);
  const err = state.fieldErrors ?? {};
  // Setelah error, isian dari server dipakai; sebelum itu, nilai profil yang tersimpan.
  const v = state.nilai ?? {
    display_name: nilai.display_name,
    batch_year: String(nilai.batch_year),
    level: nilai.level,
    categories: nilai.categories,
  };

  const [displayName, setDisplayName] = useState(v.display_name);
  const [batchYear, setBatchYear] = useState(v.batch_year);
  const [selectedLevel, setSelectedLevel] = useState(v.level);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(v.categories);
  const [resetKey, setResetKey] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    // Sinkronkan nilai dropdown uncontrolled setelah server validation error agar pilihan pengguna tidak hilang.
    if (state.nilai) {
      const selectBatch = form.querySelector<HTMLSelectElement>("#batch_year");
      if (selectBatch && selectBatch.value !== state.nilai.batch_year) {
        selectBatch.value = state.nilai.batch_year;
      }
    }

    const fieldErrors = state.fieldErrors;
    if (!fieldErrors) return;

    if (fieldErrors.display_name) {
      form.querySelector<HTMLElement>("#display_name")?.focus();
    } else if (fieldErrors.batch_year) {
      form.querySelector<HTMLElement>("#batch_year")?.focus();
    } else if (fieldErrors.level) {
      form.querySelector<HTMLElement>('input[name="level"]')?.focus();
    } else if (fieldErrors.categories) {
      form.querySelector<HTMLElement>('input[name="categories"]')?.focus();
    }
  }, [state]);

  const toggleCategory = (kategori: string) => {
    setSelectedCategories((sebelumnya) =>
      sebelumnya.includes(kategori)
        ? sebelumnya.filter((item) => item !== kategori)
        : [...sebelumnya, kategori],
    );
  };

  const kategoriSama =
    selectedCategories.length === nilai.categories.length &&
    selectedCategories.every((c) => nilai.categories.includes(c));
  const adaPerubahan =
    displayName !== nilai.display_name ||
    batchYear !== String(nilai.batch_year) ||
    selectedLevel !== nilai.level ||
    !kategoriSama;

  const resetPerubahan = () => {
    setDisplayName(nilai.display_name);
    setBatchYear(String(nilai.batch_year));
    setSelectedLevel(nilai.level);
    setSelectedCategories(nilai.categories);
    setResetKey((k) => k + 1);
  };

  const usernameTerlaluPendek = displayName.trim().length > 0 && displayName.trim().length < MIN_USERNAME;
  const levelAktifDeskripsi = isLevelValid(selectedLevel) ? DESKRIPSI_LEVEL[selectedLevel] : null;

  return (
    <section
      aria-labelledby="heading-detail-profil"
      className="rounded-2xl border border-border bg-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 id="heading-detail-profil" className="text-lg font-semibold text-foreground">
            Detail profil
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Informasi ini tampil di profil publik dan daftar tim.
          </p>
        </div>
        <div aria-live="polite" className="shrink-0">
          {adaPerubahan && <LencanaStatus jenis="peringatan">Perubahan belum disimpan</LencanaStatus>}
        </div>
      </div>

      <form ref={formRef} action={aksi} className="mt-5 flex flex-col gap-5" noValidate>
        <input type="hidden" name="kembali" value="profil" />

        <div className="flex flex-col gap-2">
          <Label htmlFor="display_name">Username</Label>
          <Input
            id="display_name"
            name="display_name"
            maxLength={MAKS_USERNAME}
            required
            autoComplete="nickname"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            aria-invalid={!!err.display_name}
            aria-describedby={err.display_name ? "hint-display_name err-display_name" : "hint-display_name"}
          />
          <div className="flex items-start justify-between gap-3 text-xs">
            <p
              id="hint-display_name"
              className={usernameTerlaluPendek ? "text-warning" : "text-muted-foreground"}
            >
              {usernameTerlaluPendek
                ? `Minimal ${MIN_USERNAME} karakter.`
                : `${MIN_USERNAME}–${MAKS_USERNAME} karakter, tampil di profil dan daftar tim.`}
            </p>
            <span
              aria-live="polite"
              className={`shrink-0 tabular-nums ${
                displayName.length >= MAKS_USERNAME ? "text-warning" : "text-muted-foreground"
              }`}
            >
              {displayName.length} / {MAKS_USERNAME}
            </span>
          </div>
          <PesanGalatField id="err-display_name" pesan={err.display_name} />
        </div>

        <div
          className="flex flex-col gap-2"
          onChange={(e) => {
            if (e.target instanceof HTMLSelectElement && e.target.name === "batch_year") {
              setBatchYear(e.target.value);
            }
          }}
        >
          <Label htmlFor="batch_year">Angkatan</Label>
          <PilihBatch
            key={resetKey}
            id="batch_year"
            defaultValue={batchYear}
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
          <legend className="mb-1 text-sm font-medium text-foreground">Level</legend>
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
                    className="sr-only"
                    required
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
              <span>Kategori</span>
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

        {state.error && !state.fieldErrors && <PesanAksi teks={state.error} />}

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {adaPerubahan
              ? "Ada perubahan yang belum disimpan."
              : "Belum ada perubahan untuk disimpan."}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {adaPerubahan && (
              <Button type="button" variant="outline" onClick={resetPerubahan} disabled={pending}>
                <RotateCcw aria-hidden="true" className="size-4" />
                <span>Batalkan</span>
              </Button>
            )}
            <Button type="submit" disabled={pending || !adaPerubahan}>
              {pending ? "Menyimpan..." : "Simpan perubahan"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
