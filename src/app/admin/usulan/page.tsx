import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Trophy,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, formatTanggalWaktu, linkResmiAman } from "@/lib/lomba";
import { setujuiUsulan, tolakUsulan } from "./actions";
import NavAdmin from "@/components/nav-admin";
import KonfirmasiAksi from "@/components/konfirmasi-aksi";
import PesanAksi from "@/components/pesan-aksi";
import TombolAksi from "@/components/tombol-aksi";
import LencanaStatus from "@/components/lencana-status";
import KerangkaHalaman from "@/components/kerangka-halaman";
import TeksBerhitung from "@/components/teks-berhitung";
import { GAYA } from "@/lib/gaya";

const PESAN: Record<string, string> = {
  disetujui: "Usulan disetujui dan sudah tayang di daftar lomba.",
  ditolak: "Usulan ditolak. Pengusul bisa melihat alasannya di halaman Usulan.",
  "sudah-ditinjau": "Usulan ini sudah ditinjau. Daftar sudah diperbarui.",
  "alasan-pendek": "Alasan penolakan minimal 5 karakter.",
  gagal: "Aksi belum berhasil. Muat ulang halaman, lalu coba lagi.",
};
const SUKSES = new Set(["disetujui", "ditolak"]);

export default function AdminUsulanPage({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <KerangkaHalaman
          lebar="max-w-3xl"
          kartu={3}
          kolom={1}
          label="Memuat usulan..."
        />
      }
    >
      <Isi searchParams={searchParams} />
    </Suspense>
  );
}

type Usulan = {
  id: string;
  name: string;
  organizer: string;
  event_date: string;
  register_deadline: string;
  prize_pool: string | null;
  postingan_resmi: string | null;
  created_at: string;
};

