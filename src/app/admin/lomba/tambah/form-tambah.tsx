"use client";

import { useActionState } from "react";
import { tambahLomba, type TambahState } from "./actions";
import TombolAksiBawaan from "@/components/tombol-aksi";
import { GAYA } from "@/lib/gaya";

const FIELD = "h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF]";

export default function FormTambah() {
  const [state, aksi] = useActionState<TambahState, FormData>(tambahLomba, {});
  // Setelah galat, isian yang dikirim dipakai lagi. Tanpa itu React mengosongkan form.
  const v = state.nilai ?? {};

  return (
    <form action={aksi} className="flex flex-col gap-4">
      {state.error && <p role="alert" className="text-sm text-[#FF8FA3]">{state.error}</p>}

      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="text-sm font-medium">Nama lomba (3–80 karakter)</label>
        <input id="name" name="name" required minLength={3} maxLength={80} defaultValue={v.name ?? ""} className={FIELD} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="organizer" className="text-sm font-medium">Penyelenggara (2–80 karakter)</label>
        <input id="organizer" name="organizer" required minLength={2} maxLength={80} defaultValue={v.organizer ?? ""} className={FIELD} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="event_date" className="text-sm font-medium">Tanggal lomba</label>
        <input id="event_date" name="event_date" type="date" required defaultValue={v.event_date ?? ""} className={FIELD} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="register_deadline" className="text-sm font-medium">Deadline pendaftaran</label>
        <input id="register_deadline" name="register_deadline" type="date" required defaultValue={v.register_deadline ?? ""} className={FIELD} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="prize_pool" className="text-sm font-medium">Prize pool (opsional)</label>
        <input id="prize_pool" name="prize_pool" maxLength={80} defaultValue={v.prize_pool ?? ""} className={FIELD} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="link_resmi" className="text-sm font-medium">Link resmi (opsional, https)</label>
        <input id="link_resmi" name="link_resmi" type="url" maxLength={300} placeholder="https://" defaultValue={v.link_resmi ?? ""} className={FIELD} />
      </div>
      <TombolAksiBawaan className={`self-start ${GAYA.primer}`} teksPending="Menyimpan...">Simpan lomba</TombolAksiBawaan>
    </form>
  );
}
