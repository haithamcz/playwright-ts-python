import type { Locator } from '@playwright/test';

/**
 * One product line in the basket table.
 *
 * Locator exception: the app's quantity and delete buttons are icon-only with no
 * accessible name (an a11y defect we record in the accessibility baseline). The only
 * stable hook is the FontAwesome `data-icon` on the inner SVG.
 */
export class BasketRow {
  readonly quantity: Locator;
  readonly increaseButton: Locator;
  readonly decreaseButton: Locator;
  readonly removeButton: Locator;

  constructor(readonly root: Locator) {
    this.quantity = root.getByRole('cell').nth(2);
    const iconButton = (icon: string) =>
      root.getByRole('button').filter({ has: root.page().locator(`svg[data-icon="${icon}"]`) });
    this.increaseButton = iconButton('plus-square');
    this.decreaseButton = iconButton('minus-square');
    this.removeButton = iconButton('trash-alt');
  }
}
