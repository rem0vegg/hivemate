"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { RotateCcw, Search, SearchX, X } from "lucide-react";
import { GAYA } from "@/lib/gaya";
import KartuLomba, { type DataKartuLomba } from "@/components/kartu-lomba";

type UrutanArsip = "terbaru" | "terlama" | "az";

const LABEL_URUTAN: Record<UrutanArsip, string> = {
  terbaru: "Terbaru",
  terlama: "Terlama",
  az: "A–Z",
};

type FilterArsipProps = {
  arsip: DataKartuLomba[];
  hariIni: string;
};

export default function FilterArsip({ arsip, hariIni }: FilterArsipProps) {
  const [q, setQ] = useState("");
  const [tahun, setTahun] = useState("semua");
  const [urutan, setUrutan] = useState<UrutanArsip>("terbaru");
  const inputRef = useRef<HTMLInputElement>(null);

  const daftarTahun = useMemo(() => {
    const unik = new Set<string>();
    for (const l of arsip) {
      const th = l.event_date.slice(0, 4);
      if (/^\d{4}$/.test(th)) unik.add(th);
    }
    return Array.from(unik).sort((a, b) => b.localeCompare(a));
  }, [arsip]);

  const qBersih = q.trim().slice(0, 80);
  const qKecil = qBersih.toLocaleLowerCase("id-ID");

  const hasil = useMemo(() => {
    const tersaring = arsip.filter((l) => {
      if (tahun !== "semua" && !l.event_date.startsWith(tahun)) return false;
      if (!qKecil) return true;
      return (
        l.name.toLocaleLowerCase("id-ID").includes(qKecil) ||
        l.organizer.toLocaleLowerCase("id-ID").includes(qKecil)
      );
    });

    return [...tersaring].sort((a, b) => {
      if (urutan === "terlama") {
        return a.event_date.localeCompare(b.event_date) || a.name.localeCompare(b.name, "id");
      }
      if (urutan === "az") {
        return a.name.localeCompare(b.name, "id") || b.event_date.localeCompare(a.event_date);
      }
      return b.event_date.localeCompare(a.event_date) || a.name.localeCompare(b.name, "id");
    });
  }, [arsip, tahun, qKecil, urutan]);

  const terfilter = qBersih !== "" || tahun !== "semua";
  const adaFilterAktif = terfilter || urutan !== "terbaru";

  const saatHapusCari = () => {
    setQ("");
    inputRef.current?.focus();
  };

  const saatReset = () => {
    setQ("");
    setTahun("semua");
    setUrutan("terbaru");
    inputRef.current?.focus();
  };

  const deskripsiKosong =
    qBersih && tahun !== "semua"
      ? `Tidak ada lomba selesai di tahun ${tahun} yang cocok dengan "${qBersih}". Coba ubah kata kunci atau reset filter.`
      : qBersih
        ? `Tidak ada lomba selesai yang cocok dengan "${qBersih}". Periksa ejaan atau gunakan kata kunci yang lebih umum.`
        : tahun !== "semua"
          ? `Tidak ada lomba selesai yang tercatat pada tahun ${tahun}. Coba tampilkan semua tahun.`
          : "Coba ubah filter atau pencarian yang digunakan.";

  const kelasChip =
    "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-ring hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80";

  return (
    <>
      <section aria-label="Filter dan pencarian arsip lomba" className="mt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:min-w-[240px]">
            <label htmlFor="cari-arsip" className="text-sm font-medium text-foreground">
              Cari arsip
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-placeholder"
              />
              <input
                ref={inputRef}
                id="cari-arsip"
                name="q"
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                maxLength={80}
                placeholder="Cari nama lomba atau penyelenggara"
                className={`${GAYA.field} pl-9 ${q ? "pr-12" : ""}`}
              />
              {q && (
                <button
                  type="button"
                  aria-label="Hapus pencarian"
                  onClick={saatHapusCari}
                  className="absolute top-0 right-0 inline-flex size-11 cursor-pointer items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
            </div>
          </div>

          {daftarTahun.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:contents">
              <div className="flex min-w-0 flex-col gap-1.5 sm:w-40">
                <label htmlFor="filter-tahun-arsip" className="text-sm font-medium text-foreground">
                  Tahun
                </label>
                <select
                  id="filter-tahun-arsip"
                  name="tahun"
                  value={tahun}
                  onChange={(e) => setTahun(e.target.value)}
                  className={GAYA.field}
                >
                  <option value="semua">Semua tahun</option>
                  {daftarTahun.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5 sm:w-40">
                <label htmlFor="urutkan-arsip" className="text-sm font-medium text-foreground">
                  Urutkan
                </label>
                <select
                  id="urutkan-arsip"
                  name="urutkan"
                  value={urutan}
                  onChange={(e) => setUrutan(e.target.value as UrutanArsip)}
                  className={GAYA.field}
                >
                  <option value="terbaru">Terbaru</option>
                  <option value="terlama">Terlama</option>
                  <option value="az">A–Z</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="flex min-w-0 flex-col gap-1.5 sm:w-40">
              <label htmlFor="urutkan-arsip" className="text-sm font-medium text-foreground">
                Urutkan
              </label>
              <select
                id="urutkan-arsip"
                name="urutkan"
                value={urutan}
                onChange={(e) => setUrutan(e.target.value as UrutanArsip)}
                className={GAYA.field}
              >
                <option value="terbaru">Terbaru</option>
                <option value="terlama">Terlama</option>
                <option value="az">A–Z</option>
              </select>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/60 pt-3 text-sm">
          <p role="status" aria-live="polite" className="text-muted-foreground">
            Menampilkan{" "}
            <strong className="font-semibold text-foreground tabular-nums">{hasil.length}</strong>{" "}
            lomba selesai
            {terfilter && (
              <>
                {" "}
                dari <span className="tabular-nums">{arsip.length}</span> arsip
              </>
            )}
          </p>

          {adaFilterAktif && (
            <div className="flex flex-wrap items-center gap-2">
              {qBersih !== "" && (
                <button
                  type="button"
                  aria-label={`Hapus filter pencarian ${qBersih}`}
                  onClick={saatHapusCari}
                  className={kelasChip}
                >
                  <span className="max-w-[180px] truncate">Pencarian: &ldquo;{qBersih}&rdquo;</span>
                  <X aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              )}

              {tahun !== "semua" && (
                <button
                  type="button"
                  aria-label={`Hapus filter tahun ${tahun}`}
                  onClick={() => setTahun("semua")}
                  className={kelasChip}
                >
                  <span>Tahun: {tahun}</span>
                  <X aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              )}

              {urutan !== "terbaru" && (
                <button
                  type="button"
                  aria-label={`Reset urutan ${LABEL_URUTAN[urutan]}`}
                  onClick={() => setUrutan("terbaru")}
                  className={kelasChip}
                >
                  <span>Urutan: {LABEL_URUTAN[urutan]}</span>
                  <X aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              )}

              <button
                type="button"
                onClick={saatReset}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-accent-link transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                <span>Reset filter</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {hasil.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <span
            aria-hidden="true"
            className="inline-flex size-12 items-center justify-center rounded-xl border border-border bg-secondary text-accent-link"
          >
            <SearchX className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            Tidak ada arsip lomba yang cocok
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{deskripsiKosong}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={saatReset} className={GAYA.primer}>
              <RotateCcw aria-hidden="true" className="size-4" />
              <span>Reset semua filter</span>
            </button>
            <Link href="/lomba" className={GAYA.tautan}>
              Lihat katalog lomba
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hasil.map((l, i) => (
            <KartuLomba
              key={l.id}
              lomba={l}
              keadaan="selesai"
              hariIni={hariIni}
              mode="arsip"
              index={i}
            />
          ))}
        </ul>
      )}
    </>
  );
}
