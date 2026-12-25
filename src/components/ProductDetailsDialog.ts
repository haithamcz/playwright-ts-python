import type { Locator, Page } from '@playwright/test';

export class ProductDetailsDialog {
  readonly root: Locator;
  readonly name: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.root = page.getByRole('dialog');
    this.name = this.root.getByRole('heading', { level: 1 });
    this.closeButton = this.root.getByRole('button', { name: 'Close Dialog' });
  }

  /** The description is plain text in the dialog header, so match it by content. */
  description(text: string): Locator {
    return this.root.getByRole('banner').getByText(text, { exact: true });
  }
}
