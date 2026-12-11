export function safeContentLink(value: string, fallback = ""): string {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function countdown(date: string, now = Date.now()) {
  const difference = Math.max(0, new Date(date).getTime() - now);
  if (!Number.isFinite(difference)) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return { days: Math.floor(difference / 86400000), hours: Math.floor(difference / 3600000) % 24, minutes: Math.floor(difference / 60000) % 60, seconds: Math.floor(difference / 1000) % 60 };
}