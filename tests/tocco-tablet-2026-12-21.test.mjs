// Tocco tablet (2026-12-21): Luca, Chrome tablet content://
// Download landscape: «ora parte, pero' ogni volta che apro
// qualcosa si richiude immediatamente».
//
// Causa modellata qui, come su Chrome Android: la finestrella si
// apre su pointerup dello stage (listener passivo, niente
// preventDefault), quindi il browser emette subito dopo gli
// eventi mouse di compatibilita' mousedown/mouseup/click dello
// STESSO tocco. Il click viene hit-testato alle stesse
// coordinate DOPO l'apertura: li' ora c'e' #sheet-backdrop
// (il pannello durante il morph ha pointer-events:none), e il
// suo onclick chiudeva la finestrella appena aperta. I probe
// precedenti usavano click sintetici isolati: mai la sequenza
// completa pointerdown->pointerup->mousedown->mouseup->click
// con hit-test ricalcolato a ogni passo.
//
// Questo mock fa esattamente quello: hitTest(x,y) guarda lo
// stato degli overlay al momento di ogni evento, gli eventi
// risalgono (bubbling) fino a document/window, onclick e
// listener vengono chiamati come nel browser. Timer finti per
// far finire morph/focus senza attese reali.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const single=fs.readFileSync(path.join(WEB,'scheda-interattiva.html'),'utf8');
const appSource=fs.readFileSync(path.join(WEB,'app.js'),'utf8');
let fail=0,total=0;
const ok=(n,c,x='')=>{total++;console.log((c?'PASS ':'FAIL ')+n+(x?' '+x:''));if(!c)fail++;};

// Viewport tablet landscape 1280x800, barra 56px.
const VW=1280,VH=800,BAR=56;
const SW=Math.min(VW,(VH-BAR)*1843/2365),SH=VH-BAR;
const RECTS={
  'bar':[0,0,VW,BAR],'stage':[0,BAR,VW,SH],
  'sheet':[(VW-SW)/2,BAR,SW,SH],'sheet-img':[(VW-SW)/2,BAR,SW,SH],
  'hotspots':[(VW-SW)/2,BAR,SW,SH],'labels':[(VW-SW)/2,BAR,SW,SH],
  'sheet-backdrop':[0,0,VW,VH],'bottom-sheet':[340,110,600,580],
  'sheet-close':[876,122,48,48],'sheet-close-bottom':[540,730,200,48],
  'dialog-backdrop':[0,0,VW,VH],'dialog':[360,140,560,520],
  'pen-backdrop':[0,0,VW,VH],'pen-dialog':[240,70,800,660],
  'btn-menu':[8,4,48,48],'btn-search':[1000,4,48,48],
  'btn-log':[1060,4,48,48],'btn-p1':[64,4,90,48],'btn-p2':[162,4,90,48],
};
const inside=(r,x,y)=>r&&x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3];

