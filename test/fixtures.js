// Shared fixtures: a fake spot price provider, no network. Not a test file.

import { createPriceBook } from '../src/priceBook.js';
import { createService } from '../src/service.js';

export const HOUR = 3_600_000;
export const DAY_START = Date.UTC(2026, 11, 19); // 2026-12-19T00:00Z
export const NOW = DAY_START + 10 * HOUR; // 10:00 UTC

// Hour h after DAY_START costs 80 + (h % 24) EUR/MWh, except 03:00 at -10.
export const marketPrice = (h) => (h % 24 === 3 ? -10 : 80 + (h % 24));

/** A `fetch` serving hourly aWATTar-like data for [start, end) up to `hours`. */
export function fakeFetch({ hours = 48, calls = [] } = {}) {
  return async (url) => {
    calls.push(url);
    const query = new URL(url).searchParams;
    const start = Number(query.get('start'));
    const end = Number(query.get('end'));
    const data = [];
    for (let h = 0; h < hours; h += 1) {
      const startTs = DAY_START + h * HOUR;
      if (startTs >= start && startTs < end) {
        data.push({
          start_timestamp: startTs,
          end_timestamp: startTs + HOUR,
          marketprice: marketPrice(h),
          unit: 'Eur/MWh',
        });
      }
    }
    return { ok: true, status: 200, json: async () => ({ object: 'list', data }) };
  };
}

export function createTestService({ hours = 48, now = NOW, calls } = {}) {
  const clock = { now };
  const book = createPriceBook({ fetchImpl: fakeFetch({ hours, calls }), now: () => clock.now });
  return { service: createService({ book }), book, clock };
}
