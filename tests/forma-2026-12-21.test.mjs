// Prova forma/colore finestrelle: 109 hotspot, famiglie, morph, screenshot.
import { spawn } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const ROOT=path.join(os.homedir(),'workspace/scheda-dnd-interattiva');
const WEB=path.join(ROOT,'web');
const SHOT=path.join(ROOT,'forma-2026-12-21/screenshot');
fs.mkdirSync(SHOT,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const p=path.join(WEB,decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
 fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
const chrome=spawn('/opt/meta-chromium/chrome',['--headless=new','--disable-gpu','--no-sandbox',
 '--remote-debugging-port=0','--user-data-dir=/tmp/forma-chrome-'+Date.now(),'about:blank'],
 {stdio:['ignore','pipe','pipe']});
let wsUrl=null;
await new Promise((res,rej)=>{let buf='';chrome.stderr.on('data',d=>{buf+=d;const m=buf.match(/DevTools listening on (ws:\/\/\S+)/);if(m){wsUrl=m[1];res()}});setTimeout(()=>rej(new Error('no devtools '+buf)),15000)});
const ws=new WebSocket(wsUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map(); const consoleErrors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
 else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')consoleErrors.push(JSON.stringify(m.params).slice(0,300));
 else if(m.method==='Runtime.exceptionThrown')consoleErrors.push(JSON.stringify(m.params).slice(0,300));};
const send=(method,params={},sessionId)=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params,sessionId}))});
const targets=await send('Target.getTargets');
const tid=targets.result.targetInfos.find(t=>t.type==='page').targetId;
const {result:{sessionId}}=await send('Target.attachToTarget',{targetId:tid,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable'); await S('Runtime.enable');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ev(expr){const r=await S('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
 if(r.result.exceptionDetails) return {__error:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
 return r.result.result.value;}
async function shot(name){const r=await S('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync(path.join(SHOT,name),Buffer.from(r.result.data,'base64')); console.log('SHOT',name);}
async function viewport(w,h,mobile=true){await S('Emulation.setDeviceMetricsOverride',
 {width:w,height:h,deviceScaleFactor:2,mobile}); await sleep(350);}
await viewport(390,844);
await S('Page.navigate',{url:`http://127.0.0.1:${port}/index.html`});
await sleep(2200);
let fail=0; const ok=(n,c,extra='')=>{console.log((c?'PASS ':'FAIL ')+n+' '+extra); if(!c)fail++;};
ok('caricata', await ev(`document.querySelectorAll('.label').length>50`));

// 1) Tutti i 109: famiglia, replica, contenimento, chiusura (reduced motion)
await S('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
const all=await ev(`(async()=>{
 const hot=window.__scheda.hotspots(); const out={n:hot.length,families:{},fails:[],overflow:[],noReplica:[],generic:[]};
 for(const h of hot){
   window.__scheda.setPage(h.page);
   window.__scheda.openSheet(h.id);
   await new Promise(r=>setTimeout(r,30));
   const box=document.getElementById('bottom-sheet'), r=box.getBoundingClientRect();
   const fam=box.dataset.family; out.families[fam]=(out.families[fam]||0)+1;
   if(box.hidden) out.fails.push(h.id);
   if(!document.querySelector('#sheet-content .replica')) out.noReplica.push(h.id);
   if(document.getElementById('sheet-content').textContent.includes('Voce della scheda.')) out.generic.push(h.id);
   if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)
     out.overflow.push([h.id,Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]);
   const sc=document.getElementById('sheet-scroll');
   if(sc.scrollWidth>sc.clientWidth+2) out.overflow.push([h.id,'scrollW',sc.scrollWidth,sc.clientWidth]);
   window.__scheda.closeSheet();
   await new Promise(r=>setTimeout(r,170));
   if(!box.hidden) out.fails.push(h.id+':non-chiude');
 }
 return out;})()`);
console.log('ALL109',JSON.stringify(all));
ok('109 hotspot', all.n===109);
ok('tutti aperti/chiusi', all.fails.length===0, JSON.stringify(all.fails));
ok('replica ovunque', all.noReplica.length===0, JSON.stringify(all.noReplica));
ok('nessun contenuto generico', all.generic.length===0);
ok('nessun overflow telefono', all.overflow.length===0, JSON.stringify(all.overflow.slice(0,8)));
await S('Emulation.setEmulatedMedia',{features:[]});

// 2) Morph reale per famiglie rappresentative + fotogrammi intermedi
const reps=[['ca',1],['livello',1],['caratteristica-1',1],['abilita-Furtività',1],['pf',1],
 ['privilegi',1],['slot-1',2],['incantesimo-1',2],['monete-3',2],['nome',1],
 ['bonus-competenza',1],['iniziativa',1],['ispirazione',1],['arma-0',1],
 ['mod-incantatore',2],['sintonia',2],['addestramento',1],['morte',1],['aspetto',2]];
for(const [hid,pg] of reps){
  await ev(`window.__scheda.setPage(${pg})`); await sleep(250);
  const before=await ev(`(()=>{const hot=window.__scheda.hotspots().find(x=>x.id===${JSON.stringify(hid)});
    const r=document.getElementById('sheet').getBoundingClientRect();
    return {x:r.left+(hot.x+hot.w/2)/1000*r.width,y:r.top+(hot.y+hot.h/2)/1000*r.height};})()`);
  // tocco reale sul centro della casella
  await ev(`(()=>{const st=document.getElementById('stage');
    const o={pointerId:7,clientX:${before.x},clientY:${before.y},bubbles:true,pointerType:'touch',isPrimary:true};
    st.dispatchEvent(new PointerEvent('pointerdown',o));
    st.dispatchEvent(new PointerEvent('pointerup',o)); return true;})()`);
  await sleep(60);
  const early=await ev(`(()=>{const g=document.querySelector('.flip-ghost');
    if(!g)return null; const r=g.getBoundingClientRect();
    return {w:Math.round(r.width),h:Math.round(r.height),
      crop:+getComputedStyle(document.querySelector('.flip-crop')).opacity,
      fam:g.dataset.family};})()`);
  await sleep(180);
  const mid=await ev(`(()=>{const g=document.querySelector('.flip-ghost');
    if(!g)return null; const r=g.getBoundingClientRect();
    return {w:Math.round(r.width),h:Math.round(r.height),
      crop:+getComputedStyle(document.querySelector('.flip-crop')).opacity,
      rep:+getComputedStyle(g.querySelector('.ghost-replica')).opacity};})()`);
  if(['ca','livello','caratteristica-1','abilita-Furtività','pf','privilegi','slot-1','incantesimo-1','monete-3'].includes(hid))
    await shot('morph-'+hid.replace(/[^a-z0-9-]/gi,'_')+'.png');
  await sleep(520);
  const done=await ev(`(()=>{const b=document.getElementById('bottom-sheet');const r=b.getBoundingClientRect();
    return {hidden:b.hidden,opacity:getComputedStyle(b).opacity,fam:b.dataset.family,
      w:Math.round(r.width),h:Math.round(r.height),ghost:!!document.querySelector('.flip-ghost')};})()`);
  console.log('MORPH',hid,JSON.stringify({early,mid,done}));
  ok('morph '+hid, !!early && early.crop>0.3 && !!mid && mid.w>early.w && !done.hidden && !done.ghost);
  await shot('finestrella-'+hid.replace(/[^a-z0-9-]/gi,'_')+'.png');
  await ev(`document.getElementById('sheet-close').click()`);
  await sleep(650);
  const closed=await ev(`document.getElementById('bottom-sheet').hidden && !document.querySelector('.flip-ghost')`);
  ok('chiusura inversa '+hid, closed===true);
}

// 3) Zoom attivo + apertura, Escape, tocco fuori, tocchi rapidi
await ev(`window.__scheda.setPage(1)`); await sleep(200);
await ev(`(()=>{const st=document.getElementById('stage');
  st.dispatchEvent(new WheelEvent('wheel',{deltaY:-400,clientX:195,clientY:300,bubbles:true,cancelable:true}));
  st.dispatchEvent(new WheelEvent('wheel',{deltaY:-400,clientX:195,clientY:300,bubbles:true,cancelable:true}));
  return true;})()`);
await sleep(200);
await ev(`window.__scheda.openSheet('pf')`); await sleep(700);
ok('apertura con zoom', await ev(`!document.getElementById('bottom-sheet').hidden`));
await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
await sleep(700);
ok('Escape chiude', await ev(`document.getElementById('bottom-sheet').hidden`));
await ev(`document.getElementById('btn-reset').click(); window.__scheda.openSheet('ca')`);
await sleep(700);
await ev(`document.getElementById('sheet-backdrop').click()`); await sleep(700);
ok('tocco fuori chiude', await ev(`document.getElementById('bottom-sheet').hidden`));
// tocchi rapidi: apri/chiudi/apri altra voce senza race
await ev(`window.__scheda.openSheet('pf')`); await sleep(90);
await ev(`window.__scheda.closeSheet()`); await sleep(90);
await ev(`window.__scheda.openSheet('livello')`); await sleep(800);
const rapid=await ev(`({hidden:document.getElementById('bottom-sheet').hidden,
  fam:document.getElementById('bottom-sheet').dataset.family,
  ghost:!!document.querySelector('.flip-ghost')})`);
ok('tocchi rapidi', !rapid.hidden && rapid.fam==='livello' && !rapid.ghost, JSON.stringify(rapid));
await ev(`window.__scheda.closeSheet()`); await sleep(700);

// 4) Desktop + rotazione (landscape) + valori lunghi
await viewport(1280,800,false);
await ev(`window.__scheda.setPage(1); window.__scheda.openSheet('privilegi')`); await sleep(800);
await shot('desktop-privilegi.png');
const desk=await ev(`(()=>{const r=document.getElementById('bottom-sheet').getBoundingClientRect();
 return {l:r.left,t:r.top,r:r.right,b:r.bottom};})()`);
ok('desktop contenuta', desk.l>=0&&desk.t>=0&&desk.r<=1280&&desk.b<=800, JSON.stringify(desk));
await viewport(844,390);
await sleep(400);
const land=await ev(`(()=>{const r=document.getElementById('bottom-sheet').getBoundingClientRect();
 return {l:Math.round(r.left),t:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom)};})()`);
ok('landscape contenuta', land.l>=0&&land.t>=0&&land.r<=844&&land.b<=390, JSON.stringify(land));
await shot('landscape-privilegi.png');
await ev(`window.__scheda.closeSheet()`); await sleep(700);
await viewport(390,844);
await S('Page.navigate',{url:`http://127.0.0.1:${port}/index.html?demo=lungo&voce=monete-3`});
await sleep(2600);
await shot('valori-lunghi-monete.png');
ok('valori lunghi monete', await ev(`!document.getElementById('bottom-sheet').hidden &&
  document.querySelector('.replica .rep-value').textContent.includes('12345')`));
await S('Page.navigate',{url:`http://127.0.0.1:${port}/index.html?demo=lungo&pagina=2&voce=incantesimo-1`});
await sleep(2600);
await shot('valori-lunghi-incantesimo.png');

console.log('CONSOLE-ERRORS',JSON.stringify(consoleErrors.slice(0,5)));
ok('nessun errore console', consoleErrors.length===0);
console.log(fail?`\n${fail} FAIL`:'\nALL PASS');
chrome.kill(); server.close();
process.exit(fail?1:0);
