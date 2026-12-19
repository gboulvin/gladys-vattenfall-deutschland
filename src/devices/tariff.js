// -----------------------------------------------------------------------------
// Device: the dynamic tariff. Two sensors, the gross price now and the one of
// the next 15-minute slot (EUR/kWh, VAT and surcharges included), refreshed by
// polling. Gladys polls once a minute; the provider is only called when the
// price book is due (see src/priceBook.js).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { round4 } from '../tariff.js';
import {
  CHEAP_PRICE_TRIGGER,
  PRICES_UPDATED_TRIGGER,
  service as defaultService,
} from '../service.js';

const DEVICE_TYPE = 'dynamic-tariff';
const logger = createLogger({ name: DEVICE_TYPE });

// Stable id of the single tariff of the German bidding zone. Never change it.
const PLATFORM_DEVICE_ID = 'de-day-ahead';

const FEATURE = { PRICE_NOW: 'price-now', PRICE_NEXT: 'price-next' };

export const tariff = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: [CHEAP_PRICE_TRIGGER, PRICES_UPDATED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  /** External id of the "price now" feature (used by the dashboard widget). */
  priceNowFeatureId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(FEATURE.PRICE_NOW);
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const priceFeature = (name, key) => ({
      name,
      external_id: ids.feature(key),
      category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
      type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
      unit: DEVICE_FEATURE_UNITS.EURO,
      min: -1,
      max: 5,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
    return {
      name: 'Vattenfall dynamic tariff',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature('Price now (EUR/kWh)', FEATURE.PRICE_NOW),
        priceFeature('Next price (EUR/kWh)', FEATURE.PRICE_NEXT),
      ],
    };
  },

  async onPoll(gladys, { config, service = defaultService, now = Date.now() }) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    await service.sync(gladys, config);
    const { current, next } = service.snapshot(config, now);
    const states = [];
    if (current !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.PRICE_NOW),
        state: round4(current),
      });
    }
    if (next !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.PRICE_NEXT),
        state: round4(next),
      });
    }
    if (states.length > 0) {
      await gladys.publishStates(states);
    }
    await service.checkCheap(gladys, config, now);
    logger.debug(`Polled: ${states.length} state(s) published`);
  },
};
