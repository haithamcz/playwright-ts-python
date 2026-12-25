import { expect, test } from '@fixtures';
import { aCustomer } from '@src/data/CustomerBuilder';

test.describe('Users API', { tag: '@api' }, () => {
  test('registration creates a customer account', async ({ api }) => {
    const customer = aCustomer().build();

    const user = await api.users.register(customer);

    expect(user).toMatchObject({ email: customer.email, role: 'customer' });
  });

  test('registration rejects a duplicate email', async ({ api, registeredCustomer }) => {
    const res = await api.users.sendRegister(
      aCustomer().withEmail(registeredCustomer.email).build(),
    );

    expect(res.status()).toBe(400);
    expect(await res.json()).toMatchObject({
      errors: [{ field: 'email', message: 'email must be unique' }],
    });
  });

  test('login issues a token that identifies the customer', async ({ api, registeredCustomer }) => {
    const session = await api.users.login(registeredCustomer.email, registeredCustomer.password);

    expect(session.basketId).toBeGreaterThan(0);
    expect(await api.users.whoAmI(session.token)).toMatchObject({
      email: registeredCustomer.email,
    });
  });

  test('login with a wrong password returns 401', async ({ api, registeredCustomer }) => {
    const res = await api.users.sendLogin(registeredCustomer.email, 'definitely-wrong');

    expect(res.status()).toBe(401);
    expect(await res.text()).toBe('Invalid email or password.');
  });
});
