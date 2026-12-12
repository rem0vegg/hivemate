"use client";

import { useActionState } from "react";
import { buatTim, type BuatTimState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIES } from "@/lib/constants";

export default function FormBuatTim({ competitionId }: { competitionId: string }) {
  const aksi = buatTim.bind(null, competitionId);
  const [state, formAksi, pending] = useActionState<BuatTimState, FormData>(aksi, {});
  const err = state.fieldErrors ?? {};

  return (
    <form action={formAksi} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nama tim</Label>
        <Input id="name" name="name" maxLength={40} required aria-invalid={!!err.name} />
        {err.name && <p role="alert" className="text-sm text-[#FF8FA3]">{err.name}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="category">Kategori</Label>
        <select id="category" name="category" required aria-invalid={!!err.category} className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]">
          <option value="">Pilih kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {err.category && <p role="alert" className="text-sm text-[#FF8FA3]">{err.category}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="slot_total">Jumlah anggota tim</Label>
        <Input id="slot_total" name="slot_total" type="number" min={2} max={3} defaultValue={3} required aria-invalid={!!err.slot_total} />
        {err.slot_total && <p role="alert" className="text-sm text-[#FF8FA3]">{err.slot_total}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="link_kontak">Link kontak tim (opsional)</Label>
        <Input id="link_kontak" name="link_kontak" type="url" placeholder="https://" maxLength={300} aria-invalid={!!err.link_kontak} />
        <p className="text-xs text-[#B8B5D9]">Link grup chat di luar aplikasi. Hanya anggota dan ketua yang bisa melihatnya.</p>
        {err.link_kontak && <p role="alert" className="text-sm text-[#FF8FA3]">{err.link_kontak}</p>}
      </div>

      {state.error && !state.fieldErrors && <p role="alert" className="text-sm text-[#FF8FA3]">{state.error}</p>}

      <Button type="submit" disabled={pending} className="h-11 bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]">
        {pending ? "Membuat tim..." : "Buat tim"}
      </Button>
    </form>
  );
}
