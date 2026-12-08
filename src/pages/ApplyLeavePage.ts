import type { Page } from '@playwright/test';
import type { LeaveRequest } from '../models/LeaveRequest';

export class ApplyLeavePage {
  private readonly leaveTypeControl;
  private readonly fromDateInput;
  private readonly toDateInput;
  private readonly commentsInput;
  private readonly applyButton;
  private readonly successMessage;

  constructor(
    private readonly page: Page,
    private readonly employeeName?: string,
  ) {
    this.leaveTypeControl = page.getByLabel(/leave type/i);
    this.fromDateInput = page.getByLabel(/from date/i);
    this.toDateInput = page.getByLabel(/to date/i);
    this.commentsInput = page.getByLabel(/comments?/i);
    this.applyButton = page.getByRole('button', { name: /^(apply|submit)$/i });
    this.successMessage = page
      .getByText(/successfully|success|leave applied|request submitted/i)
      .first();
  }

  async applyForLeave(
    fromDate: string,
    toDate: string,
    requestedLeaveType = 'CAN - Personal',
  ): Promise<LeaveRequest> {
    const leaveType = await this.selectAvailableLeaveType(requestedLeaveType);

    await this.fromDateInput.fill(fromDate);
    await this.toDateInput.fill(toDate);
    if ((await this.commentsInput.count()) > 0) {
      await this.commentsInput.fill(`E2E leave approval run ${new Date().toISOString()}`);
    }

    await this.applyButton.click();
    await this.successMessage.waitFor({ state: 'visible' });
    const confirmation = await this.successMessage.innerText();
    const requestId = this.extractRequestId(confirmation);

    return {
      employeeName: this.employeeName,
      leaveType,
      fromDate,
      toDate,
      requestId,
      status: '',
    };
  }

  async isSuccessMessageVisible(): Promise<boolean> {
    return this.successMessage.isVisible();
  }

  private async selectAvailableLeaveType(requestedLeaveType: string): Promise<string> {
    await this.leaveTypeControl.waitFor({ state: 'visible' });

    const tagName = await this.leaveTypeControl.evaluate((element) =>
      element.tagName.toLowerCase(),
    );

    if (tagName === 'select') {
      const options = await this.leaveTypeControl.locator('option').evaluateAll((elements) =>
        elements
          .map((element) => ({
            label: element.textContent?.trim() ?? '',
            value: element.getAttribute('value') ?? '',
            disabled: element.hasAttribute('disabled'),
          }))
          .filter(
            (option) =>
              option.label &&
              option.value &&
              !option.disabled &&
              !/^(select|choose)(\s|$)/i.test(option.label),
          ),
      );
      const selectedLabel = this.matchRequestedLeaveType(
        options.map((option) => option.label),
        requestedLeaveType,
      );
      if (!selectedLabel) {
        throw new Error(
          this.unavailableLeaveTypeMessage(
            requestedLeaveType,
            options.map((option) => option.label),
          ),
        );
      }

      const option = options.find((candidate) => candidate.label === selectedLabel)!;
      await this.leaveTypeControl.selectOption(option.value);
      return selectedLabel;
    }

    await this.leaveTypeControl.click();
    const options = this.page.getByRole('option');
    await options.first().waitFor({ state: 'visible' });
    const optionLabels = (await options.allTextContents())
      .map((label) => label.trim())
      .filter((label) => label && !/^(select|choose)(\s|$)/i.test(label));
    const selectedLabel = this.matchRequestedLeaveType(optionLabels, requestedLeaveType);
    if (!selectedLabel) {
      throw new Error(this.unavailableLeaveTypeMessage(requestedLeaveType, optionLabels));
    }

    const option = this.page.getByRole('option', { name: selectedLabel, exact: true });
    if (!(await option.isEnabled())) {
      throw new Error(this.unavailableLeaveTypeMessage(requestedLeaveType, optionLabels));
    }
    await option.click();
    return selectedLabel;
  }

  private matchRequestedLeaveType(
    options: string[],
    requestedLeaveType: string,
  ): string | undefined {
    const normalizedRequested = requestedLeaveType.trim().toLocaleLowerCase();
    const exactMatch = options.find(
      (option) => option.toLocaleLowerCase() === normalizedRequested,
    );
    if (exactMatch) {
      return exactMatch;
    }

    const partialMatches = options.filter((option) =>
      option.toLocaleLowerCase().includes(normalizedRequested),
    );
    return partialMatches.length === 1 ? partialMatches[0] : undefined;
  }

  private unavailableLeaveTypeMessage(requested: string, available: string[]): string {
    const options = available.length > 0 ? available.join(', ') : 'none';
    return `Requested leave type "${requested}" is not uniquely available. Available types: ${options}.`;
  }

  private extractRequestId(confirmation: string): string | undefined {
    const match = confirmation.match(
      /\brequest\s*(?:id|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]*)\b|\breference\s*[:#]\s*([A-Z0-9][A-Z0-9-]*)\b/i,
    );
    return match?.[1] ?? match?.[2];
  }
}
