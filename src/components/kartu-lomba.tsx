"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Calendar, Clock, Flag, Trophy, Users } from "lucide-react";
import { formatTanggal, linkResmiAman, sisaHari, type KeadaanLomba } from "@/lib/lomba";
import LencanaStatus, { type JenisStatus } from "@/components/lencana-status";

export type DataKartuLomba = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
  status: string;
  poster_url: string | null;
};

type AksenCover = {
  bg: string;
  grid: string;
  badge: string;
  watermark: string;
};

// 6 variasi aksen gelap yang tenang agar fallback cover antar penyelenggara mudah dibedakan.
const AKSEN_COVER: readonly AksenCover[] = [
  {
    bg: "bg-[radial-gradient(circle_at_24%_22%,rgba(129,140,228,0.28),transparent_56%),linear-gradient(135deg,#1B246B_0%,#14142B_68%,#0E0F21_100%)]",
    grid: "rgba(129,140,228,0.14)",
    badge: "border-[#818CE4]/40 bg-[#1B246B]/75 text-[#E5E7FF]",
    watermark: "text-[#818CE4]",
  },
  {
    bg: "bg-[radial-gradient(circle_at_78%_20%,rgba(56,189,248,0.22),transparent_54%),linear-gradient(135deg,#12293F_0%,#14142B_68%,#0E1120_100%)]",
    grid: "rgba(56,189,248,0.12)",
    badge: "border-[#38BDF8]/35 bg-[#12293F]/80 text-[#E0F2FE]",
    watermark: "text-[#38BDF8]",
  },
  {
    bg: "bg-[radial-gradient(circle_at_30%_80%,rgba(167,139,250,0.24),transparent_58%),linear-gradient(135deg,#2A1B4D_0%,#14142B_68%,#100E22_100%)]",
    grid: "rgba(167,139,250,0.13)",
    badge: "border-[#A78BFA]/35 bg-[#2A1B4D]/80 text-[#EDE9FE]",
    watermark: "text-[#A78BFA]",
  },
  {
    bg: "bg-[radial-gradient(circle_at_72%_74%,rgba(45,212,191,0.20),transparent_55%),linear-gradient(135deg,#112B2F_0%,#14142B_68%,#0D131F_100%)]",
    grid: "rgba(45,212,191,0.12)",
    badge: "border-[#2DD4BF]/35 bg-[#112B2F]/80 text-[#CCFBF1]",
    watermark: "text-[#2DD4BF]",
  },
  {
    bg: "bg-[radial-gradient(circle_at_22%_72%,rgba(251,191,36,0.18),transparent_54%),linear-gradient(135deg,#2D231B_0%,#14142B_68%,#100F1E_100%)]",
    grid: "rgba(251,191,36,0.11)",
    badge: "border-[#FBBF24]/30 bg-[#2D231B]/80 text-[#FEF3C7]",
    watermark: "text-[#FBBF24]",
  },
  {
    bg: "bg-[radial-gradient(circle_at_80%_28%,rgba(244,114,182,0.20),transparent_54%),linear-gradient(135deg,#2F1A36_0%,#14142B_68%,#110E20_100%)]",
    grid: "rgba(244,114,182,0.12)",
    badge: "border-[#F472B6]/30 bg-[#2F1A36]/80 text-[#FCE7F3]",
    watermark: "text-[#F472B6]",
  },
];

function hashPenyelenggara(nama: string): number {
  const bersih = nama.trim().toLowerCase();
  let h = 5381;
  for (let i = 0; i < bersih.length; i += 1) {
    h = (h * 33 + bersih.charCodeAt(i)) >>> 0;
  }
  return h % AKSEN_COVER.length;
}

// Dua huruf pertama dari dua kata pertama penyelenggara, mis. "Binus Cyber Security" -> "BC".
function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return kata.map((k) => k[0]?.toLocaleUpperCase("id-ID") ?? "").join("") || "?";
}

function PosterLomba({
  name,
  organizer,
  posterUrl,
  arsip = false,
}: {
  name: string;
  organizer: string;
  posterUrl: string | null;
  arsip?: boolean;
}) {
  const urlAman = linkResmiAman(posterUrl);
  const [gagalUrl, setGagalUrl] = useState<string | null>(null);
  const tampilkanGambar = Boolean(urlAman && gagalUrl !== urlAman);
  const kelasArsip = arsip
    ? "opacity-90 saturate-75 transition-[opacity,filter] duration-300 ease-out group-hover:opacity-100 group-hover:saturate-100 group-focus-within:opacity-100 group-focus-within:saturate-100"
    : "";

  if (tampilkanGambar && urlAman) {
    return (
      <div
        className={`relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-secondary ${kelasArsip}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={urlAman}
          alt={`Poster ${name}`}
          loading="lazy"
          onError={() => setGagalUrl(urlAman)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transform-none"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10"
        />
      </div>
    );
  }

  const aksen = AKSEN_COVER[hashPenyelenggara(organizer)];
  const kode = inisial(organizer);

  return (
    <div
      aria-hidden="true"
      className={`relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-xl border border-border ${aksen.bg} ${kelasArsip}`}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(to right, ${aksen.grid} 1px, transparent 1px), linear-gradient(to bottom, ${aksen.grid} 1px, transparent 1px)`,
          backgroundSize: "20px 20px",
        }}
      />
      <span
        className={`pointer-events-none absolute -top-2 right-3 select-none font-mono text-5xl font-bold tracking-tight opacity-[0.07] ${aksen.watermark}`}
      >
        {kode}
      </span>
      <div className="relative flex h-full w-full items-end p-3.5">
        <span
          className={`inline-flex size-10 items-center justify-center rounded-lg border font-mono text-sm font-semibold tracking-wider backdrop-blur-xs ${aksen.badge}`}
        >
          {kode}
        </span>
      </div>
      <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
    </div>
  );
}

