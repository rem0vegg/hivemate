"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Camera, Upload, User } from "lucide-react";
import { hapusFotoProfil, unggahFotoProfil, type FotoState } from "./actions";
import { BATAS_UKURAN_FOTO } from "@/lib/foto";
import { Button } from "@/components/ui/button";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import LencanaStatus from "@/components/lencana-status";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import { GAYA } from "@/lib/gaya";

const awal: FotoState = {};

function formatUkuran(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export default function FormFoto({
  fotoUrl,
  namaTampil,
}: {
  fotoUrl: string | null;
  namaTampil?: string;
}) {
  const [state, aksi, pending] = useActionState(unggahFotoProfil, awal);
  // Pratinjau memakai URL lokal dan dikaitkan ke status aksi saat berkas dipilih. Setelah unggahan selesai,
  // status berganti, jadi pratinjau otomatis kosong dan pesan "Foto tersimpan." tampil.
  const [pilihan, setPilihan] = useState<{
    url: string;
    nama: string;
    ukuran: number;
    untuk: FotoState;
  } | null>(null);
  const [pesanKlien, setPesanKlien] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pilihanAktif = pilihan && pilihan.untuk === state ? pilihan : null;
  const pratinjau = pilihanAktif?.url ?? null;

  // Berkas tidak dikirim sampai user menekan tombol. URL lokal dilepas saat diganti atau saat form ditutup.
  const urlPilihan = pilihan?.url;
  useEffect(() => {
    return () => {
      if (urlPilihan) URL.revokeObjectURL(urlPilihan);
    };
  }, [urlPilihan]);

  // Reset nilai input DOM setelah unggahan berhasil agar pengguna bisa memilih ulang berkas yang sama bila perlu.
  useEffect(() => {
    if (state.ok && inputRef.current) {
      inputRef.current.value = "";
    }
  }, [state]);

  const pilihBerkas = (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    setPesanKlien(null);
    setPilihan(null);
    if (!berkas) return;
    if (berkas.size > BATAS_UKURAN_FOTO) {
      setPesanKlien("Ukuran foto maksimal 2 MB.");
      e.target.value = "";
      return;
    }
    setPilihan({
      url: URL.createObjectURL(berkas),
      nama: berkas.name,
      ukuran: berkas.size,
      untuk: state,
    });
  };

  const batalPratinjau = () => {
    setPilihan(null);
    setPesanKlien(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const tampilkan = pratinjau ?? fotoUrl;
  const inisial = namaTampil?.trim().slice(0, 1).toLocaleUpperCase("id-ID") ?? "";
  const sudahAdaFoto = Boolean(fotoUrl || pratinjau);

  return (
    <section
      aria-labelledby="heading-foto"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="heading-foto" className="text-base font-semibold text-foreground">
          Foto profil
        </h2>
        {pratinjau && <LencanaStatus jenis="peringatan">Belum disimpan</LencanaStatus>}
      </div>

      <form action={aksi} className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ring bg-muted">
            {tampilkan ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tampilkan}
                alt={namaTampil ? `Foto profil ${namaTampil}` : "Foto profil"}
                className="h-full w-full object-cover"
              />
            ) : inisial ? (
              <span className="text-2xl font-semibold text-muted-foreground" aria-hidden="true">
                {inisial}
              </span>
            ) : (
              <User aria-hidden="true" className="size-8 text-muted-foreground" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-medium text-foreground">
              {pratinjau
                ? "Pratinjau foto baru"
                : fotoUrl
                  ? "Foto profil aktif"
                  : "Belum ada foto profil"}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              JPG, PNG, atau WebP, maks. 2 MB. Dipotong persegi &amp; metadata dibuang.
            </p>
          </div>
        </div>

        <label
          htmlFor="foto"
          className={`relative flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-ring bg-transparent px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-within:ring-2 focus-within:ring-[#818CE4]/80 focus-within:ring-offset-2 focus-within:ring-offset-card ${
            pending ? "pointer-events-none opacity-50" : ""
          }`}
        >
          <input
            ref={inputRef}
            id="foto"
            name="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={pilihBerkas}
            disabled={pending}
            className="sr-only"
          />
          {sudahAdaFoto ? (
            <>
              <Camera aria-hidden="true" className="size-4 shrink-0" />
              <span>Ganti foto</span>
            </>
          ) : (
            <>
              <Upload aria-hidden="true" className="size-4 shrink-0" />
              <span>Pilih foto</span>
            </>
          )}
        </label>

        {pilihanAktif && (
          <div className="rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs">
            <p className="truncate font-medium text-foreground" title={pilihanAktif.nama}>
              {pilihanAktif.nama}
            </p>
            <p className="mt-0.5 tabular-nums text-muted-foreground">
              {formatUkuran(pilihanAktif.ukuran)}
            </p>
          </div>
        )}

        <PesanAksi teks={pesanKlien ?? (!state.ok && !pratinjau ? state.error : null)} />
        {state.ok && !pratinjau && <PesanAksi teks="Foto tersimpan." sukses />}

        {pratinjau && (
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" disabled={pending} className="flex-1">
              {pending ? "Menyimpan..." : "Simpan foto"}
            </Button>
            <Button type="button" variant="outline" onClick={batalPratinjau} disabled={pending}>
              Batal
            </Button>
          </div>
        )}
      </form>

      {fotoUrl && !pratinjau && (
        <KonfirmasiAksi label="Hapus foto" bahaya className="border-t border-border pt-4">
          <p className="text-sm text-muted-foreground">
            Foto profilmu dihapus dari aplikasi. Kamu bisa mengunggah foto baru kapan saja.
          </p>
          <form action={hapusFotoProfil}>
            <TombolAksi className={GAYA.bahaya} teksPending="Menghapus...">
              Ya, hapus foto
            </TombolAksi>
          </form>
        </KonfirmasiAksi>
      )}
    </section>
  );
}
