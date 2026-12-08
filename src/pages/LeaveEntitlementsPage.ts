import type { Locator, Page } from '@playwright/test';
import {
  employeeNameMatches,
  formatEmployeeNameForSearch,
} from '../utils/employeeUtils';

export class LeaveEntitlementsPage {
  private readonly employeeNameInput;
  private readonly searchButton;
  private readonly table;

  constructor(private readonly page: Page) {
    this.employeeNameInput = page.getByPlaceholder(/type for hints/i);
    this.searchButton = page.getByRole('button', { name: /^search$/i });
    this.table = page.getByRole('table').first();
  }

  async searchAndReadBalance(
    employeeName: string,
    leaveType: string,
    periodYear: number,
  ): Promise<number> {
    await this.selectEmployeeSuggestion(employeeName);

    const leaveTypePlaceholder = this.page.getByText('-- Select --', { exact: true });
    if ((await leaveTypePlaceholder.count()) > 0) {
      await leaveTypePlaceholder.click();
      await this.page.getByRole('option', { name: leaveType, exact: true }).click();
    } else if ((await this.page.getByText(leaveType, { exact: true }).count()) === 0) {
      throw new Error(`Leave type "${leaveType}" is not selected in the entitlement search.`);
    }

    const periodLabel = `${periodYear}-01-01 - ${periodYear}-12-31`;
    const periodControl = this.page.getByText(
      /^\d{4}-01-01 - \d{4}-12-31$/,
    ).first();
    const selectedPeriod = (await periodControl.innerText()).trim();
    if (selectedPeriod !== periodLabel) {
      await periodControl.click();
      const periodOption = this.page.getByRole('option', {
        name: periodLabel,
        exact: true,
      });
      if ((await periodOption.count()) === 0) {
        throw new Error(`Leave period "${periodLabel}" is not available in the application.`);
      }
      await periodOption.click();
    }

    await this.searchButton.click();
    await this.table.waitFor({ state: 'visible' });
    return this.readBalance(employeeName, leaveType);
  }

  async readBalance(employeeName: string, leaveType: string): Promise<number> {
    const headers = (await this.table.getByRole('columnheader').allInnerTexts()).map((text) =>
      text.trim(),
    );
    const employeeColumn = this.findColumn(headers, /^employee(?: name)?$/i, 'employee');
    const leaveTypeColumn = this.findColumn(headers, /^leave type$/i, 'leave type');
    const balanceColumn = this.findColumn(headers, /^balance$/i, 'balance');

    const matchingRows: Locator[] = [];
    for (const row of await this.table.getByRole('row').all()) {
      const cells = (await row.getByRole('cell').allInnerTexts()).map((text) => text.trim());
      if (
        employeeNameMatches(cells[employeeColumn] ?? '', employeeName) &&
        cells[leaveTypeColumn]?.toLocaleLowerCase() === leaveType.toLocaleLowerCase()
      ) {
        matchingRows.push(row);
      }
    }

    if (matchingRows.length !== 1) {
      throw new Error(
        `Expected one entitlement row for "${employeeName}" and "${leaveType}", found ${matchingRows.length}.`,
      );
    }

    const balanceText = (
      await matchingRows[0]!.getByRole('cell').nth(balanceColumn).innerText()
    ).trim();
    const numericBalance = balanceText.replace(/,/g, '').match(/^(-?\d+(?:\.\d+)?)(?:\s+days?)?$/i);
    if (!numericBalance) {
      throw new Error(`Could not parse leave balance value "${balanceText}".`);
    }
    return Number(numericBalance[1]);
  }

  private async selectEmployeeSuggestion(employeeName: string): Promise<void> {
    const searchQueries = [
      ...new Set([employeeName.trim(), formatEmployeeNameForSearch(employeeName)]),
    ];

    for (const query of searchQueries) {
      await this.employeeNameInput.fill(query);
      const options = this.page.getByRole('option');
      try {
        await options.first().waitFor({ state: 'visible', timeout: 5000 });
      } catch (error) {
        if (!(error instanceof Error) || error.name !== 'TimeoutError') {
          throw error;
        }
        continue;
      }

      const searchingOption = this.page.getByRole('option', { name: /^searching/i });
      if (await searchingOption.isVisible()) {
        await searchingOption.waitFor({ state: 'hidden' });
      }

      const optionLabels = (await options.allInnerTexts())
        .map((text) => text.trim())
        .filter((text) => text && !/^(searching|no records found)/i.test(text));
      const matchingOptions = optionLabels.filter((label) =>
        employeeNameMatches(label, employeeName),
      );

      if (matchingOptions.length > 1) {
        throw new Error(
          `Employee name "${employeeName}" matches multiple suggestions; use a more specific EMPLOYEE_NAME.`,
        );
      }
      if (matchingOptions.length === 1) {
        await this.page
          .getByRole('option', { name: matchingOptions[0]!, exact: true })
          .click();
        return;
      }
    }

    throw new Error(
      `No employee suggestion matched "${employeeName}". Check that the employee exists and EMPLOYEE_NAME matches the employee's name.`,
    );
  }

  private findColumn(headers: string[], pattern: RegExp, name: string): number {
    const index = headers.findIndex((header) => pattern.test(header));
    if (index < 0) {
      throw new Error(`Leave entitlements table is missing the "${name}" column.`);
    }
    return index;
  }
}
