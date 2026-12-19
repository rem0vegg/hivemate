"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw, Search, X } from "lucide-react";
import { GAYA } from "@/lib/gaya";

const LABEL_STATUS: Record<string, string> = {
  semua: "Semua",
  tayang: "Dibuka",
  ditutup: "Ditutup",
  selesai: "Selesai",
};

const LABEL_URUTAN: Record<string, string> = {
  terdekat: "Terdekat",
  ramai: "Paling ramai",
  az: "A–Z",
};

function buatUrl(nextQ: string, nextStatus: string, nextUrutan: string): string {
  const params = new URLSearchParams();
  const bersih = nextQ.trim().slice(0, 80);
  if (bersih) params.set("q", bersih);
  if (nextStatus !== "semua") params.set("status", nextStatus);
  if (nextUrutan !== "terdekat") params.set("urutkan", nextUrutan);
  const qs = params.toString();
  return qs ? `/lomba?${qs}` : "/lomba";
}

export default function FilterLomba({
  qAwal,
  statusAwal,
  urutanAwal,
  jumlahTampil,
  jumlahTotal,
  adaError = false,
}: {
  qAwal: string;
  statusAwal: string;
  urutanAwal: string;
  jumlahTampil: number;
  jumlahTotal: number;
  adaError?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [q, setQ] = useState(qAwal);
  const [prevQAwal, setPrevQAwal] = useState(qAwal);
  const [terakhirDikirim, setTerakhirDikirim] = useState(qAwal);

  // Sync saat navigasi eksternal (Back/Forward atau link Reset filter) tanpa mengganggu ketikan yang sedang debounce.
  if (qAwal !== prevQAwal) {
    setPrevQAwal(qAwal);
    if (qAwal !== terakhirDikirim) {
      setQ(qAwal);
      setTerakhirDikirim(qAwal);
    }
  }

  const [statusAktif, setStatusOptimis] = useOptimistic(statusAwal);
  const [urutanAktif, setUrutanOptimis] = useOptimistic(urutanAwal);

  const batalkanDebounce = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const terapkan = (nextQ: string, nextStatus: string, nextUrutan: string) => {
    batalkanDebounce();
    const bersih = nextQ.trim().slice(0, 80);
    const targetUrl = buatUrl(bersih, nextStatus, nextUrutan);
    const urlSaatIni = buatUrl(qAwal, statusAwal, urutanAwal);
    setTerakhirDikirim(bersih);
    if (targetUrl === urlSaatIni) return;

    startTransition(() => {
      if (nextStatus !== statusAwal) setStatusOptimis(nextStatus);
      if (nextUrutan !== urutanAwal) setUrutanOptimis(nextUrutan);
      router.push(targetUrl, { scroll: false });
    });
  };

  // Debounce 350ms untuk pencarian teks agar tidak menunggu klik "Cari".
  useEffect(() => {
    const bersih = q.trim().slice(0, 80);
    if (bersih === qAwal) {
      return;
    }
    const timer = setTimeout(() => {
      timerRef.current = null;
      const targetUrl = buatUrl(bersih, statusAwal, urutanAwal);
      const urlSaatIni = buatUrl(qAwal, statusAwal, urutanAwal);
      setTerakhirDikirim(bersih);
      if (targetUrl === urlSaatIni) return;
      startTransition(() => {
        router.push(targetUrl, { scroll: false });
      });
    }, 350);
    timerRef.current = timer;

    return () => {
      clearTimeout(timer);
      if (timerRef.current === timer) {
        timerRef.current = null;
      }
    };
  }, [q, qAwal, statusAwal, urutanAwal, router, startTransition]);

  const saatKirim = (e: FormEvent) => {
    e.preventDefault();
    terapkan(q, statusAktif, urutanAktif);
  };

  const saatHapusCari = () => {
    setQ("");
    terapkan("", statusAktif, urutanAktif);
    inputRef.current?.focus();
  };

  const saatReset = () => {
    batalkanDebounce();
    setQ("");
    setTerakhirDikirim("");
    const urlSaatIni = buatUrl(qAwal, statusAwal, urutanAwal);
    if (urlSaatIni === "/lomba") return;
    startTransition(() => {
      setStatusOptimis("semua");
      setUrutanOptimis("terdekat");
      router.push("/lomba", { scroll: false });
    });
  };

  const adaChip = qAwal !== "" || statusAktif !== "semua" || urutanAktif !== "terdekat";
  const adaFilter = adaChip || q.trim() !== "";

  return (
    <section aria-label="Filter dan pencarian lomba" aria-busy={isPending} className="mt-6">
      <form onSubmit={saatKirim} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
          <label htmlFor="cari-lomba" className="text-sm font-medium">
            Cari lomba
          </label>
          <div className="relative">
            {isPending ? (
              <Loader2
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-accent-link"
              />
            ) : (
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-placeholder"
              />
            )}
            <input
              ref={inputRef}
              id="cari-lomba"
              name="q"
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              maxLength={80}
              placeholder="Nama lomba atau penyelenggara"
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

        <div className="grid grid-cols-2 gap-3 sm:contents">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="filter-status" className="text-sm font-medium">
              Status
            </label>
            <select
              id="filter-status"
              name="status"
              value={statusAktif}
              onChange={(e) => terapkan(q, e.target.value, urutanAktif)}
              className={GAYA.field}
            >
              <option value="semua">Semua</option>
              <option value="tayang">Dibuka</option>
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
              value={urutanAktif}
              onChange={(e) => terapkan(q, statusAktif, e.target.value)}
              className={GAYA.field}
            >
              <option value="terdekat">Terdekat</option>
              <option value="ramai">Paling ramai</option>
              <option value="az">A–Z</option>
            </select>
          </div>
        </div>

        <button type="submit" disabled={isPending} className={GAYA.primer}>
          {isPending ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              <span>Mencari…</span>
            </>
          ) : (
            <span>Cari</span>
          )}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/60 pt-3 text-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          {!adaError && (
            <p role="status" aria-live="polite" className="text-muted-foreground">
              Menampilkan <strong className="font-semibold text-foreground tabular-nums">{jumlahTampil}</strong> dari{" "}
              <span className="tabular-nums">{jumlahTotal}</span> lomba
            </p>
          )}
          {isPending && (
            <span className="inline-flex items-center gap-1.5 text-xs text-accent-link">
              <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
              <span>Memperbarui…</span>
            </span>
          )}
        </div>

        {(adaChip || adaFilter) && (
          <div className="flex flex-wrap items-center gap-2">
            {qAwal !== "" && (
              <button
                type="button"
                aria-label={`Hapus filter pencarian ${qAwal}`}
                onClick={() => {
                  setQ("");
                  terapkan("", statusAktif, urutanAktif);
                }}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-ring hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
              >
                <span className="max-w-[180px] truncate">Pencarian: &ldquo;{qAwal}&rdquo;</span>
                <X aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              </button>
            )}

            {statusAktif !== "semua" && (
              <button
                type="button"
                aria-label={`Hapus filter status ${LABEL_STATUS[statusAktif] ?? statusAktif}`}
                onClick={() => terapkan(q, "semua", urutanAktif)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-ring hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
              >
                <span>Status: {LABEL_STATUS[statusAktif] ?? statusAktif}</span>
                <X aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              </button>
            )}

            {urutanAktif !== "terdekat" && (
              <button
                type="button"
                aria-label={`Reset urutan ${LABEL_URUTAN[urutanAktif] ?? urutanAktif}`}
                onClick={() => terapkan(q, statusAktif, "terdekat")}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-ring hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
              >
                <span>Urutan: {LABEL_URUTAN[urutanAktif] ?? urutanAktif}</span>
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
  );
}
