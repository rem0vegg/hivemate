"use client";

import Link from "next/link";
import { useActionState, useRef, useState, type FormEvent } from "react";
import { ajukanUsulan, type UsulanState } from "./actions";
import { parseUsulan } from "@/lib/parse-lomba";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PesanAksi from "@/components/pesan-aksi";

const awal: UsulanState = {};

// Field wajib. Tombol kirim tetap nonaktif sampai semuanya terisi, dan submit juga ditolak di sisi form.
const WAJIB = ["name", "organizer", "event_date", "register_deadline", "postingan_resmi"] as const;
const LABEL_WAJIB: Record<(typeof WAJIB)[number], string> = {
  name: "nama lomba",
  organizer: "penyelenggara",
  event_date: "tanggal lomba",
  register_deadline: "deadline pendaftaran",
  postingan_resmi: "link postingan lomba",
};
const TANDA_WAJIB = <span aria-hidden="true" className="ml-0.5 text-[#FF8FA3]">*</span>;

export default function FormUsulan() {
  const [state, aksi, pending] = useActionState(ajukanUsulan, awal);
  const err = state.fieldErrors ?? {};
  // Setelah galat, isian yang dikirim dipakai lagi. Tanpa itu React mengosongkan form dan pengguna mengetik ulang.
  const v = state.nilai ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const [deskripsi, setDeskripsi] = useState("");
  const [ringkasan, setRingkasan] = useState<string | null>(null);
  const [kurang, setKurang] = useState<(typeof WAJIB)[number][]>([...WAJIB]);

  // Hitung ulang field wajib yang masih kosong. Dipanggil saat user mengetik dan setelah isi otomatis.
  function cekWajib() {
    const f = formRef.current;
    if (!f) return;
    setKurang(
      WAJIB.filter((n) => ((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim() === ""),
    );
  }

  function tolakJikaKurang(e: FormEvent<HTMLFormElement>) {
    cekWajib();
    if (kurang.length > 0) e.preventDefault();
  }

  // Isi otomatis hanya mengisi isian yang kosong di form; user tetap memeriksa dan mengubah sebelum mengirim.
  function isiOtomatis() {
    const f = formRef.current;
    if (!f) return;
    const hasil = parseUsulan(deskripsi);
    let terisi = 0;
    const isi = (nama: string, nilai?: string) => {
      const el = f.elements.namedItem(nama);
      // Hanya isian yang masih kosong. Yang sudah diketik user tidak boleh tertimpa.
      if (nilai && el instanceof HTMLInputElement && el.value.trim() === "") {
        el.value = nilai;
        terisi += 1;
      }
    };
    isi("name", hasil.name);
    isi("organizer", hasil.organizer);
    isi("event_date", hasil.event_date);
    isi("register_deadline", hasil.register_deadline);
    isi("postingan_resmi", hasil.postingan_resmi);
    cekWajib();
    const dibaca = Object.keys(hasil).length;
    setRingkasan(
      terisi > 0
        ? `${terisi} isian kosong diisi dari deskripsi. Isian yang sudah kamu tulis tidak diubah. Periksa lagi sebelum mengirim.`
        : dibaca > 0
          ? "Isian yang bisa dibaca dari deskripsi sudah terisi, jadi tidak ada yang diubah."
          : "Tidak ada info yang bisa dibaca dari deskripsi. Isi manual.",
    );
  }

  return (
    <form ref={formRef} action={aksi} onInput={cekWajib} onSubmit={tolakJikaKurang} className="flex flex-col gap-5" noValidate>
      <p className="text-sm text-[#B8B5D9]">Tanda <span className="text-[#FF8FA3]">*</span> berarti wajib diisi.</p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="deskripsi">Deskripsi lomba (opsional, tempel dari caption)</Label>
        <textarea
          id="deskripsi"
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          maxLength={5000}
          rows={4}
          placeholder="Tempel caption atau deskripsi lomba di sini"
          className="rounded-lg border border-[#6E6EA8] bg-[#1C1C3A] px-3 py-2 text-sm text-[#F5F3FF] placeholder:text-[#8A88B5] focus-visible:border-[#818CE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/40"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={isiOtomatis}
            disabled={!deskripsi.trim()}
          >
            Isi otomatis dari deskripsi
          </Button>
          {ringkasan && <p role="status" className="text-sm text-[#B8B5D9]">{ringkasan}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nama lomba{TANDA_WAJIB}</Label>
        <Input
          id="name"
          name="name"
          maxLength={80}
          required
          defaultValue={v.name ?? ""}
          aria-invalid={!!err.name}
          aria-describedby={err.name ? "err-name" : undefined}
        />
        {err.name && <p id="err-name" role="alert" className="text-sm text-[#FF8FA3]">{err.name}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="organizer">Penyelenggara{TANDA_WAJIB}</Label>
        <Input
          id="organizer"
          name="organizer"
          maxLength={80}
          required
          defaultValue={v.organizer ?? ""}
          aria-invalid={!!err.organizer}
          aria-describedby={err.organizer ? "err-organizer" : undefined}
        />
        {err.organizer && <p id="err-organizer" role="alert" className="text-sm text-[#FF8FA3]">{err.organizer}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="event_date">Tanggal lomba{TANDA_WAJIB}</Label>
          <Input
            id="event_date"
            name="event_date"
            type="date"
            required
            defaultValue={v.event_date ?? ""}
            aria-invalid={!!err.event_date}
            aria-describedby={err.event_date ? "err-event_date" : undefined}
          />
          {err.event_date && <p id="err-event_date" role="alert" className="text-sm text-[#FF8FA3]">{err.event_date}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="register_deadline">Deadline pendaftaran{TANDA_WAJIB}</Label>
          <Input
            id="register_deadline"
            name="register_deadline"
            type="date"
            required
            defaultValue={v.register_deadline ?? ""}
            aria-invalid={!!err.register_deadline}
            aria-describedby={err.register_deadline ? "err-register_deadline" : undefined}
          />
          {err.register_deadline && <p id="err-register_deadline" role="alert" className="text-sm text-[#FF8FA3]">{err.register_deadline}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="postingan_resmi">Link postingan lomba{TANDA_WAJIB}</Label>
        <p className="text-xs text-[#B8B5D9]">Admin memakai link ini untuk memverifikasi usulan.</p>
        <Input
          id="postingan_resmi"
          name="postingan_resmi"
          type="url"
          maxLength={300}
          placeholder="https://www.instagram.com/p/..."
          required
          defaultValue={v.postingan_resmi ?? ""}
          aria-invalid={!!err.postingan_resmi}
          aria-describedby={err.postingan_resmi ? "err-postingan_resmi" : undefined}
        />
        {err.postingan_resmi && <p id="err-postingan_resmi" role="alert" className="text-sm text-[#FF8FA3]">{err.postingan_resmi}</p>}
      </div>

      {state.error && !state.fieldErrors && (
        state.lombaMirip ? (
          <div role="alert" className="rounded-xl border border-[#FF5C7A]/40 bg-[#FF5C7A]/10 px-4 py-3 text-sm text-[#FF8FA3]">
            {state.error}{" "}
            <Link href={`/lomba/${state.lombaMirip.id}`} className="underline underline-offset-4 hover:text-[#F5F3FF]">
              Lihat {state.lombaMirip.name}
            </Link>
          </div>
        ) : (
          <PesanAksi teks={state.error} />
        )
      )}

      {kurang.length > 0 && (
        <p className="text-sm text-[#B8B5D9]">
          Belum bisa dikirim. Lengkapi: {kurang.map((n) => LABEL_WAJIB[n]).join(", ")}.
        </p>
      )}
      <Button type="submit" disabled={pending || kurang.length > 0} className="w-full">
        {pending ? "Mengirim..." : "Kirim usulan"}
      </Button>
    </form>
  );
}
