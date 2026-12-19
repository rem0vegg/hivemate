"use client";

import Link from "next/link";
import { useActionState, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { ubahLomba, type UbahLombaState } from "./actions";
import { linkResmiAman } from "@/lib/lomba";
import { GAYA } from "@/lib/gaya";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import LencanaStatus from "@/components/lencana-status";
import PesanAksi from "@/components/pesan-aksi";

const KOLOM = [
  "name",
  "organizer",
  "event_date",
  "register_deadline",
  "prize_pool",
  "link_resmi",
  "postingan_resmi",
  "poster_url",
  "jadwal",
  "kualifikasi",
] as const;

type FieldName = (typeof KOLOM)[number];
type NilaiForm = Record<FieldName, string>;

type Awal = NilaiForm & {
  id: string;
};

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const MAKS_NAMA = 80;
const MAKS_PENYELENGGARA = 80;
const MAKS_PRIZE = 80;
const MAKS_URL = 300;
const MAKS_TEKS_PANJANG = 1000;

const TANDA_WAJIB = (
  <span aria-hidden="true" className="ml-0.5 text-destructive">
    *
  </span>
);

function validasiUrlHttps(raw: string, label: string): string | undefined {
  const bersih = raw.trim();
  if (!bersih) return undefined;
  if (bersih.length > MAKS_URL) {
    return `${label} maksimal ${MAKS_URL} karakter.`;
  }
  if (/\s/.test(bersih) || !linkResmiAman(bersih)) {
    return `${label} harus berupa URL https:// yang valid tanpa spasi.`;
  }
  return undefined;
}

function validasiForm(vals: NilaiForm): Partial<Record<FieldName, string>> {
  const errs: Partial<Record<FieldName, string>> = {};

  const name = vals.name.trim();
  if (!name) {
    errs.name = "Nama lomba wajib diisi.";
  } else if (name.length < 3) {
    errs.name = "Nama lomba minimal 3 karakter.";
  } else if (name.length > MAKS_NAMA) {
    errs.name = `Nama lomba maksimal ${MAKS_NAMA} karakter.`;
  }

  const organizer = vals.organizer.trim();
  if (!organizer) {
    errs.organizer = "Penyelenggara wajib diisi.";
  } else if (organizer.length < 2) {
    errs.organizer = "Penyelenggara minimal 2 karakter.";
  } else if (organizer.length > MAKS_PENYELENGGARA) {
    errs.organizer = `Penyelenggara maksimal ${MAKS_PENYELENGGARA} karakter.`;
  }

  const eventDate = vals.event_date.trim();
  if (!eventDate) {
    errs.event_date = "Tanggal lomba wajib diisi.";
  } else if (!POLA_TANGGAL.test(eventDate)) {
    errs.event_date = "Tanggal lomba belum valid.";
  }

  const deadline = vals.register_deadline.trim();
  if (!deadline) {
    errs.register_deadline = "Deadline pendaftaran wajib diisi.";
  } else if (!POLA_TANGGAL.test(deadline)) {
    errs.register_deadline = "Deadline pendaftaran belum valid.";
  } else if (POLA_TANGGAL.test(eventDate) && deadline > eventDate) {
    errs.register_deadline = "Deadline pendaftaran tidak boleh melewati tanggal lomba.";
  }

  const prizePool = vals.prize_pool.trim();
  if (prizePool.length > MAKS_PRIZE) {
    errs.prize_pool = `Prize pool maksimal ${MAKS_PRIZE} karakter.`;
  }

  const errLink = validasiUrlHttps(vals.link_resmi, "Link resmi");
  if (errLink) errs.link_resmi = errLink;

  const errPost = validasiUrlHttps(vals.postingan_resmi, "Postingan resmi");
  if (errPost) errs.postingan_resmi = errPost;

  const errPoster = validasiUrlHttps(vals.poster_url, "URL Poster");
  if (errPoster) errs.poster_url = errPoster;

  if (vals.jadwal.length > MAKS_TEKS_PANJANG) {
    errs.jadwal = `Jadwal maksimal ${MAKS_TEKS_PANJANG} karakter.`;
  }

  if (vals.kualifikasi.length > MAKS_TEKS_PANJANG) {
    errs.kualifikasi = `Kualifikasi maksimal ${MAKS_TEKS_PANJANG} karakter.`;
  }

  return errs;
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

function HeaderBagian({
  nomor,
  judul,
  deskripsi,
  id,
}: {
  nomor: number;
  judul: string;
  deskripsi: React.ReactNode;
  id: string;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-border pb-4">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-xs font-semibold tabular-nums text-accent-link"
      >
        {nomor}
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-semibold text-foreground">
          {judul}
        </h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{deskripsi}</p>
      </div>
    </div>
  );
}

function ambilNilaiForm(awal: Awal): NilaiForm {
  return {
    name: awal.name,
    organizer: awal.organizer,
    event_date: awal.event_date,
    register_deadline: awal.register_deadline,
    prize_pool: awal.prize_pool,
    link_resmi: awal.link_resmi,
    postingan_resmi: awal.postingan_resmi,
    poster_url: awal.poster_url,
    jadwal: awal.jadwal,
    kualifikasi: awal.kualifikasi,
  };
}

export default function FormUbahLomba({ awal }: { awal: Awal }) {
  const aksi = ubahLomba.bind(null, awal.id);
  const [state, formAksi, pending] = useActionState<UbahLombaState, FormData>(aksi, {});

  const [values, setValues] = useState<NilaiForm>(() => ambilNilaiForm(awal));
  const [clientErrors, setClientErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [posterStatus, setPosterStatus] = useState<{
    url: string;
    status: "loaded" | "error";
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const organizerRef = useRef<HTMLInputElement>(null);
  const eventDateRef = useRef<HTMLInputElement>(null);
  const registerDeadlineRef = useRef<HTMLInputElement>(null);
  const prizePoolRef = useRef<HTMLInputElement>(null);
  const linkResmiRef = useRef<HTMLInputElement>(null);
  const postinganResmiRef = useRef<HTMLInputElement>(null);
  const posterUrlRef = useRef<HTMLInputElement>(null);
  const jadwalRef = useRef<HTMLTextAreaElement>(null);
  const kualifikasiRef = useRef<HTMLTextAreaElement>(null);

  function focusField(field: FieldName) {
    switch (field) {
      case "name":
        nameRef.current?.focus();
        break;
      case "organizer":
        organizerRef.current?.focus();
        break;
      case "event_date":
        eventDateRef.current?.focus();
        break;
      case "register_deadline":
        registerDeadlineRef.current?.focus();
        break;
      case "prize_pool":
        prizePoolRef.current?.focus();
        break;
      case "link_resmi":
        linkResmiRef.current?.focus();
        break;
      case "postingan_resmi":
        postinganResmiRef.current?.focus();
        break;
      case "poster_url":
        posterUrlRef.current?.focus();
        break;
      case "jadwal":
        jadwalRef.current?.focus();
        break;
      case "kualifikasi":
        kualifikasiRef.current?.focus();
        break;
    }
  }

  function handleChange(field: FieldName, nextValue: string) {
    const nextValues: NilaiForm = { ...values, [field]: nextValue };
    setValues(nextValues);

    const fieldsToCheck: FieldName[] =
      field === "event_date" || field === "register_deadline"
        ? ["event_date", "register_deadline"]
        : [field];

    if (fieldsToCheck.some((f) => Boolean(clientErrors[f]))) {
      const latest = validasiForm(nextValues);
      setClientErrors((prev) => {
        const next = { ...prev };
        for (const f of fieldsToCheck) {
          if (prev[f]) {
            if (latest[f]) {
              next[f] = latest[f];
            } else {
              delete next[f];
            }
          }
        }
        return next;
      });
    }
  }

  function handleBlur(field: FieldName) {
    const isDateField = field === "event_date" || field === "register_deadline";
    const fieldsToCheck: FieldName[] =
      isDateField && values.event_date.trim() && values.register_deadline.trim()
        ? ["event_date", "register_deadline"]
        : [field];

    const latest = validasiForm(values);
    setClientErrors((prev) => {
      const next = { ...prev };
      let berubah = false;
      for (const f of fieldsToCheck) {
        if (latest[f] !== prev[f]) {
          berubah = true;
          if (latest[f]) {
            next[f] = latest[f];
          } else {
            delete next[f];
          }
        }
      }
      return berubah ? next : prev;
    });
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    const errs = validasiForm(values);
    const firstInvalid = KOLOM.find((k) => Boolean(errs[k]));
    if (firstInvalid) {
      e.preventDefault();
      setClientErrors(errs);
      focusField(firstInvalid);
      return;
    }
    setClientErrors({});
  }

  function handleReset() {
    setValues(ambilNilaiForm(awal));
    setClientErrors({});
    setPosterStatus(null);
  }

  const adaPerubahan = KOLOM.some((k) => values[k] !== awal[k]);

  const posterTrimmed = values.poster_url.trim();
  const posterValidFormat =
    posterTrimmed.length > 0 &&
    posterTrimmed.length <= MAKS_URL &&
    !/\s/.test(posterTrimmed);
  const posterAman = posterValidFormat ? linkResmiAman(posterTrimmed) : null;
  const posterError = Boolean(
    posterAman && posterStatus?.url === posterAman && posterStatus.status === "error",
  );
  const posterLoaded = Boolean(
    posterAman && posterStatus?.url === posterAman && posterStatus.status === "loaded",
  );

  const deskripsi = (field: FieldName, hintId?: string) => {
    const ids: string[] = [];
    if (hintId) ids.push(hintId);
    if (clientErrors[field]) ids.push(`err-${field}`);
    return ids.length > 0 ? ids.join(" ") : undefined;
  };

  return (
    <form
      action={formAksi}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
      noValidate
    >
      <PesanAksi teks={state.error} />

      {/* Bagian 1: Informasi Utama */}
      <section
        aria-labelledby="bagian-informasi-utama"
        className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <HeaderBagian
          id="bagian-informasi-utama"
          nomor={1}
          judul="Informasi Utama"
          deskripsi={
            <>
              Identitas lomba, jadwal utama, dan hadiah. Tanda{" "}
              <span className="text-destructive">*</span> wajib diisi.
            </>
          }
        />

        <div className="flex flex-col gap-2">
          <Label htmlFor="name">
            Nama lomba{TANDA_WAJIB}
          </Label>
          <Input
            ref={nameRef}
            id="name"
            name="name"
            required
            minLength={3}
            maxLength={MAKS_NAMA}
            value={values.name}
            onChange={(e) => handleChange("name", e.target.value)}
            onBlur={() => handleBlur("name")}
            aria-invalid={Boolean(clientErrors.name)}
            aria-describedby={deskripsi("name", "hint-name")}
          />
          <div className="flex items-start justify-between gap-3 text-xs">
            <p
              id="hint-name"
              className={
                values.name.trim().length > 0 && values.name.trim().length < 3
                  ? "text-warning"
                  : "text-muted-foreground"
              }
            >
              3–{MAKS_NAMA} karakter.
            </p>
            <span
              className={`shrink-0 tabular-nums ${
                values.name.length >= MAKS_NAMA ? "text-warning" : "text-muted-foreground"
              }`}
            >
              {values.name.length} / {MAKS_NAMA}
            </span>
          </div>
          <PesanGalatField id="err-name" pesan={clientErrors.name} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="organizer">
            Penyelenggara{TANDA_WAJIB}
          </Label>
          <Input
            ref={organizerRef}
            id="organizer"
            name="organizer"
            required
            minLength={2}
            maxLength={MAKS_PENYELENGGARA}
            value={values.organizer}
            onChange={(e) => handleChange("organizer", e.target.value)}
            onBlur={() => handleBlur("organizer")}
            aria-invalid={Boolean(clientErrors.organizer)}
            aria-describedby={deskripsi("organizer", "hint-organizer")}
          />
          <div className="flex items-start justify-between gap-3 text-xs">
            <p
              id="hint-organizer"
              className={
                values.organizer.trim().length > 0 && values.organizer.trim().length < 2
                  ? "text-warning"
                  : "text-muted-foreground"
              }
            >
              2–{MAKS_PENYELENGGARA} karakter.
            </p>
            <span
              className={`shrink-0 tabular-nums ${
                values.organizer.length >= MAKS_PENYELENGGARA
                  ? "text-warning"
                  : "text-muted-foreground"
              }`}
            >
              {values.organizer.length} / {MAKS_PENYELENGGARA}
            </span>
          </div>
          <PesanGalatField id="err-organizer" pesan={clientErrors.organizer} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="event_date">
              Tanggal lomba{TANDA_WAJIB}
            </Label>
            <Input
              ref={eventDateRef}
              id="event_date"
              name="event_date"
              type="date"
              required
              value={values.event_date}
              onChange={(e) => handleChange("event_date", e.target.value)}
              onBlur={() => handleBlur("event_date")}
              aria-invalid={Boolean(clientErrors.event_date)}
              aria-describedby={deskripsi("event_date", "hint-event_date")}
            />
            <p id="hint-event_date" className="text-xs text-muted-foreground">
              Tanggal lampau tetap diizinkan untuk koreksi arsip.
            </p>
            <PesanGalatField id="err-event_date" pesan={clientErrors.event_date} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="register_deadline">
              Deadline pendaftaran{TANDA_WAJIB}
            </Label>
            <Input
              ref={registerDeadlineRef}
              id="register_deadline"
              name="register_deadline"
              type="date"
              required
              value={values.register_deadline}
              onChange={(e) => handleChange("register_deadline", e.target.value)}
              onBlur={() => handleBlur("register_deadline")}
              aria-invalid={Boolean(clientErrors.register_deadline)}
              aria-describedby={deskripsi("register_deadline", "hint-register_deadline")}
            />
            <p id="hint-register_deadline" className="text-xs text-muted-foreground">
              Tidak boleh melewati tanggal lomba.
            </p>
            <PesanGalatField id="err-register_deadline" pesan={clientErrors.register_deadline} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="prize_pool">Prize pool (opsional)</Label>
          <Input
            ref={prizePoolRef}
            id="prize_pool"
            name="prize_pool"
            maxLength={MAKS_PRIZE}
            placeholder="Misalnya: Rp15.000.000"
            value={values.prize_pool}
            onChange={(e) => handleChange("prize_pool", e.target.value)}
            onBlur={() => handleBlur("prize_pool")}
            aria-invalid={Boolean(clientErrors.prize_pool)}
            aria-describedby={deskripsi("prize_pool", "hint-prize_pool")}
          />
          <div className="flex items-start justify-between gap-3 text-xs">
            <p id="hint-prize_pool" className="text-muted-foreground">
              Kosongkan jika belum diumumkan penyelenggara.
            </p>
            <span
              className={`shrink-0 tabular-nums ${
                values.prize_pool.length >= MAKS_PRIZE ? "text-warning" : "text-muted-foreground"
              }`}
            >
              {values.prize_pool.length} / {MAKS_PRIZE}
            </span>
          </div>
          <PesanGalatField id="err-prize_pool" pesan={clientErrors.prize_pool} />
        </div>
      </section>

      {/* Bagian 2: Tautan & Poster */}
      <section
        aria-labelledby="bagian-tautan-poster"
        className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <HeaderBagian
          id="bagian-tautan-poster"
          nomor={2}
          judul="Tautan & Poster"
          deskripsi="Tautan resmi dan poster untuk katalog. Semua bidang opsional dan harus diawali https://."
        />

        <div className="flex flex-col gap-2">
          <Label htmlFor="link_resmi">Link resmi (opsional)</Label>
          <Input
            ref={linkResmiRef}
            id="link_resmi"
            name="link_resmi"
            type="url"
            maxLength={MAKS_URL}
            placeholder="https://"
            value={values.link_resmi}
            onChange={(e) => handleChange("link_resmi", e.target.value)}
            onBlur={() => handleBlur("link_resmi")}
            aria-invalid={Boolean(clientErrors.link_resmi)}
            aria-describedby={deskripsi("link_resmi", "hint-link_resmi")}
          />
          <p id="hint-link_resmi" className="text-xs text-muted-foreground">
            Situs web resmi lomba atau halaman pendaftaran.
          </p>
          <PesanGalatField id="err-link_resmi" pesan={clientErrors.link_resmi} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="postingan_resmi">Postingan resmi (opsional)</Label>
          <Input
            ref={postinganResmiRef}
            id="postingan_resmi"
            name="postingan_resmi"
            type="url"
            maxLength={MAKS_URL}
            placeholder="https://"
            value={values.postingan_resmi}
            onChange={(e) => handleChange("postingan_resmi", e.target.value)}
            onBlur={() => handleBlur("postingan_resmi")}
            aria-invalid={Boolean(clientErrors.postingan_resmi)}
            aria-describedby={deskripsi("postingan_resmi", "hint-postingan_resmi")}
          />
          <p id="hint-postingan_resmi" className="text-xs text-muted-foreground">
            Link pengumuman resmi penyelenggara (Instagram, LinkedIn, dsb.).
          </p>
          <PesanGalatField id="err-postingan_resmi" pesan={clientErrors.postingan_resmi} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="poster_url">URL Poster (opsional)</Label>
          <Input
            ref={posterUrlRef}
            id="poster_url"
            name="poster_url"
            type="url"
            maxLength={MAKS_URL}
            placeholder="https://"
            value={values.poster_url}
            onChange={(e) => handleChange("poster_url", e.target.value)}
            onBlur={() => handleBlur("poster_url")}
            aria-invalid={Boolean(clientErrors.poster_url)}
            aria-describedby={deskripsi("poster_url", "hint-poster_url")}
          />
          <p id="hint-poster_url" className="text-xs text-muted-foreground">
            Link langsung gambar poster (disarankan rasio 16:9).
          </p>
          <PesanGalatField id="err-poster_url" pesan={clientErrors.poster_url} />

          <div className="mt-2">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Pratinjau poster</p>
            {!posterTrimmed ? (
              <div className="flex max-w-sm items-center gap-3 rounded-xl border border-dashed border-ring/70 bg-secondary/40 px-4 py-5 text-xs text-muted-foreground">
                <ImageIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                <span>
                  Pratinjau poster akan tampil di sini setelah URL gambar https:// diisi.
                </span>
              </div>
            ) : !posterAman ? (
              <div
                role="status"
                className="flex max-w-sm items-start gap-2.5 rounded-xl border border-border bg-secondary/50 px-4 py-3 text-xs text-muted-foreground"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
                <span>
                  Masukkan URL gambar https:// yang valid untuk melihat pratinjau poster.
                </span>
              </div>
            ) : posterError ? (
              <div
                role="status"
                className="flex max-w-md flex-col gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs text-warning"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Gambar poster gagal dimuat. Periksa kembali URL atau pastikan gambar bisa
                    diakses publik.
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPosterStatus(null)}
                  className="self-start"
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  <span>Coba muat ulang</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="relative aspect-[16/9] w-full max-w-sm overflow-hidden rounded-xl border border-border bg-secondary">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterAman}
                    alt={`Pratinjau poster ${values.name.trim() || "lomba"}`}
                    onLoad={() => setPosterStatus({ url: posterAman, status: "loaded" })}
                    onError={() => setPosterStatus({ url: posterAman, status: "error" })}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p
                  role="status"
                  className={`flex items-center gap-1.5 text-xs ${
                    posterLoaded ? "text-success" : "text-muted-foreground"
                  }`}
                >
                  {posterLoaded ? (
                    <>
                      <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
                      <span>Gambar berhasil dimuat.</span>
                    </>
                  ) : (
                    <>
                      <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
                      <span>Memuat pratinjau gambar...</span>
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bagian 3: Jadwal & Kualifikasi */}
      <section
        aria-labelledby="bagian-jadwal-kualifikasi"
        className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <HeaderBagian
          id="bagian-jadwal-kualifikasi"
          nomor={3}
          judul="Jadwal & Kualifikasi"
          deskripsi="Ditampilkan di halaman detail lomba. Tulis satu baris per item."
        />

        <div className="flex flex-col gap-2">
          <Label htmlFor="jadwal">Jadwal (opsional)</Label>
          <textarea
            ref={jadwalRef}
            id="jadwal"
            name="jadwal"
            rows={4}
            maxLength={MAKS_TEKS_PANJANG}
            placeholder={"Contoh:\n10 Jan 2027 — Pendaftaran ditutup\n20 Jan 2027 — Babak penyisihan"}
            value={values.jadwal}
            onChange={(e) => handleChange("jadwal", e.target.value)}
            onBlur={() => handleBlur("jadwal")}
            aria-invalid={Boolean(clientErrors.jadwal)}
            aria-describedby={deskripsi("jadwal", "hint-jadwal")}
            className="w-full rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 py-2.5 text-sm text-[#F5F3FF] placeholder:text-[#8A88B5] transition-colors focus-visible:border-[#818CE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/40 aria-invalid:border-[#FF8FA3]"
          />
          <div className="flex items-start justify-between gap-2 text-xs">
            <p id="hint-jadwal" className="text-muted-foreground">
              Satu baris per tahap atau tanggal penting.
            </p>
            <span
              className={`shrink-0 tabular-nums ${
                values.jadwal.length >= MAKS_TEKS_PANJANG
                  ? "text-warning"
                  : "text-muted-foreground"
              }`}
            >
              {values.jadwal.length} / {MAKS_TEKS_PANJANG}
            </span>
          </div>
          <PesanGalatField id="err-jadwal" pesan={clientErrors.jadwal} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="kualifikasi">Kualifikasi (opsional)</Label>
          <textarea
            ref={kualifikasiRef}
            id="kualifikasi"
            name="kualifikasi"
            rows={4}
            maxLength={MAKS_TEKS_PANJANG}
            placeholder={"Contoh:\nMahasiswa aktif S1/D4\nSatu tim maksimal 3 orang"}
            value={values.kualifikasi}
            onChange={(e) => handleChange("kualifikasi", e.target.value)}
            onBlur={() => handleBlur("kualifikasi")}
            aria-invalid={Boolean(clientErrors.kualifikasi)}
            aria-describedby={deskripsi("kualifikasi", "hint-kualifikasi")}
            className="w-full rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 py-2.5 text-sm text-[#F5F3FF] placeholder:text-[#8A88B5] transition-colors focus-visible:border-[#818CE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/40 aria-invalid:border-[#FF8FA3]"
          />
          <div className="flex items-start justify-between gap-2 text-xs">
            <p id="hint-kualifikasi" className="text-muted-foreground">
              Satu baris per syarat peserta atau tim.
            </p>
            <span
              className={`shrink-0 tabular-nums ${
                values.kualifikasi.length >= MAKS_TEKS_PANJANG
                  ? "text-warning"
                  : "text-muted-foreground"
              }`}
            >
              {values.kualifikasi.length} / {MAKS_TEKS_PANJANG}
            </span>
          </div>
          <PesanGalatField id="err-kualifikasi" pesan={clientErrors.kualifikasi} />
        </div>
      </section>

      {/* Bar footer lengket: status perubahan & aksi simpan/batal/reset */}
      <div
        className={`sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border bg-card/95 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md transition-colors sm:flex-row sm:items-center sm:justify-between ${
          adaPerubahan ? "border-warning/45" : "border-border"
        }`}
      >
        <div aria-live="polite" className="flex min-w-0 items-center">
          {adaPerubahan ? (
            <LencanaStatus jenis="peringatan">Ada perubahan belum disimpan</LencanaStatus>
          ) : (
            <p className="text-xs text-muted-foreground">Belum ada perubahan.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/admin/lomba" className={GAYA.sekunder}>
            {adaPerubahan ? "Batal" : "Kembali"}
          </Link>
          {adaPerubahan && (
            <Button type="button" variant="outline" onClick={handleReset} disabled={pending}>
              <RotateCcw aria-hidden="true" className="size-4" />
              <span>Reset perubahan</span>
            </Button>
          )}
          <Button type="submit" disabled={pending || !adaPerubahan}>
            {pending ? (
              <>
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              "Simpan perubahan"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
