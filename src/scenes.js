// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), registered by index.js with
// `gladys.onSceneAction(key, ...)`. Fields arrive resolved (defaults applied);
// the result is an object of the declared scalar `outputs`. Scene TRIGGERS are
// fired from src/service.js (cheap price, new prices).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { service as defaultService } from './service.js';
import { round4 } from './tariff.js';

const logger = createLogger({ name: 'scenes' });

const HOURS_RANGE = { min: 1, max: 12, default: 2 };
const WITHIN_RANGE = { min: 1, max: 48, default: 24 };

function boundedInt(value, { min, max, default: fallback }) {
  const number = Math.round(Number(value ?? fallback));
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

export const SCENE_ACTIONS = {
  // Force a reload of the spot prices.
  async refresh_prices(gladys, { config, service = defaultService, now = Date.now() }) {
    logger.info('Scene action refresh_prices');
    const { end } = await service.sync(gladys, config, { force: true });
    const { current } = service.snapshot(config, now);
    return {
      prices_until: end > 0 ? new Date(end).toISOString() : '',
      current_price: current === null ? 0 : round4(current * 100),
    };
  },

  // Find the cheapest run of consecutive hours, e.g. to start a dishwasher.
  async find_cheapest_window(
    gladys,
    { fields, config, service = defaultService, now = Date.now() },
  ) {
    const hours = boundedInt(fields.hours, HOURS_RANGE);
    const withinHours = boundedInt(fields.within_hours, WITHIN_RANGE);
    logger.info(`Scene action find_cheapest_window <- ${hours} h within ${withinHours} h`);
    await service
      .sync(gladys, config)
      .catch((err) => logger.warn(`Refresh failed: ${err.message}`));
    const window = service.cheapestWindow(config, hours, withinHours, now);
    if (window === null) {
      return { found: false, starts_at: '', ends_at: '', average_price: 0 };
    }
    return {
      found: true,
      starts_at: new Date(window.start).toISOString(),
      ends_at: new Date(window.end).toISOString(),
      average_price: round4(window.average * 100),
    };
  },
};
