import { describe, expect, it } from "vitest";
import { createEmitter } from "./emitter.js";

describe("createEmitter", () => {
  it("delivers events to listeners in order", () => {
    const emitter = createEmitter<number>();
    const seen: string[] = [];
    emitter.on((n) => seen.push(`a${n}`));
    emitter.on((n) => seen.push(`b${n}`));
    emitter.emit(1);
    expect(seen).toEqual(["a1", "b1"]);
  });

  it("returns an unsubscribe function", () => {
    const emitter = createEmitter<number>();
    const seen: number[] = [];
    const unsubscribe = emitter.on((n) => seen.push(n));
    emitter.emit(1);
    unsubscribe();
    emitter.emit(2);
    expect(seen).toEqual([1]);
  });

  it("once fires a single time", () => {
    const emitter = createEmitter<string>();
    const seen: string[] = [];
    emitter.once((s) => seen.push(s));
    emitter.emit("a");
    emitter.emit("b");
    expect(seen).toEqual(["a"]);
    expect(emitter.size).toBe(0);
  });

  it("off removes a listener", () => {
    const emitter = createEmitter<number>();
    const listener = (n: number): void => void n;
    emitter.on(listener);
    emitter.off(listener);
    expect(emitter.size).toBe(0);
  });

  it("tracks size", () => {
    const emitter = createEmitter<number>();
    expect(emitter.size).toBe(0);
    emitter.on(() => {});
    emitter.on(() => {});
    expect(emitter.size).toBe(2);
  });

  it("lets listeners remove themselves during an emit", () => {
    const emitter = createEmitter<number>();
    const seen: number[] = [];
    const unsubscribe = emitter.on((n) => {
      seen.push(n);
      unsubscribe();
    });
    emitter.emit(1);
    emitter.emit(2);
    expect(seen).toEqual([1]);
  });

  it("propagates listener errors to the caller", () => {
    const emitter = createEmitter<number>();
    emitter.on(() => {
      throw new Error("listener failed");
    });
    expect(() => emitter.emit(1)).toThrow("listener failed");
  });
});
