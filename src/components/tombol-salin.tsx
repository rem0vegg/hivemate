"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy } from "lucide-react";

type StatusSalin = "diam" | "tersalin" | "gagal";

const GAYA_DASAR =
  "inline-flex h-11 min-w-[8.75rem] cursor-pointer items-center justify-center gap-2 rounded-lg border px-5 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-link/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50";

const GAYA_STATUS: Record<StatusSalin, string> = {
  diam: "border-transparent bg-primary text-primary-foreground hover:bg-primary-hover",
  tersalin: "border-success/50 bg-success/15 text-success hover:bg-success/20",
  gagal: "border-danger-border bg-danger-hover/60 text-destructive",
};

function salinCadangan(teks: string): boolean {
  const textarea = document.createElement("textarea");
  textarea.value = teks;
  textarea.readOnly = true;
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, teks.length);

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export default function TombolSalin({
  teks,
  label = "Salin email",
  labelTersalin = "Tersalin!",
  className = "",
}: {
  teks: string;
  label?: string;
  labelTersalin?: string;
  className?: string;
}) {
  const [status, setStatus] = useState<StatusSalin>("diam");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const jadwalkanReset = (durasiMs: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setStatus("diam");
      timerRef.current = null;
    }, durasiMs);
  };

  const salin = async () => {
    let berhasil = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(teks);
        berhasil = true;
      } else {
        berhasil = salinCadangan(teks);
      }
    } catch {
      berhasil = salinCadangan(teks);
    }

    if (berhasil) {
      setStatus("tersalin");
      jadwalkanReset(2000);
    } else {
      setStatus("gagal");
      jadwalkanReset(3000);
    }
  };

  const teksLive =
    status === "tersalin"
      ? `${labelTersalin} ${teks}`
      : status === "gagal"
        ? "Gagal menyalin email. Salin secara manual."
        : "";

  return (
    <span className="inline-flex items-center">
      <button
        type="button"
        onClick={salin}
        className={`${GAYA_DASAR} ${GAYA_STATUS[status]} ${className}`.trim()}
      >
        {status === "tersalin" ? (
          <>
            <Check aria-hidden="true" className="size-4 shrink-0" />
            <span>{labelTersalin}</span>
          </>
        ) : status === "gagal" ? (
          <>
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            <span>Gagal menyalin</span>
          </>
        ) : (
          <>
            <Copy aria-hidden="true" className="size-4 shrink-0" />
            <span>{label}</span>
          </>
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {teksLive}
      </span>
    </span>
  );
}
