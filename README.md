# Leave Approval E2E Automation

An end-to-end leave approval workflow built with Playwright, TypeScript, and Page
Objects. A single test creates a leave request as an employee, approves that
specific request as a manager, and confirms the result as the original employee.

## Prerequisites

- Node.js 20 or newer
- npm
- Access to a leave-management application with employee and manager accounts
- Leave entitlement for the employee and approval rights for the manager

## Setup

```powershell
npm install
npx playwright install chromium
Copy-Item .env.example .env
```

Set `BASE_URL`, `EMPLOYEE_USERNAME`, `EMPLOYEE_PASSWORD`, `EMPLOYEE_NAME`,
`MANAGER_USERNAME`, and `MANAGER_PASSWORD` in the local `.env` file. The
employee name is required so the manager workflow always searches by employee
name, even when a request ID is also available. Never commit `.env` or put
credentials in source code. If the UI does not expose an Employee Name search
filter or the request cannot be uniquely identified, the framework fails
closed rather than approving an unverifiable request.

`LEAVE_TYPE` selects the requested leave type and defaults to `CAN - Personal`. The
application must offer that type (or one unambiguous option containing that
name); otherwise the test fails before submitting the request.

## Run

```powershell
npm test
npm run test:headed
npm run build
npm run report
```

Without the required environment variables the E2E scenario is reported as
skipped with a setup instruction; it does not report a false pass. `npm run
build` type-checks the test, page objects, utilities, and Playwright config.

The HTML report is written to `playwright-report/`. Failed runs retain traces,
screenshots, and video in `test-results/`; these are ignored by Git.

## Application UI contract

The application URL and visual/accessible UI contract were not included with
the starter repository. The page objects therefore target standard accessible
names rather than app-specific CSS or XPath:

- Login: labels matching `Username` (or `Email`) and `Password`, plus a `Login`
  or `Sign in` button.
- Navigation: `Leave`, followed by `Apply`, `Leave List`/`Leave Requests`, or
  `My Leave`.
- Application form: `Leave Type`, `From Date`, `To Date`, optional `Comments`,
  and an `Apply`/`Submit` button.
- Confirmation: a visible success message.
- Leave lists: an accessible table with `Leave Type`, `From Date`, `To Date`,
  and `Status` column headers. `Request ID` and `Employee Name` columns are
  used when present.
- Search and approval: accessible search fields and a `Search` button; the
  exact matched row exposes an `Approve` action and then an `Approved` status.

Map differing names in the page objects to the target application's accessible
labels and roles. Prefer adding accessible labels or `data-testid` attributes
to the application over introducing brittle selectors. The table matcher
normalizes ISO and common numeric date formats. For ambiguous date formats it
compares against the request's known ISO date instead of guessing a locale.

## Project structure

```text
src/
  models/       Leave request data contract shared across the workflow
  pages/        Page Objects and the reusable leave search/table components
  utils/        Environment validation, date handling, structured logging
tests/          Business-flow orchestration and assertions only
playwright.config.ts
tsconfig.json
.env.example
```

## Design and reliability notes

- Each Page Object owns its private locators and performs UI operations; the
  test owns business assertions and workflow sequencing.
- A request is correlated by request ID when available. Otherwise the workflow
  uses employee name, leave type, and exact dates. Matching is fail-closed:
  missing identity fields, a conflicting request ID, or multiple matching rows
  fail rather than assuming the newest row is the test's request.
- The configured leave type is matched against the application's available
  options. The E2E workflow applies leave from `2026-12-19` through
  `2026-12-21`; dates are stored in ISO format.
- The E2E workflow captures the employee's entitlement balance before applying
  leave, verifies it decreases by one day after approval, cancels the approved
  request for cleanup, and confirms the balance is restored for the next run.
- Playwright locator auto-waiting and condition-based waits are used; no fixed
  sleeps are present.
- Structured logs contain workflow events and non-sensitive request details;
  credentials are never logged.
- Chromium is the default project to keep local setup and CI predictable.
  Additional browsers can be added to `playwright.config.ts` after installing
  their Playwright browser binaries.
- E2E runs create real application data. Use a test environment and test
  accounts; do not point this workflow at production.

## Assumptions

- The employee exists, can sign in, and has leave entitlement.
- The manager exists, can sign in, and can approve that employee's leave.
- The application has an accessible UI matching the contract above.
- The application provides a success notice and an accessible leave table.

## Suggested incremental Git commits

1. `Initialize Playwright configuration and TypeScript checks`
2. `Add login and leave navigation page objects`
3. `Implement dynamic leave application and request capture`
4. `Add exact request search and manager approval workflow`
5. `Verify employee approval and configure failure artifacts`
6. `Document environment setup and framework design`

These are recommended commit boundaries only; no commits are created automatically.