async function Isi({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string }>;
}) {
  await connection();
  const { pesan } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Bukan admin: halaman tidak ditampilkan sama sekali.
  const { data: admin } = await supabase.rpc("apakah_admin");
  if (!admin) notFound();

  const [proposalsRes, laporanRes] = await Promise.all([
    supabase
      .from("competition_proposals")
      .select(
        "id, name, organizer, event_date, register_deadline, prize_pool, postingan_resmi, created_at",
      )
      .eq("status", "menunggu")
      .order("created_at", { ascending: true }),
    supabase
      .from("team_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "menunggu"),
  ]);

  const daftar = (proposalsRes.data ?? []) as Usulan[];
  const adaError = Boolean(proposalsRes.error);
  const laporanMenunggu = laporanRes.count ?? 0;

  return (
    <>
      <NavAdmin
        aktif="usulan"
        usulanMenunggu={daftar.length}
        laporanMenunggu={laporanMenunggu}
      />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:p-6"
      >
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Admin
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-foreground">
            Usulan lomba menunggu
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {adaError
              ? "Gagal memuat ringkasan antrean usulan."
              : daftar.length === 0
                ? "Semua usulan sudah ditinjau."
                : `${daftar.length} usulan menunggu peninjauan.`}
          </p>
        </div>

        <PesanAksi
          teks={pesan ? PESAN[pesan] : null}
          sukses={!!pesan && SUKSES.has(pesan)}
        />
        {adaError && (
          <PesanAksi teks="Daftar usulan belum bisa dimuat. Coba muat ulang halaman." />
        )}

        {!adaError && daftar.length === 0 && (
          <section
            aria-labelledby="judul-antrean-bersih"
            className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-12 items-center justify-center rounded-xl border border-success/35 bg-success/10 text-success"
            >
              <CheckCircle2 className="size-6" />
            </span>
            <h2
              id="judul-antrean-bersih"
              className="mt-4 text-lg font-semibold text-foreground"
            >
              Antrean bersih
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Tidak ada usulan lomba yang menunggu peninjauan saat ini. Usulan
              baru dari mahasiswa akan muncul di sini.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/admin/lomba" className={GAYA.primer}>
                Kelola lomba
              </Link>
              <Link href="/admin/dashboard" className={GAYA.sekunder}>
                Kembali ke dashboard
              </Link>
            </div>
          </section>
        )}

        {!adaError && daftar.length > 0 && (
          <ul className="flex flex-col gap-4">
            {daftar.map((u) => {
              const linkAman = linkResmiAman(u.postingan_resmi);
              return (
                <li
                  key={u.id}
                  className="rounded-2xl border border-border bg-card p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
                        {u.organizer}
                      </p>
                      <h2 className="mt-1 break-words text-lg font-semibold leading-snug text-foreground">
                        {u.name}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                      <LencanaStatus jenis="peringatan">Menunggu</LencanaStatus>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                        <time dateTime={u.created_at}>
                          Diajukan {formatTanggalWaktu(u.created_at)}
                        </time>
                      </span>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Calendar aria-hidden="true" className="size-3.5 shrink-0" />
                        <span>Tanggal lomba</span>
                      </dt>
                      <dd className="mt-1 text-sm font-medium tabular-nums text-foreground">
                        {formatTanggal(u.event_date)}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <CalendarClock
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                        <span>Deadline daftar</span>
                      </dt>
                      <dd className="mt-1 text-sm font-medium tabular-nums text-foreground">
                        {formatTanggal(u.register_deadline)}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Trophy aria-hidden="true" className="size-3.5 shrink-0" />
                        <span>Prize pool</span>
                      </dt>
                      <dd
                        className={`mt-1 break-words text-sm font-medium ${
                          u.prize_pool ? "text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {u.prize_pool ?? "Belum diumumkan"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4">
                    {linkAman ? (
                      <a
                        href={linkAman}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${GAYA.sekunder} w-full justify-between border-accent-link/50 bg-accent-link/10 text-foreground hover:border-accent-link hover:bg-accent-link/20 sm:w-auto sm:justify-center`}
                      >
                        <span>Verifikasi postingan resmi</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-accent-link"
                        />
                      </a>
                    ) : (
                      <div
                        role="note"
                        className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-3 text-sm text-warning"
                      >
                        <AlertTriangle
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <p>
                          Tanpa link postingan — verifikasi manual diperlukan
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-start gap-3 border-t border-border pt-4">
                    <KonfirmasiAksi
                      label="Setujui dan tayangkan"
                      className="open:w-full [&>summary]:border-transparent [&>summary]:bg-primary [&>summary]:text-primary-foreground [&>summary]:hover:bg-primary-hover"
                    >
                      <div className="flex flex-col gap-3">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            Tayangkan &ldquo;{u.name}&rdquo; ke katalog publik?
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Lomba ini akan langsung muncul di katalog dan dapat
                            dilihat seluruh mahasiswa.
                          </p>
                        </div>
                        {!linkAman && (
                          <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
                            <AlertTriangle
                              aria-hidden="true"
                              className="mt-0.5 size-3.5 shrink-0"
                            />
                            <p>
                              Usulan ini belum menyertakan link postingan resmi.
                              Pastikan kamu sudah memverifikasi kebenaran lomba
                              secara manual sebelum menayangkan.
                            </p>
                          </div>
                        )}
                        <form action={setujuiUsulan}>
                          <input type="hidden" name="id" value={u.id} />
                          <TombolAksi
                            className={GAYA.primer}
                            teksPending="Menyetujui..."
                          >
                            Ya, setujui &amp; tayangkan
                          </TombolAksi>
                        </form>
                      </div>
                    </KonfirmasiAksi>

                    <KonfirmasiAksi
                      label="Tolak usulan"
                      bahaya
                      className="open:w-full"
                    >
                      <form
                        action={tolakUsulan}
                        className="flex flex-col gap-3"
                      >
                        <input type="hidden" name="id" value={u.id} />
                        <p className="text-sm font-semibold text-foreground">
                          Tolak usulan &ldquo;{u.name}&rdquo;
                        </p>
                        <label
                          htmlFor={`alasan-${u.id}`}
                          className="text-sm font-medium text-foreground"
                        >
                          Alasan penolakan (minimal 5 karakter, terlihat oleh
                          pengusul)
                        </label>
                        <TeksBerhitung
                          id={`alasan-${u.id}`}
                          name="alasan"
                          minLength={5}
                          maxLength={300}
                          rows={3}
                          required
                          placeholder="Jelaskan alasan penolakan agar pengusul dapat memperbaiki data..."
                        />
                        <TombolAksi
                          className={`self-start ${GAYA.bahaya}`}
                          teksPending="Menolak..."
                        >
                          Ya, tolak usulan
                        </TombolAksi>
                      </form>
                    </KonfirmasiAksi>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
