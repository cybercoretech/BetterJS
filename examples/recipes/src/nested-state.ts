/**
 * Update nested state without changing the original
 *
 * UI state (React, Redux, signals) must be replaced, not edited, so the
 * framework can see what changed. `setIn` and `updateIn` copy only the path
 * they change and reuse every other branch, so unchanged parts keep their
 * identity and skip re-rendering. `freezeDeep` makes the starting state
 * throw on any accidental edit, and `DeepReadonly` makes such an edit a
 * compile error before that.
 */
import { freezeDeep, push, setIn, updateIn } from "@betterjs-dev/immutable";
import type { DeepReadonly } from "@betterjs-dev/types";

export interface CartItem {
  sku: string;
  qty: number;
}

type Theme = "dark" | "light";

export type State = DeepReadonly<{
  user: { name: string; settings: { theme: Theme } };
  cart: { items: CartItem[] };
}>;

export const initialState: State = freezeDeep({
  user: { name: "Ada", settings: { theme: "dark" as Theme } },
  cart: { items: [{ sku: "tee", qty: 2 }] },
});

export const setTheme = (state: State, theme: Theme): State =>
  setIn(state, ["user", "settings", "theme"], theme);

export const addToCart = (state: State, item: CartItem): State =>
  updateIn(state, ["cart", "items"], (items) => push(items as readonly CartItem[], item));
