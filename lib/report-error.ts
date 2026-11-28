import { randomUUID } from "crypto";

type ErrorContext = Record<string, string | number | boolean | undefined>;

export async function reportError(
  error: unknown,
  context: ErrorContext = {},
): Promise<void> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\//, "");
    const eventId = randomUUID().replace(/-/g, "");
    const message = error instanceof Error ? error.message : String(error);

    const payload = {
      event_id: eventId,
      timestamp: new Date().toISOString(),
      platform: "node",
      level: "error",
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV,
      server_name: process.env.VERCEL_URL || "local",
      message: { formatted: message },
      exception: error instanceof Error
        ? { values: [{ type: error.name, value: error.message }] }
        : undefined,
      extra: context,
    };

    const response = await fetch(`https://${url.host}/api/${projectId}/store/`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-sentry-auth": `Sentry sentry_version=7, sentry_key=${url.username}, sentry_client=artel/1.0`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error("Sentry report failed", response.status);
    }
  } catch (reportingError) {
    console.error(
      "Sentry reporting error",
      reportingError instanceof Error ? reportingError.message : "unknown",
    );
  }
}
