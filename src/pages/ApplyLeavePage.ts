import type { Page } from '@playwright/test';
import type { LeaveRequest } from '../models/LeaveRequest';
import { getFutureBusinessDate } from '../utils/dateUtils';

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

  async applyForLeave(daysAhead = 14): Promise<LeaveRequest> {
    const leaveType = await this.selectAvailableLeaveType();
    const fromDate = getFutureBusinessDate(daysAhead);
    const toDate = fromDate;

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

  private async selectAvailableLeaveType(): Promise<string> {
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
      const option = options[0];
      if (!option) {
        throw new Error('The Leave Type control has no available options.');
      }

      await this.leaveTypeControl.selectOption(option.value);
      return option.label;
    }

    await this.leaveTypeControl.click();
    const options = this.page.getByRole('option');
    await options.first().waitFor({ state: 'visible' });
    const optionLabels = (await options.allTextContents())
      .map((label) => label.trim())
      .filter((label) => label && !/^(select|choose)(\s|$)/i.test(label));
    for (const optionLabel of optionLabels) {
      const option = this.page.getByRole('option', { name: optionLabel, exact: true });
      if (await option.isEnabled()) {
        await option.click();
        return optionLabel;
      }
    }

    throw new Error('The Leave Type menu did not expose an enabled option.');
  }

  private extractRequestId(confirmation: string): string | undefined {
    const match = confirmation.match(
      /\brequest\s*(?:id|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]*)\b|\breference\s*[:#]\s*([A-Z0-9][A-Z0-9-]*)\b/i,
    );
    return match?.[1] ?? match?.[2];
  }
}