class El{
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.hidden=false;
    this.value='';this.textContent='';this._innerHTML='';this.scrollTop=0;
    this.className='';this.attrs={};this.listeners={};this.files=[];
    this.removed=false;this.parent=null;this.children={};this.tagName='DIV';
    this.src='data:image/webp;base64,AAAA';this.inert=false;
    const set=new Set();this._classes=set;
    this.classList={add:(...c)=>c.forEach(x=>set.add(x)),
      remove:(...c)=>c.forEach(x=>set.delete(x)),
      toggle:(c,f)=>{f?set.add(c):set.delete(c)},contains:c=>set.has(c)};}
  get innerHTML(){return this._innerHTML}
  set innerHTML(v){this._innerHTML=String(v??'');
    if(this._doc)for(const m of this._innerHTML.matchAll(/ id="([^"]+)"/g)){
      const el=this._doc._register(m[1]); if(!el.parent)el.parent=this;}}
  setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(t,fn){(this.listeners[t]=this.listeners[t]||[]).push(fn)}
  removeEventListener(t,fn){const a=this.listeners[t]||[];
    const i=a.indexOf(fn); if(i>=0)a.splice(i,1);}
  appendChild(c){c.parent=this;return c}
  insertBefore(c){c.parent=this;return c}
  remove(){this.removed=true}
  contains(el){for(let e=el;e;e=e.parent)if(e===this)return true;return false}
  closest(sel){const m=sel.match(/\[data-([\w-]+)\]/);
    for(let e=this;e;e=e.parent){
      if(m&&e.dataset&&e.dataset[m[1]]!=null)return e;
      if(sel.startsWith('#')&&e.id===sel.slice(1))return e;}
    return null;}
  querySelector(sel){if(!this.children[sel]){
      const c=new El();c._doc=this._doc;c.parent=this;this.children[sel]=c;}
    return this.children[sel];}
  querySelectorAll(){return[]}
  getBoundingClientRect(){const r=RECTS[this.id]||[0,0,300,200];
    return{left:r[0],top:r[1],width:r[2],height:r[3],
           right:r[0]+r[2],bottom:r[1]+r[3]};}
  get clientWidth(){return this.getBoundingClientRect().width}
  get clientHeight(){return this.getBoundingClientRect().height}
  getClientRects(){return[{}]}
  animate(){return{cancel(){},pause(){},onfinish:null,currentTime:0}}
  getAnimations(){return[]}
  focus(){if(this._doc)this._doc.activeElement=this}
  select(){} setSelectionRange(){} scrollIntoView(){}
  click(){dispatch(this,'click',{detail:0,clientX:0,clientY:0})}
  setPointerCapture(){}
  getContext(){const noop=()=>{};
    return{setTransform:noop,fillRect:noop,beginPath:noop,moveTo:noop,
      lineTo:noop,stroke:noop,arc:noop,fill:noop};}
}

// dispatch con bubbling fino a document e window, come il browser.
let activeApp=null;
function dispatch(target,type,props={}){
  const app=activeApp;
  const ev={type,target,detail:0,clientX:0,clientY:0,button:0,buttons:0,
    pointerId:1,pointerType:'touch',key:'',timeStamp:Date.now(),
    defaultPrevented:false,
    preventDefault(){this.defaultPrevented=true},
    stopPropagation(){this._stopped=true},...props};
  const pathEls=[];
  for(let e=target;e;e=e.parent)pathEls.push(e);
  for(const el of pathEls){
    ev.currentTarget=el;
    for(const fn of[...(el.listeners?.[type]||[])])fn(ev);
    if(type==='click'&&el.onclick)el.onclick(ev);
    if(ev._stopped)break;
  }
  if(!ev._stopped){
    ev.currentTarget=app.documentStub;
    for(const fn of[...(app.listeners[type]||[])])fn(ev);
    ev.currentTarget=app.sandbox;
    for(const fn of[...(app.winListeners[type]||[])])fn(ev);
  }
  return ev;
}

