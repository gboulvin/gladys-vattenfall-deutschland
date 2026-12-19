import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { TARIFF_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, createTestService } from './fixtures.js';

const gladys = createFakeGladys({ energyCalendars: { 'spot-de': [] } });
const config = normalizeConfig();
const widget = WIDGETS[TARIFF_STATUS_WIDGET];

async function getContent(service) {
  await service.sync(gladys, config);
  return widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
    service,
    now: NOW,
  });
}

test('the tariff_status content is rendered exactly as sent', async () => {
  const { service } = createTestService();
  // [] = nothing the core would drop, truncate or trim to the content budget.
  assert.deepEqual(validateWidgetContent(await getContent(service)), []);
});

test('the content stays valid when no price is known', async () => {
  const { service } = createTestService({ hours: 1, now: NOW });
  const content = await widget.get(gladys, { config, language: 'en', service, now: NOW });
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the live tile references a feature the integration publishes', async () => {
  const { service } = createTestService();
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((device) =>
      device.features.map((feature) => feature.external_id),
    ),
  );
  const tiles = (await getContent(service)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button reloads the prices and answers a short toast', async () => {
  const { service } = createTestService();
  const buttons = (await getContent(service)).components.filter((c) => c.type === 'button');
  assert.ok(buttons.length > 0);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params ?? {},
      settings: {},
      config,
      service,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
