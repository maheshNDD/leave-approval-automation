import { expect, test } from '@playwright/test';
import { LeaveEntitlementsPage } from '../src/pages/LeaveEntitlementsPage';

test('reads the balance for the exact employee and leave type', async ({ page }) => {
  await page.setContent(`
    <table>
      <thead>
        <tr>
          <th>Employee Name</th>
          <th>Leave Type</th>
          <th>Entitlement</th>
          <th>Used</th>
          <th>Balance</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Other Employee</td><td>CAN - Personal</td><td>10.00</td><td>0.00</td><td>10.00</td></tr>
        <tr><td>Arnold John</td><td>CAN - Vacation</td><td>10.00</td><td>0.00</td><td>10.00</td></tr>
        <tr><td>Arnold John</td><td>CAN - Personal</td><td>5.00</td><td>1.00</td><td>4.00</td></tr>
      </tbody>
    </table>
  `);

  const balance = await new LeaveEntitlementsPage(page).readBalance(
    'ArnoldJohn',
    'CAN - Personal',
  );

  expect(balance).toBe(4);
});

test('reports when no employee autocomplete suggestion matches the configured name', async ({
  page,
}) => {
  await page.setContent(`
    <input placeholder="Type for hints...">
    <div role="listbox">
      <div role="option">Different Employee</div>
    </div>
  `);

  await expect(
    new LeaveEntitlementsPage(page).searchAndReadBalance(
      'ArnoldJohn',
      'CAN - Personal',
      2027,
    ),
  ).rejects.toThrow('No employee suggestion matched "ArnoldJohn"');
});
