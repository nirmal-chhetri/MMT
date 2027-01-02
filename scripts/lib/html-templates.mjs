import { CATEGORIES, categoryToSlug } from './manifest.mjs';
import { renderAdHeadSnippet, renderAdSlotHtml } from './monetization.mjs';
import { SITE_PAGES } from './site-pages.mjs';
import { taskTitles, toolGuide } from './tool-guides.mjs';
import { directoryGuides } from './directory-guides.mjs';

const GITHUB_URL = 'https://github.com/nirmal-chhetri/MMT';
const SUGGEST_URL = 'https://github.com/nirmal-chhetri/MMT/issues/new';
export const CATEGORY_SSR_CAP = 32;

const collections = {
  text: ['Text tools', 'Write notes, count words, change case, spin a choice wheel or compare text.'],
  developer: ['Developer tools', 'Format JSON, test regular expressions and work with code, URLs and encodings.'],
  images: ['Image tools', 'Compress, resize, blur, make passport photos, favicons or convert SVG locally.'],
  converters: ['Unit converters', 'Convert measurements, temperatures, file sizes and other units.'],
  calculators: ['Calculators', 'Calculate percentages, SIP returns, loans, grades and everyday math.'],
  security: ['Security and cryptography tools', 'Generate passwords, calculate file hashes and inspect encoded data.'],
  time: ['Date and time tools', 'Start a countdown or stopwatch, compare dates and convert timestamps across time zones.'],
  data: ['Data and web tools', 'Create Wi-Fi QR codes and barcodes, convert CSV files and prepare web formats.'],
  pdf: ['PDF tools', 'Compress to a target KB, merge, split, rotate, sign and convert PDFs locally.']
};

function searchMeta(title, description, url, ogImageUrl) {
  const parsed = new URL(url);
  const preview = parsed.hostname.endsWith('.invalid');
  const image = ogImageUrl || `${parsed.origin}/og-card.png`;
  return `${preview ? '<meta name="robots" content="noindex">\n' : ''}<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MMT Tools">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(url)}">
<meta property="og:image" content="${escapeHtml(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${escapeHtml(image)}">`;
}

