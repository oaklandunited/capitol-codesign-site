#!/usr/bin/env node
/**
 * Bake data/business-profile.json into static HTML + JSON-LD at build time.
 * No runtime fetch — Googlebot must see NAP / proof in the served HTML.
 *
 * Markers: <!--bp:slot-->…<!--/bp:slot-->
 * Re-run anytime after the marketing dashboard publishes a new profile file.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PROFILE_PATH = join(ROOT, 'data', 'business-profile.json');
const SITE_URL = 'https://capitolcodesign.com';
const ORG_ID = `${SITE_URL}/#organization`;

const HTML_FILES = [
  'index.html',
  'privacy.html',
  'project-brief.html',
  '404.html',
  'services/web-design-sacramento.html',
  'services/ai-automation.html',
  'services/answer-engine-optimization.html',
  'services/legal-ai.html',
];

function fail(msg) {
  console.error(`[sync-business-profile] ${msg}`);
  process.exit(1);
}

function loadProfile() {
  if (!existsSync(PROFILE_PATH)) fail(`Missing ${relative(ROOT, PROFILE_PATH)}`);
  let raw;
  try {
    raw = JSON.parse(readFileSync(PROFILE_PATH, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in business-profile.json: ${err.message}`);
  }
  if (raw.schemaVersion !== 1) fail(`Unsupported schemaVersion: ${raw.schemaVersion}`);
  if (raw.brandId !== 'capitol-codesign') {
    fail(`Expected brandId "capitol-codesign", got "${raw.brandId}"`);
  }
  return raw;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function trim(value) {
  return String(value ?? '').trim();
}

function permissioned(items) {
  return Array.isArray(items)
    ? items.filter((item) => item && item.permissionGranted === true)
    : [];
}

/** Display phone as stored; build an E.164-ish tel: href when digits allow. */
function phoneParts(phone) {
  const display = trim(phone);
  if (!display) return { display: '', href: '', digits: '' };
  const digits = display.replace(/\D/g, '');
  let hrefDigits = digits;
  if (digits.length === 10) hrefDigits = `1${digits}`;
  const href = hrefDigits ? `tel:+${hrefDigits}` : `tel:${display.replace(/\s+/g, '')}`;
  return { display, href, digits: hrefDigits };
}

function regionLabel(region) {
  const r = trim(region).toUpperCase();
  if (r === 'CA') return 'California';
  if (r === 'FL') return 'Florida';
  if (r === 'SC') return 'South Carolina';
  return trim(region);
}

function formatAddressLine(streetAddress, { includeStreet = true } = {}) {
  const city = trim(streetAddress?.city);
  const region = trim(streetAddress?.region);
  const postal = trim(streetAddress?.postalCode);
  const street = includeStreet ? trim(streetAddress?.street) : '';
  const regionFull = regionLabel(region) || region;

  const locality = [city, regionFull].filter(Boolean).join(', ');
  const withPostal = postal ? `${locality} ${postal}`.trim() : locality;

  if (street && withPostal) return `${street}, ${withPostal}`;
  if (street) return street;
  return withPostal;
}

function formatAddressMultiline(streetAddress) {
  const street = trim(streetAddress?.street);
  const city = trim(streetAddress?.city);
  const region = trim(streetAddress?.region);
  const postal = trim(streetAddress?.postalCode);
  const regionFull = regionLabel(region) || region;
  const line2 = [city, regionFull].filter(Boolean).join(', ');
  const withPostal = postal ? `${line2} ${postal}`.trim() : line2;
  if (street && withPostal) return `${escapeHtml(street)}<br>${escapeHtml(withPostal)}`;
  if (street) return escapeHtml(street);
  return escapeHtml(withPostal);
}

function postalAddressSchema(streetAddress) {
  const addr = {
    '@type': 'PostalAddress',
  };
  const street = trim(streetAddress?.street);
  const city = trim(streetAddress?.city);
  const region = trim(streetAddress?.region);
  const postal = trim(streetAddress?.postalCode);
  const country = trim(streetAddress?.country) || 'US';
  if (street) addr.streetAddress = street;
  if (city) addr.addressLocality = city;
  if (region) addr.addressRegion = region;
  if (postal) addr.postalCode = postal;
  if (country) addr.addressCountry = country;
  // Avoid empty address objects
  if (!addr.addressLocality && !addr.streetAddress) return null;
  return addr;
}

