# Python (pytest-playwright) vs TypeScript (Playwright Test)

`python/` holds a small pytest suite (9 tests) against the same Juice Shop, written to mirror
the TypeScript framework. Run it with:

```bash
npm run app:up
cd python && uv sync && uv run playwright install chromium && uv run pytest
```

## Side by side

| Concern                  | TypeScript: Playwright Test                                              | Python: pytest + pytest-playwright                             |
| ------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Test runner              | Built into Playwright                                                    | pytest, with Playwright as a plugin                            |
| Fixtures                 | `test.extend({ name: async ({ deps }, use) => { …; await use(x); … } })` | `@pytest.fixture` with `yield`; same dependency-injection idea |
| Fixture typing           | Fully typed; the IDE knows every fixture a test can request              | By name only; typos are found at run time                      |
| Parallelism              | Built in (`workers`, `fullyParallel`)                                    | `pytest-xdist` (`-n auto`)                                     |
| Sharding across machines | Built in (`--shard=1/4`) plus `merge-reports`                            | Needs a plugin or your own split                               |
| Retries                  | Built in, and flaky tests are reported as **flaky**                      | `pytest-rerunfailures`; reported as reruns                     |
| Trace on first retry     | `trace: 'on-first-retry'`                                                | `--tracing retain-on-failure` (no "first retry" mode)          |
| Tags and filtering       | `{ tag: '@api' }`, `--grep`                                              | Markers (`@pytest.mark.api`), `-m api`                         |
| Visual comparison        | Built in (`toHaveScreenshot`)                                            | Not built in; needs a plugin                                   |
| HTML report              | Built in                                                                 | `pytest-html` or Allure                                        |
| Parametrisation          | A loop around `test()`                                                   | `@pytest.mark.parametrize` (cleaner)                           |
| Async model              | `async/await` everywhere (a missing `await` is a bug, so it is linted)   | Sync API by default, which reads simpler                       |

## Takeaways

- **The concepts carry over 1:1**: fixtures as dependency injection, page objects, API-seeded
  data, session injection. The same design works in both languages; see `python/conftest.py`
  next to `src/fixtures/index.ts`.
- **Playwright Test has more built in**: sharding, flaky detection, trace-on-retry, visual
  comparison and reporting. In Python you put the same pieces together from pytest plugins.
- **Python reads simpler** (sync API, `parametrize`, `yield` teardown), which suits teams whose
  product code is Python.
- **Choose by team, not by tool**: write the tests in the language the developers who must
  maintain them already use.
