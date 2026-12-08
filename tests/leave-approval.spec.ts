import { expect, test } from '@playwright/test';
import { ApplyLeavePage } from '../src/pages/ApplyLeavePage';
import { DashboardPage } from '../src/pages/DashboardPage';
import { LeaveEntitlementsPage } from '../src/pages/LeaveEntitlementsPage';
import { LeaveRequestsPage } from '../src/pages/LeaveRequestsPage';
import { LoginPage } from '../src/pages/LoginPage';
import { MyLeavePage } from '../src/pages/MyLeavePage';
import type { LeaveRequest } from '../src/models/LeaveRequest';
import { getAppConfig, hasRequiredEnvironment } from '../src/utils/config';
import { Logger } from '../src/utils/logger';

const leavePeriod = {
  fromDate: '2026-12-19',
  toDate: '2026-12-21',
};

test('employee leave request is approved and visible to the employee', async ({ page }) => {
  test.skip(
    !hasRequiredEnvironment(),
    'Configure BASE_URL, employee name and credentials, and manager credentials in .env to run this E2E flow.',
  );
  const config = getAppConfig();
  const leaveYear = Number(leavePeriod.fromDate.slice(0, 4));

  await page.goto(config.baseUrl);
  const loginPage = new LoginPage(page);
  const dashboardPage = new DashboardPage(page);
  const entitlementsPage = new LeaveEntitlementsPage(page);

  await loginPage.login(config.managerUsername, config.managerPassword);
  await dashboardPage.navigateToEmployeeEntitlements();
  const originalBalance = await entitlementsPage.searchAndReadBalance(
    config.employeeName,
    config.leaveType,
    leaveYear,
  );
  expect(originalBalance).toBeGreaterThan(0);
  Logger.info('Captured Original Leave Balance', {
    employeeName: config.employeeName,
    leaveType: config.leaveType,
    balance: originalBalance,
  });
  await loginPage.logout();

  // ============================================
  // EMPLOYEE LEAVE SUBMISSION
  // ============================================
  await loginPage.login(config.employeeUsername, config.employeePassword);
  Logger.info('Employee Login Successful');

  await dashboardPage.navigateToApplyLeave();
  Logger.info('Navigated to Leave Application Page');

  const applyLeavePage = new ApplyLeavePage(page, config.employeeName);
  let request: LeaveRequest = await applyLeavePage.applyForLeave(
    leavePeriod.fromDate,
    leavePeriod.toDate,
    config.leaveType,
  );
  request.status = 'Pending';
  expect(await applyLeavePage.isSuccessMessageVisible()).toBe(true);
  Logger.info('Leave Applied Successfully', {
    leaveType: request.leaveType,
    fromDate: request.fromDate,
    toDate: request.toDate,
  });

  await dashboardPage.navigateToMyLeave();
  const myLeavePage = new MyLeavePage(page);
  await myLeavePage.searchRequest(request);
  const createdMatches = await myLeavePage.findRequest(request);
  expect(createdMatches).toHaveLength(1);

  const createdRequest = createdMatches[0]!;
  request = {
    ...request,
    ...createdRequest,
    employeeName: createdRequest.employeeName ?? request.employeeName,
    requestId: createdRequest.requestId ?? request.requestId,
  };
  expect(request.leaveType).not.toBe('');
  expect(request.fromDate).not.toBe('');
  expect(request.toDate).not.toBe('');
  expect(request.status).not.toBe('');
  expect(request.requestId || request.employeeName).toBeTruthy();
  Logger.info('Captured Request Details', {
    requestId: request.requestId ?? null,
    employeeName: request.employeeName ?? null,
    leaveType: request.leaveType,
    fromDate: request.fromDate,
    toDate: request.toDate,
    status: request.status,
  });

  await loginPage.logout();

  // ============================================
  // MANAGER APPROVAL WORKFLOW
  // ============================================
  await loginPage.login(config.managerUsername, config.managerPassword);
  Logger.info('Manager Logged In');
  await dashboardPage.navigateToLeaveRequests();

  const leaveRequestsPage = new LeaveRequestsPage(page);
  await leaveRequestsPage.searchRequest(request);
  const pendingStatus = await leaveRequestsPage.getRequestStatus(request);
  expect(pendingStatus).not.toBe('');
  Logger.info('Request Located', {
    requestId: request.requestId ?? null,
    employeeName: request.employeeName ?? null,
    status: pendingStatus,
  });

  await leaveRequestsPage.approveRequest(request);
  const approvedStatus = await leaveRequestsPage.getRequestStatus({
    ...request,
    status: 'Approved',
  });
  expect(approvedStatus).toBe('Approved');
  request.status = approvedStatus;
  Logger.info('Request Approved', { requestId: request.requestId ?? null });

  await dashboardPage.navigateToEmployeeEntitlements();
  const remainingBalance = await entitlementsPage.searchAndReadBalance(
    config.employeeName,
    config.leaveType,
    leaveYear,
  );
  expect(remainingBalance).toBeCloseTo(originalBalance - 1, 2);
  Logger.info('Verified Leave Balance Decreased', {
    employeeName: config.employeeName,
    leaveType: config.leaveType,
    originalBalance,
    remainingBalance,
  });
  await loginPage.logout();

  // ============================================
  // EMPLOYEE APPROVAL VERIFICATION
  // ============================================
  await loginPage.login(config.employeeUsername, config.employeePassword);
  Logger.info('Employee Logged In For Approval Verification');
  await dashboardPage.navigateToMyLeave();
  await myLeavePage.searchRequest(request);
  const finalStatus = await myLeavePage.verifyStatus(request);
  expect(finalStatus).toBe('Approved');
  Logger.info('Employee Confirmation Successful', {
    requestId: request.requestId ?? null,
    status: finalStatus,
  });

  const cancelledStatus = await myLeavePage.cancelRequest(request);
  expect(cancelledStatus).toMatch(/^cancell?ed$/i);
  request.status = cancelledStatus;
  Logger.info('Cancelled Approved Leave For Test Cleanup', {
    requestId: request.requestId ?? null,
    status: cancelledStatus,
  });
  await loginPage.logout();

  await loginPage.login(config.managerUsername, config.managerPassword);
  await dashboardPage.navigateToEmployeeEntitlements();
  const restoredBalance = await entitlementsPage.searchAndReadBalance(
    config.employeeName,
    config.leaveType,
    leaveYear,
  );
  expect(restoredBalance).toBeCloseTo(originalBalance, 2);
  Logger.info('Verified Leave Balance Restored After Cancellation', {
    employeeName: config.employeeName,
    leaveType: config.leaveType,
    originalBalance,
    restoredBalance,
  });
  await loginPage.logout();
});
