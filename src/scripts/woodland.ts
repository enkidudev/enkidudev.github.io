// Decoration only. Never gate content, navigation, or reader access on animation.
function initializeWoodland() {
  const root = document.documentElement;
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const control = document.querySelector<HTMLButtonElement>("[data-motion-toggle]");
  let optedOut = false;
  try { optedOut = localStorage.getItem("atelier-motion") === "off"; } catch {}
  const branches = Array.from(document.querySelectorAll<SVGPathElement>("[data-branch-start]"));
  const leaves = Array.from(document.querySelectorAll<SVGPathElement>("[data-leaf-at]"));
  const grain = document.querySelector<SVGGElement>("[data-wood-grain]");
  const progress = document.querySelector<HTMLElement>("[data-woodland-progress]");
  const fluid = Array.from(document.querySelectorAll<SVGPathElement>("[data-fluid-grain]"));
  const originalGrain = fluid.map(path=>path.getAttribute("d") ?? "");
  let fluidFrame = 0;
  let lastFluid = 0;
  // Continuous, low-frequency deformation of actual grain curves, not image stretching.
  function flow(now: number) {
    fluidFrame=0;
    if(!active || document.hidden || !fluid.length) return;
    if(now-lastFluid>=50) {
      lastFluid=now;
      const t=now/1000;
      fluid.forEach((path,i)=>{
        const x=20+i*35;
        const a=Math.sin(t*.16+i*.19)*34;
        const b=Math.sin(t*.11+i*.24+1.3)*48;
        const c=Math.sin(t*.21+i*.12+2.1)*27;
        const q=(n: number)=>n.toFixed(2);
        path.setAttribute("d",`M${x} -100 C${q(x+65+a)} 120 ${q(x-90+b)} 255 ${q(x+5+c)} 470 S${q(x+65+b)} 760 ${q(x-12+a)} 1050`);
      });
    }
    fluidFrame=requestAnimationFrame(flow);
  }
  function syncFlow() {
    cancelAnimationFrame(fluidFrame);fluidFrame=0;
    if(active && !document.hidden && fluid.length) fluidFrame=requestAnimationFrame(flow);
  }
  let observer: IntersectionObserver | undefined;
  let frame = 0;
  let active = false;
  const animations = new Set<Animation>();
  const targets = Array.from(document.querySelectorAll<HTMLElement>(
    "main .section-title, main .section-heading, main .dossier-row, main .project-card, main .writeup-card, main .research-ledger > div, main .report-cover, main .split-section > div, main .timeline-item, main .contact-card"
  )).filter(el => !el.closest(".field-manual-page") && !el.closest(".article-prose"));
  const clamp = (n: number) => Math.min(1, Math.max(0,n));
  function update() {
    frame = 0;
    if (!active) return;
    const y = Math.max(0,window.scrollY);
    const max = Math.max(1,root.scrollHeight-window.innerHeight);
    const p = clamp(y/max);
    for(const b of branches) {
      const start = Number(b.dataset.branchStart);
      const end = Number(b.dataset.branchEnd);
      b.setAttribute("stroke-dasharray","1");
      b.setAttribute("stroke-dashoffset",String(1-clamp((p-start)/(end-start))));
    }
    for(const leaf of leaves) leaf.setAttribute("opacity",String(clamp((p-Number(leaf.dataset.leafAt))/.045)));
    grain?.setAttribute("transform", `translate(${Math.sin(p*3)*22} ${-p*60})`);
    if(progress) progress.style.transform = `scaleX(${p})`;
  }
  function schedule() { if(active && !frame) frame = requestAnimationFrame(update); }
  function configure() {
    active = !optedOut && !preference.matches;
    root.classList.toggle("motion-off",!active);
    if(control) {
      control.textContent = active ? "Motion: on" : "Motion: off";
      control.setAttribute("aria-pressed",String(!active));
      control.setAttribute("aria-label", "Disable decorative motion");
      control.disabled = preference.matches;
      control.title = preference.matches ? "Reduced motion is enabled in your device settings" : "Toggle decorative motion";
      control.hidden = false;
    }
    observer?.disconnect();
    syncFlow();
    if(!active) {
      cancelAnimationFrame(frame); frame=0;
      animations.forEach(a=>a.cancel()); animations.clear();
      branches.forEach(b=>{b.removeAttribute("stroke-dasharray");b.removeAttribute("stroke-dashoffset");});
      leaves.forEach(l=>l.removeAttribute("opacity"));
      grain?.removeAttribute("transform");
      fluid.forEach((path,i)=>path.setAttribute("d",originalGrain[i]));
      if(progress) progress.style.removeProperty("transform");
      return;
    }
    if("IntersectionObserver" in window && typeof Element.prototype.animate === "function") {
      observer = new IntersectionObserver(entries=>{
        for(const entry of entries) {
          if(!entry.isIntersecting) continue;
          observer?.unobserve(entry.target);
          const el = entry.target as HTMLElement;
          if(el.dataset.woodlandSeen) continue;
          el.dataset.woodlandSeen = "1";
          // Content is fully readable even before the effect begins.
          const anim = el.animate([{transform:"translateY(10px)",opacity:.82},{transform:"none",opacity:1}],{duration:850,easing:"cubic-bezier(.22,.8,.25,1)",fill:"none"});
          animations.add(anim);
          anim.addEventListener("finish",()=>animations.delete(anim),{once:true});
          anim.addEventListener("cancel",()=>animations.delete(anim),{once:true});
        }
      },{threshold:.12});
      targets.forEach(el=>observer?.observe(el));
    }
    schedule();
  }
  control?.addEventListener("click",()=>{
    optedOut=!optedOut;
    try {localStorage.setItem("atelier-motion",optedOut?"off":"on");} catch {}
    configure();
  });
  preference.addEventListener("change",configure);
  document.addEventListener("visibilitychange",syncFlow);
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule,{passive:true});
  window.addEventListener("pageshow",schedule);
  configure();
  const livingName = document.querySelector<HTMLElement>(".rooted-about");
  if(livingName && "IntersectionObserver" in window) {
    let visible = true;
    function pauseName() { livingName!.toggleAttribute("data-root-paused", !visible || document.hidden); }
    const nameObserver = new IntersectionObserver(entries=>{
      visible = entries.some(entry=>entry.isIntersecting);
      pauseName();
    },{threshold:.05});
    nameObserver.observe(livingName);
    document.addEventListener("visibilitychange",pauseName);
  }
}
initializeWoodland();
