import { test as base } from '@playwright/test';
import { config } from '@config';
import { ApiClient, type CustomerApiClient, type Session } from '@src/api/ApiClient';
import { AccessibilityScanner } from '@src/a11y/AccessibilityScanner';
import { expect } from '@src/a11y/matchers';
import { ApiRecorder } from '@src/api/recorder';
import type { Address, BasketItem } from '@src/api/schemas';
import { anAddress, type NewAddress } from '@src/data/AddressBuilder';
import { aCustomer, type Customer } from '@src/data/CustomerBuilder';
import { AddressBookPage } from '@src/pages/AddressBookPage';
import { BasketPage } from '@src/pages/BasketPage';
import { LoginPage } from '@src/pages/LoginPage';
import { ProductListPage } from '@src/pages/ProductListPage';
import { RegisterPage } from '@src/pages/RegisterPage';
import { Cleanup } from './cleanup';
import { injectSession } from './session';

interface Fixtures {
  /** Auto fixture: enforces the quarantine policy (docs/flaky-policy.md). */
  quarantinePolicy: void;
  /** LIFO teardown registry; anything that creates data registers its undo here. */
  cleanup: Cleanup;
  /** Anonymous typed API client. */
  api: ApiClient;
  /** A fresh customer registered through the API. Not logged in anywhere. */
  registeredCustomer: Customer;
  /** API client acting as `registeredCustomer`. No browser involved. */
  customerApi: CustomerApiClient;
  /** Requesting this puts the customer's session in the browser: the test runs logged in. */
  signedInCustomer: { customer: Customer; session: Session };
  /** Seeds the customer's basket through the API; items are removed after the test. */
  seedBasket: (items: { product: string; quantity?: number }[]) => Promise<BasketItem[]>;
  /** Creates an address through the API; deleted after the test. */
  seedAddress: (address?: NewAddress) => Promise<Address>;

  /** axe-core scanner; pair with `expect(results).toPassAccessibilityBaseline(page)`. */
  a11y: AccessibilityScanner;

  loginPage: LoginPage;
  registerPage: RegisterPage;
  productListPage: ProductListPage;
  basketPage: BasketPage;
  addressBookPage: AddressBookPage;
}

export const test = base.extend<Fixtures>({
  quarantinePolicy: [
    async ({}, use, testInfo) => {
      if (testInfo.tags.includes('@quarantine')) {
        const issue = testInfo.annotations.find((a) => a.type === 'issue' && a.description);
        if (!issue) {
          throw new Error(
            'A @quarantine test must link its tracking issue: ' +
              "{ tag: '@quarantine', annotation: { type: 'issue', description: '<url>' } }",
          );
        }
      }
      await use();
    },
    { auto: true },
  ],

  // Depends on `request` so the API context is still alive when cleanup runs
  // (fixtures tear down in reverse dependency order).
  cleanup: async ({ request: _request }, use) => {
    const cleanup = new Cleanup();
    await use(cleanup);
    await cleanup.runAll();
  },

  // Every API call (including seeding and cleanup) goes through the recorder; on failure
  // the full exchange log is attached to the HTML and Allure reports.
  api: async ({ request }, use, testInfo) => {
    const recorder = new ApiRecorder();
    await use(new ApiClient(recorder.wrap(request)));
    if (testInfo.status !== testInfo.expectedStatus && recorder.exchanges.length > 0) {
      await testInfo.attach('api-exchanges.json', {
        body: JSON.stringify(recorder.exchanges, null, 2),
        contentType: 'application/json',
      });
    }
  },

  registeredCustomer: async ({ api }, use) => {
    const customer = aCustomer().build();
    await api.users.register(customer);
    // No account teardown: the app has no self-delete endpoint. Customers are unique per
    // test, so they cannot leak into other tests; the app DB resets on container restart.
    await use(customer);
  },

  customerApi: async ({ api, registeredCustomer }, use) => {
    const session = await api.users.login(registeredCustomer.email, registeredCustomer.password);
    await use(api.as(session));
  },

  signedInCustomer: async ({ page, customerApi, registeredCustomer }, use) => {
    await injectSession(page, customerApi.session, config.baseUrl);
    await use({ customer: registeredCustomer, session: customerApi.session });
  },

  seedBasket: async ({ customerApi, cleanup }, use) => {
    await use(async (items) => {
      const created: BasketItem[] = [];
      for (const { product, quantity = 1 } of items) {
        const { id } = await customerApi.products.byName(product);
        const item = await customerApi.basket.addItem(id, quantity);
        // ignoreMissing: the test itself may already have removed it through the UI.
        cleanup.defer(`remove basket item ${item.id}`, () =>
          customerApi.basket.removeItem(item.id, { ignoreMissing: true }),
        );
        created.push(item);
      }
      return created;
    });
  },

  seedAddress: async ({ customerApi, cleanup }, use) => {
    await use(async (address = anAddress().build()) => {
      const created = await customerApi.addresses.create(address);
      cleanup.defer(`delete address ${created.id}`, () =>
        customerApi.addresses.remove(created.id, { ignoreMissing: true }),
      );
      return created;
    });
  },

  a11y: async ({ page }, use, testInfo) => use(new AccessibilityScanner(page, testInfo)),

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  productListPage: async ({ page }, use) => use(new ProductListPage(page)),
  basketPage: async ({ page }, use) => use(new BasketPage(page)),
  addressBookPage: async ({ page }, use) => use(new AddressBookPage(page)),
});

export { expect };
