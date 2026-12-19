"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { ajukanUsulan, type UsulanState } from "./actions";
import { parseUsulan } from "@/lib/parse-lomba";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PesanAksi from "@/components/pesan-aksi";

const awal: UsulanState = {};

type FieldName =
  | "name"
  | "organizer"
  | "event_date"
  | "register_deadline"
  | "postingan_resmi";

const WAJIB: readonly FieldName[] = [
  "name",
  "organizer",
  "event_date",
  "register_deadline",
  "postingan_resmi",
];

const LABEL_FIELD: Record<FieldName, string> = {
  name: "Nama lomba",
  organizer: "Penyelenggara",
  event_date: "Tanggal lomba",
  register_deadline: "Deadline pendaftaran",
  postingan_resmi: "Link postingan lomba",
};

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const NILAI_KOSONG: Record<FieldName, string> = {
  name: "",
  organizer: "",
  event_date: "",
  register_deadline: "",
  postingan_resmi: "",
};

const TANDA_WAJIB = (
  <span aria-hidden="true" className="ml-0.5 text-destructive">
    *
  </span>
);

function validasiForm(
  vals: Record<FieldName, string>,
  hariIni: string,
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
    errs.event_date = "Tanggal acara belum valid.";
  } else if (eventDate < hariIni) {
    errs.event_date = "Lomba yang sudah lewat tanggalnya tidak bisa diusulkan.";
  }

  const deadline = vals.register_deadline.trim();
  if (!deadline) {
    errs.register_deadline = "Deadline pendaftaran wajib diisi.";
  } else if (!POLA_TANGGAL.test(deadline)) {
    errs.register_deadline = "Deadline pendaftaran belum valid.";
  } else if (POLA_TANGGAL.test(eventDate) && deadline > eventDate) {
    errs.register_deadline = "Deadline pendaftaran tidak boleh setelah tanggal lomba.";
  }

  const link = vals.postingan_resmi.trim();
  if (!link) {
    errs.postingan_resmi = "Link postingan lomba wajib diisi.";
  } else if (link.length > 300) {
    errs.postingan_resmi = "Link postingan maksimal 300 karakter.";
  } else {
    let validHttps = false;
    try {
      validHttps = new URL(link).protocol === "https:";
    } catch {
      validHttps = false;
    }
    if (!validHttps) {
      errs.postingan_resmi = "Link postingan harus diawali https://.";
    }
  }

  return errs;
}

type StatusParse =
  | { jenis: "sukses"; judul: string; detail: string }
  | { jenis: "info"; judul: string; detail?: string };

