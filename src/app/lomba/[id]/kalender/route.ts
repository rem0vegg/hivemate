import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Tambah ke kalender (STATES_LOMBA.md, bagian 6h): berkas .ics dengan dua acara,
// deadline pendaftaran dan tanggal lomba. Hanya untuk pengguna yang sudah masuk.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Escape sesuai RFC 5545: koma, titik koma, backslash, dan baris baru.
function escapeIcs(teks: string): string {
  return teks
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

// YYYY-MM-DD menjadi YYYYMMDD. Format tanggal seharian (tanpa jam).
function tanggalIcs(tanggal: string): string {
  return tanggal.replaceAll("-", "");
}

// Hari berikutnya untuk DTEND (acara seharian, DTEND eksklusif).
function besokIcs(tanggal: string): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10).replaceAll("-", "");
}

function acara(uid: string, judul: string, tanggal: string, dibuat: string): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${uid}@hivemate`,
    `DTSTAMP:${dibuat}`,
    `DTSTART;VALUE=DATE:${tanggalIcs(tanggal)}`,
    `DTEND;VALUE=DATE:${besokIcs(tanggal)}`,
    `SUMMARY:${escapeIcs(judul)}`,
    "END:VEVENT",
  ];
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) return new Response("Tidak ditemukan.", { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Masuk dulu.", { status: 401 });

  const { data: lomba, error } = await supabase
    .from("competitions")
    .select("id, name, event_date, register_deadline")
    .eq("id", id)
    .maybeSingle();
  if (error) return new Response("Gagal memuat lomba.", { status: 500 });
  if (!lomba) return new Response("Tidak ditemukan.", { status: 404 });

  const dibuat = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const baris = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hivemate//Lomba//ID",
    "CALSCALE:GREGORIAN",
    ...acara(`${lomba.id}-deadline`, `Deadline daftar: ${lomba.name}`, lomba.register_deadline, dibuat),
    ...acara(`${lomba.id}-lomba`, `Lomba: ${lomba.name}`, lomba.event_date, dibuat),
    "END:VCALENDAR",
  ];

  return new Response(baris.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="lomba-${lomba.id}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
