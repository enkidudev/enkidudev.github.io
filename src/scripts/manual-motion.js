
// Honour the portfolio's decorative motion setting inside the same-origin reader.
(function () {
  function syncMotion() {
    var disabled = false;
    try { disabled = localStorage.getItem("atelier-motion") === "off"; } catch (_) {}
    document.documentElement.classList.toggle("motion-off", disabled);
  }
  syncMotion();
  window.addEventListener("storage", function (event) {
    if (event.key === "atelier-motion" || event.key === null) syncMotion();
  });
})();
