"use client";

import { useState } from "react";

// Textarea konsisten dengan penghitung karakter langsung agar pengguna tidak menebak batas panjang.
export default function TeksBerhitung({
  id,
  name,
  defaultValue = "",
  minLength,
  maxLength,
  rows = 3,
  required = false,
  placeholder,
  invalid = false,
  describedBy,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  minLength?: number;
  maxLength: number;
  rows?: number;
  required?: boolean;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [panjang, setPanjang] = useState(defaultValue.length);
  const kurangMin = minLength !== undefined && panjang > 0 && panjang < minLength;

  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        id={id}
        name={name}
        defaultValue={defaultValue}
        minLength={minLength}
        maxLength={maxLength}
        rows={rows}
        required={required}
        placeholder={placeholder}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => setPanjang(e.target.value.length)}
        className="w-full rounded-lg border border-[#6E6EA8] bg-[#1C1C3A] px-3 py-2.5 text-sm text-[#F5F3FF] placeholder:text-[#8A88B5] transition-colors focus-visible:border-[#818CE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/40 aria-invalid:border-[#FF8FA3]"
      />
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={kurangMin ? "text-[#FBBF24]" : "text-[#B8B5D9]"}>
          {kurangMin && minLength ? `Minimal ${minLength} karakter.` : ""}
        </span>
        <span className="tabular-nums text-[#B8B5D9]">
          {panjang} / {maxLength}
        </span>
      </div>
    </div>
  );
}
