
// Appended to the Field Manual reader by scripts/prepare-manual.py.
// Mirrors the portfolio's motion preference, and follows its day/night choice
// unless the reader has its own saved theme. No network calls, no markup injection.
(function () {
  var root = document.documentElement;
  var preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function sync() {
    root.classList.toggle("motion-off", read("atelier-motion") === "off" || preference.matches);
    if (!read("field-manual-theme-atelier2")) {
      var site = read("grove-theme");
      var dark = site ? site === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.theme = dark ? "nocturne" : "paper";
    }
  }
  sync();
  preference.addEventListener("change", sync);
  window.addEventListener("storage", function (e) {
    if (e.key === null || e.key === "atelier-motion" || e.key === "grove-theme") sync();
  });
})();
