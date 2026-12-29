// Policy-safe, opt-in hosted display-ad monetization helpers.
// Default builds and file:// local checkouts keep monetization completely disabled.

export const GOOGLE_ADSENSE_CERT_AUTHORITY_ID = 'f08c47fec0942fa0';

export const EXCLUDED_AD_ROUTES = new Set([
  '/about/',
  '/privacy/',
  '/contact/',
  '/editorial-policy/',
  '/terms/',
  '/benchmarks/'
]);

const PUB_ID_RE = /^(?:ca-)?(pub-\d{16})$/;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeRouteKey(route) {
  if (typeof route !== 'string' || !route) return '';
  return route.endsWith('/') ? route : `${route}/`;
}

export function normalizeAdsensePubId(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') {
    throw new Error('Invalid AdSense publisher ID: expected a string');
  }
  if (/[\x00-\x1f\x7f]/.test(raw)) {
    throw new Error('Invalid AdSense publisher ID: control characters are not allowed');
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = PUB_ID_RE.exec(trimmed);
  if (!match) {
    throw new Error(
      `Invalid AdSense publisher ID "${trimmed}": expected "pub-XXXXXXXXXXXXXXXX" or "ca-pub-XXXXXXXXXXXXXXXX" (16 digits)`
    );
  }
  return match[1];
}

export function normalizeCmpScriptUrl(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') {
    throw new Error('Invalid CMP script URL: expected a string');
  }
  if (raw === '') return null;
  if (/[\x00-\x1f\x7f]/.test(raw)) {
    throw new Error(`Invalid CMP script URL "${raw}": control characters are not allowed`);
  }
  if (!raw.trim()) return null;
  if (/\s/.test(raw) || raw.includes('\\')) {
    throw new Error(`Invalid CMP script URL "${raw}": whitespace or backslashes are not allowed`);
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid CMP script URL "${raw}": must be an absolute https:// URL`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`Invalid CMP script URL "${raw}": protocol must be https:`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`Invalid CMP script URL "${raw}": embedded credentials are not allowed`);
  }
  if (!parsed.hostname || !/^[a-z0-9.-]+$/i.test(parsed.hostname) || parsed.hostname.includes('*')) {
    throw new Error(`Invalid CMP script URL "${raw}": invalid hostname`);
  }
  return parsed.href;
}

export function adConfiguration(baseUrl, options) {
  const isPreview = new URL(baseUrl).hostname.endsWith('.invalid');
  const validPubId = normalizeAdsensePubId(options.adsensePubId ?? null);
  const validCmpUrl = normalizeCmpScriptUrl(options.cmpScriptUrl ?? null);
  const publisher = isPreview ? null : validPubId;
  const slotId = String(options.adsenseSlot ?? '').trim();
  if (!isPreview && slotId && (!publisher || !validCmpUrl || !/^\d{10}$/.test(slotId))) {
    throw new Error('Display ads require a publisher ID, a 10-digit AdSense slot and an HTTPS CMP script');
  }
  const monetization = publisher && slotId
    ? { pubId: publisher, slotId, cmpScriptUrl: validCmpUrl }
    : null;

  return { publisher, monetization };
}

export function adsTxtContent(pubId) {
  const id = normalizeAdsensePubId(pubId);
  if (!id) {
    throw new Error('Cannot generate ads.txt without a valid AdSense publisher ID');
  }
  return `google.com, ${id}, DIRECT, ${GOOGLE_ADSENSE_CERT_AUTHORITY_ID}\n`;
}

export function renderAdHeadSnippet({ pubId, cmpScriptUrl = null, assetPrefix = './', route = '' } = {}) {
  const id = normalizeAdsensePubId(pubId);
  if (!id) return '';
  if (route && EXCLUDED_AD_ROUTES.has(normalizeRouteKey(route))) return '';

  const cmpUrl = normalizeCmpScriptUrl(cmpScriptUrl);
  const rawPrefix = assetPrefix == null ? './' : String(assetPrefix);
  const prefix = rawPrefix === '' ? '' : rawPrefix.endsWith('/') ? rawPrefix : `${rawPrefix}/`;

  const tags = [];
  if (cmpUrl) {
    tags.push(`<script defer src="${escapeHtml(cmpUrl)}"></script>`);
  }
  tags.push(`<script defer src="${escapeHtml(prefix)}ads.js" data-ad-client="ca-${id}"></script>`);
  return tags.join('\n');
}

export function renderAdSlotHtml({ pubId, slotId = 'mmt-below-workspace', route = '' } = {}) {
  const id = normalizeAdsensePubId(pubId);
  if (!id) return '';
  if (route && EXCLUDED_AD_ROUTES.has(normalizeRouteKey(route))) return '';

  const unit = String(slotId || 'mmt-below-workspace').trim() || 'mmt-below-workspace';
  const escaped = escapeHtml(unit);
  return `<aside class="ad-slot" aria-label="Advertisement" data-ad-slot="${escaped}"><span class="ad-label">Advertisement</span><div class="ad-frame" data-ad-unit="${escaped}"></div></aside>`;
}

