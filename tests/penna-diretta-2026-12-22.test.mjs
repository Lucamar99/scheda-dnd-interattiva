// Penna/gomma immediate sulla pagina (richiesta Luca 2026-12-22):
// scrivere sopra la scheda senza finestrella, inserimento nel
// punto in cui inizia il primo tratto, gomma che cancella lettere blu
// anche in mezzo e tratti non riconosciuti. Riconoscitore OCR
// sostituito da stub deterministico (motore vero coperto da
// ocr-locale-2026-12-21); geometria/DOM minimi come gli altri cicli.
// Il file unico va rigenerato PRIMA della suite (build-single-file).
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const js=fs.readFileSync(path.join(WEB,'app.js'),'utf8');
const css=fs.readFileSync(path.join(WEB,'app.css'),'utf8');
const html=fs.readFileSync(path.join(WEB,'index.html'),'utf8');
const single=fs.readFileSync(path.join(WEB,'scheda-interattiva.html'),'utf8');
const hotspots=JSON.parse(fs.readFileSync(path.join(WEB,'hotspots.json'),'utf8'));
const spells=JSON.parse(fs.readFileSync(path.join(WEB,'spells.json'),'utf8'));
let fail=0,total=0;
const ok=(n,c,x='')=>{total++;console.log((c?'PASS ':'FAIL ')+n+(x?' '+x:''));if(!c)fail++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

class El{
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.hidden=false;this.value='';
    this.textContent='';this.innerHTML='';this.scrollTop=0;this.clientWidth=1200;this.clientHeight=1400;
    this.className='';this.attrs={};this.listeners={};this.files=[];this.children=[];
    this.tagName='DIV';this.type='';this.parentNode=null;this.nextSibling=null;
    this.width=0;this.height=0;
    const set=new Set(); this._classes=set;
    this.classList={add:(...c)=>c.forEach(x=>set.add(x)),remove:(...c)=>c.forEach(x=>set.delete(x)),
      toggle:(c,f)=>{f?set.add(c):set.delete(c)},contains:c=>set.has(c)};}
  setAttribute(k,v){this.attrs[k]=String(v)} removeAttribute(k){delete this.attrs[k]}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(t,fn){(this.listeners[t]=this.listeners[t]||[]).push(fn)}
  appendChild(c){this.children.push(c);return c} remove(){} contains(){return false}
  querySelector(){return null} querySelectorAll(){return []}
  getBoundingClientRect(){return{left:0,top:0,width:1200,height:1400,right:1200,bottom:1400}}
  getClientRects(){return[{}]}
  getContext(){return{clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
    quadraticCurveTo(){},fillRect(){},strokeRect(){},
    ellipse(){},fill(){},strokeStyle:'',fillStyle:'',lineWidth:1,lineCap:'',lineJoin:''}}
  animate(){return{cancel(){},onfinish:null}} getAnimations(){return[]}
  focus(){if(this._doc)this._doc.activeElement=this} select(){} click(){if(this.onclick)this.onclick()}
  setPointerCapture(){} setSelectionRange(){}
  dispatchEvent(e){(this.listeners[e.type]||[]).forEach(fn=>fn(e));return true}
}
async function boot(store=new Map()){
  const els=new Map(); const listeners={}; const winListeners={};
  const documentStub={
    getElementById:id=>{if(!els.has(id)){const e=new El(id);e._doc=documentStub;els.set(id,e);}return els.get(id)},
    addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
    querySelector:()=>null, querySelectorAll:()=>[],
    createElement:()=>{const e=new El();e._doc=documentStub;return e;},
    createRange:()=>({selectNodeContents(){},setStart(){},setEnd(){},
      getBoundingClientRect:()=>({left:0,top:0,right:10,bottom:10,width:10,height:10})}),
    contains:()=>true, activeElement:null, body:null, visibilityState:'visible'
  };
  documentStub.body=new El('body'); documentStub.body._doc=documentStub;
  const sandbox={
    document:documentStub,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    matchMedia:()=>({matches:true}),
    requestAnimationFrame:cb=>{cb();return 1}, cancelAnimationFrame:()=>{},
    requestIdleCallback:cb=>setTimeout(cb,0),
    history:{pushState(){},back(){}}, location:{search:''},
    Image:class{decode(){return Promise.resolve()}},
    ResizeObserver:class{observe(){} },
    getComputedStyle:()=>({paddingLeft:'28px',paddingRight:'28px',paddingTop:'24px',opacity:'1'}),
    fetch:async url=>({ok:true,json:async()=>url.includes('spells')?spells:hotspots}),
    setTimeout, clearTimeout, console, URL, URLSearchParams, Blob, atob, Response, Event,
    addEventListener:(t,fn)=>{(winListeners[t]=winListeners[t]||[]).push(fn)},
    removeEventListener:()=>{},
  };
  sandbox.DecompressionStream=DecompressionStream;
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js,sandbox);
  await sleep(180);
  const api=sandbox.__scheda, D=api.direct;
  // Coordinate scheda 0-1000 -> client, con zoom/pan correnti.
  const client=(x,y)=>{
    const v=D.view();
    const originX=(1200-v.sheetW)/2, originY=(1400-v.sheetH)/2;
    const localX=originX+x/1000*v.sheetW, localY=originY+y/1000*v.sheetH;
    return {clientX:600+(localX-600-v.tx)*v.scale,
            clientY:700+(localY-700-v.ty)*v.scale};
  };
  const stage=els.get('stage');
  const fire=(type,ev)=>{(stage.listeners[type]||[]).forEach(fn=>fn(ev));};
  const pointer=(type,pointerType,x,y,extra={})=>Object.assign(
    {type,pointerType,pointerId:pointerType==='pen'?7:pointerType==='touch'?3:9,
     button:0,pressure:0.6,timeStamp:Date.now(),width:1,height:1,
     preventDefault(){}},client(x,y),extra);
  const stroke=(pointerType,x1,y1,x2,y2,extra={})=>{
    fire('pointerdown',pointer('pointerdown',pointerType,x1,y1,extra));
    fire('pointermove',pointer('pointermove',pointerType,(x1+x2)/2,(y1+y2)/2,extra));
    fire('pointerup',pointer('pointerup',pointerType,x2,y2,extra));
  };
  const refreshLabels=()=>{const p=D.view().page;api.setPage(p===1?2:1);api.setPage(p);};
  return {sandbox,els,listeners,api,D,store,client,fire,pointer,stroke,refreshLabels,
    C:()=>api.state().characters[api.state().active],
    el:id=>documentStub.getElementById(id)};
}

