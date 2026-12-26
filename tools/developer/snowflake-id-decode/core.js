(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["snowflake-id-decode"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const EPOCHS = { 'Discord (2015)': 1420070400000n, 'Twitter / X (2010)': 1288834974657n, 'Unix (1970)': 0n };
  const enc = new TextEncoder();
  function decodeSnowflake(input, mode = 'Discord (2015)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\s]+/).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Enter a 64-bit integer Snowflake ID (optional ", customEpochMs").');
    if (!/^\d{1,20}$/.test(parts[0])) throw new Error('Snowflake ID must be an unsigned 64-bit decimal integer.');
    const id = BigInt(parts[0]);
    if (id >= (1n << 64n)) throw new Error('Snowflake ID exceeds 64-bit unsigned range.');
    const epoch = parts[1] !== undefined ? BigInt(parts[1]) : (EPOCHS[mode] ?? EPOCHS['Discord (2015)']);
    const tsOffset = id >> 22n;
    const unixMs = Number(tsOffset + epoch);
    if (!Number.isFinite(unixMs) || Math.abs(unixMs) > 8.64e15) throw new Error('Decoded timestamp is outside JS Date range.');
    const datacenterId = Number((id >> 17n) & 31n);
    const workerId = Number((id >> 12n) & 31n);
    const sequence = Number(id & 4095n);
    return {
      id: id.toString(),
      epochMs: epoch.toString(),
      unixMs,
      isoUtc: new Date(unixMs).toISOString(),
      datacenterId,
      workerId,
      machineId10Bit: Number((id >> 12n) & 1023n),
      sequence
    };
  }
  function run(input, mode = 'Discord (2015)') {
    const r = decodeSnowflake(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Snowflake ID : ${r.id}`,
      `UTC ISO      : ${r.isoUtc}`,
      `Unix ms      : ${r.unixMs} (epoch ${r.epochMs})`,
      `Datacenter/Wk: ${r.datacenterId} / ${r.workerId} (10-bit node: ${r.machineId10Bit})`,
      `Sequence     : ${r.sequence}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, decodeSnowflake, run, panelConfig: {
    sample: '175928847299117063', modes: ['Discord (2015)', 'Twitter / X (2010)', 'Unix (1970)', 'JSON'], code: true,
    placeholder: '64-bit Snowflake ID (optional ", customEpochMs")…', limitText: 'Up to 256 bytes · BigInt exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
