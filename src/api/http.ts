import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { z } from 'zod';

export interface Session {
  token: string;
  basketId: number;
  email: string;
}

/**
 * Base for endpoint classes. Built on Playwright's APIRequestContext (not axios/fetch)
 * so every call appears in the trace viewer alongside UI steps.
 */
export abstract class Endpoint {
  constructor(
    protected readonly request: APIRequestContext,
    protected readonly session?: Session,
  ) {}

  protected get authHeaders(): Record<string, string> {
    if (!this.session)
      throw new Error(`${this.constructor.name} requires an authenticated session`);
    return { Authorization: `Bearer ${this.session.token}` };
  }

  /** For DELETEs: 2xx passes; 404 passes too when the caller says "already gone is fine". */
  protected async expectDeleted(
    res: APIResponse,
    what: string,
    { ignoreMissing = false } = {},
  ): Promise<void> {
    if (res.ok() || (ignoreMissing && res.status() === 404)) return;
    throw new Error(`Failed to delete ${what}: ${res.status()} ${await res.text()}`);
  }

  /** Asserts a 2xx status and parses the body against its contract. */
  protected async parse<S extends z.ZodType>(res: APIResponse, schema: S): Promise<z.infer<S>> {
    if (!res.ok()) {
      throw new Error(`${res.status()} ${res.statusText()} from ${res.url()}\n${await res.text()}`);
    }
    const result = schema.safeParse(await res.json());
    if (!result.success) {
      throw new Error(`Contract violation in response from ${res.url()}:\n${result.error.message}`);
    }
    return result.data;
  }
}
