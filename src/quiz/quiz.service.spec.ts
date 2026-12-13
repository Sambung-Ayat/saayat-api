import { ForbiddenException } from '@nestjs/common';
import { QuizService } from './quiz.service';
import { generateChallenge } from '@/common/utils/security.util';

// Fake used_challenge repo: insert throws a Postgres unique violation on a duplicate jti.
function fakeUsedChallengeRepo() {
  const seen = new Set<string>();
  return {
    insert: async ({ jti }: { jti: string }) => {
      if (seen.has(jti)) throw Object.assign(new Error('dup'), { code: '23505' });
      seen.add(jti);
    },
    delete: async () => undefined,
  };
}

describe('QuizService.validateAnswer replay protection', () => {
  const quran = {
    fetchNextAyah: async (n: number) => ({
      number: n + 1,
      text: 'x',
      numberInSurah: 2,
      surah: { number: 1, name: '', englishName: '', numberOfAyahs: 7 },
    }),
  };
  const service = new QuizService(
    quran as any,
    {} as any,
    {} as any,
    {} as any,
    fakeUsedChallengeRepo() as any,
  );

  it('accepts a token once and rejects it on reuse', async () => {
    const token = generateChallenge(2, 1, { opt_1: 2, opt_2: 5 });
    const dto = { choiceKey: 'opt_1', challengeToken: token };

    const first = await service.validateAnswer(dto, null);
    expect(first.data!.isCorrect).toBe(true);

    await expect(service.validateAnswer(dto, null)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects a forged token', async () => {
    await expect(
      service.validateAnswer({ choiceKey: 'opt_1', challengeToken: 'abc' }, null),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
