import { expect, test } from "@playwright/test";
import { LeaveRequestsPage } from "../src/pages/LeaveRequestsPage";

test("requires an employee-name filter even when a request ID is available", async ({
  page,
}) => {
  await page.setContent('<button type="button">Search</button>');

  await expect(
    new LeaveRequestsPage(page).searchRequest({
      employeeName: "ArnoldJohn",
      leaveType: "CAN - Personal",
      fromDate: "2026-12-19",
      toDate: "2026-12-21",
      requestId: "R-7",
    }),
  ).rejects.toThrow("must expose an Employee Name filter");
});
