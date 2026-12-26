(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['sql-format'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const encoder = new TextEncoder();

  const KEYWORDS = new Set((
    'SELECT FROM WHERE AND OR NOT IN IS NULL AS ON JOIN INNER LEFT RIGHT FULL OUTER CROSS ' +
    'GROUP BY HAVING ORDER ASC DESC LIMIT OFFSET UNION ALL DISTINCT INSERT INTO VALUES UPDATE ' +
    'SET DELETE CREATE TABLE ALTER DROP INDEX VIEW WITH RECURSIVE CASE WHEN THEN ELSE END ' +
    'BETWEEN LIKE ILIKE EXISTS RETURNING CONFLICT DO NOTHING USING OVER PARTITION WINDOW ' +
    'PRIMARY KEY FOREIGN REFERENCES DEFAULT UNIQUE CHECK CONSTRAINT IF BEGIN COMMIT ROLLBACK'
  ).split(' '));

  const CLAUSE_BREAK = new Set([
    'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET',
    'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT', 'VALUES', 'SET', 'RETURNING',
    'INSERT INTO', 'UPDATE', 'DELETE FROM', 'WITH', 'JOIN', 'INNER JOIN', 'LEFT JOIN',
    'RIGHT JOIN', 'FULL JOIN', 'FULL OUTER JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN',
    'CROSS JOIN', 'ON CONFLICT'
  ]);

  const COMPOUND_3 = new Set(['LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN']);
  const COMPOUND_2 = new Set([
    'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'CROSS JOIN',
    'GROUP BY', 'ORDER BY', 'PARTITION BY', 'UNION ALL', 'INSERT INTO',
    'DELETE FROM', 'ON CONFLICT', 'DO UPDATE', 'DO NOTHING', 'CREATE TABLE',
    'ALTER TABLE', 'DROP TABLE'
  ]);

  function tokenizeSql(sql) {
    const tokens = [];
    let i = 0;
    const n = sql.length;
    while (i < n) {
      const ch = sql[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '-' && sql[i + 1] === '-') {
        const start = i;
        i += 2;
        while (i < n && sql[i] !== '\n') i++;
        tokens.push({ type: 'line_comment', value: sql.slice(start, i) });
        continue;
      }
      if (ch === '/' && sql[i + 1] === '*') {
        const start = i;
        const end = sql.indexOf('*/', i + 2);
        if (end === -1) throw new Error('Unterminated block comment (/* ... */) in SQL.');
        i = end + 2;
        tokens.push({ type: 'block_comment', value: sql.slice(start, i) });
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        const q = ch;
        const start = i++;
        let closed = false;
        while (i < n) {
          if (sql[i] === '\\' && q !== '`') { i += 2; continue; }
          if (sql[i] === q) {
            if (sql[i + 1] === q) { i += 2; continue; }
            i++;
            closed = true;
            break;
          }
          i++;
        }
        if (!closed) throw new Error(`Unterminated ${q === "'" ? 'string literal' : 'quoted identifier'} in SQL.`);
        tokens.push({ type: q === "'" ? 'string' : 'ident', value: sql.slice(start, i) });
        continue;
      }
      if (ch === '[') {
        const end = sql.indexOf(']', i + 1);
        if (end === -1) throw new Error('Unterminated bracket identifier in SQL.');
        tokens.push({ type: 'ident', value: sql.slice(i, end + 1) });
        i = end + 1;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        const start = i++;
        while (i < n && /[0-9._eE+-]/.test(sql[i])) {
          if ((sql[i] === '+' || sql[i] === '-') && sql[i - 1] !== 'e' && sql[i - 1] !== 'E') break;
          i++;
        }
        tokens.push({ type: 'number', value: sql.slice(start, i) });
        continue;
      }
      if (/[A-Za-z_$]/.test(ch)) {
        const start = i++;
        while (i < n && /[A-Za-z0-9_$]/.test(sql[i])) i++;
        const raw = sql.slice(start, i);
        const up = raw.toUpperCase();
        tokens.push({ type: KEYWORDS.has(up) ? 'keyword' : 'word', value: KEYWORDS.has(up) ? up : raw });
        continue;
      }
      const three = sql.slice(i, i + 3);
      const two = sql.slice(i, i + 2);
      if (three === '->>' || three === '#>>') {
        tokens.push({ type: 'op', value: three }); i += 3; continue;
      }
      if (['<>', '!=', '<=', '>=', '||', '::', '->', '#>', '&&'].includes(two)) {
        tokens.push({ type: 'op', value: two }); i += 2; continue;
      }
      if ('(),;.'.includes(ch)) {
        tokens.push({ type: 'punct', value: ch }); i++; continue;
      }
      tokens.push({ type: 'op', value: ch });
      i++;
    }
    return tokens;
  }

  function mergeCompounds(raw) {
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const a = raw[i], b = raw[i + 1], c = raw[i + 2];
      if (a.type === 'keyword' && b?.type === 'keyword' && c?.type === 'keyword') {
        const tri = `${a.value} ${b.value} ${c.value}`;
        if (COMPOUND_3.has(tri)) { out.push({ type: 'keyword', value: tri }); i += 2; continue; }
      }
      if (a.type === 'keyword' && b?.type === 'keyword') {
        const bi = `${a.value} ${b.value}`;
        if (COMPOUND_2.has(bi)) { out.push({ type: 'keyword', value: bi }); i += 1; continue; }
      }
      out.push(a);
    }
    return out;
  }

  function formatSql(input, mode = 'Format (2 spaces)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const trimmed = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!trimmed) return '';

    const rawTokens = tokenizeSql(trimmed);

    if (mode === 'Minify') {
      const noComments = rawTokens.filter(t => t.type !== 'line_comment' && t.type !== 'block_comment');
      let res = '';
      for (let i = 0; i < noComments.length; i++) {
        const cur = noComments[i];
        const prev = noComments[i - 1];
        if (prev) {
          const tight = cur.value === ',' || cur.value === ';' || cur.value === ')' || cur.value === '.' || cur.value === '::'
            || prev.value === '(' || prev.value === '.' || prev.value === '::'
            || (cur.value === '(' && (prev.type === 'word' || prev.type === 'ident'));
          if (!tight) res += ' ';
        }
        res += cur.value;
      }
      if (res.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
      return res;
    }

    const step = mode === 'Format (4 spaces)' ? '    ' : '  ';
    const tokens = mergeCompounds(rawTokens);
    const out = [];
    let depth = 0;
    let inSelectOrSet = false;
    let lineStart = true;

    const pushNewline = (extra = 0) => {
      while (out.length && out[out.length - 1] === ' ') out.pop();
      if (out.length) out.push('\n' + step.repeat(Math.max(0, depth + extra)));
      lineStart = true;
    };

    for (let i = 0; i < tokens.length; i++) {
      const cur = tokens[i];
      const prev = tokens[i - 1];
      const next = tokens[i + 1];

      if (cur.type === 'line_comment') {
        if (!lineStart) out.push(' ');
        out.push(cur.value);
        pushNewline();
        continue;
      }
      if (cur.type === 'block_comment') {
        if (!lineStart) out.push(' ');
        out.push(cur.value);
        lineStart = false;
        continue;
      }
      if (cur.value === ';') {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(';');
        inSelectOrSet = false;
        if (next) {
          out.push('\n\n' + step.repeat(depth));
          lineStart = true;
        }
        continue;
      }
      if (cur.type === 'keyword' && CLAUSE_BREAK.has(cur.value)) {
        if (!lineStart) pushNewline();
        out.push(cur.value);
        inSelectOrSet = cur.value === 'SELECT' || cur.value === 'SET';
        lineStart = false;
        continue;
      }
      if (cur.type === 'keyword' && (cur.value === 'AND' || cur.value === 'OR')) {
        pushNewline(1);
        out.push(cur.value);
        lineStart = false;
        continue;
      }
      if (cur.value === ',') {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(',');
        if (inSelectOrSet && depth === 0) {
          pushNewline(1);
        } else {
          out.push(' ');
          lineStart = false;
        }
        continue;
      }
      if (cur.value === '(') {
        const isCall = prev && (prev.type === 'word' || prev.type === 'ident' || prev.value === 'IN' || prev.value === 'VALUES');
        const isSubquery = next && next.type === 'keyword' && (next.value === 'SELECT' || next.value === 'WITH');
        if (!lineStart && !isCall) out.push(' ');
        out.push('(');
        depth++;
        if (isSubquery) {
          pushNewline();
        } else {
          lineStart = false;
        }
        continue;
      }
      if (cur.value === ')') {
        depth = Math.max(0, depth - 1);
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(')');
        lineStart = false;
        continue;
      }
      if (cur.value === '.' || cur.value === '::') {
        while (out.length && out[out.length - 1] === ' ') out.pop();
        out.push(cur.value);
        lineStart = false;
        continue;
      }

      if (!lineStart && prev && prev.value !== '(' && prev.value !== '.' && prev.value !== '::') {
        out.push(' ');
      }
      out.push(cur.value);
      lineStart = false;
    }

    const result = out.join('').trim();
    if (result.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return result;
  }

  return {
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    tokenizeSql,
    formatSql,
    panelConfig: {
      sample: "-- Active orders\nselect u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.status = 'active' and o.total >= 50 group by u.id, u.name order by orders desc limit 10;",
      modes: ['Format (2 spaces)', 'Format (4 spaces)', 'Minify'],
      code: true,
      placeholder: 'Paste a SQL query here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatSql
    }
  };
}));
