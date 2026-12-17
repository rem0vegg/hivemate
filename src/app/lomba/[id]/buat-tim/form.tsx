"use client";

import { useActionState } from "react";
import { buatTim, type BuatTimState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PilihKategori from "@/components/pilih-kategori";

export default function FormBuatTim({ competitionId }: { competitionId: string }) {
  const aksi = buatTim.bind(null, competitionId);
  const [state, formAksi, pending] = useActionState<BuatTimState, FormData>(aksi, {});
  const err = state.fieldErrors ?? {};

  return (
    <form action={formAksi} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nama tim</Label>
        <Input id="name" name="name" maxLength={40} required defaultValue={state.nilai?.name ?? ""} aria-invalid={!!err.name} />
        {err.name && <p role="alert" className="text-sm text-[#FF8FA3]">{err.name}</p>}
      </div>

      <PilihKategori terpilih={state.nilai?.categories ?? []} galat={err.categories} idGalat="err-kategori" />

      <div className="flex flex-col gap-2">
        <Label htmlFor="cari">Cari berapa anggota lagi?</Label>
        <select id="cari" name="cari" required defaultValue={state.nilai?.cari ?? "2"} aria-invalid={!!err.cari} className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]">
          <option value="1">1 orang</option>
          <option value="2">2 orang</option>
        </select>
        <p className="text-xs text-[#B8B5D9]">Kamu sebagai ketua sudah terhitung. Tim maksimal 3 orang.</p>
        {err.cari && <p role="alert" className="text-sm text-[#FF8FA3]">{err.cari}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="link_kontak">Link kontak tim (opsional)</Label>
        <Input id="link_kontak" name="link_kontak" type="url" placeholder="https://" maxLength={300} defaultValue={state.nilai?.link_kontak ?? ""} aria-invalid={!!err.link_kontak} />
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
