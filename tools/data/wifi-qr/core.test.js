const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeWifiField, buildWifiPayload, wifiCardSvg } = require('./core.js');

test('wifi-qr: escapeWifiField escapes special QR delimiters', () => {
  assert.equal(escapeWifiField('Cafe;Guest:1,"Hi"\\'), 'Cafe\\;Guest\\:1\\,\\"Hi\\"\\\\');
});

test('wifi-qr: buildWifiPayload builds WPA, nopass and hidden strings with validation', () => {
  assert.equal(
    buildWifiPayload({ ssid: 'Home:5G', password: 'a;b', encryption: 'WPA', hidden: true }),
    'WIFI:T:WPA;S:Home\\:5G;P:a\\;b;H:true;;'
  );
  assert.equal(
    buildWifiPayload({ ssid: 'Guest', encryption: 'nopass' }),
    'WIFI:T:nopass;S:Guest;P:;H:false;;'
  );
  assert.throws(() => buildWifiPayload({ ssid: '', password: 'secret' }), /SSID/);
  assert.throws(() => buildWifiPayload({ ssid: 'Home', password: '', encryption: 'WPA' }), /password/);
  assert.throws(() => buildWifiPayload({ ssid: 'Home', encryption: 'INVALID' }), /security/);
});

test('wifi-qr: wifiCardSvg escapes XML and omits password when showPassword is false', () => {
  const matrix = [[true, false], [false, true]];
  const hiddenPw = wifiCardSvg(matrix, { ssid: 'A&B<1>', password: 'SECRET_PASS', showPassword: false });
  assert.ok(hiddenPw.includes('A&amp;B&lt;1&gt;'));
  assert.ok(!hiddenPw.includes('SECRET_PASS'));

  const shownPw = wifiCardSvg(matrix, { ssid: 'Home', password: 'P&<1>', showPassword: true });
  assert.ok(shownPw.includes('P&amp;&lt;1&gt;'));
});
