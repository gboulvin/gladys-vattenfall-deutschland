import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPriceBook } from '../src/priceBook.js';
import { SLOT_MS } from '../src/spot.js';
import { DAY_START, HOUR, NOW, createTestService, fakeFetch } from './fixtures.js';

test('the first refresh loads the prices, the next one is not due', async () => {
  const calls = [];
  const { book } = createTestService({ calls });
  const first = await book.refresh();
  assert.equal(first.fetched, true);
  assert.equal(first.previousEnd, 0);
  assert.equal(first.end, DAY_START + 48 * HOUR);
  assert.equal(book.priceAt(NOW), 0.09);
  const second = await book.refresh();
  assert.equal(second.fetched, false);
  assert.equal(calls.length, 1);
});

test('a refresh is retried every 10 minutes while tomorrow is unknown', async () => {
  const calls = [];
  const { book, clock } = createTestService({ hours: 24, now: DAY_START + 14 * HOUR, calls });
  await book.refresh();
  clock.now += 5 * 60 * 1000;
  assert.equal((await book.refresh()).fetched, false);
  clock.now += 6 * 60 * 1000;
  assert.equal((await book.refresh()).fetched, true);
});

test('a refresh reports only the slots that changed', async () => {
  const { book } = createTestService();
  await book.refresh();
  const again = await book.refresh({ force: true });
  assert.deepEqual(again.changed, []);
});

test('a provider failure throws and keeps the book', async () => {
  let fail = false;
  const ok = fakeFetch();
  const book = createPriceBook({
    fetchImpl: (url) => (fail ? Promise.reject(new Error('offline')) : ok(url)),
    now: () => NOW,
  });
  await book.refresh();
  fail = true;
  await assert.rejects(book.refresh({ force: true }), /offline/);
  assert.equal(book.priceAt(NOW), 0.09);
});

test('ensureRange fetches missing history and throws when it stays unknown', async () => {
  const { book } = createTestService();
  await book.ensureRange(DAY_START, DAY_START + 2 * HOUR);
  assert.equal(book.priceAt(DAY_START + SLOT_MS), 0.08);
  await assert.rejects(
    book.ensureRange(DAY_START + 100 * HOUR, DAY_START + 101 * HOUR),
    /not available/,
  );
});
