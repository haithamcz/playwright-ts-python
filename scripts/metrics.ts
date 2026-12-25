/**
 * Quality metrics from a Playwright JSON report.
 *
 *   node scripts/metrics.ts [reports/results.json] [--max-flaky-rate=5]
 *
 * Prints pass rate, flaky rate, duration, the slowest tests and every flaky test.
 * In GitHub Actions it also writes a Markdown summary to the job page, and it always
 * writes reports/metrics.json so runs can be compared over time.
 * Uses only Node built-ins and runs with Node's native TypeScript support.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

interface JsonResult {
  status: 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';
  duration: number;
  retry: number;
}
interface JsonTest {
  status: 'expected' | 'unexpected' | 'flaky' | 'skipped';
  results: JsonResult[];
}
interface JsonSpec {
  title: string;
  file: string;
  tags: string[];
  tests: JsonTest[];
}
interface JsonSuite {
  title: string;
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}
interface JsonReport {
  suites: JsonSuite[];
  stats: { startTime: string; duration: number };
}

type Outcome = 'passed' | 'failed' | 'flaky' | 'skipped';
interface Row {
  title: string;
  tags: string[];
  outcome: Outcome;
  durationMs: number;
  attempts: number;
}

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--')) ?? 'reports/results.json';
const maxFlakyRate = Number(
  args.find((a) => a.startsWith('--max-flaky-rate='))?.split('=')[1] ?? NaN,
);

const report = JSON.parse(readFileSync(file, 'utf8')) as JsonReport;

const rows: Row[] = [];
const collect = (suite: JsonSuite, trail: string[]): void => {
  const here = suite.title && !suite.title.endsWith('.ts') ? [...trail, suite.title] : trail;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const outcome: Outcome =
        t.status === 'expected' ? 'passed' : t.status === 'unexpected' ? 'failed' : t.status;
      rows.push({
        title: `${spec.file} › ${[...here, spec.title].join(' › ')}`,
        tags: spec.tags,
        outcome,
        durationMs: t.results.reduce((sum, r) => sum + r.duration, 0),
        attempts: t.results.length,
      });
    }
  }
  for (const child of suite.suites ?? []) collect(child, here);
};
report.suites.forEach((s) => collect(s, []));

const count = (o: Outcome, list = rows) => list.filter((r) => r.outcome === o).length;
const executed = rows.filter((r) => r.outcome !== 'skipped');
const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 1000) / 10);

const metrics = {
  startedAt: report.stats.startTime,
  wallClockSec: Math.round(report.stats.duration / 100) / 10,
  total: rows.length,
  passed: count('passed'),
  failed: count('failed'),
  flaky: count('flaky'),
  skipped: count('skipped'),
  // Pass rate counts flaky tests as NOT passing: a retry that hides a problem is not a pass.
  passRate: pct(count('passed'), executed.length),
  flakyRate: pct(count('flaky'), executed.length),
  testTimeSec: Math.round(executed.reduce((s, r) => s + r.durationMs, 0) / 100) / 10,
  byTag: Object.fromEntries(
    [...new Set(rows.flatMap((r) => r.tags))].sort().map((tag) => {
      const tagged = rows.filter((r) => r.tags.includes(tag));
      return [
        tag,
        { total: tagged.length, failed: count('failed', tagged), flaky: count('flaky', tagged) },
      ];
    }),
  ),
  slowest: [...executed]
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, 5)
    .map((r) => ({ title: r.title, sec: Math.round(r.durationMs / 100) / 10 })),
  flakyTests: rows.filter((r) => r.outcome === 'flaky').map((r) => r.title),
  failedTests: rows.filter((r) => r.outcome === 'failed').map((r) => r.title),
};

const lines = [
  `## Test metrics`,
  ``,
  `| Metric | Value |`,
  `| --- | --- |`,
  `| Tests | ${metrics.total} (${metrics.passed} passed, ${metrics.failed} failed, ${metrics.flaky} flaky, ${metrics.skipped} skipped) |`,
  `| Pass rate | ${metrics.passRate}% |`,
  `| Flaky rate | ${metrics.flakyRate}% |`,
  `| Wall clock | ${metrics.wallClockSec}s |`,
  `| Summed test time | ${metrics.testTimeSec}s |`,
  ``,
  `| Tag | Tests | Failed | Flaky |`,
  `| --- | --- | --- | --- |`,
  ...Object.entries(metrics.byTag).map(
    ([tag, v]) => `| @${tag} | ${v.total} | ${v.failed} | ${v.flaky} |`,
  ),
  ``,
  `**Slowest tests**`,
  ...metrics.slowest.map((s) => `- ${s.sec}s ${s.title}`),
];
if (metrics.flakyTests.length > 0) {
  lines.push('', '**Flaky (passed only on retry) → see docs/flaky-policy.md**');
  lines.push(...metrics.flakyTests.map((t) => `- ${t}`));
}
if (metrics.failedTests.length > 0) {
  lines.push('', '**Failed**', ...metrics.failedTests.map((t) => `- ${t}`));
}
const markdown = lines.join('\n');

console.log(markdown);
writeFileSync(path.join(path.dirname(file), 'metrics.json'), JSON.stringify(metrics, null, 2));
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);

if (!Number.isNaN(maxFlakyRate) && metrics.flakyRate > maxFlakyRate) {
  console.error(`\nFlaky rate ${metrics.flakyRate}% exceeds the budget of ${maxFlakyRate}%.`);
  process.exitCode = 1;
}