function slotRegex(name) {
  return new RegExp(`<!--bp:${name}-->[\\s\\S]*?<!--/bp:${name}-->`, 'g');
}

function fillSlot(html, name, inner) {
  const replacement = `<!--bp:${name}-->${inner}<!--/bp:${name}-->`;
  if (!slotRegex(name).test(html)) {
    return { html, missing: true };
  }
  return { html: html.replace(slotRegex(name), () => replacement), missing: false };
}

function buildFooterNap(addressLine, phoneDisplay) {
  const parts = [trim(addressLine), trim(phoneDisplay)].filter(Boolean);
  return escapeHtml(parts.join(' · '));
}

function buildPrivacyContact(email, phone, addressLine) {
  const bits = [];
  if (email) {
    bits.push(
      `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`,
    );
  }
  if (phone.display && phone.href) {
    bits.push(
      `<a href="${escapeHtml(phone.href)}">${escapeHtml(phone.display)}</a>`,
    );
  }
  if (addressLine) bits.push(escapeHtml(addressLine));
  return bits.join(' · ');
}

/** Whole anchors only — HTML comments inside href attributes are literal text. */
function buildPrivacyRequest(email, phone) {
  const bits = [];
  if (email) {
    bits.push(`email <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`);
  }
  if (phone.display && phone.href) {
    bits.push(`call <a href="${escapeHtml(phone.href)}">${escapeHtml(phone.display)}</a>`);
  }
  if (bits.length === 2) return `${bits[0]} or ${bits[1]}`;
  if (bits.length === 1) return bits[0];
  return 'reach us using the contact details on this page';
}

function buildPrivacyFooterEmail(email) {
  if (!email) return '';
  return ` · <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`;
}

function buildNotFoundCall(phone) {
  if (!phone.display || !phone.href) return '';
  return `Or call us directly at <a href="${escapeHtml(phone.href)}">${escapeHtml(phone.display)}</a> · `;
}

function buildPhoneMethod(phone) {
  if (!phone.display || !phone.href) return '';
  return `
        <a class="cmethod" href="${escapeHtml(phone.href)}">
          <span class="cmethod-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0 1 22 16.92z"/></svg></span>
          <span><span class="k">Call</span><span class="v">${escapeHtml(phone.display)}</span></span>
        </a>`;
}

function buildEmailMethod(email) {
  if (!email) return '';
  return `
        <a class="cmethod" href="mailto:${escapeHtml(email)}">
          <span class="cmethod-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg></span>
          <span><span class="k">Email</span><span class="v">${escapeHtml(email)}</span></span>
        </a>`;
}

function buildGbpBlock(url) {
  const safe = trim(url);
  if (!safe) return '';
  return `
        <a class="cmethod" href="${escapeHtml(safe)}" rel="noopener noreferrer" target="_blank">
          <span class="cmethod-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></span>
          <span><span class="k">Google Business</span><span class="v">View listing</span></span>
        </a>`;
}

function buildBriefCallButton(phone) {
  if (!phone.display || !phone.href) return '';
  return `<a href="${escapeHtml(phone.href)}" class="btn btn-outline btn-sm">Call ${escapeHtml(phone.display)}</a>`;
}

function buildDirectContactBlurb(addressHtml, phone, email) {
  const lines = [];
  if (addressHtml) {
    lines.push(`<p style="margin-bottom:.8rem;">${addressHtml}<br>Working nationwide</p>`);
  } else {
    lines.push(`<p style="margin-bottom:.8rem;">Working nationwide</p>`);
  }
  const links = [];
  if (phone.display && phone.href) {
    links.push(
      `<a href="${escapeHtml(phone.href)}" style="color:var(--brand-peach);font-weight:600;">${escapeHtml(phone.display)}</a>`,
    );
  }
  if (email) {
    links.push(
      `<a href="mailto:${escapeHtml(email)}" style="color:var(--fg-muted);">${escapeHtml(email)}</a>`,
    );
  }
  if (links.length) lines.push(`<p>${links.join('<br>\n        ')}</p>`);
  return lines.join('\n        ');
}

