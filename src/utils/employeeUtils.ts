export function formatEmployeeNameForSearch(employeeName: string): string {
  return employeeName.trim().replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

export function employeeNameMatches(actualName: string, expectedName: string): boolean {
  const actual = actualName.trim().toLocaleLowerCase().replace(/\s+/g, '');
  const expectedTokens = formatEmployeeNameForSearch(expectedName)
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return expectedTokens.length > 0 && expectedTokens.every((token) => actual.includes(token));
}
