import type { Page } from '@playwright/test';

export class LoginPage {
  private readonly usernameInput;
  private readonly passwordInput;
  private readonly loginButton;

  constructor(private readonly page: Page) {
    this.usernameInput = page.getByRole('textbox', { name: /username|user name|email/i });
    this.passwordInput = page.getByRole('textbox', { name: /password/i });
    this.loginButton = page.getByRole('button', { name: /^(log in|login|sign in)$/i });
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.page
      .getByRole('navigation', { name: 'Sidepanel' })
      .waitFor({ state: 'visible' });
  }

  async logout(): Promise<void> {
    const profileMenu = this.page.getByRole('button', { name: /profile|account|user menu/i });
    if ((await profileMenu.count()) > 0) {
      await profileMenu.click();
    }

    const logoutLink = this.page.getByRole('link', { name: /^(log out|logout|sign out)$/i });
    const logoutButton = this.page.getByRole('button', { name: /^(log out|logout|sign out)$/i });
    if ((await logoutLink.count()) > 0) {
      await logoutLink.click();
    } else {
      await logoutButton.click();
    }

    await this.usernameInput.waitFor({ state: 'visible' });
  }
}
