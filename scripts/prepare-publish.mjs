#!/usr/bin/env node
/**
 * Copy only public marketing assets into dist/ for Netlify publish.
 * Keeps PRDs, package manifests, campaign drafts, and sync scripts off the CDN.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  statSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');

/** Top-level files that must be public. */
const ROOT_FILES = [
  'index.html',
  'privacy.html',
  'project-brief.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  '_redirects',
  'llms.txt',
];

/** Top-level directories to copy wholesale (filtered further if needed). */
const ROOT_DIRS = ['assets'];

function ensureDir(path) {
  mkdirSync(path, { recursive: true });
}

function copyFile(srcName) {
  const src = join(ROOT, srcName);
  if (!existsSync(src)) {
    console.warn(`[prepare-publish] skip missing ${srcName}`);
    return false;
  }
  const dest = join(DIST, srcName);
  ensureDir(dirname(dest));
  cpSync(src, dest);
  console.log(`[prepare-publish] + ${srcName}`);
  return true;
}

function copyDir(srcName) {
  const src = join(ROOT, srcName);
  if (!existsSync(src)) {
    console.warn(`[prepare-publish] skip missing dir ${srcName}`);
    return false;
  }
  const dest = join(DIST, srcName);
  cpSync(src, dest, { recursive: true });
  console.log(`[prepare-publish] + ${srcName}/`);
  return true;
}

/**
 * Copy HTML under services/ and areas/ when present (CAP-3+ landing pages).
 */
function copyOptionalHtmlTrees() {
  for (const dir of ['services', 'areas']) {
    const src = join(ROOT, dir);
    if (!existsSync(src) || !statSync(src).isDirectory()) continue;
    ensureDir(join(DIST, dir));
    for (const name of readdirSync(src)) {
      if (!name.endsWith('.html')) continue;
      cpSync(join(src, name), join(DIST, dir, name));
      console.log(`[prepare-publish] + ${dir}/${name}`);
    }
  }
}

function writePublishGuard() {
  // Belt-and-suspenders: if anything slips into dist, Netlify still 404s these paths.
  const redirectsPath = join(DIST, '_redirects');
  let existing = '';
  if (existsSync(redirectsPath)) {
    existing = readFileSync(redirectsPath, 'utf8');
  }

  const guardBlock = `
# --- publish guard (generated; do not rely on repo-root publish) ---
/package.json            /404.html   404!
/package-lock.json       /404.html   404!
/netlify.toml            /404.html   404!
/README.md               /404.html   404!
/agency_cloning_prd.md   /404.html   404!
/Capitol-CoDesign-AI-Project-Brief-PRD.md /404.html 404!
/scripts/*               /404.html   404!
/data/*                  /404.html   404!
/campaign/*              /404.html   404!
/.env                    /404.html   404!
/.env.*                  /404.html   404!
/*.md                    /404.html   404!
`;

  if (!existing.includes('publish guard')) {
    writeFileSync(redirectsPath, `${existing.trimEnd()}\n${guardBlock}\n`, 'utf8');
    console.log('[prepare-publish] appended publish-guard redirects');
  }
}

function main() {
  if (existsSync(DIST)) {
    rmSync(DIST, { recursive: true, force: true });
  }
  ensureDir(DIST);

  for (const file of ROOT_FILES) copyFile(file);
  for (const dir of ROOT_DIRS) copyDir(dir);
  copyOptionalHtmlTrees();
  writePublishGuard();

  // Sanity: never ship package.json or PRDs
  const forbidden = [
    'package.json',
    'package-lock.json',
    'README.md',
    'agency_cloning_prd.md',
    'Capitol-CoDesign-AI-Project-Brief-PRD.md',
    'netlify.toml',
    'scripts',
    'data',
    'campaign',
  ];
  for (const name of forbidden) {
    const p = join(DIST, name);
    if (existsSync(p)) {
      console.error(`[prepare-publish] FORBIDDEN path leaked into dist: ${relative(ROOT, p)}`);
      process.exit(1);
    }
  }

  console.log(`[prepare-publish] ready → ${relative(ROOT, DIST)}`);
}

main();
