// -----------------------------------------------------------------------------
// Dynamic tariff arithmetic. The supplier bills the day-ahead spot price plus
// fixed per-kWh surcharges, then VAT on the sum. Prices are in EUR per kWh.
// -----------------------------------------------------------------------------

export const DEFAULT_INPUTS = { markup_ct_per_kwh: 15, vat_percent: 19 };

/** Read the contract inputs (or the config, same keys) with defaults. */
export function tariffInputs(raw = {}) {
  const markup = Number(raw.markup_ct_per_kwh ?? DEFAULT_INPUTS.markup_ct_per_kwh);
  const vat = Number(raw.vat_percent ?? DEFAULT_INPUTS.vat_percent);
  return {
    markup_ct_per_kwh: Number.isFinite(markup) ? markup : DEFAULT_INPUTS.markup_ct_per_kwh,
    vat_percent: Number.isFinite(vat) && vat >= 0 ? vat : DEFAULT_INPUTS.vat_percent,
  };
}

/** Gross price per kWh (EUR) from the net spot price per kWh (EUR). */
export function grossPrice(spotEurPerKwh, rawInputs) {
  const { markup_ct_per_kwh: markup, vat_percent: vat } = tariffInputs(rawInputs);
  return (spotEurPerKwh + markup / 100) * (1 + vat / 100);
}

/** Round a price to 4 decimals (0.01 ct), enough for a state or a toast. */
export function round4(value) {
  return Math.round(value * 10_000) / 10_000;
}

/** Format an EUR/kWh price as "12.34 ct/kWh". */
export function formatCents(eurPerKwh) {
  return `${(eurPerKwh * 100).toFixed(2)} ct/kWh`;
}
