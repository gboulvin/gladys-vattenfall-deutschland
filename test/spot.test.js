import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchSpotPrices, parseSpotPrices, SLOT_MS } from '../src/spot.js';
import { DAY_START, HOUR, fakeFetch } from './fixtures.js';

test('an hourly product is split in four 15-minute slots, EUR/MWh become EUR/kWh', () => {
  const slots = parseSpotPrices({
    data: [{ start_timestamp: DAY_START, end_timestamp: DAY_START + HOUR, marketprice: 120 }],
  });
  assert.equal(slots.length, 4);
  assert.equal(slots[1].start, DAY_START + SLOT_MS);
  assert.equal(slots[0].price, 0.12);
});

test('invalid entries are ignored', () => {
  const slots = parseSpotPrices({
    data: [
      { start_timestamp: 'x', end_timestamp: 2, marketprice: 1 },
      { start_timestamp: 5, end_timestamp: 5, marketprice: 1 },
      { start_timestamp: 0, end_timestamp: SLOT_MS, marketprice: null },
    ],
  });
  // null -> Number(null) = 0 is a legitimate price, the rest is dropped
  assert.equal(slots.length, 1);
  assert.deepEqual(parseSpotPrices(undefined), []);
});

test('fetchSpotPrices queries the range and returns sorted slots', async () => {
  const calls = [];
  const slots = await fetchSpotPrices(
    { start: DAY_START, end: DAY_START + 2 * HOUR },
    fakeFetch({ calls }),
  );
  assert.equal(slots.length, 8);
  assert.match(calls[0], /^https:\/\/api\.awattar\.de\/v1\/marketdata\?start=\d+&end=\d+$/);
});

test('an HTTP error throws', async () => {
  const failing = async () => ({ ok: false, status: 503 });
  await assert.rejects(fetchSpotPrices({ start: 0, end: 1 }, failing), /HTTP 503/);
});