// ---------- A. Statico: pulsanti, canvas, stati ----------
{
  ok('pulsanti Penna/Gomma liquid glass con icone SVG e aria-pressed',
     html.includes('id="btn-direct-pen"')&&html.includes('<span class="ctl-label">Penna</span>')
     &&html.includes('id="btn-direct-eraser"')&&html.includes('<span class="ctl-label">Gomma</span>')
     &&html.includes('glass-group glass-left')&&html.includes('glass-dock')
     &&(html.match(/aria-pressed="false"/g)||[]).length>=4);
  ok('schermo intero e diagnostica penna in markup',
     html.includes('id="btn-fullscreen"')&&html.includes('Schermo intero')
     &&html.includes('id="pen-debug"')&&html.includes('pen-debug-log')
     &&html.includes('Apri Air command con il tasto Penna'));
  ok('liquid glass solo controlli: capsule, blur limitato, fallback',
     css.includes('.glass-group')&&css.includes('backdrop-filter:blur(14px) saturate(165%)')
     &&css.includes('prefers-reduced-transparency')
     &&css.includes('@supports not ((backdrop-filter:blur(1px))')
     &&(css.match(/backdrop-filter:blur/g)||[]).length<=10
     &&!css.includes('#bottom-sheet{backdrop-filter'));
  ok('canvas inchiostro sulla scheda + stato modalità',
     html.includes('id="direct-ink"')&&html.includes('id="direct-status"')
     &&css.includes('#direct-ink')&&css.includes('pointer-events:none'));
  ok('target 48px, stato attivo, reduced motion, forced colors',
     css.includes('min-height:48px')&&css.includes('[aria-pressed="true"]')
     &&css.includes('prefers-reduced-motion')&&css.includes('forced-colors'));
  ok('percorso immediato senza Aggiungi/Sostituisci',
     js.includes('Penna attiva: il testo va dove inizi a scrivere')
     &&js.includes('Gomma attiva: passa sopra lettere o tratti')
     &&js.includes('scheduleDirectGroup(group,550)'));
  ok('file unico rigenerato con penna/gomma, glass e fullscreen',
     single.includes('btn-direct-pen')&&single.includes('btn-direct-eraser')
     &&single.includes('btn-fullscreen')&&single.includes('glass-dock')
     &&single.includes('pen-debug')&&single.includes('direct-ink'));
  ok('109 hotspot invariati',hotspots.length===109);
}

