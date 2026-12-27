import { CATEGORIES, categoryToSlug } from './manifest.mjs';

const GITHUB_URL = 'https://github.com/nirmal-chhetri/MMT';
const SUGGEST_URL = 'https://github.com/nirmal-chhetri/MMT/issues/new';
export const CATEGORY_SSR_CAP = 40;

const collections = {
  text: ['Text tools', 'Count words, change case, clean up lines and compare text.'],
  developer: ['Developer tools', 'Format JSON, test regular expressions and work with code, URLs and encodings.'],
  images: ['Image tools', 'Convert, resize and compress images without uploading your photos.'],
  converters: ['Unit converters', 'Convert measurements, temperatures, file sizes and other units.'],
  calculators: ['Calculators', 'Calculate percentages, estimate costs and solve everyday math problems.'],
  security: ['Security and cryptography tools', 'Generate passwords, calculate file hashes and inspect encoded data.'],
  time: ['Date and time tools', 'Compare dates, convert timestamps and work across time zones.'],
  data: ['Data and web tools', 'Convert CSV files, prepare tables and work with web formats.'],
  pdf: ['PDF tools', 'Merge, split, rotate and compress PDFs, extract text or convert pages to images.']
};

function searchMeta(title, description, url) {
  const preview = new URL(url).hostname.endsWith('.invalid');
  return `${preview ? '<meta name="robots" content="noindex">\n' : ''}<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MMT">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(url)}">
<meta name="twitter:card" content="summary">`;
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

function renderHeader(base) {
  return `<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar"><a class="brand" href="${base}/" aria-label="MMT home"><img width="35" height="31" src="${base}/mark.svg" alt="">MMT</a><div class="search" role="search"><i data-icon="search"></i><input id="query" name="search" type="search" aria-label="Search tools" placeholder="Search tools…" spellcheck="false" autocomplete="off" aria-keyshortcuts="Control+k Meta+k /"><kbd>Ctrl K</kbd><button class="icon-button" id="reset-query" aria-label="Clear search" hidden><i data-icon="close"></i></button><div id="matches" hidden></div></div><div class="controls"><button id="privacy" aria-label="Runs locally. How MMT protects your privacy"><i data-icon="shield"></i><span>Runs locally</span></button><button class="icon-button" id="theme" aria-label="Toggle dark mode" aria-pressed="false"><i data-icon="moon"></i></button><a class="icon-button" href="${GITHUB_URL}" target="_blank" rel="noopener" aria-label="MMT on GitHub (opens in a new tab)"><i data-icon="github"></i></a></div></div></header>`;
}

function renderFooter(sponsorUrl) {
  return `<footer class="wrap"><span>Your files and text stay on this device.</span><span class="footer-links"><a target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">Support MMT <i data-icon="external"></i></a><a target="_blank" rel="noopener" href="${SUGGEST_URL}">Suggest a tool <i data-icon="external"></i></a></span></footer>`;
}

function renderDialog(sponsorUrl) {
  return `<dialog aria-labelledby="privacy-title"><div class="row"><h2 id="privacy-title">Runs locally</h2><button id="close" class="icon-button" aria-label="Close"><i data-icon="close"></i></button></div><p>MMT processes your input in this tab. Once the page has loaded, every tool works offline. We use no trackers or remote processing services.</p><p>Closing a tool clears its working data. Copies and downloads stay where you save them. Your browser can remember favorite tool names, theme and layout on this device.</p><p>GitHub links open an external site only when you follow them. <a class="link" target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">Support MMT</a></p></dialog>`;
}

const TOOL_ROW_TEMPLATE = `<template id="tool-row"><article><a class="open-tool"><span><strong></strong><span class="description"></span></span></a><button class="save icon-button"><i data-icon="star"></i></button></article></template>`;

const PANEL_TEMPLATES = {
  text: `<template id="text-panel"><div class="panel-bar"><div class="format" role="group" aria-label="JSON action" hidden><button id="format-json" aria-pressed="true">Format</button><button id="minify-json" aria-pressed="false">Minify</button></div><label id="mode-label"><span>Action</span><select id="mode"></select></label></div><div class="editors"><div class="box"><div class="box-top"><label for="input">Input</label><button class="link" id="sample">Try example</button><button class="link" id="clear" hidden>Clear</button></div><div class="canvas"><pre aria-hidden="true" hidden></pre><textarea id="input" rows="7" spellcheck="false" autocomplete="off" placeholder="Type or paste text here…" aria-describedby="limit"></textarea></div><div class="box-bottom"><span id="valid"></span><span id="limit">Up to 100,000 characters</span></div></div><div id="result-area" class="box"><div class="box-top"><label for="result">Result</label><button id="copy" class="primary" disabled><i data-icon="copy"></i>Copy result</button></div><div class="canvas"><pre aria-hidden="true" hidden></pre><textarea id="result" rows="7" readonly placeholder="Your result will appear here…"></textarea></div><div class="box-bottom"><span id="lines"></span><span id="size"></span></div></div><dl class="readings" aria-live="polite" hidden></dl></div></template>`,
  numbers: `<template id="numbers-panel"><label id="quantity-label">Measurement<select id="quantity"></select></label><div id="units"><label>From<select id="from"></select></label><button class="icon-button" id="swap" aria-label="Swap units"><i data-icon="swap"></i></button><label>To<select id="to"></select></label></div><div class="pair"><label><span id="first-label"></span><input id="first" type="number" step="any" autocomplete="off"></label><label id="second-field"><span id="second-label"></span><input id="second" type="number" step="any" autocomplete="off"></label></div><dl class="readings" aria-live="polite"></dl></template>`,
  color: `<template id="color-panel"><label for="hex">Hex color</label><div class="color-row"><input id="picker" type="color" value="#315bea" aria-label="Pick a color"><input id="hex" spellcheck="false" value="#315bea" autocomplete="off"></div><dl class="readings" aria-live="polite"></dl></template>`,
  image: `<template id="image-panel"><div class="image-area"><label class="drop"><input type="file" id="file" accept="image/png,image/jpeg,image/webp"><i data-icon="image"></i><strong>Choose an image or drop it here</strong><small>JPEG, PNG or WebP · Up to 12 MB and 16 megapixels</small><small>Animated images export as a single frame.</small></label><div id="stage" hidden><img id="preview" alt="Original image"><div id="comparison" hidden><img id="after" alt="Exported image"><span>Original</span><span>Result</span><div class="divider"><i data-icon="swap"></i></div><input type="range" id="split" min="0" max="100" value="50" aria-label="Compare original and result, percent of original visible"></div></div></div><div id="image-options" hidden><div class="row"><button id="choose" class="link">Replace image</button><button class="link" id="remove">Clear</button></div><p id="original"></p><div id="resize" class="pair"><label>Width (px)<input id="width" type="number" min="1" step="1"></label><label>Height (px)<input id="height" type="number" min="1" step="1"></label></div><label>Output format<select id="format"><option value="image/jpeg">JPEG · White background</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select></label><label id="quality-label">Quality <output for="quality">80%</output><input id="quality" type="range" min="10" max="100" value="80"></label><button class="primary" id="process"></button><a class="primary" id="download" hidden></a></div></template>`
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

export function renderHubHtml({
  tools,
  totalTools = tools.length,
  googleVerification,
  categories = CATEGORIES,
  baseUrl,
  sponsorUrl,
  metaCsp,
  omitDeadMpaSections = true
}) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const verification = googleVerification && !new URL(cleanBase).hostname.endsWith('.invalid')
    ? `<meta name="google-site-verification" content="${escapeHtml(googleVerification)}">\n`
    : '';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'MMT',
    url: `${cleanBase}/`,
    description: `Explore ${totalTools.toLocaleString('en-US')} free browser tools for PDFs, images, text, code, calculations and unit conversions. Work offline and keep your files on your device.`
  };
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
${verification}${searchMeta('MMT | Free offline tools for PDFs, images, text and code', jsonLd.description, jsonLd.url)}
<link rel="icon" href="./mark.svg">
<link rel="stylesheet" href="./styles.css">
<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
<script defer src="./icons.js"></script>
<script defer src="./shards/tier-0.js"></script>
<script defer src="./app.js"></script>
</head>
<body>
${renderHeader('.')}
<main class="wrap" id="main" tabindex="-1">
<section id="directory" aria-labelledby="heading">
<h1 class="sr-only" id="heading">MMT free offline browser tools</h1>
<noscript>Enable JavaScript in your browser to use the local tools.</noscript>
<div class="nav"><nav aria-label="Tool collections"><button id="explore" aria-pressed="true">All tools <span class="total">${totalTools}</span></button><button id="favorites" aria-pressed="false"><i data-icon="star"></i>Favorites</button></nav><div class="options"><label class="filter"><i data-icon="filter"></i><span id="category-name">All categories</span><i data-icon="chevron"></i><select id="filters" aria-label="Filter by category"><option value="All categories" selected>All categories</option></select></label><div class="views" role="group" aria-label="Layout"><button id="grid" class="icon-button" aria-label="Grid view" aria-pressed="true"><i data-icon="grid"></i></button><button id="list" class="icon-button" aria-label="List view" aria-pressed="false"><i data-icon="list"></i></button></div></div></div>
<p id="feedback" class="sr-only" role="status"></p>
<div id="groups">
${sections.join('\n')}
</div>${loadMoreBtn}
<div class="empty" hidden><h2></h2><p></p><button class="primary" id="reset"></button></div>
</section>${hiddenEditor}
</main>
<nav class="wrap category-links" aria-label="Browse by category">${categories.map(c => `<a href="./categories/${categoryToSlug(c)}/">${escapeHtml(c)}</a>`).join('')}</nav>
${renderFooter(sponsorUrl)}${omitDeadMpaSections ? '' : '\n' + TOOL_ROW_TEMPLATE}
${renderDialog(sponsorUrl)}
</body>
</html>
`;
}

export function renderCategoryHtml({
  category,
  slug,
  tools,
  allCategories = CATEGORIES,
  baseUrl,
  sponsorUrl,
  metaCsp,
  omitDeadMpaSections = true,
  ssrCap = CATEGORY_SSR_CAP
}) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const ssrTools = tools.slice(0, ssrCap);
  const [heading, intro] = collections[slug] || [category + ' tools', 'Use these tools in your browser.'];
  const moreLinks = tools.slice(ssrCap)
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map(t => `<a href="../../tools/${escapeHtml(t.id)}/">${escapeHtml(t.name)}</a>`).join('');
  const remaining = Math.max(0, tools.length - ssrTools.length);
  const cards = ssrTools.map(t => renderToolCard(t, '../../tools/')).join('\n');
  const loadMoreBtn = remaining > 0
    ? `\n<button class="primary" id="load-more" type="button">Load more tools (${remaining} remaining)</button>`
    : '';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: heading,
    url: `${cleanBase}/categories/${slug}/`,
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
${searchMeta(heading + ' | Free offline tools | MMT', jsonLd.description, jsonLd.url)}
<link rel="icon" href="../../mark.svg">
<link rel="stylesheet" href="../../styles.css">
<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
<script defer src="../../icons.js"></script>
<script type="application/ld+json">${breadcrumbs(cleanBase, category, slug)}</script>
<script defer src="../../shards/categories.js"></script>
<script defer src="../../app.js"></script>
</head>
<body>
${renderHeader('../..')}
<main class="wrap" id="main" tabindex="-1">
<section id="directory" aria-labelledby="heading">
<div class="crumb"><a id="back" href="../../"><i data-icon="back"></i>All tools</a><span aria-hidden="true">/</span><span>${escapeHtml(category)}</span></div>
<h1 id="heading">${escapeHtml(heading)}</h1>
<p class="intro">${escapeHtml(intro)}</p>
<noscript>Enable JavaScript in your browser to use the local tools.</noscript>
<div class="nav"><nav aria-label="Tool collections"><button id="explore" aria-pressed="true">All tools <span class="total">${tools.length}</span></button><button id="favorites" aria-pressed="false"><i data-icon="star"></i>Favorites</button></nav><div class="options"><label class="filter"><i data-icon="filter"></i><span id="category-name">${escapeHtml(category)}</span><i data-icon="chevron"></i><select id="filters" aria-label="Filter by category">${renderFilterOptions(allCategories, category)}</select></label><div class="views" role="group" aria-label="Layout"><button id="grid" class="icon-button" aria-label="Grid view" aria-pressed="true"><i data-icon="grid"></i></button><button id="list" class="icon-button" aria-label="List view" aria-pressed="false"><i data-icon="list"></i></button></div></div></div>
<p id="feedback" class="sr-only" role="status"></p>
<div id="groups">
<section><h2>${escapeHtml(category)}</h2>
${cards}
</section>
</div>${loadMoreBtn}
${moreLinks ? `<details class="more-tools"><summary>More tools A–Z (${remaining})</summary><div>${moreLinks}</div></details>` : ''}
<div class="empty" hidden><h2></h2><p></p><button class="primary" id="reset"></button></div>
</section>${hiddenEditor}
</main>
${renderFooter(sponsorUrl)}${omitDeadMpaSections ? '' : '\n' + TOOL_ROW_TEMPLATE}
${renderDialog(sponsorUrl)}
</body>
</html>
`;
}

