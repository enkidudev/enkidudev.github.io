// Grove behaviour shared by every page: day/night wipe, motion preference, ⌘K terminal,
// growing headings and redacted figures. Decoration only: nothing here gates content.
import { sections } from "../lib/nav";
import { profile } from "../data/profile";
import { competitions, nationalWins, wins } from "../data/achievements";
import { certifications } from "../data/profile";
import { projects } from "../data/projects";

const root = document.documentElement;
const reduceQuery = matchMedia("(prefers-reduced-motion: reduce)");
const motionOff = () => reduceQuery.matches || root.classList.contains("motion-off");
const NS = "http://www.w3.org/2000/svg";

/* ---------- day / night ---------- */
const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
function paintMeta() {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark() ? "#0b120f" : "#f4f1e8");
}
function setTheme(dark: boolean, x = innerWidth - 60, y = 30) {
  const apply = () => {
    root.dataset.theme = dark ? "dark" : "light";
    try { localStorage.setItem("grove-theme", root.dataset.theme); } catch {}
    paintMeta();
  };
  const start = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } }).startViewTransition;
  if (!start || motionOff()) { apply(); return; }
  root.classList.add("theme-wipe");
  const transition = start.call(document, apply);
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  transition.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 950, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
  )).catch(() => {});
  transition.finished.finally(() => root.classList.remove("theme-wipe"));
}
function toggleTheme(from?: Element | null) {
  const box = from?.getBoundingClientRect();
  setTheme(!isDark(), box ? box.left + box.width / 2 : undefined, box ? box.top + box.height / 2 : undefined);
}
paintMeta();
document.querySelectorAll("[data-theme-toggle]").forEach((button) =>
  button.addEventListener("click", () => toggleTheme(button)));

/* ---------- motion preference ---------- */
const motionButton = document.querySelector<HTMLButtonElement>("[data-motion-toggle]");
function syncMotion() {
  let off = false;
  try { off = localStorage.getItem("atelier-motion") === "off"; } catch {}
  root.classList.toggle("motion-off", off || reduceQuery.matches);
  if (motionButton) {
    motionButton.textContent = off || reduceQuery.matches ? "Motion: off" : "Motion: on";
    motionButton.setAttribute("aria-pressed", String(off || reduceQuery.matches));
    motionButton.disabled = reduceQuery.matches;
  }
}
motionButton?.addEventListener("click", () => {
  let stored = false;
  try { stored = localStorage.getItem("atelier-motion") === "off"; } catch {}
  const off = !stored;
  try { localStorage.setItem("atelier-motion", off ? "off" : "on"); } catch {}
  syncMotion();
  dispatchEvent(new Event("grove:motion"));
});
reduceQuery.addEventListener("change", () => { syncMotion(); dispatchEvent(new Event("grove:motion")); });
syncMotion();

