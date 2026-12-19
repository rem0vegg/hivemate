"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronDown, Pencil } from "lucide-react";
import { ubahTim, type UbahTimState } from "./actions";
import { MAKS_KATEGORI_TIM } from "@/lib/kategori";
import PilihKategori from "@/components/pilih-kategori";
import PesanAksi from "@/components/pesan-aksi";
import LencanaStatus from "@/components/lencana-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GAYA } from "@/lib/gaya";

type Awal = { name: string; link_kontak: string; categories: string[]; cari: string };

const MIN_NAMA = 2;
const MAKS_NAMA = 40;

function PesanGalatField({ id, pesan }: { id: string; pesan?: string }) {
  if (!pesan) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{pesan}</span>
    </p>
  );
}

export default function FormUbahTim({
  competitionId,
  timId,
  awal,
  pilihanCari,
  onBatal,
}: {
  competitionId: string;
  timId: string;
  awal: Awal;
  // Jumlah anggota yang bisa dicari: hanya yang membuat total tim 2 atau 3.
  pilihanCari: number[];
  onBatal?: () => void;
}) {
  const aksi = ubahTim.bind(null, competitionId);
  const [state, formAksi, pending] = useActionState<UbahTimState, FormData>(aksi, {});
  const err = state.fieldErrors ?? {};
  // Setelah galat, isian yang dikirim dipakai lagi. Tanpa itu React mengosongkan form.
  const v = state.nilai ?? awal;

  const [nama, setNama] = useState(v.name);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const fieldErrors = state.fieldErrors;
    if (!fieldErrors || !formRef.current) return;

    if (fieldErrors.name) {
      formRef.current.querySelector<HTMLElement>(`#ubah-nama-${timId}`)?.focus();
    } else if (fieldErrors.categories) {
      formRef.current.querySelector<HTMLElement>('input[name="categories"]')?.focus();
    } else if (fieldErrors.cari) {
      formRef.current.querySelector<HTMLElement>(`#ubah-cari-${timId}`)?.focus();
    } else if (fieldErrors.link_kontak) {
      formRef.current.querySelector<HTMLElement>(`#ubah-link-${timId}`)?.focus();
    }
  }, [state, timId]);

  const namaTerlaluPendek = nama.trim().length > 0 && nama.trim().length < MIN_NAMA;

  return (
    <form
      ref={formRef}
      action={formAksi}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
      noValidate
    >
      <input type="hidden" name="team_id" value={timId} />

      <p className="text-xs text-muted-foreground">
        <span className="font-semibold text-destructive" aria-hidden="true">
          *
        </span>{" "}
        Menandakan kolom wajib diisi.
      </p>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`ubah-nama-${timId}`}>
          Nama tim{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
          <span className="sr-only">(wajib diisi)</span>
        </Label>
        <Input
          id={`ubah-nama-${timId}`}
          name="name"
          required
          maxLength={MAKS_NAMA}
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          aria-invalid={!!err.name}
          aria-describedby={err.name ? `hint-nama-${timId} err-nama-${timId}` : `hint-nama-${timId}`}
        />
        <div className="flex items-start justify-between gap-3 text-xs">
          <p
            id={`hint-nama-${timId}`}
            className={namaTerlaluPendek ? "text-warning" : "text-muted-foreground"}
          >
            {namaTerlaluPendek
              ? `Minimal ${MIN_NAMA} karakter.`
              : `${MIN_NAMA}–${MAKS_NAMA} karakter, tampil di daftar tim.`}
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
        <PesanGalatField id={`err-nama-${timId}`} pesan={err.name} />
      </div>

      <div className="flex flex-col gap-1.5">
        <PilihKategori
          key={v.categories.join("|")}
          terpilih={v.categories}
          galat={err.categories}
          idGalat={`err-kategori-${timId}`}
          label={`Kategori tim * (pilih 1–${MAKS_KATEGORI_TIM})`}
        />
        <p className="text-xs text-muted-foreground">
          Pilih 1 sampai {MAKS_KATEGORI_TIM} kategori CTF yang dikuasai atau dicari tim.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`ubah-cari-${timId}`}>
          Cari berapa anggota lagi?{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
          <span className="sr-only">(wajib diisi)</span>
        </Label>
        <select
          key={v.cari}
          id={`ubah-cari-${timId}`}
          name="cari"
          defaultValue={v.cari}
          aria-invalid={!!err.cari}
          aria-describedby={err.cari ? `hint-cari-${timId} err-cari-${timId}` : `hint-cari-${timId}`}
          className={GAYA.field}
        >
          {pilihanCari.map((c) => (
            <option key={c} value={c}>
              {c === 0 ? "Tidak cari lagi (tim penuh)" : `${c} orang`}
            </option>
          ))}
        </select>
        <p id={`hint-cari-${timId}`} className="text-xs text-muted-foreground">
          Dihitung dari anggota yang sudah masuk. Tim maksimal 3 orang termasuk ketua.
        </p>
        <PesanGalatField id={`err-cari-${timId}`} pesan={err.cari} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`ubah-link-${timId}`}>Link kontak tim (opsional)</Label>
        <Input
          key={v.link_kontak}
          id={`ubah-link-${timId}`}
          name="link_kontak"
          type="url"
          maxLength={300}
          placeholder="https://"
          defaultValue={v.link_kontak}
          aria-invalid={!!err.link_kontak}
          aria-describedby={err.link_kontak ? `hint-link-${timId} err-link-${timId}` : `hint-link-${timId}`}
        />
        <p id={`hint-link-${timId}`} className="text-xs text-muted-foreground">
          Harus diawali https:// (mis. grup Discord, WhatsApp, atau LINE). Hanya terlihat oleh anggota tim.
        </p>
        <PesanGalatField id={`err-link-${timId}`} pesan={err.link_kontak} />
      </div>

      {state.error && <PesanAksi teks={state.error} />}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan perubahan"}
        </Button>
        {onBatal && (
          <Button type="button" variant="outline" onClick={onBatal} disabled={pending}>
            Batal
          </Button>
        )}
      </div>
    </form>
  );
}

export function BagianUbahTim({
  competitionId,
  timId,
  jumlahPelamar,
  awal,
  pilihanCari,
}: {
  competitionId: string;
  timId: string;
  jumlahPelamar: number;
  awal: Awal;
  pilihanCari: number[];
}) {
  const [terbuka, setTerbuka] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h4 className="text-sm font-semibold uppercase tracking-[0.04em] text-muted-foreground">
            Kelola tim
          </h4>
          <LencanaStatus jenis={jumlahPelamar > 0 ? "peringatan" : "netral"}>
            Pelamar menunggu: {jumlahPelamar}
          </LencanaStatus>
        </div>

        <button
          type="button"
          aria-expanded={terbuka}
          aria-controls={`panel-ubah-tim-${timId}`}
          onClick={() => setTerbuka((v) => !v)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-3.5 text-sm font-medium text-foreground transition-colors hover:border-ring hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
        >
          <Pencil aria-hidden="true" className="size-3.5 text-accent-link" />
          <span>{terbuka ? "Tutup ubah tim" : "Ubah tim"}</span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 text-muted-foreground transition-transform duration-150 ${
              terbuka ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {terbuka && (
        <div id={`panel-ubah-tim-${timId}`} className="w-full">
          <FormUbahTim
            competitionId={competitionId}
            timId={timId}
            awal={awal}
            pilihanCari={pilihanCari}
            onBatal={() => setTerbuka(false)}
          />
        </div>
      )}
    </div>
  );
}
