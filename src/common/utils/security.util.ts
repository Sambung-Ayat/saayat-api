import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from 'crypto';

// Fallback secret is only allowed for local dev and jest; anything else must set CHALLENGE_SECRET.
const DEV_ENVS = ['development', 'test'];
const TTL_MS = 1000 * 60 * 10; // 10 minutes

function loadKey(): Buffer {
  const secret = process.env.CHALLENGE_SECRET;
  if (!secret && !DEV_ENVS.includes(process.env.NODE_ENV ?? '')) {
    throw new Error(
      `CHALLENGE_SECRET must be set (NODE_ENV=${process.env.NODE_ENV ?? 'unset'})`,
    );
  }
  return createHash('sha256')
    .update(secret || 'dev-secret-change-me-in-production')
    .digest();
}

// Evaluated at import: the app refuses to boot without a secret outside dev.
const KEY = loadKey();

export interface ChallengePayload {
  jti: string; // single-use id, recorded in used_challenge on validate
  correctId: number;
  currentAyahId: number;
  choiceMap: Record<string, number>;
  exp: number;
}

/**
 * Token = base64url(iv | authTag | AES-256-GCM ciphertext).
 * The client can neither read the answer nor alter the payload.
 */
export function generateChallenge(
  correctId: number,
  currentAyahId: number,
  choiceMap: Record<string, number>,
): string {
  const payload: ChallengePayload = {
    jti: randomUUID(),
    correctId,
    currentAyahId,
    choiceMap,
    exp: Date.now() + TTL_MS,
  };

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', KEY, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);

  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString(
    'base64url',
  );
}

/** Returns the payload, or null if the token is forged, tampered or expired. Does NOT check reuse. */
export function verifyChallenge(token: string): ChallengePayload | null {
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 29) return null;

    const decipher = createDecipheriv('aes-256-gcm', KEY, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const plaintext = Buffer.concat([
      decipher.update(raw.subarray(28)),
      decipher.final(), // throws on tamper
    ]).toString('utf8');

    const payload: ChallengePayload = JSON.parse(plaintext);
    if (!payload.jti || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}
