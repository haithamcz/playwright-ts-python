/**
 * Blocks until the app under test answers, or fails after a timeout.
 *   node scripts/wait-for-app.ts http://juice-shop:3000 [timeoutSec=120]
 * Docker Compose uses a healthcheck instead; this is for CI service containers, whose
 * startup GitHub does not wait for in a way the job can rely on.
 */
export {};

const [baseUrl = 'http://localhost:3000', timeoutArg = '120'] = process.argv.slice(2);
const deadline = Date.now() + Number(timeoutArg) * 1000;
const probe = new URL('/rest/admin/application-version', baseUrl);

while (Date.now() < deadline) {
  try {
    const res = await fetch(probe);
    if (res.ok) {
      console.log(`App is up: ${probe.href} → ${await res.text()}`);
      process.exit(0);
    }
  } catch {
    // not listening yet
  }
  await new Promise((r) => setTimeout(r, 2000));
}
console.error(`Timed out after ${timeoutArg}s waiting for ${probe.href}`);
process.exit(1);
