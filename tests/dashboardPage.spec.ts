import { expect, test } from '@playwright/test';
import { DashboardPage } from '../src/pages/DashboardPage';

test('navigates through accessible Leave links', async ({ page }) => {
  await page.setContent(`
    <a href="#leave">Leave</a>
    <a href="#apply">Apply</a>
  `);

  await new DashboardPage(page).navigateToApplyLeave();

  await expect(page).toHaveURL(/#apply$/);
});

test('reports missing Leave navigation instead of timing out on a button', async ({ page }) => {
  await page.setContent('<main>Login page</main>');

  await expect(new DashboardPage(page).navigateToApplyLeave()).rejects.toThrow(
    'Leave navigation was not found',
  );
});
