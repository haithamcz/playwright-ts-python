import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import { config } from './config/env';

const QUARANTINE_TAG = /@quarantine/;

const reporters: ReporterDescription[] = [
  [config.isCI ? 'dot' : 'list'],
  ['html', { open: 'never', outputFolder: 'reports/html' }],
  ['json', { outputFile: 'reports/results.json' }],
  [
    'allure-playwright',
    {
      resultsDir: 'reports/allure-results',
      detail: true,
      suiteTitle: true,
      environmentInfo: { TEST_ENV: config.env, BASE_URL: config.baseUrl, node: process.version },
    },
  ],
];
// CI shards each write a blob; a later job merges them into one HTML/JSON report.
if (config.isCI) reporters.push(['blob', { outputDir: 'reports/blob' }]);

export default defineConfig({
  testDir: './tests',
  outputDir: 'reports/test-results',
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: config.isCI,
  // Retries only in CI: locally a flake should be seen, not hidden. See docs/flaky-policy.md.
  retries: config.isCI ? 2 : 0,
  ...(config.workers !== undefined && { workers: config.workers }),
  ...(config.quarantine === 'only' ? { grep: QUARANTINE_TAG } : { grepInvert: QUARANTINE_TAG }),
  reporter: reporters,
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide' },
  },
  use: {
    baseURL: config.baseUrl,
    testIdAttribute: 'data-testid',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // App-level preconditions that are not under test: dismissed cookie banner, fixed language.
    storageState: {
      cookies: [
        { name: 'cookieconsent_status', value: 'dismiss' },
        { name: 'language', value: 'en' },
      ].map((c) => ({
        ...c,
        domain: new URL(config.baseUrl).hostname,
        path: '/',
        expires: -1,
        httpOnly: false,
        secure: false,
        sameSite: 'Lax' as const,
      })),
      origins: [],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
