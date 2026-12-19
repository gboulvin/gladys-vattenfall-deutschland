// -----------------------------------------------------------------------------
// In-memory book of the spot price slots (15 minutes, net EUR/kWh), fed by the
// provider. Everything that needs a price (state, widget, scene action,
// delegated contract pricing) reads it from here, so the provider is called
// rarely and the tests inject a fake `fetch`.
// -----------------------------------------------------------------------------

import { SLOT_MS, fetchSpotPrices } from './spot.js';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const REFRESH_EVERY_MS = HOUR_MS;
// Day-ahead prices for tomorrow come out around 13:00 local time: while the
// book covers less than this, look again often.
const WANTED_HORIZON_MS = 12 * HOUR_MS;
const RETRY_EVERY_MS = 10 * 60 * 1000;
const FETCH_AHEAD_MS = 3 * DAY_MS;
const KEEP_BEHIND_MS = 45 * DAY_MS;

export const slotStart = (ms) => Math.floor(ms / SLOT_MS) * SLOT_MS;

export function createPriceBook({ fetchImpl = fetch, now = Date.now } = {}) {
  const slots = new Map(); // slot start (ms) -> net EUR/kWh
  let lastFetch = 0;

  const latestEnd = () => (slots.size === 0 ? 0 : Math.max(...slots.keys()) + SLOT_MS);

  function store(fetched) {
    const changed = [];
    for (const { start, price } of fetched) {
      if (slots.get(start) !== price) {
        slots.set(start, price);
        changed.push({ start, price });
      }
    }
    const limit = now() - KEEP_BEHIND_MS;
    for (const start of [...slots.keys()]) {
      if (start < limit) slots.delete(start);
    }
    return changed;
  }

  return {
    latestEnd,

    /** Net spot price (EUR/kWh) of the slot containing `ms`, `undefined` if unknown. */
    priceAt: (ms) => slots.get(slotStart(ms)),

    /** Slots `{ start, price }` starting in [from, to), oldest first. */
    between(from, to) {
      return [...slots.entries()]
        .filter(([start]) => start >= from && start < to)
        .map(([start, price]) => ({ start, price }))
        .sort((a, b) => a.start - b.start);
    },

    /**
     * Reload today and the following days from the provider when due (or
     * `force`). Resolves `{ fetched, changed, previousEnd, end }`; a provider
     * failure throws and leaves the book untouched.
     */
    async refresh({ force = false } = {}) {
      const current = now();
      const age = current - lastFetch;
      const due =
        force ||
        lastFetch === 0 ||
        age >= REFRESH_EVERY_MS ||
        (latestEnd() < current + WANTED_HORIZON_MS && age >= RETRY_EVERY_MS);
      const previousEnd = latestEnd();
      if (!due) {
        return { fetched: false, changed: [], previousEnd, end: previousEnd };
      }
      const start = Math.floor(current / DAY_MS) * DAY_MS;
      const fetched = await fetchSpotPrices({ start, end: start + FETCH_AHEAD_MS }, fetchImpl);
      const changed = store(fetched);
      lastFetch = current;
      return { fetched: true, changed, previousEnd, end: latestEnd() };
    },

    /**
     * Make sure every slot of [from, to) is known, fetching the missing
     * history once. Throws when the provider cannot fill it: a delegated
     * pricing must fail (and be retried) rather than invent a cost.
     */
    async ensureRange(from, to) {
      const missing = () => {
        for (let start = slotStart(from); start < to; start += SLOT_MS) {
          if (!slots.has(start)) return true;
        }
        return false;
      };
      if (missing()) {
        store(await fetchSpotPrices({ start: slotStart(from), end: to }, fetchImpl));
      }
      if (missing()) {
        throw new Error('Spot prices are not available for the requested period');
      }
    },
  };
}
