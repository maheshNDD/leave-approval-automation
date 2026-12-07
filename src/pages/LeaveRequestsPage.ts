import type { Page } from '@playwright/test';
import type { LeaveRequestCriteria } from '../models/LeaveRequest';
import { LeaveSearchPanel } from './LeaveSearchPanel';
import { LeaveTable } from './LeaveTable';

export class LeaveRequestsPage {
  private readonly searchPanel: LeaveSearchPanel;
  private readonly leaveTable: LeaveTable;

  constructor(private readonly page: Page) {
    this.searchPanel = new LeaveSearchPanel(page);
    this.leaveTable = new LeaveTable(page);
  }

  async searchRequest(criteria: LeaveRequestCriteria): Promise<void> {
    await this.searchPanel.searchRequest(
      criteria,
      Boolean(criteria.employeeName && !criteria.requestId),
    );
  }

  async approveRequest(criteria: LeaveRequestCriteria): Promise<void> {
    const row = await this.getUniqueRequestRow(criteria);
    const approveButton = row.locator.getByRole('button', { name: /^approve$/i });
    const approveLink = row.locator.getByRole('link', { name: /^approve$/i });

    if ((await approveButton.count()) > 0) {
      await approveButton.click();
    } else {
      await approveLink.click();
    }

    const confirmationDialog = this.page.getByRole('dialog');
    if ((await confirmationDialog.count()) > 0) {
      const confirmButton = confirmationDialog.getByRole('button', {
        name: /^(approve|confirm)$/i,
      });
      if ((await confirmButton.count()) > 0) {
        await confirmButton.click();
      }
    }

    await row.locator.getByText(/^approved$/i).waitFor({ state: 'visible' });
  }

  async getRequestStatus(criteria: LeaveRequestCriteria): Promise<string> {
    const row = await this.getUniqueRequestRow(criteria);
    return row.request.status;
  }

  private async getUniqueRequestRow(criteria: LeaveRequestCriteria) {
    const rows = await this.leaveTable.findMatchingRows(criteria);
    if (rows.length === 0) {
      throw new Error('No leave request matched the exact request identity.');
    }
    if (rows.length > 1) {
      throw new Error(
        'Multiple leave requests matched the exact criteria; refusing to approve an ambiguous request.',
      );
    }
    return rows[0]!;
  }
}
