// Page chrome shared by the landing page and the API pages: copy buttons and
// the small-screen menu drawer.
const $ = (s, el = document) => el.querySelector(s);

// ── copy buttons ──
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-copy]");
  if (!btn) return;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    const flag = btn.querySelector(".copied");
    if (flag) {
      flag.textContent = "copied";
      setTimeout(() => {
        flag.textContent = "";
      }, 1600);
    } else {
      const was = btn.firstChild.textContent;
      btn.firstChild.textContent = "copied";
      setTimeout(() => {
        btn.firstChild.textContent = was;
      }, 1600);
    }
  } catch {
    /* clipboard blocked: the command is visible on the button */
  }
});

// ── drawer ──
const burger = $(".burger"),
  drawer = $("#drawer");
function setDrawer(open) {
  drawer.style.top = `${$(".bar").getBoundingClientRect().bottom}px`;
  drawer.hidden = !open;
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
burger.addEventListener("click", () => setDrawer(drawer.hidden));
drawer.addEventListener("click", (e) => {
  if (e.target.closest("a")) setDrawer(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !drawer.hidden) {
    setDrawer(false);
    burger.focus();
  }
});
matchMedia("(min-width: 1280px)").addEventListener("change", (e) => {
  if (e.matches) setDrawer(false);
});
