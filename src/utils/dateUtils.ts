const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function getFutureBusinessDate(daysAhead = 14, today = new Date()): string {
  if (!Number.isInteger(daysAhead) || daysAhead < 1) {
    throw new RangeError('daysAhead must be a positive integer');
  }

  const date = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  date.setUTCDate(date.getUTCDate() + daysAhead);

  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() + 1);
  }

  return date.toISOString().slice(0, 10);
}

export function normalizeDate(value: string, expectedDate?: string): string | undefined {
  const text = value.trim();
  if (ISO_DATE_PATTERN.test(text)) {
    return text;
  }

  const yearFirst = text.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (yearFirst) {
    return toIsoDate(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]));
  }

  const dayFirst = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dayFirst) {
    const first = Number(dayFirst[1]);
    const second = Number(dayFirst[2]);
    const year = Number(dayFirst[3]);

    if (first > 12) {
      return toIsoDate(year, second, first);
    }
    if (second > 12) {
      return toIsoDate(year, first, second);
    }

    const possibleDates = [
      toIsoDate(year, first, second),
      toIsoDate(year, second, first),
    ].filter((date): date is string => date !== undefined);
    if (expectedDate && possibleDates.includes(expectedDate)) {
      return expectedDate;
    }
  }

  return undefined;
}

function toIsoDate(year: number, month: number, day: number): string | undefined {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined;
  }

  return date.toISOString().slice(0, 10);
}
