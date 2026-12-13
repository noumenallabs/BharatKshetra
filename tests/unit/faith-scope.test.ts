import { test } from "node:test";
import assert from "node:assert/strict";
import { nonHinduFaith } from "../../src/lib/ingest/faith-scope";

test("clear non-Hindu sites are out of scope", () => {
  assert.equal(nonHinduFaith("Shree 1008 Mahavira Swami Digambar Jain Temple"), "jain");
  assert.equal(nonHinduFaith("Shri Mahavirji"), "jain");
  assert.equal(nonHinduFaith("Shantinath Jain Temple"), "jain");
  assert.equal(nonHinduFaith("Namphake Buddhist Monastery"), "buddhist");
  assert.equal(nonHinduFaith("Stakrimo Monastery"), "buddhist");
  assert.equal(nonHinduFaith("Mulagandha Kuti Vihar"), "buddhist");
  assert.equal(nonHinduFaith("Gurdwara Janam Asthan Baba Buddha Ji"), "sikh");
  assert.equal(nonHinduFaith("Gurdwara Sri Guru Singh Sabha Ganesh Peth"), "sikh");
  assert.equal(nonHinduFaith("Gurdwara Sri Guru Singh Sabha RZ Block Vishnu Garden"), "sikh");
  assert.equal(nonHinduFaith("Basilica of Bom Jesus"), "christian");
  assert.equal(nonHinduFaith("Henry Martyn's Pagoda"), "christian");
  assert.equal(nonHinduFaith("Adoration Monastery of the Sisters of St-Clare"), "christian");
  assert.equal(nonHinduFaith("St. Teresa’s Shrine, Mahé"), "christian");
  assert.equal(nonHinduFaith("Jama Masjid"), "islamic");
  assert.equal(nonHinduFaith("Banaji Limji Agiary"), "zoroastrian");
  assert.equal(nonHinduFaith("Parsi Fire Temple, Secunderabad"), "zoroastrian");
});

test("names shared with Hindu usage stay in scope", () => {
  for (const name of [
    "Mahaveer Mandir",
    "Shri Mahaveer Hanuman Mandir Khushala",
    "Hanuman Temple of Mahavir Pahari",
    "Kali Bari Mayur Vihar",
    "Satsang Vihar",
    "Adinatha Perumal Temple",
    "Buddhanath Temple",
    "Kuti group of temples and Vaishnava monastery, Thoban",
    "Shiva temple and monastery, Chandrehe",
    "Sri Raman Vihari Goudiya Math",
    "Durga Temple",
    "Darga",
    "Shantinath Shiva temple",
    "Bhagavati Temple and Jaina-bas Relief",
    "Rakhetra Hindu and Jain Caves",
    "Shantinath Mahadev",
    "Shantinathjiu temple",
    "Jain Leni (Kalika Mandir)",
    "Srisailam Bhramaramba Mallikarjuna Temple",
  ]) {
    assert.equal(nonHinduFaith(name), null, name);
  }
});

test("empty input is in scope", () => {
  assert.equal(nonHinduFaith(), null);
  assert.equal(nonHinduFaith(null, "  "), null);
});
