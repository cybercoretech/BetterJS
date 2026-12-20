// API reference pages: shared chrome, the "on this page" list opened on wide
// screens, and the export filter on the index. Code is highlighted at build time.
import "./chrome.js";

// "On this page" ships closed so phones never shift when the script runs; on
// wide screens it sits in its own sidebar column, so opening it moves nothing.
const onPage = document.querySelector(".api-onpage");
if (onPage && matchMedia("(min-width: 1025px)").matches) onPage.open = true;

const input = document.querySelector("#api-q");
if (input) {
  const count = document.querySelector("#api-count");
  const cards = [...document.querySelectorAll(".api-card")];
  const total = cards.reduce((n, c) => n + c.querySelectorAll(".api-chips li").length, 0);

  const apply = () => {
    const term = input.value.trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const pkgMatch = term !== "" && card.dataset.pkg.includes(term);
      let visible = 0;
      for (const li of card.querySelectorAll(".api-chips li")) {
        const hit = !term || pkgMatch || li.textContent.toLowerCase().includes(term);
        li.hidden = !hit;
        if (hit) visible++;
      }
      card.hidden = visible === 0;
      shown += visible;
    }
    for (const line of document.querySelectorAll(".api-line")) {
      line.hidden = !line.querySelector(".api-card:not([hidden])");
    }
    count.textContent = term ? `${shown} of ${total} exports` : "";
  };
  input.addEventListener("input", apply);
  apply();
}
