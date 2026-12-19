"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  Building2,
  Calendar,
  Clock,
  Eye,
  Pencil,
  RotateCcw,
  Search,
  SearchX,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { formatTanggal, type KeadaanLomba } from "@/lib/lomba";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";
import { GAYA } from "@/lib/gaya";

export type ItemLombaAdmin = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
  status: string;
  keadaan: KeadaanLomba;
  labelKeadaan: string;
  jumlahTim: number;
};

type StatusFilterAdmin = "semua" | KeadaanLomba;

const PILIHAN_STATUS: { key: StatusFilterAdmin; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "tayang", label: "Dibuka" },
  { key: "pendaftaran-ditutup", label: "Ditutup" },
  { key: "selesai", label: "Selesai" },
];

const LABEL_STATUS: Record<StatusFilterAdmin, string> = {
  semua: "Semua",
  tayang: "Dibuka",
  "pendaftaran-ditutup": "Ditutup",
  selesai: "Selesai",
};

const JENIS_KEADAAN: Record<KeadaanLomba, JenisStatus> = {
  tayang: "sukses",
  "pendaftaran-ditutup": "peringatan",
  selesai: "netral",
};

export default function FilterAdminLomba({ daftar }: { daftar: ItemLombaAdmin[] }) {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterAdmin>("semua");
  const inputRef = useRef<HTMLInputElement>(null);

  const qBersih = q.trim().slice(0, 80);
  const qKecil = qBersih.toLocaleLowerCase("id-ID");

  const cocokCari = useMemo(() => {
    if (!qKecil) return daftar;
    return daftar.filter(
      (l) =>
        l.name.toLocaleLowerCase("id-ID").includes(qKecil) ||
        l.organizer.toLocaleLowerCase("id-ID").includes(qKecil),
    );
  }, [daftar, qKecil]);

  const hitungStatus = useMemo(() => {
    const hitung: Record<StatusFilterAdmin, number> = {
      semua: cocokCari.length,
      tayang: 0,
      "pendaftaran-ditutup": 0,
      selesai: 0,
    };
    for (const l of cocokCari) {
      hitung[l.keadaan] += 1;
    }
    return hitung;
  }, [cocokCari]);

  const hasil = useMemo(() => {
    if (statusFilter === "semua") return cocokCari;
    return cocokCari.filter((l) => l.keadaan === statusFilter);
  }, [cocokCari, statusFilter]);

  const adaFilter = qBersih !== "" || statusFilter !== "semua";

  const saatHapusCari = () => {
    setQ("");
    inputRef.current?.focus();
  };

  const saatReset = () => {
    setQ("");
    setStatusFilter("semua");
    inputRef.current?.focus();
  };

  const deskripsiKosong =
    qBersih && statusFilter !== "semua"
      ? `Tidak ada lomba berstatus "${LABEL_STATUS[statusFilter]}" yang cocok dengan "${qBersih}". Coba ubah kata kunci atau reset filter.`
      : qBersih
        ? `Tidak ada lomba yang cocok dengan "${qBersih}". Periksa ejaan atau gunakan kata kunci yang lebih umum.`
        : statusFilter !== "semua"
          ? `Belum ada lomba dengan status "${LABEL_STATUS[statusFilter]}". Coba tampilkan semua status.`
          : "Coba ubah filter atau pencarian yang digunakan.";

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-label="Filter dan pencarian lomba admin"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <label htmlFor="cari-admin-lomba" className="sr-only">
              Cari nama lomba atau penyelenggara
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-placeholder"
            />
            <input
              ref={inputRef}
              id="cari-admin-lomba"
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

          <div role="group" aria-label="Filter status lomba" className="flex flex-wrap items-center gap-2">
            {PILIHAN_STATUS.map((item) => {
              const aktif = statusFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setStatusFilter(item.key)}
                  className={`inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 ${
                    aktif
                      ? "border-accent-link bg-primary text-primary-foreground"
                      : "border-border bg-secondary/60 text-muted-foreground hover:border-ring hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`tabular-nums ${
                      aktif ? "text-primary-foreground/85" : "text-muted-foreground"
                    }`}
                  >
                    ({hitungStatus[item.key]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/60 pt-3 text-sm">
          <p role="status" aria-live="polite" className="text-muted-foreground">
            Menampilkan{" "}
            <strong className="font-semibold text-foreground tabular-nums">{hasil.length}</strong>{" "}
            dari <span className="tabular-nums">{daftar.length}</span> lomba
          </p>

          {adaFilter && (
            <button
              type="button"
              onClick={saatReset}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-accent-link transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              <span>Reset filter</span>
            </button>
          )}
        </div>
      </section>

      {hasil.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <span
            aria-hidden="true"
            className="inline-flex size-12 items-center justify-center rounded-xl border border-border bg-secondary text-accent-link"
          >
            <SearchX className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-foreground">Tidak ada lomba yang cocok</h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{deskripsiKosong}</p>
          <button type="button" onClick={saatReset} className={`mt-6 ${GAYA.primer}`}>
            <RotateCcw aria-hidden="true" className="size-4" />
            <span>Reset filter</span>
          </button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {hasil.map((l) => (
            <li
              key={l.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-ring md:flex-row md:items-center md:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Building2 aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{l.organizer}</span>
                  </span>
                  <LencanaStatus
                    jenis={JENIS_KEADAAN[l.keadaan]}
                    className="shrink-0 whitespace-nowrap"
                  >
                    {l.labelKeadaan}
                  </LencanaStatus>
                </div>

                <h2 className="mt-1.5 text-lg font-semibold leading-snug text-foreground">
                  {l.name}
                </h2>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
                    <span>
                      Lomba{" "}
                      <span className="tabular-nums text-foreground/90">
                        {formatTanggal(l.event_date)}
                      </span>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
                    <span>
                      Deadline{" "}
                      <span className="tabular-nums text-foreground/90">
                        {formatTanggal(l.register_deadline)}
                      </span>
                    </span>
                  </span>
                  {l.prize_pool && l.prize_pool.trim() !== "" && (
                    <span className="inline-flex items-center gap-1.5">
                      <Trophy aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
                      <span className="tabular-nums text-foreground/90">{l.prize_pool}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Users aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
                    <span className="tabular-nums text-foreground/90">{l.jumlahTim} tim</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-border/60 pt-3 md:shrink-0 md:border-t-0 md:pt-0">
                <Link
                  href={`/lomba/${l.id}`}
                  aria-label={`Lihat ${l.name} di katalog`}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background md:flex-initial"
                >
                  <Eye aria-hidden="true" className="size-4 shrink-0" />
                  <span>Lihat</span>
                </Link>
                <Link
                  href={`/admin/lomba/${l.id}`}
                  aria-label={`Ubah ${l.name}`}
                  className={`${GAYA.primer} flex-1 px-4 md:flex-initial`}
                >
                  <Pencil aria-hidden="true" className="size-4 shrink-0" />
                  <span>Ubah</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
