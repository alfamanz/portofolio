/* Contact form: validation mirroring the API contract, request states and
   copy from docs/DESIGN.md section 5. No dependencies. */
(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  if (!form) return;

  var TIMEOUT_MS = 15000;
  var MAX_MESSAGE = 5000;
  var MIN_MESSAGE = 10;
  var MAX_NAME = 100;
  var WARN_AT = 4500;

  var fields = {
    name: { input: document.getElementById('name'), error: document.getElementById('name-error'), max: MAX_NAME },
    email: { input: document.getElementById('email'), error: document.getElementById('email-error') },
    message: { input: document.getElementById('message'), error: document.getElementById('message-error'), max: MAX_MESSAGE }
  };
  var honeypot = document.getElementById('company-website');
  var counter = document.getElementById('message-counter');
  var submit = document.getElementById('submit-button');
  var submitLabel = document.getElementById('submit-label');
  var spinner = document.getElementById('submit-spinner');
  var status = document.getElementById('form-status');
  var statusMessage = document.getElementById('status-message');
  var statusActions = document.getElementById('status-actions');
  var retryButton = document.getElementById('retry-button');
  var userTyped = false;
  var pending = false;
  var countdownTimer = null;

  var FIELD_COPY = {
    name: {
      required: 'Nama belum diisi.',
      invalid_chars: 'Nama berisi karakter yang tidak bisa diproses. Hapus atau tulis ulang bagian itu.',
      too_long: 'Nama terlalu panjang, maksimal 100 karakter.'
    },
    email: {
      required: 'Email belum diisi.',
      invalid_email: 'Format email belum benar. Contoh: nama@domain.com'
    },
    message: {
      required: 'Pesan belum diisi.',
      invalid_chars: 'Pesan berisi karakter yang tidak bisa diproses. Kalau baru paste, bersihkan dulu teksnya lalu coba lagi.',
      too_short: 'Pesan terlalu pendek, minimal 10 karakter.',
      too_long: 'Pesan terlalu panjang, maksimal 5000 karakter.'
    },
    source: {
      invalid: 'Ada yang tidak beres di halaman ini. Muat ulang lalu coba lagi.'
    }
  };

  var STATUS_COPY = {
    malformed_body: 'Ada yang tidak beres di halaman ini. Muat ulang dan coba lagi.',
    not_found: 'Ada yang tidak beres di halaman ini. Muat ulang dan coba lagi.',
    method_not_allowed: 'Ada yang tidak beres di halaman ini. Muat ulang dan coba lagi.',
    duplicate_message: 'Pesanmu sudah pernah terkirim.',
    payload_too_large: 'Pesannya terlalu panjang untuk dikirim. Ringkas sedikit, maksimal 5000 karakter.',
    rate_limited: 'Terlalu banyak percobaan. Coba lagi dalam {n} detik.',
    server_error: 'Server gagal memproses pesanmu. Coba lagi beberapa saat lagi.',
    origin_not_allowed: 'Permintaan ini ditolak server. Kalau ini halaman preview, pastikan domainnya terdaftar.',
    offline: 'Koneksi terputus. Periksa jaringan lalu coba lagi.',
    blocked_origin: 'Permintaan diblokir karena asal halaman. Ini soal konfigurasi, bukan isianmu.',
    timeout: 'Server tidak merespons dalam 15 detik. Coba lagi.'
  };

  function codePoints(value) {
    return Array.from(value).length;
  }

  function hasControlChars(value, allowWhitespace) {
    var pattern = allowWhitespace ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/ : /[\u0000-\u001F\u007F]/;
    return pattern.test(value);
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,63}$/.test(value) && !hasControlChars(value, false);
  }

  function validateField(key) {
    var field = fields[key];
    var value = field.input.value.trim();

    if (key === 'name') {
      if (!value) return 'required';
      if (hasControlChars(value, false)) return 'invalid_chars';
      if (codePoints(value) > MAX_NAME) return 'too_long';
    }

    if (key === 'email') {
      if (!value) return 'required';
      if (!isValidEmail(value)) return 'invalid_email';
    }

    if (key === 'message') {
      if (!value) return 'required';
      if (hasControlChars(value, true)) return 'invalid_chars';
      if (codePoints(value) < MIN_MESSAGE) return 'too_short';
      if (codePoints(value) > MAX_MESSAGE) return 'too_long';
    }

    return null;
  }

  function setFieldError(key, reason) {
    var field = fields[key];
    if (!field) return;
    if (!reason) {
      field.error.textContent = '';
      field.input.removeAttribute('aria-invalid');
      return;
    }
    var copy = (FIELD_COPY[key] && FIELD_COPY[key][reason]) || 'Isian ini belum bisa diproses.';
    field.error.textContent = copy;
    field.input.setAttribute('aria-invalid', 'true');
  }

  function clearAllErrors() {
    Object.keys(fields).forEach(function (key) { setFieldError(key, null); });
  }

  function validateAll() {
    var firstInvalid = null;
    Object.keys(fields).forEach(function (key) {
      var reason = validateField(key);
      setFieldError(key, reason);
      if (reason && !firstInvalid) firstInvalid = fields[key].input;
    });
    return firstInvalid;
  }

  function updateCounter() {
    if (!counter) return;
    var length = codePoints(fields.message.input.value);
    counter.textContent = length + '/' + MAX_MESSAGE;
    counter.dataset.state = length > MAX_MESSAGE ? 'danger' : length >= WARN_AT ? 'warning' : 'ok';
  }

  function setPending(isPending) {
    pending = isPending;
    submit.disabled = isPending;
    submit.setAttribute('aria-busy', String(isPending));
    spinner.hidden = !isPending;
    submitLabel.textContent = isPending ? 'Mengirim…' : 'Kirim pesan';
  }

  function hideStatus() {
    status.hidden = true;
    status.className = 'status';
    statusActions.hidden = true;
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function showStatus(kind, message, retryable) {
    status.hidden = false;
    status.className = 'status status--' + kind;
    statusMessage.textContent = message;
    status.querySelectorAll('[data-status-icon]').forEach(function (icon) {
      icon.hidden = icon.getAttribute('data-status-icon') !== kind;
    });
    statusActions.hidden = !retryable;
    if (retryButton) retryButton.disabled = false;
    if (retryButton) retryButton.textContent = 'Coba lagi';
  }

  function retryAfterSeconds(response, data) {
    var header = response && response.headers ? response.headers.get('Retry-After') : null;
    if (header) {
      if (/^\d+$/.test(header.trim())) return parseInt(header, 10);
      var date = Date.parse(header);
      if (!isNaN(date)) return Math.max(0, Math.ceil((date - Date.now()) / 1000));
    }
    if (data && typeof data.retry_after === 'number') return Math.ceil(data.retry_after);
    return null;
  }

  function startCountdown(seconds) {
    if (!retryButton) return;
    var remaining = Math.max(1, Math.ceil(seconds));
    retryButton.disabled = true;
    retryButton.textContent = 'Coba lagi dalam ' + remaining + ' detik';
    countdownTimer = setInterval(function () {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(countdownTimer);
        countdownTimer = null;
        retryButton.disabled = false;
        retryButton.textContent = 'Coba lagi';
        return;
      }
      retryButton.textContent = 'Coba lagi dalam ' + remaining + ' detik';
    }, 1000);
  }

  function applyServerFields(data) {
    if (!data || !data.fields) return [];
    var unmapped = [];
    Object.keys(data.fields).forEach(function (key) {
      if (fields[key]) {
        setFieldError(key, data.fields[key]);
      } else {
        unmapped.push(key);
      }
    });
    return unmapped;
  }

  function endpoint() {
    var meta = document.querySelector('meta[name="api-base"]');
    var base = meta ? (meta.getAttribute('content') || '').trim() : '';
    return base ? base.replace(/\/+$/, '') + '/api/contact' : form.action;
  }

  function submitForm() {
    if (pending) return;
    hideStatus();
    updateCounter();

    var firstInvalid = validateAll();
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // A password manager may fill the honeypot. If the person actually typed
    // in a visible field, clear it so a real message is never discarded.
    if (honeypot && userTyped) honeypot.value = '';

    var payload = {
      name: fields.name.input.value.trim(),
      email: fields.email.input.value.trim(),
      message: fields.message.input.value.trim(),
      source: form.dataset.source || 'contact-form',
      hp: honeypot ? honeypot.value : ''
    };

    var controller = new AbortController();
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);

    setPending(true);

    fetch(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    }).then(function (response) {
      return response.text().then(function (text) {
        var data = null;
        try { data = JSON.parse(text); } catch (e) {}
        return { response: response, data: data };
      });
    }).then(function (result) {
      var response = result.response;
      var data = result.data || {};

      if (response.ok) {
        showStatus('success', 'Pesan terkirim. Terima kasih, aku akan membalas secepatnya.', false);
        form.reset();
        updateCounter();
        clearAllErrors();
        userTyped = false;
        return;
      }

      var STATUS_ERROR = {
        400: 'malformed_body',
        403: 'origin_not_allowed',
        404: 'not_found',
        405: 'method_not_allowed',
        409: 'duplicate_message',
        413: 'payload_too_large',
        422: 'validation_failed',
        429: 'rate_limited',
        500: 'server_error'
      };
      var error = data.error || STATUS_ERROR[response.status] || 'server_error';

      if (error === 'validation_failed') {
        var unmapped = applyServerFields(data);
        if (unmapped.length) {
          var extra = unmapped.map(function (key) {
            return (FIELD_COPY[key] && FIELD_COPY[key][data.fields[key]]) || 'Ada yang tidak beres di halaman ini. Muat ulang lalu coba lagi.';
          }).join(' ');
          showStatus('error', extra, false);
        }
        var first = Object.keys(data.fields || {})[0];
        if (first && fields[first]) fields[first].input.focus();
        return;
      }

      // 403 cannot succeed by retrying (configuration), and 413 needs the
      // message shortened first, so neither offers a retry button.
      var retryable = error === 'rate_limited' || error === 'server_error';
      var seconds = error === 'rate_limited' ? retryAfterSeconds(response, data) : null;
      var message = STATUS_COPY[error] || STATUS_COPY.server_error;

      if (error === 'rate_limited') {
        if (seconds !== null) {
          message = message.replace('{n}', String(Math.ceil(seconds)));
        } else {
          message = 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
        }
      }

      showStatus('error', message, retryable);
      if (error === 'rate_limited' && seconds !== null) startCountdown(seconds);
    }).catch(function (error) {
      if (timedOut || (error && error.name === 'AbortError')) {
        showStatus('error', STATUS_COPY.timeout, true);
      } else {
        showStatus('error', STATUS_COPY.offline, true);
      }
    }).finally(function () {
      clearTimeout(timer);
      setPending(false);
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    submitForm();
  });

  ['name', 'email', 'message'].forEach(function (key) {
    var input = fields[key].input;
    input.addEventListener('input', function () {
      userTyped = true;
      if (input.getAttribute('aria-invalid') === 'true') setFieldError(key, null);
      if (key === 'message') updateCounter();
    });
  });

  if (retryButton) {
    retryButton.addEventListener('click', function () {
      if (retryButton.disabled) return;
      submitForm();
    });
  }

  updateCounter();
})();
