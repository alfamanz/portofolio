const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,63}$/;
const SOURCES = new Set(['contact-form', 'footer', 'cta-bottom']);
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
// newlines and tabs are legitimate in a message; NUL and friends are not, and
// Postgres text cannot store NUL anyway (it fails with 22P05)
const MESSAGE_CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const LIMITS = { name: 100, messageMin: 10, messageMax: 5000 };

// Characters are counted as code points, not UTF-16 code units, so an emoji
// counts once. The frontend must use the same definition ([...str].length).
const count = (s) => [...s].length;

// returns { ok: true, data } or { ok: false, fields }
export function validateContact(body) {
  const fields = {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) fields.name = 'required';
  else if (CONTROL_CHARS.test(name)) fields.name = 'invalid_chars';
  else if (count(name) > LIMITS.name) fields.name = 'too_long';

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email) fields.email = 'required';
  else if (!EMAIL_RE.test(email)) fields.email = 'invalid_email';

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) fields.message = 'required';
  else if (MESSAGE_CONTROL.test(message)) fields.message = 'invalid_chars';
  else if (count(message) < LIMITS.messageMin) fields.message = 'too_short';
  else if (count(message) > LIMITS.messageMax) fields.message = 'too_long';

  // explicit enum: an unknown value is a client bug, not something to silently
  // rewrite (docs/API.md)
  let source = 'contact-form';
  if (body.source !== undefined) {
    if (typeof body.source === 'string' && SOURCES.has(body.source)) source = body.source;
    else fields.source = 'invalid';
  }

  if (Object.keys(fields).length > 0) return { ok: false, fields };

  return { ok: true, data: { name, email, message, source } };
}
