import { generateChallenge, verifyChallenge } from './security.util';

describe('challenge token', () => {
  const choiceMap = { opt_1: 11, opt_2: 4242, opt_3: 77, opt_4: 9 };

  it('round-trips a valid token', () => {
    const p = verifyChallenge(generateChallenge(4242, 4241, choiceMap));
    expect(p).toMatchObject({ correctId: 4242, currentAyahId: 4241, choiceMap });
    expect(p!.jti).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('does not reveal the correct option or ayah ids', () => {
    const token = generateChallenge(4242, 4241, choiceMap);
    const decoded = Buffer.from(token, 'base64url').toString('latin1');
    for (const needle of ['4242', '4241', 'opt_', 'correctId', 'choiceMap'])
      expect(decoded).not.toContain(needle);
    expect(token).not.toContain('.'); // no plaintext payload segment
  });

  it('rejects a tampered token', () => {
    const raw = Buffer.from(generateChallenge(4242, 4241, choiceMap), 'base64url');
    for (const i of [0, 15, raw.length - 1]) {
      const t = Buffer.from(raw);
      t[i] ^= 0x01;
      expect(verifyChallenge(t.toString('base64url'))).toBeNull();
    }
    expect(verifyChallenge('garbage')).toBeNull();
    expect(verifyChallenge('')).toBeNull();
  });

  it('rejects an expired token', () => {
    const token = generateChallenge(1, 2, choiceMap);
    const spy = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 11 * 60 * 1000);
    expect(verifyChallenge(token)).toBeNull();
    spy.mockRestore();
  });
});
