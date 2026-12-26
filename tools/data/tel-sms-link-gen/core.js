(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["tel-sms-link-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 32,768 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function run(input, mode = 'Tel + SMS links & HTML') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    let phone = '', msg = '';
    for (const l of lines) {
      const m = /^(phone|tel|number|message|body|sms)\s*:\s*(.*)$/i.exec(l);
      if (m) {
        if (/^(?:phone|tel|number)$/i.test(m[1])) phone = m[2].trim();
        else msg = m[2].trim();
      } else if (!phone && l.trim()) {
        phone = l.trim();
      }
    }
    const leadPlus = phone.trim().startsWith('+');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 3 || digits.length > 15) throw new Error('Enter a valid phone number (3–15 digits).');
    const e164 = (leadPlus ? '+' : '') + digits;
    const telUri = 'tel:' + e164;
    const smsUri = 'sms:' + e164 + (msg ? '?body=' + encodeURIComponent(msg) : '');
    if (mode === 'tel: URI only') return telUri;
    if (mode === 'sms: URI only') return smsUri;
    return [
      'tel: URI:  ' + telUri,
      'sms: URI:  ' + smsUri,
      '',
      'HTML Call: <a href="' + esc(telUri) + '">Call ' + esc(phone) + '</a>',
      'HTML SMS:  <a href="' + esc(smsUri) + '">Text ' + esc(phone) + '</a>'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "phone: +1 (555) 014-8920\nmessage: Hi! Confirming our 3pm demo.",
      modes: ["Tel + SMS links & HTML","tel: URI only","sms: URI only"],
      code: true,
      placeholder: "Enter phone: +1 555 014 8920 and optional message: text…",
      limitText: 'Up to 32,768 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
