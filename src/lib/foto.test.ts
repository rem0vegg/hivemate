import { test } from "node:test";
import assert from "node:assert/strict";
import { deteksiFormatGambar, jalurFotoProfil } from "./foto.ts";

const bytes = (...xs: number[]) => Uint8Array.from(xs);

test("mengenali JPEG, PNG, dan WebP dari isi file", () => {
  assert.equal(deteksiFormatGambar(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0)), "jpeg");
  assert.equal(deteksiFormatGambar(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0)), "png");
  const webp = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
  assert.equal(deteksiFormatGambar(webp), "webp");
});

test("menolak SVG, HTML, dan file yang hanya meniru ekstensi gambar", () => {
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.equal(deteksiFormatGambar(svg), null);
  const html = new TextEncoder().encode("<!DOCTYPE html><html></html>");
  assert.equal(deteksiFormatGambar(html), null);
  // JPEG yang terpotong atau RIFF selain WEBP.
  assert.equal(deteksiFormatGambar(bytes(0xff, 0xd8)), null);
  assert.equal(deteksiFormatGambar(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45)), null);
  assert.equal(deteksiFormatGambar(new Uint8Array(0)), null);
});

test("jalur foto hanya untuk UUID yang valid", () => {
  const id = "2f7c1d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
  assert.equal(jalurFotoProfil(id), `${id}/avatar.webp`);
  assert.throws(() => jalurFotoProfil("../orang-lain"));
  assert.throws(() => jalurFotoProfil(`${id}/../x`));
});