/* ---------- ⌘K terminal ---------- */
const palette = document.querySelector<HTMLElement>("[data-palette]");
const out = document.querySelector<HTMLElement>("[data-palette-out]");
const input = document.querySelector<HTMLInputElement>("[data-palette-input]");
const chips = document.querySelector<HTMLElement>("[data-palette-chips]");
const pages = [...sections.flatMap(({ label, href, pages }) => pages.length ? pages : [{ label, href }]), { label: "Résumé", href: "/resume/" }, { label: "Home", href: "/" }];
const slug = (label: string) => label.toLowerCase().replace(/[^a-z]+/g, "-").replace(/(^-|-$)/g, "");
const latest = competitions[0];
const commands: Partial<Record<string, () => string>> = {
  help: () => "whoami · ls projects · ls wins · certs · ls pages · cd <page> · cat resume · contact · theme · motion · sudo hire · clear",
  whoami: () => `${profile.name.toLowerCase()}\npenetration tester · security researcher\nweb, APIs, internal networks, Active Directory\n${profile.education}, ${profile.university}`,
  "ls projects": () => projects.map((p) => `${(slug(p.title) + "/").padEnd(22)}${p.category}`).join("\n"),
  "ls wins": () => `${wins} CTF wins · ${nationalWins} national titles\nlatest  ${latest.event} · ${latest.detail}`,
  certs: () => certifications.map((c) => `${c.short.padEnd(6)}${c.issuer}, ${c.issued}`).join("\n"),
  "ls pages": () => pages.map((p) => `cd ${slug(p.label)}`).join("\n"),
  "cat resume": () => { location.href = "/resume/"; return "opening résumé…"; },
  contact: () => `${profile.email}\n${profile.github.replace("https://", "")}`,
  theme: () => { toggleTheme(document.querySelector("[data-theme-toggle]")); return isDark() ? "dawn breaks." : "night falls over the grove."; },
  motion: () => { motionButton?.click(); return root.classList.contains("motion-off") ? "motion off." : "motion on."; },
  "sudo hire": () => `[sudo] password for recruiter: ********\naccess granted.\nnext step: ${profile.email}`,
};
function print(text: string, cls = "") {
  if (!out) return;
  const line = document.createElement("div");
  if (cls) line.className = cls;
  line.textContent = text;
  out.append(line);
  out.scrollTop = out.scrollHeight;
}
function run(raw: string) {
  const query = raw.trim().toLowerCase().replace(/^\.\//, "");
  if (!query || !out) return;
  print("$ " + query, "cmd");
  if (query === "clear") { out.textContent = ""; return; }
  if (query.startsWith("cd ") || query.startsWith("open ")) {
    const target = slug(query.split(" ").slice(1).join(" ").replace("~", "home"));
    const page = pages.find((p) => slug(p.label) === target || p.href.replace(/\//g, "") === target);
    if (page) { print(`→ ${page.href}`, "dim"); location.href = page.href; }
    else print(`cd: no such page: ${target}\ntry ls pages`, "dim");
    return;
  }
  const command = commands[query];
  print(command ? command() : `command not found: ${query}\ntry help`, command ? "" : "dim");
}
let lastFocus: Element | null = null;
const isOpen = () => palette && !palette.hidden;
function openPalette() {
  if (!palette || isOpen()) return;
  document.querySelector<HTMLDetailsElement>("[data-mobile-nav]")?.removeAttribute("open");
  lastFocus = document.activeElement;
  palette.hidden = false;
  if (out && !out.childElementCount) print("welcome to the grove. type help, or tap a command.", "dim");
  input?.focus();
}
function closePalette() {
  if (!palette) return;
  palette.hidden = true;
  (lastFocus as HTMLElement | null)?.focus?.();
}
["whoami", "ls wins", "ls projects", "certs", "sudo hire", "theme"].forEach((name) => {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.textContent = name;
  chip.addEventListener("click", () => { run(name); input?.focus(); });
  chips?.append(chip);
});
document.querySelectorAll("[data-palette-open]").forEach((b) => b.addEventListener("click", openPalette));
document.querySelector("[data-palette-form]")?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (input) { run(input.value); input.value = ""; }
});
palette?.addEventListener("click", (event) => { if (event.target === palette) closePalette(); });
addEventListener("keydown", (event) => {
  const typing = /^(input|textarea|select)$/i.test((event.target as Element)?.tagName ?? "") || (event.target as HTMLElement)?.isContentEditable;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); isOpen() ? closePalette() : openPalette(); }
  else if (event.key === "/" && !typing && !isOpen()) { event.preventDefault(); openPalette(); }
  else if (event.key === "Escape" && isOpen()) closePalette();
  else if (event.key === "Tab" && isOpen() && palette) {
    const focusable = [...palette.querySelectorAll<HTMLElement>("button, input")];
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
});

