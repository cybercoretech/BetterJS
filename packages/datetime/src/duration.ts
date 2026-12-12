/**
 * Formats a span of milliseconds as a short human duration.
 *
 * Largest units first, zero units skipped: `"1d 2h 3m 4s"`.
 *
 * @example
 * formatDuration(0);          // "0s"
 * formatDuration(90_000);     // "1m 30s"
 * formatDuration(3_723_000);  // "1h 2m 3s"
 */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError(`formatDuration: ms must be a finite number >= 0, got ${ms}`);
  }

  const totalSeconds = Math.floor(ms / 1000);
  if (totalSeconds === 0) return "0s";

  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0) parts.push(`${seconds}s`);
  return parts.join(" ");
}
