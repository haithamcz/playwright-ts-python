import { expect, test } from '@fixtures';

test.describe('Basket', { tag: '@ui' }, () => {
  test('signed-in customer adds a product from the catalogue', async ({
    signedInCustomer: _,
    customerApi,
    productListPage,
    basketPage,
  }) => {
    const product = 'Apple Juice (1000ml)';

    await productListPage.goto();
    await productListPage.addToBasket(product);
    await productListPage.nav.openBasket();

    await expect(basketPage.row(product).root).toBeVisible();
    await expect
      .poll(async () => (await customerApi.basket.get()).Products.map((p) => p.name))
      .toEqual([product]);
  });

  test('basket seeded through the API shows its items and total', async ({
    signedInCustomer: _,
    seedBasket,
    customerApi,
    basketPage,
  }) => {
    await seedBasket([
      { product: 'Apple Juice (1000ml)', quantity: 2 },
      { product: 'Banana Juice (1000ml)' },
    ]);
    const basket = await customerApi.basket.get();
    const total = basket.Products.reduce((sum, p) => sum + p.price * p.BasketItem.quantity, 0);

    await basketPage.goto();

    await expect(basketPage.rows).toHaveCount(2);
    await expect(basketPage.row('Apple Juice (1000ml)').quantity).toHaveText('2');
    await expect(basketPage.totalPrice).toHaveText(`Total Price: ${Number(total.toFixed(2))}¤`);
  });

  test('changing quantity and removing items updates the stored basket', async ({
    signedInCustomer: _,
    seedBasket,
    customerApi,
    basketPage,
  }) => {
    await seedBasket([{ product: 'Apple Juice (1000ml)' }, { product: 'Banana Juice (1000ml)' }]);
    const quantities = async () =>
      Object.fromEntries(
        (await customerApi.basket.get()).Products.map((p) => [p.name, p.BasketItem.quantity]),
      );

    await basketPage.goto();
    await basketPage.row('Apple Juice (1000ml)').increaseButton.click();
    await expect(basketPage.row('Apple Juice (1000ml)').quantity).toHaveText('2');
    await basketPage.row('Banana Juice (1000ml)').removeButton.click();
    await expect(basketPage.rows).toHaveCount(1);

    await expect.poll(quantities).toEqual({ 'Apple Juice (1000ml)': 2 });
  });
});
