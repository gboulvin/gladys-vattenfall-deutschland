// -----------------------------------------------------------------------------
// Day-ahead spot price provider (German bidding zone), the base of a dynamic
// electricity tariff. Source: the public aWATTar API (no account, no key).
// It returns the EPEX day-ahead prices in EUR/MWh, net of any surcharge.
// Vattenfall does not publish an open price API: the tariff is rebuilt from
// the spot price and the surcharges of the user's contract (see tariff.js).
// -----------------------------------------------------------------------------

export const SPOT_URL = 'https://api.awattar.de/v1/marketdata';
export const SLOT_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Parse the provider payload into 15-minute slots `{ start, price }`
 * (start in epoch ms, price in net EUR/kWh). Hourly products are split in
 * equal slots, so the code works whatever the market granularity.
 */
export function parseSpotPrices(payload) {
  const slots = [];
  for (const entry of payload?.data ?? []) {
    const start = Number(entry.start_timestamp);
    const end = Number(entry.end_timestamp);
    const price = Number(entry.marketprice) / 1000;
    if (![start, end, price].every(Number.isFinite) || end <= start) {
      continue;
    }
    for (let slot = start; slot < end; slot += SLOT_MS) {
      slots.push({ start: slot, price });
    }
  }
  return slots.sort((a, b) => a.start - b.start);
}

/**
 * Fetch the spot prices between two instants (epoch ms).
 * @param {{ start: number, end: number }} range
 * @param {typeof fetch} fetchImpl injectable: the tests never touch the network
 */
export async function fetchSpotPrices({ start, end }, fetchImpl = fetch) {
  const url = `${SPOT_URL}?start=${Math.floor(start)}&end=${Math.floor(end)}`;
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`Spot price provider answered HTTP ${response.status}`);
  }
  return parseSpotPrices(await response.json());
}
