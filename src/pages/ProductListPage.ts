import { expect, type Locator, type Page } from '@playwright/test';
import { ProductCard } from '@src/components/ProductCard';
import { ProductDetailsDialog } from '@src/components/ProductDetailsDialog';
import { BasePage } from './BasePage';

/** Home page and search results share the same product grid. */
export class ProductListPage extends BasePage {
  readonly ready: Locator;
  protected readonly path = '/#/search';
  readonly cards: Locator;
  readonly productNames: Locator;

  constructor(page: Page) {
    super(page);
    this.cards = page.getByRole('main').getByRole('article');
    // The info button's text is the product name.
    this.ready = this.cards.first();
    this.productNames = this.cards.getByRole('button', {
      name: 'Click for more information about the product',
    });
  }

  /** Adds a product and waits for the app's confirmation, as a user would before moving on. */
  async addToBasket(name: string): Promise<void> {
    await this.product(name).addToBasket();
    await expect(this.page.getByText(`Placed ${name} into basket.`)).toBeVisible();
  }

  async openDetails(name: string): Promise<ProductDetailsDialog> {
    await this.product(name).name.click();
    return new ProductDetailsDialog(this.page);
  }

  product(name: string): ProductCard {
    return new ProductCard(
      this.cards.filter({ has: this.page.getByRole('img', { name, exact: true }) }),
    );
  }
}
