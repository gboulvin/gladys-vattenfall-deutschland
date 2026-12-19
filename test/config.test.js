import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ markup_ct_per_kwh: '12.5', vat_percent: '7' });
  assert.equal(config.markup_ct_per_kwh, 12.5);
  assert.equal(config.vat_percent, 7);
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  const config = normalizeConfig({ cheap_threshold_ct: 'abc', vat_percent: -3 });
  assert.equal(config.cheap_threshold_ct, DEFAULT_CONFIG.cheap_threshold_ct);
  assert.equal(config.vat_percent, 0);
});
