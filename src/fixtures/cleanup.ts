import { test } from '@playwright/test';

type Task = { label: string; run: () => Promise<unknown> };

/**
 * Per-test teardown registry. Whatever creates data registers how to undo it;
 * tasks run last-in-first-out after the test, each as a visible report step.
 * A failing task does not stop the others, and all failures surface together.
 */
export class Cleanup {
  private readonly tasks: Task[] = [];

  defer(label: string, run: () => Promise<unknown>): void {
    this.tasks.push({ label, run });
  }

  async runAll(): Promise<void> {
    const errors: unknown[] = [];
    for (const task of this.tasks.reverse()) {
      await test.step(`cleanup: ${task.label}`, task.run, { box: true }).catch((e: unknown) => {
        errors.push(e);
      });
    }
    if (errors.length > 0)
      throw new AggregateError(errors, `${errors.length} cleanup task(s) failed`);
  }
}
