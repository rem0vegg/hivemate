// Gaya tombol bersama. Kelas outline dan primer dulu disalin di banyak halaman, jadi satu sumber di sini.
// Tinggi 44 px untuk target sentuh yang nyaman.
export const GAYA = {
  primer: "h-11 rounded-lg bg-[#1F2B8F] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#172069] disabled:opacity-70",
  sekunder: "h-11 rounded-lg border border-[#5C5C94] px-5 text-sm font-medium text-[#F5F3FF] hover:bg-[#272750] disabled:opacity-70",
  // Aksi merugikan: outline merah, bukan primer biru.
  bahaya: "h-11 rounded-lg border border-[#FF5C7A] px-5 text-sm font-medium text-[#FF8FA3] hover:bg-[#3A1020] disabled:opacity-70",
} as const;
