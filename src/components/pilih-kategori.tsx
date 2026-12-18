import { Check } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { MAKS_KATEGORI_TIM } from "@/lib/kategori";

// Pilihan kategori sebagai chip checkbox. Dipakai di form buat tim, ubah tim, dan profil.
// Teks terpilih memakai warna terang (11,8:1) di atas biru tua, bukan #818CE4 (4,2:1).
export default function PilihKategori({
  terpilih,
  galat,
  idGalat,
  label,
}: {
  terpilih: string[];
  galat?: string;
  idGalat: string;
  label?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={galat ? idGalat : undefined}>
      <legend className="text-sm font-medium">{label ?? `Kategori (pilih 1 sampai ${MAKS_KATEGORI_TIM})`}</legend>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <label
            key={c}
            className="group flex min-h-11 cursor-pointer items-center rounded-lg border border-[#6E6EA8] bg-[#1C1C3A]/50 px-4 text-sm transition-colors hover:border-[#A5A5D8] has-[:checked]:border-[#818CE4] has-[:checked]:bg-[#1B267E] has-[:checked]:text-[#F5F3FF] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#818CE4]/80"
          >
            <input
              type="checkbox"
              name="categories"
              value={c}
              className="sr-only"
              defaultChecked={terpilih.includes(c)}
              aria-invalid={!!galat}
            />
            <Check aria-hidden="true" className="mr-1.5 hidden size-4 shrink-0 group-has-[:checked]:block" />
            {c}
          </label>
        ))}
      </div>
      {galat && <p id={idGalat} role="alert" className="text-sm text-[#FF8FA3]">{galat}</p>}
    </fieldset>
  );
}
