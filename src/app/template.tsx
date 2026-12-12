// Template dijalankan ulang setiap pindah halaman, jadi transisi masuk terjadi tiap navigasi.
// Durasi pendek (320 ms) agar user tidak menunggu.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-masuk">{children}</div>;
}
