import type { Locator, Page } from '@playwright/test';

/** The top toolbar shared by every page. */
export class NavBar {
  readonly accountMenuButton: Locator;
  readonly basketButton: Locator;
  readonly accountMenu: Locator;
  readonly logoutMenuItem: Locator;
  private readonly openSearchButton: Locator;
  private readonly searchInput: Locator;

  constructor(page: Page) {
    this.accountMenuButton = page.getByRole('button', { name: 'Show/hide account menu' });
    this.basketButton = page.getByRole('button', { name: 'Show the shopping cart' });
    this.accountMenu = page.getByRole('menu');
    this.logoutMenuItem = this.accountMenu.getByRole('menuitem', { name: 'Logout' });
    this.openSearchButton = page.getByRole('button', { name: 'Open search' });
    // Locator exception: the app gives this input no accessible name, label or test id.
    // Fall back to its stable component id (see README > Locator strategy).
    this.searchInput = page.locator('#searchQuery input');
  }

  async search(term: string): Promise<void> {
    await this.openSearchButton.click();
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
  }

  async openAccountMenu(): Promise<void> {
    await this.accountMenuButton.click();
  }

  async logout(): Promise<void> {
    // While the menu is open its backdrop swallows clicks on the toggle, so only open it if closed.
    if (!(await this.accountMenu.isVisible())) await this.openAccountMenu();
    await this.logoutMenuItem.click();
  }

  async openBasket(): Promise<void> {
    await this.basketButton.click();
  }
}
