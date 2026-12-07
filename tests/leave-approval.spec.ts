import { expect, test } from '@playwright/test';
import { ApplyLeavePage } from '../src/pages/ApplyLeavePage';
import { DashboardPage } from '../src/pages/DashboardPage';
import { LeaveRequestsPage } from '../src/pages/LeaveRequestsPage';
import { LoginPage } from '../src/pages/LoginPage';
import { MyLeavePage } from '../src/pages/MyLeavePage';
import type { LeaveRequest } from '../src/models/LeaveRequest';
import { getAppConfig, hasRequiredEnvironment } from '../src/utils/config';
import { Logger } from '../src/utils/logger';

test('employee leave request is approved and visible to the employee', async (
  { page },
  testInfo,
) => {
  test.skip(
    !hasRequiredEnvironment(),
    'Configure BASE_URL and both employee and manager credentials in .env to run this E2E flow.',
  );
  const config = getAppConfig();

  // ============================================
  // EMPLOYEE LEAVE SUBMISSION
  // ============================================
  await page.goto(config.baseUrl);
  const loginPage = new LoginPage(page);
  await loginPage.login(config.employeeUsername, config.employeePassword);
  Logger.info('Employee Login Successful');

  const dashboardPage = new DashboardPage(page);
  await dashboardPage.navigateToApplyLeave();
  Logger.info('Navigated to Leave Application Page');

  const applyLeavePage = new ApplyLeavePage(page, config.employeeName);
  let request: LeaveRequest = await applyLeavePage.applyForLeave(14 + testInfo.retry * 7);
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
  const approvedStatus = await leaveRequestsPage.getRequestStatus(request);
  expect(approvedStatus).toBe('Approved');
  Logger.info('Request Approved', { requestId: request.requestId ?? null });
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
  await loginPage.logout();
});
