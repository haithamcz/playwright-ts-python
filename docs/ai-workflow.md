# AI-assisted test development

This framework was built with an AI coding assistant (Claude Code) working in the repository,
with me reviewing every change. This page explains how that works, where the AI helps, where
it goes wrong, and the checklist an AI-written test must pass before it is merged.

## Who did what

| Me                                                                                                | The AI assistant                                             |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Set the goal, scope and milestones, and what the framework must show                              | Explored the app and proposed designs, with the trade-offs   |
| Chose the stack, the demo app and the constraints (built-ins first, no employer code, no secrets) | Drafted page objects, fixtures, tests, CI and docs           |
| Decided between options when there was a real trade-off                                           | Ran the gates and tests, and reported failures with evidence |
| Reviewed every change and committed it myself                                                     | Fixed what review, tooling or test runs found                |

The AI works fast but never has the final say: nothing goes in until it passes the CI gates
and my review.

The short version: **AI writes the first draft fast; tooling and review decide whether it is
true.** Nothing is trusted because it looks plausible. It is trusted because it ran, it can
fail, and it follows the same rules as human code.

## The loop

1. **Explore the real app, not the AI's memory.** Before writing a page object, the assistant
   loads the page and dumps its accessibility tree (`locator('body').ariaSnapshot()`). Locators
   come from what the app really exposes, not from guessing at a typical Angular app.
2. **Generate a small slice.** One page object plus one or two tests, not a whole suite at once.
3. **Run it immediately.** Type-check, lint, then the tests. A failure is read from the
   Playwright error context (page snapshot plus call log), not patched blindly.
4. **Fix the root cause.** If a test is unstable, the fix goes into the page object or fixture,
   never a sleep or a retry (see [flaky-policy.md](flaky-policy.md)).
5. **Prove stability.** New tests run with `--repeat-each=5` across parallel workers before the
   change is considered done.
6. **Human review** with the checklist below, then a pull request through the CI gates.

## Guardrails that make AI output safe to accept

Prompts are not enough; rules have to be executable. These are enforced on every change, by
whoever (or whatever) wrote it:

- **Strict TypeScript** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
  When the API client changed shape, the compiler flagged every outdated spec at once.
- **ESLint rules specific to tests**: no locators in specs, no `waitForTimeout`, no floating
  promises, and specs must import from `@fixtures`. The linter caught the assistant writing a
  `getByRole` call straight into a spec.
- **Contract checks at the API boundary**: every response is parsed with a zod schema, so an AI
  "remembering" a field that does not exist fails right away.
- **Accessibility and visual baselines**: an assistant cannot quietly accept a new violation or
  a changed screenshot. Both need an explicit, reviewed file change.

## Real mistakes caught during this project

Kept here on purpose. They show why the loop exists.

| AI draft                                                              | What was wrong                                                                      | Caught by                                                             |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `toHaveAccessibleName(list.map(() => /./))` to compare search results | Not a valid way to check a list; it would never have tested the names               | Self-review before running; replaced with `toHaveText(expectedNames)` |
| Saving login with `storageState`                                      | The app keeps the basket id in `sessionStorage`, which `storageState` does not save | Exploring the app's storage first                                     |
| Session injection with `addInitScript`                                | Re-ran on every reload, so logout "didn't work"                                     | Logout test timed out; `DEBUG=pw:api` trace                           |
| Clicking the account menu toggle while the menu was open              | The menu backdrop intercepts the click                                              | Call log showed "retrying click action"                               |
| `npm pkg set … --json` for mixed values                               | Broke `package.json` scripts silently                                               | The next test run failed to load config                               |
| Accessibility baseline written from 3 pages                           | The basket page had 2 more real violations                                          | The custom matcher failed on the 4th page                             |
| Report screenshot for the README                                      | Contained the developer's machine name (`host` label)                               | Reviewing the image before committing it                              |

## Review checklist for AI-written tests

This checklist is also in the pull request template.

- [ ] **It can fail.** I broke the behaviour (or the assertion) once and saw the test go red.
- [ ] **It asserts the outcome, not just the click.** Important state is confirmed at the source
      of truth (API) where possible.
- [ ] **Locators follow the strategy**: role and accessible name first; any exception has a
      comment explaining why.
- [ ] **No logic in the spec**: no loops or conditionals over UI state; it reads like the scenario.
- [ ] **Data is unique and cleaned up**: created through fixtures, nothing hard-coded or shared.
- [ ] **No sleeps, no `force: true`, no extra retries** added to make it pass.
- [ ] **Stable**: passed `--repeat-each=5` with parallel workers.
- [ ] **No secrets or personal data** in code, fixtures, snapshots or report attachments.
- [ ] **I understand every line.** If I could not explain it in review, it does not merge.

## Prompting patterns that worked

- Give the assistant a **project rules file** (a local `CLAUDE.md` with the conventions above), so they are applied
  without repeating them.
- Ask for **exploration output first** ("dump the ARIA tree of /#/basket"), then the code.
- Ask for **one milestone per branch and pull request**, so each AI change is small enough to
  review properly.
- When something fails, ask for the **root cause with evidence** (trace, call log) before any fix.
