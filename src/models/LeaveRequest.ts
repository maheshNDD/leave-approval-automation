export interface LeaveRequest {
  employeeName?: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  requestId?: string;
  status: string;
}

export type LeaveRequestCriteria = Pick<
  LeaveRequest,
  'employeeName' | 'leaveType' | 'fromDate' | 'toDate' | 'requestId'
> &
  Partial<Pick<LeaveRequest, 'status'>>;

export interface LeaveTableRow {
  request: LeaveRequest;
  rowText: string;
}
