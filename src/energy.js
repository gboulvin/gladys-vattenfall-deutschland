// -----------------------------------------------------------------------------
// Energy contract: the "Vattenfall dynamic tariff" template is delegated, so
// Gladys asks the integration for the cost of each half-hour of consumption
// (onEnergyPrice) and for the current price (onEnergyCurrent). The cost is
// deterministic: the same spot prices always give the same answer, and a
// period without prices throws (the core retries) instead of costing zero.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { slotStart } from './priceBook.js';
import { SLOT_MS } from './spot.js';
import { grossPrice, tariffInputs } from './tariff.js';
import { service as defaultService } from './service.js';

const logger = createLogger({ name: 'energy' });

// Template key of the manifest `energy_contracts.templates`. Keys are forever.
export const TEMPLATE_KEY = 'vattenfall-dynamic';
const HALF_HOUR_MS = 2 * SLOT_MS;

const round6 = (value) => Math.round(value * 1_000_000) / 1_000_000;

/** Net spot price of a half-hour interval: the mean of its two slots. */
function halfHourSpot(book, startMs) {
  return (book.priceAt(startMs) + book.priceAt(startMs + SLOT_MS)) / 2;
}

export async function priceIntervals({ contract, intervals }, service = defaultService) {
  const { book } = service;
  const starts = intervals.map((interval) => slotStart(Date.parse(interval.starts_at)));
  const from = Math.min(...starts);
  const to = Math.max(...starts) + HALF_HOUR_MS;
  logger.info(`Pricing ${intervals.length} interval(s)`);
  await book.ensureRange(from, to);
  const inputs = tariffInputs(contract.inputs);
  return intervals.map(({ starts_at: startsAt, kwh }, index) => ({
    starts_at: startsAt,
    // A negative spot price is a credit on the market, but the core only
    // accepts a cost >= 0: the bill is floored at zero.
    cost: round6(Math.max(0, kwh * grossPrice(halfHourSpot(book, starts[index]), inputs))),
    label: 'Spot',
  }));
}

export async function currentPrice({ contract }, service = defaultService, now = Date.now()) {
  const { book } = service;
  try {
    await book.refresh();
  } catch (err) {
    // Serve what the book holds: a stale price beats none on the dashboard.
    logger.warn(`Refresh failed: ${err.message}`);
  }
  const inputs = tariffInputs(contract.inputs);
  const current = book.priceAt(now);
  if (current === undefined) {
    return { price: null };
  }
  const nextStart = slotStart(now) + SLOT_MS;
  const next = book.priceAt(nextStart);
  return {
    price: round6(grossPrice(current, inputs)),
    valid_until: new Date(nextStart).toISOString(),
    next_price: next === undefined ? null : round6(grossPrice(next, inputs)),
    label: 'Spot',
    next_label: 'Spot',
  };
}
