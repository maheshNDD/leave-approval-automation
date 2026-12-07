import { expect, test } from '@playwright/test';
import { LeaveTable } from '../src/pages/LeaveTable';

const requestCriteria = {
  employeeName: 'Taylor Jordan',
  leaveType: 'Annual Leave',
  fromDate: '2027-01-18',
  toDate: '2027-01-18',
};

test('matches the exact employee, leave type, and date rather than the newest row', async ({
  page,
}) => {
  await page.setContent(`
    <table>
      <thead>
        <tr>
          <th>Employee Name</th>
          <th>Leave Type</th>
          <th>From Date</th>
          <th>To Date</th>
          <th>Request ID</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Other Employee</td><td>Annual Leave</td><td>2027-01-18</td><td>2027-01-18</td><td>R-9</td><td>Pending</td></tr>
        <tr><td>Taylor Jordan</td><td>Annual Leave</td><td>2027-01-20</td><td>2027-01-20</td><td>R-8</td><td>Pending</td></tr>
        <tr><td>Taylor Jordan</td><td>Annual Leave</td><td>2027-01-18</td><td>2027-01-18</td><td>R-7</td><td>Pending</td></tr>
      </tbody>
    </table>
  `);

  const rows = await new LeaveTable(page).findMatchingRows(requestCriteria);

  expect(rows).toHaveLength(1);
  expect(rows[0]!.request.requestId).toBe('R-7');
});

test('returns ambiguity instead of selecting one of multiple exact matches', async ({ page }) => {
  await page.setContent(`
    <table>
      <thead>
        <tr>
          <th>Employee Name</th>
          <th>Leave Type</th>
          <th>From Date</th>
          <th>To Date</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Taylor Jordan</td><td>Annual Leave</td><td>2027-01-18</td><td>2027-01-18</td><td>Pending</td></tr>
        <tr><td>Taylor Jordan</td><td>Annual Leave</td><td>2027-01-18</td><td>2027-01-18</td><td>Pending</td></tr>
      </tbody>
    </table>
  `);

  const rows = await new LeaveTable(page).findMatchingRows(requestCriteria);

  expect(rows).toHaveLength(2);
});

test('does not accept a matching date when the visible request ID conflicts', async ({ page }) => {
  await page.setContent(`
    <table>
      <thead>
        <tr>
          <th>Employee Name</th>
          <th>Leave Type</th>
          <th>From Date</th>
          <th>To Date</th>
          <th>Request ID</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Taylor Jordan</td><td>Annual Leave</td><td>2027-01-18</td><td>2027-01-18</td><td>R-8</td><td>Pending</td></tr>
      </tbody>
    </table>
  `);

  const rows = await new LeaveTable(page).findMatchingRows({
    ...requestCriteria,
    requestId: 'R-7',
  });

  expect(rows).toHaveLength(0);
});
