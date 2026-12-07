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

  constructor(page: Page) {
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
}
