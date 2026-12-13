(function(){
  'use strict';
  var root = document.documentElement;
  var pageLoadTime = Date.now();

  /* ---- Theme: saved choice > system preference > dark ---- */
  var saved = null;
  try{ saved = localStorage.getItem('cc-theme'); }catch(e){}
  var system = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  setTheme(saved || system, false);

  function setTheme(t, persist){
    root.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if(meta) meta.setAttribute('content', t === 'light' ? '#ffffff' : '#16283f');
    var btn = document.getElementById('themeBtn');
    if(btn) btn.setAttribute('aria-label','Switch to ' + (t === 'light' ? 'dark' : 'light') + ' theme');
    if(persist){ try{ localStorage.setItem('cc-theme', t); }catch(e){} }
  }
  document.getElementById('themeBtn').addEventListener('click', function(){
    setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true);
  });

  /* ---- Sticky nav ---- */
  var nav = document.getElementById('nav');
  var onScroll = function(){ nav.classList.toggle('scrolled', window.scrollY > 24); };
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  /* ---- Mobile menu ---- */
  var toggle = document.getElementById('navToggle');
  toggle.addEventListener('click', function(){
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  document.querySelectorAll('#navLinks a').forEach(function(a){
    a.addEventListener('click', function(){
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded','false');
    });
  });

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Scroll progress rule ---- */
  var bar = document.getElementById('progress');
  if(bar && !reduced){
    var ticking = false;
    var paint = function(){
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(window.scrollY / h, 1) : 0) + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function(){
      if(!ticking){ ticking = true; requestAnimationFrame(paint); }
    }, {passive:true});
    paint();
  }

  /* ---- Scroll reveal ---- */
  var items = document.querySelectorAll('.reveal, .path');
  if('IntersectionObserver' in window && !reduced){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, {threshold:0.12, rootMargin:'0px 0px -40px 0px'});
    items.forEach(function(el){ io.observe(el); });
  } else {
    items.forEach(function(el){ el.classList.add('in'); });
  }

  /* ---- Hero stats count up ----
     Only the purely numeric parts animate. "916" is a phone prefix and
     "100%" tops out at a fixed value, so both are handled by parsing the
     digits out and restoring the original prefix/suffix on completion. */
  if(!reduced && 'IntersectionObserver' in window){
    var statObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(!e.isIntersecting) return;
        statObserver.unobserve(e.target);
        var el = e.target, full = el.textContent.trim();
        var m = full.match(/^(\D*)(\d+)(\D*)$/);
        if(!m) return;
        var pre = m[1], target = parseInt(m[2], 10), post = m[3];
        var dur = 1100, t0 = null;
        var tick = function(ts){
          if(t0 === null) t0 = ts;
          var p = Math.min((ts - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = pre + Math.round(target * eased) + post;
          if(p < 1) requestAnimationFrame(tick);
          else el.textContent = full;
        };
        requestAnimationFrame(tick);
      });
    }, {threshold:0.6});
    document.querySelectorAll('.hero-stat .n').forEach(function(el){ statObserver.observe(el); });
  }

  document.getElementById('yr').textContent = new Date().getFullYear();

  /* ---- Resend Email Integration ---- */
  var quoteForm = document.getElementById('quoteForm');
  if (quoteForm) {
    quoteForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var btn = quoteForm.querySelector('button[type="submit"]');
      var originalBtnText = btn.innerHTML;

      var name = document.getElementById('qName').value.trim();
      var email = document.getElementById('qEmail').value.trim();
      var company = document.getElementById('qCompany').value.trim();
      var budget = document.getElementById('qBudget').value;
      var details = document.getElementById('qDetails').value.trim();

      var services = [];
      quoteForm.querySelectorAll('input[name="services"]:checked').forEach(function(cb) {
        services.push(cb.value);
      });

      if (!name || !email) {
        alert('Please fill in your name and email address.');
        return;
      }

      btn.disabled = true;
      btn.innerHTML = 'Sending...';

      var websiteUrl = document.getElementById('qUrl') ? document.getElementById('qUrl').value.trim() : '';
      var existingTools = document.getElementById('qCrm') ? document.getElementById('qCrm').value.trim() : '';
      var hpWebsite = document.getElementById('qWebsite') ? document.getElementById('qWebsite').value : '';
      var duration = Date.now() - pageLoadTime;
      var cfTurnstileResponse = quoteForm.querySelector('[name="cf-turnstile-response"]') ? quoteForm.querySelector('[name="cf-turnstile-response"]').value : '';

      fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'quote',
          name: name,
          email: email,
          company: company,
          budget: budget,
          services: services,
          websiteUrl: websiteUrl,
          existingTools: existingTools,
          details: details,
          hpWebsite: hpWebsite,
          duration: duration,
          cfTurnstileResponse: cfTurnstileResponse
        })
      })
      .then(function(res) { return res.json(); })
      .then(function(data) {
        if (data.error) {
          throw new Error(data.error);
        }
        quoteForm.innerHTML = '<div style="padding: 2.5rem; text-align: center; background: rgba(255,255,255,.05); border-radius: var(--radius); border: 1.5px solid var(--brand-orange);">' +
          '<h3 style="font-size: 1.8rem; color: #fff; margin-bottom: 1rem;">Thank you, ' + escapeHtml(name) + '!</h3>' +
          '<p style="color: var(--fg-body); font-size: 1.1rem; line-height: 1.6;">Your project quote request has been sent successfully. We sent a confirmation email to <strong>' + escapeHtml(email) + '</strong>.</p>' +
          '<p style="color: var(--accent-ink); font-size: 0.95rem; margin-top: 1.2rem;">A senior principal will review your inquiry and reply within 1 business day.</p>' +
          '</div>';
        if (window.CCTrack && typeof window.CCTrack.trackEvent === 'function') {
          window.CCTrack.trackEvent('generate_lead', { form: 'quote' });
        }
      })
      .catch(function(err) {
        console.error('Submission error:', err);
        btn.disabled = false;
        btn.innerHTML = originalBtnText;
        alert('Submission error: ' + (err.message || 'Unable to send') + '\n\nIf this persists, please email agency@capitolcodesign.com or call 916-616-8102.');
      });

      // Reset Turnstile token for retry safety
      setTimeout(function() {
        if (window.turnstile) { try { turnstile.reset('#quoteTurnstile'); } catch(e){} }
      }, 0);
    });
  }

  // 🧮 Interactive ROI Calculator Logic
  var hoursRange = document.getElementById('hoursRange');
  var rateRange = document.getElementById('rateRange');
  var hoursVal = document.getElementById('hoursVal');
  var rateVal = document.getElementById('rateVal');
  var outHours = document.getElementById('outHours');
  var outSavings = document.getElementById('outSavings');

  function updateROI() {
    if (!hoursRange || !rateRange) return;
    var hrs = parseInt(hoursRange.value, 10);
    var rate = parseInt(rateRange.value, 10);

    hoursVal.textContent = hrs + ' hrs/wk';
    rateVal.textContent = '$' + rate + '/hr';

    var annualHoursSaved = Math.round(hrs * 52 * 0.70); // 70% automation efficiency
    var annualSavings = Math.round(annualHoursSaved * rate);

    outHours.textContent = annualHoursSaved.toLocaleString() + ' hrs';
    outSavings.textContent = '$' + annualSavings.toLocaleString();
  }

  if (hoursRange && rateRange) {
    hoursRange.addEventListener('input', updateROI);
    rateRange.addEventListener('input', updateROI);
    updateROI();
  }

  // 🎯 Interactive Helper Fields in Quote Form
  var qfHelper = document.getElementById('qfHelper');
  var hUrlField = document.getElementById('hUrlField');
  var hCrmField = document.getElementById('hCrmField');

  if (quoteForm && qfHelper) {
    quoteForm.addEventListener('change', function(e) {
      if (e.target.name === 'services') {
        var checkedServices = Array.from(quoteForm.querySelectorAll('input[name="services"]:checked')).map(function(cb) { return cb.value; });
        var hasWeb = checkedServices.includes('Web Design') || checkedServices.includes('E-Commerce') || checkedServices.includes('SEO');
        var hasAi = checkedServices.includes('AI Integration') || checkedServices.includes('AI Automation');

        if (hasWeb || hasAi) {
          qfHelper.classList.add('active');
        } else {
          qfHelper.classList.remove('active');
        }

        if (hUrlField) hUrlField.style.display = hasWeb ? 'block' : 'none';
        if (hCrmField) hCrmField.style.display = hasAi ? 'block' : 'none';
      }
    });
  }

  var newsForm = document.getElementById('newsForm');
  if (newsForm) {
    newsForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var input = document.getElementById('newsEmail');
      var email = input.value.trim();
      var btn = newsForm.querySelector('button[type="submit"]');

      if (!email) return;

      btn.disabled = true;

      var nHpWebsite = document.getElementById('nWebsite') ? document.getElementById('nWebsite').value : '';
      var duration = Date.now() - pageLoadTime;
      var cfTurnstileResponse = newsForm.querySelector('[name="cf-turnstile-response"]') ? newsForm.querySelector('[name="cf-turnstile-response"]').value : '';

      fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'newsletter',
          email: email,
          hpWebsite: nHpWebsite,
          duration: duration,
          cfTurnstileResponse: cfTurnstileResponse
        })
      })
      .then(function(res) { return res.json(); })
      .then(function(data) {
        newsForm.innerHTML = '<span style="color: var(--brand-peach); font-size: 0.9rem; font-weight: 500;">✓ Subscribed! Thank you.</span>';
      })
      .catch(function(err) {
        console.error('Newsletter error:', err);
        btn.disabled = false;
        alert('Could not subscribe. Please try again or email us directly.');
      });

  // Reset Turnstile token for retry safety
      setTimeout(function() {
        if (window.turnstile) { try { turnstile.reset('#newsTurnstile'); } catch(e){} }
      }, 0);
    });
  }

  /* ─────────── INTERACTIVE AI MODAL ENGINE ─────────── */
  var aiWorkData = [
    {
      badge: "START HERE IF UNSURE",
      title: "AI Strategy & Readiness Audit",
      lede: "A focused, 45-minute working session where we map how work actually moves through your business, score every recurring admin task for AI leverage, and deliver a binding roadmap with honest payback estimates.",
      deliverables: [
        "<strong>Operational Task Audit</strong>: Every recurring task scored for volume, cost, and AI technical feasibility.",
        "<strong>Payback & ROI Matrix</strong>: Realistic time-saved and dollar payback calculations before writing a line of code.",
        "<strong>Prioritized Implementation Roadmap</strong>: A ranked plan telling you what to build first—and what to skip."
      ],
      stack: ["Python ROI Scorer", "Feasibility Framework", "Workflow Mapping Matrix"],
      ctaText: "Book an AI Strategy Audit →",
      ctaHref: "#quote"
    },
    {
      badge: "SUPPORT & SALES TEAMS",
      title: "Custom AI Agents",
      lede: "Custom autonomous agents trained exclusively on your company's documents, catalog, and operational policies—answering customer inquiries, qualifying leads, and booking calls around the clock.",
      deliverables: [
        "<strong>24/7 Lead Qualification</strong>: Answers complex prospect queries, collects intake criteria, and filters high-intent leads.",
        "<strong>Automated Calendar Booking</strong>: Seamlessly books appointments directly into Google Calendar or Calendly.",
        "<strong>Intelligent Human Escalation</strong>: Detects sensitive or complicated inquiries and routes them directly to staff."
      ],
      stack: ["OpenAI GPT", "Google Gemini AI", "LangChain RAG", "Supabase Vector Embeddings"],
      ctaText: "Deploy Custom AI Agents →",
      ctaHref: "#quote"
    },
    {
      badge: "OPERATIONS & ADMIN",
      title: "Workflow Automation",
      lede: "Background workflow engines that connect the tools you already pay for (CRMs, forms, email, calendars) and put real judgment into the pipeline so tasks execute automatically.",
      deliverables: [
        "<strong>Automated Intake & Quoting</strong>: Form submissions automatically trigger custom PDF quotes and SMS dispatch.",
        "<strong>CRM & Tool Synchronization</strong>: Eliminates manual data entry across HubSpot, Salesforce, Google Workspace, and Zapier.",
        "<strong>Document Drafting & Filing</strong>: Generates contracts, invoices, and client summaries automatically."
      ],
      stack: ["Python & Node Engines", "Resend API", "Netlify Serverless", "HubSpot & Salesforce APIs"],
      ctaText: "Automate Your Workflows →",
      ctaHref: "#quote"
    },
    {
      badge: "ANYONE WHO RELIES ON SEARCH",
      title: "AEO & Answer-Engine Visibility",
      lede: "Structure your business content into clean JSON-LD schemas so RAG systems in ChatGPT, Perplexity, Claude, and Google AI Overviews accurately retrieve and cite your verified entity details.",
      deliverables: [
        "<strong>JSON-LD Schema Architecture</strong>: Structured schemas for LocalBusiness, FAQ, Services, and Knowledge Graphs.",
        "<strong>Direct Answer Block Formatting</strong>: High-density Q&A snippets optimized for RAG system retrieval.",
        "<strong>Entity & Brand Verification</strong>: Maximizes the likelihood of your brand being accurately surfaced in AI-generated direct answers while preventing data hallucinations."
      ],
      stack: ["JSON-LD Schemas", "OpenGraph Entity Graphs", "RAG Direct Answer Blocks", "GPTBot & PerplexityBot Formatting"],
      ctaText: "Optimize for AI Search →",
      ctaHref: "#quote"
    },
    {
      badge: "WEB & E-COMMERCE",
      title: "AI-Enabled Websites",
      lede: "Transform standard websites into dynamic sales engines with natural language site search, personalized landing content, and intelligent catalog assistants built into the core code.",
      deliverables: [
        "<strong>Natural Language Catalog Search</strong>: Visitors search for what they need using conversational plain English.",
        "<strong>Adaptive Dynamic Content</strong>: Tailors landing messaging based on visitor location and search intent.",
        "<strong>Built-In Sales Assistant</strong>: Answers inventory, pricing, and spec questions directly on your site."
      ],
      stack: ["Next.js", "React Server Components", "Vector Hybrid Search", "Supabase DB"],
      ctaText: "Build an AI-Enabled Site →",
      ctaHref: "#quote"
    },
    {
      badge: "WHOLE-TEAM CAPABILITY",
      title: "Team Training & Enablement",
      lede: "Hands-on workshops and custom SOP handbooks that leave your existing team equipped to build, manage, and extend their own AI prompts and automations without outside dependencies.",
      deliverables: [
        "<strong>Hands-On Staff Workshops</strong>: Practical training sessions tailored to your team's everyday tools.",
        "<strong>Custom Prompt & Flow Library</strong>: Pre-tested prompt templates and workflow recipes for your operations.",
        "<strong>Zero Consultant Lock-in</strong>: Full handover so your team operates and grows capabilities independently."
      ],
      stack: ["Operational SOP Handbooks", "Prompt Engineering Libraries", "Security Protocols"],
      ctaText: "Schedule Team Enablement →",
      ctaHref: "#quote"
    }
  ];

  var aiStepData = [
    {
      stepNum: "01",
      stepTag: "PHASE 1 OF 5 · INITIAL DISCOVERY",
      progressWidth: "20%",
      title: "Discovery & Operational Mapping",
      lede: "A focused, 45 to 60-minute working session where we map how your business actually operates today—not how the org chart says it does.",
      deliverables: [
        "<strong>Operational Workflow Inventory</strong>: Documenting every recurring admin, sales, and intake task.",
        "<strong>Pain Point Identification</strong>: Pinpointing where manual copy-pasting and email delays occur.",
        "<strong>Tool Stack Review</strong>: Auditing your current software subscriptions (CRMs, forms, calendars)."
      ],
      details: [
        "<strong>Time Required</strong>: 45–60 minutes.",
        "<strong>Who Attends</strong>: Business owner or key operations lead.",
        "<strong>Outcome</strong>: Clear inventory of automation candidates."
      ],
      nextText: "Next Phase: 02 Audit →",
      nextIndex: 1
    },
    {
      stepNum: "02",
      stepTag: "PHASE 2 OF 5 · ROI ANALYSIS",
      progressWidth: "40%",
      title: "Feasibility & ROI Task Audit",
      lede: "We analyze every recurring task scored for monthly volume, staff hourly cost, and technical AI feasibility to calculate real payback before building.",
      deliverables: [
        "<strong>Scored Task Matrix</strong>: Categorizing tasks into high-leverage AI wins vs tasks to keep manual.",
        "<strong>Hours & Dollar Payback Report</strong>: Calculating exact staff hours saved and financial ROI.",
        "<strong>Risk & Feasibility Assessment</strong>: Verifying data privacy, security, and API reliability."
      ],
      details: [
        "<strong>Time Required</strong>: 2–3 business days (internal analysis).",
        "<strong>Who Attends</strong>: Asynchronous review.",
        "<strong>Outcome</strong>: Empirical payback data."
      ],
      nextText: "Next Phase: 03 Roadmap →",
      nextIndex: 2
    },
    {
      stepNum: "03",
      stepTag: "PHASE 3 OF 5 · STRATEGY & SCOPE",
      progressWidth: "60%",
      title: "Prioritized Roadmap & Fixed Proposal",
      lede: "You receive a binding technical proposal with fixed pricing, wireframe architecture, clear milestones, and explicit advice on what we recommend you skip.",
      deliverables: [
        "<strong>Binding Fixed-Scope Proposal</strong>: Guaranteed fixed price with $0 surprise fees.",
        "<strong>System Architecture Wireframes</strong>: Visual map of data flows, AI agents, and web integrations.",
        "<strong>Phase Timeline & Milestones</strong>: Written schedule from kickoff to production launch."
      ],
      details: [
        "<strong>Time Required</strong>: 1 day review.",
        "<strong>Who Attends</strong>: Decision maker sign-off.",
        "<strong>Outcome</strong>: Guaranteed written contract."
      ],
      nextText: "Next Phase: 04 Build →",
      nextIndex: 3
    },
    {
      stepNum: "04",
      stepTag: "PHASE 4 OF 5 · DEVELOPMENT & LAUNCH",
      progressWidth: "80%",
      title: "Build, Integration & Core Testing",
      lede: "We engineer the highest-value automation first, put it into production, tune performance, and measure real-world results before moving to the next feature.",
      deliverables: [
        "<strong>Custom Agent & Pipeline Build</strong>: Hand-coded web systems and background AI engines.",
        "<strong>Core Web Vitals–minded builds</strong>: Fast response times and ADA-minded accessibility.",
        "<strong>Security & Bot Defense Wiring</strong>: Cloudflare Turnstile token validation and Resend API delivery."
      ],
      details: [
        "<strong>Time Required</strong>: 1–3 weeks.",
        "<strong>Who Attends</strong>: Bi-weekly progress updates.",
        "<strong>Outcome</strong>: Tested, production-ready system."
      ],
      nextText: "Next Phase: 05 Handover →",
      nextIndex: 4
    },
    {
      stepNum: "05",
      stepTag: "PHASE 5 OF 5 · FULL OWNERSHIP",
      progressWidth: "100%",
      title: "100% Handover & Staff Training",
      lede: "Complete transfer of all source code, domain access, system documentation, and staff training so your team owns and operates everything independently.",
      deliverables: [
        "<strong>100% Source Code Transfer</strong>: Full ownership of all repositories and assets.",
        "<strong>System Operations Manual & Video Guides</strong>: Step-by-step guides for your team.",
        "<strong>Hands-On Staff Training Session</strong>: Ensuring your team is confident extending workflows."
      ],
      details: [
        "<strong>Time Required</strong>: 1 day handover.",
        "<strong>Who Attends</strong>: Entire operating team.",
        "<strong>Outcome</strong>: Complete independence with $0 retainer lock-in!"
      ],
      nextText: "Start a Project →",
      nextIndex: -1
    }
  ];

  function getOverlay() { return document.getElementById('aiModal'); }
  function getDialog() { return document.getElementById('aiModalDialog'); }

  function openWorkModal(idx) {
    var item = aiWorkData[idx];
    var dialog = getDialog();
    if(!item || !dialog) return;
    var html = '';
    html += '<div class="modal-work-badge">' + escapeHtml(item.badge) + '</div>';
    html += '<h3 class="modal-work-title">' + escapeHtml(item.title) + '</h3>';
    html += '<p class="modal-work-lede">' + escapeHtml(item.lede) + '</p>';
    
    html += '<div class="modal-section-title">Key Deliverables &amp; Outcomes</div>';
    html += '<ul class="modal-list">';
    item.deliverables.forEach(function(d) {
      html += '<li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg><span>' + d + '</span></li>';
    });
    html += '</ul>';

    html += '<div class="modal-section-title">Tech Stack &amp; Tools Deployed</div>';
    html += '<div class="modal-tech-pills">';
    item.stack.forEach(function(s) {
      html += '<span class="modal-pill">' + escapeHtml(s) + '</span>';
    });
    html += '</div>';

    html += '<a href="' + item.ctaHref + '" class="btn btn-primary modal-cta" style="width:100%;justify-content:center;" onclick="hideModal()"> ' + escapeHtml(item.ctaText) + '</a>';

    dialog.innerHTML = '<button class="modal-close" id="aiModalClose" aria-label="Close modal">✕</button>' + html;
    bindCloseBtn();
    showModal();
  }

  function openStepModal(idx) {
    var item = aiStepData[idx];
    var dialog = getDialog();
    if(!item || !dialog) return;
    var html = '';
    html += '<div class="modal-step-header">';
    html += '  <div class="modal-step-num">' + escapeHtml(item.stepNum) + '</div>';
    html += '  <div>';
    html += '    <div class="modal-step-tag">' + escapeHtml(item.stepTag) + '</div>';
    html += '    <h3 style="font-family:var(--display);font-size:1.35rem;margin:0;color:#fff">' + escapeHtml(item.title) + '</h3>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="modal-step-progress"><div class="modal-step-bar" style="width:' + item.progressWidth + '"></div></div>';
    html += '<p class="modal-work-lede">' + escapeHtml(item.lede) + '</p>';

    html += '<div class="modal-section-title">Phase Deliverables</div>';
    html += '<ul class="modal-list">';
    item.deliverables.forEach(function(d) {
      html += '<li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg><span>' + d + '</span></li>';
    });
    html += '</ul>';

    html += '<div class="modal-section-title">Timeline &amp; Engagement Model</div>';
    html += '<ul class="modal-list">';
    item.details.forEach(function(det) {
      html += '<li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/></svg><span>' + det + '</span></li>';
    });
    html += '</ul>';

    if(item.nextIndex >= 0) {
      html += '<button type="button" class="btn btn-outline modal-next-btn" style="width:100%;justify-content:center;" data-next-step="' + item.nextIndex + '">' + escapeHtml(item.nextText) + '</button>';
    } else {
      html += '<a href="#quote" class="btn btn-primary modal-cta" style="width:100%;justify-content:center;" onclick="hideModal()">Start Your AI Project →</a>';
    }

    dialog.innerHTML = '<button class="modal-close" id="aiModalClose" aria-label="Close modal">✕</button>' + html;
    bindCloseBtn();

    var nextBtn = dialog.querySelector('.modal-next-btn');
    if(nextBtn) {
      nextBtn.addEventListener('click', function() {
        var nIdx = parseInt(this.getAttribute('data-next-step'), 10);
        openStepModal(nIdx);
      });
    }

    showModal();
  }

  function bindCloseBtn() {
    var btn = document.getElementById('aiModalClose');
    if(btn) {
      btn.addEventListener('click', hideModal);
    }
  }

  function showModal() {
    var overlay = getOverlay();
    if(overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
  }

  function hideModal() {
    var overlay = getOverlay();
    if(overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }
  window.hideModal = hideModal;

  var indCardData = [
    {
      badge: "LEGAL · ACCOUNTING · CONSULTING",
      title: "Professional Services & Law Firms",
      lede: "High-trust web architecture paired with automated AI client intake, qualifying screening questions, direct calendar booking, and AEO schema structure for local search visibility.",
      deliverables: [
        "<strong>Automated Client Intake & Screening</strong>: AI screens prospect inquiry details against practice area fit before scheduling.",
        "<strong>Instant Consultation Booking</strong>: Syncs directly with partner calendars (Outlook/Google) to eliminate phone tag.",
        "<strong>High-Trust Web Architecture</strong>: Sub-second loading design that establishes immediate authority and confidentiality."
      ],
      stack: ["Clio & PracticePanther APIs", "Resend PDF Agreements", "JSON-LD LegalService Schemas", "Next.js performance budgets"],
      ctaText: "Discuss Law Firm Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "HVAC · ROOFING · REMODELING",
      title: "Contractors & Home Services",
      lede: "Instant SMS/email quote intake dispatch, local Sacramento GEO map ranking, and interactive cost estimators that turn website visitors into scheduled consultation calls.",
      deliverables: [
        "<strong>24/7 SMS & Web Quote Dispatch</strong>: Captures emergency repair requests or project quote details after hours with instant SMS alerts.",
        "<strong>Interactive Cost Estimators</strong>: Live project calculators for roofing, HVAC, or remodeling quotes that capture high-intent leads.",
        "<strong>Sacramento GEO & Local Map Ranking</strong>: Local business schema & sub-market badges targeting Sacramento, Roseville, Folsom, and Elk Grove."
      ],
      stack: ["ServiceTitan & Jobber Webhooks", "Twilio SMS Dispatch", "LocalBusiness JSON-LD", "Interactive Cost Sliders"],
      ctaText: "Discuss Home Services Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "DENTAL · SPECIALIZED CARE · WELLNESS",
      title: "Healthcare & Medical Practices",
      lede: "WCAG 2.1 AA accessible patient-facing portals, 24/7 automated FAQ intake assistants, and sub-second page loads engineered for high mobile patient conversion.",
      deliverables: [
        "<strong>WCAG 2.1 AA Accessible Design</strong>: Verified contrast, screen reader compatibility, and seamless navigation across all devices.",
        "<strong>24/7 Patient FAQ & Intake Assistant</strong>: Answers common insurance, location, and procedure queries automatically without staff involvement.",
        "<strong>Fast Mobile Booking Funnel</strong>: Sub-second page speed optimized for mobile users searching for emergency or specialty care."
      ],
      stack: ["Kareo & EHR Integrations", "WCAG 2.1 AA Compliance", "MedicalBusiness Schemas", "Secure Form Processing"],
      ctaText: "Discuss Healthcare Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "SPECIALTY RETAIL · D2C · WHOLESALE",
      title: "Retail & E-Commerce Storefronts",
      lede: "Headless storefront architecture, natural language AI product catalog search, inventory-aware sales assistants, and Core Web Vitals checkout optimization.",
      deliverables: [
        "<strong>Natural Language Product Search</strong>: Buyers describe what they need in plain English and receive exact matching products.",
        "<strong>Inventory-Aware Sales Assistant</strong>: AI answers product dimension, compatibility, and availability queries directly on item pages.",
        "<strong>Sub-Second Headless Checkout</strong>: Decoupled storefront speed eliminating cart bounce and boosting mobile conversion."
      ],
      stack: ["Shopify & Commerce Layer APIs", "Supabase Vector Catalog Search", "Next.js App Router", "Plausible Analytics"],
      ctaText: "Discuss E-Commerce Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "SAAS · IT SERVICES · INDUSTRIAL",
      title: "B2B Tech & Software Providers",
      lede: "High-conversion landing page systems, interactive ROI calculators, AEO entity verification for AI search assistants, and custom REST API integrations.",
      deliverables: [
        "<strong>Interactive ROI & Savings Calculators</strong>: Embeds custom financial payoff calculators directly on product pages to demonstrate SaaS value.",
        "<strong>AEO Entity Verification</strong>: Structures documentation and technical specs so ChatGPT, Claude, and Perplexity accurately cite your software platform.",
        "<strong>Custom REST & Webhook Integrations</strong>: Connects lead capture directly into HubSpot, Salesforce, or internal product databases."
      ],
      stack: ["HubSpot & Salesforce APIs", "Netlify Edge Functions", "AEO Knowledge Graphs", "React Components"],
      ctaText: "Discuss B2B Tech Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "COMMERCIAL · RESIDENTIAL · MANAGEMENT",
      title: "Real Estate & Commercial Property",
      lede: "Interactive property inquiry intake, automated tour scheduling, localized neighborhood landing pages, and rapid CRM lead synchronization.",
      deliverables: [
        "<strong>Automated Property Tour Scheduling</strong>: Qualifies prospective buyers or tenants and schedules property viewings automatically.",
        "<strong>Neighborhood & Sub-Market Landing Hubs</strong>: Hyper-localized landing pages engineered for Sacramento regional real estate searches.",
        "<strong>Instant CRM Lead Sync</strong>: Pushes property inquiry details, budget, and timeline into your CRM within seconds."
      ],
      stack: ["Follow Up Boss & Yardi APIs", "MLS/IDX Feeds", "RealEstateAgent Schemas", "Mapbox & Spatial UI"],
      ctaText: "Discuss Real Estate Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "FINE DINING · CASUAL · CATERING",
      title: "Restaurants, Dining & Culinary Brands",
      lede: "Interactive digital menus, automated private event intake, instant table reservation sync, and local Sacramento GEO map optimization for high-intent diners.",
      deliverables: [
        "<strong>Private Event & Catering Intake</strong>: Automated screening for party size, date availability, and menu preferences before dispatches.",
        "<strong>Instant Reservation Sync</strong>: Integrates directly with OpenTable, Resy, or SevenRooms without third-party commission fees.",
        "<strong>High-Speed Mobile Menu System</strong>: Sub-second loading digital menus optimized for mobile searchers looking for local dining."
      ],
      stack: ["OpenTable & Resy Webhooks", "LocalBusiness JSON-LD", "Custom Event Intake Engine", "Next.js performance budgets"],
      ctaText: "Discuss Culinary Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "HOTELS · RESORTS · VACATION RENTALS",
      title: "Boutique Hotels, Resorts & Hospitality",
      lede: "Direct booking engine integrations, 24/7 automated guest concierge assistants, local area guide hubs, and zero-commission reservation pipelines.",
      deliverables: [
        "<strong>Zero-Commission Direct Bookings</strong>: Seamless booking interface that bypasses high OTA commission fees (Expedia/Booking.com).",
        "<strong>24/7 Virtual Guest Concierge</strong>: AI assistant answers room amenity, parking, dining, and check-in queries automatically.",
        "<strong>Localized Area & Experience Hubs</strong>: Hyper-local content guides that capture search traffic for regional travel and getaways."
      ],
      stack: ["Cloudbeds & Mews APIs", "Direct Booking Engine", "Hotel Schema Knowledge Graphs", "Supabase Real-Time"],
      ctaText: "Discuss Hospitality Solutions →",
      ctaHref: "#quote"
    },
    {
      badge: "BOUTIQUES · FITNESS · LOCAL SERVICES",
      title: "Independent Local & Neighborhood Businesses",
      lede: "Localized Google GEO map authority, automated appointment and class scheduling, instant customer quote intake, and sub-second mobile web performance.",
      deliverables: [
        "<strong>Automated Class & Service Booking</strong>: Integrates directly with Mindbody, Acuity, or Square Appointments for 24/7 scheduling.",
        "<strong>Sacramento GEO & Local Map Ranking</strong>: LocalBusiness schemas and sub-market entity badges targeting neighborhood search.",
        "<strong>Instant Quote & Inquiry Alerts</strong>: Captures customer inquiries after hours and dispatches instant notification alerts to your team."
      ],
      stack: ["Square & Mindbody APIs", "Google Maps API", "LocalBusiness JSON-LD", "Twilio Instant Alerts"],
      ctaText: "Discuss Local Business Solutions →",
      ctaHref: "#quote"
    }
  ];

  function openIndModal(idx) {
    var item = indCardData[idx];
    var dialog = getDialog();
    if(!item || !dialog) return;
    var html = '';
    html += '<div class="modal-work-badge">' + escapeHtml(item.badge) + '</div>';
    html += '<h3 class="modal-work-title">' + escapeHtml(item.title) + '</h3>';
    html += '<p class="modal-work-lede">' + escapeHtml(item.lede) + '</p>';
    
    html += '<div class="modal-section-title">Industry-Specific Solutions</div>';
    html += '<ul class="modal-list">';
    item.deliverables.forEach(function(d) {
      html += '<li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg><span>' + d + '</span></li>';
    });
    html += '</ul>';

    html += '<div class="modal-section-title">Integrations &amp; Tech Stack</div>';
    html += '<div class="modal-tech-pills">';
    item.stack.forEach(function(s) {
      html += '<span class="modal-pill">' + escapeHtml(s) + '</span>';
    });
    html += '</div>';

    html += '<a href="' + item.ctaHref + '" class="btn btn-primary modal-cta" style="width:100%;justify-content:center;" onclick="hideModal()">' + escapeHtml(item.ctaText) + '</a>';

    dialog.innerHTML = '<button class="modal-close" id="aiModalClose" aria-label="Close modal">✕</button>' + html;
    bindCloseBtn();
    showModal();
  }

  // Event Delegation for Clicks on Collection 1 (AI Work), Collection 2 (AI Step), and Collection 3 (Industry Cards)
  document.addEventListener('click', function(e) {
    // Check for backdrop overlay click to close
    var overlay = getOverlay();
    if(overlay && e.target === overlay) {
      hideModal();
      return;
    }

    // Check for AI Work card click
    var workCard = e.target.closest('[data-ai-work]');
    if(workCard) {
      var idx = parseInt(workCard.getAttribute('data-ai-work'), 10);
      openWorkModal(idx);
      return;
    }

    // Check for AI Engagement Step click
    var stepCard = e.target.closest('[data-ai-step]');
    if(stepCard) {
      var idx = parseInt(stepCard.getAttribute('data-ai-step'), 10);
      openStepModal(idx);
      return;
    }

    // Check for Industry card click
    var indCard = e.target.closest('[data-ind-card]');
    if(indCard) {
      var idx = parseInt(indCard.getAttribute('data-ind-card'), 10);
      openIndModal(idx);
      return;
    }
  });

  // Keyboard Navigation (Enter/Space on cards & ESC key)
  document.addEventListener('keydown', function(e) {
    var overlay = getOverlay();
    if(e.key === 'Escape' && overlay && overlay.classList.contains('active')) {
      hideModal();
      return;
    }

    if(e.key === 'Enter' || e.key === ' ') {
      var workCard = e.target.closest('[data-ai-work]');
      if(workCard) {
        e.preventDefault();
        var idx = parseInt(workCard.getAttribute('data-ai-work'), 10);
        openWorkModal(idx);
        return;
      }
      var stepCard = e.target.closest('[data-ai-step]');
      if(stepCard) {
        e.preventDefault();
        var idx = parseInt(stepCard.getAttribute('data-ai-step'), 10);
        openStepModal(idx);
        return;
      }
      var indCard = e.target.closest('[data-ind-card]');
      if(indCard) {
        e.preventDefault();
        var idx = parseInt(indCard.getAttribute('data-ind-card'), 10);
        openIndModal(idx);
        return;
      }
    }
  });

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
})();
