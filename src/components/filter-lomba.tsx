"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Search, X } from "lucide-react";
import { GAYA } from "@/lib/gaya";

export default function FilterLomba({
  qAwal,
  statusAwal,
  urutanAwal,
}: {
  qAwal: string;
  statusAwal: string;
  urutanAwal: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(qAwal);
  const [status, setStatus] = useState(statusAwal);
  const [urutan, setUrutan] = useState(urutanAwal);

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
    <form onSubmit={saatKirim} className="mt-6 flex flex-wrap items-end gap-3">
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
        <label htmlFor="filter-status" className="text-sm font-medium">
          Status
        </label>
        <select
          id="filter-status"
          name="status"
          value={status}
          onChange={(e) => {
            const v = e.target.value;
            setStatus(v);
            terapkan(q, v, urutan);
          }}
          className={GAYA.field}
        >
          <option value="semua">Semua</option>
          <option value="tayang">Tayang</option>
          <option value="ditutup">Ditutup</option>
          <option value="selesai">Selesai</option>
        </select>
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
          <option value="terdekat">Terdekat</option>
          <option value="ramai">Paling ramai</option>
          <option value="az">A–Z</option>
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
    </form>
  );
}
