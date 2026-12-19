import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { currentPrice, priceIntervals } from '../src/energy.js';
import { DAY_START, HOUR, NOW, createTestService } from './fixtures.js';

const contract = {
  id: 'c1',
  template_key: 'vattenfall-dynamic',
  inputs: { markup_ct_per_kwh: 10, vat_percent: 19 },
  currency: 'EUR',
  timezone: 'Europe/Berlin',
  billing_period_start_day: 1,
};
const iso = (ms) => new Date(ms).toISOString();

test('each half-hour costs kWh x gross price of its slots', async () => {
  const { service } = createTestService();
  const costs = await priceIntervals(
    {
      contract,
      intervals: [
        { starts_at: iso(DAY_START + 10 * HOUR), kwh: 2, max_power_kw: 4 },
        { starts_at: iso(DAY_START + 10.5 * HOUR), kwh: 0, max_power_kw: 0 },
      ],
    },
    service,
  );
  // 10:00 spot 0.09 -> (0.09 + 0.10) * 1.19 = 0.2261 per kWh
  assert.equal(costs.length, 2);
  assert.equal(costs[0].starts_at, iso(DAY_START + 10 * HOUR));
  assert.ok(Math.abs(costs[0].cost - 0.4522) < 1e-9);
  assert.equal(costs[1].cost, 0);
});

test('a negative spot price never gives a negative cost', async () => {
  const { service } = createTestService();
  const costs = await priceIntervals(
    {
      contract: { ...contract, inputs: { markup_ct_per_kwh: -5, vat_percent: 19 } },
      intervals: [{ starts_at: iso(DAY_START + 3 * HOUR), kwh: 1, max_power_kw: 2 }],
    },
    service,
  );
  assert.equal(costs[0].cost, 0);
});

test('pricing is deterministic: a retry gives the same answer', async () => {
  const { service } = createTestService();
  const request = {
    contract,
    intervals: [{ starts_at: iso(DAY_START + 8 * HOUR), kwh: 1.5, max_power_kw: 3 }],
  };
  assert.deepEqual(await priceIntervals(request, service), await priceIntervals(request, service));
});

test('missing prices throw instead of costing zero', async () => {
  const { service } = createTestService();
  await assert.rejects(
    priceIntervals(
      {
        contract,
        intervals: [{ starts_at: iso(DAY_START + 200 * HOUR), kwh: 1, max_power_kw: 1 }],
      },
      service,
    ),
    /not available/,
  );
});

test('the current price carries its validity and the next price', async () => {
  const { service } = createTestService();
  const current = await currentPrice({ contract }, service, NOW);
  assert.ok(Math.abs(current.price - 0.2261) < 1e-9);
  assert.equal(current.valid_until, iso(NOW + 15 * 60 * 1000));
  assert.ok(Math.abs(current.next_price - 0.2261) < 1e-9);
});

test('the current price is null when no price is known', async () => {
  const { service } = createTestService({ hours: 1 });
  assert.deepEqual(await currentPrice({ contract }, service, NOW), { price: null });
});

test('the handlers answer through the fake Gladys acknowledgements', async () => {
  const { service } = createTestService();
  const gladys = createFakeGladys();
  gladys.onEnergyPrice((request) => priceIntervals(request, service));
  gladys.onEnergyCurrent((request) => currentPrice(request, service, NOW));
  const price = await gladys.fake.energyPrice({
    contract,
    billing_period: { starts_at: iso(DAY_START), ends_at: iso(DAY_START + 30 * 24 * HOUR) },
    cumulative_before: { day: 0, month: 0, billing_period: 0 },
    intervals: [{ starts_at: iso(DAY_START + 12 * HOUR), kwh: 1, max_power_kw: 2 }],
  });
  assert.equal(price.success, true);
  assert.equal(price.data.costs.length, 1);
  const current = await gladys.fake.energyCurrent({
    contract,
    billing_period: { starts_at: iso(DAY_START), ends_at: iso(DAY_START + 30 * 24 * HOUR) },
    cumulative: { day: 0, month: 0, billing_period: 0 },
    max_power_kw: 0,
  });
  assert.equal(current.success, true);
});
