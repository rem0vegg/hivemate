"use client";

import { useActionState, useRef, useState } from "react";
import { tambahLomba, type TambahState } from "./actions";
import { parseUsulan } from "@/lib/parse-lomba";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PesanAksi from "@/components/pesan-aksi";
import TeksBerhitung from "@/components/teks-berhitung";

export default function FormTambah() {
  const [state, aksi, pending] = useActionState<TambahState, FormData>(tambahLomba, {});
  const v = state.nilai ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const [deskripsi, setDeskripsi] = useState("");
  const [ringkasan, setRingkasan] = useState<string | null>(null);

  function isiOtomatis() {
    const f = formRef.current;
    if (!f) return;
    const hasil = parseUsulan(deskripsi);
    const isi = (nama: string, nilai?: string) => {
      const el = f.elements.namedItem(nama);
      if (nilai && el instanceof HTMLInputElement) el.value = nilai;
    };
    isi("name", hasil.name);
    isi("organizer", hasil.organizer);
    isi("event_date", hasil.event_date);
    isi("register_deadline", hasil.register_deadline);
    isi("postingan_resmi", hasil.postingan_resmi);
    const jumlah = Object.keys(hasil).length;
    setRingkasan(
      jumlah > 0
        ? `${jumlah} isian diisi dari deskripsi. Periksa lagi sebelum menyimpan.`
        : "Tidak ada info yang bisa dibaca dari deskripsi. Isi manual.",
    );
  }

  return (
    <form ref={formRef} action={aksi} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="deskripsi">Deskripsi lomba (opsional, tempel dari caption)</Label>
        <textarea
          id="deskripsi"
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          maxLength={5000}
          rows={4}
          placeholder="Tempel caption atau deskripsi lomba untuk mengisi otomatis"
          className="rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 py-2 text-sm text-[#F5F3FF] placeholder:text-[#8A88B5] focus-visible:border-[#818CE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/40"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={isiOtomatis} disabled={!deskripsi.trim()}>
            Isi otomatis dari deskripsi
          </Button>
          {ringkasan && <p role="status" className="text-sm text-[#B8B5D9]">{ringkasan}</p>}
        </div>
      </div>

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
        <Label htmlFor="postingan_resmi">Postingan resmi (opsional, https)</Label>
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
        {pending ? "Menyimpan..." : "Simpan lomba"}
      </Button>
    </form>
  );
}
