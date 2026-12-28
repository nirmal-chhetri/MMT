// Read plain text only. No RTF fields, binary objects, links or mail attachments.
function requireFormat(ok) {
  if (!ok) throw Error('Use a basic RTF or an unencrypted EML with a readable text body.');
}

export function richText(bytes) {
  const decoder = new TextDecoder('windows-1252');
  const input = decoder.decode(bytes);
  requireFormat(input.startsWith('{\\rtf1'));
  const groups = [], parts = [];
  const skip = new Set('fonttbl colortbl stylesheet info pict object header footer filetbl datastore generator fldinst listtable listoverridetable'.split(' '));
  const symbols = { par:'\n', line:'\n', page:'\n\n', tab:'\t', emdash:'—', endash:'–', bullet:'•', lquote:'‘', rquote:'’', ldblquote:'“', rdblquote:'”' };
  let state = {hidden:false, uc:1}, fallback = 0;
  const tokens = /\\(?:([a-z]+)(-?\d+)? ?|'([a-f\d]{2})|(.))|[{}]|[^\\{}]+/gi;
  for (const [token, word, arg, hex, symbol] of input.matchAll(tokens)) {
    if (token === '{') {
      requireFormat(groups.length < 64);
      groups.push(state);
      state = {...state};
    } else if (token === '}') {
      requireFormat(groups.length);
      state = groups.pop();
    } else if (word === 'bin') {
      throw Error('Binary RTF objects are unsupported.');
    } else if (skip.has(word) || symbol === '*') state.hidden = true;
    else if (!state.hidden && groups.length) {
      if (word === 'uc') {
        requireFormat(+arg >= 0 && +arg <= 10);
        state.uc = +arg;
      } else if (word === 'u') {
        parts.push(String.fromCharCode(+arg));
        fallback = state.uc;
      } else {
        const value = word ? (Object.hasOwn(symbols, word) ? symbols[word] : '') :
          hex ? decoder.decode(Uint8Array.of(parseInt(hex, 16))) :
          symbol ? (symbol === '~' ? ' ' : symbol) : token.replace(/[\r\n]/g,'');
        parts.push(value.slice(fallback));
        fallback = Math.max(0, fallback-value.length);
      }
    }
  }
  requireFormat(!groups.length);
  return parts.join('');
}

function decode(raw, encoding, charset) {
  if (encoding === 'base64') raw = atob(raw.replace(/\s/g,''));
  else if (encoding === 'quoted-printable') raw = raw.replace(/=\r?\n/g,'').replace(/=([\da-f]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)));
  else requireFormat(['','7bit','8bit','binary'].includes(encoding));
  return new TextDecoder(charset || 'utf-8').decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));
}

export function mailText(bytes, stripMarkup) {
  let source = '', parts = 0;
  for (let i=0;i<bytes.length;i+=8192) source+=String.fromCharCode(...bytes.subarray(i,i+8192));
  function read(raw, depth) {
    requireFormat(depth < 8 && ++parts <= 100);
    const split = raw.search(/\r?\n\r?\n/);
    requireFormat(split > 0 && split < 65536);
    const fields = new Map();
    for (const row of raw.slice(0,split).replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/)) {
      const n = row.indexOf(':');
      if (n>0) fields.set(row.slice(0,n).toLowerCase(),row.slice(n+1).trim());
    }
    if (/^attachment/i.test(fields.get('content-disposition'))) return;
    const type = fields.get('content-type') || 'text/plain';
    const body = raw.slice(split).trim();
    let result;
    if (/^multipart\//i.test(type)) {
      const boundary = type.match(/\bboundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i);
      requireFormat(boundary);
      const marker = '\n--'+(boundary[1]||boundary[2]);
      const chunks = ('\n'+body).split(marker);
      requireFormat(chunks.length<=102 && chunks.at(-1).startsWith('--'));
      for (const chunk of chunks.slice(1,-1)) {
        const part = read(chunk.trim(),depth+1);
        if (!part?.body) continue;
        result = part;
        if (!part.html) break;
      }
    } else if (/^text\/(plain|html)\b/i.test(type)) {
      const charset = type.match(/charset\s*=\s*"?([\w-]+)/i)?.[1];
      const decoded = decode(body,(fields.get('content-transfer-encoding')||'').toLowerCase(),charset);
      const html = /^text\/html/i.test(type);
      result = {html,body:html ? stripMarkup(decoded) : decoded};
    }
    if (depth) return result;
    requireFormat(result?.body);
    const header = ['Subject','From','To','Date'].flatMap(key=>{
      const raw = fields.get(key.toLowerCase());
      if (!raw) return [];
      const value = raw.replace(/=\?([\w-]+)\?([qb])\?([^?]*)\?=/gi,(_,cs,enc,s)=>
        enc.toLowerCase()==='q' ? decode(s.replaceAll('_',' '),'quoted-printable',cs) : decode(s,'base64',cs));
      return [key+': '+value];
    });
    return [...header,'',result.body].join('\n');
  }
  return read(source,0);
}