function buildAwardsBlock(awards) {
  if (!awards.length) return '';
  const items = awards
    .map((a) => {
      const title = escapeHtml(trim(a.title));
      if (!title) return '';
      const meta = [trim(a.issuer), trim(a.date)].filter(Boolean).map(escapeHtml);
      const metaHtml = meta.length
        ? `<span class="bp-meta">${meta.join(' · ')}</span>`
        : '';
      const body = a.url
        ? `<a href="${escapeHtml(trim(a.url))}" rel="noopener noreferrer" target="_blank">${title}</a>${metaHtml}`
        : `<span>${title}</span>${metaHtml}`;
      return `<li>${body}</li>`;
    })
    .filter(Boolean)
    .join('');
  if (!items) return '';
  return `
<section class="section alt" id="awards" data-bp-section="awards">
  <div class="wrap">
    <div class="sec-head reveal">
      <div>
        <div class="eyebrow">Recognition</div>
        <h2>Awards &amp; press.</h2>
      </div>
      <p class="lede">Published only when the owner confirms the listing.</p>
    </div>
    <ul class="bp-list reveal">${items}</ul>
  </div>
</section>`;
}

function buildReviewsBlock(reviews) {
  if (!reviews.length) return '';
  const cards = reviews
    .map((r) => {
      const quote = escapeHtml(trim(r.quote));
      const author = escapeHtml(trim(r.author));
      if (!quote || !author) return '';
      const source = trim(r.source);
      const byline = source
        ? `${author}<span class="bp-meta"> · ${escapeHtml(source)}</span>`
        : author;
      return `<blockquote class="bp-review reveal"><p>${quote}</p><footer>${byline}</footer></blockquote>`;
    })
    .filter(Boolean)
    .join('');
  if (!cards) return '';
  return `
<section class="section" id="reviews" data-bp-section="reviews">
  <div class="wrap">
    <div class="sec-head reveal">
      <div>
        <div class="eyebrow">Client voices</div>
        <h2>Permissioned reviews.</h2>
      </div>
      <p class="lede">Only quotes the client has cleared for publication.</p>
    </div>
    <div class="bp-reviews">${cards}</div>
  </div>
</section>`;
}

function buildClientsBlock(clients) {
  if (!clients.length) return '';
  const items = clients
    .map((c) => {
      const name = escapeHtml(trim(c.name));
      if (!name) return '';
      if (c.url) {
        return `<li><a href="${escapeHtml(trim(c.url))}" rel="noopener noreferrer" target="_blank">${name}</a></li>`;
      }
      return `<li>${name}</li>`;
    })
    .filter(Boolean)
    .join('');
  if (!items) return '';
  return `
<section class="section alt" id="clients" data-bp-section="clients">
  <div class="wrap">
    <div class="sec-head reveal">
      <div>
        <div class="eyebrow">Selected clients</div>
        <h2>Teams we have built for.</h2>
      </div>
      <p class="lede">Names appear only with publishing permission.</p>
    </div>
    <ul class="bp-list reveal">${items}</ul>
  </div>
</section>`;
}

function buildMinimalProofStyles() {
  // Injected once into index when any proof block may appear later; keeps empty pages clean.
  return `<style id="bp-proof-styles">
.bp-list{list-style:none;margin:0;padding:0;display:grid;gap:.9rem;max-width:52rem}
.bp-list li{font-size:1.05rem;color:var(--fg-body);padding:.85rem 0;border-bottom:1px solid var(--line)}
.bp-list a{color:var(--accent-ink);text-decoration:none;font-weight:600}
.bp-list a:hover{text-decoration:underline}
.bp-meta{display:inline;margin-left:.45rem;color:var(--fg-muted);font-size:.92rem;font-weight:500}
.bp-reviews{display:grid;gap:1.4rem;max-width:52rem}
.bp-review{margin:0;padding:1.4rem 1.5rem;border-left:3px solid var(--brand-orange);background:var(--bg-alt)}
.bp-review p{margin:0 0 .9rem;font-size:1.08rem;line-height:1.65;color:var(--fg)}
.bp-review footer{font-size:.9rem;color:var(--fg-muted);font-family:var(--display)}
</style>`;
}

