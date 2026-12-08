import { expect, test } from '@playwright/test';
import {
  employeeNameMatches,
  formatEmployeeNameForSearch,
} from '../src/utils/employeeUtils';

test('matches employee names regardless of spacing and formats camel-case search names', () => {
  expect(formatEmployeeNameForSearch('ArnoldJohn')).toBe('Arnold John');
  expect(employeeNameMatches('Arnold John', 'ArnoldJohn')).toBe(true);
});
