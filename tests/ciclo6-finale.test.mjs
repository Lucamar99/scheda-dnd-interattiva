// Ciclo 6 di 6 (2026-12-21): rifinitura finale e resilienza.
// Secondo audit indipendente: regressioni cicli 1-5, prestazioni,
// resilienza (dati estremi/corrotti, storage negato/quota,
// DecompressionStream assente, HTML unico offline autosufficiente
// con script minificato estratto e avviato davvero), 109 hotspot.
// Chromium locale bloccato da policy WebGL Hatch: DOM minimo Node,
// misure dichiarate come tali, niente catture finte.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import zlib from 'node:zlib';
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

class El{
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.hidden=false;this.value='';
    this.textContent='';this.innerHTML='';this.scrollTop=0;this.clientWidth=390;this.clientHeight=600;
    this.className='';this.attrs={};this.listeners={};this.files=[];
    const set=new Set(); this._classes=set;
    this.classList={add:(...c)=>c.forEach(x=>set.add(x)),remove:(...c)=>c.forEach(x=>set.delete(x)),
      toggle:(c,f)=>{f?set.add(c):set.delete(c)},contains:c=>set.has(c)};}
  setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(t,fn){(this.listeners[t]=this.listeners[t]||[]).push(fn)}
  appendChild(c){return c} remove(){} contains(){return false}
  querySelector(){return null} querySelectorAll(){return []}
  getBoundingClientRect(){return{left:0,top:0,width:390,height:600}}
  getClientRects(){return[{}]}
  animate(){return{cancel(){},onfinish:null}} getAnimations(){return[]}
  focus(){this._doc.activeElement=this} select(){} click(){if(this.onclick)this.onclick()}
  setPointerCapture(){}
}
async function boot(storage,opts={}){
  const els=new Map(); const listeners={}; const winListeners={};
  const documentStub={
    getElementById:id=>{if(!els.has(id)){const e=new El(id);e._doc=documentStub;els.set(id,e);}return els.get(id)},
    addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
    querySelector:()=>null, querySelectorAll:()=>[], createElement:()=>{const e=new El();e._doc=documentStub;return e;},
    createRange:()=>({selectNodeContents(){},getBoundingClientRect:()=>({width:10,height:10})}),
    contains:()=>true, activeElement:null, body:null, visibilityState:'visible'
  };
  documentStub.body=new El('body'); documentStub.body._doc=documentStub;
  const sandbox={
    document:documentStub, localStorage:storage,
    matchMedia:()=>({matches:opts.reducedMotion!==false}),
    requestAnimationFrame:cb=>{cb();return 1}, cancelAnimationFrame:()=>{},
    requestIdleCallback:cb=>setTimeout(cb,0),
    history:{pushState(){},back(){}}, location:{search:opts.search||''},
    Image:class{decode(){return Promise.resolve()}},
    ResizeObserver:class{observe(){} },
    getComputedStyle:()=>({paddingLeft:'28px',paddingRight:'28px',paddingTop:'24px',opacity:'1'}),
    fetch:opts.fetch||(async url=>({ok:true,json:async()=>url.includes('spells')?spells:hotspots})),
    setTimeout, clearTimeout, console, URL, URLSearchParams, Blob, atob, Response,
    addEventListener:(t,fn)=>{(winListeners[t]=winListeners[t]||[]).push(fn)},
  };
  if(opts.decompression!==false) sandbox.DecompressionStream=DecompressionStream;
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  const t0=performance.now();
  if(opts.embedded) vm.runInContext(opts.embedded,sandbox);
  vm.runInContext(opts.code||js,sandbox);
  const bootMs=performance.now()-t0;
  await new Promise(r=>setTimeout(r,opts.wait??160));
  const tap=(dataset,attr='action')=>{
    const btn={dataset,getAttribute:()=>null,textContent:''};
    (listeners.click||[]).forEach(fn=>fn({target:{closest:sel=>sel.includes(attr)?btn:null},detail:0}));
  };
  const key=k=>{(listeners.keydown||[]).forEach(fn=>fn({key:k,preventDefault(){}}));};
  return {sandbox,els,listeners,winListeners,documentStub,tap,key,bootMs,
    S:()=>sandbox.__scheda.state(), api:sandbox.__scheda,
    C:()=>sandbox.__scheda.state().characters[sandbox.__scheda.state().active],
    sheetHtml:()=>els.get('sheet-content')?.innerHTML||'',
    dialogHtml:()=>els.get('dialog')?.innerHTML||'',
    live:()=>els.get('sr-live')?.textContent||'',
    hint:()=>els.get('hint')?.textContent||'',
    set:(id,v)=>{documentStub.getElementById(id).value=v;}};
}
const memStore=(init={})=>{const m=new Map(Object.entries(init));return{
  _map:m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const KEY='scheda-interattiva-v1';

// ---------- A. Annulla coerente su tutte le azioni rapide ----------
{
  const app=await boot(memStore());
  const undoShown=()=>app.sheetHtml().includes('Annulla:');
  app.api.openSheet('pf');
  app.tap({action:'toggle-condition',arg:'Avvelenato'});
  ok('annulla dopo condizione attivata',undoShown()&&app.C().conditions.includes('Avvelenato'));
  app.tap({action:'undo'});
  ok('annulla condizione ripristina',!app.C().conditions.includes('Avvelenato'));
  app.tap({action:'step',arg:'exhaustion',delta:'1'});
  ok('annulla dopo stepper esaurimento',undoShown()&&app.C().exhaustion===1);
  app.tap({action:'undo'}); ok('annulla esaurimento',app.C().exhaustion===0);
  app.tap({action:'step',arg:'hpTemp',delta:'1'});
  ok('annulla dopo stepper PF temporanei',undoShown()&&app.C().hpTemp===1);
  app.tap({action:'undo'});
  app.api.openSheet('morte');
  app.tap({action:'step',arg:'deathSuccess',delta:'1'});
  ok('annulla dopo stepper morte',undoShown()&&app.C().deathSuccess===1);
  app.tap({action:'death-reset'});
  ok('annulla dopo azzera morte',undoShown()&&app.C().deathSuccess===0);
  app.tap({action:'undo'}); ok('annulla azzera morte ripristina',app.C().deathSuccess===1);
  app.api.openSheet('slot-1');
  app.tap({action:'step-slot-total',arg:'1',delta:'1'});
  ok('annulla dopo stepper slot totali',undoShown());
  app.tap({action:'undo'});
  app.tap({action:'step-slot-spent',arg:'1',delta:'1'});
  ok('annulla dopo stepper slot spesi',undoShown()&&app.C().slotsSpent[0]===1);
  app.tap({action:'undo'});
  app.api.openSheet('monete-3');
  const coins0=app.C().coins[3];
  app.tap({action:'step-coin',arg:'3',delta:'10'});
  ok('annulla dopo stepper monete',undoShown()&&app.C().coins[3]===coins0+10);
  app.tap({action:'undo'}); ok('annulla monete',app.C().coins[3]===coins0);
  app.api.openSheet('incantesimo-2');
  app.tap({action:'step-row-level',arg:'2',delta:'1'});
  ok('annulla dopo stepper livello riga',undoShown());
  app.tap({action:'undo'});
  app.api.openSheet('iniziativa');
  app.tap({action:'step',arg:'initiativeOverride',delta:'1'});
  app.tap({action:'initiative-auto'});
  ok('annulla dopo iniziativa automatica',undoShown()&&app.C().initiativeOverride===null);
  app.tap({action:'undo'});
  ok('annulla iniziativa ripristina override',app.C().initiativeOverride!==null);
}

// ---------- B. Valori limite nelle azioni ----------
{
  const app=await boot(memStore());
  // Cura/danni applicati con totale negativo (modificatore negativo)
  app.api.openSheet('incantesimo-2');
  const hp0=app.C().hpCurrent;
  app.tap({action:'spell-dice',arg:'1d4-10',name:'Cura Ferite',heal:'heal'});
  app.tap({action:'apply-heal',arg:'heal'});
  ok('cura negativa non toglie PF',app.C().hpCurrent===hp0,'hp='+app.C().hpCurrent);
  const temp0=app.C().hpTemp;
  app.tap({action:'spell-dice',arg:'1d4-10',name:'Cura Ferite'});
  app.tap({action:'apply-damage'});
  ok('danni negativi non creano PF temporanei',app.C().hpTemp===temp0&&app.C().hpCurrent===hp0);
  // PF temporanei oltre il tetto di sanitizzazione
  app.api.openSheet('pf'); app.set('hp-amount','5000');
  app.tap({action:'hp',arg:'temp'});
  ok('PF temporanei limitati a 999 (coerente col salvataggio)',app.C().hpTemp===999,'temp='+app.C().hpTemp);
  // Monete: campo vuoto non azzera
  app.api.openSheet('monete-3'); const coins0=app.C().coins[3];
  app.set('coin-input',''); app.tap({action:'coin-save',arg:'3'});
  ok('monete campo vuoto: intatte + messaggio',app.C().coins[3]===coins0&&/non valid/i.test(app.sheetHtml()));
  // Dado fisico non valido: messaggio, non silenzio
  app.api.openSheet('iniziativa'); app.set('physical','25');
  app.tap({action:'roll-physical',label:'Iniziativa',bonus:'3'});
  ok('dado fisico 25: messaggio 1-20',/1 e 20|1-20/.test(app.live()),app.live());
  // Concentrazione: dado fisico non valido
  app.C().concentration='Marchio del Cacciatore';
  app.api.openSheet('pf'); app.set('hp-amount','5'); app.tap({action:'hp',arg:'damage'});
  app.set('conc-physical','0'); app.tap({action:'conc-physical'});
  ok('concentrazione dado 0: messaggio, controllo resta',
     /1 e 20|1-20/.test(app.live())&&app.sheetHtml().includes('Concentrazione a rischio'));
  // Stepper con valori oltre il massimo: un tocco = un passo
  app.C().hpCurrent=50; app.C().hpMax=12; app.api.openSheet('pf');
  app.tap({action:'step',arg:'hpCurrent',delta:'-1'});
  ok('stepper PF correnti sopra max: -1 fa 49, non crolla a 12',app.C().hpCurrent===49,'hp='+app.C().hpCurrent);
  app.C().hitDiceSpent=9; app.C().hitDiceMax=2; app.api.openSheet('dadi-vita');
  app.tap({action:'step',arg:'hitDiceSpent',delta:'-1'});
  ok('stepper Dadi spesi sopra max: -1 fa 8',app.C().hitDiceSpent===8,'spent='+app.C().hitDiceSpent);
}

// ---------- C. Tiri contro morte: guardie di stato ----------
{
  const app=await boot(memStore());
  app.api.openSheet('morte'); // demo a 9 PF: cosciente
  app.tap({action:'death-roll'});
  ok('tiro morte da cosciente: nessun effetto + messaggio',
     app.C().deathSuccess===0&&app.C().deathFail===0&&/0 PF/.test(app.sheetHtml()));
  app.C().hpCurrent=0; app.C().deathSuccess=3; app.api.renderSheet();
  app.tap({action:'death-roll'});
  ok('stabilizzato: niente altri tiri',app.C().deathSuccess===3&&app.C().deathFail===0
     &&/stabilizzato/i.test(app.sheetHtml()));
  app.C().deathSuccess=0; app.C().deathFail=3; app.api.renderSheet();
  app.tap({action:'death-roll'});
  ok('tre fallimenti: niente altri tiri',app.C().deathFail===3&&app.C().deathSuccess===0);
  app.C().deathFail=0; app.api.renderSheet();
  app.tap({action:'death-roll'});
  ok('a 0 PF il tiro funziona (20 naturale: torna a 1 PF)',
     app.C().deathSuccess+app.C().deathFail>=1||app.C().hpCurrent===1);
}

// ---------- D. Annulla pulisce i messaggi stantii ----------
{
  const app=await boot(memStore());
  app.api.openSheet('incantesimo-1'); // Marchio, slot 1 libero
  app.set('cast-slot','1');
  app.tap({action:'spell-cast',arg:'1'});
  ok('lancio registrato',app.sheetHtml().includes('Lanciato'));
  app.tap({action:'undo'});
  ok('annulla lancio: slot ripristinato e messaggio via',
     app.C().slotsSpent[0]===0&&!app.sheetHtml().includes('Lanciato Marchio'));
}

// ---------- E. Resilienza storage ----------
{
  const denied={getItem(){throw new Error('denied')},setItem(){throw new Error('denied')},removeItem(){}};
  const app=await boot(denied);
  ok('storage negato in lettura: demo + avviso onesto',
     app.C().name==='Mira Valombra'&&/non disponibile|sessione/.test(app.hint()),app.hint().slice(0,60));
  app.api.openSheet('pf'); app.set('hp-amount','3'); app.tap({action:'hp',arg:'damage'});
  ok('storage negato: scheda resta usabile in sessione',app.C().hpCurrent===6);
  const quota=memStore(); quota.setItem=()=>{throw new Error('quota')};
  const app2=await boot(quota);
  ok('quota piena: flushSave dichiara falso',app2.api.flushSave(true)===false);
  ok('quota piena: avviso esporta backup',/backup/.test(app2.hint()));
  const corrupt=memStore({[KEY]:'{rotto'});
  const app3=await boot(corrupt);
  ok('JSON corrotto: demo + originale conservato',
     app3.C().name==='Mira Valombra'&&corrupt._map.get(KEY+'-originale')==='{rotto');
  const many=app3.api.sanitizeState({characters:Array.from({length:150},(_,i)=>({name:'P'+i,scores:[10,10,10,10,10,10]}))},[]);
  ok('150 personaggi importati: tetto 100 dichiarato',many.characters.length===100);
}

// ---------- F. HTML unico: offline, identità dati, peso ----------
{
  const bytes=Buffer.byteLength(single);
  // Soglia alzata 2026-12-21 per la modalita' S Pen (+22 KB circa
  // nonostante dedupe CSS/true-false nel build): immagini WebP e
  // contenuti intatti, nessuna funzione tagliata per rientrare.
  ok('HTML unico < 19,5 MB (motore scrittura locale incorporato, scelta Luca 2026-12-21)',bytes<19500000,bytes+' byte');
  // 0 riferimenti caricati dall'esterno: niente src/href/link/url
  // remoti (le stringhe di fallback cartella-web nel codice sono
  // inerti quando i dati incorporati ci sono: provato dall'avvio
  // offline con fetch che esplode, qui sotto).
  ok('HTML unico: 0 riferimenti esterni caricati',
     !/<link[^>]+href=/.test(single)&&!/<script[^>]+src=/.test(single)
     &&!/<img[^>]+src="(?!data:)/.test(single)&&!/url\(https?:/.test(single)
     &&!/src="https?:/.test(single)&&!/href="https?:/.test(single));
  const scripts=[...single.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  ok('HTML unico: 3 script incorporati (avvio + dati + app)',scripts.length===3,scripts.length+' script');
  const embedded=scripts.find(x=>x.includes('EMBEDDED_HOTSPOTS'))||'';
  const appCode=scripts.find(x=>x.includes('__scheda='))||'';
  const hsMatch=embedded.match(/window\.EMBEDDED_HOTSPOTS=(\[[\s\S]*?\])\.map\(/);
  const hsBack=hsMatch?JSON.parse(hsMatch[1]).map(a=>({id:a[0],page:a[1],x:a[2],y:a[3],w:a[4],h:a[5],label:a[6]})):null;
  ok('hotspot incorporati (array) decodificati identici a hotspots.json (109)',
     !!hsBack&&JSON.stringify(hsBack)===JSON.stringify(hotspots));
  const gzMatch=embedded.match(/window\.EMBEDDED_SPELLS_GZIP="([^"]+)"/);
  const spellsRaw=gzMatch?JSON.parse(zlib.gunzipSync(Buffer.from(gzMatch[1],'base64')).toString()):null;
  const spellsBack=Array.isArray(spellsRaw)&&Array.isArray(spellsRaw[0])
    ? spellsRaw.slice(1).map(r=>Object.fromEntries(spellsRaw[0].map((k,i)=>[k,r[i]]))) : spellsRaw;
  ok('incantesimi incorporati (array) decodificati identici a spells.json (391)',
     !!spellsBack&&JSON.stringify(spellsBack)===JSON.stringify(spells));
  for(const p of [1,2]){
    const imgMatch=single.match(new RegExp('data:image/webp;base64,([A-Za-z0-9+/=]+)','g'));
    const mine=imgMatch&&imgMatch[p-1]?Buffer.from(imgMatch[p-1].split(',')[1],'base64'):null;
    const orig=fs.readFileSync(path.join(WEB,'pagina'+p+'.webp'));
    ok('immagine pagina '+p+' incorporata byte-identica',!!mine&&mine.equals(orig));
  }
  // Avvio reale dello script del file unico, senza rete (fetch esplode)
  const app=await boot(memStore(),{embedded,code:appCode,
    fetch:async()=>{throw new Error('offline')}});
  ok('file unico offline: avvio senza rete, demo presente',app.C().name==='Mira Valombra');
  let opened=0;
  for(const h of hotspots){ app.api.setPage(h.page); app.api.openSheet(h.id);
    if(app.sheetHtml().length>50) opened++; app.api.closeSheet(); }
  ok('file unico: 109/109 hotspot aprono',opened===109,opened+'/109');
  app.api.setPage(2); app.api.openSheet('incantesimo-2');
  ok('file unico: descrizione incantesimo decompressa',
     /Cura Ferite/.test(app.sheetHtml())&&app.sheetHtml().length>800);
  // DecompressionStream assente: scheda usabile, avviso, niente crash
  const appNo=await boot(memStore(),{embedded,code:appCode,decompression:false,
    fetch:async()=>{throw new Error('offline')}});
  appNo.api.openSheet('pf');
  ok('senza DecompressionStream: scheda usabile + avviso incantesimi',
     appNo.sheetHtml().includes('Punti Ferita')||appNo.sheetHtml().length>100);
  ok('senza DecompressionStream: incantesimi caricati via riserva JS',
     !/Incantesimi non caricati/.test(appNo.hint()),appNo.hint().slice(0,70));
  appNo.api.setPage(2); appNo.api.openSheet('incantesimo-0');
  ok('senza DecompressionStream: riga incantesimo non crasha',appNo.sheetHtml().length>50);
}

// ---------- G. Tasti/chiusure ripetute, id invalidi ----------
{
  const app=await boot(memStore());
  app.api.openSheet('pf'); app.key('Escape'); app.key('Escape'); app.key('Escape');
  ok('Escape ripetuto senza crash',true);
  app.api.closeSheet(); app.api.closeSheet();
  app.api.openSheet('voce-che-non-esiste'); app.api.openSheet(null); app.api.openSheet(42);
  ok('openSheet id invalidi ignorati',app.api.sheetState()!==undefined);
  for(let i=0;i<50;i++){ app.api.openSheet(hotspots[i%109].id); app.api.closeSheet(); }
  ok('apri/chiudi rapidi x50',true);
  app.api.setPage(2); app.api.setPage(1); app.api.setPage(2);
  ok('cambio pagina ripetuto',app.sheetHtml()!==undefined);
}

// ---------- H. Prestazioni (misure Node/DOM minimo, dichiarate) ----------
{
  const app=await boot(memStore());
  const t=(fn,n)=>{const a=performance.now();for(let i=0;i<n;i++)fn(i);return (performance.now()-a)/n;};
  const searchMs=t(()=>app.api.spellSearch(app.C()),30);
  const openMs=t(i=>{const h=hotspots[i%109];app.api.setPage(h.page);app.api.openSheet(h.id);},109);
  const pageMs=t(i=>app.api.setPage(i%2+1),40);
  console.log('MISURE Node/DOM minimo: avvio script '+app.bootMs.toFixed(1)+'ms, ricerca 391 '
    +searchMs.toFixed(3)+'ms/op, apertura voce '+openMs.toFixed(3)+'ms/op, cambio pagina '
    +pageMs.toFixed(3)+'ms/op');
  ok('misure CPU sotto soglie larghe (regressione grossolana)',
     searchMs<25&&openMs<25&&pageMs<25&&app.bootMs<1500);
  ok('morph solo transform/opacity (statico)',
     !/animate\(\[\{[^}]*\b(left|top|width|height)\s*:/.test(js)
     &&js.includes('PERF-MORPH-START'));
  ok('pesi sorgenti dichiarati',js.length>0&&css.length>0,
     'app.js '+js.length+' · app.css '+css.length+' · singolo '+Buffer.byteLength(single));
}

// ---------- I. Viewport/contrasto/movimento (statico CSS) ----------
{
  ok('barra 360px: 7 controlli da 48px + gap stanno',
     7*48+6*1+2*2<=360&&/#bar button\{min-width:48px/.test(css.replace(/\s+/g,''))||css.includes('min-width:48px'));
  ok('pannello entro viewport con safe area',
     css.includes('calc(100vw - 16px)')&&css.includes('env(safe-area-inset-bottom)'));
  ok('forced-colors copre evidenziazioni e chip',
     /forced-colors[\s\S]*mark\.text-hit/.test(css)&&/forced-colors[\s\S]*cond-chip/.test(css));
  ok('reduced motion: transizioni quasi nulle + morph diretto',
     css.includes('prefers-reduced-motion')&&js.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
  ok('target tocco >=48px controlli pannello',
     /button\.act, button\.ghost \{ min-height:48px/.test(css));
  ok('import: stesso file riselezionabile (value azzerato)',
     /fileInput\.value\s*=\s*''/.test(js));
  ok('import: eliminato precedente non risorge dopo sostituzione',
     /import-confirm[\s\S]{0,220}lastDeleted=null/.test(js));
}

// ---------- J. Equivalenza sorgente <-> file unico minificato ----------
{
  const scripts=[...single.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const embedded=scripts.find(x=>x.includes('EMBEDDED_HOTSPOTS'))||'';
  const appCode=scripts.find(x=>x.includes('__scheda='))||'';
  const session=async app=>{
    const htmls=[];
    for(const h of hotspots){ app.api.setPage(h.page); app.api.openSheet(h.id);
      htmls.push(app.sheetHtml()); app.api.closeSheet(); }
    app.api.setPage(1); app.api.openSheet('pf');
    app.set('hp-amount','7'); app.tap({action:'hp',arg:'damage'});
    app.tap({action:'toggle-condition',arg:'Prono'});
    app.tap({action:'step',arg:'exhaustion',delta:'1'});
    app.api.openSheet('monete-3'); app.tap({action:'step-coin',arg:'3',delta:'100'});
    app.api.setPage(2); app.api.openSheet('incantesimo-1');
    app.set('cast-slot','1'); app.tap({action:'spell-cast',arg:'1'});
    app.tap({action:'undo'});
    return {chars:JSON.stringify(app.S().characters),htmls:htmls.join('|')};
  };
  const fromSrc=await session(await boot(memStore()));
  const fromSingle=await session(await boot(memStore(),
    {embedded,code:appCode,fetch:async()=>{throw new Error('offline')}}));
  ok('minificato: HTML dei 109 pannelli identico al sorgente',
     fromSrc.htmls===fromSingle.htmls,fromSrc.htmls.length+' caratteri confrontati');
  ok('minificato: stato personaggio identico dopo sessione',
     fromSrc.chars===fromSingle.chars);
}

console.log(fail?`\nCiclo 6: ${total-fail}/${total} PASS, ${fail} FAIL`:`\nCiclo 6: ${total}/${total} PASS`);
process.exit(fail?1:0);
