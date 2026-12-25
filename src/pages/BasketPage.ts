import type { Locator, Page } from '@playwright/test';
import { BasketRow } from '@src/components/BasketRow';
import { BasePage } from './BasePage';

export class BasketPage extends BasePage {
  readonly ready: Locator;
  protected readonly path = '/#/basket';
  readonly heading: Locator;
  readonly rows: Locator;
  readonly totalPrice: Locator;
  readonly checkoutButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: /Your Basket/ });
    // Data rows only: the header row has no cells.
    this.ready = this.heading;
    this.rows = page
      .getByRole('table')
      .getByRole('row')
      .filter({ has: page.getByRole('cell') });
    this.totalPrice = page.getByText(/^Total Price:/);
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
  }

  row(productName: string): BasketRow {
    return new BasketRow(
      this.rows.filter({ has: this.page.getByRole('cell', { name: productName, exact: true }) }),
    );
  }
}
