"use client";

import { useActionState } from "react";
import { ubahLomba, type UbahLombaState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PesanAksi from "@/components/pesan-aksi";
import TeksBerhitung from "@/components/teks-berhitung";

type Awal = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string;
  link_resmi: string;
  poster_url: string;
  jadwal: string;
  kualifikasi: string;
  postingan_resmi: string;
};

export default function FormUbahLomba({ awal }: { awal: Awal }) {
  const aksi = ubahLomba.bind(null, awal.id);
  const [state, formAksi, pending] = useActionState<UbahLombaState, FormData>(aksi, {});
  const v = state.nilai ?? awal;

  return (
    <form action={formAksi} className="flex flex-col gap-5" noValidate>
      <PesanAksi teks={state.error} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nama lomba (3–80 karakter)</Label>
        <Input id="name" name="name" required minLength={3} maxLength={80} defaultValue={v.name ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="organizer">Penyelenggara (2–80 karakter)</Label>
        <Input id="organizer" name="organizer" required minLength={2} maxLength={80} defaultValue={v.organizer ?? ""} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="event_date">Tanggal lomba</Label>
          <Input id="event_date" name="event_date" type="date" required defaultValue={v.event_date ?? ""} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="register_deadline">Deadline pendaftaran</Label>
          <Input id="register_deadline" name="register_deadline" type="date" required defaultValue={v.register_deadline ?? ""} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="prize_pool">Prize pool (opsional)</Label>
        <Input id="prize_pool" name="prize_pool" maxLength={80} defaultValue={v.prize_pool ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="link_resmi">Link resmi (opsional, https)</Label>
        <Input id="link_resmi" name="link_resmi" type="url" maxLength={300} placeholder="https://" defaultValue={v.link_resmi ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="postingan_resmi">Postingan resmi (opsional, link https pengumuman penyelenggara)</Label>
        <Input id="postingan_resmi" name="postingan_resmi" type="url" maxLength={300} placeholder="https://" defaultValue={v.postingan_resmi ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="poster_url">Poster (opsional, link gambar https)</Label>
        <Input id="poster_url" name="poster_url" type="url" maxLength={300} placeholder="https://" defaultValue={v.poster_url ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="jadwal">Jadwal (opsional, satu baris per item)</Label>
        <TeksBerhitung id="jadwal" name="jadwal" rows={4} maxLength={1000} defaultValue={v.jadwal ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="kualifikasi">Kualifikasi (opsional, satu baris per item)</Label>
        <TeksBerhitung id="kualifikasi" name="kualifikasi" rows={4} maxLength={1000} defaultValue={v.kualifikasi ?? ""} />
      </div>

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Menyimpan..." : "Simpan semua perubahan"}
      </Button>
    </form>
  );
}