export function renderToolHtml({
  record,
  siblings,
  example,
  baseUrl,
  sponsorUrl,
  metaCsp,
  omitDeadMpaSections = true
}) {
  const tool = record.meta;
  const usage = example ? `<section class="usage"><h2>${example.tip ? 'How to use ' + escapeHtml(tool.name) : 'Example input'}</h2>${
    example.tip ? `<p>${escapeHtml(example.tip)}</p>` :
      `<p>Try this input with <strong>${escapeHtml(example.mode)}</strong>.</p><pre>${escapeHtml(example.sample)}</pre>`
  }</section>` : '';
  const cleanBase = baseUrl.replace(/\/+$/, '');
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
    url: `${cleanBase}/tools/${tool.id}/`,
    description: tool.description,
    isAccessibleForFree: true,
    isPartOf: { '@type': 'WebSite', name: 'MMT', url: cleanBase + '/' },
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
    styles.push('<link rel="stylesheet" href="../../pdf/panel.css">');
    scripts.push('<script defer src="../../pdf/panel.js"></script>');
  }
  if (record.flags.includes('i')) {
    scripts.push('<script defer src="../../images.js"></script>');
  }
  if (record.hasCore) {
    scripts.push(`<script defer src="../../tools/${record.catDir}/${tool.id}/core.js"></script>`);
  }
  if (record.flags.includes('w')) {
    scripts.push('<script defer src="../../workspace.js"></script>');
  }
  if (record.hasPanel) {
    scripts.push(`<script defer src="../../tools/${record.catDir}/${tool.id}/panel.js"></script>`);
  }
  scripts.push('<script defer src="../../app.js"></script>');

  const neededTemplate = PANEL_TEMPLATES[tool.template] || '';
  const siblingLinks = siblings.length
    ? `\n<aside class="crumb siblings" aria-label="Related ${escapeHtml(tool.category)} tools"><span>Related:</span> ${siblings.map(s => `<a href="../../tools/${escapeHtml(s.id)}/">${escapeHtml(s.name)}</a>`).join(' · ')}</aside>`
    : '';
  const workerAttr = record.workerPath ? ` data-worker="${escapeHtml(record.workerPath)}"` : '';

  const hiddenDirectory = omitDeadMpaSections
    ? ''
    : `<section id="directory" aria-labelledby="heading" hidden><h1 class="sr-only" id="heading">MMT tool directory</h1><div class="nav"><nav aria-label="Tool collections"><button id="explore" aria-pressed="true">All tools <span class="total"></span></button><button id="favorites" aria-pressed="false"><i data-icon="star"></i>Favorites</button></nav><div class="options"><label class="filter"><i data-icon="filter"></i><span id="category-name">All categories</span><i data-icon="chevron"></i><select id="filters" aria-label="Filter by category"></select></label><div class="views" role="group" aria-label="Layout"><button id="grid" class="icon-button" aria-label="Grid view" aria-pressed="true"><i data-icon="grid"></i></button><button id="list" class="icon-button" aria-label="List view" aria-pressed="false"><i data-icon="list"></i></button></div></div></div><p id="feedback" class="sr-only" role="status"></p><div id="groups"></div><div class="empty" hidden><h2></h2><p></p><button class="primary" id="reset"></button></div></section>\n`;

  return `<!doctype html>
<html lang="en" data-tool="${escapeHtml(tool.id)}" data-template="${escapeHtml(tool.template)}"${workerAttr} data-base="../.." data-mode="mpa">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeHtml(metaCsp)}">
<meta name="referrer" content="no-referrer">
${searchMeta(tool.name + (tool.name.length > 36 ? ' | MMT' : ' | Free offline tool | MMT'),
    tool.description + (tool.description.length < 100 && !/offline|locally|on your device/i.test(tool.description)
      ? ' Runs offline in your browser. Your data stays on your device.' : ''), jsonLd.url)}
<link rel="icon" href="../../mark.svg">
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
<p id="notice" role="status"></p>${usage}${siblingLinks}
</section>
</main>
${renderFooter(sponsorUrl)}
${renderDialog(sponsorUrl)}${neededTemplate ? '\n' + neededTemplate : ''}
</body>
</html>
`;
}
