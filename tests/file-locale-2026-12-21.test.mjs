// File unico aperto da locale (2026-12-21): Luca «aprendo dal
// file html non funziona proprio niente», poi su tablet Chrome
// content:// Download: «Cannot set properties of null
// (setting 'onclick')». Causa: #sheet-close-bottom stava DOPO
// <script src=app.js>, quindi al parsing sincrono non esisteva
// ancora; i mock con getElementById auto-creante lo mascheravano.
// Ora il DOM di prova e' seminato SOLO con gli id presenti nel
// file unico prima dello script app (ordine di parsing reale),
// getElementById restituisce null per il resto finche' innerHTML
// non crea davvero l'elemento, location content://, viewport
// tablet landscape, fetch che esplode, localStorage negato e
// DecompressionStream assente.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import zlib from 'node:zlib'; import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const singlePath=path.join(WEB,'scheda-interattiva.html');
const single=fs.readFileSync(singlePath,'utf8');
const spells=JSON.parse(fs.readFileSync(path.join(WEB,'spells.json'),'utf8'));
let fail=0,total=0;
const ok=(n,c,x='')=>{total++;console.log((c?'PASS ':'FAIL ')+n+(x?' '+x:''));if(!c)fail++;};

const scripts=[...single.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const bootCode=scripts.find(x=>x.includes('__schedaBootError'))||'';
const embedded=scripts.find(x=>x.includes('EMBEDDED_HOTSPOTS'))||'';
const appCode=scripts.find(x=>x.includes('__scheda='))||'';

// ---------- A. Senza JavaScript: mai schermo morto ----------
{
  ok('statico: pagina 1 gia\' nell\'HTML (data URI, byte identici)',
     (()=>{const m=single.match(/<img id="sheet-img" src="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
       return !!m&&Buffer.from(m[1],'base64')
         .equals(fs.readFileSync(path.join(WEB,'pagina1.webp')));})());
  ok('statico: istruzioni anteprima senza JS + Apri con Chrome/Samsung',
     single.includes('anteprima senza JavaScript')
     &&single.includes('Apri con')&&single.includes('Samsung Internet')
     &&single.includes('Archivio / Download'));
  ok('statico: noscript esplicito',/<noscript>[\s\S]*JavaScript è disattivato/.test(single));
  ok('statico: rete di sicurezza ES5 prima dell\'app',
     !!bootCode&&single.indexOf('__schedaBootError')<single.indexOf('EMBEDDED_HOTSPOTS')
     &&!/=>|\?\.|\?\?|const |let /.test(bootCode));
  ok('statico: nessun riferimento esterno (file/content URI autonomo)',
     !/<link[^>]+href=/.test(single)&&!/<script[^>]+src=/.test(single)
     &&!/<img[^>]+src="(?!data:)/.test(single)
     &&!/src="https?:/.test(single)&&!/href="https?:/.test(single));
  const appScriptAt=single.indexOf('__scheda=');
  ok('regressione onclick: sheet-close-bottom e sr-live PRIMA dello script app',
     single.indexOf('id="sheet-close-bottom"')>0
     &&single.indexOf('id="sheet-close-bottom"')<appScriptAt
     &&single.indexOf('id="sr-live"')>0
     &&single.indexOf('id="sr-live"')<appScriptAt);
  const indexHtml=fs.readFileSync(path.join(WEB,'index.html'),'utf8');
  ok('regressione onclick: anche index.html li ha prima di app.js',
     indexHtml.indexOf('id="sheet-close-bottom"')<indexHtml.indexOf('<script src="app.js">')
     &&indexHtml.indexOf('id="sr-live"')<indexHtml.indexOf('<script src="app.js">'));
  ok('statico: file integro, chiusura html presente',
     single.trimEnd().endsWith('</html>')&&Buffer.byteLength(single)>1000000,
     Buffer.byteLength(single)+' byte');
}

// ---------- B. Decoder gzip di riserva contro zlib ----------
class El{
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.hidden=false;
    this.value='';this.textContent='';this._innerHTML='';this.scrollTop=0;
    this.clientWidth=1280;this.clientHeight=800;this.className='';
    this.attrs={};this.listeners={};this.files=[];this.removed=false;
    this.src='data:image/webp;base64,AAAA';
    const set=new Set(); this._classes=set;
    this.classList={add:(...c)=>c.forEach(x=>set.add(x)),
      remove:(...c)=>c.forEach(x=>set.delete(x)),
      toggle:(c,f)=>{f?set.add(c):set.delete(c)},contains:c=>set.has(c)};}
  get innerHTML(){return this._innerHTML}
  set innerHTML(v){this._innerHTML=String(v??'');
    // Come un DOM vero: gli id creati via innerHTML esistono dopo.
    if(this._doc) for(const m of this._innerHTML.matchAll(/ id="([^"]+)"/g))
      this._doc._register(m[1]);}
  setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(t,fn){(this.listeners[t]=this.listeners[t]||[]).push(fn)}
  appendChild(c){return c} remove(){this.removed=true} contains(){return false}
  querySelector(){return null} querySelectorAll(){return []}
  getBoundingClientRect(){return{left:0,top:0,width:1280,height:800}}
  getClientRects(){return[{}]}
  animate(){return{cancel(){},onfinish:null}} getAnimations(){return[]}
  focus(){if(this._doc)this._doc.activeElement=this} select(){}
  click(){if(this.onclick)this.onclick()} setPointerCapture(){}
}
async function bootFile(opts={}){
  const els=new Map(); const listeners={}; const winListeners={};
  // DOM reale a meta' parsing: esistono solo gli id gia' letti dal
  // parser prima dello script app. Niente auto-creazione: un id
  // dopo lo script (il bug sheet-close-bottom) torna null.
  const appScriptAt=single.indexOf('__scheda=');
  const parsedIds=[...single.slice(0,appScriptAt).matchAll(/ id="([^"]+)"/g)]
    .map(m=>m[1]);
  const documentStub={
    _register:id=>{if(!els.has(id)){const e=new El(id);e._doc=documentStub;els.set(id,e);}return els.get(id)},
    getElementById:id=>els.get(id)??null,
    addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
    querySelector:()=>null,querySelectorAll:()=>[],
    createElement:()=>{const e=new El();e._doc=documentStub;return e;},
    createRange:()=>({selectNodeContents(){},getBoundingClientRect:()=>({width:10,height:10})}),
    contains:()=>true,activeElement:null,body:null,visibilityState:'visible'};
  documentStub.body=new El('body'); documentStub.body._doc=documentStub;
  for(const id of parsedIds) if(!(opts.omitIds||[]).includes(id))
    documentStub._register(id);
  // Attributi reali del markup statico: hidden iniziale degli overlay.
  for(const m of single.slice(0,appScriptAt)
      .matchAll(/<[^>]* id="([^"]+)"[^>]*>/g)){
    const el=els.get(m[1]);
    if(el) el.hidden=/\shidden(?=[\s>])/.test(m[0]);
  }
  // sheet-img statico: src data URI gia' nel file unico.
  const imgSrc=single.match(/<img id="sheet-img" src="([^"]+)"/);
  if(imgSrc&&els.get('sheet-img')) els.get('sheet-img').src=imgSrc[1];
  const denied={getItem(){throw new Error('SecurityError: storage negato')},
    setItem(){throw new Error('SecurityError: storage negato')},
    removeItem(){throw new Error('SecurityError: storage negato')}};
  const store=new Map();
  const sandbox={document:documentStub,
    localStorage:opts.storageDenied?denied
      :{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),
        removeItem:k=>store.delete(k)},
    matchMedia:()=>({matches:true}),
    requestAnimationFrame:cb=>{cb();return 1},cancelAnimationFrame:()=>{},
    requestIdleCallback:cb=>setTimeout(cb,0),
    history:{pushState(){},back(){}},
    location:{search:'',protocol:'content:',
      href:'content://media/external/downloads/1000059784'},
    Image:class{decode(){return Promise.resolve()}},
    ResizeObserver:class{observe(){}},
    getComputedStyle:()=>({paddingLeft:'28px',paddingRight:'28px',paddingTop:'24px',opacity:'1'}),
    fetch:async()=>{throw new Error('rete assente (file locale)')},
    setTimeout,clearTimeout,console,URL,URLSearchParams,Blob,atob,Response,
    TextDecoder,
    addEventListener:(t,fn)=>{(winListeners[t]=winListeners[t]||[]).push(fn)},
    removeEventListener:()=>{}};
  if(opts.decompression) sandbox.DecompressionStream=DecompressionStream;
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  vm.runInContext(bootCode,sandbox);
  vm.runInContext(embedded,sandbox);
  vm.runInContext(appCode,sandbox);
  await new Promise(r=>setTimeout(r,250));
  const tap=(dataset,attr='action')=>{
    const btn={dataset,getAttribute:()=>null,textContent:''};
    (listeners.click||[]).forEach(fn=>fn(
      {target:{closest:sel=>sel.includes(attr)?btn:null},detail:0}));};
  return {sandbox,els,listeners,tap,api:sandbox.__scheda,store,
    C:()=>sandbox.__scheda.state().characters[sandbox.__scheda.state().active],
    sheetHtml:()=>els.get('sheet-content')?.innerHTML||'',
    hint:()=>els.get('hint')?.textContent||'',
    set:(id,v)=>{documentStub._register(id).value=v;}};
}
{
  const app=await bootFile();
  const cases=[Buffer.from(''),Buffer.from('a'),
    Buffer.from('Cura Ferite città dell\'aquila '.repeat(500),'utf8'),
    Buffer.from(Array.from({length:70000},(_,i)=>(i*37)%251))];
  let all=true;
  for(const data of cases){
    const gz=zlib.gzipSync(data,{level:9});
    const back=Buffer.from(app.api.inflateGzipBytes(new Uint8Array(gz)));
    if(!back.equals(data)) all=false;
  }
  ok('riserva gzip: vuoto/testo accenti/dati 70KB identici a zlib',all);
  const stored=zlib.gzipSync(Buffer.from('x'.repeat(1000)),{level:0});
  ok('riserva gzip: blocco stored',Buffer.from(
    app.api.inflateGzipBytes(new Uint8Array(stored))).length===1000);
}

