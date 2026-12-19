// -----------------------------------------------------------------------------
// Shared operations on the price book: refresh and publish, current snapshot,
// cheapest window, cheap-price trigger. Devices, scene actions and widgets all
// go through here, so each behaviour is written once.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { createPriceBook, slotStart } from './priceBook.js';
import { SLOT_MS } from './spot.js';
import { grossPrice, round4 } from './tariff.js';

const logger = createLogger({ name: 'service' });

// Tariff calendar fed with the net spot prices (manifest `energy_contracts.calendars`).
export const SPOT_CALENDAR = 'spot-de';
// Scene trigger keys, as declared in the manifest. Keys are forever.
export const CHEAP_PRICE_TRIGGER = 'cheap_price_started';
export const PRICES_UPDATED_TRIGGER = 'prices_updated';

const HOUR_MS = 3_600_000;
const CALENDAR_BATCH = 2000;

export function createService({ book = createPriceBook() } = {}) {
  // Whether the previous poll saw a cheap price: a trigger fires on the edge
  // only, never once per poll. `undefined` until the first observation.
  let wasCheap;

  const gross = (spot, config) => grossPrice(spot, config);

  /** Gross price (EUR/kWh) of the slot containing `ms`, `null` when unknown. */
  function priceNow(config, ms) {
    const spot = book.priceAt(ms);
    return spot === undefined ? null : gross(spot, config);
  }

  /** Current and next gross prices (EUR/kWh), `null` when unknown. */
  function snapshot(config, now = Date.now()) {
    return {
      current: priceNow(config, now),
      next: priceNow(config, slotStart(now) + SLOT_MS),
      nextChange: slotStart(now) + SLOT_MS,
    };
  }

  /** Min and max gross prices (EUR/kWh) over the slots from `from` to `to`. */
  function range(config, from, to) {
    const prices = book.between(from, to).map((slot) => gross(slot.price, config));
    if (prices.length === 0) return null;
    return { min: Math.min(...prices), max: Math.max(...prices), count: prices.length };
  }

  /**
   * Cheapest window of `hours` consecutive hours starting within the next
   * `withinHours` hours. `null` when the book does not cover one.
   */
  function cheapestWindow(config, hours, withinHours, now = Date.now()) {
    const from = slotStart(now);
    const slots = book.between(from, from + withinHours * HOUR_MS);
    const length = Math.round((hours * HOUR_MS) / SLOT_MS);
    let best = null;
    for (let i = 0; i + length <= slots.length; i += 1) {
      const window = slots.slice(i, i + length);
      const contiguous = window[length - 1].start - window[0].start === (length - 1) * SLOT_MS;
      if (!contiguous) continue;
      const average =
        window.reduce((sum, slot) => sum + gross(slot.price, config), 0) / window.length;
      if (best === null || average < best.average) {
        best = { start: window[0].start, end: window[0].start + length * SLOT_MS, average };
      }
    }
    return best;
  }

  /**
   * Refresh from the provider when due and publish the new prices to the
   * tariff calendar. Fires `prices_updated` when the book now reaches further
   * than before (the day-ahead auction results came out).
   */
  async function sync(gladys, config, { force = false } = {}) {
    const result = await book.refresh({ force });
    if (result.changed.length > 0) {
      const entries = result.changed
        .sort((a, b) => a.start - b.start)
        .slice(-CALENDAR_BATCH)
        .map(({ start, price }) => ({ starts_at: new Date(start).toISOString(), price }));
      try {
        await gladys.publishEnergyCalendar(SPOT_CALENDAR, entries);
      } catch (err) {
        // The calendar key is owned by the first integration declaring it: a
        // refusal must not stop the device states.
        logger.warn(`Spot calendar not published: ${err.message}`);
      }
    }
    if (result.previousEnd > 0 && result.end > result.previousEnd) {
      const prices = range(config, result.previousEnd, result.end);
      await gladys.publishSceneEvent(PRICES_UPDATED_TRIGGER, {
        slots: prices?.count ?? 0,
        min_price: prices ? round4(prices.min * 100) : null,
        max_price: prices ? round4(prices.max * 100) : null,
      });
    }
    return result;
  }

  /** Fire `cheap_price_started` when the price just fell under the threshold. */
  async function checkCheap(gladys, config, now = Date.now()) {
    const price = priceNow(config, now);
    if (price === null) return;
    const cheap = price * 100 <= config.cheap_threshold_ct;
    if (cheap && wasCheap === false) {
      let end = slotStart(now) + SLOT_MS;
      while (
        priceNow(config, end) !== null &&
        priceNow(config, end) * 100 <= config.cheap_threshold_ct
      ) {
        end += SLOT_MS;
      }
      await gladys.publishSceneEvent(CHEAP_PRICE_TRIGGER, {
        price: round4(price * 100),
        threshold: config.cheap_threshold_ct,
        until: new Date(end).toISOString(),
      });
    }
    wasCheap = cheap;
  }

  return { book, snapshot, range, cheapestWindow, sync, checkCheap, priceNow };
}

// The instance used by the running integration.
export const service = createService();
