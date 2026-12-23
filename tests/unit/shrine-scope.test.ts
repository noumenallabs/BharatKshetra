import { test } from "node:test";
import assert from "node:assert/strict";
import { nonShrineKind } from "../../src/lib/ingest/shrine-scope";

test("puja committees and clubs are not shrines", () => {
  for (const name of [
    "37 Pally",
    "Bhowanipore 22 Pally",
    "Bagbazar Sarbojanin Durgotsav",
    "Suruchi Sangha",
    "Vivekananda Sporting Club",
    "Jai Bhawani Navratri Utsav Mandal Trust",
    "New Sama Road cha Raja",
    "Pally Unnayan Samiti",
  ]) {
    assert.equal(nonShrineKind(name), "puja_committee", name);
  }
});

test("facilities are not shrines", () => {
  for (const name of [
    "koya hotel and fast foods",
    "Hari Ghost Street",
    "Pilgrim Rest House",
    "Lingaraj Guest House",
    "RAJ SCHOOL",
    "South Indian Bank Ayarkulam Branch",
    "Park Circus",
    "Bhakt Nivas Dwarka",
    "Sant Nirankari Satsang Bhawan",
  ]) {
    assert.equal(nonShrineKind(name), "facility", name);
  }
});

test("shrines and prayer houses stay in scope", () => {
  for (const name of [
    "Lake Pally Shiv Mandir",
    "Lingaraj Rest House",
    "Lingaraja Bisrama Ghara",
    "Rasmancha of Mandal Family, Jagatballavpur",
    "64 Pally Durga Pujo",
    "Ananda Nagar Unnayan Samiti Namghar",
    "Hediabad Sarbajanin Harisobha",
    "Kachhari Bari Sarbajanin Hari Sava",
    "Gouranga Jiu Samaj Sangha",
    "Sriman Madhava Sangha",
    "Seva Samiti Aarti ghaat chatanagh",
    "Edapally Mariyamman Temple",
    "Ahinsa Vihar Colony Ram Mandir",
    "Ramakrishna Math and Mission",
    "Biahuti Bhawan",
    "Bharat Sevashram Sangha",
    "",
  ]) {
    assert.equal(nonShrineKind(name), null, name);
  }
});
