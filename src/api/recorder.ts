import type { APIRequestContext, APIResponse } from '@playwright/test';

export interface ApiExchange {
  method: string;
  url: string;
  requestBody?: unknown;
  status?: number;
  responseBody?: string;
  durationMs: number;
  error?: string;
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch'] as const;
const MAX_BODY = 4_000;
/** Never write tokens or passwords into a report, even in a demo. */
const SECRET_KEYS = /^(password|passwordRepeat|token|authorization|securityAnswer)$/i;

/**
 * Wraps an APIRequestContext and keeps a log of every call made through it.
 * The `api` fixture attaches this log to the report when a test fails, so a broken
 * precondition shows exactly what was sent and what came back.
 */
export class ApiRecorder {
  readonly exchanges: ApiExchange[] = [];

  wrap(request: APIRequestContext): APIRequestContext {
    return new Proxy(request, {
      get: (target, prop, receiver) => {
        const value: unknown = Reflect.get(target, prop, receiver);
        if (typeof value !== 'function' || !METHODS.includes(prop as (typeof METHODS)[number])) {
          return typeof value === 'function'
            ? (value as (...args: unknown[]) => unknown).bind(target)
            : value;
        }
        const call = value as (url: string, options?: { data?: unknown }) => Promise<APIResponse>;
        return async (url: string, options?: { data?: unknown; method?: string }) => {
          const started = Date.now();
          const exchange: ApiExchange = {
            method: (options?.method ?? (prop === 'fetch' ? 'GET' : String(prop))).toUpperCase(),
            url,
            requestBody: redact(options?.data),
            durationMs: 0,
          };
          this.exchanges.push(exchange);
          try {
            const res = await call.call(target, url, options);
            exchange.status = res.status();
            exchange.url = res.url();
            exchange.responseBody = await bodyPreview(res);
            return res;
          } catch (e) {
            exchange.error = e instanceof Error ? e.message : String(e);
            throw e;
          } finally {
            exchange.durationMs = Date.now() - started;
          }
        };
      },
    });
  }
}

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, SECRET_KEYS.test(k) ? '***' : redact(v)]),
    );
  }
  return value;
}

async function bodyPreview(res: APIResponse): Promise<string> {
  try {
    const text = (await res.text()).replace(/"token":"[^"]+"/g, '"token":"***"');
    return text.length > MAX_BODY ? `${text.slice(0, MAX_BODY)}… (${text.length} chars)` : text;
  } catch {
    return '<unreadable body>';
  }
}
