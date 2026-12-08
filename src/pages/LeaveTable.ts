import type { Locator, Page } from '@playwright/test';
import type {
  LeaveRequest,
  LeaveRequestCriteria,
  LeaveTableRow,
} from '../models/LeaveRequest';
import { normalizeDate } from '../utils/dateUtils';
import { employeeNameMatches } from '../utils/employeeUtils';

interface LocatedLeaveRow extends LeaveTableRow {
  locator: Locator;
}

interface ColumnMap {
  employeeName?: number;
  leaveType?: number;
  fromDate?: number;
  toDate?: number;
  requestId?: number;
  status?: number;
}

export class LeaveTable {
  private readonly table;

  constructor(page: Page) {
    this.table = page.getByRole('table').first();
  }

  async findMatchingRows(criteria: LeaveRequestCriteria): Promise<LocatedLeaveRow[]> {
    await this.table.waitFor({ state: 'visible' });

    const headerTexts = (await this.table.getByRole('columnheader').allInnerTexts()).map((text) =>
      text.trim(),
    );
    const columns = this.mapColumns(headerTexts);
    this.validateColumns(columns);

    const rows = await this.table.getByRole('row').all();
    const matches: LocatedLeaveRow[] = [];

    for (const row of rows) {
      const cells = (await row.getByRole('cell').allInnerTexts()).map((text) => text.trim());
      if (cells.length === 0) {
        continue;
      }

      const request = this.toLeaveRequest(cells, columns, criteria);
      if (this.matchesCriteria(request, criteria)) {
        matches.push({
          request,
          rowText: cells.join(' | '),
          locator: row,
        });
      }
    }

    return matches;
  }

  private mapColumns(headers: string[]): ColumnMap {
    const columns: ColumnMap = {};
    headers.forEach((header, index) => {
      if (/^(employee name|employee)$/i.test(header)) {
        columns.employeeName = index;
      } else if (/leave type/i.test(header)) {
        columns.leaveType = index;
      } else if (/^(from|start) date$|^date from$/i.test(header)) {
        columns.fromDate = index;
      } else if (/^(to|end) date$|^date to$/i.test(header)) {
        columns.toDate = index;
      } else if (
        /^(leave|request|reference)\s*(id|number|#)?$/i.test(header) ||
        /^id$/i.test(header)
      ) {
        columns.requestId = index;
      } else if (/^status$/i.test(header)) {
        columns.status = index;
      }
    });
    return columns;
  }

  private validateColumns(columns: ColumnMap): void {
    const missing = ['leave type', 'from date', 'to date', 'status'].filter(
      (field) => columns[this.columnKey(field)] === undefined,
    );
    if (missing.length > 0) {
      throw new Error(
        `Leave table is missing required accessible column headers: ${missing.join(', ')}.`,
      );
    }
  }

  private columnKey(field: string): keyof ColumnMap {
    switch (field) {
      case 'leave type':
        return 'leaveType';
      case 'from date':
        return 'fromDate';
      case 'to date':
        return 'toDate';
      default:
        return 'status';
    }
  }

  private toLeaveRequest(
    cells: string[],
    columns: ColumnMap,
    criteria: LeaveRequestCriteria,
  ): LeaveRequest {
    return {
      employeeName: this.cell(cells, columns.employeeName),
      leaveType: this.cell(cells, columns.leaveType) ?? '',
      fromDate:
        normalizeDate(this.cell(cells, columns.fromDate) ?? '', criteria.fromDate) ?? '',
      toDate: normalizeDate(this.cell(cells, columns.toDate) ?? '', criteria.toDate) ?? '',
      requestId: this.cell(cells, columns.requestId),
      status: this.cell(cells, columns.status) ?? '',
    };
  }

  private cell(cells: string[], index: number | undefined): string | undefined {
    if (index === undefined) {
      return undefined;
    }
    return cells[index]?.trim() || undefined;
  }

  private matchesCriteria(
    request: LeaveRequest,
    criteria: LeaveRequestCriteria,
  ): boolean {
    const leaveTypeMatches =
      request.leaveType.toLocaleLowerCase() === criteria.leaveType.toLocaleLowerCase();
    const fromDateMatches =
      request.fromDate !== '' && request.fromDate === normalizeDate(criteria.fromDate);
    const toDateMatches = request.toDate !== '' && request.toDate === normalizeDate(criteria.toDate);
    const employeeMatches =
      !criteria.employeeName ||
      employeeNameMatches(request.employeeName ?? '', criteria.employeeName) ||
      Boolean(criteria.requestId && request.requestId === criteria.requestId);
    const requestIdMatches = criteria.requestId
      ? request.requestId === criteria.requestId ||
        (!request.requestId &&
          Boolean(
            criteria.employeeName &&
              request.employeeName?.toLocaleLowerCase() ===
                criteria.employeeName.toLocaleLowerCase(),
          ))
      : true;
    const statusMatches =
      !criteria.status ||
      request.status.toLocaleLowerCase().startsWith(criteria.status.toLocaleLowerCase());

    return (
      leaveTypeMatches &&
      fromDateMatches &&
      toDateMatches &&
      employeeMatches &&
      requestIdMatches &&
      statusMatches
    );
  }
}
