"use client";

import { useActionState, useEffect, useState } from "react";
import { unggahFotoProfil, type FotoState } from "./actions";
import { BATAS_UKURAN_FOTO } from "@/lib/foto";

const awal: FotoState = {};

export default function FormFoto({ fotoUrl }: { fotoUrl: string | null }) {
  const [state, aksi, pending] = useActionState(unggahFotoProfil, awal);
  // Pratinjau memakai URL lokal dan dikaitkan ke status aksi saat berkas dipilih. Setelah unggahan selesai,
  // status berganti, jadi pratinjau otomatis kosong: pesan "Foto tersimpan" tampil dan tombol nonaktif lagi.
  const [pilihan, setPilihan] = useState<{ url: string; untuk: FotoState } | null>(null);
  const [pesanKlien, setPesanKlien] = useState<string | null>(null);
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

  const tampilkan = pratinjau ?? fotoUrl;

  return (
    <form action={aksi} className="flex flex-col gap-4 rounded-2xl border border-[#353566] bg-[#14142B] p-5">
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
          <label htmlFor="foto" className="text-sm font-medium text-[#F5F3FF]">Foto profil</label>
          <input
            id="foto"
            name="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={pilihBerkas}
            className="text-sm text-[#B8B5D9] file:mr-3 file:h-11 file:rounded-lg file:border file:border-[#5C5C94] file:bg-transparent file:px-4 file:text-sm file:font-medium file:text-[#F5F3FF] hover:file:bg-[#272750]"
          />
          <p className="text-xs text-[#B8B5D9]">JPG, PNG, atau WebP, maksimal 2 MB. Foto dipotong persegi dan dibuang metadatanya.</p>
        </div>
      </div>

      {(pesanKlien || (state.error && !state.ok && !pratinjau)) && (
        <p role="alert" className="text-sm text-[#FF8FA3]">{pesanKlien ?? state.error}</p>
      )}
      {state.ok && !pratinjau && <p role="status" className="text-sm text-[#4ADE80]">Foto tersimpan.</p>}

      <button
        type="submit"
        disabled={pending || !pratinjau}
        className="h-11 self-start rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069] disabled:opacity-50"
      >
        {pending ? "Menyimpan..." : "Simpan foto"}
      </button>
    </form>
  );
}
