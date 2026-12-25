/**
 * Accessibility violations that exist in the app today and are accepted *knowingly*.
 *
 * Rules: every entry names the page, the axe rule and why it is accepted. A test fails on
 * any violation that is not listed here, so the baseline can only shrink. When a listed
 * violation disappears, the test adds a "stale-a11y-baseline" annotation: delete the entry.
 */
export type A11yPage = 'login' | 'register' | 'search' | 'basket' | 'addresses';

export interface KnownViolation {
  rule: string;
  pages: readonly A11yPage[];
  reason: string;
}

export const KNOWN_VIOLATIONS: readonly KnownViolation[] = [
  {
    rule: 'label',
    pages: ['login', 'register', 'search', 'basket', 'addresses'],
    reason: 'Header search input has no label (same element our NavBar locator works around).',
  },
  {
    rule: 'label-content-name-mismatch',
    pages: ['login', 'register', 'search', 'basket', 'addresses'],
    reason:
      'App uses descriptive aria-labels ("Show the shopping cart") that differ from visible text.',
  },
  {
    rule: 'color-contrast',
    pages: ['search', 'basket'],
    reason: 'Low-contrast small print: stock badge on product cards, bonus-points line in basket.',
  },
  {
    rule: 'aria-required-children',
    pages: ['basket'],
    reason: 'Basket table renders an empty header row (role=row with no cells).',
  },
  {
    rule: 'button-name',
    pages: ['basket', 'addresses'],
    reason: 'Icon-only quantity/delete buttons have no accessible name (see BasketRow locators).',
  },
];

/** WCAG 2.1 A and AA: the level most regulations and accessibility statements refer to. */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
