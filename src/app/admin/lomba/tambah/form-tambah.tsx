"use client";

import Link from "next/link";
import {
  useActionState,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ImageOff,
  Info,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { tambahLomba, type TambahState } from "./actions";
import { parseUsulan, type UsulanParse } from "@/lib/parse-lomba";
import { GAYA } from "@/lib/gaya";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PesanAksi from "@/components/pesan-aksi";
import TeksBerhitung from "@/components/teks-berhitung";

type InputFieldName =
  | "name"
  | "organizer"
  | "event_date"
  | "register_deadline"
  | "prize_pool"
  | "link_resmi"
  | "postingan_resmi"
  | "poster_url";

type FieldName = InputFieldName | "jadwal" | "kualifikasi";

const FIELD_ORDER: readonly FieldName[] = [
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
];

const AUTOFILL_FIELDS: readonly (keyof UsulanParse)[] = [
  "name",
  "organizer",
  "event_date",
  "register_deadline",
  "postingan_resmi",
];

const LABEL_FIELD: Record<InputFieldName, string> = {
  name: "Nama lomba",
  organizer: "Penyelenggara",
  event_date: "Tanggal lomba",
  register_deadline: "Deadline pendaftaran",
  prize_pool: "Prize pool",
  link_resmi: "Link resmi",
  postingan_resmi: "Postingan resmi",
  poster_url: "URL Poster",
};

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

const NILAI_KOSONG: Record<InputFieldName, string> = {
  name: "",
  organizer: "",
  event_date: "",
  register_deadline: "",
  prize_pool: "",
  link_resmi: "",
  postingan_resmi: "",
  poster_url: "",
};

function urlHttpsValid(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function isHttpsPreviewable(raw: string): boolean {
  return Boolean(raw.trim()) && urlHttpsValid(raw);
}

function validasiUrlOpsional(raw: string, label: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 300) return `${label} maksimal 300 karakter.`;
  if (!urlHttpsValid(trimmed)) {
    return `${label} harus berupa URL https:// yang valid.`;
  }
  return undefined;
}

function validasiForm(
  vals: Record<InputFieldName, string>,
  jadwal: string,
  kualifikasi: string,
): Partial<Record<FieldName, string>> {
  const errs: Partial<Record<FieldName, string>> = {};

  const name = vals.name.trim();
  if (!name) {
    errs.name = "Nama lomba wajib diisi.";
  } else if (name.length < 3) {
    errs.name = "Nama lomba minimal 3 karakter.";
  } else if (name.length > 80) {
    errs.name = "Nama lomba maksimal 80 karakter.";
  }

  const organizer = vals.organizer.trim();
  if (!organizer) {
    errs.organizer = "Penyelenggara wajib diisi.";
  } else if (organizer.length < 2) {
    errs.organizer = "Penyelenggara minimal 2 karakter.";
  } else if (organizer.length > 80) {
    errs.organizer = "Penyelenggara maksimal 80 karakter.";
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
    errs.register_deadline = "Deadline pendaftaran tidak boleh setelah tanggal lomba.";
  }

  if (vals.prize_pool.trim().length > 80) {
    errs.prize_pool = "Prize pool maksimal 80 karakter.";
  }

  const errLinkResmi = validasiUrlOpsional(vals.link_resmi, "Link resmi");
  if (errLinkResmi) errs.link_resmi = errLinkResmi;

  const errPostingan = validasiUrlOpsional(vals.postingan_resmi, "Postingan resmi");
  if (errPostingan) errs.postingan_resmi = errPostingan;

  const errPoster = validasiUrlOpsional(vals.poster_url, "URL poster");
  if (errPoster) errs.poster_url = errPoster;

  if (jadwal.length > 1000) {
    errs.jadwal = "Jadwal maksimal 1000 karakter.";
  }

  if (kualifikasi.length > 1000) {
    errs.kualifikasi = "Kualifikasi maksimal 1000 karakter.";
  }

  return errs;
}

function TandaWajib() {
  return (
    <>
      <span aria-hidden="true" className="text-destructive">
        *
      </span>
      <span className="sr-only"> (wajib diisi)</span>
    </>
  );
}

function BadgeAutoFill() {
  return (
    <span className="rounded-full border border-accent-link/35 bg-accent-link/10 px-2 py-0.5 text-[11px] font-medium text-accent-link">
      Diisi otomatis
    </span>
  );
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

type StatusParse =
  | { jenis: "sukses"; terisi: InputFieldName[] }
  | { jenis: "info"; judul: string; detail: string };

type PosterStatus = { url: string; state: "loaded" | "error" } | null;

export default function FormTambah() {
  const [state, aksi, pending] = useActionState<TambahState, FormData>(tambahLomba, {});
  const v = state.nilai ?? {};

  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const organizerRef = useRef<HTMLInputElement>(null);
  const eventDateRef = useRef<HTMLInputElement>(null);
  const registerDeadlineRef = useRef<HTMLInputElement>(null);
  const prizePoolRef = useRef<HTMLInputElement>(null);
  const linkResmiRef = useRef<HTMLInputElement>(null);
  const postinganResmiRef = useRef<HTMLInputElement>(null);
  const posterUrlRef = useRef<HTMLInputElement>(null);

  const inputRefs: Record<InputFieldName, RefObject<HTMLInputElement | null>> = {
    name: nameRef,
    organizer: organizerRef,
    event_date: eventDateRef,
    register_deadline: registerDeadlineRef,
    prize_pool: prizePoolRef,
    link_resmi: linkResmiRef,
    postingan_resmi: postinganResmiRef,
    poster_url: posterUrlRef,
  };

  const [values, setValues] = useState<Record<InputFieldName, string>>({
    ...NILAI_KOSONG,
    name: v.name ?? "",
    organizer: v.organizer ?? "",
    event_date: v.event_date ?? "",
    register_deadline: v.register_deadline ?? "",
    prize_pool: v.prize_pool ?? "",
    link_resmi: v.link_resmi ?? "",
    postingan_resmi: v.postingan_resmi ?? "",
    poster_url: v.poster_url ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [autoFilled, setAutoFilled] = useState<Partial<Record<InputFieldName, boolean>>>({});

  const [bukaParser, setBukaParser] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");
  const [statusParse, setStatusParse] = useState<StatusParse | null>(null);
  const [posterStatus, setPosterStatus] = useState<PosterStatus>(null);

  const trimmedPosterUrl = values.poster_url.trim();
  const posterValid = isHttpsPreviewable(trimmedPosterUrl);
  const posterState = !posterValid
    ? null
    : posterStatus?.url === trimmedPosterUrl
      ? posterStatus.state
      : "loading";

  function bacaNilaiTeks(nama: "jadwal" | "kualifikasi"): string {
    const el = formRef.current?.elements.namedItem(nama);
    return el instanceof HTMLTextAreaElement ? el.value : "";
  }

  function handleChange(field: InputFieldName, nextValue: string) {
    const nextValues: Record<InputFieldName, string> = {
      ...values,
      [field]: nextValue,
    };
    setValues(nextValues);

    if (autoFilled[field]) {
      setAutoFilled((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }

    const fieldsToCheck: InputFieldName[] =
      field === "event_date" || field === "register_deadline"
        ? ["event_date", "register_deadline"]
        : [field];

    if (fieldsToCheck.some((f) => Boolean(errors[f]))) {
      const latest = validasiForm(
        nextValues,
        bacaNilaiTeks("jadwal"),
        bacaNilaiTeks("kualifikasi"),
      );
      setErrors((prev) => {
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

  function isiOtomatis() {
    const hasil = parseUsulan(deskripsi);
    const terisi = AUTOFILL_FIELDS.filter((k) => Boolean(hasil[k]));

    if (terisi.length === 0) {
      setAutoFilled({});
      setStatusParse({
        jenis: "info",
        judul: "Tidak ada info lomba yang dikenali dari caption ini.",
        detail:
          "Pastikan teks memuat tanggal atau link https://, atau isi bidang di bawah secara manual.",
      });
      return;
    }

    const nextValues: Record<InputFieldName, string> = { ...values };
    const nextAutoFilled: Partial<Record<InputFieldName, boolean>> = {};
    for (const k of terisi) {
      const nilaiBaru = hasil[k];
      if (nilaiBaru) {
        nextValues[k] = nilaiBaru;
        nextAutoFilled[k] = true;
      }
    }

    setValues(nextValues);
    setAutoFilled(nextAutoFilled);

    const latest = validasiForm(
      nextValues,
      bacaNilaiTeks("jadwal"),
      bacaNilaiTeks("kualifikasi"),
    );
    setErrors((prev) => {
      const next = { ...prev };
      for (const k of terisi) delete next[k];
      if (
        (terisi.includes("event_date") || terisi.includes("register_deadline")) &&
        nextValues.event_date &&
        nextValues.register_deadline
      ) {
        if (latest.register_deadline) {
          next.register_deadline = latest.register_deadline;
        } else {
          delete next.register_deadline;
        }
      }
      return next;
    });

    setStatusParse({ jenis: "sukses", terisi });
  }

  function handleBersihkanCaption() {
    setDeskripsi("");
    setStatusParse(null);
    textareaRef.current?.focus();
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    const jadwalVal = bacaNilaiTeks("jadwal");
    const kualifikasiVal = bacaNilaiTeks("kualifikasi");
    const errs = validasiForm(values, jadwalVal, kualifikasiVal);
    const firstInvalid = FIELD_ORDER.find((k) => Boolean(errs[k]));

    if (firstInvalid) {
      e.preventDefault();
      setErrors(errs);
      if (firstInvalid === "jadwal" || firstInvalid === "kualifikasi") {
        const el = formRef.current?.elements.namedItem(firstInvalid);
        if (el instanceof HTMLElement) el.focus();
      } else {
        inputRefs[firstInvalid].current?.focus();
      }
      return;
    }

    setErrors({});
  }

  const autoFillBorder = (field: InputFieldName) =>
    autoFilled[field] && !errors[field] ? "border-accent-link/60" : "";

  const jadwalKey = `jadwal-${state.error ?? ""}-${v.jadwal ?? ""}`;
  const kualifikasiKey = `kualifikasi-${state.error ?? ""}-${v.kualifikasi ?? ""}`;

  return (
    <form
      ref={formRef}
      action={aksi}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
      noValidate
    >
      {/* Helper opsional terpisah secara visual agar tidak membaur dengan kolom input utama */}
      <div className="rounded-xl border border-dashed border-ring/70 bg-secondary/45">
        <button
          type="button"
          aria-expanded={bukaParser}
          aria-controls="panel-caption"
          onClick={() => setBukaParser((prev) => !prev)}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-accent-link">
              <Sparkles aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Isi cepat dari caption
                </span>
                <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  Opsional
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Isi cepat dari caption — opsional. Tempel caption pengumuman untuk mengisi kolom otomatis.
              </p>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-accent-link">
            <span>{bukaParser ? "Tutup" : "Buka"}</span>
            <ChevronDown
              aria-hidden="true"
              className={`size-4 transition-transform duration-150 ${bukaParser ? "rotate-180" : ""}`}
            />
          </span>
        </button>

        {bukaParser && (
          <div
            id="panel-caption"
            className="flex flex-col gap-3 border-t border-dashed border-ring/60 px-4 py-4"
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="deskripsi">Caption atau deskripsi lomba</Label>
              <textarea
                ref={textareaRef}
                id="deskripsi"
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                maxLength={5000}
                rows={4}
                placeholder="Contoh: Binus Cyber CTF 2027 diselenggarakan oleh HMIF. Batas pendaftaran 10 Feb 2027, pelaksanaan 20 Feb 2027. https://www.instagram.com/p/..."
                className="w-full rounded-lg border border-[#6E6EA8] bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-placeholder transition-colors focus-visible:border-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={isiOtomatis}
                disabled={!deskripsi.trim()}
              >
                <Wand2 aria-hidden="true" />
                <span>Isi otomatis dari caption</span>
              </Button>
              {deskripsi.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleBersihkanCaption}
                >
                  Bersihkan
                </Button>
              )}
            </div>

            {statusParse && (
              <div
                role="status"
                className={
                  statusParse.jenis === "sukses"
                    ? "flex items-start gap-2.5 rounded-lg border border-success/35 bg-success/10 px-3.5 py-2.5 text-sm"
                    : "flex items-start gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm"
                }
              >
                {statusParse.jenis === "sukses" ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-success"
                  />
                ) : (
                  <Info
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  />
                )}
                {statusParse.jenis === "sukses" ? (
                  <div className="flex flex-col gap-1.5">
                    <p className="font-medium text-success">
                      {statusParse.terisi.length} bidang diisi otomatis. Periksa kembali sebelum menyimpan.
                    </p>
                    <ul className="flex flex-wrap gap-1.5" aria-label="Daftar bidang yang diisi otomatis">
                      {statusParse.terisi.map((field) => (
                        <li
                          key={field}
                          className="rounded-full border border-success/35 bg-card/80 px-2.5 py-0.5 text-xs font-medium text-foreground"
                        >
                          {LABEL_FIELD[field]}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    <p className="text-muted-foreground">{statusParse.judul}</p>
                    <p className="text-xs text-muted-foreground">{statusParse.detail}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        <span aria-hidden="true" className="font-semibold text-destructive">
          *
        </span>{" "}
        Menandakan kolom wajib diisi.
      </p>

      {/* Bagian 1: Informasi Utama */}
      <section aria-labelledby="sec-informasi-utama" className="flex flex-col gap-5">
        <div>
          <h2 id="sec-informasi-utama" className="text-base font-semibold text-foreground">
            Informasi Utama
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Identitas dasar, jadwal penting, dan hadiah lomba yang tampil di katalog.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="name">
              Nama lomba <TandaWajib />
            </Label>
            {autoFilled.name && <BadgeAutoFill />}
          </div>
          <Input
            ref={nameRef}
            id="name"
            name="name"
            required
            minLength={3}
            maxLength={80}
            placeholder="Misalnya: GEMASTIK Cyber Security 2027"
            value={values.name}
            onChange={(e) => handleChange("name", e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "hint-name err-name" : "hint-name"}
            className={autoFillBorder("name")}
          />
          <p id="hint-name" className="text-xs text-muted-foreground">
            3–80 karakter.
          </p>
          <PesanGalatField id="err-name" pesan={errors.name} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="organizer">
              Penyelenggara <TandaWajib />
            </Label>
            {autoFilled.organizer && <BadgeAutoFill />}
          </div>
          <Input
            ref={organizerRef}
            id="organizer"
            name="organizer"
            required
            minLength={2}
            maxLength={80}
            placeholder="Misalnya: HMIF ITB / Kemendikbudristek"
            value={values.organizer}
            onChange={(e) => handleChange("organizer", e.target.value)}
            aria-invalid={Boolean(errors.organizer)}
            aria-describedby={errors.organizer ? "hint-organizer err-organizer" : "hint-organizer"}
            className={autoFillBorder("organizer")}
          />
          <p id="hint-organizer" className="text-xs text-muted-foreground">
            2–80 karakter.
          </p>
          <PesanGalatField id="err-organizer" pesan={errors.organizer} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="event_date">
                Tanggal lomba <TandaWajib />
              </Label>
              {autoFilled.event_date && <BadgeAutoFill />}
            </div>
            <Input
              ref={eventDateRef}
              id="event_date"
              name="event_date"
              type="date"
              required
              value={values.event_date}
              onChange={(e) => handleChange("event_date", e.target.value)}
              aria-invalid={Boolean(errors.event_date)}
              aria-describedby={errors.event_date ? "err-event_date" : undefined}
              className={autoFillBorder("event_date")}
            />
            <PesanGalatField id="err-event_date" pesan={errors.event_date} />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="register_deadline">
                Deadline pendaftaran <TandaWajib />
              </Label>
              {autoFilled.register_deadline && <BadgeAutoFill />}
            </div>
            <Input
              ref={registerDeadlineRef}
              id="register_deadline"
              name="register_deadline"
              type="date"
              required
              value={values.register_deadline}
              onChange={(e) => handleChange("register_deadline", e.target.value)}
              aria-invalid={Boolean(errors.register_deadline)}
              aria-describedby={errors.register_deadline ? "err-register_deadline" : undefined}
              className={autoFillBorder("register_deadline")}
            />
            <PesanGalatField id="err-register_deadline" pesan={errors.register_deadline} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="prize_pool">
            Prize pool <span className="font-normal text-muted-foreground">(opsional)</span>
          </Label>
          <Input
            ref={prizePoolRef}
            id="prize_pool"
            name="prize_pool"
            maxLength={80}
            placeholder="Misalnya: Rp 10.000.000"
            value={values.prize_pool}
            onChange={(e) => handleChange("prize_pool", e.target.value)}
            aria-invalid={Boolean(errors.prize_pool)}
            aria-describedby={errors.prize_pool ? "err-prize_pool" : undefined}
          />
          <PesanGalatField id="err-prize_pool" pesan={errors.prize_pool} />
        </div>
      </section>

      {/* Bagian 2: Tautan & Poster */}
      <section
        aria-labelledby="sec-tautan-poster"
        className="flex flex-col gap-5 border-t border-border/70 pt-6"
      >
        <div>
          <h2 id="sec-tautan-poster" className="text-base font-semibold text-foreground">
            Tautan &amp; Poster
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Semua tautan bersifat opsional dan harus menggunakan protokol https://.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="link_resmi">
            Link resmi <span className="font-normal text-muted-foreground">(opsional)</span>
          </Label>
          <Input
            ref={linkResmiRef}
            id="link_resmi"
            name="link_resmi"
            type="url"
            maxLength={300}
            placeholder="https://..."
            value={values.link_resmi}
            onChange={(e) => handleChange("link_resmi", e.target.value)}
            aria-invalid={Boolean(errors.link_resmi)}
            aria-describedby={errors.link_resmi ? "err-link_resmi" : undefined}
          />
          <PesanGalatField id="err-link_resmi" pesan={errors.link_resmi} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="postingan_resmi">
              Postingan resmi <span className="font-normal text-muted-foreground">(opsional)</span>
            </Label>
            {autoFilled.postingan_resmi && <BadgeAutoFill />}
          </div>
          <Input
            ref={postinganResmiRef}
            id="postingan_resmi"
            name="postingan_resmi"
            type="url"
            maxLength={300}
            placeholder="https://www.instagram.com/p/..."
            value={values.postingan_resmi}
            onChange={(e) => handleChange("postingan_resmi", e.target.value)}
            aria-invalid={Boolean(errors.postingan_resmi)}
            aria-describedby={errors.postingan_resmi ? "err-postingan_resmi" : undefined}
            className={autoFillBorder("postingan_resmi")}
          />
          <PesanGalatField id="err-postingan_resmi" pesan={errors.postingan_resmi} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="poster_url">
            URL Poster <span className="font-normal text-muted-foreground">(opsional)</span>
          </Label>
          <Input
            ref={posterUrlRef}
            id="poster_url"
            name="poster_url"
            type="url"
            maxLength={300}
            placeholder="https://.../poster.jpg"
            value={values.poster_url}
            onChange={(e) => handleChange("poster_url", e.target.value)}
            aria-invalid={Boolean(errors.poster_url)}
            aria-describedby={errors.poster_url ? "hint-poster_url err-poster_url" : "hint-poster_url"}
          />
          <p id="hint-poster_url" className="text-xs text-muted-foreground">
            {trimmedPosterUrl && !posterValid && !errors.poster_url
              ? "Pratinjau tampil otomatis setelah URL https:// yang valid dimasukkan."
              : "Tempel tautan langsung ke gambar (https://) untuk melihat pratinjau."}
          </p>
          <PesanGalatField id="err-poster_url" pesan={errors.poster_url} />

          {posterValid && (
            <div className="mt-1 flex flex-col gap-2">
              {posterState === "error" ? (
                <div
                  role="status"
                  className="flex w-full max-w-xs items-start gap-2.5 rounded-xl border border-danger-border/45 bg-danger-border/10 p-4 text-sm text-destructive"
                >
                  <ImageOff aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <div className="flex flex-col gap-0.5">
                    <p className="font-medium">Gambar tidak bisa dimuat dari URL ini</p>
                    <p className="text-xs text-foreground/80">
                      Pastikan URL mengarah langsung ke file gambar publik dan tidak diblokir.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative aspect-[16/9] w-full max-w-xs overflow-hidden rounded-xl border border-border bg-secondary/60">
                    {posterState === "loading" && (
                      <div
                        role="status"
                        className="absolute inset-0 flex items-center justify-center gap-2 bg-secondary/80 text-xs text-muted-foreground"
                      >
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                        <span>Memuat pratinjau...</span>
                      </div>
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      key={trimmedPosterUrl}
                      src={trimmedPosterUrl}
                      alt="Pratinjau poster lomba"
                      referrerPolicy="no-referrer"
                      onLoad={() => setPosterStatus({ url: trimmedPosterUrl, state: "loaded" })}
                      onError={() => setPosterStatus({ url: trimmedPosterUrl, state: "error" })}
                      className={`h-full w-full object-cover transition-opacity duration-150 ${
                        posterState === "loaded" ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  </div>
                  <p role="status" className="text-xs text-muted-foreground">
                    {posterState === "loaded"
                      ? "Pratinjau poster — berhasil dimuat."
                      : "Pratinjau poster"}
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Bagian 3: Jadwal & Kualifikasi */}
      <section
        aria-labelledby="sec-jadwal-kualifikasi"
        className="flex flex-col gap-5 border-t border-border/70 pt-6"
      >
        <div>
          <h2 id="sec-jadwal-kualifikasi" className="text-base font-semibold text-foreground">
            Jadwal &amp; Kualifikasi
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Tulis satu poin per baris agar mudah dipindai peserta di halaman detail lomba.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="jadwal">
            Jadwal <span className="font-normal text-muted-foreground">(opsional, satu baris per item)</span>
          </Label>
          <TeksBerhitung
            key={jadwalKey}
            id="jadwal"
            name="jadwal"
            rows={4}
            maxLength={1000}
            defaultValue={v.jadwal ?? ""}
            placeholder={"Contoh:\n10 Feb 2027 — Batas pendaftaran\n15 Feb 2027 — Technical meeting"}
            invalid={Boolean(errors.jadwal)}
            describedBy={errors.jadwal ? "err-jadwal" : undefined}
          />
          <PesanGalatField id="err-jadwal" pesan={errors.jadwal} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="kualifikasi">
            Kualifikasi <span className="font-normal text-muted-foreground">(opsional, satu baris per item)</span>
          </Label>
          <TeksBerhitung
            key={kualifikasiKey}
            id="kualifikasi"
            name="kualifikasi"
            rows={4}
            maxLength={1000}
            defaultValue={v.kualifikasi ?? ""}
            placeholder={"Contoh:\nMahasiswa aktif S1/D3\nTim terdiri dari 2–3 orang"}
            invalid={Boolean(errors.kualifikasi)}
            describedBy={errors.kualifikasi ? "err-kualifikasi" : undefined}
          />
          <PesanGalatField id="err-kualifikasi" pesan={errors.kualifikasi} />
        </div>
      </section>

      <PesanAksi teks={state.error} />

      <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-6 sm:flex-row sm:items-center sm:justify-end">
        <Link href="/admin/lomba" className={`${GAYA.sekunder} w-full sm:w-auto`}>
          Batal
        </Link>
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? (
            <>
              <Loader2 aria-hidden="true" className="animate-spin" />
              <span>Menyimpan...</span>
            </>
          ) : (
            "Simpan lomba"
          )}
        </Button>
      </div>
    </form>
  );
}