async function boot(appCode){
  const els=new Map(),listeners={},winListeners={};
  const appScriptAt=single.indexOf('__scheda=');
  const parsedIds=[...single.slice(0,appScriptAt).matchAll(/ id="([^"]+)"/g)]
    .map(m=>m[1]);
  const documentStub={
    _register:id=>{if(!els.has(id)){const e=new El(id);e._doc=documentStub;
      els.set(id,e);}return els.get(id)},
    getElementById:id=>els.get(id)??null,
    addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
    removeEventListener:()=>{},
    querySelector:()=>null,querySelectorAll:()=>[],
    createElement:()=>{const e=new El();e._doc=documentStub;return e;},
    createRange:()=>({selectNodeContents(){},
      getBoundingClientRect:()=>({width:10,height:10})}),
    contains:el=>{for(let e=el;e;e=e.parent)
      if(e===documentStub.body)return true;return !!el&&els.has(el.id);},
    activeElement:null,body:null,visibilityState:'visible'};
  documentStub.body=new El('body');documentStub.body._doc=documentStub;
  for(const id of parsedIds)documentStub._register(id);
  for(const m of single.slice(0,appScriptAt).matchAll(/<[^>]* id="([^"]+)"[^>]*>/g)){
    const el=els.get(m[1]);
    if(el)el.hidden=/\shidden(?=[\s>])/.test(m[0]);
  }
  const parents={'btn-menu':'bar','btn-p1':'bar','btn-p2':'bar',
    'btn-search':'bar','btn-highlight':'bar','btn-log':'bar','btn-reset':'bar',
    'sheet-wrap':'stage','sheet':'sheet-wrap','sheet-img':'sheet',
    'hotspots':'sheet','labels':'sheet','hint':'stage',
    'sheet-frame':'bottom-sheet','sheet-scroll':'bottom-sheet',
    'sheet-content':'sheet-scroll','sheet-close':'bottom-sheet',
    'dialog':'dialog-backdrop','pen-dialog':'pen-backdrop'};
  for(const[child,parent]of Object.entries(parents))
    if(els.get(child)&&els.get(parent))els.get(child).parent=els.get(parent);
  for(const el of els.values())if(!el.parent&&el.id!=='body')
    el.parent=documentStub.body;
  const imgSrc=single.match(/<img id="sheet-img" src="([^"]+)"/);
  if(imgSrc&&els.get('sheet-img'))els.get('sheet-img').src=imgSrc[1];
  // Timer finti: morph (420/360ms), focus (460ms), layout (90ms)
  // avanzano a comando, senza attese reali.
  let now=0,seq=0;const queue=new Map();
  const fakeSetTimeout=(fn,ms=0,...a)=>{const id=++seq;
    queue.set(id,{at:now+Math.max(0,ms||0),fn,a});return id;};
  const advance=ms=>{const target=now+ms;
    for(;;){let best=null,bestId=null;
      for(const[id,t]of queue)if(t.at<=target&&(!best||t.at<best.at)){
        best=t;bestId=id;}
      if(!best)break;queue.delete(bestId);now=best.at;best.fn(...best.a);}
    now=target;};
  const store=new Map();let pushes=0,backs=0;
  const sandbox={document:documentStub,
    localStorage:{getItem:k=>store.get(k)??null,
      setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    matchMedia:()=>({matches:false}), // animazioni attive, come Luca
    requestAnimationFrame:cb=>{cb();return 1},cancelAnimationFrame:()=>{},
    requestIdleCallback:cb=>fakeSetTimeout(cb,0),
    history:{pushState(){pushes++},back(){backs++}},
    location:{search:'',protocol:'content:',
      href:'content://media/external/downloads/1000059784'},
    Image:class{decode(){return Promise.resolve()}},
    ResizeObserver:class{observe(){}},
    getComputedStyle:()=>({paddingLeft:'28px',paddingRight:'28px',
      paddingTop:'24px',opacity:'1'}),
    fetch:async()=>{throw new Error('rete assente (file locale)')},
    setTimeout:fakeSetTimeout,clearTimeout:id=>queue.delete(id),
    console,URL,URLSearchParams,Blob,atob,Response,TextDecoder,performance,
    DecompressionStream,
    addEventListener:(t,fn)=>{(winListeners[t]=winListeners[t]||[]).push(fn)},
    removeEventListener:(t,fn)=>{const a=winListeners[t]||[];
      const i=a.indexOf(fn);if(i>=0)a.splice(i,1);}};
  sandbox.window=sandbox;
  const app={sandbox,els,listeners,winListeners,documentStub,advance,store,
    historyCounts:()=>({pushes,backs})};
  activeApp=app;
  vm.createContext(sandbox);
  const scripts=[...single.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  vm.runInContext(scripts.find(x=>x.includes('EMBEDDED_HOTSPOTS'))||'',sandbox);
  vm.runInContext(appCode,sandbox);
  app.api=sandbox.__scheda;
  for(let i=0;i<20;i++){advance(400);
    await new Promise(r=>setTimeout(r,10));
    if(sandbox.__schedaReady&&app.api.spells().length===391)break;}
  advance(1000);
  return app;
}

// Hit-test come il browser al momento dell'evento: overlay
// visibili sopra, pannello con pointer-events:none durante il
// morph lascia passare al backdrop.
function hitTest(app,x,y){
  const el=id=>app.els.get(id);
  if(!el('pen-backdrop').hidden)
    return inside(RECTS['pen-dialog'],x,y)?el('pen-dialog'):el('pen-backdrop');
  if(!el('dialog-backdrop').hidden)
    return inside(RECTS['dialog'],x,y)?el('dialog'):el('dialog-backdrop');
  if(!el('sheet-backdrop').hidden){
    const box=el('bottom-sheet');
    if(!box.hidden&&box.style.pointerEvents!=='none'){
      if(inside(RECTS['sheet-close'],x,y))return el('sheet-close');
      if(inside(RECTS['bottom-sheet'],x,y))return box;
    }
    return el('sheet-backdrop');
  }
  if(y<BAR){for(const id of['btn-menu','btn-p1','btn-p2','btn-search','btn-log'])
    if(inside(RECTS[id],x,y))return el(id);
    return el('bar');}
  return el('sheet-img'); // hotspot/label hanno pointer-events:none
}
let pointerSeq=10;
// Sequenza completa di un tocco Chrome Android: pointerdown,
// pointerup (qui si apre la finestrella), poi mousedown/mouseup/
// click di compatibilita' hit-testati DOPO, alle stesse
// coordinate: e' il click fantasma che chiudeva tutto.
function tap(app,x,y,pointerType='touch'){
  activeApp=app;
  const pointerId=++pointerSeq;
  const downTarget=hitTest(app,x,y);
  dispatch(downTarget,'pointerdown',
    {pointerId,pointerType,clientX:x,clientY:y,buttons:1});
  const upTarget=hitTest(app,x,y);
  dispatch(upTarget,'pointerup',
    {pointerId,pointerType,clientX:x,clientY:y,buttons:0});
  const ghostTarget=hitTest(app,x,y);
  dispatch(ghostTarget,'mousedown',{clientX:x,clientY:y,buttons:1,detail:1});
  dispatch(hitTest(app,x,y),'mouseup',{clientX:x,clientY:y,detail:1});
  dispatch(hitTest(app,x,y),'click',{clientX:x,clientY:y,detail:1});
  return{downTarget,upTarget,ghostTarget};
}
function tapElement(app,el,x,y,pointerType='touch'){
  activeApp=app;const pointerId=++pointerSeq;
  dispatch(el,'pointerdown',{pointerId,pointerType,clientX:x,clientY:y,buttons:1});
  dispatch(el,'pointerup',{pointerId,pointerType,clientX:x,clientY:y});
  dispatch(el,'mousedown',{clientX:x,clientY:y,detail:1,buttons:1});
  dispatch(el,'mouseup',{clientX:x,clientY:y,detail:1});
  dispatch(el,'click',{clientX:x,clientY:y,detail:1});
}
const hotspotXY=h=>[(VW-SW)/2+(h.x+h.w/2)/1000*SW,
                    BAR+(h.y+h.h/2)/1000*SH];
const sheetOpen=app=>!app.els.get('sheet-backdrop').hidden
  &&app.els.get('sheet-backdrop').classList.contains('on')
  &&!app.els.get('bottom-sheet').classList.contains('closing')
  &&(app.api.currentSheet?!!app.api.currentSheet():true);
const sheetClosed=app=>app.els.get('sheet-backdrop').hidden
  &&app.els.get('bottom-sheet').hidden
  &&(!app.api.currentSheet||!app.api.currentSheet());
const OUTSIDE=[60,400]; // fuori dal pannello, sul backdrop

const app=await boot(appSource);
activeApp=app;
ok('avvio content:// tablet landscape: pronta, 109 voci, 391 incantesimi',
   app.sandbox.__schedaReady===true&&app.api.hotspots().length===109
   &&app.api.spells().length===391);

// ---------- A. Tutti i 109 hotspot col dito + click fantasma ----------
{
  let ghostOnBackdrop=0,stays=0,closedOutside=0,exact=0;
  for(const h of app.api.hotspots()){
    app.api.setPage(h.page);
    const[x,y]=hotspotXY(h);
    const{downTarget,ghostTarget}=tap(app,x,y,'touch');
    if(ghostTarget.id==='sheet-backdrop')ghostOnBackdrop++;
    if(sheetOpen(app))stays++;
    if(app.api.currentSheet&&app.api.currentSheet()===h.id)exact++;
    app.advance(600); // morph + focus finiti: deve restare aperta
    if(!sheetOpen(app)){app.api.closeSheet();app.advance(600);continue;}
    tap(app,...OUTSIDE,'touch'); // secondo tocco intenzionale fuori
    app.advance(600);
    if(sheetClosed(app))closedOutside++;
    else{app.api.closeSheet();app.advance(600);}
  }
  ok('dito: click fantasma hit-testato sul backdrop (modello reale)',
     ghostOnBackdrop===109,ghostOnBackdrop+'/109');
  ok('dito: 109/109 finestrelle RESTANO aperte dopo il click fantasma',
     stays===109,stays+'/109 (id esatto '+exact+')');
  ok('dito: tocco intenzionale fuori subito dopo chiude 109/109',
     closedOutside===109,closedOutside+'/109');
}

// ---------- B. S Pen: una voce per famiglia di forma (20) ----------
{
  const byFamily=new Map();
  for(const h of app.api.hotspots()){
    const fam=app.api.shapeFor(h.id);
    if(!byFamily.has(fam))byFamily.set(fam,h);
  }
  let stays=0,closedX=0;
  for(const h of byFamily.values()){
    app.api.setPage(h.page);
    const[x,y]=hotspotXY(h);
    tap(app,x,y,'pen');
    if(sheetOpen(app))stays++;
    app.advance(600);
    tap(app,900,146,'pen'); // X della finestrella
    app.advance(600);
    if(sheetClosed(app))closedX++;
    else{app.api.closeSheet();app.advance(600);}
  }
  ok('S Pen: '+byFamily.size+' famiglie, finestrella resta aperta',
     stays===byFamily.size,stays+'/'+byFamily.size);
  ok('S Pen: chiusura con X funziona',closedX===byFamily.size,
     closedX+'/'+byFamily.size);
}

// ---------- C. Mouse + Escape ----------
{
  let stays=0,closed=0;
  for(const id of['nome','pf','ca','monete-3','incantesimo-2']){
    const h=app.api.hotspots().find(x=>x.id===id);
    app.api.setPage(h.page);
    tap(app,...hotspotXY(h),'mouse');
    if(sheetOpen(app))stays++;
    app.advance(600);
    dispatch(app.documentStub.body,'keydown',{key:'Escape'});
    app.advance(600);
    if(sheetClosed(app))closed++;
    else{app.api.closeSheet();app.advance(600);}
  }
  ok('mouse: click fantasma non richiude',stays===5,stays+'/5');
  ok('Escape chiude',closed===5,closed+'/5');
}

// ---------- D. Tocchi rapidi, riapertura, doppio fantasma ----------
{
  app.api.setPage(1);
  const pf=app.api.hotspots().find(h=>h.id==='pf');
  const[x,y]=hotspotXY(pf);
  tap(app,x,y,'touch');
  // Secondo click fantasma (detail=2) senza pointerdown sul backdrop.
  dispatch(app.els.get('sheet-backdrop'),'click',
    {clientX:x,clientY:y,detail:2});
  const stays1=sheetOpen(app);
  app.advance(600);
  tap(app,...OUTSIDE,'touch');app.advance(600);
  const closed1=sheetClosed(app);
  tap(app,x,y,'touch'); // riapertura immediata stessa voce
  const stays2=sheetOpen(app);
  app.advance(600);
  tap(app,900,146,'touch');app.advance(600);
  ok('rapidi: doppio click fantasma non chiude, fuori chiude, '
     +'riapertura stessa voce resta aperta',
     stays1&&closed1&&stays2&&sheetClosed(app));
}

// ---------- E. pointercancel: stage e backdrop ----------
{
  app.api.setPage(1);
  const pf=app.api.hotspots().find(h=>h.id==='pf');
  const[x,y]=hotspotXY(pf);
  const pid=++pointerSeq;
  dispatch(hitTest(app,x,y),'pointerdown',
    {pointerId:pid,pointerType:'touch',clientX:x,clientY:y,buttons:1});
  dispatch(hitTest(app,x,y),'pointercancel',
    {pointerId:pid,pointerType:'touch',clientX:x,clientY:y});
  const notOpened=sheetClosed(app);
  tap(app,x,y,'touch');app.advance(600);
  const opened=sheetOpen(app);
  // pointerdown sul backdrop poi cancel: il click dopo non chiude.
  const pid2=++pointerSeq;
  dispatch(app.els.get('sheet-backdrop'),'pointerdown',
    {pointerId:pid2,pointerType:'touch',clientX:OUTSIDE[0],clientY:OUTSIDE[1],buttons:1});
  dispatch(app.els.get('sheet-backdrop'),'pointercancel',
    {pointerId:pid2,pointerType:'touch',clientX:OUTSIDE[0],clientY:OUTSIDE[1]});
  dispatch(app.els.get('sheet-backdrop'),'click',
    {clientX:OUTSIDE[0],clientY:OUTSIDE[1],detail:1});
  const staysAfterCancel=sheetOpen(app);
  tap(app,...OUTSIDE,'touch');app.advance(600);
  ok('pointercancel stage: non apre; poi il tocco apre',
     notOpened&&opened);
  ok('pointercancel backdrop: click successivo non chiude, '
     +'tocco intenzionale si\'',staysAfterCancel&&sheetClosed(app));
}

// ---------- F. Resize/rotazione/tastiera durante apertura ----------
{
  app.api.setPage(1);
  const pf=app.api.hotspots().find(h=>h.id==='pf');
  tap(app,...hotspotXY(pf),'touch');
  const opened=sheetOpen(app);
  for(const fn of[...(app.winListeners.resize||[])])fn({});
  app.advance(300); // layout + snap morph
  const afterResize=sheetOpen(app);
  app.advance(600);
  const afterFocus=sheetOpen(app)
    &&app.documentStub.activeElement===app.els.get('sheet-close');
  // Resize tra pointerdown sul backdrop e click: chiude lo stesso.
  const pid=++pointerSeq;
  dispatch(app.els.get('sheet-backdrop'),'pointerdown',
    {pointerId:pid,pointerType:'touch',clientX:OUTSIDE[0],clientY:OUTSIDE[1],buttons:1});
  for(const fn of[...(app.winListeners.resize||[])])fn({});
  app.advance(300);
  dispatch(app.els.get('sheet-backdrop'),'pointerup',
    {pointerId:pid,pointerType:'touch',clientX:OUTSIDE[0],clientY:OUTSIDE[1]});
  dispatch(app.els.get('sheet-backdrop'),'click',
    {clientX:OUTSIDE[0],clientY:OUTSIDE[1],detail:1});
  app.advance(600);
  ok('resize a meta\' morph + focus ritardato: resta aperta',
     opened&&afterResize&&afterFocus);
  ok('resize durante il gesto fuori: chiusura intenzionale vale',
     sheetClosed(app));
}

// ---------- G. History/popstate: indietro chiude, niente auto-chiusura ----------
{
  app.api.setPage(1);
  const pf=app.api.hotspots().find(h=>h.id==='pf');
  tap(app,...hotspotXY(pf),'touch');app.advance(600);
  const opened=sheetOpen(app);
  tap(app,900,146,'touch');app.advance(600); // X: history.back + suppress
  const closedX=sheetClosed(app);
  for(const fn of[...(app.winListeners.popstate||[])])fn({}); // popstate del back
  tap(app,...hotspotXY(pf),'touch');app.advance(600);
  const reopened=sheetOpen(app); // il popstate consumato non la richiude
  for(const fn of[...(app.winListeners.popstate||[])])fn({}); // indietro vero
  app.advance(600);
  ok('history: X chiude, popstate soppresso non richiude la riapertura',
     opened&&closedX&&reopened);
  ok('history: indietro (popstate) chiude',sheetClosed(app));
}

// ---------- H. Dialoghi menu/cerca/registro ----------
for(const[btnId,label]of[['btn-menu','menu Personaggi'],
                          ['btn-search','cerca voce'],
                          ['btn-log','registro tiri']]){
  const r=RECTS[btnId],x=r[0]+24,y=r[1]+24;
  tap(app,x,y,'touch'); // apre sul click, come i pulsanti veri
  const opened=!app.els.get('dialog-backdrop').hidden
    &&app.els.get('dialog').innerHTML.length>30;
  // Click fantasma senza pointerdown sul backdrop: non chiude.
  dispatch(hitTest(app,x,y),'click',{clientX:x,clientY:y,detail:1});
  const stays=!app.els.get('dialog-backdrop').hidden;
  app.advance(300);
  tap(app,...OUTSIDE,'touch'); // fuori intenzionale
  const closed=app.els.get('dialog-backdrop').hidden
    &&app.els.get('dialog').innerHTML==='';
  ok('dialog '+label+': apre, fantasma non chiude, fuori chiude e svuota',
     opened&&stays&&closed);
}

// ---------- I. S Pen overlay sopra la finestrella ----------
{
  app.api.setPage(1);
  const pf=app.api.hotspots().find(h=>h.id==='pf');
  tap(app,...hotspotXY(pf),'touch');app.advance(600);
  const field=new El('campo-prova');field._doc=app.documentStub;
  field.tagName='INPUT';field.type='text';field.value='Mira';
  field.parentNode={classList:{contains:()=>true},
    insertBefore(btn){field._penBtn=btn;}};
  app.api.pen.enhancePenButtons({querySelectorAll:()=>[field]});
  await new Promise(r=>setTimeout(r,0)); // prewarm motore: task separato dal tocco
  const penBtn=field._penBtn;
  tapElement(app,penBtn,640,420,'pen'); // apre sul click del pulsante
  app.advance(300);
  const penOpen=!!app.api.pen.state()&&!app.els.get('pen-backdrop').hidden;
  dispatch(hitTest(app,640,420),'click',{clientX:640,clientY:420,detail:1});
  const staysGhost=!!app.api.pen.state();
  tap(app,60,400,'pen'); // fuori: per design NON chiude (inchiostro protetto)
  const staysOutside=!!app.api.pen.state();
  const nativeFirst=app.els.get('pen-dialog').innerHTML.indexOf('id="pen-canvas"')
    <app.els.get('pen-dialog').innerHTML.indexOf('id="pen-transcript"')
    &&app.api.pen.state().engine==='local';
  dispatch(app.documentStub.body,'keydown',{key:'Escape'});
  app.advance(300);
  const penClosed=!app.api.pen.state()&&app.els.get('pen-backdrop').hidden;
  const sheetStill=sheetOpen(app);
  // history.back() della chiusura emette popstate: soppresso,
  // non deve chiudere la finestrella sotto.
  for(const fn of[...(app.winListeners.popstate||[])])fn({});
  app.advance(300);
  // Riapri e chiudi con indietro.
  tapElement(app,penBtn,640,420,'pen');app.advance(300);
  for(const fn of[...(app.winListeners.popstate||[])])fn({});
  app.advance(300);
  const penClosedBack=!app.api.pen.state()&&sheetOpen(app);
  tap(app,...OUTSIDE,'touch');app.advance(600);
  ok('S Pen: apre sopra la finestrella, fantasma/fuori non la chiudono',
     penOpen&&staysGhost&&staysOutside);
  ok('penna locale: canvas nella casella prima del testo, motore local',
     nativeFirst);
  ok('S Pen: Escape chiude solo la penna, finestrella resta',
     penClosed&&sheetStill);
  ok('S Pen: indietro chiude solo la penna',penClosedBack&&sheetClosed(app));
}

// ---------- J. Tastiera/programmatico detail=0 ----------
{
  const btn=new El();btn._doc=app.documentStub;btn.dataset.hotspot='pf';
  btn.parent=app.els.get('hotspots');
  app.api.setPage(1);
  dispatch(btn,'click',{detail:0,clientX:0,clientY:0});
  app.advance(600);
  const opened=sheetOpen(app);
  dispatch(app.els.get('sheet-backdrop'),'click',
    {detail:0,clientX:0,clientY:0});
  app.advance(600);
  ok('tastiera detail=0: apre la voce e il backdrop chiude',
     opened&&sheetClosed(app));
  const c=app.api.state().characters[app.api.state().active];
  ok('personaggi preservati (demo intatta, PF invariati)',
     c.name==='Mira Valombra'&&app.api.state().characters.length===1);
}

// ---------- K. File unico rigenerato: stessa sequenza ----------
{
  const scripts=[...single.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(m=>m[1]);
  const singleApp=await boot(scripts.find(x=>x.includes('__scheda='))||'');
  activeApp=singleApp;
  const pf=singleApp.api.hotspots().find(h=>h.id==='pf');
  singleApp.api.setPage(1);
  tap(singleApp,...hotspotXY(pf),'touch');
  const staysTouch=sheetOpen(singleApp);
  singleApp.advance(600);
  tap(singleApp,...OUTSIDE,'touch');singleApp.advance(600);
  const closedOutside=sheetClosed(singleApp);
  const spell=singleApp.api.hotspots().find(h=>h.id==='incantesimo-2');
  singleApp.api.setPage(2);
  tap(singleApp,...hotspotXY(spell),'pen');
  const staysPen=sheetOpen(singleApp);
  singleApp.advance(600);
  dispatch(singleApp.documentStub.body,'keydown',{key:'Escape'});
  singleApp.advance(600);
  tap(singleApp,32,28,'touch');
  const menuOpen=!singleApp.els.get('dialog-backdrop').hidden;
  dispatch(hitTest(singleApp,32,28),'click',{clientX:32,clientY:28,detail:1});
  const menuStays=!singleApp.els.get('dialog-backdrop').hidden;
  tap(singleApp,...OUTSIDE,'touch');
  ok('file unico: dito PF resta aperta, fuori chiude',
     staysTouch&&closedOutside);
  ok('file unico: S Pen incantesimo resta aperta, Escape chiude',
     staysPen&&sheetClosed(singleApp));
  ok('file unico: menu resta aperto al fantasma, fuori chiude',
     menuOpen&&menuStays&&singleApp.els.get('dialog-backdrop').hidden);
}

console.log(fail?`\nTocco tablet: ${total-fail}/${total} PASS, ${fail} FAIL`
  :`\nTocco tablet: ${total}/${total} PASS`);
process.exit(fail?1:0);