function breadcrumbs(base, category, slug, tool) {
  const trail = [['All tools', base + '/'], [category, base + '/categories/' + slug + '/']];
  if (tool) trail.push([tool.name, base + tool.route]);
  return safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, item], i) => ({
      '@type': 'ListItem', position: i + 1, name, item
    }))
  });
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function escapeXml(value) {
  return escapeHtml(value).replace(/'/g, '&apos;');
}

export function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// Decorative line drawings share a viewBox so the search area stays clear.
const artwork = `<svg class="sketch" viewBox="0 0 1080 240" aria-hidden="true">
<g transform="translate(54 76) rotate(-13 38 46)">
  <rect x="-11" y="9" width="70" height="86" rx="7" fill="#a9c5ff"/>
  <path fill="var(--paper)" d="M6 0h45l19 20v60q0 6-6 6H6q-6 0-6-6V6q0-6 6-6Z"/>
  <path d="M50 1v14q0 6 6 6h13M14 19h18M14 34h41M14 47h26M14 60h13"/>
  <circle cx="59" cy="66" r="21" fill="#c4f4de"/>
  <path d="m50 66 6 6 12-13" stroke-width="3"/>
</g>
<g transform="translate(942 67) rotate(13 39 48)">
  <rect x="7" y="5" width="77" height="93" rx="11" fill="#aac4fc"/>
  <rect width="77" height="93" rx="11" fill="var(--paper)"/>
  <rect x="11" y="12" width="55" height="21" rx="4" fill="#dce9ff"/>
  <path d="M16 49h10m-5-5v10m26-5h10M17 67l8 8m0-8-8 8"/>
  <rect x="40" y="60" width="26" height="22" rx="6" fill="#ffdb8a"/>
  <path d="M48 69h10m-10 5h10"/>
</g>
<path d="M153 39v18m-9-9h18M903 172v16m-8-8h16M23 67l-8-9m21 1-3-13m1004 72 13-4m-8 17 12 3"/>
<circle cx="171" cy="150" r="5" fill="#ffda8c"/><circle cx="916" cy="58" r="5" fill="#b4efdc"/>
</svg>`;

function renderHeader(base, home = false) {
  const search = `<div class="search" role="search"><i data-icon="search"></i><input id="query" name="search" type="search" aria-label="Search tools" placeholder="Search tools…" spellcheck="false" autocomplete="off" aria-keyshortcuts="Control+k Meta+k /"><kbd>Ctrl K</kbd><button class="icon-button" id="reset-query" aria-label="Clear search" hidden><i data-icon="close"></i></button><div id="matches" hidden></div></div>`;
  const links = `<nav class="jump" aria-label="Directory"><a href="#popular">Popular</a><a href="#categories">Categories</a><a href="#all">All tools</a></nav>`;
  return `<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar"><a class="brand" href="${base}/" aria-label="MMT home"><img width="35" height="31" src="${base}/mark.svg" alt="">MMT</a>${home ? links : search}<div class="controls"><button id="privacy" aria-label="Runs locally. How MMT protects your privacy"><i data-icon="shield"></i><span>Runs locally</span></button><button class="icon-button" id="theme" aria-label="Toggle dark mode" aria-pressed="false"><i data-icon="moon"></i></button><a class="icon-button" href="${GITHUB_URL}" target="_blank" rel="noopener" aria-label="MMT on GitHub (opens in a new tab)"><i data-icon="github"></i></a></div></div>
${home ? `<div class="welcome"><div class="wrap">${artwork}<h1 id="heading">Free tools for everyday tasks</h1><p>Search ${home} tools. Your files stay on your device.</p>${search}</div></div>` : ''}</header>`;
}

function renderFooter(sponsorUrl, base = null) {
  const trustLinks = base
    ? SITE_PAGES.map(p => `<a href="${base}${p.route}">${escapeHtml(p.label)}</a>`).join('')
    : '';
  return `<footer class="wrap"><span>Your files and text stay on this device.</span><span class="footer-links">${trustLinks}<a target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">Support MMT <i data-icon="external"></i></a><a target="_blank" rel="noopener" href="${SUGGEST_URL}">Suggest a tool <i data-icon="external"></i></a></span></footer>`;
}

function renderDialog(sponsorUrl, base = null, monetization = null) {
  const adLead = monetization?.pubId
    ? `This hosted deployment shows optional display ads on the directory and category pages. Tool processing itself still stays on this device with zero file uploads.${base ? ` See the <a class="link" href="${base}/privacy/">Privacy Policy</a>.` : ''}`
    : 'MMT processes files and text in this tab without uploads or trackers.';
  return `<dialog aria-labelledby="privacy-title"><div class="row"><h2 id="privacy-title">Runs locally</h2><button id="close" class="icon-button" aria-label="Close"><i data-icon="close"></i></button></div><p>${adLead} Camera, microphone, screen and location tools start only on request. Device support varies. Your browser may use network location services.</p><p>Closing a tool clears its working data. Copies and downloads stay where you save them. Your browser can remember favorites, theme and layout. This tab lists your last six tools.</p><p>GitHub links open an external site only when you follow them. <a class="link" target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">Support MMT</a></p></dialog>`;
}

const TOOL_ROW_TEMPLATE = `<template id="tool-row"><article><a class="open-tool"><span><strong></strong><span class="description"></span></span></a><button class="save icon-button"><i data-icon="star"></i></button></article></template>`;

const PANEL_TEMPLATES = {
  text: `<template id="text-panel"><div class="panel-bar"><div class="format" role="group" aria-label="JSON action" hidden><button id="format-json" aria-pressed="true">Format</button><button id="minify-json" aria-pressed="false">Minify</button></div><label id="mode-label"><span>Action</span><select id="mode"></select></label></div><div class="editors"><div class="box"><div class="box-top"><label for="input">Input</label><button class="link" id="sample">Try example</button><button class="link" id="clear" hidden>Clear</button></div><div class="canvas"><pre aria-hidden="true" hidden></pre><textarea id="input" rows="7" spellcheck="false" autocomplete="off" placeholder="Type or paste text here…" aria-describedby="limit"></textarea></div><div class="box-bottom"><span id="valid"></span><span id="limit">Up to 100,000 characters</span></div></div><div id="result-area" class="box"><div class="box-top"><label for="result">Result</label><button id="copy" class="primary" disabled><i data-icon="copy"></i>Copy result</button></div><div class="canvas"><pre aria-hidden="true" hidden></pre><textarea id="result" rows="7" readonly placeholder="Your result will appear here…"></textarea></div><div class="box-bottom"><span id="lines"></span><span id="size"></span></div></div><dl class="readings" aria-live="polite" hidden></dl></div></template>`,
  numbers: `<template id="numbers-panel"><label id="quantity-label">Measurement<select id="quantity"></select></label><div id="units"><label>From<select id="from"></select></label><button class="icon-button" id="swap" aria-label="Swap units"><i data-icon="swap"></i></button><label>To<select id="to"></select></label></div><div class="pair"><label><span id="first-label"></span><input id="first" type="number" step="any" autocomplete="off"></label><label id="second-field"><span id="second-label"></span><input id="second" type="number" step="any" autocomplete="off"></label></div><dl class="readings" aria-live="polite"></dl></template>`,
  color: `<template id="color-panel"><label for="hex">Hex color</label><div class="color-row"><input id="picker" type="color" value="#315bea" aria-label="Pick a color"><input id="hex" spellcheck="false" value="#315bea" autocomplete="off"></div><dl class="readings" aria-live="polite"></dl></template>`,
  image: `<template id="image-panel"><div class="image-area"><label class="drop"><input type="file" id="file" accept="image/png,image/jpeg,image/webp"><i data-icon="image"></i><strong>Choose an image or drop it here</strong><small>JPEG, PNG or WebP · Up to 12 MB and 16 megapixels</small><small>Animated images export as a single frame.</small></label><div id="stage" hidden><img id="preview" alt="Original image"><div id="comparison" hidden><div class="result-layer"><img id="after" alt="Exported image"></div><div class="divider"><i data-icon="swap"></i></div><input type="range" id="split" min="0" max="100" value="50" aria-label="Compare original and result, percent of original visible"></div></div></div><div id="image-options" hidden><div class="row"><button id="choose" class="link">Replace image</button><button class="link" id="remove">Clear</button></div><p id="original"></p><div id="resize" class="pair"><label>Width (px)<input id="width" type="number" min="1" step="1"></label><label>Height (px)<input id="height" type="number" min="1" step="1"></label></div><label>Output format<select id="format"><option value="image/jpeg">JPEG · White background</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select></label><label id="quality-label" for="quality">Quality <output for="quality">80%</output><input id="quality" type="range" min="10" max="100" value="80"></label><button class="primary" id="process">Process image</button><a class="primary" id="download" hidden></a></div></template>`
};

function renderToolCard(tool, hrefPrefix) {
  return `<article><a class="open-tool" href="${hrefPrefix}${escapeHtml(tool.id)}/"><i data-icon="${escapeHtml(tool.icon)}"></i><span><strong>${escapeHtml(tool.name)}</strong><span class="description">${escapeHtml(tool.description)}</span></span></a></article>`;
}

function renderFilterOptions(categories, selectedCategory) {
  const options = [`<option value="All categories"${!selectedCategory ? ' selected' : ''}>All categories</option>`];
  for (const cat of categories) {
    options.push(`<option value="${escapeHtml(cat)}"${selectedCategory === cat ? ' selected' : ''}>${escapeHtml(cat)}</option>`);
  }
  return options.join('');
}

// Editorial picks, independent of the loading order and without visitor tracking.
const popular = [
  ['pdf-merge', 'Combine PDFs locally'], ['pdf-compress', 'Shrink PDF to target KB'],
  ['compress', 'Compress images to target KB'], ['passport-photo', 'Passport & exam photos'],
  ['image-blur', 'Blur & censor screenshots'], ['svg-to-png', 'Convert SVG to crisp PNG'],
  ['wifi-qr', 'Private Wi-Fi QR cards'], ['favicon-maker', 'Generate .ico & PNG pack']
];
const categoryIcons = {
  text: 'type', developer: 'code', images: 'image', converters: 'swap', calculators: 'percent',
  security: 'lock', time: 'clock', data: 'table', pdf: 'copy'
};

export function renderHomeStart(catalog, offline = false) {
  const byId = new Map(catalog.map(t => [t.id, t]));
  const picks = popular.map(([id, action]) => {
    const tool = byId.get(id);
    if (!tool) return '';
    const icon = id === 'qr-code' ? 'qr' : tool.icon;
    const href = offline ? '#/' + id : './tools/' + id + '/';
    return `<a href="${href}"><i data-icon="${icon}"></i><span>${escapeHtml(tool.name)}<small>${action}</small></span></a>`;
  });
  const links = CATEGORIES.map(category => {
    const slug = categoryToSlug(category);
    const count = catalog.filter(t => t.category === category).length;
    const href = offline ? '#all' : './categories/' + slug + '/';
    return `<a href="${href}"><i data-icon="${categoryIcons[slug]}"></i><span>${escapeHtml(category)}</span><small>${count} tools</small><i data-icon="chevron"></i></a>`;
  });
  const header = renderHeader('.', catalog.length.toLocaleString('en-US'));
  return `${offline ? header.replace('href="./"', 'href="#/"') : header}
<main class="wrap" id="main" tabindex="-1">
<section id="directory" aria-labelledby="heading">
<noscript>Enable JavaScript in your browser to use the local tools.</noscript>
${offline ? '' : `<p class="intro">MMT Tools is a free, open-source suite of ${catalog.length.toLocaleString('en-US')} browser tools (updated 2027) for students, developers, and everyday PDF, image, text, calculator, and code tasks—running offline locally with zero uploads, accounts, or watermarks. <a class="link" href="./about/">About MMT Tools</a></p>`}<div class="collections">
<h2 id="popular">Popular tools</h2>
<div class="picks">${picks.join('\n')}</div>
<h2 id="categories">Categories</h2>
<div class="topics">${links.join('\n')}</div>
</div>
<h2 id="all" tabindex="-1">All tools</h2>`;
}

export function renderHubHtml({
  catalog = null,
  tools,
  totalTools = tools.length,
  googleVerification,
  reviewPublisher,
  categories = CATEGORIES,
  baseUrl,
  sponsorUrl,
  metaCsp,
  monetization = null,
  omitDeadMpaSections = true
}) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const ogImageUrl = `${cleanBase}/og-card.png`;
  const verification = new URL(cleanBase).hostname.endsWith('.invalid') ? '' : [
    googleVerification && `<meta name="google-site-verification" content="${escapeHtml(googleVerification)}">\n`,
    reviewPublisher && `<meta name="google-adsense-account" content="ca-${escapeHtml(reviewPublisher)}">\n`
  ].filter(Boolean).join('');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'MMT Tools',
    alternateName: 'MMT',
    url: `${cleanBase}/`,
    description: `Explore ${totalTools.toLocaleString('en-US')} free browser tools for PDFs, images, text, code, calculations and unit conversions. Work offline and keep your files on your device.`
  };
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'MMT Tools',
    alternateName: 'MMT',
    url: `${cleanBase}/`,
    logo: `${cleanBase}/mark.svg`,
    sameAs: [GITHUB_URL]
  };
  const adHead = monetization?.pubId
    ? '\n' + renderAdHeadSnippet({ pubId: monetization.pubId, cmpScriptUrl: monetization.cmpScriptUrl, assetPrefix: './', route: '/' })
    : '';
  const adSlot = monetization?.pubId
    ? '\n' + renderAdSlotHtml({ pubId: monetization.pubId, slotId: monetization.slotId, route: '/' })
    : '';
  const sections = [];
  for (const cat of categories) {
    const catTools = tools.filter(t => t.category === cat);
    if (!catTools.length) continue;
    const slug = categoryToSlug(cat);
    const cards = catTools.map(t => renderToolCard(t, './tools/')).join('\n');
    sections.push(`<section><h2><a href="./categories/${slug}/">${escapeHtml(cat)}</a></h2>\n${cards}\n</section>`);
  }

  const hiddenEditor = omitDeadMpaSections
    ? ''
    : `\n<section id="editor" aria-labelledby="tool-title" hidden><div class="crumb"><a id="back" href="./"><i data-icon="back"></i>All tools</a><span aria-hidden="true">/</span><span id="group-name"></span></div><div class="title"><h1 id="tool-title" tabindex="-1"></h1><button id="pin" class="icon-button save"><i data-icon="star"></i></button></div><div id="workspace"></div><p id="notice" role="status"></p></section>`;

  const remaining = Math.max(0, totalTools - tools.length);
  const loadMoreBtn = remaining > 0
    ? `\n<button class="primary" id="load-more" type="button">Load more tools (${remaining} remaining)</button>`
    : '';

  return `<!doctype html>
<html lang="en" data-base="." data-mode="mpa">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeHtml(metaCsp)}">
<meta name="referrer" content="no-referrer">
${verification}${searchMeta('MMT Tools | Free offline PDF, image, calc & code tools', jsonLd.description, jsonLd.url, ogImageUrl)}
<link rel="icon" href="./mark.svg">
<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
<link rel="stylesheet" href="./directory.css">
<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
<script type="application/ld+json">${safeJsonLd(orgJsonLd)}</script>
<script defer src="./icons.js"></script>
<link rel="stylesheet" href="./home.css">
<script defer src="./shards/home.js"></script>
<script defer src="./app.js"></script>
<script defer src="./home.js"></script>${adHead}
</head>
<body>
${renderHomeStart(catalog || tools)}
<div class="nav"><nav aria-label="Tool collections"><button id="explore" aria-pressed="true">Browse <span class="total">${totalTools}</span></button><button id="favorites" aria-pressed="false"><i data-icon="star"></i>Favorites</button></nav><div class="options"><label class="filter"><i data-icon="filter"></i><span id="category-name">All categories</span><i data-icon="chevron"></i><select id="filters" aria-label="Filter by category"><option value="All categories" selected>All categories</option></select></label><div class="views" role="group" aria-label="Layout"><button id="grid" class="icon-button" aria-label="Grid view" aria-pressed="true"><i data-icon="grid"></i></button><button id="list" class="icon-button" aria-label="List view" aria-pressed="false"><i data-icon="list"></i></button></div></div></div>
<p id="feedback" class="sr-only" role="status"></p>
<div id="groups">
${sections.join('\n')}
</div>${loadMoreBtn}
<div class="empty" hidden><h2></h2><p></p><button class="primary" id="reset">Reset search</button></div>
<section class="usage">
<h2>Where should I start?</h2>
<p>Choose a category for step-by-step guides, or search for the result you need. To send a scanned report, <a href="./tools/pdf-merge/">combine the pages</a>, then <a href="./tools/pdf-compress/">compress a copy</a>. Open the download and check that the smallest figures are still legible.</p>
<h2>What happens to my files?</h2>
<p>Tools process your input in this browser. Save your work before switching tools. Each opens with a fresh workspace. For offline navigation, open index.html in a local copy of MMT.</p>
<p>See <a href="./editorial-policy/">how we test examples</a> or <a href="./contact/">report a calculation error</a> with a made-up sample.</p>
</section>${adSlot}
</section>${hiddenEditor}
</main>
${renderFooter(sponsorUrl, '.')}${omitDeadMpaSections ? '' : '\n' + TOOL_ROW_TEMPLATE}
${renderDialog(sponsorUrl, '.', monetization)}
</body>
</html>
`;
}

