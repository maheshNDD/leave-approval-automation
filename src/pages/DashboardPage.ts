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

  async navigateToMyLeave(): Promise<void> {
    await this.openLeaveArea();
    await this.clickNavigationItem(/^my leave$/i);
  }

  private async openLeaveArea(): Promise<void> {
    if ((await this.leaveLink.count()) > 0) {
      await this.leaveLink.click();
    } else {
      await this.leaveButton.click();
    }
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
