import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type KonteksNav = {
  belumDibaca: number;
  adalahAdmin: boolean;
};

// Ambil jumlah notifikasi belum dibaca dan status admin secara paralel untuk header navigasi.
export async function ambilKonteksNav(supabase: Supabase, userId?: string): Promise<KonteksNav> {
  if (!userId) return { belumDibaca: 0, adalahAdmin: false };
  const [{ count }, { data: admin }] = await Promise.all([
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.rpc("apakah_admin"),
  ]);
  return { belumDibaca: count ?? 0, adalahAdmin: Boolean(admin) };
}