export default function FormUsulan({
  hariIni,
  terpakaiBulanIni,
  kuotaMaks = 3,
}: {
  hariIni: string;
  terpakaiBulanIni: number;
  kuotaMaks?: number;
}) {
  const [state, aksi, pending] = useActionState(ajukanUsulan, awal);

  const [values, setValues] = useState<Record<FieldName, string>>(NILAI_KOSONG);
  const [clientErrors, setClientErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [clearedServerErrors, setClearedServerErrors] = useState<{
    forState: UsulanState;
    fields: Partial<Record<FieldName, boolean>>;
  }>({ forState: awal, fields: {} });

  const [bukaParser, setBukaParser] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");
  const [statusParse, setStatusParse] = useState<StatusParse | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const organizerRef = useRef<HTMLInputElement>(null);
  const eventDateRef = useRef<HTMLInputElement>(null);
  const registerDeadlineRef = useRef<HTMLInputElement>(null);
  const postinganResmiRef = useRef<HTMLInputElement>(null);

  const inputRefs: Record<FieldName, RefObject<HTMLInputElement | null>> = {
    name: nameRef,
    organizer: organizerRef,
    event_date: eventDateRef,
    register_deadline: registerDeadlineRef,
    postingan_resmi: postinganResmiRef,
  };

  // Fokus otomatis ke bidang pertama yang ditolak server tanpa memanggil setState di dalam effect.
  useEffect(() => {
    const serverErrs = state.fieldErrors;
    if (!serverErrs) return;
    const refs: Record<FieldName, RefObject<HTMLInputElement | null>> = {
      name: nameRef,
      organizer: organizerRef,
      event_date: eventDateRef,
      register_deadline: registerDeadlineRef,
      postingan_resmi: postinganResmiRef,
    };
    const firstServerInvalid = WAJIB.find((k) => Boolean(serverErrs[k]));
    if (firstServerInvalid) {
      refs[firstServerInvalid].current?.focus();
    }
  }, [state]);

  const getError = (k: FieldName): string | undefined =>
    clientErrors[k] ??
    (clearedServerErrors.forState === state && clearedServerErrors.fields[k]
      ? undefined
      : state.fieldErrors?.[k]);

  function handleChange(field: FieldName, nextValue: string) {
    const nextValues: Record<FieldName, string> = {
      ...values,
      [field]: nextValue,
    };
    setValues(nextValues);

    const fieldsToCheck: FieldName[] =
      field === "event_date" || field === "register_deadline"
        ? ["event_date", "register_deadline"]
        : [field];

    setClearedServerErrors((prev) => {
      const base = prev.forState === state ? prev.fields : {};
      const nextFields = { ...base };
      for (const f of fieldsToCheck) nextFields[f] = true;
      return { forState: state, fields: nextFields };
    });

    if (fieldsToCheck.some((f) => Boolean(clientErrors[f]))) {
      const latest = validasiForm(nextValues, hariIni);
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

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    const errs = validasiForm(values, hariIni);
    const firstInvalid = WAJIB.find((k) => Boolean(errs[k]));
    if (firstInvalid) {
      e.preventDefault();
      setClientErrors(errs);
      inputRefs[firstInvalid].current?.focus();
      return;
    }
    setClientErrors({});
  }

  function terapkanHasilParse(teks: string) {
    const hasil = parseUsulan(teks);
    const terbaca = WAJIB.filter((k) => Boolean(hasil[k]));

    if (terbaca.length === 0) {
      setStatusParse({
        jenis: "info",
        judul: "Tidak ada info lomba yang dikenali dari caption ini.",
        detail:
          "Pastikan teks memuat tanggal atau link https://, atau isi bidang di bawah secara manual.",
      });
      return;
    }

    // Hanya isian yang masih kosong. Yang sudah diketik user tidak boleh tertimpa.
    const terisiOtomatis = terbaca.filter((k) => values[k].trim() === "");

    if (terisiOtomatis.length === 0) {
      setStatusParse({
        jenis: "info",
        judul: "Isian yang bisa dibaca dari caption sudah terisi, jadi tidak ada yang diubah.",
        detail: "Kosongkan kolom tertentu dulu jika ingin mengisinya ulang dari caption.",
      });
      return;
    }

    const nextValues: Record<FieldName, string> = { ...values };
    for (const k of terisiOtomatis) {
      const nilaiBaru = hasil[k];
      if (nilaiBaru) nextValues[k] = nilaiBaru;
    }
    setValues(nextValues);

    setClientErrors((prev) => {
      const next = { ...prev };
      for (const k of terisiOtomatis) delete next[k];
      return next;
    });

    setClearedServerErrors((prev) => {
      const base = prev.forState === state ? prev.fields : {};
      const nextFields = { ...base };
      for (const k of terisiOtomatis) nextFields[k] = true;
      return { forState: state, fields: nextFields };
    });

    const daftarTerisi = terisiOtomatis.map((k) => LABEL_FIELD[k]).join(", ");
    const belumTerisi = WAJIB.filter((k) => !nextValues[k].trim());
    setStatusParse({
      jenis: "sukses",
      judul: `${terisiOtomatis.length} bidang kosong diisi otomatis: ${daftarTerisi}.`,
      detail:
        belumTerisi.length > 0
          ? `Isian yang sudah kamu tulis tidak diubah. Periksa kembali hasilnya dan lengkapi manual: ${belumTerisi.map((k) => LABEL_FIELD[k]).join(", ")}.`
          : "Isian yang sudah kamu tulis tidak diubah. Semua bidang wajib sudah terisi — periksa kembali sebelum mengirim.",
    });
  }

  async function handleTempelDanIsi() {
    if (deskripsi.trim()) {
      terapkanHasilParse(deskripsi);
      return;
    }

    try {
      const teksClipboard = await navigator.clipboard?.readText();
      if (teksClipboard && teksClipboard.trim()) {
        const dipotong = teksClipboard.slice(0, 5000);
        setDeskripsi(dipotong);
        terapkanHasilParse(dipotong);
        return;
      }
    } catch {
      // Akses clipboard tidak tersedia atau ditolak; arahkan user menempel manual.
    }

    textareaRef.current?.focus();
    setStatusParse({
      jenis: "info",
      judul: "Tempel caption ke kotak di atas terlebih dahulu, lalu klik tombol ini.",
    });
  }

  function handleBersihkanCaption() {
    setDeskripsi("");
    setStatusParse(null);
    textareaRef.current?.focus();
  }

  const terisiCount = WAJIB.filter((k) => values[k].trim() !== "").length;
  const sisaKuota = Math.max(0, kuotaMaks - terpakaiBulanIni);

  const errName = getError("name");
  const errOrganizer = getError("organizer");
  const errEventDate = getError("event_date");
  const errRegisterDeadline = getError("register_deadline");
  const errPostinganResmi = getError("postingan_resmi");

  const deskripsiPostingan = errPostinganResmi
    ? "hint-postingan_resmi err-postingan_resmi"
    : "hint-postingan_resmi";

  return (
    <form
      action={aksi}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
      noValidate
    >
      {/* Helper opsional terpisah secara visual agar tidak membingungkan dengan bidang wajib */}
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
                  Isi otomatis dari caption
                </span>
                <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  Opsional
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Tempel caption Instagram atau poster untuk mengisi bidang di bawah secara otomatis.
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
              <Label htmlFor="deskripsi">Tempel caption atau deskripsi lomba</Label>
              <textarea
                ref={textareaRef}
                id="deskripsi"
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                maxLength={5000}
                rows={4}
                placeholder="Contoh: Hivemate CTF 2027 diselenggarakan oleh HMIF. Batas pendaftaran 10 Jan 2027, pelaksanaan 20 Jan 2027. https://www.instagram.com/p/..."
                className="w-full rounded-lg border border-[#6E6EA8] bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-placeholder transition-colors focus-visible:border-accent-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={handleTempelDanIsi}>
                <Wand2 aria-hidden="true" />
                <span>Tempel &amp; isi otomatis</span>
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
                <div className="flex flex-col gap-0.5">
                  <p
                    className={
                      statusParse.jenis === "sukses"
                        ? "font-medium text-success"
                        : "text-muted-foreground"
                    }
                  >
                    {statusParse.judul}
                  </p>
                  {statusParse.detail && (
                    <p
                      className={
                        statusParse.jenis === "sukses"
                          ? "text-xs text-foreground/90"
                          : "text-xs text-muted-foreground"
                      }
                    >
                      {statusParse.detail}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Header bidang wajib + indikator progres non-intrusif */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Detail lomba</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tanda <span className="text-destructive">*</span> wajib diisi.
            </p>
          </div>
          <p
            aria-live="polite"
            className={`text-xs font-medium tabular-nums ${
              terisiCount === WAJIB.length ? "text-success" : "text-muted-foreground"
            }`}
          >
            {terisiCount} dari {WAJIB.length} bidang wajib terisi
          </p>
        </div>
        <div aria-hidden="true" className="grid h-1.5 grid-cols-5 gap-1.5">
          {WAJIB.map((k, idx) => (
            <span
              key={k}
              className={`rounded-full transition-colors ${
                idx < terisiCount
                  ? terisiCount === WAJIB.length
                    ? "bg-success"
                    : "bg-accent-link"
                  : "bg-muted"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">
            Nama lomba{TANDA_WAJIB}
          </Label>
          <Input
            ref={nameRef}
            id="name"
            name="name"
            maxLength={80}
            required
            placeholder="Misalnya: GEMASTIK Cyber Security 2027"
            value={values.name}
            onChange={(e) => handleChange("name", e.target.value)}
            aria-invalid={Boolean(errName)}
            aria-describedby={errName ? "err-name" : undefined}
          />
          {errName && (
            <p id="err-name" role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{errName}</span>
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="organizer">
            Penyelenggara{TANDA_WAJIB}
          </Label>
          <Input
            ref={organizerRef}
            id="organizer"
            name="organizer"
            maxLength={80}
            required
            placeholder="Misalnya: Kemendikbudristek / HMIF ITB"
            value={values.organizer}
            onChange={(e) => handleChange("organizer", e.target.value)}
            aria-invalid={Boolean(errOrganizer)}
            aria-describedby={errOrganizer ? "err-organizer" : undefined}
          />
          {errOrganizer && (
            <p id="err-organizer" role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{errOrganizer}</span>
            </p>
          )}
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
              min={hariIni}
              required
              value={values.event_date}
              onChange={(e) => handleChange("event_date", e.target.value)}
              aria-invalid={Boolean(errEventDate)}
              aria-describedby={errEventDate ? "err-event_date" : undefined}
            />
            {errEventDate && (
              <p id="err-event_date" role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{errEventDate}</span>
              </p>
            )}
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
              aria-invalid={Boolean(errRegisterDeadline)}
              aria-describedby={errRegisterDeadline ? "err-register_deadline" : undefined}
            />
            {errRegisterDeadline && (
              <p
                id="err-register_deadline"
                role="alert"
                className="flex items-start gap-1.5 text-sm text-destructive"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{errRegisterDeadline}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="postingan_resmi">
            Link postingan lomba{TANDA_WAJIB}
          </Label>
          <p id="hint-postingan_resmi" className="text-xs text-muted-foreground">
            Harus diawali https://. Admin memakai link ini untuk memverifikasi usulan.
          </p>
          <Input
            ref={postinganResmiRef}
            id="postingan_resmi"
            name="postingan_resmi"
            type="url"
            maxLength={300}
            placeholder="https://www.instagram.com/p/..."
            required
            value={values.postingan_resmi}
            onChange={(e) => handleChange("postingan_resmi", e.target.value)}
            aria-invalid={Boolean(errPostinganResmi)}
            aria-describedby={deskripsiPostingan}
          />
          {errPostinganResmi && (
            <p
              id="err-postingan_resmi"
              role="alert"
              className="flex items-start gap-1.5 text-sm text-destructive"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{errPostinganResmi}</span>
            </p>
          )}
        </div>
      </div>

      {state.error && !state.fieldErrors && (
        state.lombaMirip ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-danger-border/45 bg-danger-border/10 p-4"
          >
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-destructive"
            />
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-destructive">
                Lomba serupa sudah ada di katalog
              </p>
              <p className="text-sm text-foreground/90">{state.error}</p>
              <Link
                href={`/lomba/${state.lombaMirip.id}`}
                className="inline-flex min-h-9 w-fit items-center gap-1.5 text-sm font-medium text-accent-link underline decoration-accent-link/50 underline-offset-4 transition-colors hover:text-foreground hover:decoration-accent-link focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
              >
                <span>Lihat {state.lombaMirip.name}</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        ) : (
          <PesanAksi teks={state.error} />
        )
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-5">
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent-link" />
          <span>
            Mengirim usulan memakai 1 dari {kuotaMaks} kuota bulanan (sisa {sisaKuota}). Usulan
            yang dibatalkan tetap dihitung ke kuota.
          </span>
        </p>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? (
            <>
              <Loader2 aria-hidden="true" className="animate-spin" />
              <span>Mengirim usulan...</span>
            </>
          ) : (
            "Kirim usulan"
          )}
        </Button>
      </div>
    </form>
  );
}