// ---------- B. Mappa destinazioni: modificabili vs protette ----------
{
  const app=await boot(); const {D,api}=app; const c=app.C();
  const p1=D.labelsFor(c,1), p2=D.labelsFor(c,2);
  const metas=a=>new Set(a.map(l=>l.meta).filter(Boolean));
  const m1=metas(p1), m2=metas(p2);
  ok('pagina 1: nome/PF/armi vuote modificabili',
     m1.has('text:name')&&m1.has('num:hpCurrent')&&m1.has('num:hpTemp')
     &&m1.has('weapon:5:name')&&m1.has('training:weapons')
     &&m1.has('long:feats')&&m1.has('num:initiative'));
  ok('pagina 2: righe vuote/monete zero/slot/sintonia modificabili',
     m2.has('spell:29:name')&&m2.has('spell:29:notes')&&m2.has('num:coin:0')
     &&m2.has('num:slotTotal:9')&&m2.has('attunement:2')
     &&m2.has('choice:spellAbility'));
  ok('derivati senza destinazione: passiva/modificatori/rombi',
     !p1.some(l=>l.meta&&/passiva|modifier|death|inspiration/.test(l.meta))
     &&D.targetAt({x:906,y:182},1)===null);
  ok('hit-test nome e casella arma vuota',
     D.targetAt({x:230,y:29},1)?.label.meta==='text:name'
     &&D.targetAt({x:465,y:388},1)?.label.meta.startsWith('weapon:'));
  ok('insert: inizio/metà/fine/tra parole/punteggiatura/numero',
     D.insertText('Valombra','Mira','text',{index:0,gapAfter:true})==='Mira Valombra'
     &&D.insertText('Valombra','XX','text',{index:4})==='ValoXXmbra'
     &&D.insertText('Mira Bravo','il','text',{index:5,gapAfter:true})==='Mira il Bravo'
     &&D.insertText('Ciao mondo',',','text',{index:4,gapAfter:true})==='Ciao, mondo'
     &&D.insertText('Riga uno','Riga due','multiline',{index:8,newlineBefore:true})==='Riga uno\nRiga due'
     &&D.insertText('38','5','number',{index:1})==='358'
     &&D.insertText('+3','1','number',{index:0})==='+13');
  ok('join legacy: parola/saluto/a capo/punteggiatura',
     D.joinText('Valom','bra','text','none')==='Valombra'
     &&D.joinText('Mira','il Bravo','text','space')==='Mira il Bravo'
     &&D.joinText('Riga uno','Riga due','multiline','newline')==='Riga uno\nRiga due'
     &&D.joinText('Ciao',', mondo','text','space')==='Ciao, mondo'
     &&D.joinText('3','8','number','none')==='38');
  ok('eraseRaw lettere in mezzo si richiude',
     D.eraseRaw('Valombra',new Set([5,6,7]))==='Valom'
     &&D.eraseRaw('Valombra',new Set([0]))==='alombra');
  api.setPage(2);
  ok('cambio pagina con tool spento non rompe etichette',
     D.labelsFor(app.C(),2).length>40);
}

// ---------- C. Penna append + gomma lettere + ricompletamento ----------
{
  const app=await boot(); const {D}=app;
  const texts=[]; D.setRecognizerForTest(async()=>({text:texts.shift()||''}));
  app.C().name='Valombra'; app.refreshLabels();
  D.setTool('eraser');
  ok('stato gomma attivo su pulsante/body',
     app.el('btn-direct-eraser').getAttribute('aria-pressed')==='true'
     &&app.sandbox.document.body.classList.contains('direct-eraser'));
  // Segmento sopra «bra» finale (stima geometria harness).
  app.stroke('pen',250,29,264,29);
  ok('gomma cancella lettere finali, resta Valom',
     app.C().name==='Valom',app.C().name);
  D.setTool('pen');
  texts.push('bra');
  app.stroke('pen',255,29,285,29);
  ok('inchiostro in attesa, nessuna finestrella aperta',
     D.groups().length===1&&app.api.currentSheet()===null);
  await sleep(750);
  ok('inserimento vicino alla parola rimasta: Valombra senza spazio',
     app.C().name==='Valombra',app.C().name);
  // Gomma lettera centrale: via la «l» (indice 2).
  D.setTool('eraser'); app.refreshLabels();
  app.stroke('pen',215,29,218,29);
  ok('gomma lettera centrale richiude il testo',
     app.C().name==='Vaombra',app.C().name);
  // Append con spazio: scrivo lontano a destra del nome.
  D.setTool('pen'); texts.push('il Bravo');
  app.stroke('pen',330,29,390,29);
  await sleep(750);
  ok('inserimento lontano con spazio intelligente',
     app.C().name==='Vaombra il Bravo',app.C().name);
  D.setTool('pen');
  ok('toccare Penna attiva esce dalla modalità',
     D.tool()===null
     &&app.el('btn-direct-pen').getAttribute('aria-pressed')==='false');
}

