// Gaya tombol dan field bersama agar konsisten di seluruh aplikasi.
// Tinggi minimal 44 px (h-11) untuk target sentuh yang nyaman.
const DASAR_TOMBOL =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B1A] disabled:cursor-not-allowed disabled:opacity-50";

export const GAYA = {
  primer: `${DASAR_TOMBOL} bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]`,
  sekunder: `${DASAR_TOMBOL} border border-[#5C5C94] bg-transparent text-[#F5F3FF] hover:bg-[#272750]`,
  // Aksi merugikan: outline merah, bukan primer biru.
  bahaya: `${DASAR_TOMBOL} border border-[#FF5C7A] bg-transparent text-[#FF8FA3] hover:bg-[#3A1020]`,
  tautan:
    "inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm text-[#818CE4] underline decoration-[#818CE4]/50 underline-offset-4 transition-colors hover:decoration-[#818CE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 focus-visible:rounded disabled:cursor-not-allowed disabled:opacity-50",
  field:
    "h-11 w-full rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 text-sm text-[#F5F3FF] placeholder:text-[#8A88B5] transition-colors focus-visible:outline-none focus-visible:border-[#818CE4] focus-visible:ring-2 focus-visible:ring-[#818CE4]/40 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[#FF8FA3]",
} as const;
