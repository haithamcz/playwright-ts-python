import { expect, test } from '@fixtures';
import { aCustomer } from '@src/data/CustomerBuilder';

test.describe('Registration', { tag: '@ui' }, () => {
  test('new customer registers through the form and can then log in', async ({
    registerPage,
    page,
    api,
  }) => {
    const customer = aCustomer().build();

    await registerPage.goto();
    await registerPage.register(customer);

    await expect(page).toHaveURL(/#\/login$/);
    // Verify the outcome at the source of truth, not just the redirect.
    const session = await api.users.login(customer.email, customer.password);
    expect(session.email).toBe(customer.email);
  });

  test('shows field errors and blocks submit for invalid input', async ({ registerPage }) => {
    await registerPage.goto();
    await registerPage.fillCredentials('not-an-email', 'abc', 'abd');

    await expect(registerPage.emailInput).toHaveAccessibleDescription(/Email address is not valid/);
    await expect(registerPage.passwordInput).toHaveAccessibleDescription(
      /Password must be 5-40 characters long/,
    );
    await expect(registerPage.repeatPasswordInput).toHaveAccessibleDescription(
      /Passwords do not match/,
    );
    await expect(registerPage.registerButton).toBeDisabled();
  });
});