// ---------- C. Avvio content:// ostile: storage negato, no rete, no DS ----------
{
  const app=await bootFile({storageDenied:true,decompression:false});
  ok('content:// ostile: scheda pronta, rete di sicurezza rimossa',
     app.sandbox.__schedaReady===true
     &&app.els.get('boot-help')?.removed===true);
  ok('content:// ostile: demo presente, avviso salvataggio onesto',
     app.C().name==='Mira Valombra'
     &&/Salvataggio nel browser non disponibile/.test(app.hint()),
     app.hint().slice(0,60));
  ok('content:// ostile: 109 hotspot incorporati',
     app.api.hotspots().length===109);
  let opened=0;
  for(const h of app.api.hotspots()){
    app.api.setPage(h.page); app.api.openSheet(h.id);
    if(app.sheetHtml().length>50) opened++;
    app.api.closeSheet();
  }
  ok('content:// ostile: 109/109 voci aprono (pagina 1 e 2)',opened===109,opened+'/109');
  app.api.setPage(1); app.api.openSheet('pf');
  const before=app.C().hpCurrent;
  app.set('hp-amount','3'); app.tap({action:'hp',arg:'damage'});
  ok('content:// ostile: PF danno applicato in sessione',
     app.C().hpCurrent===before-3,before+'->'+app.C().hpCurrent);
  await app.api.loadSpells();
  ok('content:// ostile: 391 incantesimi via riserva JS',
     app.api.spells().length===391
     &&app.api.spells().some(s=>s.name==='Cura Ferite'));
  app.api.setPage(2); app.api.openSheet('incantesimo-2');
  ok('content:// ostile: descrizione incantesimo leggibile',
     /Cura Ferite/.test(app.sheetHtml())&&app.sheetHtml().length>800);
  const pen=app.api.pen;
  const det=await pen.detectPenRecognizer();
  ok('content:// ostile: S Pen fallback senza riconoscimento browser',
     (det===null||det.available===false)&&typeof pen.openPen==='function');
}

