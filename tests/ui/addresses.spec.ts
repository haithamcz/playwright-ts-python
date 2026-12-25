import { expect, test } from '@fixtures';

test.describe('Address book', { tag: '@ui' }, () => {
  test('lists an address created through the API', async ({
    signedInCustomer: _,
    seedAddress,
    addressBookPage,
  }) => {
    const address = await seedAddress();

    await addressBookPage.goto();

    await expect(addressBookPage.heading).toBeVisible();
    const row = addressBookPage.row(address.fullName);
    await expect(row).toContainText(address.streetAddress);
    await expect(row).toContainText(address.country);
  });
});
