/**
 * Optional acquisition analytics IDs for Capitol CoDesign.
 * Leave strings empty until the owner provides real account IDs — loaders stay inert.
 * Clarity continues to use its own project ID in clarity-consent.js.
 */
window.CC_ANALYTICS = window.CC_ANALYTICS || {
  // e.g. 'capitolcodesign.com' for Plausible — empty = do not load
  plausibleDomain: '',
  // e.g. 'G-XXXXXXXXXX' — empty = do not load
  ga4MeasurementId: ''
};
