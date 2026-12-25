import { expect, type Locator, type Page } from '@playwright/test';
import { NavBar } from '@src/components/NavBar';

export abstract class BasePage {
  /** Hash route of the SPA, e.g. `/#/login`. */
  protected abstract readonly path: string;
  /** An element that is only visible once the page has rendered its main content. */
  abstract readonly ready: Locator;
  readonly nav: NavBar;

  constructor(protected readonly page: Page) {
    this.nav = new NavBar(page);
  }

  /** Navigates and waits until the page is usable, so callers never race the SPA's render. */
  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await expect(this.ready).toBeVisible();
  }
}
