"use client";

import { useActionState } from "react";
import { simpanProfil, type ProfilState } from "./lengkapi/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIES, LEVELS } from "@/lib/constants";
import { PilihBatch } from "@/components/pilih-batch";

export type NilaiProfil = {
  display_name: string;
  batch_year: number;
  level: string;
  categories: string[];
};

const awal: ProfilState = {};

export default function FormProfil({ nilai }: { nilai: NilaiProfil }) {
  const [state, aksi, pending] = useActionState(simpanProfil, awal);
  const err = state.fieldErrors ?? {};
  // Setelah error, isian dari server dipakai; sebelum itu, nilai profil yang tersimpan.
  const v = state.nilai ?? {
    display_name: nilai.display_name,
    batch_year: String(nilai.batch_year),
    level: nilai.level,
    categories: nilai.categories,
  };

  return (
    <form action={aksi} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="kembali" value="profil" />

      <div className="flex flex-col gap-2">
        <Label htmlFor="display_name">Username</Label>
        <Input id="display_name" name="display_name" maxLength={30} required defaultValue={v.display_name} aria-invalid={!!err.display_name} />
        {err.display_name && <p role="alert" className="text-sm text-[#FF8FA3]">{err.display_name}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="batch_year">Angkatan</Label>
        <PilihBatch id="batch_year" defaultValue={v.batch_year} invalid={!!err.batch_year} />
        {err.batch_year && <p role="alert" className="text-sm text-[#FF8FA3]">{err.batch_year}</p>}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Level</legend>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <label key={l} className="flex h-11 cursor-pointer items-center rounded-lg border border-[#353566] px-4 text-sm has-[:checked]:border-[#818CE4] has-[:checked]:bg-[#1B267E] has-[:checked]:text-[#F5F3FF] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#818CE4]">
              <input type="radio" name="level" value={l} className="sr-only" required defaultChecked={v.level === l} />
              {l}
            </label>
          ))}
        </div>
        {err.level && <p role="alert" className="text-sm text-[#FF8FA3]">{err.level}</p>}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Kategori (pilih minimal satu)</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label key={c} className="flex min-h-11 cursor-pointer items-center rounded-lg border border-[#353566] px-4 text-sm has-[:checked]:border-[#818CE4] has-[:checked]:bg-[#1B267E] has-[:checked]:text-[#F5F3FF] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#818CE4]">
              <input type="checkbox" name="categories" value={c} className="sr-only" defaultChecked={v.categories.includes(c)} />
              {c}
            </label>
          ))}
        </div>
        {err.categories && <p role="alert" className="text-sm text-[#FF8FA3]">{err.categories}</p>}
      </fieldset>

      {state.error && <p role="alert" className="text-sm text-[#FF8FA3]">{state.error}</p>}

      <Button type="submit" disabled={pending} className="h-11 bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]">
        {pending ? "Menyimpan..." : "Simpan perubahan"}
      </Button>
    </form>
  );
}
