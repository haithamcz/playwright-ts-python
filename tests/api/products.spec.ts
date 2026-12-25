import { expect, test } from '@fixtures';

test.describe('Products API', { tag: '@api' }, () => {
  test('search matches the term in name or description', async ({ api }) => {
    const term = 'juice';

    const results = await api.products.search(term);

    expect(results.length).toBeGreaterThan(0);
    for (const product of results) {
      expect(`${product.name} ${product.description}`.toLowerCase()).toContain(term);
    }
  });

  test('product lookup by id agrees with search', async ({ api }) => {
    const [fromSearch] = await api.products.search('Apple Juice');
    expect(fromSearch, 'precondition: search returns a product').toBeDefined();

    const fromId = await api.products.byId(fromSearch!.id);

    expect(fromId).toMatchObject({
      name: fromSearch!.name,
      price: fromSearch!.price,
      description: fromSearch!.description,
    });
  });
});
