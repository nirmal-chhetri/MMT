import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES, categoryToSlug } from './manifest.mjs';
import { toolExample } from './tool-examples.mjs';
import { toolNotes } from './tool-notes.mjs';

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const CATEGORY_SLUGS = new Set(CATEGORIES.map(categoryToSlug));

const HOME_SOURCES = [
  'index.html',
  'home.js',
  'home.css',
  'app.js',
  'styles.css',
  'scripts/lib/html-templates.mjs',
  'catalog/manifest.json'
];

const SITE_PAGE_SOURCES = {
  '/about/': ['scripts/lib/site-pages.mjs', 'README.md', 'docs/tool-coverage.md'],
  '/privacy/': ['scripts/lib/site-pages.mjs', 'docs/engineering.md', 'docs/contracts/csp-policy.json'],
  '/contact/': ['scripts/lib/site-pages.mjs', 'README.md', 'CONTRIBUTING.md'],
  '/editorial-policy/': ['scripts/lib/site-pages.mjs', 'docs/engineering.md', 'docs/seo.md'],
  '/terms/': ['scripts/lib/site-pages.mjs', 'README.md', 'LICENSE'],
  '/benchmarks/': ['scripts/lib/site-pages.mjs', 'catalog/manifest.json', 'docs/engineering.md', 'scripts/validate-catalog.mjs']
};

export function maxIsoDate(dates) {
  let best = null;
  for (const date of dates) {
    if (typeof date === 'string' && ISO_DATE_RE.test(date) && (!best || date > best)) {
      best = date;
    }
  }
  return best;
}

function recordMax(map, key, date) {
  const prev = map.get(key);
  if (!prev || date > prev) {
    map.set(key, date);
  }
}

/**
 * Parses output of `git -c core.quotepath=false log --format=DATE:%cs --name-only`
 * into O(1) lookup maps for file paths, tool IDs, and category slugs.
 */
export function parseGitLogDates(gitOutput) {
  const fileDates = new Map();
  const toolDates = new Map();
  const categoryDates = new Map();

  let currentDate = null;
  for (const rawLine of String(gitOutput || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('DATE:')) {
      const candidate = line.slice(5).trim();
      currentDate = ISO_DATE_RE.test(candidate) ? candidate : null;
      continue;
    }
    if (!currentDate) continue;

    const normalized = line.replace(/\\/g, '/');
    recordMax(fileDates, normalized, currentDate);

    const toolMatch = /^tools\/([^/]+)\/([^/]+)\/.+$/.exec(normalized);
    if (toolMatch && CATEGORY_SLUGS.has(toolMatch[1])) {
      const [, catSlug, toolId] = toolMatch;
      recordMax(toolDates, toolId, currentDate);
      recordMax(categoryDates, catSlug, currentDate);
    }
  }

  return { fileDates, toolDates, categoryDates };
}

/**
 * Collects accurate last-commit ISO dates (YYYY-MM-DD) in a single git log pass.
 * Never fabricates dates: returns null lookups cleanly when git history is unavailable.
 */
export function collectLastMod(rootDir) {
  const empty = {
    available: false,
    forRoute: () => null,
    forFile: () => null,
    maxDate: maxIsoDate
  };

  if (!rootDir || !fs.existsSync(path.join(rootDir, '.git'))) {
    return empty;
  }

  const res = spawnSync(
    'git',
    ['-c', 'core.quotepath=false', 'log', '--format=DATE:%cs', '--name-only'],
    { cwd: rootDir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );

  if (res.error || res.status !== 0 || !res.stdout) {
    return empty;
  }

  const { fileDates, toolDates, categoryDates } = parseGitLogDates(res.stdout);
  if (fileDates.size === 0) {
    return empty;
  }

  const homeDate = maxIsoDate([
    ...HOME_SOURCES.map(src => fileDates.get(src)),
    ...categoryDates.values()
  ]);

  const sitePageDates = new Map();
  for (const [route, sources] of Object.entries(SITE_PAGE_SOURCES)) {
    const date = maxIsoDate(sources.map(src => fileDates.get(src)));
    if (date) sitePageDates.set(route, date);
  }

  return {
    available: true,
    forFile(relPath) {
      return fileDates.get(String(relPath || '').replace(/\\/g, '/')) ?? null;
    },
    forRoute(route) {
      if (route === '/') return homeDate;
      if (sitePageDates.has(route)) return sitePageDates.get(route);
      const toolMatch = /^\/tools\/([a-z0-9-]+)\/$/.exec(route);
      if (toolMatch) {
        const id = toolMatch[1];
        const example = toolExample({ meta: { id } });
        return maxIsoDate([
          toolDates.get(id),
          example?.format && fileDates.get('scripts/lib/worked-examples.json'),
          Object.hasOwn(toolNotes, id) && fileDates.get('scripts/lib/tool-notes.mjs')
        ]);
      }
      const catMatch = /^\/categories\/([a-z0-9-]+)\/$/.exec(route);
      if (catMatch) return maxIsoDate([categoryDates.get(catMatch[1]), fileDates.get('scripts/lib/directory-guides.mjs')]);
      return null;
    },
    maxDate: maxIsoDate
  };
}