// ---------- D. Numero, casella vuota, multilinea, pagina 2 ----------
{
  const app=await boot(); const {D,api}=app;
  const texts=[]; D.setRecognizerForTest(async()=>({text:texts.shift()||''}));
  app.C().hpCurrent=3; app.refreshLabels();
  D.setTool('pen'); texts.push('8');
  app.stroke('pen',668,63,690,63);
  await sleep(750);
  ok('numero PF: 3 + «8» scritto = 38 (clamp ai massimi 12)',
     app.C().hpCurrent===12,String(app.C().hpCurrent));
  // Arma vuota riga 6 (cy circa 745): nome da zero.
  const wlabel=D.labelsFor(app.C(),1).find(l=>l.meta==='weapon:5:name');
  texts.push('Pugnale');
  app.stroke('pen',wlabel.cx-40,wlabel.cy,wlabel.cx+40,wlabel.cy);
  await sleep(750);
  ok('casella vuota arma compilata con penna',
     app.C().weapons[5].name==='Pugnale',app.C().weapons[5].name);
  // Multilinea talenti: scrivo sotto il testo esistente.
  const flabel=D.labelsFor(app.C(),1).find(l=>l.meta==='long:feats');
  const before=app.C().feats;
  texts.push('Allerta: +5 iniziativa.');
  app.stroke('pen',flabel.cx-120,flabel.cy+flabel.h/2-8,flabel.cx+60,flabel.cy+flabel.h/2-8);
  await sleep(750);
  ok('blocco multilinea: inserimento sotto in fondo senza perdere testo',
     app.C().feats.startsWith(before)&&app.C().feats.includes('Allerta'),
     app.C().feats.slice(-40));
  // Pagina 2: monete a zero e riga incantesimo vuota.
  api.setPage(2); app.refreshLabels();
  const coin=D.labelsFor(app.C(),2).find(l=>l.meta==='num:coin:0');
  texts.push('25');
  app.stroke('pen',coin.cx-12,coin.cy,coin.cx+12,coin.cy);
  await sleep(750);
  ok('pagina 2 monete a zero compilate',app.C().coins[0]===25,String(app.C().coins[0]));
  const row=D.labelsFor(app.C(),2).find(l=>l.meta==='spell:5:name');
  texts.push('Dardo Incantato');
  app.stroke('pen',row.cx-60,row.cy,row.cx+60,row.cy);
  await sleep(900);
  ok('riga incantesimo vuota: nome + spellId/livello dal compendio',
     app.C().spellRows[5].name==='Dardo Incantato'
     &&!!app.C().spellRows[5].spellId&&app.C().spellRows[5].level===1,
     JSON.stringify(app.C().spellRows[5]));
  D.setTool('pen');
}

// ---------- E. Coda multi-casella, gomma inchiostro, OCR fallito ----------
{
  const app=await boot(); const {D}=app;
  const texts=['il Bravo','Nobile'];
  D.setRecognizerForTest(async()=>({text:texts.shift()||''}));
  D.setTool('pen');
  app.stroke('pen',330,29,390,29);            // nome
  app.stroke('pen',175,57,225,57);            // background (Guida)
  ok('due caselle in sequenza: due gruppi in coda',D.groups().length===2);
  await sleep(1100);
  ok('coda OCR applica entrambe senza perdere tratti',
     app.C().name.endsWith('il Bravo')&&app.C().background.includes('Nobile'),
     app.C().name+' / '+app.C().background);
  // Gomma su tratto non ancora riconosciuto.
  const nameBefore=app.C().name;
  D.setTool('pen');
  const {D:D2}=app; D2.setRecognizerForTest(async()=>({text:'XYZ'}));
  app.stroke('pen',330,29,390,29);
  D.setTool('eraser');
  app.stroke('pen',330,29,390,29);
  await sleep(800);
  ok('gomma cancella inchiostro in attesa: nessuna modifica',
     app.C().name===nameBefore,app.C().name);
  // OCR vuoto: tratti conservati, valore intatto.
  D.setTool('pen'); D.setRecognizerForTest(async()=>({text:''}));
  app.stroke('pen',330,29,390,29);
  await sleep(800);
  ok('OCR vuoto: tratti conservati e valore intatto',
     app.C().name===nameBefore&&D.groups().length===1);
  D.setTool('eraser'); app.stroke('pen',330,29,390,29);
  ok('tratti falliti cancellabili con gomma',D.groups().length===0);
  D.setTool('eraser');
}

