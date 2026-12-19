// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  // Fixed per-kWh surcharges of the contract (supplier margin, grid fees,
  // levies, taxes), net of VAT, in cents per kWh.
  markup_ct_per_kwh: 15,
  vat_percent: 19,
  // Gross price (ct/kWh) under which the `cheap_price_started` trigger fires.
  cheap_threshold_ct: 25,
};

function numberOr(value, fallback) {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    // Numbers may arrive as strings from a form.
    markup_ct_per_kwh: numberOr(raw.markup_ct_per_kwh, DEFAULT_CONFIG.markup_ct_per_kwh),
    vat_percent: Math.max(0, numberOr(raw.vat_percent, DEFAULT_CONFIG.vat_percent)),
    cheap_threshold_ct: numberOr(raw.cheap_threshold_ct, DEFAULT_CONFIG.cheap_threshold_ct),
  };
}
