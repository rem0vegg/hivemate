"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { hapusFotoProfil, unggahFotoProfil, type FotoState } from "./actions";
import { BATAS_UKURAN_FOTO } from "@/lib/foto";
import { Button } from "@/components/ui/button";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import LencanaStatus from "@/components/lencana-status";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import { GAYA } from "@/lib/gaya";

const awal: FotoState = {};

export default function FormFoto({ fotoUrl }: { fotoUrl: string | null }) {
  const [state, aksi, pending] = useActionState(unggahFotoProfil, awal);
  // Pratinjau memakai URL lokal dan dikaitkan ke status aksi saat berkas dipilih. Setelah unggahan selesai,
  // status berganti, jadi pratinjau otomatis kosong: pesan "Foto tersimpan" tampil dan tombol nonaktif lagi.
  const [pilihan, setPilihan] = useState<{ url: string; untuk: FotoState } | null>(null);
  const [pesanKlien, setPesanKlien] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pratinjau = pilihan && pilihan.untuk === state ? pilihan.url : null;

  // Berkas tidak dikirim sampai user menekan tombol. URL lokal dilepas saat diganti atau saat form ditutup.
  const urlPilihan = pilihan?.url;
  useEffect(() => {
    return () => {
      if (urlPilihan) URL.revokeObjectURL(urlPilihan);
    };
  }, [urlPilihan]);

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
    setPilihan({ url: URL.createObjectURL(berkas), untuk: state });
  };

  const batalPratinjau = () => {
    setPilihan(null);
    setPesanKlien(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const tampilkan = pratinjau ?? fotoUrl;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#353566] bg-[#14142B] p-5">
      <form action={aksi} className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#5C5C94] bg-[#272750]">
            {tampilkan ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tampilkan} alt="Foto profil" className="h-full w-full object-cover" />
            ) : (
              <span className="text-sm text-[#B8B5D9]">Belum ada</span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="foto" className="text-sm font-medium text-[#F5F3FF]">
                Foto profil
              </label>
              {pratinjau && <LencanaStatus jenis="peringatan">Belum disimpan</LencanaStatus>}
            </div>
            <input
              ref={inputRef}
              id="foto"
              name="foto"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={pilihBerkas}
              className="text-sm text-[#B8B5D9] file:mr-3 file:h-11 file:cursor-pointer file:rounded-lg file:border file:border-[#5C5C94] file:bg-transparent file:px-4 file:text-sm file:font-medium file:text-[#F5F3FF] hover:file:bg-[#272750]"
            />
            <p className="text-xs text-[#B8B5D9]">
              JPG, PNG, atau WebP, maksimal 2 MB. Foto dipotong persegi dan dibuang metadatanya.
            </p>
          </div>
        </div>

        <PesanAksi teks={pesanKlien ?? (!state.ok && !pratinjau ? state.error : null)} />
        {state.ok && !pratinjau && <PesanAksi teks="Foto tersimpan." sukses />}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={pending || !pratinjau}>
            {pending ? "Menyimpan..." : "Simpan foto"}
          </Button>
          {pratinjau && (
            <Button type="button" variant="outline" onClick={batalPratinjau} disabled={pending}>
              Batal
            </Button>
          )}
        </div>
      </form>

      {fotoUrl && !pratinjau && (
        <KonfirmasiAksi label="Hapus foto" bahaya className="border-t border-[#353566] pt-4">
          <p className="text-sm text-[#B8B5D9]">
            Foto profilmu dihapus dari aplikasi. Kamu bisa mengunggah foto baru kapan saja.
          </p>
          <form action={hapusFotoProfil}>
            <TombolAksi className={GAYA.bahaya} teksPending="Menghapus...">
              Ya, hapus foto
            </TombolAksi>
          </form>
        </KonfirmasiAksi>
      )}
    </div>
  );
}