function updateJsonLd(html, profile, phone, reviews, awards) {
  const scriptRe =
    /(<script type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/i;
  const match = html.match(scriptRe);
  if (!match) return { html, updated: false };

  let data;
  try {
    data = JSON.parse(match[2]);
  } catch {
    fail('Could not parse existing JSON-LD block in index.html');
  }

  const graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];
  const org =
    graph.find(
      (node) =>
        node &&
        (node['@id'] === ORG_ID ||
          node['@type'] === 'ProfessionalService' ||
          node['@type'] === 'LocalBusiness' ||
          (Array.isArray(node['@type']) &&
            (node['@type'].includes('ProfessionalService') ||
              node['@type'].includes('LocalBusiness')))),
    ) || null;

  if (!org) fail('JSON-LD is missing a LocalBusiness / ProfessionalService node');

  const legalName = trim(profile.legalName) || 'Capitol CoDesign';
  org.name = legalName;
  org['@id'] = ORG_ID;
  org.url = SITE_URL;

  if (phone.display) {
    if (phone.digits.length === 11 && phone.digits.startsWith('1')) {
      const d = phone.digits;
      org.telephone = `+${d[0]}-${d.slice(1, 4)}-${d.slice(4, 7)}-${d.slice(7)}`;
    } else {
      org.telephone = phone.display;
    }
  } else delete org.telephone;

  const email = trim(profile.email);
  if (email) org.email = email;
  else delete org.email;

  const addr = postalAddressSchema(profile.streetAddress);
  if (addr) org.address = addr;
  else delete org.address;

  const area = trim(profile.serviceArea);
  if (area) org.areaServed = area;
  else delete org.areaServed;

  const gbp = trim(profile.googleBusinessProfileUrl);
  const sameAs = [];
  if (gbp) sameAs.push(gbp);
  // Optional profile.sameAs: only real URLs for THIS entity (LinkedIn, etc.). Never invent.
  if (Array.isArray(profile.sameAs)) {
    for (const entry of profile.sameAs) {
      const url = trim(entry);
      if (url && !sameAs.includes(url)) sameAs.push(url);
    }
  }
  if (sameAs.length) org.sameAs = sameAs;
  else delete org.sameAs;

  const awardTitles = awards
    .map((a) => {
      const title = trim(a.title);
      const issuer = trim(a.issuer);
      if (!title) return '';
      return issuer ? `${title} (${issuer})` : title;
    })
    .filter(Boolean);
  if (awardTitles.length) org.award = awardTitles.length === 1 ? awardTitles[0] : awardTitles;
  else delete org.award;

  // Drop prior injected review / award CreativeWork nodes, then re-add.
  const cleaned = graph.filter((node) => {
    if (!node || !node['@id']) return true;
    const id = String(node['@id']);
    return !id.includes('#review-') && !id.includes('#award-');
  });

  for (const r of reviews) {
    const quote = trim(r.quote);
    const author = trim(r.author);
    if (!quote || !author) continue;
    const node = {
      '@type': 'Review',
      '@id': `${SITE_URL}/#review-${trim(r.id) || encodeURIComponent(author)}`,
      itemReviewed: { '@id': ORG_ID },
      reviewBody: quote,
      author: { '@type': 'Person', name: author },
    };
    const source = trim(r.source);
    if (source) node.publisher = { '@type': 'Organization', name: source };
    cleaned.push(node);
  }

  for (const a of awards) {
    const title = trim(a.title);
    if (!title) continue;
    const node = {
      '@type': 'CreativeWork',
      '@id': `${SITE_URL}/#award-${trim(a.id) || encodeURIComponent(title)}`,
      name: title,
      about: { '@id': ORG_ID },
    };
    const issuer = trim(a.issuer);
    if (issuer) node.author = { '@type': 'Organization', name: issuer };
    const url = trim(a.url);
    if (url) node.url = url;
    const date = trim(a.date);
    if (date) node.datePublished = date;
    cleaned.push(node);
  }

  data['@context'] = data['@context'] || 'https://schema.org';
  data['@graph'] = cleaned;

  // Escape `<` so a review quote cannot close the JSON-LD script element.
  const pretty = JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
  // Function replacer required: string replace treats `$` specially and would
  // corrupt JSON values like priceRange "$$$".
  const next = html.replace(scriptRe, () => `${match[1]}\n${pretty}\n${match[3]}`);
  return { html: next, updated: true };
}

function applySlots(html, slots) {
  const present = [];
  const absent = [];
  let out = html;
  for (const [name, inner] of Object.entries(slots)) {
    const result = fillSlot(out, name, inner);
    out = result.html;
    if (result.missing) absent.push(name);
    else present.push(name);
  }
  return { html: out, present, absent };
}