// ---------- D. Avvio content:// normale: salvataggio locale ----------
{
  const app=await bootFile({decompression:true});
  ok('content:// normale: pronta, incantesimi nativi caricati',
     app.sandbox.__schedaReady===true&&app.api.spells().length===391);
  app.api.openSheet('pf'); app.set('hp-amount','2');
  app.tap({action:'hp',arg:'damage'});
  app.api.flushSave(true);
  const saved=JSON.parse(app.store.get('scheda-interattiva-v1')||'null');
  ok('content:// normale: personaggio salvato in localStorage',
     !!saved&&saved.characters[0].hpCurrent===app.C().hpCurrent);
}

// ---------- E. Un controllo mancante non blocca la scheda ----------
{
  const app=await bootFile({omitIds:['btn-reset','btn-highlight']});
  ok('difensivo: controlli mancanti non bloccano avvio/109 voci',
     app.sandbox.__schedaReady===true&&app.api.hotspots().length===109
     &&app.els.get('boot-help')?.removed===true);
  const warn=String(app.sandbox.__schedaBootWarnings||'');
  ok('difensivo: avviso nomina elemento e fase, non nascosto',
     warn.includes('btn-reset')&&warn.includes('btn-highlight')
     &&/controlli/.test(warn),warn.slice(0,120));
  app.api.setPage(2); app.api.openSheet('incantesimo-2'); app.api.closeSheet();
  ok('difensivo: pagina 2 e chiusura finestrella funzionano',
     app.sheetHtml().length>0);
}