function konfigLencana(
  keadaan: KeadaanLomba,
  registerDeadline: string,
  hariIni: string,
): { jenis: JenisStatus; label: string; mendesak: boolean } {
  if (keadaan === "selesai") {
    return { jenis: "netral", label: "Selesai", mendesak: false };
  }
  if (keadaan === "pendaftaran-ditutup") {
    return { jenis: "netral", label: "Ditutup", mendesak: false };
  }
  const sisa = sisaHari(registerDeadline, hariIni);
  if (sisa <= 0) {
    return { jenis: "peringatan", label: "Tutup hari ini", mendesak: true };
  }
  if (sisa <= 3) {
    return { jenis: "peringatan", label: `Sisa ${sisa} hari`, mendesak: true };
  }
  return { jenis: "sukses", label: `Dibuka · Sisa ${sisa} hari`, mendesak: false };
}

export default function KartuLomba({
  lomba,
  keadaan,
  hariIni,
  totalTim = 0,
  timTerbuka = 0,
  mode = "katalog",
  index = 0,
}: {
  lomba: DataKartuLomba;
  keadaan: KeadaanLomba;
  hariIni: string;
  totalTim?: number;
  timTerbuka?: number;
  mode?: "katalog" | "arsip";
  index?: number;
}) {
  const badge = konfigLencana(keadaan, lomba.register_deadline, hariIni);

  const labelTanggal =
    mode === "arsip" || keadaan === "selesai"
      ? `Lomba ${formatTanggal(lomba.event_date)}`
      : keadaan === "pendaftaran-ditutup"
        ? `Ditutup ${formatTanggal(lomba.register_deadline)}`
        : `Daftar s.d. ${formatTanggal(lomba.register_deadline)}`;

  return (
    <li
      className="group animate-masuk relative flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 transition duration-200 ease-out hover:-translate-y-0.5 hover:border-ring focus-within:border-accent-link focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background motion-reduce:transform-none"
      style={{ animationDelay: `${Math.min(index, 7) * 60}ms` }}
    >
      <PosterLomba
        name={lomba.name}
        organizer={lomba.organizer}
        posterUrl={lomba.poster_url}
        arsip={mode === "arsip"}
      />

      <div className="flex items-center justify-between gap-2">
        <p
          className="min-w-0 truncate text-xs font-medium text-muted-foreground"
          title={lomba.organizer}
        >
          {lomba.organizer}
        </p>
        <LencanaStatus jenis={badge.jenis} className="shrink-0 gap-1 whitespace-nowrap">
          {badge.mendesak && <Clock aria-hidden="true" className="size-3 shrink-0" />}
          <span>{badge.label}</span>
        </LencanaStatus>
      </div>

      <h2 className="mt-2 line-clamp-2 text-lg leading-snug font-semibold text-foreground">
        <Link
          href={`/lomba/${lomba.id}`}
          className="outline-none after:absolute after:inset-0 focus-visible:underline"
        >
          {lomba.name}
        </Link>
      </h2>

      <div className="mt-3 flex min-w-0 flex-col gap-1.5 text-sm text-muted-foreground">
        <p className="flex min-w-0 items-center gap-2">
          <Calendar aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
          <span className="min-w-0 truncate">{labelTanggal}</span>
        </p>
        {mode !== "arsip" && keadaan !== "selesai" && (
          <p className="flex min-w-0 items-center gap-2">
            <Flag aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
            <span className="min-w-0 truncate">Lomba {formatTanggal(lomba.event_date)}</span>
          </p>
        )}
        <p className="flex min-w-0 items-center gap-2">
          <Trophy aria-hidden="true" className="size-3.5 shrink-0 text-accent-link" />
          <span className="min-w-0 truncate">{lomba.prize_pool ?? "Prize pool belum diumumkan"}</span>
        </p>
      </div>

      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
          <div className="flex min-w-0 items-center gap-1.5">
            {mode === "arsip" ? (
              <span className="truncate font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                Lihat arsip tim
              </span>
            ) : keadaan === "tayang" ? (
              timTerbuka > 0 ? (
                <>
                  <Users aria-hidden="true" className="size-3.5 shrink-0 text-success" />
                  <span className="truncate font-medium text-foreground">
                    {timTerbuka} tim cari anggota
                  </span>
                </>
              ) : totalTim === 0 ? (
                <>
                  <Users aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate text-muted-foreground">
                    Belum ada tim · Buat tim pertama
                  </span>
                </>
              ) : (
                <>
                  <Users aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate text-muted-foreground">
                    {totalTim} tim · Semua penuh
                  </span>
                </>
              )
            ) : totalTim > 0 ? (
              <>
                <Users aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate text-muted-foreground">
                  {totalTim} tim terdaftar
                </span>
              </>
            ) : (
              <span className="truncate text-muted-foreground">
                {keadaan === "selesai" ? "Lihat arsip lomba" : "Lihat detail lomba"}
              </span>
            )}
          </div>
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-accent-link motion-reduce:transform-none"
          />
        </div>
      </div>
    </li>
  );
}
