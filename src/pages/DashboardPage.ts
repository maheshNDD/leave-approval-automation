import type { Page } from '@playwright/test';

export class DashboardPage {
  private readonly leaveLink;
  private readonly leaveButton;

  constructor(private readonly page: Page) {
    this.leaveLink = page.getByRole('link', { name: 'Leave', exact: true });
    this.leaveButton = page.getByRole('button', { name: 'Leave', exact: true });
  }

  async navigateToApplyLeave(): Promise<void> {
    await this.openLeaveArea();
    await this.clickNavigationItem(/^apply$/i);
  }

  async navigateToLeaveRequests(): Promise<void> {
    await this.openLeaveArea();
    await this.clickNavigationItem(/^leave (list|requests)$/i);
  }

  async navigateToEmployeeEntitlements(): Promise<void> {
    await this.openLeaveArea();
    await this.page.getByText('Entitlements', { exact: true }).click();
    await this.page
      .getByRole('menuitem', { name: 'Employee Entitlements', exact: true })
      .click();
  }

  async navigateToMyLeave(): Promise<void> {
    await this.openLeaveArea();
    await this.clickNavigationItem(/^my leave$/i);
  }

  private async openLeaveArea(): Promise<void> {
    if (await this.leaveLink.isVisible()) {
      await this.leaveLink.click();
      return;
    }

    if (await this.leaveButton.isVisible()) {
      await this.leaveButton.click();
      return;
    }

    throw new Error(
      'Leave navigation was not found. Verify that login succeeded and the app exposes a Leave link or button.',
    );
  }

  private async clickNavigationItem(name: RegExp): Promise<void> {
    const link = this.page.getByRole('link', { name });
    if ((await link.count()) > 0) {
      await link.click();
      return;
    }

    await this.page.getByRole('button', { name }).click();
  }
}
