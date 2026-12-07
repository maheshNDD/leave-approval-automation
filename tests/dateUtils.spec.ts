import { expect, test } from '@playwright/test';
import { getFutureBusinessDate, normalizeDate } from '../src/utils/dateUtils';

test('future leave dates move forward to a weekday', () => {
  expect(getFutureBusinessDate(14, new Date('2026-01-10T12:00:00Z'))).toBe('2026-01-26');
});

test('ambiguous numeric date is resolved against the known request date', () => {
  expect(normalizeDate('01/02/2026', '2026-01-02')).toBe('2026-01-02');
});
