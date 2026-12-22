// Scroll choreography for the home hero: the view sinks below ground, the roots grow,
// then the attack path draws hop by hop. With reduced motion or motion off, the hero stays still.
const scene = document.querySelector<HTMLElement>("[data-grove-scene]");
const view = scene?.querySelector<HTMLElement>("[data-grove-view]");
const art = scene?.querySelector<SVGSVGElement>("[data-grove-art]");

if (scene && view && art) {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const caps = [...scene.querySelectorAll<HTMLElement>("[data-cap]")];
  const roots = [...scene.querySelectorAll<SVGPathElement>(".g-root")];
  const hops = [...scene.querySelectorAll<SVGPathElement>(".g-hop")];
  const nodes = [...scene.querySelectorAll<SVGGElement>(".g-node")];
  const gauge = scene.querySelector<HTMLElement>("[data-grove-hops]");
  const hint = scene.querySelector<HTMLElement>("[data-grove-hint]");
  const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
  const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  let scale = 1, viewHeight = 0, live = false, frame = 0, current = -1;

  const still = () => reduce.matches || root.classList.contains("motion-off");

  function layout() {
    viewHeight = view!.clientHeight;
    const width = view!.clientWidth;
    if (live) {
      // On phones the view is short, so frame just the crown and the ground line at first.
      scale = Math.min(width / 600, viewHeight / (width < 821 ? 470 : 540));
      art!.style.height = `${1100 * scale}px`;
      art!.style.width = `${600 * scale}px`;
    } else {
      art!.style.height = art!.style.width = "";
      art!.style.transform = "";
    }
    render();
  }

  function setCaption(index: number) {
    if (index === current) return;
    current = index;
    caps.forEach((cap, i) => {
      const on = i === index;
      cap.classList.toggle("is-on", on);
      cap.classList.toggle("is-off", !on);
      cap.inert = !on;
    });
  }

  function render() {
    frame = 0;
    if (!live) return;
    const box = scene!.getBoundingClientRect();
    const p = clamp(-box.top / Math.max(1, scene!.offsetHeight - innerHeight));
    const camera = ease(span(p, .12, .62)) * Math.max(0, 1100 * scale - viewHeight);
    art!.style.transform = `translate(-50%, ${-camera}px)`;
    const grown = span(p, .1, .55);
    roots.forEach((path) => {
      const t = clamp(grown * 5 - (Number(path.dataset.depth) - 1) * .8);
      path.style.strokeDashoffset = String(1 - t);
      path.style.visibility = t > 0 ? "visible" : "hidden";
    });
    const progress = span(p, .32, .86) * hops.length;
    let reached = 0;
    hops.forEach((path, i) => {
      const t = clamp(progress - i);
      path.style.strokeDashoffset = String(1 - t);
      path.style.visibility = t > 0 ? "visible" : "hidden";
      const on = t >= 1;
      nodes[i].classList.toggle("is-on", on);
      if (on) reached++;
    });
    if (gauge) gauge.textContent = `${reached}/${hops.length}`;
    if (hint) hint.style.opacity = p > .04 ? "0" : "1";
    setCaption(p < .26 ? 0 : p < .86 ? 1 : 2);
  }

  function setMode() {
    live = !still();
    scene!.classList.toggle("is-live", live);
    if (!live) {
      caps.forEach((cap) => { cap.classList.remove("is-on", "is-off"); cap.inert = false; });
      [...roots, ...hops].forEach((path) => { path.style.strokeDashoffset = ""; path.style.visibility = ""; });
      nodes.forEach((node) => node.classList.remove("is-on"));
      if (gauge) gauge.textContent = `${hops.length}/${hops.length}`;
      current = -1;
    }
    layout();
  }

  addEventListener("scroll", () => { if (live && !frame) frame = requestAnimationFrame(render); }, { passive: true });
  new ResizeObserver(layout).observe(view);
  reduce.addEventListener("change", setMode);
  addEventListener("grove:motion", setMode);
  setMode();
}
