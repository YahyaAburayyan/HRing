/**
 * Lazy Sentry init.
 *
 * Only wires up when VITE_SENTRY_DSN is set, so dev environments stay quiet
 * and the bundle doesn't ship a useless SDK to anonymous users in setups
 * without monitoring.
 *
 * Dynamic import keeps `@sentry/react` out of the main chunk when the DSN
 * isn't configured at build time.
 */
export async function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return;
  try {
    const Sentry = await import("@sentry/react");
    Sentry.init({
      dsn,
      tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? "0.1"),
      environment: (import.meta.env.VITE_SENTRY_ENV as string) ?? "production",
      // Don't capture sensitive form input — interview answers and resume text
      // should never end up in Sentry events.
      sendDefaultPii: false,
    });
  } catch (err) {
    // Sentry init shouldn't crash the app.
    // eslint-disable-next-line no-console
    console.warn("[sentry] init skipped:", err);
  }
}
