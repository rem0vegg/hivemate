"use client";

import { useActionState } from "react";
import { ubahTim, type UbahTimState } from "./actions";
import PilihKategori from "@/components/pilih-kategori";
import PesanAksi from "@/components/pesan-aksi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GAYA } from "@/lib/gaya";

type Awal = { name: string; link_kontak: string; categories: string[]; cari: string };

export default function FormUbahTim({
  competitionId,
  timId,
  awal,
  pilihanCari,
}: {
  competitionId: string;
  timId: string;
  awal: Awal;
  // Jumlah anggota yang bisa dicari: hanya yang membuat total tim 2 atau 3.
  pilihanCari: number[];
}) {
  const aksi = ubahTim.bind(null, competitionId);
  const [state, formAksi, pending] = useActionState<UbahTimState, FormData>(aksi, {});
  const err = state.fieldErrors ?? {};
  // Setelah galat, isian yang dikirim dipakai lagi. Tanpa itu React mengosongkan form.
  const v = state.nilai ?? awal;

  return (
    <form action={formAksi} className="flex flex-col gap-4 rounded-xl border border-[#353566] bg-[#14142B] p-4" noValidate>
      <input type="hidden" name="team_id" value={timId} />

      <div className="flex flex-col gap-2">
        <Label htmlFor={`ubah-nama-${timId}`}>Nama tim (2–40 karakter)</Label>
        <Input
          id={`ubah-nama-${timId}`}
          name="name"
          required
          maxLength={40}
          defaultValue={v.name}
          aria-invalid={!!err.name}
          aria-describedby={err.name ? `err-nama-${timId}` : undefined}
        />
        {err.name && <p id={`err-nama-${timId}`} role="alert" className="text-sm text-[#FF8FA3]">{err.name}</p>}
      </div>

      <PilihKategori terpilih={v.categories} galat={err.categories} idGalat={`err-kategori-${timId}`} />

      <div className="flex flex-col gap-2">
        <Label htmlFor={`ubah-cari-${timId}`}>Cari berapa anggota lagi?</Label>
        <select
          id={`ubah-cari-${timId}`}
          name="cari"
          defaultValue={v.cari}
          aria-invalid={!!err.cari}
          aria-describedby={err.cari ? `err-cari-${timId}` : undefined}
          className={GAYA.field}
        >
          {pilihanCari.map((c) => (
            <option key={c} value={c}>{c === 0 ? "Tidak cari lagi (tim penuh)" : `${c} orang`}</option>
          ))}
        </select>
        <p className="text-xs text-[#B8B5D9]">Dihitung dari anggota yang sudah masuk. Tim maksimal 3 orang termasuk ketua.</p>
        {err.cari && <p id={`err-cari-${timId}`} role="alert" className="text-sm text-[#FF8FA3]">{err.cari}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`ubah-link-${timId}`}>Link kontak tim (opsional, https)</Label>
        <Input
          id={`ubah-link-${timId}`}
          name="link_kontak"
          type="url"
          maxLength={300}
          placeholder="https://"
          defaultValue={v.link_kontak}
          aria-invalid={!!err.link_kontak}
          aria-describedby={err.link_kontak ? `err-link-${timId}` : undefined}
        />
        {err.link_kontak && <p id={`err-link-${timId}`} role="alert" className="text-sm text-[#FF8FA3]">{err.link_kontak}</p>}
      </div>

      <PesanAksi teks={state.error} />

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Menyimpan..." : "Simpan perubahan"}
      </Button>
    </form>
  );
}
