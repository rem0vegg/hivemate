import { test } from "node:test";
import assert from "node:assert/strict";
import { ambilKategori } from "./kategori.ts";

test("ambilKategori membuang duplikat dan mempertahankan urutan", () => {
  const fd = new FormData();
  fd.append("categories", "Cryptography");
  fd.append("categories", "Web Exploitation");
  fd.append("categories", "Cryptography");
  assert.deepEqual(ambilKategori(fd), ["Cryptography", "Web Exploitation"]);
});

test("ambilKategori mengembalikan daftar kosong jika tidak ada centang", () => {
  assert.deepEqual(ambilKategori(new FormData()), []);
});
