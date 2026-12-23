// One-off generator for src/quran/data/quran.json.
// Usage: download the three editions, then
//   curl -o uthmani.json https://api.alquran.cloud/v1/quran/quran-uthmani
//   curl -o id.json      https://api.alquran.cloud/v1/quran/id.indonesian
//   curl -o en.json      https://api.alquran.cloud/v1/quran/en.sahih
//   node scripts/build-quran-data.js uthmani.json id.json en.json
const fs = require('fs');
const path = require('path');

const [uthmaniFile, idFile, enFile] = process.argv.slice(2);
if (!enFile) throw new Error('usage: build-quran-data.js <uthmani> <id> <en>');

const load = (f) => JSON.parse(fs.readFileSync(f, 'utf8')).data.surahs;
const flat = (surahs) => surahs.flatMap((s) => s.ayahs.map((a) => a.text));

const uthmani = load(uthmaniFile);
const out = {
  source:
    'Text: Tanzil Quran Text (Uthmani), CC BY 3.0, https://tanzil.net. ' +
    'Translations: id.indonesian (Kementerian Agama RI), en.sahih (Saheeh International), via Tanzil. ' +
    'Fetched from api.alquran.cloud.',
  surahs: uthmani.map((s) => ({
    number: s.number,
    name: s.name,
    englishName: s.englishName,
    numberOfAyahs: s.ayahs.length,
  })),
  // [surahNumber, numberInSurah, juz, text], index = global number - 1
  ayahs: uthmani.flatMap((s) =>
    s.ayahs.map((a) => [s.number, a.numberInSurah, a.juz, a.text]),
  ),
  translations: { id: flat(load(idFile)), en: flat(load(enFile)) },
};

if (out.ayahs.length !== 6236) throw new Error(`expected 6236 ayahs, got ${out.ayahs.length}`);
for (const l of ['id', 'en'])
  if (out.translations[l].length !== 6236) throw new Error(`${l}: wrong count`);

const dest = path.join(__dirname, '..', 'src', 'quran', 'data', 'quran.json');
fs.writeFileSync(dest, JSON.stringify(out));
console.log(`wrote ${dest} (${fs.statSync(dest).size} bytes)`);
