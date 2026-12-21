// Audit headless via CDP (Chromium locale). Non modifica l'app.
import { spawn } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const WEB = path.join(os.homedir(),'workspace/scheda-dnd-interattiva/web');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const p=path.join(WEB,decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
 fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
const chrome=spawn('/opt/meta-chromium/chrome',['--headless=new','--disable-gpu','--no-sandbox','--remote-debugging-port=0','--user-data-dir=/tmp/audit-chrome-'+Date.now(),'about:blank'],{stdio:['ignore','pipe','pipe']});
let wsUrl=null;
await new Promise((res,rej)=>{let buf='';chrome.stderr.on('data',d=>{buf+=d;const m=buf.match(/DevTools listening on (ws:\/\/\S+)/);if(m){wsUrl=m[1];res()}});setTimeout(()=>rej(new Error('no devtools '+buf)),15000)});
const ws=new WebSocket(wsUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map(); const events=[];
ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)} else events.push(m)};
const send=(method,params={},sessionId)=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params,sessionId}))});
const targets=await send('Target.getTargets');
const tid=targets.result.targetInfos.find(t=>t.type==='page').targetId;
const {result:{sessionId}}=await send('Target.attachToTarget',{targetId:tid,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
await S('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await S('Page.navigate',{url:`http://127.0.0.1:${port}/index.html`});
await new Promise(r=>setTimeout(r,2500));
async function ev(expr){const r=await S('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
 if(r.result.exceptionDetails) return {error:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
 return r.result.result.value;}
console.log('ready',await ev(`({labels:document.querySelectorAll('.label').length,hot:document.querySelectorAll('.hotspot').length,sheet:document.getElementById('sheet').getBoundingClientRect().toJSON()})`));
// 1) Tutti i 109 pannelli via openSheet diretto (misura contenimento/overflow)
console.log('ALL_PANELS',JSON.stringify(await ev(`(async()=>{
 const hot=await (await fetch('hotspots.json')).json(); const out={ok:0,fails:[],overflowX:[],generic:[],titles:{}};
 for(const h of hot){ setPage(h.page); openSheet(h.id);
   const box=document.getElementById('bottom-sheet'); const r=box.getBoundingClientRect();
   const title=document.querySelector('#sheet-content h2')?.textContent||'';
   out.titles[h.id]=title;
   if(box.hidden||!title) out.fails.push(h.id);
   if(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<-1) out.overflowX.push([h.id,Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),innerWidth,innerHeight]);
   if(document.getElementById('sheet-content').textContent.includes('Voce della scheda.')) out.generic.push(h.id);
   if(box.scrollWidth>box.clientWidth+1) out.overflowX.push([h.id,'scrollW',box.scrollWidth,box.clientWidth]);
   out.ok++; }
 closeSheet(); return out;})()`)));
await new Promise(r=>setTimeout(r,700));
// 2) Tap reale su PF: ritardo 260ms + fotogrammi FLIP
console.log('TAP_PF',JSON.stringify(await ev(`(async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const sheetR=document.getElementById('sheet').getBoundingClientRect();
 // hotspot pf approx from DOM highlight coords: use hit via centre of pf label? find hotspot div order page1
 const hot=await (await fetch('hotspots.json')).json(); const h=hot.find(x=>x.id==='pf');
 const cx=sheetR.left+(h.x+h.w/2)/1000*sheetR.width, cy=sheetR.top+(h.y+h.h/2)/1000*sheetR.height;
 const stage=document.getElementById('stage'); const t0=performance.now(); const frames=[];
 const opts={pointerId:1,clientX:cx,clientY:cy,bubbles:true,pointerType:'touch',isPrimary:true};
 stage.dispatchEvent(new PointerEvent('pointerdown',opts));
 stage.dispatchEvent(new PointerEvent('pointerup',opts));
 let openedAt=null;
 for(let i=0;i<50;i++){ await sleep(20); const box=document.getElementById('bottom-sheet');
   if(!box.hidden&&openedAt===null) openedAt=Math.round(performance.now()-t0);
   const cs=getComputedStyle(box); frames.push([Math.round(performance.now()-t0),box.hidden,cs.transform.slice(0,60),cs.opacity]);
   if(performance.now()-t0>900) break; }
 return {cx:Math.round(cx),cy:Math.round(cy),openedAtMs:openedAt,frames:frames.filter((_,i)=>i%3===0),
   anims:document.getElementById('bottom-sheet').getAnimations().length,
   title:document.querySelector('#sheet-content h2')?.textContent};})()`)));
// 3) Doppio tocco su voce: deve zoomare, NON aprire; poi singolo tocco a zoom: apre?
console.log('DOUBLE_TAP',JSON.stringify(await ev(`(async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 closeSheet(); await sleep(600);
 const stage=document.getElementById('stage');
 const tap=()=>{const o={pointerId:2,clientX:195,clientY:300,bubbles:true,pointerType:'touch',isPrimary:true};
   stage.dispatchEvent(new PointerEvent('pointerdown',o));stage.dispatchEvent(new PointerEvent('pointerup',o));};
 tap(); await sleep(120); tap(); await sleep(600);
 const afterDouble={transform:document.getElementById('sheet').style.transform,panelHidden:document.getElementById('bottom-sheet').hidden};
 tap(); await sleep(900);
 const afterSingleZoomed={panelHidden:document.getElementById('bottom-sheet').hidden,title:document.querySelector('#sheet-content h2')?.textContent};
 return {afterDouble,afterSingleZoomed};})()`)));
// 4) Tocchi rapidi su due voci diverse entro 260ms / apertura durante chiusura
console.log('RAPID',JSON.stringify(await ev(`(async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 closeSheet(); await sleep(600); document.getElementById('btn-reset').click();
 const stage=document.getElementById('stage'); const hot=await (await fetch('hotspots.json')).json();
 const tapId=async id=>{const h=hot.find(x=>x.id===id);const r=document.getElementById('sheet').getBoundingClientRect();
   const cx=r.left+(h.x+h.w/2)/1000*r.width, cy=r.top+(h.y+h.h/2)/1000*r.height;
   const o={pointerId:3,clientX:cx,clientY:cy,bubbles:true,pointerType:'touch',isPrimary:true};
   stage.dispatchEvent(new PointerEvent('pointerdown',o));stage.dispatchEvent(new PointerEvent('pointerup',o));};
 await tapId('pf'); await sleep(100); await tapId('ca'); await sleep(900);
 const rapid={title:document.querySelector('#sheet-content h2')?.textContent,hidden:document.getElementById('bottom-sheet').hidden};
 // chiusura poi riapertura immediata durante animazione chiusura (420ms)
 closeSheet(); await sleep(120); openSheet('pf'); await sleep(800);
 const reopenDuringClose={title:document.querySelector('#sheet-content h2')?.textContent,hidden:document.getElementById('bottom-sheet').hidden,backdropHidden:document.getElementById('sheet-backdrop').hidden};
 // Escape
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(700);
 const afterEsc={hidden:document.getElementById('bottom-sheet').hidden};
 return {rapid,reopenDuringClose,afterEsc,historyLen:history.length};})()`)));
// 5) Viewport stretti + rotazione + pannello lungo (incantesimo Desiderio via ricerca?) + focus
for(const [w,h] of [[320,640],[360,740],[430,932],[844,390]]){
 await S('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:true});
 await new Promise(r=>setTimeout(r,400));
 console.log('VP',w,h,JSON.stringify(await ev(`(()=>{openSheet('incantesimo-0');
   const box=document.getElementById('bottom-sheet');const r=box.getBoundingClientRect();
   const bar=document.getElementById('bar').getBoundingClientRect();
   return {panel:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)],barBottom:Math.round(bar.bottom),
     docOverflowX:document.documentElement.scrollWidth-innerWidth,boxScrollW:box.scrollWidth-box.clientWidth,
     activeTag:document.activeElement.tagName,closeBtn:(()=>{const b=document.getElementById('sheet-close').getBoundingClientRect();return [Math.round(b.width),Math.round(b.height)]})()};})()`)));
 await ev(`closeSheet()`); await new Promise(r=>setTimeout(r,600));
}
// 6) Backup roundtrip logico + calcoli + PF/slot via azioni DOM
await S('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
console.log('LOGIC',JSON.stringify(await ev(`(async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const before=localStorage.getItem('scheda-interattiva-v1');
 openSheet('pf'); await sleep(550);
 document.getElementById('hp-amount').value='5';
 document.querySelector('[data-action="hp"][data-arg="damage"]').click(); await sleep(100);
 const afterDmg=document.querySelector('#sheet-content .sub').textContent;
 document.querySelector('[data-action="hp-undo"]').click(); await sleep(100);
 const afterUndo=document.querySelector('#sheet-content .sub').textContent;
 closeSheet(); await sleep(600);
 // export shape simulated: parse stored state
 const st=JSON.parse(localStorage.getItem('scheda-interattiva-v1'));
 return {storedChars:st.characters.length,active:st.active,rollLog:st.rollLog.length,afterDmg,afterUndo,
   keys:Object.keys(st.characters[0]).length};})()`)));
const errs=events.filter(e=>e.method==='Runtime.exceptionThrown'||e.method==='Log.entryAdded');
console.log('CONSOLE_EVENTS',JSON.stringify(errs).slice(0,2000));
ws.close(); chrome.kill(); server.close();
