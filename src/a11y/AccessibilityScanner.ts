import { AxeBuilder } from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import type { AxeResults } from 'axe-core';
import { WCAG_TAGS } from './baseline';

export class AccessibilityScanner {
  constructor(
    private readonly page: Page,
    private readonly testInfo: TestInfo,
  ) {}

  /** Scans the current page against WCAG 2.1 AA and attaches the full axe result to the report. */
  async scan(name: string): Promise<AxeResults> {
    const results = await new AxeBuilder({ page: this.page }).withTags(WCAG_TAGS).analyze();
    await this.testInfo.attach(`axe-${name}.json`, {
      body: JSON.stringify(results.violations, null, 2),
      contentType: 'application/json',
    });
    return results;
  }
}
