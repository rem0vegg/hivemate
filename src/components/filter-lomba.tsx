"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, RotateCcw, Search, X } from "lucide-react";
import { GAYA } from "@/lib/gaya";
import { URUTAN_LOMBA, type UrutanLomba } from "@/lib/lomba";

// Nilai status dipakai di URL (?status=...). Labelnya sama dengan lencana di kartu lomba.
const STATUS = [
  { nilai: "semua", label: "Semua" },
  { nilai: "tayang", label: "Dibuka" },
  { nilai: "ditutup", label: "Ditutup" },
  { nilai: "selesai", label: "Selesai" },
] as const;

const LABEL_URUTAN: Record<UrutanLomba, string> = {
  terdekat: "Deadline terdekat",
  tanggal: "Tanggal lomba",
  ramai: "Paling banyak tim",
  az: "Nama A–Z",
};

export default function FilterLomba({
  qAwal,
  statusAwal,
  urutanAwal,
  jumlah,
}: {
  qAwal: string;
  statusAwal: string;
  urutanAwal: string;
  jumlah: Record<string, number>;
}) {
  const router = useRouter();
  const [q, setQ] = useState(qAwal);
  const [status, setStatus] = useState(statusAwal);
  const [urutan, setUrutan] = useState(urutanAwal);

  // Komponen tidak dipasang ulang saat filter berubah (supaya fokus keyboard tetap di kontrol yang dipakai).
  // Kalau URL berubah dari luar (Reset, tombol kembali), isian disamakan dengan nilai baru.
  const [awal, setAwal] = useState({ qAwal, statusAwal, urutanAwal });
  if (awal.qAwal !== qAwal || awal.statusAwal !== statusAwal || awal.urutanAwal !== urutanAwal) {
    setAwal({ qAwal, statusAwal, urutanAwal });
    setQ(qAwal);
    setStatus(statusAwal);
    setUrutan(urutanAwal);
  }

  const terapkan = (nextQ: string, nextStatus: string, nextUrutan: string) => {
    const params = new URLSearchParams();
    const bersih = nextQ.trim().slice(0, 80);
    if (bersih) params.set("q", bersih);
    if (nextStatus !== "semua") params.set("status", nextStatus);
    if (nextUrutan !== "terdekat") params.set("urutkan", nextUrutan);
    const qs = params.toString();
    router.push(qs ? `/lomba?${qs}` : "/lomba");
  };

  const saatKirim = (e: FormEvent) => {
    e.preventDefault();
    terapkan(q, status, urutan);
  };

  const adaFilter = q.trim() !== "" || status !== "semua" || urutan !== "terdekat";

  return (
    <form onSubmit={saatKirim} className="mt-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
          <label htmlFor="cari-lomba" className="text-sm font-medium">
            Cari lomba
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8A88B5]"
            />
            <input
              id="cari-lomba"
              name="q"
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              maxLength={80}
              placeholder="Nama lomba atau penyelenggara"
              className={`${GAYA.field} pl-9 ${q ? "pr-11" : ""}`}
            />
            {q && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => {
                  setQ("");
                  terapkan("", status, urutan);
                }}
                className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#B8B5D9] hover:bg-[#272750] hover:text-[#F5F3FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-urutkan" className="text-sm font-medium">
            Urutkan
          </label>
          <select
            id="filter-urutkan"
            name="urutkan"
            value={urutan}
            onChange={(e) => {
              const v = e.target.value;
              setUrutan(v);
              terapkan(q, status, v);
            }}
            className={GAYA.field}
          >
            {URUTAN_LOMBA.map((u) => (
              <option key={u} value={u}>
                {LABEL_URUTAN[u]}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className={GAYA.primer}>
          Cari
        </button>

        {adaFilter && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setStatus("semua");
              setUrutan("terdekat");
              router.push("/lomba");
            }}
            className={GAYA.sekunder}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            <span>Reset filter</span>
          </button>
        )}
      </div>

      {/* Status sebagai chip: semua pilihan terlihat sekaligus, lengkap dengan jumlahnya. */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Status</legend>
        <div className="flex flex-wrap gap-2">
          {STATUS.map((s) => (
            <label
              key={s.nilai}
              className="group flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#6E6EA8] bg-[#1C1C3A]/50 px-4 text-sm transition-colors hover:border-[#A5A5D8] has-[:checked]:border-[#818CE4] has-[:checked]:bg-[#1B267E] has-[:checked]:text-[#F5F3FF] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#818CE4]/80"
            >
              <input
                type="radio"
                name="status"
                value={s.nilai}
                checked={status === s.nilai}
                onChange={() => {
                  setStatus(s.nilai);
                  terapkan(q, s.nilai, urutan);
                }}
                className="sr-only"
              />
              <Check aria-hidden="true" className="mr-1.5 hidden size-4 shrink-0 group-has-[:checked]:block" />
              <span>{s.label}</span>
              <span className="tabular-nums text-[#B8B5D9] group-has-[:checked]:text-[#F5F3FF]">
                {jumlah[s.nilai] ?? 0}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  );
}