// ---------- G. Overlay vuoto dopo init (screenshot barra bianca) ----------
// Luca, Chrome tablet content://: Pagina 1 visibile ma oscurata,
// barra bianca vuota centrale ~560x40px, niente si tocca. E' #dialog
// vuoto in #dialog-backdrop: il CSS autore `#dialog-backdrop{
// display:flex}` vince sulla regola UA `[hidden]{display:none}`,
// quindi l'attributo hidden NON nascondeva il backdrop. Qui si
// calcola la cascata display reale dal CSS del file unico per ogni
// overlay con hidden: il vincitore deve essere display:none.
{
  const style=(single.match(/<style>([\s\S]*?)<\/style>/)||[])[1]||'';
  const rules=[];
  for(const m of style.matchAll(/([^{}@]+)\{([^{}]*)\}/g)){
    const decls=m[2].split(';').map(s=>s.trim()).filter(Boolean);
    const disp=decls.filter(d=>/^display\s*:/.test(d)).pop();
    if(!disp) continue;
    const value=disp.replace(/^display\s*:\s*/,'').replace(/!important\s*$/,'').trim();
    const important=/!important\s*$/.test(disp);
    for(const sel of m[1].split(',').map(s=>s.trim()))
      rules.push({sel,value,important,order:rules.length});
  }
  const spec=sel=>[(sel.match(/#/g)||[]).length,
    (sel.match(/\[|\./g)||[]).length,0];
  const displayWhenHidden=id=>{
    const matching=rules.filter(r=>r.sel==='#'+id||r.sel==='#'+id+'[hidden]'
      ||r.sel==='[hidden]');
    if(!matching.length) return 'none'; // regola UA [hidden]
    matching.sort((a,b)=>(a.important-b.important)
      ||(spec(a.sel)[0]-spec(b.sel)[0])||(spec(a.sel)[1]-spec(b.sel)[1])
      ||(a.order-b.order));
    return matching[matching.length-1].value;
  };
  const overlays=['sheet-backdrop','bottom-sheet','dialog-backdrop',
    'pen-backdrop','sheet-close-bottom','boot-error'];
  for(const id of overlays)
    ok('overlay hidden davvero nascosto (cascata CSS): #'+id,
       displayWhenHidden(id)==='none',displayWhenHidden(id));
  ok('geometria screenshot: #dialog vuoto = barra 560px, padding 18px',
     /#dialog\{[^}]*width:min\(560px,100%\)/.test(style.replace(/\s+/g,''))
     ||/#dialog\s*\{[^}]*width:\s*min\(560px,\s*100%\)/.test(style));
  ok('hint/toast non intercetta tocchi (pointer-events:none)',
     /#hint\{[^}]*pointer-events:none/.test(style.replace(/\s+/g,'')));
  const app=await bootFile({storageDenied:true,decompression:false});
  const closed=()=>['sheet-backdrop','bottom-sheet','dialog-backdrop',
    'pen-backdrop','sheet-close-bottom']
    .every(id=>app.els.get(id)?.hidden===true);
  ok('dopo init: nessun overlay attivo, boot-help rimosso, dialog vuoto',
     app.sandbox.__schedaReady===true&&closed()
     &&app.els.get('boot-help')?.removed===true
     &&(app.els.get('dialog')?.innerHTML||'')==='');
  app.api.setPage(1); app.api.openSheet('pf');
  const pfOpen=app.els.get('sheet-backdrop')?.hidden===false
    &&app.els.get('bottom-sheet')?.hidden===false;
  app.api.closeSheet();
  await new Promise(r=>setTimeout(r,700)); // morph chiusura ~360ms
  ok('finestrella PF apre e chiude: backdrop torna inattivo',
     pfOpen&&closed());
  app.els.get('btn-menu')?.click();
  const dialogOpen=app.els.get('dialog-backdrop')?.hidden===false
    &&(app.els.get('dialog')?.innerHTML||'').length>50;
  const backdrop=app.els.get('dialog-backdrop');
  // Tocco intenzionale fuori: gesto completo iniziato sul
  // backdrop (pointerdown+pointerup+click), non un click isolato
  // (quello e' il click fantasma che non deve chiudere: vedi
  // tests/tocco-tablet-2026-12-21.test.mjs).
  const bev=(type,detail=1)=>({type,target:backdrop,detail,
    clientX:60,clientY:400,pointerId:7,pointerType:'touch'});
  (backdrop?.listeners.pointerdown||[]).forEach(fn=>fn(bev('pointerdown',0)));
  (backdrop?.listeners.pointerup||[]).forEach(fn=>fn(bev('pointerup',0)));
  (backdrop?.listeners.click||[]).forEach(fn=>fn(bev('click')));
  if(backdrop?.onclick)backdrop.onclick(bev('click'));
  ok('dialog menu apre, tocco fuori chiude e svuota (niente barra vuota)',
     dialogOpen&&closed()
     &&(app.els.get('dialog')?.innerHTML||'')==='');
  app.api.setPage(2); app.api.openSheet('incantesimo-2'); app.api.closeSheet();
  await new Promise(r=>setTimeout(r,700));
  ok('pagina 2/incantesimo dopo dialog: voci cliccabili, overlay chiusi',
     app.sheetHtml().length>800&&closed());
}

// ---------- F. Browser vero da file:// se avviabile ----------
{
  const candidates=[process.env.CHROME_BIN,'/opt/meta-chromium/chrome',
    'chromium','chromium-browser','google-chrome'].filter(Boolean);
  let done=false;
  for(const bin of candidates){
    const r=spawnSync(bin,['--headless=new','--no-sandbox','--disable-gpu',
      '--virtual-time-budget=6000','--window-size=834,1112',
      '--dump-dom',pathToFileURL(singlePath).href],
      {encoding:'utf8',timeout:30000,maxBuffer:32*1024*1024});
    const dom=r.stdout||'';
    if(dom.includes('id="labels"')){
      done=true;
      ok('browser vero file://: DOM con valori e hotspot, boot-help rimosso',
         (dom.match(/class="label/g)||[]).length>50
         &&(dom.match(/data-hotspot=/g)||[]).length>=50
         &&!dom.includes('id="boot-help"'),
         (dom.match(/class="label/g)||[]).length+' label');
      break;
    }
  }
  if(!done) console.log('SKIP browser vero file://: Chromium non avviabile in questo ambiente (policy), verifiche B-D sugli script reali del file');
}

console.log(fail?`\nFile locale: ${total-fail}/${total} PASS, ${fail} FAIL`
  :`\nFile locale: ${total}/${total} PASS`);
process.exit(fail?1:0);
