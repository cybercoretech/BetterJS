/**
 * Update nested state immutably
 */
import { freezeDeep, setIn } from "@betterjs-dev/immutable";

const state = freezeDeep({ user: { settings: { theme: "dark" } }, cart: { items: ["tee"] } });
const next = setIn(state, ["user", "settings", "theme"], "light");

console.log(next.user.settings.theme, state.user.settings.theme);
// The branch it didn't touch is the same object, not a copy.
console.log(next.cart === state.cart);
