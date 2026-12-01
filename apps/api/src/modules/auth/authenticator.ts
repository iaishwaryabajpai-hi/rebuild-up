import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export type AuthenticatorState = {
  secret: string;
  lastStep: number;
  recovery: string[];
  failures: number;
  lockedUntil: number;
};

const base32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function setupKey(secret: Buffer) {
  let output = '';
  let bits = 0;
  let buffer = 0;
  for (const byte of secret) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += base32[(buffer >>> bits) & 31];
    }
  }
  return output;
}

export function seal(value: object, key: Buffer, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(context));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

export function unseal<T>(value: string, key: Buffer, context: string): T {
  const data = Buffer.from(value, 'base64url');
  const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(data.subarray(12, 28));
  return JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString('utf8')) as T;
}

export function authenticatorStep(secret: string, code: string, now = Date.now()): number | undefined {
  if (!/^\d{6}$/.test(code)) return;
  const step = Math.floor(now / 30_000);
  for (const candidate of [step, step - 1, step + 1]) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(candidate));
    const digest = createHmac('sha1', Buffer.from(secret, 'hex')).update(counter).digest();
    const offset = digest[digest.length - 1]! & 15;
    const expected = String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return candidate;
  }
}

export const hashRecoveryCode = (code: string) => createHash('sha256').update(code.toLowerCase()).digest('hex');
