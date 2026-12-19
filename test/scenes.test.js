import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { normalizeConfig } from '../src/config.js';
import { DAY_START, HOUR, NOW, createTestService } from './fixtures.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const newGladys = () => createFakeGladys({ energyCalendars: { 'spot-de': [] } });
const declaration = (key) => manifest.scene_actions.find((action) => action.key === key);

test('refresh_prices reloads the prices and returns declared outputs only', async () => {
  const gladys = newGladys();
  const { service } = createTestService();
  const outputs = await SCENE_ACTIONS.refresh_prices(gladys, { config, service, now: NOW });
  assert.equal(outputs.prices_until, new Date(DAY_START + 48 * HOUR).toISOString());
  assert.equal(outputs.current_price, 28.56);
  const declared = declaration('refresh_prices').outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), declared.sort());
});

test('find_cheapest_window returns the cheapest consecutive hours', async () => {
  const gladys = newGladys();
  const { service } = createTestService();
  const outputs = await SCENE_ACTIONS.find_cheapest_window(gladys, {
    fields: { hours: 2, within_hours: 24 },
    config,
    service,
    now: NOW,
  });
  // Hours 02 and 03 (82 and -10 EUR/MWh) of the next day: the cheapest pair.
  assert.equal(outputs.found, true);
  assert.equal(outputs.starts_at, new Date(DAY_START + 26 * HOUR).toISOString());
  assert.equal(outputs.ends_at, new Date(DAY_START + 28 * HOUR).toISOString());
  // mean spot 0.036 EUR/kWh -> (0.036 + 0.15) * 1.19 = 22.134 ct
  assert.equal(outputs.average_price, 22.134);
  const declared = declaration('find_cheapest_window').outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), declared.sort());
});

test('find_cheapest_window applies the field defaults and bounds', async () => {
  const gladys = newGladys();
  const { service } = createTestService();
  const outputs = await SCENE_ACTIONS.find_cheapest_window(gladys, {
    fields: { hours: 99 },
    config,
    service,
    now: NOW,
  });
  assert.equal(
    Date.parse(outputs.ends_at) - Date.parse(outputs.starts_at),
    12 * HOUR,
    'hours is capped at 12',
  );
});

test('find_cheapest_window reports no window instead of failing', async () => {
  const gladys = newGladys();
  const { service } = createTestService({ hours: 11 });
  const outputs = await SCENE_ACTIONS.find_cheapest_window(gladys, {
    fields: { hours: 6, within_hours: 24 },
    config,
    service,
    now: NOW,
  });
  assert.equal(outputs.found, false);
});

test('the scene actions run through the fake Gladys', async () => {
  const gladys = newGladys();
  const { service } = createTestService();
  gladys.onSceneAction('find_cheapest_window', (fields) =>
    SCENE_ACTIONS.find_cheapest_window(gladys, { fields, config, service, now: NOW }),
  );
  const ack = await gladys.fake.sceneAction('find_cheapest_window', { hours: 1 });
  assert.equal(ack.success, true);
  assert.equal(ack.data.outputs.found, true);
});

test('the test_provider button answers in the four languages', async () => {
  const gladys = newGladys();
  const { service } = createTestService();
  const message = await ACTIONS.test_provider(gladys, { config, service, now: NOW });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /28\.56 ct\/kWh/);
  }
});
