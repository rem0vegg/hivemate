import { CATEGORIES } from "@/lib/constants";
import { MAKS_KATEGORI_TIM } from "@/lib/kategori";

// Pilihan kategori tim (1 sampai 5) sebagai chip checkbox. Dipakai di form buat tim dan ubah tim.
// Teks terpilih memakai warna terang (11,8:1) di atas biru tua, bukan #818CE4 (4,2:1).
export default function PilihKategori({
  terpilih,
  galat,
  idGalat,
}: {
  terpilih: string[];
  galat?: string;
  idGalat: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={galat ? idGalat : undefined}>
      <legend className="text-sm font-medium">Kategori (pilih 1 sampai {MAKS_KATEGORI_TIM})</legend>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <label
            key={c}
            className="flex min-h-11 cursor-pointer items-center rounded-lg border border-[#353566] px-4 text-sm has-[:checked]:border-[#818CE4] has-[:checked]:bg-[#1B267E] has-[:checked]:text-[#F5F3FF] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#818CE4]"
          >
            <input
              type="checkbox"
              name="categories"
              value={c}
              className="sr-only"
              defaultChecked={terpilih.includes(c)}
              aria-invalid={!!galat}
            />
            {c}
          </label>
        ))}
      </div>
      {galat && <p id={idGalat} role="alert" className="text-sm text-[#FF8FA3]">{galat}</p>}
    </fieldset>
  );
}