// ---------- F. Dito/palmo/uscita/riapertura, zoom-pan, salvataggio ----------
{
  const store=new Map();
  const app=await boot(store); const {D,api}=app;
  D.setRecognizerForTest(async()=>({text:'il Bravo'}));
  D.setTool('pen');
  app.stroke('touch',230,29,232,29);
  ok('dito tap col tool attivo non apre finestrella',api.currentSheet()===null);
  app.stroke('touch',230,29,232,29,{width:64,height:64});
  ok('palmo ignorato: nessuna finestrella/gruppo',
     api.currentSheet()===null&&D.groups().length===0);
  // Zoom con rotella poi scrittura alle coordinate trasformate.
  const stage=app.els.get('stage');
  (stage.listeners.wheel||[]).forEach(fn=>fn(
    {clientX:600,clientY:700,deltaY:-240,deltaMode:0,ctrlKey:false,preventDefault(){}}));
  ok('zoom attivo prima della scrittura',D.view().scale>1.2,String(D.view().scale));
  app.stroke('pen',330,29,390,29);
  await sleep(800);
  ok('scrittura con zoom assegnata alla casella giusta',
     app.C().name.endsWith('il Bravo'),app.C().name);
  D.setTool('pen');
  app.stroke('touch',230,29,230,29);
  ok('uscita modalità: tap dito riapre finestrella nome',
     api.currentSheet()==='nome',String(api.currentSheet()));
  api.closeSheet();
  api.flushSave(true);
  const saved=JSON.parse(store.get('scheda-interattiva-v1'));
  ok('salvataggio contiene inserimento diretto',
     saved.characters[0].name.endsWith('il Bravo'));
  const app2=await boot(store);
  ok('reload: personaggio con inserimento preservato',
     app2.C().name.endsWith('il Bravo'),app2.C().name);
}

// ---------- G. Iniziativa bozza, scelta incantatore, annulla ----------
{
  const app=await boot(); const {D,api}=app;
  const texts=[]; D.setRecognizerForTest(async()=>({text:texts.shift()||''}));
  // Iniziativa demo: Des 16 => +3 automatico. Gomma su «+3».
  D.setTool('eraser'); app.refreshLabels();
  app.stroke('pen',425,182,445,182);
  ok('iniziativa svuotata torna automatica, mai -10',
     app.C().initiativeOverride===null
     &&D.rawWithDraft('num:initiative','+3')!==undefined);
  D.setTool('pen'); texts.push('-2');
  app.stroke('pen',435,182,465,182);
  await sleep(800);
  ok('iniziativa riscritta diventa override -2',
     app.C().initiativeOverride===-2,String(app.C().initiativeOverride));
  // Caratteristica incantatore: Saggezza (indice 4) pagina 2.
  api.setPage(2); app.refreshLabels();
  D.setTool('eraser');
  app.stroke('pen',95,30,150,30);
  const partial=D.rawWithDraft('choice:spellAbility','Saggezza');
  ok('gomma su scelta: bozza parziale senza corrompere subito',
     typeof partial==='string'&&partial.length<8,partial);
  D.setTool('pen'); texts.push('Carisma'.slice(partial.length)||'Carisma');
  // Completa verso Carisma solo se la bozza è prefisso: altrimenti
  // la bozza resta e il valore non si corrompe (comportamento atteso).
  const row=D.labelsFor(app.C(),2).find(l=>l.meta==='choice:spellAbility');
  app.stroke('pen',row.cx,row.cy,row.cx+50,row.cy);
  await sleep(800);
  ok('scelta incantatore mai corrotta da completamento ambiguo',
     [0,1,2,3,4,5].includes(app.C().spellAbility));
  D.setTool('pen');
  // Annulla dopo inserimento: finestrella nome mostra Annulla.
  api.setPage(1);
  D.setTool('pen'); texts.push('il Bravo');
  app.stroke('pen',330,29,390,29);
  await sleep(800);
  D.setTool('pen');
  api.openSheet('nome');
  const sheetHtml=app.el('sheet-content').innerHTML||'';
  ok('annulla disponibile dopo scrittura diretta',
     sheetHtml.includes('data-action="undo"'));
  api.closeSheet();
}

