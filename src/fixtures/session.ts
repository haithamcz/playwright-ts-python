import type { Page } from '@playwright/test';
import type { Session } from '@src/api/ApiClient';

/**
 * Puts an API-obtained session into the browser exactly where the SPA keeps it:
 * localStorage.token, sessionStorage.bid and a `token` cookie.
 *
 * Why not storageState? The basket id lives in sessionStorage, which storageState
 * does not persist. An init script also keeps every test's session private.
 *
 * Init scripts run on every page load, so a naive version would resurrect the session
 * after the app logs out and reloads. A per-tab marker makes it inject exactly once.
 */
export async function injectSession(page: Page, session: Session, baseUrl: string): Promise<void> {
  await page.context().addCookies([{ name: 'token', value: session.token, url: baseUrl }]);
  await page.addInitScript(({ token, basketId }) => {
    const marker = '__test_session_injected';
    if (window.sessionStorage.getItem(marker)) return;
    window.sessionStorage.setItem(marker, '1');
    window.localStorage.setItem('token', token);
    window.sessionStorage.setItem('bid', String(basketId));
  }, session);
}
