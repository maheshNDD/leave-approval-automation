type LogDetails = Record<string, string | number | boolean | null | undefined>;

export class Logger {
  static info(event: string, details: LogDetails = {}): void {
    this.write('info', event, details);
  }

  static warn(event: string, details: LogDetails = {}): void {
    this.write('warn', event, details);
  }

  static error(event: string, details: LogDetails = {}): void {
    this.write('error', event, details);
  }

  private static write(
    level: 'info' | 'warn' | 'error',
    event: string,
    details: LogDetails,
  ): void {
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      event,
      details,
    });

    if (level === 'error') {
      console.error(entry);
    } else if (level === 'warn') {
      console.warn(entry);
    } else {
      console.info(entry);
    }
  }
}
