import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatCents, grossPrice, round4, tariffInputs } from '../src/tariff.js';

test('gross price = (spot + surcharges) * (1 + VAT)', () => {
  // 10 ct spot + 15 ct surcharges = 25 ct net, +19 % = 29.75 ct
  assert.ok(Math.abs(grossPrice(0.1, { markup_ct_per_kwh: 15, vat_percent: 19 }) - 0.2975) < 1e-9);
});

test('defaults apply for missing or invalid inputs', () => {
  assert.deepEqual(tariffInputs(), { markup_ct_per_kwh: 15, vat_percent: 19 });
  assert.deepEqual(tariffInputs({ markup_ct_per_kwh: 'x', vat_percent: -1 }), {
    markup_ct_per_kwh: 15,
    vat_percent: 19,
  });
  assert.equal(tariffInputs({ vat_percent: 0 }).vat_percent, 0);
});

test('a negative spot price lowers the gross price', () => {
  assert.ok(grossPrice(-0.02) < grossPrice(0));
});

test('rounding and formatting', () => {
  assert.equal(round4(0.123456), 0.1235);
  assert.equal(formatCents(0.2975), '29.75 ct/kWh');
});
