// Lencana status semantik. Memisahkan arti status dari warna aksen tautan (#818CE4).
export type JenisStatus = "sukses" | "peringatan" | "bahaya" | "netral";

const GAYA_LENCANA: Record<JenisStatus, string> = {
  sukses: "border-[#4ADE80]/40 bg-[#4ADE80]/10 text-[#4ADE80]",
  peringatan: "border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FBBF24]",
  bahaya: "border-[#FF5C7A]/40 bg-[#FF5C7A]/10 text-[#FF8FA3]",
  netral: "border-[#5C5C94] bg-[#272750] text-[#B8B5D9]",
};

export default function LencanaStatus({
  jenis,
  children,
  className = "",
}: {
  jenis: JenisStatus;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium ${GAYA_LENCANA[jenis]} ${className}`}
    >
      {children}
    </span>
  );
}
