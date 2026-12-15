// Browser smoke tests for the built portfolio; no third-party test dependencies.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), "atelier-chrome-"));
const chrome = spawn(process.env.CHROME_BIN || "google-chrome", [
  "--headless=new", "--no-sandbox", "--disable-dev-shm-usage",
  "--disable-background-networking", "--remote-debugging-port=0",
  "--user-data-dir="+profile, "about:blank"
], {stdio:"ignore"});
let socket, launchError;
chrome.on("error", error => { launchError=error; });
async function until(fn, message) {
  let last;
  for(let i=0;i<200;i++) {
    if(launchError) throw launchError;
    try { if(await fn()) return; } catch(e) { last=e; }
    await sleep(100);
  }
  throw new Error(message+(last ? ": "+last.message : ""));
}
try {
  let port;
  await until(async()=>{port=(await readFile(join(profile,"DevToolsActivePort"),"utf8")).split("\n")[0];return !!port;},"Chrome did not start");
  const pages=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
  const page=pages.find(p=>p.type==="page");
  assert(page);
  socket=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
  let next=0;
  const pending=new Map();
  socket.addEventListener("message", event=>{
    const data=JSON.parse(event.data);
    const item=pending.get(data.id);
    if(!item) return;
    pending.delete(data.id); clearTimeout(item.timer);
    if(data.error) item.reject(new Error(data.error.message));
    else item.resolve(data.result);
  });
  function send(method,params={}) {
    return new Promise((resolve,reject)=>{
      const id=++next;
      const timer=setTimeout(()=>{pending.delete(id);reject(new Error("CDP timeout: "+method));},10000);
      pending.set(id,{resolve,reject,timer});
      socket.send(JSON.stringify({id,method,params}));
    });
  }
  async function evaluate(expression) {
    const result=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  await send("Page.enable");
  await send("Runtime.enable");
  const origin="http://127.0.0.1:4173";
  async function navigate(path) {
    const r=await send("Page.navigate",{url:origin+path});
    assert(!r.errorText,r.errorText);
    await until(()=>evaluate(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete" && !!document.querySelector("main") && !document.querySelector("[data-motion-toggle]").hidden`),"Page did not initialise: "+path);
  }
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  await navigate("/");
  assert(await evaluate('document.querySelector(".grove-art") !== null'));
  assert(await evaluate('document.querySelectorAll(".grove-boughs path").length > 70'));
  assert(await evaluate('document.documentElement.scrollWidth <= innerWidth+1'),"Desktop overflow");
  await until(()=>evaluate('document.querySelector("#home-title .rooted-ink").getAnimations().some(a=>a.animationName === "root-ink-once" && a.effect.getTiming().duration === 3000) && document.querySelectorAll("#home-title .name-rootwork path").length > 10'),"Rooted homepage name animation missing");
  const grainBefore=await evaluate('document.querySelector("[data-fluid-grain]").getAttribute("d")');
  await until(()=>evaluate(`document.querySelector("[data-fluid-grain]").getAttribute("d") !== ${JSON.stringify(grainBefore)}`),"Fluid grain did not deform");
  const button = await evaluate('(()=>{const r=document.querySelector(".hero-actions .button").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
  await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:button.x,y:button.y});
  try {
    await until(()=>evaluate('(()=>{const s=getComputedStyle(document.querySelector(".hero-actions .button"));const d=Number(s.getPropertyValue("--mist-density"));return d>.02 && d<.98 && s.backgroundImage.includes("radial-gradient");})()'),"Mist must diffuse through intermediate alpha values");
  } catch(error) {
    console.log("Mist diagnostics:", await evaluate('(()=>{const b=document.querySelector(".hero-actions .button");const s=getComputedStyle(b);return {hover:b.matches(":hover"),hoverMedia:matchMedia("(hover:hover)").matches,density:s.getPropertyValue("--mist-density"),image:s.backgroundImage,transition:s.transition,motionOff:document.documentElement.classList.contains("motion-off"),animations:b.getAnimations().map(a=>({name:a.transitionProperty,state:a.playState}))};})()'));
    throw error;
  }
  await until(()=>evaluate('(()=>{const s=getComputedStyle(document.querySelector(".hero-actions .button"));return Number(s.getPropertyValue("--mist-density"))>.99 && s.color==="rgb(33, 30, 25)";})()'),"Mist and text did not settle");
  assert(await evaluate('!document.querySelector(".botanical-vine,.vine-stem,.vine-leaf,[data-vine-active]")'),"Hover branches must be removed");
  const settledSize=await evaluate('getComputedStyle(document.querySelector(".hero-actions .button")).backgroundSize');
  await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:0,y:0});
  await until(()=>evaluate('(()=>{const d=Number(getComputedStyle(document.querySelector(".hero-actions .button")).getPropertyValue("--mist-density"));return d>.02 && d<.98;})()'),"Mist must softly dissipate");
  await until(()=>evaluate('Number(getComputedStyle(document.querySelector(".hero-actions .button")).getPropertyValue("--mist-density"))<.01'),"Mist did not return to resting state");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".hero-actions .button")).backgroundSize'),settledSize,"Fog geometry must never resize");
  await send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
  await evaluate('document.querySelector(".hero-actions .button").focus()');
  await until(()=>evaluate('document.querySelector(".hero-actions .button").matches(":focus-visible") && getComputedStyle(document.querySelector(".hero-actions .button")).color === "rgb(33, 30, 25)" && Number(getComputedStyle(document.querySelector(".hero-actions .button")).getPropertyValue("--mist-density"))>.99'),"Keyboard focus interaction missing");
  await navigate("/about/");
  await until(()=>evaluate('document.querySelector(".rooted-about .rooted-ink").getAnimations().some(a=>a.animationName === "root-ink-cycle" && a.effect.getTiming().iterations === Infinity) && !!document.querySelector(".rooted-about .name-rootwork")'),"Recurring rooted name animation missing");
  await navigate("/");
  await evaluate("scrollTo(0,document.documentElement.scrollHeight)");
  await until(()=>evaluate('Number(document.querySelector("[data-branch-start]").getAttribute("stroke-dashoffset")) === 0 && document.querySelector("[data-wood-grain]").hasAttribute("transform")'),"Scroll-linked art did not update");
  await evaluate('document.querySelector("[data-motion-toggle]").click()');
  assert(await evaluate('document.documentElement.classList.contains("motion-off")'));
  const still=await evaluate('document.querySelector("[data-fluid-grain]").getAttribute("d")');
  await sleep(220);
  assert.equal(await evaluate('document.querySelector("[data-fluid-grain]").getAttribute("d")'),still,"Fluid background must stop with motion disabled");
  await navigate("/field-manual/");
  assert(await evaluate('document.querySelector("[data-book-intro]").hidden && !document.querySelector("[data-manual-frame]").inert'),"Motion opt-out must skip book introduction");
  await until(()=>evaluate('document.querySelector("[data-manual-frame]").contentDocument?.documentElement.classList.contains("motion-off")'),"Reader motion preference not synchronized");
  assert(await evaluate('(()=>{const doc=document.querySelector("[data-manual-frame]").contentDocument;const link=doc.querySelector("a[href]:not(.skip-link)");return !!link;})()'),"Reader navigation missing");
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  for(const path of ["/","/projects/","/research/","/about/"]) {
    await navigate(path);
    assert(await evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"Mobile overflow: "+path);
  }
  assert(await evaluate('document.querySelector(".rooted-about .rooted-ink").getAnimations().length === 0'),"Motion opt-out must stop rooted name");
  assert(await evaluate('getComputedStyle(document.querySelector(".hero-actions .button")).transitionDuration.split(",").every(x=>parseFloat(x)===0)'),"Motion opt-out must stop hover transitions");
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await until(()=>evaluate('document.documentElement.classList.contains("motion-off") && document.querySelector("[data-motion-toggle]").disabled'),"Reduced motion preference ignored");
  console.log("Chromium: mist diffusion and dissipation, fixed geometry, no hover branches, keyboard focus, preserved artwork, reader and reduced motion passed.");
} finally {
  socket?.close();
  chrome.kill();
  await sleep(200);
  await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
