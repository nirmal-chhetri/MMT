// Pure operations. Input handling and browser permissions belong to the panels.
const TEXT_MAX_BYTES = 400000;
const SHORT_MAX_BYTES = 1024;
const textEncoder = new TextEncoder();

function assertTextInput(text, msg, limit = TEXT_MAX_BYTES) {
  if (typeof text !== 'string') throw new Error(msg);
  if (textEncoder.encode(text).length > limit) {
    throw new Error(`Input exceeds ${limit.toLocaleString()} bytes.`);
  }
}

function wordStats(text) {
  assertTextInput(text, 'Enter text to count.');
  const normalized = text.replace(/\r\n?/g, '\n');
  const words = normalized.match(/\S+/gu)?.length || 0;
  return {
    Words: words,
    Characters: Array.from(normalized).length,
    Lines: normalized ? normalized.split('\n').length : 0,
    'Reading time': Math.ceil(words / 200) + ' min'
  };
}

function changeCase(text, mode) {
  assertTextInput(text, 'Enter text to convert.');
  if (mode === 'Uppercase') return text.toUpperCase();
  if (mode === 'Lowercase') return text.toLowerCase();
  return text.toLowerCase().replace(/\p{L}[\p{L}\p{M}'’]*/gu, word => {
    const first = String.fromCodePoint(word.codePointAt(0));
    return first.toUpperCase() + word.slice(first.length);
  });
}

function processLines(text, mode) {
  assertTextInput(text, 'Enter lines to process.');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const normalized = text.replace(/\r\n?/g, '\n');
  const hasEnding = normalized.endsWith('\n');
  const ending = hasEnding ? eol : '';
  const lines = (hasEnding ? normalized.slice(0, -1) : normalized).split('\n');
  if (mode === 'Remove duplicates') return [...new Set(lines)].join(eol) + ending;
  const collator = new Intl.Collator(undefined, { numeric: true });
  lines.sort(collator.compare);
  if (mode === 'Z to A') lines.reverse();
  return lines.join(eol) + ending;
}

