# Flaky test policy

A flaky test passes and fails on the same code. It is worse than a failing test: people learn
to click "re-run", and then they ignore the one red build that was real. This policy keeps
flakiness visible, bounded, and owned.

## 1. Prevent

These are enforced by tooling, not by good intentions:

| Rule                                                                         | Enforced by                                              |
| ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| Every Playwright call is awaited                                             | ESLint `@typescript-eslint/no-floating-promises` (error) |
| No hard waits (`waitForTimeout`) in specs                                    | ESLint `no-restricted-syntax`                            |
| Only web-first assertions (`await expect(locator)…`), which retry until true | `eslint-plugin-playwright`                               |
| Pages wait for their own "ready" element after navigation                    | `BasePage.goto()`                                        |
| No shared test data: every test registers its own customer                   | `registeredCustomer` fixture                             |
| Preconditions are created through the API, not by clicking                   | `seedBasket`, `seedAddress` fixtures                     |
| Deterministic environment: pinned app image, pinned browser image            | `docker-compose.yml`, CI `container:`                    |

## 2. Detect

- **Retries only in CI** (`retries: 2` when `TEST_ENV=ci`). Locally retries are 0, so a flake is
  seen by the person who wrote it.
- **A test that fails and then passes on retry is reported as _flaky_, not as passed.** The
  metrics script counts flaky tests separately and does not count them in the pass rate.
- **Evidence is captured on the first retry**: a full trace (`trace: 'on-first-retry'`), video
  and screenshot. Every failed test also gets an `api-exchanges.json` with each API call it made
  (secrets redacted).
- **Flaky budget in CI**: the `report` job fails if more than 5% of tests are flaky
  (`node scripts/metrics.ts --max-flaky-rate=5`).
- **Nightly flake hunt** (`.github/workflows/flake-hunt.yml`): runs every test 5 times against a
  fresh app with a **zero** flaky budget, so a test that fails 1 in 20 is found at night, not on
  someone's pull request.

## 3. Quarantine

When a test is confirmed flaky and the fix is not quick (more than about 30 minutes):

1. Open an issue with the trace from the report.
2. Tag the test and link the issue. Without the link the test **fails on purpose** (the
   `quarantinePolicy` auto fixture checks this):

   ```ts
   test(
     'basket total updates after coupon',
     {
       tag: '@quarantine',
       annotation: { type: 'issue', description: 'https://github.com/<owner>/<repo>/issues/42' },
     },
     async ({ basketPage }) => {
       /* … */
     },
   );
   ```

3. Quarantined tests are **excluded from the blocking run** and run in a separate,
   non-blocking CI job (`QUARANTINE=only`), so we see when they become stable again.

## 4. Exit

- A quarantined test has an owner (the issue assignee) and a **two-week limit**.
- To leave quarantine it must pass the flake hunt (`--repeat-each=20`) with zero flaky runs.
- If it is not fixed in time, it is deleted or rewritten. A test nobody trusts is not coverage,
  just noise.

## What "fixed" means

Root causes we have actually hit while building this suite, and the real fix for each:

| Symptom                                      | Root cause                                | Fix (not a retry, not a sleep)                                           |
| -------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| Basket sometimes empty after "Add to basket" | Navigated before the add request finished | Wait for the app's confirmation message in `ProductListPage.addToBasket` |
| User logged in again after logout            | Session init script re-ran on reload      | Inject the session once per tab (`src/fixtures/session.ts`)              |
| Security-question dropdown sometimes empty   | Options load asynchronously               | `RegisterPage.goto()` waits for `/api/SecurityQuestions`                 |
| Visual diffs between laptop and CI           | Different fonts and rendering             | Baselines are made only in the pinned Playwright Docker image            |
