/**
 * Conversion + optional Plausible/GA4 helpers (empty-safe).
 * Loads vendors only when CC_ANALYTICS IDs are set AND analytics consent is accepted
 * (same localStorage key as Clarity). Always exposes trackEvent for form success paths.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'cc-analytics-consent';
  var ACCEPTED = 'accepted';
  var loaded = { plausible: false, ga4: false };

  function cfg() {
    return window.CC_ANALYTICS || {};
  }

  function consentAccepted() {
    try {
      if (navigator.globalPrivacyControl === true) return false;
      var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      if (dnt === '1' || dnt === 'yes') return false;
      return localStorage.getItem(STORAGE_KEY) === ACCEPTED;
    } catch (e) {
      return false;
    }
  }

  function loadPlausible() {
    var domain = (cfg().plausibleDomain || '').trim();
    if (!domain || loaded.plausible || document.getElementById('cc-plausible')) return;
    loaded.plausible = true;
    var s = document.createElement('script');
    s.id = 'cc-plausible';
    s.defer = true;
    s.setAttribute('data-domain', domain);
    s.src = 'https://plausible.io/js/script.js';
    document.head.appendChild(s);
  }

  function loadGa4() {
    var id = (cfg().ga4MeasurementId || '').trim();
    if (!id || loaded.ga4 || document.getElementById('cc-ga4')) return;
    loaded.ga4 = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true });
    var s = document.createElement('script');
    s.id = 'cc-ga4';
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  function ensureVendors() {
    if (!consentAccepted()) return;
    loadPlausible();
    loadGa4();
  }

  /**
   * @param {string} name  e.g. 'generate_lead', 'project_brief_generated'
   * @param {object} [props]
   */
  function trackEvent(name, props) {
    var payload = props || {};
    try {
      if (typeof window.clarity === 'function') {
        window.clarity('event', name);
      }
    } catch (e) { /* ignore */ }

    try {
      if (typeof window.plausible === 'function') {
        window.plausible(name, { props: payload });
      }
    } catch (e) { /* ignore */ }

    try {
      if (typeof window.gtag === 'function' && (cfg().ga4MeasurementId || '').trim()) {
        window.gtag('event', name, payload);
      }
    } catch (e) { /* ignore */ }
  }

  window.CCTrack = {
    ensureVendors: ensureVendors,
    trackEvent: trackEvent
  };

  function init() {
    ensureVendors();
    // Re-check after consent banner accept (Clarity writes the same key).
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest && e.target.closest('[data-cc-consent="accept"]');
      if (btn) {
        setTimeout(ensureVendors, 0);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
