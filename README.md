# Playwright + TypeScript reference framework

[![CI](https://github.com/haithamcz/playwright-ts-python/actions/workflows/ci.yml/badge.svg)](https://github.com/haithamcz/playwright-ts-python/actions/workflows/ci.yml)

A production-style test framework for [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/),
built to show how I structure UI, API, visual and accessibility testing so it stays fast,
readable and trustworthy as it grows.

**📊 Live test reports:** [Allure](https://haithamcz.github.io/playwright-ts-python/allure/) ·
[Playwright HTML report](https://haithamcz.github.io/playwright-ts-python/playwright/), published
by CI on every push to `main`.

**30 Playwright tests** (11 UI, 10 API, 5 accessibility, 4 visual), sharded in CI, with Allure
reporting, quality metrics, a flaky-test policy that the tooling enforces, and a small
**pytest comparison suite** (9 tests).

## Run it in one command

Needs only Docker:

```bash
git clone https://github.com/haithamcz/playwright-ts-python.git
cd playwright-ts-python
docker compose up --abort-on-container-exit
```

This starts Juice Shop, waits until it is healthy, runs every test and writes the reports to
`./reports` (open `reports/html/index.html`).

Port 3000 already in use? Pick another host port: `APP_PORT=3001 docker compose up --abort-on-container-exit`.
(The tests reach the app inside the Docker network, so they are not affected.)

### Or run from your machine (Node 24)

```bash
npm ci
npx playwright install --with-deps chromium
npm run app:up            # Juice Shop in Docker on http://localhost:3000
# other port: APP_PORT=3001 npm run app:up, then BASE_URL=http://localhost:3001 npm test
npm test                  # everything except visual (visual baselines are Docker-only)
npm run report            # Playwright HTML report
npm run report:allure     # Allure report
npm run metrics           # pass rate, flaky rate, slowest tests
```

| Command                                       | What it runs                                       |
| --------------------------------------------- | -------------------------------------------------- |
| `npm run test:ui` / `test:api` / `test:a11y`  | One layer, selected by tag                         |
| `npm run test:docker`                         | Full suite in Docker, exits with the test result   |
| `npm run test:visual:update`                  | Re-render screenshot baselines in the Docker image |
| `npm run test:quarantine`                     | Only quarantined tests                             |
| `npm run lint` · `typecheck` · `format:check` | The static quality gates                           |

## Architecture

```mermaid
flowchart TB
  subgraph specs["tests/ · specs only: scenario and assertions"]
    UI["ui/ @ui"]
    API["api/ @api"]
    A11Y["a11y/ @a11y"]
    VIS["visual/ @visual"]
  end

  subgraph fixtures["src/fixtures · test.extend layers"]
    direction LR
    CL["cleanup<br/>(LIFO teardown)"] --> AC["api<br/>(+ request recorder)"] --> CU["registeredCustomer"] --> CA["customerApi"] --> SI["signedInCustomer<br/>(session injected)"]
    CA --> SEED["seedBasket / seedAddress"]
  end

  subgraph framework["src/ · framework code"]
    PO["pages/ + components/<br/>page and component objects"]
    CLIENT["api/<br/>typed endpoints + zod contracts"]
    DATA["data/<br/>builders"]
    AX["a11y/<br/>axe scanner + baseline matcher"]
  end

  CFG["config/env.ts<br/>typed, validated config<br/>local · docker · ci"]

  specs --> fixtures
  fixtures --> PO & CLIENT & DATA & AX
  CLIENT -->|"HTTP (shows in traces)"| APP[("Juice Shop<br/>v20.5.0 in Docker")]
  PO -->|Chromium| APP
  CFG -.-> fixtures
```

### CI pipeline

```mermaid
flowchart LR
  S["Lint · type-check · format"] --> E1["Shard 1/4"] & E2["Shard 2/4"] & E3["Shard 3/4"] & E4["Shard 4/4"]
  S --> PY["Python suite"]
  S --> Q["Quarantine<br/>(non-blocking)"]
  E1 & E2 & E3 & E4 --> R["Merge reports<br/>metrics · Allure"]
  R --> P["GitHub Pages"]
  R & PY --> G{{"CI passed<br/>(required check)"}}
```

Each shard runs inside the pinned Playwright image with **its own Juice Shop service
container**. A nightly [flake hunt](.github/workflows/flake-hunt.yml) runs every test 5 times
with a zero flaky budget.

## Design decisions

**Why fixtures instead of `beforeEach`?** A test declares what it needs (`signedInCustomer`,
`seedBasket`, `basketPage`) and gets it ready-made, with teardown included. Fixtures compose,
are typed, and are only set up when a test asks for them. A `beforeEach` runs for every test in
a file and hides what each test really depends on.

```ts
test('basket seeded through the API shows its items and total', async ({
  signedInCustomer: _, // fresh customer, session already in the browser
  seedBasket,          // creates items through the API, removes them afterwards
  basketPage,
}) => { … });
```

**Why create data through the API?** It is about 10× faster than clicking, and it keeps each UI
test focused on the one screen it is about. Every test registers **its own customer**, so tests
share nothing and run fully in parallel. Seeders register their undo in a LIFO `cleanup`
registry; each cleanup shows as a step in the report, and one failing cleanup does not hide the
others.

**Why inject the session instead of using `storageState`?** Juice Shop keeps the basket id in
`sessionStorage`, which `storageState` does not save. The fixture logs in through the API and
injects the session with an init script that runs **once per tab**. A naive version re-ran on
every reload and "undid" logout; the logout test caught it.

**Why validate API responses with zod?** Each endpoint method parses its response against a
schema. When the app changes a response, the failure says _which field_ at _which endpoint_
instead of showing up as `undefined` three steps later. The schemas also give the TypeScript
types, so there is one source of truth.

**Why a typed, validated config?** `TEST_ENV` picks `config/environments/<env>.env`; real
environment variables override it; zod validates everything at startup. A typo in a URL fails
in one clear line instead of as 30 confusing test failures.

**Why visual baselines only in Docker?** Fonts and anti-aliasing differ between machines.
Baselines are rendered in the same pinned Playwright image that CI uses, so a diff means a
real change. Per-test data (the customer email) is masked.

**Why an accessibility baseline instead of "zero violations"?** Juice Shop has real defects we
cannot fix. Each known violation is listed in [`src/a11y/baseline.ts`](src/a11y/baseline.ts)
with a reason. The custom matcher `toPassAccessibilityBaseline()` fails on anything new and flags
entries that disappeared, so the baseline can only shrink.

**Why shard across separate app instances?** Locally, going from 8 to 12 workers barely helped:
Juice Shop is one Node process, so the **app** is the bottleneck, not the test runner. In CI
each shard has its own Juice Shop, so adding shards really adds capacity.

**Why Playwright built-ins first?** Request context instead of axios (API calls appear in the
trace next to UI steps), web-first assertions instead of waits, the built-in sharding and blob
merge, `toHaveScreenshot`. The only extra libraries are zod, `@axe-core/playwright` and
`allure-playwright`, and each has a clear job.

## Locator strategy

1. **`getByRole` with the accessible name**: what users and assistive technology see. It is
   resilient to markup changes and doubles as a basic accessibility check.
2. **`getByTestId`** (`data-testid`) when roles are ambiguous.
3. **A stable id or attribute as a last resort, always with a comment explaining why.** There are
   exactly two today, both caused by missing accessible names in the app (and both in the
   accessibility baseline):
   - the header search input → `#searchQuery input`
   - the basket's icon-only quantity and delete buttons → the icon's `data-icon` attribute

Never CSS classes, DOM structure or copy that changes. **Locators live only in `src/`**; ESLint
rejects locator calls, hard waits and direct `@playwright/test` imports in `tests/`.

## Reporting

Every failed test carries a screenshot, a video, the Playwright error context and
**`api-exchanges.json`**: every API call the test made, with passwords and tokens redacted. The
first retry adds a full **trace**.

| Playwright HTML report (merged from all shards)         | Allure: failure attachments                       |
| ------------------------------------------------------- | ------------------------------------------------- |
| ![Playwright report](docs/images/playwright-report.png) | ![Allure failure](docs/images/allure-failure.png) |

![Allure overview](docs/images/allure-overview.png)

_The red test in these screenshots was added on purpose to show the failure view, then removed._

## Quality metrics

`scripts/metrics.ts` reads the JSON report and prints pass rate, flaky rate, duration, a
per-tag breakdown, the slowest tests and every flaky test. In CI it writes the same table to
the job summary and fails the build if the flaky rate goes over budget.

```text
| Tests | 30 (30 passed, 0 failed, 0 flaky, 0 skipped) |
| Pass rate | 100% |
| Flaky rate | 0% |
```

Flaky tests are **not** counted as passed: a retry that hides a problem is not a pass.

## Flakiness

Prevented by lint rules and fixtures, detected by CI-only retries and the nightly flake hunt,
contained by a quarantine tag that must link an issue. The full policy, including real root
causes found in this suite, is in [docs/flaky-policy.md](docs/flaky-policy.md).

## AI-assisted development

Built with Claude Code under a review loop: explore the real app, generate a small slice, run
it, fix root causes, prove stability, review against a checklist. The workflow, the guardrails
and the real AI mistakes they caught are in [docs/ai-workflow.md](docs/ai-workflow.md).

## Python comparison

[`python/`](python) mirrors the core fixtures and tests with pytest-playwright. The differences
are discussed in [docs/python-vs-typescript.md](docs/python-vs-typescript.md).

## Project layout

| Path                            | Purpose                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------- |
| `config/`                       | Typed, validated config and per-environment files                                     |
| `src/api/`                      | Endpoint classes on Playwright's `APIRequestContext`, zod contracts, request recorder |
| `src/data/`                     | Builders producing unique test data                                                   |
| `src/pages/`, `src/components/` | Page objects (one per route) and reusable UI parts                                    |
| `src/fixtures/`                 | The fixture layers, cleanup registry, session injection, quarantine guard             |
| `src/a11y/`                     | axe scanner, known-violation baseline, custom matcher                                 |
| `tests/`                        | Specs only, grouped by layer; screenshot baselines in `tests/__screenshots__`         |
| `scripts/`                      | Metrics and wait-for-app (Node built-ins only)                                        |
| `docker/`, `docker-compose.yml` | Test runner image; app plus tests in one command                                      |
| `.github/workflows/`            | CI (gated, sharded) and the nightly flake hunt                                        |
| `docs/`                         | Flaky policy, AI workflow, Python comparison                                          |
| `python/`                       | pytest-playwright comparison suite                                                    |

## Merge gate setup

The workflow ends in a single **`CI passed`** job that is green only if lint, type-check, every
shard, the Python suite and the report job succeeded. Make it the one required check:

```bash
gh api -X PUT repos/haithamcz/playwright-ts-python/branches/main/protection \
  --input - <<'EOF'
{ "required_status_checks": { "strict": true, "contexts": ["CI passed"] },
  "enforce_admins": false, "required_pull_request_reviews": null, "restrictions": null }
EOF
```

Branch protection and GitHub Pages need a public repository (or a paid plan). The Pages deploy
step only runs when the repo is public.

## License

MIT
