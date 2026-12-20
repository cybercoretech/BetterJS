import { describe, expect, it } from "vitest";
import { addToCart, initialState, setTheme } from "./nested-state.js";

describe("nested state updates", () => {
  it("changes one nested value and leaves the original alone", () => {
    const next = setTheme(initialState, "light");
    expect(next.user.settings.theme).toBe("light");
    expect(initialState.user.settings.theme).toBe("dark");
  });

  it("reuses every branch it did not touch", () => {
    const next = setTheme(initialState, "light");
    expect(next.cart).toBe(initialState.cart);
  });

  it("adds to a nested list without mutating it", () => {
    const next = addToCart(initialState, { sku: "mug", qty: 1 });
    expect(next.cart.items.map((i) => i.sku)).toEqual(["tee", "mug"]);
    expect(initialState.cart.items).toHaveLength(1);
  });

  it("the starting state is frozen, so mutation throws", () => {
    expect(() => {
      (initialState.user.settings as { theme: string }).theme = "x";
    }).toThrow(TypeError);
  });
});
