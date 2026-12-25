import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class AddressBookPage extends BasePage {
  readonly ready: Locator;
  protected readonly path = '/#/address/saved';
  readonly heading: Locator;
  readonly rows: Locator;
  readonly addAddressButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'My saved addresses' });
    this.ready = this.heading;
    this.rows = page
      .getByRole('table')
      .getByRole('row')
      .filter({ has: page.getByRole('cell') });
    this.addAddressButton = page.getByRole('button', { name: 'Add New Address' });
  }

  row(fullName: string): Locator {
    return this.rows.filter({ has: this.page.getByRole('cell', { name: fullName, exact: true }) });
  }
}
