"use client";

import { useActionState } from "react";
import { ubahTim, type UbahTimState } from "./actions";
import PilihKategori from "@/components/pilih-kategori";
import { GAYA } from "@/lib/gaya";

type Awal = { name: string; link_kontak: string; categories: string[]; cari: string };

const FIELD = "h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]";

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
    <form action={formAksi} className="mt-3 flex flex-col gap-3" noValidate>
      <input type="hidden" name="team_id" value={timId} />

      <label htmlFor={`ubah-nama-${timId}`} className="text-sm font-medium">Nama tim (2–40 karakter)</label>
      <input id={`ubah-nama-${timId}`} name="name" required maxLength={40} defaultValue={v.name} aria-invalid={!!err.name} aria-describedby={err.name ? `err-nama-${timId}` : undefined} className={FIELD} />
      {err.name && <p id={`err-nama-${timId}`} role="alert" className="text-sm text-[#FF8FA3]">{err.name}</p>}

      <PilihKategori terpilih={v.categories} galat={err.categories} idGalat={`err-kategori-${timId}`} />

      <label htmlFor={`ubah-cari-${timId}`} className="text-sm font-medium">Cari berapa anggota lagi?</label>
      <select id={`ubah-cari-${timId}`} name="cari" defaultValue={v.cari} aria-invalid={!!err.cari} className={FIELD}>
        {pilihanCari.map((c) => (
          <option key={c} value={c}>{c === 0 ? "Tidak cari lagi (tim penuh)" : `${c} orang`}</option>
        ))}
      </select>
      <p className="text-xs text-[#B8B5D9]">Dihitung dari anggota yang sudah masuk. Tim maksimal 3 orang termasuk ketua.</p>
      {err.cari && <p role="alert" className="text-sm text-[#FF8FA3]">{err.cari}</p>}

      <label htmlFor={`ubah-link-${timId}`} className="text-sm font-medium">Link kontak tim (opsional, https)</label>
      <input id={`ubah-link-${timId}`} name="link_kontak" type="url" maxLength={300} defaultValue={v.link_kontak} aria-invalid={!!err.link_kontak} aria-describedby={err.link_kontak ? `err-link-${timId}` : undefined} className={FIELD} />
      {err.link_kontak && <p id={`err-link-${timId}`} role="alert" className="text-sm text-[#FF8FA3]">{err.link_kontak}</p>}

      {state.error && <p role="alert" className="text-sm text-[#FF8FA3]">{state.error}</p>}

      <button type="submit" disabled={pending} className={`self-start ${GAYA.primer}`}>
        {pending ? "Menyimpan..." : "Simpan perubahan"}
      </button>
    </form>
  );
}
