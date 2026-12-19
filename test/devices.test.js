import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { tariff } from '../src/devices/tariff.js';
import { normalizeConfig } from '../src/config.js';
import { createPriceBook } from '../src/priceBook.js';
import { createService } from '../src/service.js';
import { DAY_START, HOUR, NOW, createTestService, fakeFetch } from './fixtures.js';

const config = normalizeConfig();
const newGladys = () => createFakeGladys({ energyCalendars: { 'spot-de': [] } });

test('every feature carries name, min, max, read_only and has_feedback', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  // The fake Gladys validates the payload like the core does (400 otherwise).
  await gladys.publishDiscoveredDevices(devices);
  for (const feature of devices.flatMap((device) => device.features)) {
    assert.ok(feature.name);
    assert.equal(typeof feature.min, 'number');
    assert.equal(typeof feature.max, 'number');
    assert.equal(feature.read_only, true);
    assert.equal(feature.has_feedback, false);
  }
});

test('external ids come from gladys.externalIds', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(device.external_id, tariff.deviceExternalId(gladys));
  assert.ok(device.external_id.startsWith('ext:test-integration:'));
});

test('a poll publishes the gross current and next prices (EUR/kWh)', async () => {
  const gladys = newGladys();
  const { service } = createTestService();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  await tariff.onPoll(gladys, { config, service, now: NOW });
  const states = gladys.fake.states.map((s) => s.state);
  // 10:00 spot = 90 EUR/MWh = 0.09 EUR/kWh -> (0.09 + 0.15) * 1.19 = 0.2856
  // 10:15 is in the same hour.
  assert.deepEqual(states, [0.2856, 0.2856]);
  assert.equal(gladys.fake.energyCalendars['spot-de'].length, 192);
});

test('a refused calendar does not stop the states', async () => {
  const gladys = createFakeGladys(); // calendar not declared: 403
  const { service } = createTestService();
  await tariff.onPoll(gladys, { config, service, now: NOW });
  assert.equal(gladys.fake.states.length, 2);
});

test('cheap_price_started fires on the falling edge only', async () => {
  const gladys = newGladys();
  const { service, clock } = createTestService();
  const cheap = { ...config, cheap_threshold_ct: 29 }; // 10:00 is 28.56 ct
  const expensive = { ...config, cheap_threshold_ct: 20 };

  await tariff.onPoll(gladys, { config: expensive, service, now: NOW });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  clock.now = NOW;
  await tariff.onPoll(gladys, { config: cheap, service, now: NOW });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'cheap_price_started');
  assert.equal(gladys.fake.sceneEvents[0].data.price, 28.56);
  // Still cheap: no new event.
  await tariff.onPoll(gladys, { config: cheap, service, now: NOW });
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('the first observation never fires, even when cheap', async () => {
  const gladys = newGladys();
  const { service } = createTestService();
  await tariff.onPoll(gladys, {
    config: { ...config, cheap_threshold_ct: 100 },
    service,
    now: NOW,
  });
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('prices_updated fires once when tomorrow prices come out', async () => {
  const gladys = newGladys();
  let hours = 24;
  const clock = { now: DAY_START + 14 * HOUR };
  const book = createPriceBook({
    fetchImpl: (url) => fakeFetch({ hours })(url),
    now: () => clock.now,
  });
  const service = createService({ book });

  await tariff.onPoll(gladys, { config, service, now: clock.now });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'startup is not an update');

  hours = 48;
  clock.now += 11 * 60 * 1000; // past the retry delay
  await tariff.onPoll(gladys, { config, service, now: clock.now });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, 'prices_updated');
  assert.equal(data.slots, 96);
  assert.ok(data.min_price < data.max_price);

  await service.sync(gladys, config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'unchanged prices fire nothing');
});
