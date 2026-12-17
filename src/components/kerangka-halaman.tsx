// Kerangka skeleton untuk state Suspense agar tata letak tidak meloncat saat data dimuat.
export default function KerangkaHalaman({
  lebar = "max-w-3xl",
  kartu = 3,
  kolom = 1,
  label = "Memuat halaman...",
}: {
  lebar?: "max-w-md" | "max-w-2xl" | "max-w-3xl" | "max-w-5xl";
  kartu?: number;
  kolom?: 1 | 2 | 3;
  label?: string;
}) {
  const blok = "animate-pulse rounded-lg bg-[#272750]";
  const gridKelas =
    kolom === 3
      ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      : kolom === 2
        ? "grid gap-4 sm:grid-cols-2"
        : "flex flex-col gap-3";

  return (
    <main className={`mx-auto flex w-full ${lebar} flex-col gap-6 p-6`} aria-busy="true">
      <span className="sr-only" role="status">
        {label}
      </span>
      <div className="flex flex-col gap-3">
        <div className={`${blok} h-3 w-24`} />
        <div className={`${blok} h-8 w-64 max-w-full`} />
        <div className={`${blok} h-4 w-80 max-w-full`} />
      </div>
      <div className={gridKelas}>
        {Array.from({ length: kartu }, (_, i) => (
          <div key={i} className="rounded-2xl border border-[#353566] bg-[#14142B] p-5">
            <div className={`${blok} h-3 w-24`} />
            <div className={`${blok} mt-3 h-5 w-4/5`} />
            <div className={`${blok} mt-4 h-3 w-40`} />
            <div className={`${blok} mt-2 h-3 w-32`} />
          </div>
        ))}
      </div>
    </main>
  );
}
