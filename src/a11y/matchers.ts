import { expect as baseExpect, test } from '@playwright/test';
import type { AxeResults } from 'axe-core';
import { KNOWN_VIOLATIONS, type A11yPage } from './baseline';

/**
 * `expect(results).toPassAccessibilityBaseline('login')`
 * Fails on violations not in the baseline; flags baseline entries that no longer occur.
 */
export const a11yMatchers = {
  // async like Playwright's own matchers, so callers always `await expect(...)` consistently.
  // eslint-disable-next-line @typescript-eslint/require-await
  async toPassAccessibilityBaseline(results: AxeResults, page: A11yPage) {
    const allowed = KNOWN_VIOLATIONS.filter((k) => k.pages.includes(page)).map((k) => k.rule);
    const found = results.violations;
    const unexpected = found.filter((v) => !allowed.includes(v.id));

    const stale = allowed.filter((rule) => !found.some((v) => v.id === rule));
    if (stale.length > 0) {
      test.info().annotations.push({
        type: 'stale-a11y-baseline',
        description: `${page}: no longer violates ${stale.join(', ')}. Remove from src/a11y/baseline.ts.`,
      });
    }

    const pass = unexpected.length === 0;
    const details = unexpected
      .map(
        (v) =>
          `  • ${v.id} [${v.impact}] ${v.help}\n    ${v.helpUrl}\n` +
          v.nodes
            .slice(0, 5)
            .map((n) => `      - ${n.target.join(' ')}`)
            .join('\n'),
      )
      .join('\n');

    return {
      pass,
      name: 'toPassAccessibilityBaseline',
      message: () =>
        pass
          ? `Expected new accessibility violations on "${page}", found none`
          : `New accessibility violations on "${page}" (not in src/a11y/baseline.ts):\n${details}`,
    };
  },
};

export const expect = baseExpect.extend(a11yMatchers);
