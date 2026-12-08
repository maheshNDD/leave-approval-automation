import { expect, test } from '@playwright/test';
import { ApplyLeavePage } from '../src/pages/ApplyLeavePage';

const leavePeriod = {
  fromDate: '2026-12-19',
  toDate: '2026-12-21',
};

test('selects the requested leave type instead of the first available option', async ({
  page,
}) => {
  await page.setContent(`
    <label for="leave-type">Leave Type</label>
    <select id="leave-type">
      <option value="">Select</option>
      <option value="can-vacation">CAN - Vacation</option>
      <option value="can-personal">CAN - Personal</option>
    </select>
    <label for="from-date">From Date</label>
    <input id="from-date" type="date">
    <label for="to-date">To Date</label>
    <input id="to-date" type="date">
    <button type="button">Apply</button>
    <p>Leave request submitted successfully. Request ID: R-1</p>
  `);

  const request = await new ApplyLeavePage(page, 'ArnoldJohn').applyForLeave(
    leavePeriod.fromDate,
    leavePeriod.toDate,
    'CAN - Personal',
  );

  await expect(page.getByLabel('Leave Type')).toHaveValue('can-personal');
  await expect(page.getByLabel('From Date')).toHaveValue(leavePeriod.fromDate);
  await expect(page.getByLabel('To Date')).toHaveValue(leavePeriod.toDate);
  expect(request.leaveType).toBe('CAN - Personal');
  expect(request.employeeName).toBe('ArnoldJohn');
  expect(request.fromDate).toBe(leavePeriod.fromDate);
  expect(request.toDate).toBe(leavePeriod.toDate);
});

test('fails before submission when the requested leave type is unavailable', async ({ page }) => {
  await page.setContent(`
    <label for="leave-type">Leave Type</label>
    <select id="leave-type">
      <option value="can-vacation">CAN - Vacation</option>
    </select>
    <label for="from-date">From Date</label>
    <input id="from-date" type="date">
    <label for="to-date">To Date</label>
    <input id="to-date" type="date">
    <button type="button">Apply</button>
  `);

  await expect(
    new ApplyLeavePage(page, 'ArnoldJohn').applyForLeave(
      leavePeriod.fromDate,
      leavePeriod.toDate,
      'CAN - Personal',
    ),
  ).rejects.toThrow('Requested leave type "CAN - Personal" is not uniquely available');
});
