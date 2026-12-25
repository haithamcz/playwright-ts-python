## What and why

<!-- One or two sentences. Link the issue if there is one. -->

## How it was tested

- [ ] `npm run lint && npm run typecheck && npm run format:check`
- [ ] `npx playwright test` (or the affected tags)
- [ ] New or changed tests: `npx playwright test <spec> --repeat-each=5`

## Test review checklist (applies to human- and AI-written tests: docs/ai-workflow.md)

- [ ] It can fail: I saw it go red once
- [ ] Asserts the outcome (API / source of truth where possible), not just the click
- [ ] Locators: role/name first; exceptions commented
- [ ] No logic, sleeps, `force: true` or extra retries in specs
- [ ] Test data created via fixtures and cleaned up
- [ ] Screenshot or a11y baseline changes are intended and explained
- [ ] No secrets or personal data in code, snapshots or attachments
