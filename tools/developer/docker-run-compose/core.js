(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["docker-run-compose"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function tokenize(src) {
    const s = src.replace(/\\\r?\n/g, ' ').trim();
    const out = []; let cur = '', q = null, on = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) q = null; else cur += c; }
      else if (c === '"' || c === "'") { q = c; on = true; }
      else if (/\s/.test(c)) { if (on) { out.push(cur); cur = ''; on = false; } }
      else { cur += c; on = true; }
    }
    if (q) throw new Error('Unterminated quote in docker command.');
    if (on) out.push(cur);
    return out;
  }
  const yq = s => (/^[A-Za-z0-9_./:@=-]+$/.test(s) && !/^(true|false|null|yes|no)$/i.test(s)) ? s : JSON.stringify(s);
  function dockerRunToCompose(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const tok = tokenize(input);
    if (tok.length < 3 || tok[0] !== 'docker' || tok[1] !== 'run') {
      throw new Error('Command must start with "docker run".');
    }
    let name = null, restart = null, network = null, workdir = null, image = null;
    const ports = [], env = [], volumes = [], cmd = [];
    for (let i = 2; i < tok.length; i++) {
      const t = tok[i];
      const next = () => { if (i + 1 >= tok.length) throw new Error(`Missing value for ${t}.`); return tok[++i]; };
      if (image) { cmd.push(t); continue; }
      if (t === '--name') name = next();
      else if (t.startsWith('--name=')) name = t.slice(7);
      else if (t === '-p' || t === '--publish') ports.push(next());
      else if (t === '-e' || t === '--env') env.push(next());
      else if (t === '-v' || t === '--volume') volumes.push(next());
      else if (t === '--restart') restart = next();
      else if (t.startsWith('--restart=')) restart = t.slice(10);
      else if (t === '--network' || t === '--net') network = next();
      else if (t === '-w' || t === '--workdir') workdir = next();
      else if (/^-[dit]+$/.test(t) || t === '--rm' || t === '--detach' || t === '--interactive' || t === '--tty') continue;
      else if (t.startsWith('-')) { if (!t.includes('=')) next(); }
      else image = t;
    }
    if (!image) throw new Error('No Docker image specified.');
    const svc = (name || image.split('/').pop().split(':')[0]).replace(/[^a-zA-Z0-9_-]/g, '_') || 'app';
    const lines = ['services:', `  ${svc}:`, `    image: ${yq(image)}`];
    if (name) lines.push(`    container_name: ${yq(name)}`);
    if (restart) lines.push(`    restart: ${yq(restart)}`);
    if (workdir) lines.push(`    working_dir: ${yq(workdir)}`);
    if (ports.length) { lines.push('    ports:'); ports.forEach(p => lines.push(`      - ${JSON.stringify(p)}`)); }
    if (env.length) { lines.push('    environment:'); env.forEach(e => lines.push(`      - ${JSON.stringify(e)}`)); }
    if (volumes.length) { lines.push('    volumes:'); volumes.forEach(v => lines.push(`      - ${JSON.stringify(v)}`)); }
    if (network) { lines.push('    networks:', `      - ${yq(network)}`); }
    if (cmd.length) lines.push(`    command: [${cmd.map(c => JSON.stringify(c)).join(', ')}]`);
    if (network) lines.push('', 'networks:', `  ${yq(network)}:`, '    external: true');
    return lines.join('\n');
  }
  return { MAX_INPUT_BYTES, dockerRunToCompose, panelConfig: {
    sample: 'docker run -d --name web -p 8080:80 -e NODE_ENV=production -v ./site:/usr/share/nginx/html --restart unless-stopped nginx:alpine',
    modes: ['compose.yaml'], code: true,
    placeholder: 'Paste a docker run command…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run: dockerRunToCompose
  } };
}));
