type LogLevel = "info" | "warn" | "error";

function serialize(data?: unknown) {
  if (!data) return "";
  try {
    return JSON.stringify(data);
  } catch {
    return String(data);
  }
}

export function logEvent(level: LogLevel, event: string, data?: unknown) {
  const payload = `[buildfit:${event}] ${serialize(data)}`;
  if (level === "error") console.error(payload);
  else if (level === "warn") console.warn(payload);
  else console.info(payload);
}

export function captureError(event: string, error: unknown, data?: unknown) {
  logEvent("error", event, {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    data,
    sentryReady: Boolean(process.env.SENTRY_DSN),
  });
}