// ---------- H. Sollevamento, tasto S Pen, canvas nitido ----------
{
  ok('statico: gomma differita, barrel/eraser, canvas DPR×zoom',
     js.includes('si cancellano quando sollevi la penna')
     &&js.includes('(buttons&34)!==0')&&js.includes('e.button===5')
     &&js.includes('dpr*Math.max(1,scale||1)')
     &&js.includes('12000000')&&js.includes('quadraticCurveTo')
     &&css.includes('.direct-tool.temporary'));
  const app=await boot(); const {D,fire,pointer}=app;
  app.C().name='Valombra'; app.refreshLabels();
  D.setTool('eraser');
  fire('pointerdown',pointer('pointerdown','pen',250,29,{buttons:1}));
  fire('pointermove',pointer('pointermove','pen',264,29,{buttons:1}));
  ok('gomma a contatto: scritta ferma, lettere solo evidenziate',
     app.C().name==='Valombra'&&D.eraserGesture()?.pendingRects.length>0,
     app.C().name);
  fire('pointerup',pointer('pointerup','pen',264,29,{buttons:0,pressure:0}));
  ok('gomma al sollevamento: cancella e ricentra una volta',
     app.C().name==='Valom',app.C().name);
  // Cancel: evidenziazione scartata.
  app.refreshLabels();
  fire('pointerdown',pointer('pointerdown','pen',250,29,{buttons:1}));
  fire('pointermove',pointer('pointermove','pen',264,29,{buttons:1}));
  fire('pointercancel',pointer('pointercancel','pen',264,29,{buttons:0,pressure:0}));
  ok('pointercancel gomma: valore intatto',app.C().name==='Valom',app.C().name);
  D.setTool('eraser'); // esci
  // Tasto prima del contatto, da tocchi normali.
  fire('pointermove',pointer('pointermove','pen',250,29,
    {button:-1,buttons:2,pressure:0}));
  ok('tasto in hover: pronto ma gomma inattiva, pulsante non attivo',
     D.effectiveTool()===null&&!D.barrel()&&D.barrelHeld()
     &&app.el('btn-direct-eraser').getAttribute('aria-pressed')==='false');
  fire('pointerdown',pointer('pointerdown','pen',250,29,{button:0,buttons:3}));
  fire('pointermove',pointer('pointermove','pen',264,29,{button:-1,buttons:3}));
  ok('gomma da tasto a contatto non sposta ancora la scritta',
     app.C().name==='Valom');
  fire('pointerup',pointer('pointerup','pen',264,29,
    {button:0,buttons:2,pressure:0}));
  ok('sollevamento punta cancella e spegne gomma, tasto resta tenuto',
     app.C().name!=='Valom'&&D.effectiveTool()===null
     &&!D.barrel()&&D.barrelHeld(),app.C().name);
  fire('pointerdown',pointer('pointerdown','pen',250,29,{button:0,buttons:3}));
  ok('riappoggio col tasto tenuto riattiva la gomma',D.barrel());
  fire('pointerup',pointer('pointerup','pen',250,29,
    {button:0,buttons:2,pressure:0}));
  ok('secondo sollevamento spegne di nuovo la gomma',
     !D.barrel()&&D.barrelHeld());
  fire('pointermove',pointer('pointermove','pen',264,29,
    {button:-1,buttons:0,pressure:0}));
  ok('rilascio tasto torna ai tocchi normali',
     D.effectiveTool()===null&&!D.barrel());
  // Tasto durante tratto Penna, rilascio con punta ancora giù.
  app.C().name='Valombra'; app.refreshLabels(); D.setTool('pen');
  fire('pointerdown',pointer('pointerdown','pen',230,29,{button:0,buttons:1}));
  fire('pointermove',pointer('pointermove','pen',250,29,{button:2,buttons:3}));
  fire('pointermove',pointer('pointermove','pen',264,29,{button:-1,buttons:3}));
  ok('tasto durante tratto: gomma temporanea, scritta ancora ferma',
     D.effectiveTool()==='eraser'&&app.C().name==='Valombra');
  fire('pointermove',pointer('pointermove','pen',264,29,{button:-1,buttons:1}));
  ok('rilascio tasto a punta giù ferma la gomma senza cancellare ancora',
     D.effectiveTool()==='pen'&&!D.barrel()&&!D.barrelHeld()
     &&app.C().name==='Valombra');
  fire('pointermove',pointer('pointermove','pen',292,29,{button:-1,buttons:1}));
  fire('pointerup',pointer('pointerup','pen',264,29,{button:0,buttons:0,pressure:0}));
  ok('cancellazione in attesa applicata solo al sollevamento finale',
     app.C().name==='Valom',app.C().name);
  // Segnale eraser 32 e dito che non attiva.
  fire('pointermove',pointer('pointermove','pen',250,29,
    {button:5,buttons:32,pressure:0}));
  ok('buttons eraser 32 in hover: tenuto ma inattivo',D.effectiveTool()==='pen'&&!D.barrel()&&D.barrelHeld());
  fire('pointermove',pointer('pointermove','pen',250,29,
    {button:-1,buttons:0,pressure:0}));
  fire('pointermove',pointer('pointermove','touch',250,29,
    {button:2,buttons:2,pressure:0.5}));
  ok('dito con buttons 2 non attiva gomma da tasto',
     D.effectiveTool()==='pen'&&!D.barrel());
  let prevented=false;
  const stage=app.els.get('stage');
  (stage.listeners.contextmenu||[]).forEach(fn=>fn(
    {pointerType:'pen',button:2,buttons:3,preventDefault(){prevented=true}}));
  ok('contextmenu penna col tasto soppresso',prevented);
  D.setTool('pen');
  // Canvas: DPR e zoom aumentano backing store, con tetto pixel.
  app.sandbox.devicePixelRatio=2; D.resizeCanvas();
  const canvas=app.el('direct-ink'), v=D.view();
  const w1=canvas.width,h1=canvas.height;
  ok('canvas backing store a DPR 2, non CSS 1x',
     Math.abs(w1-v.sheetW*2)<2&&Math.abs(h1-v.sheetH*2)<2,
     `${w1}x${h1} sheet ${v.sheetW}x${v.sheetH}`);
  (stage.listeners.wheel||[]).forEach(fn=>fn(
    {clientX:600,clientY:700,deltaY:-700,deltaMode:0,ctrlKey:false,preventDefault(){}}));
  D.resizeCanvas();
  ok('zoom scheda aumenta risoluzione canvas entro 12 MP',
     canvas.width>w1&&canvas.width*canvas.height<=12100000
     &&D.canvasFactor()>2&&D.canvasFactor()<=3.25,
     `${canvas.width}x${canvas.height} factor ${D.canvasFactor()}`);
}
{
  const app=await boot(); const {D,fire,pointer}=app;
  const texts=['il Bravo','Nobile'];
  D.setRecognizerForTest(async()=>({text:texts.shift()||''}));
  const nameBefore=app.C().name, bgBefore=app.C().background;
  D.setTool('pen');
  app.stroke('pen',330,29,390,29,{buttons:1});
  fire('pointerdown',pointer('pointerdown','pen',175,57,{buttons:1}));
  fire('pointermove',pointer('pointermove','pen',200,57,{buttons:1}));
  await sleep(750);
  ok('OCR in scadenza mentre penna giù: nessuna scritta si sposta',
     app.C().name===nameBefore&&app.C().background===bgBefore);
  fire('pointerup',pointer('pointerup','pen',225,57,{buttons:0,pressure:0}));
  await sleep(1000);
  ok('dopo sollevamento OCR applica entrambe le caselle',
     app.C().name.endsWith('il Bravo')&&app.C().background.includes('Nobile'),
     app.C().name+' / '+app.C().background);
  D.setTool('pen');
}

