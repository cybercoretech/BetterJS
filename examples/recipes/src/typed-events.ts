/**
 * Typed events
 *
 * Listeners get the exact event type, so `e.percent` is only reachable after
 * checking `e.type === "progress"`, and a typo in an event name is a compile
 * error rather than a listener that never fires. `on` returns its own
 * unsubscribe function, so there is no handler reference to keep for later.
 */
import { createEmitter, type Listener } from "@betterjs-dev/core";

export type DownloadEvent =
  { type: "progress"; file: string; percent: number } | { type: "done"; files: number };

export function download(files: readonly string[]) {
  const events = createEmitter<DownloadEvent>();

  return {
    on: (listener: Listener<DownloadEvent>) => events.on(listener),
    once: (listener: Listener<DownloadEvent>) => events.once(listener),
    start() {
      files.forEach((file, i) => {
        const percent = Math.round(((i + 1) / files.length) * 100);
        events.emit({ type: "progress", file, percent });
      });
      events.emit({ type: "done", files: files.length });
    },
  };
}
