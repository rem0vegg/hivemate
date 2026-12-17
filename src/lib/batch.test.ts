import { test } from "node:test";
import assert from "node:assert/strict";
import { labelBatch, opsiBatch, parseTahunMasuk, TAHUN_MASUK_MIN, tahunSekarangWib } from "./batch.ts";

const TAHUN_INI = 2026;

test("konversi contoh dari user: B28 = 2024, B30 = 2026", () => {
  assert.equal(labelBatch(2024), "B28");
  assert.equal(labelBatch(2026), "B30");
  assert.equal(labelBatch(1997), "B01");
});

test("opsi mencakup semua batch dari terbaru sampai B01, tanpa celah dan tanpa B00", () => {
  const opsi = opsiBatch(TAHUN_INI);
  assert.equal(opsi.length, TAHUN_INI - TAHUN_MASUK_MIN + 1);
  assert.equal(opsi[0].label, "B30");
  assert.equal(opsi[opsi.length - 1].label, "B01");
  for (let i = 1; i < opsi.length; i++) {
    assert.equal(opsi[i - 1].tahun - opsi[i].tahun, 1, "tahun harus berurutan tanpa celah");
  }
  assert.ok(!opsi.some((o) => o.label.startsWith("B00")));
});

test("setiap batch dari B01 sampai terbaru bisa lolos parser (round-trip)", () => {
  for (const { tahun, label } of opsiBatch(TAHUN_INI)) {
    const r = parseTahunMasuk(String(tahun), TAHUN_INI);
    assert.equal(r.ok, true, `${label} harus lolos`);
    if (r.ok) assert.equal(r.tahun, tahun);
  }
});

test("input yang harus ditolak (bentuk, nilai, tipe)", () => {
  const ditolak: unknown[] = [
    "", "   ", "B28", "b28", "28", "02024", "20245", "2024a", "2024.0", "2024,5", "1e3",
    "-2024", "+2024", "NaN", "Infinity", "1996", "1000", "2027", "9999", "0000",
    "2024 2024", "２０２４", null, undefined, 2024, ["2024", "2025"], {}, "2024\n2025",
  ];
  for (const v of ditolak) {
    const r = parseTahunMasuk(v, TAHUN_INI);
    assert.equal(r.ok, false, `harus ditolak: ${JSON.stringify(v)}`);
  }
});

test("batas: 1997 dan tahun berjalan diterima, 1996 dan tahun depan ditolak", () => {
  assert.equal(parseTahunMasuk("1997", TAHUN_INI).ok, true);
  assert.equal(parseTahunMasuk("2026", TAHUN_INI).ok, true);
  assert.equal(parseTahunMasuk("1996", TAHUN_INI).ok, false);
  assert.equal(parseTahunMasuk("2027", TAHUN_INI).ok, false);
});

test("spasi di sekitar angka diterima (dipangkas), tapi isi di dalamnya tidak", () => {
  assert.equal(parseTahunMasuk(" 2024 ", TAHUN_INI).ok, true);
  assert.equal(parseTahunMasuk("20 24", TAHUN_INI).ok, false);
});

test("tahunSekarangWib memakai zona Jakarta: 31 Des 17:30 UTC sudah 1 Jan WIB", () => {
  assert.equal(tahunSekarangWib(new Date("2026-12-31T17:30:00Z")), 2027);
  assert.equal(tahunSekarangWib(new Date("2026-12-31T16:59:00Z")), 2026);
});
