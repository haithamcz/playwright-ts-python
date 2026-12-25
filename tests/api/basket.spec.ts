import { expect, test } from '@fixtures';

test.describe('Basket API', { tag: '@api' }, () => {
  test('items can be added and their quantity changed', async ({ customerApi, seedBasket }) => {
    const [item] = await seedBasket([{ product: 'Apple Juice (1000ml)', quantity: 1 }]);

    await customerApi.basket.setQuantity(item!.id, 3);

    const basket = await customerApi.basket.get();
    expect(basket.Products).toHaveLength(1);
    expect(basket.Products[0]).toMatchObject({
      name: 'Apple Juice (1000ml)',
      BasketItem: { quantity: 3 },
    });
  });

  test('removing an item empties the basket', async ({ customerApi, seedBasket }) => {
    const [item] = await seedBasket([{ product: 'Banana Juice (1000ml)' }]);

    await customerApi.basket.removeItem(item!.id);

    expect((await customerApi.basket.get()).Products).toEqual([]);
  });

  test('basket cannot be read without a token', async ({ customerApi }) => {
    const res = await customerApi.basket.sendGet(false);

    expect(res.status()).toBe(401);
  });
});
