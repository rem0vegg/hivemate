import { test } from "node:test";
import assert from "node:assert/strict";
import { parseUsulan } from "./parse-lomba.ts";

test("caption lengkap: nama, penyelenggara, acara, deadline, prize", () => {
  const teks = [
    "🚩 Binus Cyber CTF 2027 #ctf #cybersecurity",
    "Diselenggarakan oleh: Himpunan Mahasiswa Cyber",
    "Pendaftaran dibuka hingga 10 Februari 2027",
    "Pelaksanaan: 20 Februari 2027",
    "Total prize Rp 5.000.000 untuk juara 1-3",
  ].join("\n");
  const r = parseUsulan(teks);
  assert.equal(r.name, "Binus Cyber CTF 2027");
  assert.equal(r.organizer, "Himpunan Mahasiswa Cyber");
  assert.equal(r.register_deadline, "2027-02-10");
  assert.equal(r.event_date, "2027-02-20");
  assert.equal(r.postingan_resmi, undefined);
});

test("link instagram diambil dari caption, bukan link lain", () => {
  const r = parseUsulan("Lomba CTF\nDaftar: https://forms.example.com/x\nPoster: https://www.instagram.com/p/Dgz_6RRqbsZ/.");
  assert.equal(r.postingan_resmi, "https://www.instagram.com/p/Dgz_6RRqbsZ/");
});

test("link http tidak diambil", () => {
  const r = parseUsulan("Lomba CTF\nhttp://insecure.example.com/post");
  assert.equal(r.postingan_resmi, undefined);
});

test("tanggal numerik dan rentang tanggal", () => {
  const r = parseUsulan("Lomba CTF Nasional\nDeadline daftar: 05/03/2027\nLomba: 12-14 Maret 2027");
  assert.equal(r.register_deadline, "2027-03-05");
  assert.equal(r.event_date, "2027-03-12");
});

test("tanggal tidak valid diabaikan, bukan dipaksa", () => {
  const r = parseUsulan("Lomba Web Hacking\nDaftar sampai 31 Februari 2027");
  assert.equal(r.register_deadline, undefined);
  assert.equal(r.name, "Lomba Web Hacking");
});

test("teks kosong dan input aneh tidak melempar error", () => {
  assert.deepEqual(parseUsulan(""), {});
  assert.deepEqual(parseUsulan("   \n\n  "), {});
  assert.doesNotThrow(() => parseUsulan("\u0000�".repeat(2000)));
  assert.doesNotThrow(() => parseUsulan(null as unknown as string));
});

test("input sangat panjang dibatasi, tidak membuat parser lambat", () => {
  const raw = "Lomba 2027 ".repeat(20000) + "\n15 Januari 2027";
  const t0 = performance.now();
  parseUsulan(raw);
  assert.ok(performance.now() - t0 < 200, "parser harus selesai di bawah 200 ms");
});

test("nama dipotong maksimal 80 karakter", () => {
  const r = parseUsulan("L".repeat(200) + " CTF");
  assert.ok((r.name ?? "").length <= 80);
});

test("tanpa penanda pendaftaran, tanggal pertama jadi tanggal acara", () => {
  const r = parseUsulan("CTF Kampus\n2027-04-18");
  assert.equal(r.event_date, "2027-04-18");
  assert.equal(r.register_deadline, undefined);
});