// A native link path from any landing page, even without the interactive filters.
function otherCategories(current, categories = CATEGORIES) {
  const links = categories.filter(name => name !== current).map(name =>
    `<a href="../../categories/${categoryToSlug(name)}/">${escapeHtml(name)}</a>`
  );
  if (!links.length) return '';
  return `<nav class="crumb siblings" aria-label="Other categories"><span>More categories</span>${links.join(' · ')}</nav>`;
}

function renderDirectoryGuides(slug) {
  const guides = directoryGuides[slug];
  if (!guides) return '';
  const paragraph = text => '<p>' + escapeHtml(text).replace(
    /\[([^\]]+)\]\(([a-z0-9-]+)\)/g, '<a href="../../tools/$2/">$1</a>'
  ) + '</p>';
  return '<section class="usage" id="guides" tabindex="-1" aria-label="Practical guides">' +
    guides.map(([title, ...steps]) => '<h2>' + escapeHtml(title) + '</h2>' + steps.map(paragraph).join('')).join('') +
    '</section>';
}

export function renderCategoryHtml({
  category,
  slug,
  tools,
  allCategories = CATEGORIES,
  baseUrl,
  sponsorUrl,
  metaCsp,
  monetization = null,
  omitDeadMpaSections = true,
  ssrCap = CATEGORY_SSR_CAP
}) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const ogImageUrl = `${cleanBase}/og-card.png`;
  const route = `/categories/${slug}/`;
  const ssrTools = tools.slice(0, ssrCap);
  const [heading, intro] = collections[slug] || [category + ' tools', 'Use these tools in your browser.'];
  const catTitle = heading.length <= 33
    ? heading + ' | Free offline tools | MMT'
    : heading + ' | MMT';
  const moreLinks = tools.slice(ssrCap)
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map(t => `<a href="../../tools/${escapeHtml(t.id)}/">${escapeHtml(t.name)}</a>`).join('');
  const remaining = Math.max(0, tools.length - ssrTools.length);
  const cards = ssrTools.map(t => renderToolCard(t, '../../tools/')).join('\n');
  const loadMoreBtn = remaining > 0
    ? `\n<button class="primary" id="load-more" type="button">Load more tools (${remaining} remaining)</button>`
    : '';
  const adHead = monetization?.pubId
    ? '\n' + renderAdHeadSnippet({ pubId: monetization.pubId, cmpScriptUrl: monetization.cmpScriptUrl, assetPrefix: '../../', route })
    : '';
  const adSlot = monetization?.pubId
    ? '\n' + renderAdSlotHtml({ pubId: monetization.pubId, slotId: monetization.slotId, route })
    : '';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: heading,
    url: `${cleanBase}${route}`,
    description: `${intro} Explore ${tools.length} free tools that run offline in your browser.`
  };

  const hiddenEditor = omitDeadMpaSections
    ? ''
    : `\n<section id="editor" aria-labelledby="tool-title" hidden><div class="crumb"><a id="crumb-back" href="../../"><i data-icon="back"></i>All tools</a><span aria-hidden="true">/</span><span id="group-name"></span></div><div class="title"><h1 id="tool-title" tabindex="-1"></h1><button id="pin" class="icon-button save"><i data-icon="star"></i></button></div><div id="workspace"></div><p id="notice" role="status"></p></section>`;

  return `<!doctype html>
<html lang="en" data-category="${escapeHtml(category)}" data-base="../.." data-mode="mpa">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeHtml(metaCsp)}">
<meta name="referrer" content="no-referrer">
${searchMeta(catTitle, jsonLd.description, jsonLd.url, ogImageUrl)}
<link rel="icon" href="../../mark.svg">
<link rel="apple-touch-icon" sizes="180x180" href="../../apple-touch-icon.png">
<link rel="stylesheet" href="../../directory.css">
<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
<script defer src="../../icons.js"></script>
<script type="application/ld+json">${breadcrumbs(cleanBase, category, slug)}</script>
<script defer src="../../shards/categories.js"></script>
<script defer src="../../app.js"></script>${adHead}
</head>
<body>
${renderHeader('../..')}
<main class="wrap" id="main" tabindex="-1">
<section id="directory" aria-labelledby="heading">
<div class="crumb"><a id="back" href="../../"><i data-icon="back"></i>All tools</a><span aria-hidden="true">/</span><span>${escapeHtml(category)}</span></div>
<h1 id="heading">${escapeHtml(heading)}</h1>
<p class="intro">${escapeHtml(intro)} <a class="link" href="#guides">Jump to practical guides</a></p>
<noscript>Enable JavaScript in your browser to use the local tools.</noscript>
<div class="nav"><nav aria-label="Tool collections"><button id="explore" aria-pressed="true">All tools <span class="total">${tools.length}</span></button><button id="favorites" aria-pressed="false"><i data-icon="star"></i>Favorites</button></nav><div class="options"><label class="filter"><i data-icon="filter"></i><span id="category-name">${escapeHtml(category)}</span><i data-icon="chevron"></i><select id="filters" aria-label="Filter by category">${renderFilterOptions(allCategories, category)}</select></label><div class="views" role="group" aria-label="Layout"><button id="grid" class="icon-button" aria-label="Grid view" aria-pressed="true"><i data-icon="grid"></i></button><button id="list" class="icon-button" aria-label="List view" aria-pressed="false"><i data-icon="list"></i></button></div></div></div>
<p id="feedback" class="sr-only" role="status"></p>
<div id="groups">
<section><h2>${escapeHtml(category)}</h2>
${cards}
</section>
</div>${loadMoreBtn}
${moreLinks ? `<details class="more-tools"><summary>More tools A–Z (${remaining})</summary><div>${moreLinks}</div></details>` : ''}
<div class="empty" hidden><h2></h2><p></p><button class="primary" id="reset">Reset search</button></div>
${renderDirectoryGuides(slug)}${otherCategories(category, allCategories)}${adSlot}
</section>${hiddenEditor}
</main>
${renderFooter(sponsorUrl, '../..')}${omitDeadMpaSections ? '' : '\n' + TOOL_ROW_TEMPLATE}
${renderDialog(sponsorUrl, '../..', monetization)}
</body>
</html>
`;
}

