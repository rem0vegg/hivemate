// Parser aturan (regex) untuk mengusulkan isian usulan lomba dari teks deskripsi yang ditempel user.
// Murni fungsi teks: tidak memanggil jaringan, tidak menyimpan apa pun. Hasilnya hanya usulan;
// user tetap memeriksa dan mengubah sebelum mengirim. Setiap kolom yang tidak yakin dibiarkan kosong.

export type UsulanParse = {
  name?: string;
  organizer?: string;
  event_date?: string; // YYYY-MM-DD
  register_deadline?: string; // YYYY-MM-DD
  postingan_resmi?: string; // link https pertama di teks, diutamakan dari instagram.com
};

// Batas panjang sengaja dipasang agar input raksasa tidak membuat parser lambat.
const MAKS_TEKS = 5000;
const MAKS_BARIS = 60;

const BULAN: Record<string, number> = {
  januari: 1, jan: 1,
  februari: 2, feb: 2, pebruari: 2,
  maret: 3, mar: 3,
  april: 4, apr: 4,
  mei: 5,
  juni: 6, jun: 6,
  juli: 7, jul: 7,
  agustus: 8, agu: 8, agt: 8, ags: 8, aug: 8,
  september: 9, sep: 9,
  oktober: 10, okt: 10, oct: 10,
  november: 11, nov: 11,
  desember: 12, des: 12, dec: 12,
};

const KATA_LOMBA = /(lomba|kompetisi|competition|ctf|cup|challenge|hackathon|tantangan)/i;
const KATA_DAFTAR = /(daftar|pendaftaran|registrasi|register|deadline|batas|tutup)/i;
const KATA_ACARA = /(tanggal|pelaksanaan|berlangsung|digelar|acara|event|lomba|competition)/i;

function isoValid(y: number, m: number, d: number): string | null {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1) return null;
  const hariDalamBulan = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d > hariDalamBulan) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// Semua tanggal dalam satu baris, urutan kemunculan dipertahankan.
// Didukung: "15 Januari 2027", "15-20 Jan 2027" (ambil tanggal awal), "15/01/2027", "2027-01-15".
function tanggalDiBaris(baris: string): string[] {
  const hasil: string[] = [];
  const pola: Array<{ re: RegExp; ambil: (m: RegExpExecArray) => string | null }> = [
    {
      re: /\b(\d{4})-(\d{2})-(\d{2})\b/g,
      ambil: (m) => isoValid(Number(m[1]), Number(m[2]), Number(m[3])),
    },
    {
      re: /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g,
      ambil: (m) => isoValid(Number(m[3]), Number(m[2]), Number(m[1])),
    },
    {
      re: /\b(\d{1,2})(?:\s*[-–]\s*\d{1,2})?\s+([a-zA-Z]{3,9})\.?\s+(\d{4})\b/g,
      ambil: (m) => {
        const bulan = BULAN[m[2].toLowerCase()];
        return bulan ? isoValid(Number(m[3]), bulan, Number(m[1])) : null;
      },
    },
  ];
  const posisi: Array<{ at: number; iso: string }> = [];
  for (const { re, ambil } of pola) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(baris)) !== null) {
      const iso = ambil(m);
      if (iso) posisi.push({ at: m.index, iso });
    }
  }
  for (const p of posisi.sort((a, b) => a.at - b.at)) hasil.push(p.iso);
  return hasil;
}

// Nama lomba: baris pertama yang bermakna, dibersihkan dari emoji, hashtag, dan mention.
// Jika ada baris yang memuat kata lomba/CTF/cup, baris itu yang dipakai.
function ambilNama(baris: string[]): string | undefined {
  const bersih = baris.map((b) =>
    b
      .replace(/#\S+/g, " ")
      .replace(/@\S+/g, " ")
      .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}]/gu, " ")
      .replace(/\s+/g, " ")
      .trim(),
  ).filter((b) => b.length >= 3);
  const pilihan = bersih.find((b) => KATA_LOMBA.test(b)) ?? bersih[0];
  if (!pilihan) return undefined;
  const nama = pilihan.replace(/[:\-–|]+$/, "").trim();
  return nama.length >= 3 ? nama.slice(0, 80) : undefined;
}

// Penyelenggara: teks setelah penanda seperti "Diselenggarakan oleh", "Penyelenggara:", "Host:".
function ambilPenyelenggara(teks: string): string | undefined {
  const m = /(?:diselenggarakan\s+oleh|penyelenggara|organizer|hosted\s+by|host|presented\s+by|oleh)\s*[:\-]?\s*([^\n#@]{2,80})/i.exec(teks);
  if (!m) return undefined;
  const nama = m[1].replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}]/gu, " ").replace(/\s+/g, " ").replace(/[.,;:!\-–|]+$/, "").trim();
  return nama.length >= 2 ? nama.slice(0, 80) : undefined;
}

// Link: URL https pertama di teks. Jika ada link instagram.com, itu yang dipakai.
function ambilLink(teks: string): string | undefined {
  const kandidat = teks.match(/https:\/\/[^\s<>"']+/gi) ?? [];
  const bersih = kandidat.map((u) => u.replace(/[).,;!?]+$/, "")).filter((u) => u.length <= 300);
  const ig = bersih.find((u) => {
    try {
      const h = new URL(u).hostname;
      return h === "instagram.com" || h.endsWith(".instagram.com");
    } catch {
      return false;
    }
  });
  return ig ?? bersih[0];
}

export function parseUsulan(teksMasuk: string): UsulanParse {
  const teks = (teksMasuk ?? "").slice(0, MAKS_TEKS);
  const baris = teks.split(/\r?\n/).slice(0, MAKS_BARIS).map((b) => b.trim()).filter(Boolean);
  const hasil: UsulanParse = {};

  const nama = ambilNama(baris);
  if (nama) hasil.name = nama;

  const penyelenggara = ambilPenyelenggara(teks);
  if (penyelenggara) hasil.organizer = penyelenggara;

  // Tanggal diambil per baris. Baris yang berbicara soal pendaftaran menjadi deadline; sisanya acara.
  let deadline: string | undefined;
  let acara: string | undefined;
  for (const b of baris) {
    const tanggal = tanggalDiBaris(b);
    if (tanggal.length === 0) continue;
    if (KATA_DAFTAR.test(b)) {
      deadline ??= tanggal[0];
    } else if (KATA_ACARA.test(b)) {
      acara ??= tanggal[0];
    }
  }
  // Jika tidak ada baris acara yang jelas, pakai tanggal pertama di luar baris pendaftaran.
  if (!acara) {
    for (const b of baris) {
      if (KATA_DAFTAR.test(b)) continue;
      const t = tanggalDiBaris(b)[0];
      if (t) {
        acara = t;
        break;
      }
    }
  }
  if (acara) hasil.event_date = acara;
  if (deadline) hasil.register_deadline = deadline;

  const link = ambilLink(teks);
  if (link) hasil.postingan_resmi = link;

  return hasil;
}
