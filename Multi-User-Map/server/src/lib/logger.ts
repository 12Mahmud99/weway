const SENSITIVE_KEY_PATTERN =
  /(password|token|secret|authorization|cookie|refresh|access)/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, depth + 1));
  }
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      output[key] = SENSITIVE_KEY_PATTERN.test(key)
        ? "[redacted]"
        : redact(inner, depth + 1);
    }
    return output;
  }
  return value;
}

export function logError(err: unknown): void {
  const payload = {
    level: "error",
    timestamp: new Date().toISOString(),
    message: err instanceof Error ? err.message : "Unknown error",
    stack: err instanceof Error ? err.stack : undefined,
    details: redact(err),
  };
  console.error(JSON.stringify(payload));
}