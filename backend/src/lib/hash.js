import { createHmac } from 'node:crypto';

// One secret for every digest. Required in production: a default salt would
// make the hashes reversible (the IP space is only 2^32).
function secret() {
  const value = process.env.DEDUPE_SALT;
  if (value && value.length > 0) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DEDUPE_SALT is required in production');
  }
  return 'dev-only-salt';
}

function digest(purpose, value) {
  return createHmac('sha256', secret())
    .update(purpose)
    .update('\0')
    .update(String(value))
    .digest('hex');
}

export function emailKey(email) {
  return digest('email', email);
}

export function messageHash(message) {
  return digest('message', message.trim().toLowerCase());
}

// raw IPs are never stored, only this digest
export function ipHash(ip) {
  return digest('ip', ip);
}