/* ---------- headings that grow like the tree ---------- */
let seed = 4111;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f = (n: number) => n.toFixed(1);
function svgEl(tag: string, attrs: Record<string, string | number>) {
  const node = document.createElementNS(NS, tag);
  for (const key in attrs) node.setAttribute(key, String(attrs[key]));
  return node;
}
function grow(heading: HTMLElement) {
  if (!heading.getAttribute("aria-label")) heading.setAttribute("aria-label", heading.textContent?.trim() ?? "");
  (function wrap(node: Node) {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const fragment = document.createDocumentFragment();
        (child.textContent ?? "").split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { fragment.append(part); return; }
          const word = document.createElement("span");
          word.className = "glyph-word";
          [...part].forEach((ch) => {
            const glyph = document.createElement("span");
            glyph.className = "glyph";
            glyph.textContent = ch;
            glyph.setAttribute("aria-hidden", "true");
            word.append(glyph);
          });
          fragment.append(word);
        });
        child.replaceWith(fragment);
      } else if (child instanceof HTMLElement) wrap(child);
    });
  })(heading);
  const glyphs = [...heading.querySelectorAll<HTMLElement>(".glyph")];
  if (!glyphs.length) return;
  const animate = !motionOff();
  if (animate) glyphs.forEach((g, i) => g.style.animationDelay = `${0.15 + i * 0.075}s`);
  heading.classList.add(animate ? "is-growing" : "is-grown");
  const marker = () => { const m = document.createElement("span"); m.className = "glyph-marker"; return m; };
  const m1 = marker(), m2 = marker();
  glyphs[0].after(m1); glyphs.at(-1)!.after(m2);
  let built = !animate, layer: SVGSVGElement | null = null;
  const start = 0.15 + glyphs.length * 0.075;
  function build() {
    layer?.remove();
    // Layout offsets, not getBoundingClientRect: the glyphs may still be mid-animation
    // (translated and scaled), and transforms must not move the roots or sprouts.
    if (!heading.offsetWidth) return;
    const fs = parseFloat(getComputedStyle(heading).fontSize);
    const b1 = m1.offsetTop, b2 = m2.offsetTop;
    const lastTop = glyphs.at(-1)!.offsetTop;
    const lastLine = glyphs.filter((g) => Math.abs(g.offsetTop - lastTop) < fs * .3);
    const firstTop = glyphs[0].offsetTop;
    const firstLine = glyphs.filter((g) => Math.abs(g.offsetTop - firstTop) < fs * .3);
    const x0 = lastLine[0].offsetLeft + fs * .02;
    const x1 = lastLine.at(-1)!.offsetLeft + lastLine.at(-1)!.offsetWidth;
    const svg = svgEl("svg", { class: "grow-layer" + (built ? " done" : ""), "aria-hidden": "true" }) as SVGSVGElement;
    const add = (node: SVGElement, delay?: number) => { if (delay != null) node.style.animationDelay = `${delay}s`; svg.append(node); return node; };
    const y = b2 + fs * .045, w = x1 - x0, sw = Math.max(1.1, fs * .016);
    let d = `M${f(x0)} ${f(y)}`;
    for (let i = 1; i <= 6; i++) { const x = x0 + w * i / 6; d += ` Q${f(x - w / 12)} ${f(y + (i % 2 ? fs * .05 : -fs * .02))} ${f(x)} ${f(y + fs * .01)}`; }
    add(svgEl("path", { class: "grow-root", d, pathLength: 1, "stroke-width": f(sw * 1.4) }), start * .7);
    const count = Math.max(4, Math.round(w / (fs * .55)));
    for (let i = 0; i < count; i++) {
      const x = x0 + w * ((i + .5) / count) + (rnd() - .5) * fs * .06, len = fs * (.06 + rnd() * .08), dx = (rnd() - .5) * fs * .1;
      add(svgEl("path", { class: "grow-root", pathLength: 1, "stroke-width": f(sw * .8), d: `M${f(x)} ${f(y + fs * .01)} Q${f(x + dx * .2)} ${f(y + len * .6)} ${f(x + dx)} ${f(y + len)}` }), start * .8 + i * .08);
    }
    const sprout = (x: number, yy: number, rot: number, size: number, delay: number) => {
      add(svgEl("path", { class: "grow-root", pathLength: 1, "stroke-width": f(sw * .8), d: `M${f(x)} ${f(yy)} q${f(size * .1)} ${f(-size * .6)} ${f(size * .05)} ${f(-size)}` }), delay);
      const tx = x + size * .05, ty = yy - size;
      ([[-1, 0], [1, .12]] as const).forEach(([s, lag]) => {
        const g = svgEl("g", { transform: `translate(${f(tx)} ${f(ty)}) rotate(${rot})` });
        const leaf = svgEl("path", { class: "grow-leaf", d: `M0 0 C${f(s * size * .35)} ${f(-size * .15)} ${f(s * size * .75)} ${f(-size * .55)} ${f(s * size * .95)} ${f(-size * .95)} C${f(s * size * .45)} ${f(-size * .85)} ${f(s * size * .12)} ${f(-size * .45)} 0 0Z` });
        leaf.style.animationDelay = `${delay + .45 + lag}s`;
        g.append(leaf); svg.append(g);
      });
    };
    const first = glyphs[0];
    sprout(first.offsetLeft + first.offsetWidth * .5, b1 - fs * .68, 0, fs * .2, start + .2);
    const firstEnd = firstLine.at(-1)!;
    if (firstLine.length > 1 && firstEnd !== glyphs.at(-1) && firstLine.length < glyphs.length) {
      sprout(firstEnd.offsetLeft + firstEnd.offsetWidth - fs * .05, b1 - fs * .44, 12, fs * .15, start + .5);
    }
    if (glyphs.at(-1)!.textContent === ".") {
      const dot = glyphs.at(-1)!;
      sprout(dot.offsetLeft + dot.offsetWidth * .35 + fs * .03, b2 - fs * .07, 18, fs * .24, start + .8);
    }
    heading.append(svg);
    layer = svg;
    if (!built) setTimeout(() => { built = true; svg.classList.add("done"); }, (start + 2.2) * 1000);
  }
  (document.fonts?.ready ?? Promise.resolve()).then(build);
  let timer = 0;
  new ResizeObserver(() => { if (!layer) return; clearTimeout(timer); timer = window.setTimeout(() => { built = true; build(); }, 150); }).observe(heading);
}
document.querySelectorAll<HTMLElement>("[data-grow]").forEach(grow);

