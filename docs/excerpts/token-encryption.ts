/**
 * Pattern: encrypt third-party access tokens at rest.
 * Simplified illustration, rewritten for this page (not a production file).
 *
 * AES-256-GCM with a random IV per message. The stored value is versioned, so the format
 * can change later without breaking old rows. The key lives only in the environment,
 * never in the database or in git.
 *
 * `aad` (additional authenticated data) ties a ciphertext to the row it belongs to, so a
 * value copied from one row into another fails to decrypt.
 */
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const VERSION = 'v1';

function assertKey(key: Buffer): void {
  if (key.length !== 32) throw new Error('Key must be 32 bytes');
}

export function seal(plain: string, key: Buffer, aad = ''): string {
  assertKey(key);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(aad));
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), data].map((p) => (typeof p === 'string' ? p : p.toString('base64url'))).join('.');
}

export function open(sealed: string, key: Buffer, aad = ''): string {
  assertKey(key);
  const [version, iv, tag, data] = sealed.split('.');
  if (version !== VERSION || !iv || !tag || !data) throw new Error('Unsupported ciphertext');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(Buffer.from(tag, 'base64url')); // wrong key, wrong aad or tampering all throw here
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}

// Usage:
//   const stored = seal(pageToken, key, `social-account:${account.id}`);
//   const token = open(stored, key, `social-account:${account.id}`);
//
// And the API never returns the field: tokens are write-only from the outside.
