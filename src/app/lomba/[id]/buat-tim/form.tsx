"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import { buatTim, type BuatTimState } from "./actions";
import { CATEGORIES } from "@/lib/constants";
import { MAKS_KATEGORI_TIM } from "@/lib/kategori";
import { GAYA } from "@/lib/gaya";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PesanAksi from "@/components/pesan-aksi";

const MIN_NAMA = 2;
const MAKS_NAMA = 40;

const PILIHAN_CARI = [
  {
    value: "1",
    judul: "Cari 1 anggota",
    ringkasan: "Total tim 2 orang (Kamu + 1 anggota)",
    slotTotal: 2,
  },
  {
    value: "2",
    judul: "Cari 2 anggota",
    ringkasan: "Total tim 3 orang (Kamu + 2 anggota · Maksimal)",
    slotTotal: 3,
  },
] as const;

function PesanGalatField({ id, pesan }: { id: string; pesan?: string }) {
  if (!pesan) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{pesan}</span>
    </p>
  );
}

export default function FormBuatTim({ competitionId }: { competitionId: string }) {
  const aksi = buatTim.bind(null, competitionId);
  const [state, formAksi, pending] = useActionState<BuatTimState, FormData>(aksi, {});
  const err = state.fieldErrors ?? {};

  const [nama, setNama] = useState(state.nilai?.name ?? "");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(state.nilai?.categories ?? []);
  const [cari, setCari] = useState<string>(state.nilai?.cari || "2");
  const [linkKontak, setLinkKontak] = useState(state.nilai?.link_kontak ?? "");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const fieldErrors = state.fieldErrors;
    if (!fieldErrors || !formRef.current) return;

    if (fieldErrors.name) {
      formRef.current.querySelector<HTMLElement>("#name")?.focus();
    } else if (fieldErrors.categories) {
      formRef.current.querySelector<HTMLElement>('input[name="categories"]')?.focus();
    } else if (fieldErrors.cari) {
      const aktif = formRef.current.querySelector<HTMLElement>('input[name="cari"]:checked');
      (aktif ?? formRef.current.querySelector<HTMLElement>('input[name="cari"]'))?.focus();
    } else if (fieldErrors.link_kontak) {
      formRef.current.querySelector<HTMLElement>("#link_kontak")?.focus();
    }
  }, [state]);

  const toggleCategory = (kategori: string) => {
    setSelectedCategories((sebelumnya) => {
      if (sebelumnya.includes(kategori)) {
        return sebelumnya.filter((item) => item !== kategori);
      }
      if (sebelumnya.length >= MAKS_KATEGORI_TIM) {
        return sebelumnya;
      }
      return [...sebelumnya, kategori];
    });
  };

  const namaTerlaluPendek = nama.trim().length > 0 && nama.trim().length < MIN_NAMA;
  const batasTercapai = selectedCategories.length >= MAKS_KATEGORI_TIM;

  return (
    <form ref={formRef} action={formAksi} className="flex flex-col gap-6" noValidate>
      <p className="text-xs text-muted-foreground">
        <span className="font-semibold text-destructive" aria-hidden="true">
          *
        </span>{" "}
        Menandakan kolom wajib diisi.
      </p>

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">
          Nama tim{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
          <span className="sr-only">(wajib diisi)</span>
        </Label>
        <Input
          id="name"
          name="name"
          minLength={MIN_NAMA}
          maxLength={MAKS_NAMA}
          required
          placeholder="mis. BinusPwners"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          aria-invalid={!!err.name}
          aria-describedby={err.name ? "hint-name err-name" : "hint-name"}
        />
        <div className="flex items-start justify-between gap-3 text-xs">
          <p id="hint-name" className={namaTerlaluPendek ? "text-warning" : "text-muted-foreground"}>
            {namaTerlaluPendek ? `Minimal ${MIN_NAMA} karakter.` : "2–40 karakter, tampil di daftar tim lomba."}
          </p>
          <span
            aria-live="polite"
            className={`shrink-0 tabular-nums ${
              nama.length >= MAKS_NAMA ? "text-warning" : "text-muted-foreground"
            }`}
          >
            {nama.length} / {MAKS_NAMA}
          </span>
        </div>
        <PesanGalatField id="err-name" pesan={err.name} />
      </div>

      <fieldset
        className="flex flex-col gap-2.5"
        aria-describedby={err.categories ? "hint-kategori err-kategori" : "hint-kategori"}
      >
        <legend className="w-full text-sm font-medium text-foreground">
          <span className="flex w-full items-center justify-between gap-2">
            <span>
              Kategori tim{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
              <span className="sr-only">(wajib diisi)</span>
            </span>
            <span
              aria-live="polite"
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                selectedCategories.length > 0
                  ? "border-accent-link/60 bg-chip-active text-foreground"
                  : "border-border bg-secondary text-muted-foreground"
              }`}
            >
              {selectedCategories.length} / {MAKS_KATEGORI_TIM} dipilih
            </span>
          </span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const aktif = selectedCategories.includes(c);
            const nonaktif = !aktif && batasTercapai;
            return (
              <label
                key={c}
                className={`flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-link/80 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card ${
                  aktif
                    ? "cursor-pointer border-accent-link bg-chip-active font-medium text-foreground"
                    : nonaktif
                      ? "cursor-not-allowed border-border bg-secondary/30 text-muted-foreground opacity-50"
                      : err.categories
                        ? "cursor-pointer border-destructive/60 bg-secondary/50 text-foreground hover:border-destructive"
                        : "cursor-pointer border-border bg-secondary/50 text-foreground hover:border-ring hover:bg-secondary/80"
                }`}
              >
                <input
                  type="checkbox"
                  name="categories"
                  value={c}
                  checked={aktif}
                  disabled={nonaktif}
                  onChange={() => toggleCategory(c)}
                  className="sr-only"
                  aria-invalid={!!err.categories}
                />
                <span
                  aria-hidden="true"
                  className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                    aktif
                      ? "border-accent-link bg-accent-link text-background"
                      : "border-ring bg-transparent"
                  }`}
                >
                  {aktif && <Check className="size-3 stroke-[3]" />}
                </span>
                <span>{c}</span>
              </label>
            );
          })}
        </div>
        <p id="hint-kategori" aria-live="polite" className={`text-xs leading-relaxed ${batasTercapai ? "text-warning" : "text-muted-foreground"}`}>
          {batasTercapai
            ? `Batas maksimal ${MAKS_KATEGORI_TIM} kategori tercapai.`
            : `Pilih 1 sampai ${MAKS_KATEGORI_TIM} kategori CTF yang dikuasai atau dicari tim.`}
        </p>
        <PesanGalatField id="err-kategori" pesan={err.categories} />
      </fieldset>

      <fieldset
        className="flex flex-col gap-2.5"
        aria-describedby={err.cari ? "hint-cari err-cari" : "hint-cari"}
      >
        <legend className="text-sm font-medium text-foreground">
          Cari berapa anggota lagi?{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
          <span className="sr-only">(wajib diisi)</span>
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PILIHAN_CARI.map((opsi) => {
            const aktif = cari === opsi.value;
            return (
              <label
                key={opsi.value}
                className={`flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-link/80 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card ${
                  aktif
                    ? "border-accent-link bg-chip-active/85"
                    : err.cari
                      ? "border-destructive/60 bg-secondary/50 hover:border-destructive"
                      : "border-border bg-secondary/50 hover:border-ring hover:bg-secondary/80"
                }`}
              >
                <input
                  type="radio"
                  name="cari"
                  value={opsi.value}
                  checked={aktif}
                  onChange={() => setCari(opsi.value)}
                  required
                  className="sr-only"
                />
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-foreground">{opsi.judul}</span>
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      aktif
                        ? "border-accent-link bg-accent-link text-background"
                        : "border-ring bg-transparent"
                    }`}
                  >
                    {aktif && <Check className="size-3.5 stroke-[3]" />}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{opsi.ringkasan}</p>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {Array.from({ length: opsi.slotTotal }, (_, idx) =>
                    idx === 0 ? (
                      <span
                        key={idx}
                        className="flex h-6 flex-1 items-center justify-center rounded-md bg-accent-link text-[11px] font-semibold text-background"
                      >
                        Kamu
                      </span>
                    ) : (
                      <span
                        key={idx}
                        className="flex h-6 flex-1 items-center justify-center rounded-md border border-dashed border-ring bg-background/30 text-[11px] text-muted-foreground"
                      >
                        Kosong
                      </span>
                    ),
                  )}
                </div>
              </label>
            );
          })}
        </div>
        <p id="hint-cari" className="text-xs leading-relaxed text-muted-foreground">
          Kamu sebagai ketua otomatis terhitung. Jumlah slot masih bisa diubah nanti.
        </p>
        <PesanGalatField id="err-cari" pesan={err.cari} />
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="link_kontak">
          Link kontak tim <span className="font-normal text-muted-foreground">(opsional)</span>
        </Label>
        <Input
          id="link_kontak"
          name="link_kontak"
          type="url"
          placeholder="https://discord.gg/..."
          maxLength={300}
          value={linkKontak}
          onChange={(e) => setLinkKontak(e.target.value)}
          aria-invalid={!!err.link_kontak}
          aria-describedby={err.link_kontak ? "hint-link_kontak err-link_kontak" : "hint-link_kontak"}
        />
        <p id="hint-link_kontak" className="text-xs leading-relaxed text-muted-foreground">
          Contoh: link grup Discord, WhatsApp, atau LINE — hanya terlihat oleh anggota tim. Harus diawali https://.
        </p>
        <PesanGalatField id="err-link_kontak" pesan={err.link_kontak} />
      </div>

      {state.error && <PesanAksi teks={state.error} />}

      <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-end">
        <Link href={`/lomba/${competitionId}`} className={`${GAYA.sekunder} w-full sm:w-auto`}>
          Batal
        </Link>
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Membuat tim..." : "Buat tim"}
        </Button>
      </div>
    </form>
  );
}
