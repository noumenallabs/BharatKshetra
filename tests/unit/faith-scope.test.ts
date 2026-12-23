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
  assert.equal(nonHinduFaith("Peer Baba Makhan Shah Sthal"), "islamic");
  assert.equal(nonHinduFaith("PGurdwara Guru Nanak Dev Bharatpur"), "sikh");
  assert.equal(nonHinduFaith("Shri Guru Nanak Singh Sabha, Gandhidham"), "sikh");
  assert.equal(nonHinduFaith("Sri Gur Singh Sabha Digwadih"), "sikh");
  assert.equal(nonHinduFaith("Parle Jin Mandir"), "jain");
  assert.equal(nonHinduFaith("Jirawala Tirth"), "jain");
  assert.equal(nonHinduFaith("Prak Bodhi Temple"), "buddhist");
  assert.equal(nonHinduFaith("Thazhathangady Pally"), "islamic");
  assert.equal(nonHinduFaith("Valiya Juma Pally"), "islamic");
  assert.equal(nonHinduFaith("Thumpamon Valiya Pally"), "christian");
  assert.equal(nonHinduFaith("Marthoman Cheriyapally, Kothamangalam"), "christian");
  assert.equal(nonHinduFaith("Vattal Kurishu Palli"), "christian");
  assert.equal(nonHinduFaith("Kurisupally"), "christian");
  assert.equal(nonHinduFaith("Thiruvithamcode Arappally"), "christian");
  assert.equal(nonHinduFaith("Holy Cross Shrine Mapranam"), "christian");
  assert.equal(nonHinduFaith("Heavenly Feast TVM Diocese"), "christian");
  assert.equal(nonHinduFaith("Banaji Limji Agiary"), "zoroastrian");
  assert.equal(nonHinduFaith("Parsi Fire Temple, Secunderabad"), "zoroastrian");
});

test("names shared with Hindu usage stay in scope", () => {
  for (const name of [
    "Mahaveer Mandir",
    "Dungeshwari Temple (Prak Bodhi)",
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
    "Baba Ramdev Pir Temple",
    "Shri Ramdevnu Pir Baba",
    "Khalsa Shiva temple",
    "Shri Dera Thakur Dwara",
    "Edapally Mariyamman Temple",
    "Thiruppaarththanpalli",
    "Bhowanipore 22 Pally",
    "Uliyoor Kaippally Sree Mahadeva Temple",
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
