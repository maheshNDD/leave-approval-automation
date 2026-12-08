import { resolve } from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: resolve(process.cwd(), '.env') });

export interface AppConfig {
  baseUrl: string;
  employeeUsername: string;
  employeePassword: string;
  employeeName: string;
  managerUsername: string;
  managerPassword: string;
  leaveType: string;
}

const REQUIRED_ENVIRONMENT_VARIABLES = [
  'BASE_URL',
  'EMPLOYEE_USERNAME',
  'EMPLOYEE_PASSWORD',
  'EMPLOYEE_NAME',
  'MANAGER_USERNAME',
  'MANAGER_PASSWORD',
] as const;

export function hasRequiredEnvironment(): boolean {
  return REQUIRED_ENVIRONMENT_VARIABLES.every((key) => Boolean(process.env[key]?.trim()));
}

export function getAppConfig(): AppConfig {
  const missing = REQUIRED_ENVIRONMENT_VARIABLES.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const baseUrl = process.env.BASE_URL!.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error('BASE_URL must be a valid absolute URL.');
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('BASE_URL must use HTTP or HTTPS.');
  }

  return {
    baseUrl: parsedUrl.toString(),
    employeeUsername: process.env.EMPLOYEE_USERNAME!.trim(),
    employeePassword: process.env.EMPLOYEE_PASSWORD!,
    employeeName: process.env.EMPLOYEE_NAME!.trim(),
    managerUsername: process.env.MANAGER_USERNAME!.trim(),
    managerPassword: process.env.MANAGER_PASSWORD!,
    leaveType: process.env.LEAVE_TYPE?.trim() || 'CAN - Personal',
  };
}
