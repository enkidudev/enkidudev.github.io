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
  // Hero: build-time Yggdrasil, live scroll scene, growing name.
  assert(await evaluate('document.querySelectorAll(".grove-art .g-limb").length > 70 && document.querySelectorAll(".grove-art .g-root").length > 40 && document.querySelectorAll(".grove-art .g-node").length === 6'),"Grove artwork missing");
  assert(await evaluate('document.querySelector("[data-grove-scene]").classList.contains("is-live")'),"Hero scroll scene did not start");
  assert(await evaluate('document.documentElement.scrollWidth <= innerWidth+1'),"Desktop overflow");
  await until(()=>evaluate('document.querySelectorAll("#home-title .glyph").length === 12 && document.querySelectorAll("#home-title .grow-leaf").length >= 4 && document.querySelector("#home-title .glyph").getAnimations().some(a=>a.animationName === "glyph-grow")'),"Growing homepage name missing");
  assert.equal(await evaluate('document.querySelector("#home-title").getAttribute("aria-label")'),"Arman Mishra.","Name must stay readable to assistive tech");
  await evaluate('scrollTo(0, document.querySelector("[data-grove-scene]").offsetHeight * .62)');
  await until(()=>evaluate('document.querySelectorAll(".g-node.is-on").length >= 3 && document.querySelector("[data-cap=\'1\']").classList.contains("is-on")'),"Attack path did not draw on scroll");
  await evaluate('scrollTo(0, document.querySelector("[data-grove-scene]").offsetHeight)');
  await until(()=>evaluate('document.querySelectorAll(".g-node.is-on").length === 6 && document.querySelector("[data-grove-hops]").textContent === "6/6"'),"Attack path did not finish");
  // Proof figures decode when they scroll into view.
  await evaluate('document.querySelector(".proof-figures").scrollIntoView({block:"center"})');
  await until(()=>evaluate('[...document.querySelectorAll(".proof-figures [data-decode]")].every(b=>b.classList.contains("is-open") && b.textContent === b.dataset.decode)'),"Redacted figures did not decode");
  // Header: four sections, résumé, palette and theme controls, 44px targets.
  for(const width of [1440,1000]) {
    await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});
    await evaluate("scrollTo(0,0)");
    assert(await evaluate('(()=>{const links=[...document.querySelectorAll(".nav-links a")];const resume=document.querySelector(".header-resume");return links.length===4 && links.every(a=>a.getBoundingClientRect().height>=44) && resume.getBoundingClientRect().height>=44 && document.documentElement.scrollWidth<=innerWidth+1;})()'),"Header layout at "+width);
  }
  // Day/night switch persists.
  await evaluate('document.querySelector("[data-theme-toggle]").click()');
  await until(()=>evaluate('!!document.documentElement.dataset.theme && localStorage.getItem("grove-theme") === document.documentElement.dataset.theme'),"Theme switch did not persist");
  const theme=await evaluate('document.documentElement.dataset.theme');
  await navigate("/projects/");
  assert.equal(await evaluate('document.documentElement.dataset.theme'),theme,"Theme must survive navigation");
  assert(await evaluate('document.querySelectorAll(".section-tabs a").length === 2 && document.querySelector(".nav-links a[aria-current]").textContent === "Work"'),"Section tabs missing on Work");
  // ⌘K terminal opens, runs a command, closes on Escape.
  await send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:"k",code:"KeyK",windowsVirtualKeyCode:75,modifiers:2});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:"k",code:"KeyK",windowsVirtualKeyCode:75,modifiers:2});
  await until(()=>evaluate('!document.querySelector("[data-palette]").hidden && document.activeElement === document.querySelector("[data-palette-input]")'),"Palette did not open");
  await evaluate('(()=>{const i=document.querySelector("[data-palette-input]");i.value="ls wins";i.form.requestSubmit();})()');
  assert(await evaluate('document.querySelector("[data-palette-out]").textContent.includes("national titles")'),"Palette command failed");
  await send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
  await until(()=>evaluate('document.querySelector("[data-palette]").hidden'),"Palette did not close");
  // About name grows too.
  await navigate("/about/");
  await until(()=>evaluate('document.querySelectorAll(".about-name .glyph").length > 8 && !!document.querySelector(".about-name .grow-layer")'),"About name did not grow");
  // Motion opt-out persists and stills the hero.
  await evaluate('document.querySelector("[data-motion-toggle]").click()');
  assert(await evaluate('document.documentElement.classList.contains("motion-off") && localStorage.getItem("atelier-motion") === "off"'));
  await navigate("/");
  assert(await evaluate('!document.querySelector("[data-grove-scene]").classList.contains("is-live") && document.querySelector("#home-title").classList.contains("is-grown")'),"Motion opt-out must still the hero");
  await navigate("/field-manual/");
  assert(await evaluate('document.querySelector("[data-book-intro]").hidden && !document.querySelector("[data-manual-frame]").inert'),"Motion opt-out must skip book introduction");
  await until(()=>evaluate('document.querySelector("[data-manual-frame]").contentDocument?.documentElement.classList.contains("motion-off")'),"Reader motion preference not synchronized");
  assert(await evaluate('(()=>{const doc=document.querySelector("[data-manual-frame]").contentDocument;const link=doc.querySelector("a[href]:not(.skip-link)");return !!link;})()'),"Reader navigation missing");
  // Small phone: the hero's calls to action must sit above the fold, with live motion on.
  await evaluate('localStorage.setItem("atelier-motion","on")');
  await send("Emulation.setDeviceMetricsOverride",{width:375,height:667,deviceScaleFactor:1,mobile:true});
  await navigate("/");
  assert(await evaluate('(()=>{const b=[...document.querySelectorAll("[data-cap=\'0\'] .hero-actions .button")];return b.length===2 && b.every(x=>{const r=x.getBoundingClientRect();return r.bottom<=innerHeight && r.height>=44;});})()'),"Hero buttons below the fold on a small phone");
  await evaluate('document.querySelector("[data-motion-toggle]").click()');
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  for(const path of ["/","/projects/","/research/","/about/","/achievements/","/contact/"]) {
    await navigate(path);
    assert(await evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"Mobile overflow: "+path);
  }
  assert(await evaluate('getComputedStyle(document.querySelector(".button")).transitionDuration.split(",").every(x=>parseFloat(x)===0)'),"Motion opt-out must stop hover transitions");
  await evaluate('localStorage.setItem("atelier-motion","on")');
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await navigate("/");
  await until(()=>evaluate('document.documentElement.classList.contains("motion-off") && document.querySelector("[data-motion-toggle]").disabled && !document.querySelector("[data-grove-scene]").classList.contains("is-live")'),"Reduced motion preference ignored");
  console.log("Chromium: grove hero, growing names, decode, theme, palette, opt-out, reader sync, mobile layout and reduced motion passed.");
} finally {
  socket?.close();
  chrome.kill();
  await sleep(200);
  await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
