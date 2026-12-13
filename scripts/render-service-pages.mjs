#!/usr/bin/env node
/**
 * Render crawlable service landing pages from shared content (no fabricated claims).
 * Source copy is drawn from existing homepage service / industry / FAQ language.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'services');

const SITE = 'https://capitolcodesign.com';
const OG = `${SITE}/assets/og-default.png`;

const PAGES = [
  {
    slug: 'web-design-sacramento',
    title: 'Sacramento Web Design & Development | Capitol CoDesign',
    description:
      'Custom, fast, accessible Sacramento websites built to convert—not templates with a logo dropped in. WCAG 2.1 AA, performance-minded builds.',
    h1: 'Sacramento web design that earns its keep.',
    eyebrow: 'Web Design & Development',
    lede:
      'Custom, fast, accessible sites built to convert—not templates with your logo dropped in. Capitol CoDesign is a Sacramento digital agency shipping hand-coded HTML5 / ESNext / Node builds for Northern California and nationwide remote clients.',
    serviceName: 'Sacramento Web Design & Development',
    serviceType: 'WebDesign',
    sections: [
      {
        h2: 'What you get',
        html: `<ul class="checklist">
<li><strong>Conversion-focused design</strong> — layouts and copy hierarchy aimed at inquiries, not decoration.</li>
<li><strong>Core Web Vitals–minded performance</strong> — lean markup and measured budgets after launch (not unverified score promises).</li>
<li><strong>WordPress, headless, or static</strong> — chosen for the job, not for a preferred stack pitch.</li>
<li><strong>Accessibility to WCAG 2.1 AA</strong> — usable for more visitors and lower compliance risk.</li>
</ul>
<p>We would rather be excellent at a short list than adequate at a long one. Web sits alongside practical AI automation and answer-engine optimization when the engagement needs them.</p>`,
      },
      {
        h2: 'How engagements work',
        html: `<p>Four steps from kickoff to launch: intake &amp; technical audit, architecture &amp; fixed scope, build &amp; system integration, then launch with 100% hand-off. You receive a binding fixed-scope proposal after a focused 45-minute discovery session—no surprise fees, and you own the code and accounts.</p>`,
      },
    ],
    faqs: [
      {
        q: 'How much does custom web design cost in Sacramento?',
        a: 'Custom web development projects at Capitol CoDesign are delivered under binding, fixed-scope proposals with no surprise fees, written after a focused 45-minute discovery audit. Clients receive full ownership of code, assets, and accounts.',
      },
      {
        q: 'Do you only build WordPress sites?',
        a: 'No. We build WordPress, headless, or static sites depending on what the project needs—always with conversion, accessibility, and performance in mind.',
      },
      {
        q: 'Who owns the website after launch?',
        a: 'You own 100% of your source code, website content, domain names, analytics, and ad accounts. We never lock you into a proprietary platform.',
      },
    ],
  },
  {
    slug: 'ai-automation',
    title: 'AI Automation & Workflow Agents | Capitol CoDesign',
    description:
      'Practical AI automation for Sacramento businesses: intake, scheduling, document drafting, and internal workflow agents measured on hours saved.',
    h1: 'AI that removes work—not AI that gets a press release.',
    eyebrow: 'AI Integration & Automation',
    lede:
      'Most small businesses do not need a bespoke model. They need specific tasks to stop eating a person’s week. We audit first, build second, and only where the math holds up.',
    serviceName: 'AI Integration & Automation',
    serviceType: 'Service',
    sections: [
      {
        h2: 'What we automate',
        html: `<ul class="checklist">
<li><strong>Customer-facing assistants and chat</strong> — answer questions, qualify leads, book appointments, escalate the hard cases to a human.</li>
<li><strong>Document and intake automation</strong> — quoting, screening, follow-up without copy-paste busywork.</li>
<li><strong>Internal workflow agents</strong> — connect HubSpot, Salesforce, Zapier, Google Workspace, Resend, and custom APIs.</li>
<li><strong>Model selection and cost control</strong> — practical tooling, not decorative chatbots.</li>
</ul>
<p>Start with an <a href="/project-brief">AI project brief</a> if you want a scoped starting point before a full engagement.</p>`,
      },
      {
        h2: 'Legal AI as a service line',
        html: `<p>For law firms and professional services, we pair high-trust web builds with AI client intake—qualifying questions answered automatically and appointment booking handled without staff babysitting every form. That work lives under the Capitol CoDesign agency brand as a <a href="/services/legal-ai">legal AI service line</a>. It is tooling and operations automation—not legal advice and not a separate product brand.</p>`,
      },
    ],
    faqs: [
      {
        q: 'Can AI automations integrate with my existing CRM?',
        a: 'Yes. Custom agents and workflow engines connect to tools you already use—including HubSpot, Salesforce, Zapier, Google Workspace, Resend, and custom APIs—to automate intake, scheduling, and support.',
      },
      {
        q: 'Do I need a custom model?',
        a: 'Usually not. Most engagements wire proven models into your real workflows after an AI strategy &amp; readiness audit with honest cost and payback estimates.',
      },
      {
        q: 'How do you measure success?',
        a: 'On hours saved and work removed—not vanity chatbot demos. Scope is fixed after discovery so pricing stays binding.',
      },
    ],
  },
  {
    slug: 'answer-engine-optimization',
    title: 'Answer-Engine Optimization (AEO) | Capitol CoDesign',
    description:
      'Answer-Engine Optimization for Sacramento businesses: JSON-LD, answer-first content, and entity markup so AI assistants can cite you accurately.',
    h1: 'Show up when people ask AI—not only when they Google.',
    eyebrow: 'Answer-Engine Optimization',
    lede:
      'Answer-Engine Optimization (AEO) formats your website content and data with structured JSON-LD, concise direct-answer blocks, and high-density entity markup so RAG systems can identify, verify, and cite your business.',
    serviceName: 'Answer-Engine Optimization (AEO)',
    serviceType: 'Service',
    sections: [
      {
        h2: 'What AEO includes',
        html: `<ul class="checklist">
<li><strong>Technical SEO and local visibility</strong> — crawlable URLs, honest robots intent, and Sacramento / Northern California geo signals.</li>
<li><strong>Answer-engine optimization</strong> — FAQ + matching FAQPage schema, fact sheets, and clean entity names.</li>
<li><strong>Google and Bing campaigns</strong> — when paid acquisition is in scope for the engagement.</li>
<li><strong>Conversion tracking and reporting</strong> — reporting you can act on, in plain language.</li>
</ul>
<p>AEO is part of how Capitol CoDesign helps Sacramento businesses get found by people searching—and by the AI assistants they now ask instead. Edge bot policy (Cloudflare allow/block lists) is configured by the site owner; we structure pages so retrieval works when crawlers are allowed.</p>`,
      },
      {
        h2: 'Replacing stale “local SEO” URLs',
        html: `<p>Older WordPress paths such as <code>/local-seo/</code> no longer host content. This page is the current home for search + answer-engine work under the agency site. Current NAP: Sacramento, California · 916-616-8102 · agency@capitolcodesign.com.</p>`,
      },
    ],
    faqs: [
      {
        q: 'How does AEO prepare my business for ChatGPT, Claude, and Perplexity?',
        a: 'AEO formats content with structured JSON-LD, concise direct answers, and entity markup so when people ask conversational queries, retrieval systems can cite your business without inventing facts.',
      },
      {
        q: 'Is AEO the same as traditional SEO?',
        a: 'It overlaps with technical and content SEO, but emphasizes answer-first copy, FAQ alignment with schema, and crawlable service URLs—not only keyword rankings.',
      },
      {
        q: 'Do you guarantee AI citations?',
        a: 'No. We structure and publish accurate entity data and answer blocks. Citation decisions belong to each assistant and depend on crawler access policies outside any single page.',
      },
    ],
  },
  {
    slug: 'legal-ai',
    title: 'Legal AI for Law Firms | Capitol CoDesign',
    description:
      'Legal AI as a Capitol CoDesign service line: qualifying intake, appointment booking, and firm workflow automation. Not legal advice—agency tooling for Sacramento and remote firms.',
    h1: 'Legal AI as an agency service line—not a second brand.',
    eyebrow: 'Legal AI',
    lede:
      'High-trust web builds paired with AI client intake for professional services and law firms. Qualifying questions answered automatically, appointment booking handled without drowning staff—under the Capitol CoDesign Sacramento agency brand.',
    serviceName: 'Legal AI (Law Firm Intake & Automation)',
    serviceType: 'Service',
    sections: [
      {
        h2: 'What this service line covers',
        html: `<ul class="checklist">
<li><strong>Automated qualifying intake</strong> — screen and route inquiries before they hit attorney calendars.</li>
<li><strong>Appointment booking</strong> — reduce back-and-forth for consultations.</li>
<li><strong>AEO for local high-intent search</strong> — structured visibility for firm entity data.</li>
<li><strong>Integrations</strong> — Clio, PracticePanther, and related firm tooling when in scope; Resend for verified delivery.</li>
</ul>
<p><strong>Important:</strong> Capitol CoDesign does not provide legal advice and is not a law firm. Legal AI work here means software and automation that supports firm operations.</p>`,
      },
      {
        h2: 'Why it lives on this site',
        html: `<p>Portfolio strategy keeps one public story on capitolcodesign.com: a Sacramento digital agency with legal AI as a service line. There is no separate legal-AI product homepage competing with the agency narrative. Related web and automation pages: <a href="/services/web-design-sacramento">web design</a> and <a href="/services/ai-automation">AI automation</a>.</p>`,
      },
    ],
    faqs: [
      {
        q: 'Is Capitol CoDesign a law firm?',
        a: 'No. We are a Sacramento digital agency. Legal AI is a service line for law-firm websites, intake, and workflow automation—not attorney services or legal advice.',
      },
      {
        q: 'What systems can you connect?',
        a: 'Engagements commonly involve firm practice tools (for example Clio or PracticePanther when in scope), secure form delivery via Resend, and structured schema for firm entity pages.',
      },
      {
        q: 'How is pricing handled?',
        a: 'Fixed-scope proposals after a focused discovery audit—same agency model as our web and AI automation work. You own the code and accounts at hand-off.',
      },
    ],
  },
];

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function jsonLd(page) {
  const url = `${SITE}/services/${page.slug}`;
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE}/#services` },
          { '@type': 'ListItem', position: 3, name: page.serviceName, item: url },
        ],
      },
      {
        '@type': 'Service',
        '@id': `${url}#service`,
        name: page.serviceName,
        description: page.description,
        url,
        provider: { '@id': `${SITE}/#organization` },
        areaServed: {
          '@type': 'AdministrativeArea',
          name: 'Sacramento / Northern California',
        },
        serviceType: page.serviceType,
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: page.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };
  return JSON.stringify(graph, null, 2).replace(/</g, '\\u003c');
}

function relatedLinks(currentSlug) {
  return PAGES.filter((p) => p.slug !== currentSlug)
    .map(
      (p) =>
        `<a href="/services/${p.slug}">${esc(p.serviceName)}<span>${esc(p.eyebrow)}</span></a>`,
    )
    .join('\n');
}

function render(page) {
  const url = `${SITE}/services/${page.slug}`;
  const faqHtml2 = page.faqs
    .map(
      (f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}>
<summary>${esc(f.q)}</summary>
<div class="faq-ans"><p>${esc(f.a)}</p></div>
</details>`,
    )
    .join('\n');

  const sections = page.sections
    .map((s) => `<h2>${esc(s.h2)}</h2>\n${s.html}`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#16283f">
<meta name="geo.region" content="US-CA">
<meta name="geo.placename" content="Sacramento">
<link rel="icon" href="/assets/logo.png">
<link rel="apple-touch-icon" href="/assets/logo.png">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:image" content="${OG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${OG}">
<script type="application/ld+json">
${jsonLd(page)}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&amp;family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/service-page.css">
<script src="/assets/js/clarity-consent.js" defer></script>
</head>
<body>
<a class="btn btn-ghost" href="#main" style="position:absolute;left:-9999px;top:auto">Skip to content</a>
<header class="site-header">
  <div class="inner">
    <a class="brand" href="/">
      <img src="/assets/logo.png" alt="" width="42" height="32" decoding="async">
      <span class="brand-name">Capitol CoDesign</span>
    </a>
    <div class="header-actions">
      <a class="btn btn-ghost" href="/#services">All services</a>
      <a class="btn btn-primary" href="/#quote">Get a quote</a>
      <button type="button" class="theme-btn" id="themeToggle" aria-label="Toggle color theme">◐</button>
    </div>
  </div>
</header>

<section class="hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><a href="/">Home</a></li>
        <li><a href="/#services">Services</a></li>
        <li aria-current="page">${esc(page.serviceName)}</li>
      </ol>
    </nav>
    <p class="eyebrow">${esc(page.eyebrow)}</p>
    <h1 id="main">${esc(page.h1)}</h1>
    <p class="lede">${esc(page.lede)}</p>
    <div class="hero-cta">
      <a class="btn btn-primary" href="/#quote">Request a fixed-scope quote</a>
      <a class="btn btn-ghost" href="/project-brief">AI project brief</a>
    </div>
  </div>
</section>

<main class="content">
  <div class="wrap">
    ${sections}
    <h2>Questions</h2>
    <div class="faq-grid">
${faqHtml2}
    </div>
    <h2>Related services</h2>
    <div class="related">
${relatedLinks(page.slug)}
    </div>
  </div>
</main>

<footer class="site-footer">
  <div class="inner">
    <div>
      <p style="margin:0 0 .5rem;color:#fff;font-family:var(--display);font-weight:600">Capitol CoDesign</p>
      <p style="margin:0;font-size:.9rem"><!--bp:footer-nap-->Sacramento, California · 916-616-8102<!--/bp:footer-nap--></p>
    </div>
    <nav aria-label="Footer">
      <a href="/services/web-design-sacramento">Web design</a>
      <a href="/services/ai-automation">AI automation</a>
      <a href="/services/answer-engine-optimization">AEO</a>
      <a href="/services/legal-ai">Legal AI</a>
      <a href="/privacy">Privacy</a>
    </nav>
  </div>
  <div class="wrap-wide" style="margin-top:1.75rem;padding-top:1.25rem;border-top:1px solid rgba(255,255,255,.13)">
    <p style="margin:0 0 .65rem;color:#fff;font-family:var(--display);font-weight:600;font-size:.9rem">Related studios</p>
    <p style="margin:0 0 .85rem;font-size:.88rem;max-width:60ch">Sister regional studios (not the same company):
      <a href="https://grandstranddigital.com/" rel="noopener noreferrer">Grand Strand Digital</a> ·
      <a href="https://techpalmbeaches.com/" rel="noopener noreferrer">Tech Palm Beaches</a> ·
      <a href="https://webpalmbeaches.com/" rel="noopener noreferrer">Web Palm Beaches</a>
    </p>
  </div>
</footer>
<script src="/assets/js/analytics-config.js" defer></script>
<script src="/assets/js/analytics-events.js" defer></script>
<script>
(function(){
  var root=document.documentElement;
  var key='cc-theme';
  try{var saved=localStorage.getItem(key);if(saved)root.setAttribute('data-theme',saved);}catch(e){}
  var btn=document.getElementById('themeToggle');
  if(btn)btn.addEventListener('click',function(){
    var next=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',next);
    try{localStorage.setItem(key,next);}catch(e){}
  });
})();
</script>
</body>
</html>
`;
}

mkdirSync(OUT, { recursive: true });
for (const page of PAGES) {
  const path = join(OUT, `${page.slug}.html`);
  writeFileSync(path, render(page), 'utf8');
  console.log(`[render-service-pages] wrote services/${page.slug}.html`);
}