function formatJson(text, mode) {
  assertTextInput(text, 'Invalid JSON. Check quotes, brackets, and commas.');
  try {
    JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON. Check quotes, brackets, and commas.');
  }

  // Keep the original tokens so large integers and repeated keys survive formatting.
  const compact = mode === 'Minify';
  const width = mode === 'Indent with 4 spaces' ? 4 : 2;
  const tokens = text.match(/"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g);
  let result = '';
  let depth = 0;
  const line = () => compact ? '' : '\n' + ' '.repeat(width * depth);
  for (const [index, token] of tokens.entries()) {
    if (token === '{' || token === '[') {
      depth++;
      if (depth > 100) throw new Error('Use JSON with at most 100 nesting levels.');
      const empty = ['}', ']'].includes(tokens[index + 1]);
      result += token + (empty ? '' : line());
    } else if (token === '}' || token === ']') {
      depth--;
      const empty = ['{', '['].includes(tokens[index - 1]);
      result += (empty ? '' : line()) + token;
    } else if (token === ',') {
      result += ',' + line();
    } else {
      result += token === ':' && !compact ? ': ' : token;
    }
    if (result.length > 1000000) throw new Error('Output too large. Try less text or choose Minify.');
  }
  return result;
}

function transformBase64(text, mode) {
  assertTextInput(text, 'Enter text to encode or decode.');
  if (mode === 'Encode') {
    const bytes = textEncoder.encode(text);
    return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
  }
  try {
    const bytes = Uint8Array.from(atob(text), char => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error('Enter valid Base64 containing UTF-8 text.');
  }
}

function transformUrl(text, mode) {
  assertTextInput(text, 'Enter text to encode or decode.');
  try {
    return mode === 'Encode' ? encodeURIComponent(text) : decodeURIComponent(text);
  } catch {
    throw new Error('Check the text and any percent-encoded characters.');
  }
}

// Each factor is the size of one unit in meters or kilograms.
const units = {
  Length: { Meters: 1, Feet: 0.3048, Kilometers: 1000, Miles: 1609.344, Centimeters: 0.01, Inches: 0.0254, Yards: 0.9144 },
  Weight: { Kilograms: 1, Grams: 0.001, Pounds: 0.45359237, Ounces: 0.028349523125 },
  Temperature: { Celsius: '°C', Fahrenheit: '°F', Kelvin: 'K' }
};

function convertUnit(value, quantity, from, to) {
  if (typeof value === 'string') {
    assertTextInput(value, 'Enter a finite number.', SHORT_MAX_BYTES);
    if (!value.trim()) throw new Error('Enter a finite number.');
    value = Number(value);
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('Enter a finite number.');
  }
  const hasOwn = Object.prototype.hasOwnProperty;
  const factors = hasOwn.call(units, quantity) ? units[quantity] : null;
  if (!factors || !hasOwn.call(factors, from) || !hasOwn.call(factors, to)) {
    throw new Error('Choose a valid measurement and units.');
  }
  if (quantity !== 'Temperature') {
    const result = value * (factors[from] / factors[to]);
    if (!Number.isFinite(result)) throw new Error('Try a smaller number.');
    return result === 0 ? 0 : result;
  }
  let celsius = value;
  if (from === 'Fahrenheit') celsius = (value - 32) * 5 / 9;
  if (from === 'Kelvin') celsius = value - 273.15;
  if (celsius < -273.15 - 1e-10) throw new Error('The temperature is below absolute zero.');
  let result = celsius;
  if (from === to) result = value;
  else if (to === 'Fahrenheit') result = celsius * 9 / 5 + 32;
  else if (to === 'Kelvin') result = celsius + 273.15;
  if (!Number.isFinite(result)) throw new Error('Try a smaller number.');
  return result === 0 ? 0 : result;
}

function calculateDiscount(price, percent) {
  if (typeof price === 'string') { assertTextInput(price, 'Enter a number.', SHORT_MAX_BYTES); price = Number(price); }
  if (typeof percent === 'string') { assertTextInput(percent, 'Enter a number.', SHORT_MAX_BYTES); percent = Number(percent); }
  if (typeof price !== 'number' || !Number.isFinite(price) || typeof percent !== 'number' || !Number.isFinite(percent)) {
    throw new Error('Use a positive price and a discount between 0 and 100%.');
  }
  if (price < 0 || percent < 0 || percent > 100) {
    throw new Error('Use a positive price and a discount between 0 and 100%.');
  }
  if (price > 1e9 || Math.abs(price * 100 - Math.round(price * 100)) > 0.0001) {
    throw new Error('Use a price up to one billion with at most two decimal places.');
  }
  const cents = Math.round(price * 100);
  const saved = Math.round(cents * percent / 100);
  const finalPrice = (cents - saved) / 100;
  const youSave = saved / 100;
  return { 'Final price': finalPrice === 0 ? 0 : finalPrice, 'You save': youSave === 0 ? 0 : youSave };
}

function convertColor(input) {
  assertTextInput(input, 'Use 3 or 6 hex digits, such as #315BEA.', SHORT_MAX_BYTES);
  let hex = input.trim().replace(/^#/, '');
  if (hex.length === 3) hex = hex.replace(/./g, digit => digit + digit);
  if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error('Use 3 or 6 hex digits, such as #315BEA.');
  const bytes = hex.match(/../g).map(pair => parseInt(pair, 16));
  const [red, green, blue] = bytes.map(channel => channel / 255);
  const high = Math.max(red, green, blue);
  const low = Math.min(red, green, blue);
  const range = high - low;
  const light = (high + low) / 2;
  let hue = 0;
  if (range) {
    if (red === high) hue = (green - blue) / range;
    else if (green === high) hue = 2 + (blue - red) / range;
    else hue = 4 + (red - green) / range;
  }
  const saturation = range ? range / (1 - Math.abs(2 * light - 1)) : 0;
  return {
    HEX: '#' + hex.toUpperCase(),
    RGB: 'rgb(' + bytes.join(', ') + ')',
    HSL: 'hsl(' + Math.round(hue * 60 + 360) % 360 + ', ' + Math.round(saturation * 100) + '%, ' + Math.round(light * 100) + '%)'
  };
}

if (typeof module !== 'undefined') {
  module.exports = { wordStats, changeCase, processLines, formatJson, transformBase64, transformUrl, convertUnit, calculateDiscount, convertColor };
}
