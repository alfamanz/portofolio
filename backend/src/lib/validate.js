const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SOURCES = new Set(['contact-form', 'footer', 'cta-bottom']);

const LIMITS = { name: 100, messageMin: 10, messageMax: 5000 };

// returns { ok: true, data } or { ok: false, fields }
export function validateContact(body) {
  const fields = {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) fields.name = 'required';
  else if (name.length > LIMITS.name) fields.name = 'too_long';

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!rawEmail) fields.email = 'required';
  else if (!EMAIL_RE.test(rawEmail)) fields.email = 'invalid_email';

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) fields.message = 'required';
  else if (message.length < LIMITS.messageMin) fields.message = 'too_short';
  else if (message.length > LIMITS.messageMax) fields.message = 'too_long';

  let source = typeof body.source === 'string' ? body.source : 'contact-form';
  if (!SOURCES.has(source)) source = 'contact-form';

  if (Object.keys(fields).length > 0) return { ok: false, fields };

  return { ok: true, data: { name, email: rawEmail, message, source } };
}
