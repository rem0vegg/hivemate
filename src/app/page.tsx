import { redirect } from "next/navigation";

// Halaman awal langsung ke katalog. Proxy yang akan mengarahkan ke /masuk jika belum login.
export default function Home() {
  redirect("/lomba");
}
