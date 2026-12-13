import { ForbiddenException } from '@nestjs/common';
import { QuizService } from './quiz.service';
import {
  generateChallenge,
  verifyChallenge,
} from '@/common/utils/security.util';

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

  it('treats a choiceKey not in choiceMap as wrong', async () => {
    const token = generateChallenge(2, 1, { opt_1: 2, opt_2: 5 });
    const res = await service.validateAnswer(
      { choiceKey: 'opt_9', challengeToken: token },
      null,
    );
    expect(res.data!.isCorrect).toBe(false);
  });

  it('verify does not consume; consumeChallenge is the single-use gate', async () => {
    const token = generateChallenge(2, 1, { opt_1: 2 });
    const p = verifyChallenge(token)!;
    expect(verifyChallenge(token)).not.toBeNull(); // verifying twice is fine
    await service.consumeChallenge(p.jti, p.exp);
    await expect(service.consumeChallenge(p.jti, p.exp)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects a forged token', async () => {
    await expect(
      service.validateAnswer({ choiceKey: 'opt_1', challengeToken: 'abc' }, null),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