export function monetizedCspExtensions(pubId, cmpScriptUrl = null) {
  const id = normalizeAdsensePubId(pubId);
  const cmpUrl = normalizeCmpScriptUrl(cmpScriptUrl);
  if (!id) {
    return { scriptSrc: [], frameSrc: [], imgSrc: [], connectSrc: [], styleSrc: [] };
  }

  const cmpOrigin = cmpUrl ? new URL(cmpUrl).origin : null;
  const dedupe = list => [...new Set(list.filter(Boolean))];

  return {
    scriptSrc: dedupe([
      'https://pagead2.googlesyndication.com',
      'https://fundingchoicesmessages.google.com',
      'https://tpc.googlesyndication.com',
      'https://ep1.adtrafficquality.google',
      'https://ep2.adtrafficquality.google',
      cmpOrigin
    ]),
    frameSrc: dedupe([
      'https://googleads.g.doubleclick.net',
      'https://tpc.googlesyndication.com',
      'https://pagead2.googlesyndication.com',
      'https://fundingchoicesmessages.google.com',
      'https://ep2.adtrafficquality.google',
      cmpOrigin
    ]),
    imgSrc: dedupe([
      'https://pagead2.googlesyndication.com',
      'https://googleads.g.doubleclick.net',
      'https://tpc.googlesyndication.com',
      'https://ep1.adtrafficquality.google',
      'https://fundingchoicesmessages.google.com',
      cmpOrigin
    ]),
    connectSrc: dedupe([
      'https://pagead2.googlesyndication.com',
      'https://googleads.g.doubleclick.net',
      'https://fundingchoicesmessages.google.com',
      'https://ep1.adtrafficquality.google',
      'https://ep2.adtrafficquality.google',
      cmpOrigin
    ]),
    styleSrc: dedupe([
      'https://fundingchoicesmessages.google.com',
      cmpOrigin
    ])
  };
}

// Emitted as dist/ads.js ONLY when --adsense-pub is explicitly enabled.
// Lazy-loads Google AdSense strictly when a manual .ad-slot nears the viewport
// and only after the configured CMP supplies a qualifying TCF signal.
export const ADS_LOADER_JS = `(() => {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.location && window.location.protocol === 'file:') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const selfScript = document.currentScript || document.querySelector('script[data-ad-client]');
  const client = selfScript ? selfScript.getAttribute('data-ad-client') : '';
  if (!client || !/^ca-pub-\\d{16}$/.test(client)) return;

  const slots = Array.from(document.querySelectorAll('.ad-slot'));
  if (!slots.length || navigator.globalPrivacyControl === true) return;

  let scriptState = 'idle';
  const pendingMounts = [];

  function flushQueue() {
    while (pendingMounts.length) {
      pendingMounts.shift();
      if (!allowed) continue;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {}
    }
  }

  function loadAdsenseScript() {
    if (scriptState === 'ready') {
      flushQueue();
      return;
    }
    if (scriptState === 'loading' || scriptState === 'failed') return;
    scriptState = 'loading';
    try {
      const s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
      s.onload = () => {
        scriptState = 'ready';
        flushQueue();
      };
      s.onerror = () => {
        scriptState = 'failed';
        pendingMounts.length = 0;
      };
      (document.head || document.documentElement).appendChild(s);
    } catch {
      scriptState = 'failed';
      pendingMounts.length = 0;
    }
  }

  // Keep listening while the slot is offscreen so a withdrawal cancels a pending mount.
  let allowed = false;
  let observing = false;
  function waitForConsent(done) {
    if (typeof window.__tcfapi !== 'function') return;
    try {
      window.__tcfapi('addEventListener', 2, (data, success) => {
        allowed = Boolean(success && data && (
          data.gdprApplies === false ||
          (data.gdprApplies === true &&
            ['tcloaded', 'useractioncomplete'].includes(data.eventStatus) &&
            data.purpose?.consents?.[1] === true &&
            data.vendor?.consents?.[755] === true)
        ));
        if (allowed && !observing) {
          observing = true;
          done();
        }
      });
    } catch {
      allowed = false;
    }
  }

  function mountSlot(slot) {
    if (!slot || slot.dataset.adLoaded === '1') return;
    const frame = slot.querySelector('.ad-frame');
    if (!frame) return;
    const unit = frame.getAttribute('data-ad-unit') || '';
    if (!/^\\d{10}$/.test(unit)) return;
    slot.dataset.adLoaded = '1';

    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.setAttribute('data-ad-client', client);
    ins.setAttribute('data-ad-slot', unit);
    frame.appendChild(ins);
    pendingMounts.push(ins);
    loadAdsenseScript();
  }

  function startObserving() {
    if (typeof window.IntersectionObserver !== 'function') return;
    const observer = new window.IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (allowed && entry.isIntersecting) {
            observer.unobserve(entry.target);
            mountSlot(entry.target);
          }
        }
      },
      { rootMargin: '200px 0px' }
    );
    for (const slot of slots) observer.observe(slot);
  }

  waitForConsent(startObserving);
})();
`;