function requireSlots(html, names) {
  return names.filter((name) => !slotRegex(name).test(html));
}

function syncFile(fileName, profile, derived) {
  const path = join(ROOT, fileName);
  if (!existsSync(path)) {
    console.warn(`[sync-business-profile] skip missing ${fileName}`);
    return false;
  }

  let html = readFileSync(path, 'utf8');
  const { phone, email, addressLine, addressHtml, awards, reviews, clients, gbp } =
    derived;

  const slots = {
    'phone-display': escapeHtml(phone.display),
    'phone-tel': escapeHtml(phone.href),
    'email-display': escapeHtml(email),
    'email-mailto': email ? `mailto:${escapeHtml(email)}` : '',
    'address-line': escapeHtml(addressLine),
    'address-html': addressHtml,
    'footer-nap': buildFooterNap(addressLine, phone.display),
    'privacy-contact': buildPrivacyContact(email, phone, addressLine),
    'privacy-request': buildPrivacyRequest(email, phone),
    'privacy-footer-email': buildPrivacyFooterEmail(email),
    'notfound-call': buildNotFoundCall(phone),
    'brief-call': buildBriefCallButton(phone),
    'direct-contact': buildDirectContactBlurb(addressHtml, phone, email),
    'phone-method': buildPhoneMethod(phone),
    'email-method': buildEmailMethod(email),
    'gbp-block': buildGbpBlock(gbp),
    'awards-block': buildAwardsBlock(awards),
    'reviews-block': buildReviewsBlock(reviews),
    'clients-block': buildClientsBlock(clients),
    'proof-styles': buildMinimalProofStyles(),
  };

  const requiredByFile = {
    'index.html': [
      'footer-nap',
      'phone-method',
      'email-method',
      'gbp-block',
      'awards-block',
      'reviews-block',
      'clients-block',
      'proof-styles',
    ],
    'privacy.html': ['privacy-contact', 'privacy-request', 'privacy-footer-email'],
    'project-brief.html': ['brief-call', 'direct-contact', 'footer-nap'],
    '404.html': ['notfound-call'],
  };

  const required = requiredByFile[fileName] || [];
  const missingRequired = requireSlots(html, required);
  if (missingRequired.length) {
    fail(
      `${fileName} missing bp slots: ${missingRequired.join(', ')}. Add <!--bp:name-->…<!--/bp:name--> markers.`,
    );
  }

  // Only fill slots that exist in this file.
  const applicable = Object.fromEntries(
    Object.entries(slots).filter(([name]) => slotRegex(name).test(html)),
  );
  let { html: next } = applySlots(html, applicable);

  if (fileName === 'index.html') {
    const ld = updateJsonLd(next, profile, phone, reviews, awards);
    next = ld.html;
    if (!ld.updated) fail(`${fileName} missing JSON-LD LocalBusiness block`);
  }

  if (next !== html) {
    writeFileSync(path, next, 'utf8');
    console.log(`[sync-business-profile] updated ${fileName}`);
    return true;
  }
  console.log(`[sync-business-profile] unchanged ${fileName}`);
  return false;
}

function main() {
  const profile = loadProfile();
  const phone = phoneParts(profile.phone);
  const email = trim(profile.email);
  const addressLine = formatAddressLine(profile.streetAddress);
  const addressHtml = formatAddressMultiline(profile.streetAddress);
  const awards = Array.isArray(profile.awards) ? profile.awards.filter((a) => trim(a?.title)) : [];
  const reviews = permissioned(profile.reviews);
  const clients = permissioned(profile.clients);
  const gbp = trim(profile.googleBusinessProfileUrl);

  // Soft fallbacks: never bake empty phone/email into required display slots when seed has values.
  if (!phone.display && !email) {
    console.warn('[sync-business-profile] warning: profile has neither phone nor email');
  }

  const derived = {
    phone,
    email,
    addressLine,
    addressHtml,
    awards,
    reviews,
    clients,
    gbp,
  };

  let changed = 0;
  for (const file of HTML_FILES) {
    if (syncFile(file, profile, derived)) changed += 1;
  }

  console.log(
    `[sync-business-profile] done · profile v${profile.version} · ${changed} file(s) changed · permissioned reviews=${reviews.length} clients=${clients.length} awards=${awards.length}`,
  );
}

main();
