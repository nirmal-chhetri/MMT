// Small line icons share a 24-unit grid. The controls provide their accessible names.
const paths = {
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4m-7-1v1m7-7v.1M6.5 6.5h.1m10.9 0h.1m-11 11h.1',
  back: 'M20 12H4m6-6-6 6 6 6',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  chevron: 'm6 9 6 6 6-6',
  copy: 'M10 8h9q2 0 2 2v10q0 2-2 2h-9q-2 0-2-2V10q0-2 2-2ZM4 16q-2 0-2-2V4q0-2 2-2h10q2 0 2 2',
  star: 'm12 2 3.1 6.5 7.1 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7.1-1Z',
  shield: 'm12 2 8.5 3v6c0 5-3.4 8.6-8.5 11-5.1-2.4-8.5-6-8.5-11V5ZM8.5 11.5l2.5 2.6 4.8-5',
  github: 'M9 22v-3.5c-4.3 1.3-4.4-2-6-2.5m12 6v-3.5c0-1.2-.2-1.8-1-2.5 3.7-.4 7-1.8 7-7 0-1.3-.5-2.7-1.6-3.7.4-1.1.4-2.3-.1-3.3-1.6 0-3 .8-4.1 1.4a13 13 0 0 0-6.4 0C7.7 2.8 6.3 2 4.7 2c-.5 1-.5 2.2-.1 3.3A5.2 5.2 0 0 0 3 9c0 5.2 3.3 6.6 7 7-.8.7-1 1.3-1 2.5',
  moon: 'M21 13.5A9.3 9.3 0 0 1 10.5 3 9.3 9.3 0 1 0 21 13.5Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  close: 'M6 6l12 12M6 18 18 6',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M4 5h.1M4 12h.1M4 19h.1M9 5h12M9 12h12M9 19h12',
  external: 'M6 18 18 6M7 6h11v11',
  type: 'M4 7V4h16v3M12 4v16M8 20h8',
  image: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM10 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM21 15l-4.5-4.5L6 21',
  code: 'M7 7l-5 5 5 5m10-10 5 5-5 5m-3-14-4 18',
  braces: 'M9 3H7q-2 0-2 2v4q0 3-3 3 3 0 3 3v4q0 2 2 2h2M15 3h2q2 0 2 2v4q0 3 3 3-3 0-3 3v4q0 2-2 2h-2',
  swap: 'M3 7h18l-4-4m4 14H3l4 4',
  color: 'M12 7l5 5M14 9l5-5a2 2 0 1 1 3 3l-5 5M13 8l-9 9-1 4 4-1 9-9',
  percent: 'M5 19 19 5M10 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM20 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  case: 'M2 19 7 5l5 14M4 14h6M15 11q6-3 6 2v6m0-5h-3q-3 0-3 2.5t3 2.5q3 0 3-3',
  resize: 'M14 3h7v7M21 3l-7 7M3 14v7h7M3 21l7-7M3 8V3h5m8 18h5v-5',
  lines: 'M3 5h10M3 10h8M3 15h6m-6 5h4M17 5v15l-4-4m4 4 4-4',
  link: 'M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2',
  tag: 'M3 3h9l10 10-9 9L3 12ZM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  lock: 'M6 11h12q1 0 1 1v8q0 1-1 1H6q-1 0-1-1v-8q0-1 1-1Zm2 0V7a4 4 0 0 1 8 0v4',
  clock: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20Zm0 5v5l3.5 2',
  diff: 'M12 3v18M4 8h4M6 6v4M4 16h4M15 9h5M15 15h5',
  hash: 'M4 9h16M4 15h16M10 3 8 21M16 3l-2 18',
  table: 'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM3 9h18M3 15h18M9 9v12',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
};

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', paths[name] || '');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(path);
  return svg;
}
