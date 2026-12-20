import { describe, expect, it } from "vitest";
import { download } from "./typed-events.js";

describe("download", () => {
  it("reports progress, then done, to typed listeners", () => {
    const seen: string[] = [];
    const events = download(["a.png", "b.png"]);
    events.on((e) => {
      if (e.type === "progress") seen.push(`${e.file} ${e.percent}%`);
      else seen.push(`done ${e.files}`);
    });
    events.start();
    expect(seen).toEqual(["a.png 50%", "b.png 100%", "done 2"]);
  });

  it("a once listener hears only the first event", () => {
    const seen: string[] = [];
    const events = download(["a.png", "b.png"]);
    events.once((e) => seen.push(e.type));
    events.start();
    expect(seen).toEqual(["progress"]);
  });

  it("unsubscribing stops the events", () => {
    const seen: string[] = [];
    const events = download(["a.png", "b.png"]);
    const stop = events.on((e) => seen.push(e.type));
    stop();
    events.start();
    expect(seen).toEqual([]);
  });
});
