import type { Page } from '@playwright/test';
import type { LeaveRequestCriteria } from '../models/LeaveRequest';
import { formatEmployeeNameForSearch } from '../utils/employeeUtils';

export class LeaveSearchPanel {
  private readonly searchButton;

  constructor(private readonly page: Page) {
    this.searchButton = page.getByRole('button', { name: /^search$/i });
  }

  async searchRequest(
    criteria: LeaveRequestCriteria,
    requireEmployeeNameFilter = false,
  ): Promise<void> {
    let employeeNameFilterApplied = false;
    if (criteria.employeeName) {
      employeeNameFilterApplied = await this.fillIfPresent(
        /employee name|employee/i,
        formatEmployeeNameForSearch(criteria.employeeName),
      );
    }
    if (requireEmployeeNameFilter && !employeeNameFilterApplied) {
      throw new Error(
        'The manager leave search must expose an Employee Name filter.',
      );
    }
    await this.selectIfPresent(/leave type/i, criteria.leaveType);
    await this.fillIfPresent(/from date/i, criteria.fromDate);
    await this.fillIfPresent(/to date/i, criteria.toDate);
    if (criteria.requestId) {
      await this.fillIfPresent(/request id|reference id/i, criteria.requestId);
    }

    await this.searchButton.click();
  }

  private async fillIfPresent(label: RegExp, value: string): Promise<boolean> {
    const input = this.page.getByLabel(label);
    if ((await input.count()) > 0) {
      await input.first().fill(value);
      return true;
    }
    return false;
  }

  private async selectIfPresent(label: RegExp, value: string): Promise<void> {
    const control = this.page.getByLabel(label);
    if ((await control.count()) === 0) {
      return;
    }

    const firstControl = control.first();
    const tagName = await firstControl.evaluate((element) => element.tagName.toLowerCase());
    if (tagName === 'select') {
      await firstControl.selectOption({ label: value });
      return;
    }

    await firstControl.click();
    const option = this.page.getByRole('option', { name: value, exact: true });
    await option.waitFor({ state: 'visible' });
    await option.click();
  }
}
