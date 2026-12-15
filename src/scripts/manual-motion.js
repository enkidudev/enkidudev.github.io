
// Shared with the web reader: motion preference and rooted name filaments.
// No SVG markup interpolation, network calls, or changes to link behavior.
// @ts-nocheck
(function () {
  const ns = "http://www.w3.org/2000/svg";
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
