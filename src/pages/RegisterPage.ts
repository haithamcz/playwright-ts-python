import type { Locator, Page } from '@playwright/test';
import { SECURITY_QUESTIONS, type Customer } from '@src/data/CustomerBuilder';
import { BasePage } from './BasePage';

export class RegisterPage extends BasePage {
  readonly ready: Locator;
  protected readonly path = '/#/register';
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly repeatPasswordInput: Locator;
  readonly securityAnswerInput: Locator;
  readonly registerButton: Locator;
  readonly securityQuestionSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.ready = page.getByRole('heading', { name: 'User Registration', level: 1 });
    this.emailInput = page.getByRole('textbox', { name: 'Email address field' });
    this.passwordInput = page.getByRole('textbox', { name: 'Field for the password' });
    this.repeatPasswordInput = page.getByRole('textbox', { name: 'Field to confirm the password' });
    this.securityAnswerInput = page.getByRole('textbox', {
      name: 'Field for the answer to the security question',
    });
    this.securityQuestionSelect = page.getByRole('combobox', {
      name: 'Selection list for the security question',
    });
    this.registerButton = page.getByRole('button', { name: 'Button to complete the registration' });
  }

  /**
   * The security-question options load asynchronously after render; opening the select
   * before they arrive shows an empty panel. Wait for the data the form depends on.
   */
  override async goto(): Promise<void> {
    const questionsLoaded = this.page.waitForResponse(
      (res) => res.url().includes('/api/SecurityQuestions') && res.ok(),
    );
    await super.goto();
    await questionsLoaded;
  }

  async fillCredentials(email: string, password: string, repeatPassword = password): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.repeatPasswordInput.fill(repeatPassword);
    // Blur the last field so Angular marks it touched and renders its error.
    await this.securityAnswerInput.focus();
  }

  async register(customer: Customer): Promise<void> {
    await this.fillCredentials(customer.email, customer.password);
    await this.securityQuestionSelect.click();
    await this.page
      .getByRole('option', { name: SECURITY_QUESTIONS[customer.securityQuestionId] })
      .click();
    await this.securityAnswerInput.fill(customer.securityAnswer);
    await this.registerButton.click();
  }
}