/* ---------- redacted figures decode on view ---------- */
const glyphSet = "█▓▒░#%&$@";
const decodeTargets = [...document.querySelectorAll<HTMLElement>("[data-decode]")];
const decode = (el: HTMLElement) => {
  el.classList.add("is-open");
  const final = el.dataset.decode || el.textContent || "";
  if (motionOff()) { el.textContent = final; return; }
  let k = 0;
  const id = window.setInterval(() => {
    k++;
    el.textContent = [...final].map((ch, i) => i < k / 3 ? ch : glyphSet[Math.floor(Math.random() * glyphSet.length)]).join("");
    if (k / 3 >= final.length) { clearInterval(id); el.textContent = final; }
  }, 45);
};
if ("IntersectionObserver" in window) {
  const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const el = entry.target as HTMLElement;
    watcher.unobserve(el);
    window.setTimeout(() => decode(el), Number(el.dataset.decodeDelay ?? 0));
  }), { threshold: .6 });
  decodeTargets.forEach((el) => watcher.observe(el));
} else decodeTargets.forEach(decode);

/* ---------- section tabs: show where they continue, keep the current tab in view ---------- */
document.querySelectorAll<HTMLElement>(".section-tabs nav").forEach((strip) => {
  const sync = () => {
    const overflow = strip.scrollWidth > strip.clientWidth + 2;
    const atStart = strip.scrollLeft < 4, atEnd = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
    strip.classList.toggle("is-overflowing", overflow);
    strip.classList.toggle("is-end", overflow && atEnd && !atStart);
    strip.classList.toggle("is-middle", overflow && !atStart && !atEnd);
  };
  const active = strip.querySelector<HTMLElement>("[aria-current]");
  if (active && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  strip.addEventListener("scroll", sync, { passive: true });
  new ResizeObserver(sync).observe(strip);
  sync();
});

/* ---------- mobile menu: close when the viewport grows past it (site.ts handles the rest) ---------- */
const mobileNav = document.querySelector<HTMLDetailsElement>("[data-mobile-nav]");
matchMedia("(min-width: 981px)").addEventListener("change", (query) => { if (query.matches && mobileNav) mobileNav.open = false; });
