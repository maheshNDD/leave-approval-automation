import { expect, test } from '@playwright/test';
import { LeaveTable } from '../src/pages/LeaveTable';

const requestCriteria = {
  employeeName: "ArnoldJohn",
  leaveType: "CAN - Personal",
  fromDate: "2026-12-19",
  toDate: "2026-12-21",
};

test("matches the exact employee, leave type, and date rather than the newest row", async ({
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
        <tr><td>Other Employee</td><td>CAN - Personal</td><td>${requestCriteria.fromDate}</td><td>${requestCriteria.toDate}</td><td>R-9</td><td>Pending</td></tr>
        <tr><td>ArnoldJohn</td><td>CAN - Personal</td><td>${addDays(requestCriteria.fromDate, 1)}</td><td>${addDays(requestCriteria.fromDate, 1)}</td><td>R-8</td><td>Pending</td></tr>
        <tr><td>ArnoldJohn</td><td>CAN - Personal</td><td>${requestCriteria.fromDate}</td><td>${requestCriteria.toDate}</td><td>R-7</td><td>Pending</td></tr>
      </tbody>
    </table>
  `);

  const rows = await new LeaveTable(page).findMatchingRows(requestCriteria);

  expect(rows).toHaveLength(1);
  expect(rows[0]!.request.requestId).toBe("R-7");
});

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

test("returns ambiguity instead of selecting one of multiple exact matches", async ({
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
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>ArnoldJohn</td><td>CAN - Personal</td><td>${requestCriteria.fromDate}</td><td>${requestCriteria.toDate}</td><td>Pending</td></tr>
        <tr><td>ArnoldJohn</td><td>CAN - Personal</td><td>${requestCriteria.fromDate}</td><td>${requestCriteria.toDate}</td><td>Pending</td></tr>
      </tbody>
    </table>
  `);

  const rows = await new LeaveTable(page).findMatchingRows(requestCriteria);

  expect(rows).toHaveLength(2);
});

test("does not accept a matching date when the visible request ID conflicts", async ({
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
        <tr><td>ArnoldJohn</td><td>CAN - Personal</td><td>${requestCriteria.fromDate}</td><td>${requestCriteria.toDate}</td><td>R-8</td><td>Pending</td></tr>
      </tbody>
    </table>
  `);

  const rows = await new LeaveTable(page).findMatchingRows({
    ...requestCriteria,
    requestId: "R-7",
  });

  expect(rows).toHaveLength(0);
});

test("selects the pending request when a cancelled request from an earlier run remains", async ({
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
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>ArnoldJohn</td><td>CAN - Personal</td><td>${requestCriteria.fromDate}</td><td>${requestCriteria.toDate}</td><td>Cancelled</td></tr>
        <tr><td>Arnold John</td><td>CAN - Personal</td><td>${requestCriteria.fromDate}</td><td>${requestCriteria.toDate}</td><td>Pending Approval</td></tr>
      </tbody>
    </table>
  `);

  const rows = await new LeaveTable(page).findMatchingRows({
    ...requestCriteria,
    status: "Pending",
  });

  expect(rows).toHaveLength(1);
  expect(rows[0]!.request.status).toBe("Pending Approval");
});
