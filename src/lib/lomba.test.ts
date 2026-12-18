import { test } from "node:test";
import assert from "node:assert/strict";
import { bandingkanTerdekat, pembandingLomba, type UrutanLomba } from "./lomba.ts";

const HARI_INI = "2026-12-18";

type L = { nama: string; status: string; event_date: string; register_deadline: string };
const l = (nama: string, register_deadline: string, event_date: string, status = "tayang"): L => ({
  nama,
  status,
  event_date,
  register_deadline,
});

const urut = (daftar: L[]) => [...daftar].sort((a, b) => bandingkanTerdekat(a, b, HARI_INI)).map((x) => x.nama);

test("lomba yang dibuka di atas, deadline terdekat dulu", () => {
  const hasil = urut([
    l("jauh", "2027-03-01", "2027-04-01"),
    l("lusa", "2026-12-20", "2027-01-10"),
    l("besok", "2026-12-19", "2027-01-05"),
  ]);
  assert.deepEqual(hasil, ["besok", "lusa", "jauh"]);
});

test("urutan: dibuka, lalu pendaftaran ditutup, lalu selesai", () => {
  const hasil = urut([
    l("selesai-lama", "2026-01-01", "2026-02-01"),
    l("ditutup", "2026-12-01", "2027-01-20"),
    l("dibuka", "2026-12-25", "2027-02-01"),
    l("selesai-baru", "2026-10-01", "2026-11-01"),
  ]);
  assert.deepEqual(hasil, ["dibuka", "ditutup", "selesai-baru", "selesai-lama"]);
});

test("status admin ditutup dan selesai menang atas tanggal", () => {
  const hasil = urut([
    l("ditutup-admin", "2027-05-01", "2027-06-01", "ditutup"),
    l("selesai-admin", "2027-05-01", "2027-06-01", "selesai"),
    l("dibuka", "2027-05-01", "2027-06-01"),
  ]);
  assert.deepEqual(hasil, ["dibuka", "ditutup-admin", "selesai-admin"]);
});

test("deadline hari ini masih dibuka dan tampil sebelum yang lebih jauh", () => {
  const hasil = urut([l("besok", "2026-12-19", "2027-01-05"), l("hari-ini", "2026-12-18", "2027-01-05")]);
  assert.deepEqual(hasil, ["hari-ini", "besok"]);
});

type LU = L & { id: string; name: string };
const u = (id: string, register_deadline: string, event_date: string, status = "tayang"): LU => ({
  id,
  name: id,
  nama: id,
  status,
  event_date,
  register_deadline,
});
const urutkan = (daftar: LU[], mode: UrutanLomba, tim: Record<string, number> = {}) =>
  [...daftar].sort(pembandingLomba(mode, HARI_INI, new Map(Object.entries(tim)))).map((x) => x.id);

const CAMPUR = [
  u("Zeta-dibuka", "2026-12-30", "2027-03-01"),
  u("Alfa-dibuka", "2027-01-15", "2027-02-01"),
  u("Mid-ditutup", "2026-12-01", "2027-01-20"),
  u("Beta-selesai", "2026-09-01", "2026-10-01"),
  u("Gama-selesai", "2026-10-01", "2026-11-15"),
];

test("urutan 'terdekat': kelompok dibuka, ditutup, selesai", () => {
  assert.deepEqual(urutkan(CAMPUR, "terdekat"), [
    "Zeta-dibuka",
    "Alfa-dibuka",
    "Mid-ditutup",
    "Gama-selesai",
    "Beta-selesai",
  ]);
});

test("urutan 'tanggal': tanggal lomba terdekat di dalam kelompok, selesai terbaru dulu", () => {
  assert.deepEqual(urutkan(CAMPUR, "tanggal"), [
    "Alfa-dibuka",
    "Zeta-dibuka",
    "Mid-ditutup",
    "Gama-selesai",
    "Beta-selesai",
  ]);
});

test("urutan 'ramai': tim terbanyak di dalam kelompok, seri diurut deadline", () => {
  assert.deepEqual(urutkan(CAMPUR, "ramai", { "Alfa-dibuka": 3, "Zeta-dibuka": 3, "Beta-selesai": 9 }), [
    "Zeta-dibuka",
    "Alfa-dibuka",
    "Mid-ditutup",
    "Beta-selesai",
    "Gama-selesai",
  ]);
});

test("urutan 'az': murni alfabet tanpa pengelompokan", () => {
  assert.deepEqual(urutkan(CAMPUR, "az"), [
    "Alfa-dibuka",
    "Beta-selesai",
    "Gama-selesai",
    "Mid-ditutup",
    "Zeta-dibuka",
  ]);
});
