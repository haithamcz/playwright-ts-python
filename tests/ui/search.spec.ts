import { expect, test } from '@fixtures';

test.describe('Product catalogue', { tag: '@ui' }, () => {
  test('search results in the UI match the search API', async ({ page, productListPage, api }) => {
    const term = 'apple';
    const expected = (await api.products.search(term)).map((p) => p.name);
    expect(expected.length, 'precondition: catalogue has matching products').toBeGreaterThan(0);

    await productListPage.goto();
    await productListPage.nav.search(term);

    await expect(page).toHaveURL(/#\/search\?q=apple/);
    await expect(productListPage.productNames).toHaveText(expected);
  });

  test('product details show the catalogue description', async ({ productListPage, api }) => {
    const product = await api.products.byName('Banana Juice (1000ml)');

    await productListPage.goto();
    const details = await productListPage.openDetails(product.name);

    await expect(details.name).toHaveText(product.name);
    await expect(details.description(product.description)).toBeVisible();
    await details.closeButton.click();
    await expect(details.root).toBeHidden();
  });
});
