import { opsiBatch } from "@/lib/batch";
import { GAYA } from "@/lib/gaya";

// Dropdown angkatan. Pengguna memilih dari daftar, tidak mengetik, jadi tidak ada format yang bisa salah.
// Nilai yang dikirim adalah tahun masuk (mis. 2024), label yang tampil adalah batch (mis. B28).
export function PilihBatch({
  id,
  name = "batch_year",
  defaultValue,
  invalid,
  describedBy,
  tahunIni,
}: {
  id: string;
  name?: string;
  defaultValue?: number | string;
  invalid?: boolean;
  describedBy?: string;
  tahunIni: number;
}) {
  const opsi = opsiBatch(tahunIni);
  return (
    <select
      id={id}
      name={name}
      required
      defaultValue={defaultValue ? String(defaultValue) : ""}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className={GAYA.field}
    >
      <option value="" disabled>
        Pilih angkatan
      </option>
      {opsi.map((o) => (
        <option key={o.tahun} value={o.tahun}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
