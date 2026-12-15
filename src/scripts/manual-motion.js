
// Shared with the web reader: real SVG paths in local pixel coordinates.
// No SVG markup interpolation, network calls, or changes to link behavior.
// @ts-nocheck
(function () {
  const ns = "http://www.w3.org/2000/svg";
  const selector = "a[href]:not(.skip-link,.about-avatar),button:not(:disabled),summary";
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  function node(tag, attrs) {
    const el = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
    return el;
  }
  function path(d, attrs = {}) { return node("path", {d, pathLength:1, ...attrs}); }
  function syncMotion() {
    let disabled = false;
    try { disabled = localStorage.getItem("atelier-motion") === "off"; } catch (_) {}
    document.documentElement.classList.toggle("motion-off", disabled || preference.matches);
  }
  syncMotion();
  preference.addEventListener("change",syncMotion);
  window.addEventListener("storage", e => { if (e.key === "atelier-motion" || e.key === null) syncMotion(); });
  function target(event) {
    const el = event.target instanceof Element ? event.target.closest(selector) : null;
    if (!el || el.matches(":disabled,[aria-disabled=true]") || el.querySelector(":scope > img") || !el.textContent.trim() && !el.getAttribute("aria-label")) return null;
    return el;
  }
  function makeVine(el) {
    const width = Math.max(20, Math.round(el.getBoundingClientRect().width));
    const prior = el.querySelector(":scope > .botanical-vine");
    if (getComputedStyle(el).position === "static") el.setAttribute("data-vine-position","");
    if (prior && Number(prior.getAttribute("data-width")) === width) return;
    prior?.remove();
    const w = Math.min(width, 1600);
    const svg = node("svg", {class:"botanical-vine",viewBox:"0 0 "+w+" 16","data-width":width,"aria-hidden":"true",focusable:"false",preserveAspectRatio:"xMidYMid meet"});
    const pad = Math.min(8,w*.09), left=pad, right=w-pad, span=right-left;
    const steps=Math.max(2,Math.min(10,Math.round(span/24)));
    const y = x => 10 + Math.sin(x*.052)*1.6 - (x/w)*2.2;
    let d="M"+left+" "+y(left).toFixed(2);
    for(let i=1;i<=steps;i++){
      const x=left+span*i/steps, prev=left+span*(i-1)/steps, mid=(x+prev)/2;
      d+=" Q"+mid.toFixed(2)+" "+(y(mid)+(i%2?1.2:-1.2)).toFixed(2)+" "+x.toFixed(2)+" "+y(x).toFixed(2);
    }
    svg.append(path(d,{class:"vine-stem",stroke:"#745239","stroke-width":1.15,fill:"none","stroke-linecap":"round"}));
    const count=Math.max(1,Math.min(11,Math.floor(span/22)));
    for(let i=0;i<count;i++){
      const fraction=(i+1)/(count+1), x=left+span*fraction, yy=y(x);
      const dir=i%2===0?-1:1, endX=Math.min(right,x+Math.min(11,span/(count+1)*.64)), endY=Math.max(2.5,Math.min(13.5,yy+dir*5));
      const twig=path("M"+x+" "+yy+" Q"+(x+3)+" "+(yy+dir*2)+" "+endX+" "+endY,{class:"vine-twig",stroke:"#745239","stroke-width":.8,fill:"none","stroke-linecap":"round"});
      twig.style.setProperty("--sprout-delay",(0.1+fraction*.8).toFixed(3)+"s");
      svg.append(twig);
      const leafGroup=node("g",{transform:"translate("+endX+" "+endY+") rotate("+(dir===-1?42:140)+")"});
      const leaf=path("M0 0 Q4 -3.3 7 0 Q3 3 0 0Z",{class:"vine-leaf",fill:i%3===0?"#a77a43":"#526b42"});
      leaf.style.setProperty("--leaf-delay",(.32+fraction*.82).toFixed(3)+"s");
      leafGroup.append(leaf);svg.append(leafGroup);
    }
    el.append(svg);
    el.toggleAttribute("data-vine-inline",getComputedStyle(el).display==="inline");
  }
  function activate(el) {
    if (!el) return;
    if (el.hasAttribute("data-vine-active") && el.querySelector(":scope > .botanical-vine")) return;
    el.removeAttribute("data-vine-active");
    makeVine(el);
    el.setAttribute("data-vine-ready","");
    // Flush the resting stroke lengths once, then transition to the same geometry.
    void getComputedStyle(el.querySelector(".vine-stem")).strokeDashoffset;
    el.setAttribute("data-vine-active","");
  }
  function deactivate(el, related) {
    if (!el || related instanceof Node && el.contains(related)) return;
    if (el.matches(":hover,:focus-visible")) return;
    el.removeAttribute("data-vine-active");
  }
  document.addEventListener("pointerover",e=>{ if(e.pointerType!=="touch") activate(target(e)); });
  document.addEventListener("pointerout",e=>{const el=target(e); if(el&&(!(e.relatedTarget instanceof Node)||!el.contains(e.relatedTarget))){requestAnimationFrame(()=>deactivate(el,e.relatedTarget));}});
  document.addEventListener("focusin",e=>{const el=target(e);if(el?.matches(":focus-visible")) activate(el);});
  document.addEventListener("focusout",e=>{const el=target(e);if(el) requestAnimationFrame(()=>deactivate(el,e.relatedTarget));});
  // Preserve heading semantics and actual text; draw real root filaments behind it.
  function drawName(word) {
    const rect=word.getBoundingClientRect(), w=Math.max(1,Math.round(rect.width)), h=Math.max(1,Math.round(rect.height));
    if(w<15||h<10) return;
    const prior=word.querySelector(":scope > .name-rootwork");
    if(prior&&prior.getAttribute("viewBox")==="0 0 "+w+" "+h) return;
    prior?.remove();
    const art=node("svg",{class:"name-rootwork",viewBox:"0 0 "+w+" "+h,"aria-hidden":"true",focusable:"false"});
    const count=Math.max(3,Math.min(9,Math.round(w/(h*.48))));
    const add=(d,width,delay,color)=>{const p=path(d,{stroke:color,"stroke-width":width,fill:"none"});p.style.setProperty("--root-delay",delay+"s");art.append(p);};
    for(let i=0;i<count;i++){
      const x=w*(i+.5)/count, drift=Math.sin(i*2.7)*h*.19, end=x+drift, top=h*(.04+.09*(i%3));
      add("M"+x+" "+(h+7)+" C"+(x-h*.16)+" "+(h*.78)+" "+(end+h*.14)+" "+(h*.43)+" "+end+" "+top,1.15,.04+i*.06,"#795539");
      for(let side of [-1,1]){
        const sx=x+(end-x)*.5, sy=h*(side===-1?.61:.39), tx=Math.max(1,Math.min(w-1,sx+side*h*.24));
        add("M"+sx+" "+sy+" Q"+(sx+side*h*.11)+" "+(sy-h*.14)+" "+tx+" "+(sy-h*.25),.66,.23+i*.07,"#667a4e");
      }
    }
    word.append(art);
  }
  function prepareNames() {
    for(const title of document.querySelectorAll(".rooted-home,.rooted-about")){
      for(const word of title.querySelectorAll(".rooted-word")) drawName(word);
      title.setAttribute("data-root-ready","");
    }
  }
  prepareNames();
  if(document.fonts) document.fonts.ready.then(prepareNames).catch(()=>{});
  let resizeTimer=0;
  window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(prepareNames,160);},{passive:true});
})();
