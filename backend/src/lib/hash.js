import { createHmac } from 'node:crypto';

// hash email so the raw address is not stored in the dedupe index
export function emailKey(email) {
  const salt = process.env.DEDUPE_SALT ?? 'dev-only-salt';
  return createHmac('sha256', salt).update(email).digest('hex');
}

export function messageHash(message) {
  return createHmac('sha256', 'dedupe')
    .update(message.trim().toLowerCase())
    .digest('hex');
}

// raw IPs are never stored, only this digest
export function ipHash(ip) {
  const salt = process.env.DEDUPE_SALT ?? 'dev-only-salt';
  return createHmac('sha256', salt).update(String(ip)).digest('hex');
}