// ---------- I. Inserimento ancorato, tasto Chrome Android, glass ----------
{
  const app=await boot(); const {D,api,fire,pointer}=app;
  const texts=[]; D.setRecognizerForTest(async()=>({text:texts.shift()||''}));
  app.C().name='Valombra'; app.refreshLabels();
  const nameLabel=D.labelsFor(app.C(),1).find(l=>l.meta==='text:name');
  const spec=D.targetSpec('text:name');
  const left=D.insertionAt({label:nameLabel,index:undefined},
    {x:nameLabel.cx-220,y:nameLabel.cy},spec);
  const mid=D.insertionAt({label:nameLabel,index:undefined},
    {x:nameLabel.cx,y:nameLabel.cy},spec);
  const right=D.insertionAt({label:nameLabel,index:undefined},
    {x:nameLabel.cx+220,y:nameLabel.cy},spec);
  ok('geometria inserimento inizio/metà/fine',
     left.index===0&&left.gapAfter&&mid.index>0&&mid.index<8
     &&right.index===8&&right.gapBefore,
     JSON.stringify({left,mid,right}));
  // Sessione multi-tratto: ancora al primo inizio (inizio nome),
  // secondo tratto lontano non la sposta.
  D.setTool('pen'); texts.push('Mira');
  app.stroke('pen',nameLabel.cx-150,nameLabel.cy,nameLabel.cx-110,nameLabel.cy,{buttons:1});
  const anchored=D.groups()[0]?.insertion?.index;
  app.stroke('pen',nameLabel.cx+120,nameLabel.cy,nameLabel.cx+170,nameLabel.cy,{buttons:1});
  ok('ancora multi-tratto resta al primo inizio',
     anchored===0&&D.groups()[0]?.insertion?.index===0
     &&D.groups()[0]?.strokes.length===2);
  await sleep(800);
  ok('testo inserito a inizio, non alla fine',
     app.C().name==='Mira Valombra',app.C().name);
  // Zoom: stessa ancora logica con scala cambiata.
  const stage=app.els.get('stage');
  (stage.listeners.wheel||[]).forEach(fn=>fn(
    {clientX:600,clientY:700,deltaY:-500,deltaMode:0,ctrlKey:false,preventDefault(){}}));
  app.refreshLabels();
  const zoomLabel=D.labelsFor(app.C(),1).find(l=>l.meta==='text:name');
  const zoomIns=D.insertionAt({label:zoomLabel,index:undefined},
    {x:zoomLabel.cx,y:zoomLabel.cy},spec);
  ok('inserimento coerente anche zoomando',
     zoomIns.index>0&&zoomIns.index<app.C().name.length,
     JSON.stringify(zoomIns));
  D.setTool('pen');
}
{
  const app=await boot(); const {D,fire,pointer}=app;
  app.C().name='Valombra'; app.refreshLabels(); D.setTool('pen');
  // Hover buttons=1 pressione 0 = tasto tenuto su Chrome Android.
  fire('pointermove',pointer('pointermove','pen',250,29,
    {button:-1,buttons:1,pressure:0}));
  ok('hover penna buttons=1: tasto tenuto, gomma inattiva',
     !D.barrel()&&D.barrelHeld()&&D.barrelSource()==='hover1'&&D.effectiveTool()==='pen',
     D.barrelSource()+' '+D.effectiveTool()+' '+D.debugLog().slice(-3).join(' | '));
  fire('pointerdown',pointer('pointerdown','pen',250,29,
    {button:0,buttons:1,pressure:.6}));
  fire('pointermove',pointer('pointermove','pen',264,29,
    {button:-1,buttons:1,pressure:.6}));
  ok('contatto buttons=1 non spegne gomma da hover, scritta ferma',
     D.barrel()&&app.C().name==='Valombra');
  D.mouseButton({type:'mouseup',button:2,buttons:0,clientX:264,clientY:29,
    preventDefault(){}});
  ok('mouseup destro di compatibilità a punta giù non spegne la gomma',
     D.barrel()&&D.barrelHeld());
  fire('pointerup',pointer('pointerup','pen',264,29,
    {button:0,buttons:1,pressure:0}));
  ok('sollevamento cancella e spegne gomma, tasto ancora tenuto',
     app.C().name!=='Valombra'&&!D.barrel()&&D.barrelHeld(),app.C().name);
  fire('pointermove',pointer('pointermove','pen',264,29,
    {button:-1,buttons:0,pressure:0}));
  ok('hover buttons=0 rilascia il tasto tenuto',
     !D.barrel()&&!D.barrelHeld()&&D.effectiveTool()==='pen');
  // Nessun pointerdown punta: primo move a pressione = contatto.
  app.C().name='Valombra'; app.refreshLabels();
  fire('pointermove',pointer('pointermove','pen',250,29,
    {button:-1,buttons:1,pressure:0}));
  fire('pointermove',pointer('pointermove','pen',256,29,
    {button:-1,buttons:1,pressure:.6}));
  ok('contatto da solo move a pressione attiva gomma da tasto',
     D.barrel()&&app.C().name==='Valombra');
  fire('pointerup',pointer('pointerup','pen',256,29,
    {button:0,buttons:1,pressure:0}));
  ok('sollevamento dopo contatto-move cancella e spegne gomma',
     app.C().name!=='Valombra'&&!D.barrel()&&D.barrelHeld(),app.C().name);
  fire('pointermove',pointer('pointermove','pen',256,29,
    {button:-1,buttons:0,pressure:0}));
  // Contextmenu dopo penna recente; mouse destro fuori contesto no.
  let prevented=false;
  const handled=D.contextMenu({pointerType:'mouse',button:2,buttons:2,
    clientX:600,clientY:100,preventDefault(){prevented=true}});
  ok('contextmenu senza contatto: tasto tenuto, gomma inattiva',
     handled&&prevented&&!D.barrel()&&D.barrelHeld()&&D.barrelSource()==='contextmenu');
  D.mouseButton({type:'mouseup',button:2,buttons:0,clientX:600,clientY:100,
    preventDefault(){}});
  ok('mouseup destro rilascia ripiego contextmenu',!D.barrel()&&!D.barrelHeld());
  D.setPenDebug(true);
  ok('diagnostica penna mostra eventi registrati',
     D.penDebug()&&D.debugLog().some(x=>x.includes('contextmenu'))
     &&app.el('pen-debug').hidden===false);
  D.setPenDebug(false); D.setTool('pen');
}
{
  const app=await boot(); const {D}=app;
  // Nessuna penna recente, nessun tool: tasto destro normale libero.
  let prevented=false;
  const handled=D.contextMenu({pointerType:'mouse',button:2,buttons:2,
    clientX:600,clientY:100,preventDefault(){prevented=true}});
  ok('mouse destro fuori contesto non attiva gomma né viene bloccato',
     !handled&&!prevented&&!D.barrel());
  // Fullscreen mock: entra, stato, esce.
  const doc=app.sandbox.document;
  doc.fullscreenElement=null; doc.fullscreenEnabled=true;
  doc.documentElement={requestFullscreen:async()=>{doc.fullscreenElement=doc.documentElement;}};
  doc.exitFullscreen=async()=>{doc.fullscreenElement=null;};
  ok('fullscreen entra e aggiorna pulsante',
     await app.api.ui.toggleFullscreen()
     &&app.api.ui.isFullscreen()
     &&app.el('btn-fullscreen').getAttribute('aria-pressed')==='true');
  ok('fullscreen esce e aggiorna pulsante',
     await app.api.ui.toggleFullscreen()
     &&!app.api.ui.isFullscreen()
     &&app.el('btn-fullscreen').getAttribute('aria-pressed')==='false');
  doc.documentElement={requestFullscreen:async()=>{throw new Error('negato')}};
  ok('fullscreen negato: false onesto, stato coerente',
     !(await app.api.ui.toggleFullscreen())
     &&app.el('btn-fullscreen').getAttribute('aria-pressed')==='false');
}

console.log(fail?`\nFAIL ${fail}/${total}`:`\nALL PASS (${total})`);
process.exit(fail?1:0);