function toolPageTitle(tool) {
  if (Object.hasOwn(taskTitles, tool.id)) {
    return taskTitles[tool.id] + ' | MMT';
  }
  if (tool.name.length <= 34) {
    return tool.name + ' | Free offline tool | MMT';
  }
  if (tool.name.length <= 54) {
    return tool.name + ' | MMT';
  }
  return tool.name;
}

function toolMetaDescription(description) {
  if (description.length <= 122 && !/offline|locally|on your device/i.test(description)) {
    return description + ' Runs offline in your browser.';
  }
  return description;
}

function usageSection(tool, example, guide, knownToolIds = null) {
  const linkedIds = new Set();
  const parts = [];
  if (example) {
    if (example.tip) {
      parts.push('<h2>How to use ' + escapeHtml(tool.name) + '</h2><p>' + escapeHtml(example.tip) + '</p>');
    } else {
      parts.push('<h2>Example input</h2><p>Choose <strong>' + escapeHtml(example.mode) +
        '</strong> and try this sample.</p>');
      if (example.format) parts.push('<p><strong>Input format</strong> · ' + escapeHtml(example.format) + '</p>');
      parts.push('<pre>' + escapeHtml(example.sample) + '</pre>');
      if (example.result) parts.push('<h2>Result</h2><pre>' + escapeHtml(example.result) + '</pre>');
      if (example.alternatives?.length) {
        parts.push('<p>Other modes include ' + example.alternatives.map(escapeHtml).join(', ') + '.</p>');
      }
    }
  }
  if (guide?.sections?.length) {
    for (const sec of guide.sections) {
      if (!sec || !sec.heading || !sec.answer) continue;
      parts.push('<h2>' + escapeHtml(sec.heading) + '</h2><p>' + escapeHtml(sec.answer) + '</p>');
      if (sec.table?.headers?.length && sec.table?.rows?.length) {
        const thead = sec.table.headers.map(h => '<th scope="col">' + escapeHtml(h) + '</th>').join('');
        const tbody = sec.table.rows
          .map(row => '<tr>' + row.map(cell => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>')
          .join('');
        parts.push('<div class="table-wrap"><table><thead><tr>' + thead + '</tr></thead><tbody>' + tbody + '</tbody></table></div>');
      }
      if (sec.links?.length) {
        const validLinks = [];
        for (const link of sec.links) {
          if (!link || !link.id || link.id === tool.id || linkedIds.has(link.id)) continue;
          if (knownToolIds && !knownToolIds.has(link.id)) continue;
          linkedIds.add(link.id);
          validLinks.push('<a href="../../tools/' + escapeHtml(link.id) + '/">' + escapeHtml(link.label || link.id) + '</a>');
        }
        if (validLinks.length) {
          parts.push('<p class="guide-links">See also: ' + validLinks.join(' · ') + '</p>');
        }
      }
    }
  }
  if (!parts.length) return { html: '', linkedIds };
  return { html: '<section class="usage">' + parts.join('') + '</section>', linkedIds };
}

export function renderToolHtml({
  record,
  siblings,
  example,
  guide = toolGuide(record),
  knownToolIds = null,
  baseUrl,
  sponsorUrl,
  metaCsp,
  omitDeadMpaSections = true
}) {
  const tool = record.meta;
  const usage = usageSection(tool, example, guide, knownToolIds);
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const ogImageUrl = `${cleanBase}/og-card.png`;
  const route = `/tools/${tool.id}/`;
  const catSlug = categoryToSlug(tool.category);
  const appCategory = {
    Developer: 'DeveloperApplication',
    'Security & Crypto': 'SecurityApplication',
    Images: 'MultimediaApplication',
    Converters: 'UtilitiesApplication',
    Calculators: 'UtilitiesApplication',
    'Time & Date': 'UtilitiesApplication',
    'Data & Web': 'DeveloperApplication',
    Text: 'UtilitiesApplication'
  }[tool.category] || 'UtilitiesApplication';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    url: `${cleanBase}${route}`,
    description: tool.description,
    isAccessibleForFree: true,
    isPartOf: { '@type': 'WebSite', name: 'MMT Tools', url: cleanBase + '/' },
    applicationCategory: appCategory,
    operatingSystem: 'All',
    browserRequirements: 'Requires JavaScript and HTML5 support',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  };

  const styles = ['<link rel="stylesheet" href="../../styles.css">'];
  if (record.hasPanelCss) {
    styles.push(`<link rel="stylesheet" href="../../tools/${record.catDir}/${tool.id}/panel.css">`);
  }

  const scripts = [
    '<script defer src="../../icons.js"></script>'
  ];
  if (record.catDir === 'pdf') {
    const panel = record.flags.includes('o') ? 'order' : record.flags.includes('v') ? 'preview' : 'panel';
    styles.push(`<link rel="stylesheet" href="../../pdf/${panel}.css">`);
    scripts.push('<script defer src="../../pdf/engine.js"></script>');
    if (!record.flags.split(':')[0].includes('x')) scripts.push(`<script defer src="../../pdf/${panel}.js"></script>`);
  }
  const flags = record.flags.split(':')[0];
  const pictures = record.suite === 'pictures' || tool.id === 'photo-editor';
  if (flags.includes('i') || pictures) {
    scripts.push('<script defer src="../../tools/image-size.js"></script>');
  }
  if (pictures) scripts.push('<script defer src="../../tools/picture-io.js"></script>');
  if (flags.includes('i') || tool.id==='photo-editor') {
    styles.push('<link rel="stylesheet" href="../../tools/images/workflow.css">');
    scripts.push('<script defer src="../../tools/images/workflow.js"></script>');
  }
  if (tool.id==='photo-editor') scripts.push('<script defer src="../../tools/images/project.js"></script>');
  if (tool.category==='Calculators' || tool.id==='units') scripts.push('<script defer src="../../tools/suites/history.js"></script>');
  if (flags.includes('i')) {
    scripts.push('<script defer src="../../images.js"></script>');
  }
  if (flags.includes('u')) {
    styles.push('<link rel="stylesheet" href="../../tools/utilities.css">');
    scripts.push('<script defer src="../../tools/utilities.js"></script>');
  }
  if (tool.id === 'wifi-qr') {
    scripts.push('<script defer src="../../tools/data/qr-code/core.js"></script>');
  }
  if (tool.id === 'svg-to-png') {
    scripts.push('<script defer src="../../tools/images/svg-sanitize/core.js"></script>');
  }
  if (record.hasCore) {
    scripts.push(`<script defer src="../../tools/${record.catDir}/${tool.id}/core.js"></script>`);
  }
  if (flags.includes('w')) {
    scripts.push('<script defer src="../../workspace.js"></script>');
  }
  if (record.suite) {
    scripts.push(`<script defer src="../../tools/suites/${record.suite}.js"></script>`);
  } else if (record.hasPanel) {
    scripts.push(`<script defer src="../../tools/${record.catDir}/${tool.id}/panel.js"></script>`);
  }
  scripts.push('<script defer src="../../tool.js"></script>');


  const neededTemplate = PANEL_TEMPLATES[tool.template] || '';
  const uniqueSiblings = siblings.filter(s => s && s.id !== tool.id && !usage.linkedIds.has(s.id));
  const siblingLinks = uniqueSiblings.length
    ? `\n<aside class="crumb siblings" aria-label="Related tools"><span>Related:</span> ${uniqueSiblings.map(s => `<a href="../../tools/${escapeHtml(s.id)}/">${escapeHtml(s.name)}</a>`).join(' · ')}</aside>`
    : '';
  const workerAttr = record.workerPath ? ` data-worker="${escapeHtml(record.workerPath)}"` : '';

  const hiddenDirectory = omitDeadMpaSections
    ? ''
    : `<section id="directory" aria-labelledby="heading" hidden><h1 class="sr-only" id="heading">MMT tool directory</h1><div class="nav"><nav aria-label="Tool collections"><button id="explore" aria-pressed="true">All tools <span class="total"></span></button><button id="favorites" aria-pressed="false"><i data-icon="star"></i>Favorites</button></nav><div class="options"><label class="filter"><i data-icon="filter"></i><span id="category-name">All categories</span><i data-icon="chevron"></i><select id="filters" aria-label="Filter by category"></select></label><div class="views" role="group" aria-label="Layout"><button id="grid" class="icon-button" aria-label="Grid view" aria-pressed="true"><i data-icon="grid"></i></button><button id="list" class="icon-button" aria-label="List view" aria-pressed="false"><i data-icon="list"></i></button></div></div></div><p id="feedback" class="sr-only" role="status"></p><div id="groups"></div><div class="empty" hidden><h2></h2><p></p><button class="primary" id="reset">Reset search</button></div></section>\n`;

  return `<!doctype html>
<html lang="en" data-tool="${escapeHtml(tool.id)}" data-template="${escapeHtml(tool.template)}"${workerAttr} data-base="../.." data-mode="mpa">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeHtml(metaCsp)}">
<meta name="referrer" content="no-referrer">
${searchMeta(toolPageTitle(tool), toolMetaDescription(tool.description), jsonLd.url, ogImageUrl)}
<link rel="icon" href="../../mark.svg">
<link rel="apple-touch-icon" sizes="180x180" href="../../apple-touch-icon.png">
${styles.join('\n')}
<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
<script type="application/ld+json">${breadcrumbs(cleanBase, tool.category, catSlug, tool)}</script>
${scripts.join('\n')}
</head>
<body class="editing">
${renderHeader('../..')}
<main class="wrap" id="main" tabindex="-1">
${hiddenDirectory}<section id="editor" aria-labelledby="tool-title">
<div class="crumb"><a id="back" href="../../"><i data-icon="back"></i>All tools</a><span aria-hidden="true">/</span><a id="group-name" href="../../categories/${catSlug}/">${escapeHtml(tool.category)}</a></div>
<div class="title"><h1 id="tool-title" tabindex="-1">${escapeHtml(tool.name)}</h1><button id="pin" class="icon-button save" aria-label="Favorite ${escapeHtml(tool.name)}" aria-pressed="false"><i data-icon="star"></i></button></div>
<p class="intro">${escapeHtml(tool.description)}</p>
<noscript>Enable JavaScript in your browser to use this local tool.</noscript>
<div id="workspace" class="${escapeHtml(tool.template)}-workspace"></div>
<p id="notice" role="status"></p>${usage.html}${siblingLinks}
${otherCategories(tool.category)}
</section>
</main>
${renderFooter(sponsorUrl, '../..')}
${renderDialog(sponsorUrl, '../..')}${neededTemplate ? '\n' + neededTemplate : ''}
</body>
</html>
`;
}
