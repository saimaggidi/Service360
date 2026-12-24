import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDateFromDuration } from '../../lib/next-service-date.ts';

test('computeDateFromDuration calculates exact days and months from anchor date', () => {
  assert.equal(computeDateFromDuration('30d', '2026-01-01'), '2026-01-31');
  assert.equal(computeDateFromDuration('45d', '2026-01-01'), '2026-02-15');
  assert.equal(computeDateFromDuration('60d', '2026-01-01'), '2026-03-02');
  assert.equal(computeDateFromDuration('90d', '2026-01-01'), '2026-04-01');
  assert.equal(computeDateFromDuration('120d', '2026-01-01'), '2026-05-01');
  assert.equal(computeDateFromDuration('180d', '2026-01-01'), '2026-06-30');
  assert.equal(computeDateFromDuration('6m', '2026-01-15'), '2026-07-15');
  assert.equal(computeDateFromDuration('9m', '2026-01-15'), '2026-10-15');
  assert.equal(computeDateFromDuration('12m', '2026-01-15'), '2027-01-15');
  assert.equal(computeDateFromDuration('18m', '2026-01-15'), '2027-07-15');
  assert.equal(computeDateFromDuration('24m', '2026-01-15'), '2028-01-15');
  assert.equal(computeDateFromDuration('custom', '2026-01-15'), '');
});
