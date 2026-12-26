(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['csv-json'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 500000;
  const MAX_OUTPUT_CHARS = 1000000;
  const MAX_CELLS = 250000;
  const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const encoder = new TextEncoder();

  function assertInputSize(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 500,000 byte limit.');
    }
  }

  function assertOutputCap(output) {
    if (output.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit. Use a smaller input.');
    }
    return output;
  }

  function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    let fieldStart = true;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"' && fieldStart) {
        inQuotes = true;
        fieldStart = false;
      } else if (ch === ',') {
        row.push(field);
        field = '';
        fieldStart = true;
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        fieldStart = true;
      } else {
        field += ch;
        fieldStart = false;
      }
    }

    if (inQuotes) {
      throw new Error('Unterminated quoted field in CSV.');
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
      rows.pop();
    }
    return rows;
  }

  function safeHeaderName(raw, index, seen) {
    const base = raw.trim() || `column_${index + 1}`;
    if (BLOCKED_KEYS.has(base)) {
      throw new Error(`Unsafe CSV column header "${base}" is not permitted.`);
    }
    let name = base;
    let suffix = 2;
    while (seen.has(name)) {
      name = `${base}_${suffix++}`;
    }
    seen.add(name);
    return name;
  }

  function csvToJson(text) {
    assertInputSize(text);
    const trimmed = text.replace(/^\uFEFF/, '');
    if (!trimmed.trim()) return '[]';

    const rows = parseCsvRows(trimmed);
    if (!rows.length) return '[]';

    const seenHeaders = new Set();
    const headers = rows[0].map((col, idx) => safeHeaderName(col, idx, seenHeaders));
    const headerOverhead = headers.reduce((sum, h) => sum + h.length + 10, 8);
    const records = [];
    let cellCount = 0;
    let estChars = 2;

    for (let r = 1; r < rows.length; r++) {
      const cells = rows[r];
      if (cells.length === 1 && cells[0] === '') continue;
      cellCount += headers.length;
      if (cellCount > MAX_CELLS) {
        throw new Error('Output exceeds the 1,000,000 character limit. Use a smaller input.');
      }
      estChars += headerOverhead;
      const obj = Object.create(null);
      for (let c = 0; c < headers.length; c++) {
        const val = c < cells.length ? cells[c] : '';
        estChars += val.length;
        if (estChars > MAX_OUTPUT_CHARS) {
          throw new Error('Output exceeds the 1,000,000 character limit. Use a smaller input.');
        }
        Object.defineProperty(obj, headers[c], {
          value: val,
          enumerable: true,
          writable: true,
          configurable: true
        });
      }
      records.push(obj);
    }

    return assertOutputCap(JSON.stringify(records, null, 2));
  }

  function escapeCsvField(value) {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function jsonToCsv(text) {
    assertInputSize(text);
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Invalid JSON. Provide a JSON array of objects.');
    }
    if (!Array.isArray(data)) {
      throw new Error('JSON root must be an array of objects.');
    }
    if (data.length === 0) return '';

    const headerSet = new Set();
    for (const item of data) {
      if (item === null || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error('Every item in the JSON array must be an object.');
      }
      for (const key of Object.keys(item)) {
        if (BLOCKED_KEYS.has(key)) {
          throw new Error(`Unsafe key "${key}" is not permitted.`);
        }
        headerSet.add(key);
      }
    }

    const headers = [...headerSet];
    if (data.length * headers.length > MAX_CELLS) {
      throw new Error('Output exceeds the 1,000,000 character limit. Use a smaller input.');
    }
    const headerLine = headers.map(escapeCsvField).join(',');
    const lines = [headerLine];
    let outChars = headerLine.length;
    for (const item of data) {
      const row = headers.map(key => {
        const val = Object.prototype.hasOwnProperty.call(item, key) ? item[key] : '';
        if (val !== null && typeof val === 'object') {
          return escapeCsvField(JSON.stringify(val));
        }
        return escapeCsvField(val);
      });
      const line = row.join(',');
      outChars += 1 + line.length;
      if (outChars > MAX_OUTPUT_CHARS) {
        throw new Error('Output exceeds the 1,000,000 character limit. Use a smaller input.');
      }
      lines.push(line);
    }

    return assertOutputCap(lines.join('\n'));
  }

  function convertCsvJson(input, mode = 'CSV to JSON') {
    return mode === 'JSON to CSV' ? jsonToCsv(input) : csvToJson(input);
  }

  return {
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    parseCsvRows,
    csvToJson,
    jsonToCsv,
    convertCsvJson,
    panelConfig: {
      sample: 'name,role,city\nAda,Engineer,London\n"Lin, Grace",Architect,"New York"',
      modes: ['CSV to JSON', 'JSON to CSV'],
      placeholder: 'Paste CSV or a JSON array of objects…',
      limitText: 'Up to 500,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertCsvJson
    }
  };
}));
