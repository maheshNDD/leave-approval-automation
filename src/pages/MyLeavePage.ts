import type { Page } from '@playwright/test';
import type {
  LeaveRequest,
  LeaveRequestCriteria,
} from '../models/LeaveRequest';
import { LeaveSearchPanel } from './LeaveSearchPanel';
import { LeaveTable } from './LeaveTable';

export class MyLeavePage {
  private readonly searchPanel: LeaveSearchPanel;
  private readonly leaveTable: LeaveTable;

  constructor(private readonly page: Page) {
    this.searchPanel = new LeaveSearchPanel(page);
    this.leaveTable = new LeaveTable(page);
  }

  async searchRequest(criteria: LeaveRequestCriteria): Promise<void> {
    await this.searchPanel.searchRequest(criteria);
  }

  async findRequest(criteria: LeaveRequestCriteria): Promise<LeaveRequest[]> {
    return (await this.leaveTable.findMatchingRows(criteria)).map(({ request }) => request);
  }

  async verifyStatus(criteria: LeaveRequestCriteria): Promise<string> {
    const matches = await this.findRequest(criteria);
    if (matches.length !== 1) {
      throw new Error(
        `Expected exactly one matching leave request, but found ${matches.length}.`,
      );
    }
    return matches[0]!.status;
  }

  async cancelRequest(criteria: LeaveRequestCriteria): Promise<string> {
    const rows = await this.leaveTable.findMatchingRows(criteria);
    if (rows.length !== 1) {
      throw new Error(
        `Expected one leave request to cancel, but found ${rows.length}.`,
      );
    }

    const row = rows[0]!;
    if (!/^approved$/i.test(row.request.status)) {
      throw new Error(
        `Refusing to cancel leave request with status "${row.request.status}".`,
      );
    }

    const cancelButton = row.locator.getByRole('button', { name: /^cancel$/i });
    const cancelLink = row.locator.getByRole('link', { name: /^cancel$/i });
    if ((await cancelButton.count()) > 0) {
      await cancelButton.click();
    } else if ((await cancelLink.count()) > 0) {
      await cancelLink.click();
    } else {
      throw new Error('The approved leave request row does not expose a Cancel action.');
    }

    const dialog = this.page.getByRole('dialog');
    const alertDialog = this.page.getByRole('alertdialog');
    const confirmationDialog = (await dialog.count()) > 0 ? dialog : alertDialog;
    if (await confirmationDialog.isVisible()) {
      const confirmButton = confirmationDialog.getByRole('button', {
        name: /^(yes,\s*)?(cancel|confirm)$/i,
      });
      if ((await confirmButton.count()) !== 1) {
        throw new Error('The leave cancellation confirmation did not expose a unique confirm action.');
      }
      await confirmButton.click();
    }

    const cancelledStatus = row.locator.getByText(/^cancell?ed$/i);
    await cancelledStatus.waitFor({ state: 'visible' });
    return (await cancelledStatus.innerText()).trim();
  }
}
