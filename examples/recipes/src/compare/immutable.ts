import { setIn } from "@betterjs-dev/immutable";

export interface State {
  user: { settings: { theme: "dark" | "light" } };
  cart: { items: string[] };
}

// Copies only the path it changes. The path is not type-checked: a typo compiles.
export const setTheme = (state: State, theme: "dark" | "light"): State =>
  setIn(state, ["user", "settings", "theme"], theme);
