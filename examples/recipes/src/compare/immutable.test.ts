import { describe, expect, it } from "vitest";
import { setTheme, type State } from "./immutable.js";

const state: State = { user: { settings: { theme: "dark" } }, cart: { items: ["tee"] } };

describe("compare/immutable", () => {
  it("returns a new state and leaves the old one alone", () => {
    const next = setTheme(state, "light");
    expect(next.user.settings.theme).toBe("light");
    expect(state.user.settings.theme).toBe("dark");
  });
  it("reuses the branches it did not touch", () =>
    expect(setTheme(state, "light").cart).toBe(state.cart));
});
