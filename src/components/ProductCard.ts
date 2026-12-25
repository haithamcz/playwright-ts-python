import type { Locator } from '@playwright/test';

/** One product tile in the product grid. Built from a root locator, so it composes anywhere. */
export class ProductCard {
  readonly name: Locator;
  readonly addToBasketButton: Locator;

  constructor(readonly root: Locator) {
    this.name = root.getByRole('button', { name: 'Click for more information about the product' });
    this.addToBasketButton = root.getByRole('button', { name: 'Add to Basket' });
  }

  async addToBasket(): Promise<void> {
    await this.addToBasketButton.click();
  }
}
