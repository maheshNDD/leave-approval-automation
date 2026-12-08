import { expect, test } from '@playwright/test';
import { MyLeavePage } from '../src/pages/MyLeavePage';

const requestCriteria = {
  employeeName: 'ArnoldJohn',
  leaveType: 'CAN - Personal',
  fromDate: '2026-12-19',
  toDate: '2026-12-21',
};

test('cancels the exact approved request and confirms its status changes', async ({ page }) => {
  await page.setContent(`
    <table>
      <thead>
        <tr>
          <th>Employee Name</th>
          <th>Leave Type</th>
          <th>From Date</th>
          <th>To Date</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Arnold John</td>
          <td>CAN - Personal</td>
          <td>2026-12-19</td>
          <td>2026-12-21</td>
          <td data-status>Approved</td>
          <td><button onclick="this.closest('tr').querySelector('[data-status]').textContent = 'Cancelled'">Cancel</button></td>
        </tr>
      </tbody>
    </table>
  `);

  const myLeavePage = new MyLeavePage(page);
  const cancelledStatus = await myLeavePage.cancelRequest(requestCriteria);

  expect(cancelledStatus).toMatch(/^cancell?ed$/i);
  await expect(await myLeavePage.verifyStatus(requestCriteria)).toBe(cancelledStatus);
});
