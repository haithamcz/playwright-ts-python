# Upgrading Playwright

Playwright is deliberately **not** updated by Dependabot. CI and `npm run test:docker` run
inside the official Playwright Docker image, which ships the browsers for **one exact**
Playwright version. If only the npm package moves, it looks for browsers the image does not
have and every test job fails. A new browser version can also change rendering slightly, so
screenshot baselines may need re-rendering.

Everything that has to move together, in one pull request:

| Where                              | What                                                                  |
| ---------------------------------- | --------------------------------------------------------------------- |
| `package.json`                     | `@playwright/test`                                                    |
| `docker/tests.Dockerfile`          | `FROM mcr.microsoft.com/playwright:vX.Y.Z-noble`                      |
| `.github/workflows/ci.yml`         | `container.image` in the `e2e` and `quarantine` jobs                  |
| `.github/workflows/flake-hunt.yml` | `container.image`                                                     |
| `python/pyproject.toml`            | `playwright==X.Y.Z` (optional, keeps both suites on the same browser) |
| `tests/__screenshots__/`           | re-rendered baselines, only if they really changed                    |

## Steps

```bash
git switch -c chore/playwright-X.Y.Z
npm install -D @playwright/test@X.Y.Z
grep -rl "playwright:v" docker .github | xargs sed -i 's/playwright:v[0-9.]*-noble/playwright:vX.Y.Z-noble/'
npx playwright install chromium                 # browsers for local runs

npm run lint && npm run typecheck
npm run test:docker                             # full suite in the new image, visual included
```

If only visual tests fail, open the diff images in `reports/html` and check the change is a
rendering detail (anti-aliasing, font hinting) and not a real UI change. Then re-render:

```bash
npm run test:visual:update
git diff --stat tests/__screenshots__           # review every changed baseline
```

Open the PR, explain any baseline changes in the description, and merge once `CI passed` is
green.
