/**
 * Capitol CoDesign — analytics consent + Microsoft Clarity loader.
 * Clarity project ID lives in CLARITY_PROJECT_ID below (single source of truth).
 * Script loads only after Accept. Choice is stored in localStorage.
 */
(function () {
  'use strict';

  var CLARITY_PROJECT_ID = 'zrfcy4mwsj';
  var STORAGE_KEY = 'cc-analytics-consent';
  var ACCEPTED = 'accepted';
  var DECLINED = 'declined';
  var PRIVACY_HREF = '/privacy';

  function readConsent() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function writeConsent(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (e) { /* private mode / blocked storage */ }
  }

  function clearConsent() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* ignore */ }
  }

  function prefersOptOut() {
    try {
      if (navigator.globalPrivacyControl === true) return true;
      var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      if (dnt === '1' || dnt === 'yes') return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  function ensureClarityStub() {
    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
  }

  function signalConsentGranted() {
    ensureClarityStub();
    // Consent API v2 only — the legacy boolean consent signal grants both
    // storages and would override ad_Storage: 'denied'.
    window.clarity('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: 'granted'
    });
  }

  function loadClarity() {
    if (document.getElementById('cc-clarity-script')) return;
    ensureClarityStub();
    signalConsentGranted();
    var s = document.createElement('script');
    s.id = 'cc-clarity-script';
    s.async = true;
    s.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY_PROJECT_ID);
    document.head.appendChild(s);
  }

  function clearFirstPartyClarityCookies() {
    try {
      var names = ['_clck', '_clsk'];
      var pathHosts = [window.location.hostname];
      if (window.location.hostname.indexOf('.') !== -1) {
        pathHosts.push('.' + window.location.hostname.replace(/^www\./, ''));
      }
      names.forEach(function (name) {
        pathHosts.forEach(function (host) {
          document.cookie = name + '=; Max-Age=0; path=/; domain=' + host;
          document.cookie = name + '=; Max-Age=0; path=/';
        });
      });
    } catch (e) { /* ignore */ }
  }

  function unloadClarity() {
    var s = document.getElementById('cc-clarity-script');
    if (s && s.parentNode) s.parentNode.removeChild(s);
    clearFirstPartyClarityCookies();
  }

  function removeBanner() {
    var el = document.getElementById('cc-consent-banner');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function injectStyles() {
    if (document.getElementById('cc-consent-styles')) return;
    var css = document.createElement('style');
    css.id = 'cc-consent-styles';
    css.textContent = [
      '#cc-consent-banner{position:fixed;z-index:10000;left:0;right:0;bottom:0;',
      'padding:1rem clamp(1rem,4vw,1.5rem);',
      'padding-bottom:calc(1rem + env(safe-area-inset-bottom,0px));',
      'background:var(--bg-deep,#101f33);color:#c5d2e2;',
      'border-top:1px solid rgba(255,255,255,.13);',
      'box-shadow:0 -12px 40px -20px rgba(0,0,0,.55);',
      'font-family:var(--body,Inter,system-ui,sans-serif);',
      'animation:cc-consent-in .35s cubic-bezier(.22,.61,.36,1)}',
      '@keyframes cc-consent-in{from{transform:translateY(100%);opacity:0}',
      'to{transform:translateY(0);opacity:1}}',
      '#cc-consent-banner .cc-consent-inner{max-width:1240px;margin:0 auto;',
      'display:flex;flex-wrap:wrap;align-items:center;gap:1rem 1.25rem}',
      '#cc-consent-banner .cc-consent-copy{flex:1 1 18rem;min-width:0}',
      '#cc-consent-banner .cc-consent-title{margin:0 0 .35rem;',
      'font-family:var(--display,Space Grotesk,system-ui,sans-serif);',
      'font-weight:600;font-size:.95rem;letter-spacing:-.01em;color:#fff}',
      '#cc-consent-banner .cc-consent-text{margin:0;font-size:.875rem;line-height:1.55;',
      'color:#c5d2e2}',
      '#cc-consent-banner .cc-consent-text a{color:#f1b98c;text-decoration:underline;',
      'text-underline-offset:.15em}',
      '#cc-consent-banner .cc-consent-text a:hover{color:#ec965a}',
      '#cc-consent-banner .cc-consent-actions{display:flex;flex-wrap:wrap;gap:.65rem}',
      '#cc-consent-banner .cc-consent-btn{appearance:none;cursor:pointer;',
      'font-family:var(--display,Space Grotesk,system-ui,sans-serif);',
      'font-weight:600;font-size:.875rem;padding:.7rem 1.25rem;border-radius:100px;',
      'border:1.5px solid transparent;transition:transform .25s,background .2s,border-color .2s}',
      '#cc-consent-banner .cc-consent-btn:hover{transform:translateY(-1px)}',
      '#cc-consent-banner .cc-consent-btn:focus-visible{outline:3px solid var(--brand-peach,#f1b98c);',
      'outline-offset:3px}',
      '#cc-consent-banner .cc-consent-accept{background:var(--brand-orange,#ec965a);',
      'color:var(--ink-deep,#101f33)}',
      '#cc-consent-banner .cc-consent-accept:hover{background:var(--brand-peach,#f1b98c)}',
      '#cc-consent-banner .cc-consent-decline{background:transparent;color:#fff;',
      'border-color:rgba(255,255,255,.35)}',
      '#cc-consent-banner .cc-consent-decline:hover{border-color:#fff}',
      '@media (prefers-reduced-motion:reduce){#cc-consent-banner{animation:none}}'
    ].join('');
    document.head.appendChild(css);
  }

  function showBanner() {
    if (document.getElementById('cc-consent-banner')) return;
    injectStyles();

    var banner = document.createElement('div');
    banner.id = 'cc-consent-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-modal', 'false');
    banner.setAttribute('aria-labelledby', 'cc-consent-title');
    banner.setAttribute('aria-describedby', 'cc-consent-desc');

    banner.innerHTML =
      '<div class="cc-consent-inner">' +
        '<div class="cc-consent-copy">' +
          '<p class="cc-consent-title" id="cc-consent-title">Help us improve this site</p>' +
          '<p class="cc-consent-text" id="cc-consent-desc">' +
            'We use Microsoft Clarity for anonymous session analytics (heatmaps and replays). ' +
            'If configured, privacy-friendly Plausible or GA4 may also load after Accept. ' +
            'Form field values are masked. Decline keeps analytics off. ' +
            '<a href="' + PRIVACY_HREF + '">Learn more</a>' +
          '</p>' +
        '</div>' +
        '<div class="cc-consent-actions">' +
          '<button type="button" class="cc-consent-btn cc-consent-decline" data-cc-consent="decline">Decline</button>' +
          '<button type="button" class="cc-consent-btn cc-consent-accept" data-cc-consent="accept">Accept</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(banner);

    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cc-consent]');
      if (!btn) return;
      var choice = btn.getAttribute('data-cc-consent');
      if (choice === 'accept') {
        writeConsent(ACCEPTED);
        removeBanner();
        loadClarity();
      } else if (choice === 'decline') {
        writeConsent(DECLINED);
        removeBanner();
      }
    });

    var acceptBtn = banner.querySelector('.cc-consent-accept');
    if (acceptBtn) acceptBtn.focus();
  }

  function resetConsentChoice() {
    clearConsent();
    unloadClarity();
    removeBanner();
    if (prefersOptOut()) {
      writeConsent(DECLINED);
      return;
    }
    showBanner();
  }

  function bindResetControls() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cc-reset-consent]');
      if (!btn) return;
      e.preventDefault();
      resetConsentChoice();
    });
  }

  function init() {
    bindResetControls();
    var stored = readConsent();

    // Global Privacy Control / Do Not Track: never load Clarity while active.
    if (prefersOptOut()) {
      if (stored !== ACCEPTED) writeConsent(DECLINED);
      return;
    }

    if (stored === ACCEPTED) {
      loadClarity();
      return;
    }
    if (stored === DECLINED) return;

    showBanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
