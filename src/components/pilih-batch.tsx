import { opsiBatch, tahunSekarangWib } from "@/lib/batch";

// Dropdown angkatan. Pengguna memilih dari daftar, tidak mengetik, jadi tidak ada format yang bisa salah.
// Nilai yang dikirim adalah tahun masuk (mis. 2024), label yang tampil adalah batch (mis. B28).
export function PilihBatch({
  id,
  name = "batch_year",
  defaultValue,
  invalid,
}: {
  id: string;
  name?: string;
  defaultValue?: number | string;
  invalid?: boolean;
}) {
  const opsi = opsiBatch(tahunSekarangWib());
  return (
    <select
      id={id}
      name={name}
      required
      defaultValue={defaultValue ? String(defaultValue) : ""}
      aria-invalid={invalid}
      className="h-11 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF] aria-invalid:border-[#FF8FA3]"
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
