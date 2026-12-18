"use client";

import { Check } from "lucide-react";
import { useActionState } from "react";
import { keluar, simpanProfil, type ProfilState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LEVELS } from "@/lib/constants";
import { PilihBatch } from "@/components/pilih-batch";
import PilihKategori from "@/components/pilih-kategori";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import { GAYA } from "@/lib/gaya";

const awal: ProfilState = {};

export default function FormLengkapi({ tahunIni }: { tahunIni: number }) {
  const [state, aksi, pending] = useActionState(simpanProfil, awal);
  const err = state.fieldErrors ?? {};
  // Setelah error, isian dari server dipakai lagi supaya tidak hilang.
  const v = state.nilai ?? { display_name: "", batch_year: "", level: "", categories: [] as string[] };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 p-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#B8B5D9]">Profil baru</p>
        <h1 className="mt-2 text-3xl font-semibold">Lengkapi profil dulu.</h1>
        <p className="mt-2 text-sm text-[#B8B5D9]">Isi sekitar satu menit.</p>
        <p className="mt-2 text-sm text-[#B8B5D9]">
          Username, angkatan, level, kategori, dan email BINUS kamu terlihat oleh pengguna lain yang sudah masuk.
        </p>
      </div>

      <form action={aksi} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="display_name">Username</Label>
          <Input
            id="display_name"
            name="display_name"
            maxLength={30}
            required
            defaultValue={v.display_name}
            aria-invalid={!!err.display_name}
            aria-describedby={err.display_name ? "err-display_name" : undefined}
          />
          {err.display_name && <p id="err-display_name" role="alert" className="text-sm text-[#FF8FA3]">{err.display_name}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="batch_year">Angkatan</Label>
          <PilihBatch
            id="batch_year"
            defaultValue={v.batch_year}
            invalid={!!err.batch_year}
            describedBy={err.batch_year ? "err-batch_year" : undefined}
            tahunIni={tahunIni}
          />
          {err.batch_year && <p id="err-batch_year" role="alert" className="text-sm text-[#FF8FA3]">{err.batch_year}</p>}
        </div>

        <fieldset className="flex flex-col gap-2" aria-describedby={err.level ? "err-level" : undefined}>
          <legend className="text-sm font-medium">Level</legend>
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((l) => (
              <label
                key={l}
                className="group flex h-11 cursor-pointer items-center rounded-lg border border-[#6E6EA8] bg-[#1C1C3A]/50 px-4 text-sm transition-colors hover:border-[#A5A5D8] has-[:checked]:border-[#818CE4] has-[:checked]:bg-[#1B267E] has-[:checked]:text-[#F5F3FF] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#818CE4]/80"
              >
                <input type="radio" name="level" value={l} className="sr-only" required defaultChecked={v.level === l} />
                <Check aria-hidden="true" className="mr-1.5 hidden size-4 shrink-0 group-has-[:checked]:block" />
                {l}
              </label>
            ))}
          </div>
          {err.level && <p id="err-level" role="alert" className="text-sm text-[#FF8FA3]">{err.level}</p>}
        </fieldset>

        <PilihKategori
          terpilih={v.categories}
          galat={err.categories}
          idGalat="err-categories"
          label="Kategori (pilih minimal satu)"
        />

        {state.error && !state.fieldErrors && <PesanAksi teks={state.error} />}

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Menyimpan..." : "Mulai cari tim"}
        </Button>
      </form>

      {/* Jalan keluar bagi yang salah masuk dengan akun lain. */}
      <form action={keluar} className="border-t border-[#353566] pt-4">
        <TombolAksi className={GAYA.tautan} teksPending="Keluar...">
          Bukan kamu? Keluar
        </TombolAksi>
      </form>
    </main>
  );
}
