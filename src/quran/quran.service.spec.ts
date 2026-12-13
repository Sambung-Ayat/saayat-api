import { QuranService } from './quran.service';

describe('QuranService (bundled data)', () => {
  const quran = new QuranService();

  it('serves ayah, next ayah, juz and details locally', async () => {
    const kursi = await quran.fetchAyahByGlobalNumber(262); // 2:255
    expect(kursi).toMatchObject({ numberInSurah: 255, surah: { number: 2, englishName: 'Al-Baqara', numberOfAyahs: 286 } });
    expect((await quran.fetchNextAyah(262)).numberInSurah).toBe(256);

    const juz30 = await quran.fetchJuz(30);
    expect(juz30[0]).toMatchObject({ numberInSurah: 1, surah: { number: 78 } });
    expect(juz30[juz30.length - 1].number).toBe(6236);

    const d = await quran.fetchAyahDetails(262, 'en');
    expect(d.audio).toBe('https://everyayah.com/data/Alafasy_128kbps/002255.mp3');
    expect(d.translation).toMatch(/^Allah - there is no deity/);
    expect((await quran.fetchAyahDetails(1)).translation).toMatch(/^Dengan menyebut nama Allah/);

    await expect(quran.fetchNextAyah(6236)).rejects.toThrow();
  });
});
