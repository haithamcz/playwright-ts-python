import path from 'node:path';
import { z } from 'zod';

/**
 * Single source of truth for runtime configuration.
 *
 * Precedence: real environment variables > config/environments/<TEST_ENV>.env.
 * `process.loadEnvFile` never overwrites variables that are already set, so CI
 * or a one-off `BASE_URL=... npx playwright test` always wins over the file.
 */
const environments = ['local', 'docker', 'ci'] as const;

const testEnv = z.enum(environments).safeParse(process.env.TEST_ENV ?? 'local');
if (!testEnv.success) {
  throw new Error(
    `TEST_ENV must be one of ${environments.join(', ')}; got "${process.env.TEST_ENV}"`,
  );
}

process.loadEnvFile(path.resolve(import.meta.dirname, 'environments', `${testEnv.data}.env`));

const schema = z.object({
  TEST_ENV: z.enum(environments).default('local'),
  BASE_URL: z.url(),
  WORKERS: z.coerce.number().int().positive().optional(),
  /** `exclude` (default): quarantined tests are skipped. `only`: run just the quarantine. */
  QUARANTINE: z.enum(['exclude', 'only']).default('exclude'),
  /**
   * Screenshot baselines are rendered in the Playwright Docker image, so fonts and
   * anti-aliasing match CI. On a bare host they would differ, so they are off by default there.
   */
  VISUAL: z.stringbool().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    `Invalid test configuration for "${testEnv.data}":\n${z.prettifyError(parsed.error)}`,
  );
}

const env = parsed.data;

export const config = Object.freeze({
  env: env.TEST_ENV,
  baseUrl: env.BASE_URL,
  workers: env.WORKERS,
  isCI: env.TEST_ENV === 'ci',
  quarantine: env.QUARANTINE,
  visual: env.VISUAL ?? env.TEST_ENV !== 'local',
});

export type Config = typeof config;
