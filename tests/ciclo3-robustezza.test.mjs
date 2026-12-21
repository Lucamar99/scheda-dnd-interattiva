// Ciclo 3 di 6 (2026-12-21): velocita', robustezza, QA finale primi tre.
// Vero web/app.js in contesti VM Node separati con DOM minimo e
// localStorage simulato (corrotto, pieno, negato). Chromium locale
// bloccato da policy WebGL Hatch: niente catture, misure dichiarate.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const js=fs.readFileSync(path.join(WEB,'app.js'),'utf8');
const html=fs.readFileSync(path.join(WEB,'index.html'),'utf8');
const build=fs.readFileSync(path.join(WEB,'build-single-file.py'),'utf8');
const hotspots=JSON.parse(fs.readFileSync(path.join(WEB,'hotspots.json'),'utf8'));
const spells=JSON.parse(fs.readFileSync(path.join(WEB,'spells.json'),'utf8'));
let fail=0, total=0;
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
async function boot(storage){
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
    matchMedia:()=>({matches:true}), // reduced motion: apertura diretta
    requestAnimationFrame:cb=>{cb();return 1}, cancelAnimationFrame:()=>{},
    requestIdleCallback:cb=>setTimeout(cb,0),
    history:{pushState(){},back(){}}, location:{search:''},
    Image:class{decode(){return Promise.resolve()}},
    ResizeObserver:class{observe(){}},
    getComputedStyle:()=>({paddingLeft:'28px',paddingRight:'28px',paddingTop:'24px',opacity:'1'}),
    fetch:async url=>({ok:true,json:async()=>url.includes('spells')?spells:hotspots}),
    setTimeout, clearTimeout, console, URL, URLSearchParams, Blob, atob, DecompressionStream, Response,
    addEventListener:(t,fn)=>{(winListeners[t]=winListeners[t]||[]).push(fn)},
  };
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js,sandbox);
  await new Promise(r=>setTimeout(r,120));
  const tap=(dataset,attr='action')=>{
    const btn={dataset,getAttribute:()=>null,textContent:''};
    (listeners.click||[]).forEach(fn=>fn({target:{closest:sel=>sel.includes(attr)?btn:null},detail:0}));
  };
  return {sandbox,els,listeners,winListeners,documentStub,
    S:()=>sandbox.__scheda.state(), api:sandbox.__scheda, tap,
    sheetHtml:()=>els.get('sheet-content')?.innerHTML||'',
    hint:()=>els.get('hint')?.textContent||''};
}
const memStore=(init={})=>{const m=new Map(Object.entries(init));return{
  _map:m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const KEY='scheda-interattiva-v1';
const invariants=c=>c&&Array.isArray(c.scores)&&c.scores.length===6&&c.scores.every(v=>v>=1&&v<=30)
  &&c.weapons.length===6&&c.spellRows.length===30&&c.coins.length===5
  &&c.slotsTotal.length===9&&c.slotsSpent.every((v,i)=>v>=0&&v<=c.slotsTotal[i])
  &&c.exhaustion>=0&&c.exhaustion<=6&&c.spellAbility>=0&&c.spellAbility<=5
  &&c.level>=1&&c.level<=20&&Array.isArray(c.conditions)
  &&typeof c.name==='string'&&typeof c.hpCurrent==='number';

// ---------- A. Sanitizzazione unitaria ----------
{
  const app=await boot(memStore());
  const {sanitizeCharacter,sanitizeState}=app.api;
  const repairs=[];
  const mega=sanitizeCharacter({
    name:123,level:'25',xp:-5,armorClass:'molto',hpCurrent:1e9,hpMax:0,shield:'si',
    scores:'forte',saveProf:[0,0,9,'1'],skillProf:['Furtività','Inventata'],
    skillExpertise:['Percezione'],weapons:null,spellRows:[{level:99,name:42},null,'x'],
    slotsTotal:[99,3],slotsSpent:[5,9,1],coins:[-1,'50',null,1e12],
    conditions:['Avvelenato','Boh','Avvelenato'],exhaustion:99,spellAbility:9,
    hitDie:7,initiativeOverride:'+3',campoStrano:{a:1},
    classFeatures:'x'.repeat(40000)},repairs);
  ok('mega-corrotto: invarianti',invariants(mega));
  ok('mega-corrotto: clamp level/xp/hp',mega.level===20&&mega.xp===0&&mega.hpCurrent===999&&mega.hpMax===1);
  ok('mega-corrotto: scores ricostruiti',mega.scores.every(v=>v===10));
  ok('mega-corrotto: slot spent<=total',mega.slotsTotal[0]===4&&mega.slotsSpent[0]===4&&mega.slotsSpent[1]===3);
  ok('mega-corrotto: condizioni filtrate/dedup',JSON.stringify(mega.conditions)===JSON.stringify(['Avvelenato']));
  ok('mega-corrotto: maestria implica competenza',mega.skillProf.includes('Percezione')&&mega.skillExpertise.includes('Percezione'));
  ok('mega-corrotto: esaurimento/spellAbility/hitDie',mega.exhaustion===6&&mega.spellAbility===5&&mega.hitDie===8);
  ok('mega-corrotto: testo lungo accorciato a 30000',mega.classFeatures.length===30000);
  ok('mega-corrotto: correzioni riferite',repairs.length>=8,repairs.length+' note');
  const r2=[]; const again=sanitizeCharacter(JSON.parse(JSON.stringify(mega)),r2);
  ok('idempotente: secondo passaggio 0 correzioni',r2.length===0,r2.join(';'));
  ok('idempotente: stesso risultato',JSON.stringify(again)===JSON.stringify(mega));

  const old=sanitizeCharacter({name:'Vecchio',class:'Mago',race:'Nano',
    scores:[8,12,14,16,10,10],weapons:[],spellRows:[],
    conditions:{Avvelenato:true,Prono:false},exhaustionLevel:2},[]);
  ok('backup vecchio: alias class/race',old.clazz==='Mago'&&old.species==='Nano');
  ok('backup vecchio: condizioni mappa + esaurimento migrati',
     JSON.stringify(old.conditions)===JSON.stringify(['Avvelenato'])&&old.exhaustion===2);
  const preCiclo1=sanitizeCharacter({name:'Pre',scores:[10,10,10,10,10,10],weapons:[],spellRows:[]},[]);
  ok('backup pre-ciclo1 senza conditions/exhaustion',preCiclo1.conditions.length===0&&preCiclo1.exhaustion===0);

  const polluted=JSON.parse('{"name":"X","__proto__":{"polluted":1},"constructor":{"x":1},"scores":[10,10,10,10,10,10]}');
  const pc=sanitizeCharacter(polluted,[]);
  ok('__proto__ importato non inquina',({}).polluted===undefined&&pc.name==='X'&&invariants(pc));

  ok('sanitizeState null/42/stringa/vuoti',
     [null,42,'x',[],{characters:[]},{characters:[null,42,'y']}].every(v=>sanitizeState(v,[])===null));
  ok('sanitizeState singolo personaggio',sanitizeState({name:'Solo',scores:[10,10,10,10,10,10]},[]).characters.length===1);
  ok('sanitizeState array nudo + active clamp',
     sanitizeState([{name:'A'},{name:'B'}],[]).active===0);
  const act=sanitizeState({characters:[{name:'A'}],active:-5,rollLog:'boh'},[]);
  ok('active negativo e rollLog corrotto',act.active===0&&act.rollLog.length===0);
  const many=sanitizeState({characters:Array.from({length:150},(_,i)=>({name:'P'+i}))},[]);
  ok('tetto 100 personaggi',many.characters.length===100);

  // Fuzz deterministico: mutazioni casuali del demo
  let seed=42; const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
  const junk=[null,undefined,NaN,Infinity,-1e9,1e9,'testo','12',true,[],[1,2],{},[null],3.7];
  let fuzzOk=true;
  for(let i=0;i<300;i++){
    const base=JSON.parse(JSON.stringify(app.S().characters[0]));
    const keys=Object.keys(base);
    for(let m=0;m<6;m++) base[keys[Math.floor(rnd()*keys.length)]]=junk[Math.floor(rnd()*junk.length)];
    try{
      const st=sanitizeState({characters:[base,null,42],active:junk[Math.floor(rnd()*junk.length)],
        rollLog:[{label:'x',total:5},null,{label:1,total:'y'}]},[]);
      if(!st||!invariants(st.characters[0])){fuzzOk=false;console.log('fuzz fail',i);break;}
      st.characters.forEach(c=>{app.api.openSheet('pf');});
    }catch(e){fuzzOk=false;console.log('fuzz throw',i,e.message);break;}
  }
  ok('fuzz 300 mutazioni: mai crash, invarianti ok',fuzzOk);
}

// ---------- B. Caricamento locale ----------
{
  const store=memStore({[KEY]:'{json rotto!!!'});
  const app=await boot(store);
  ok('storage JSON rotto: demo caricata',app.S().characters[0].name==='Mira Valombra');
  ok('storage JSON rotto: originale conservato a parte',store._map.get(KEY+'-originale')==='{json rotto!!!');
  ok('storage JSON rotto: utente avvisato',/non erano leggibili/.test(app.hint()),app.hint().slice(0,60));
  app.api.openSheet('pf'); ok('storage JSON rotto: pannello PF si apre',app.sheetHtml().includes('Punti Ferita')||app.sheetHtml().length>50);
}
{
  const corrupt=JSON.stringify({characters:[{name:'Rotto',scores:'x',weapons:null,
    spellRows:[],hpCurrent:'7',conditions:['Prono'],exhaustion:3}],active:99,rollLog:[{label:'a',total:3},null]});
  const store=memStore({[KEY]:corrupt});
  const app=await boot(store);
  const c=app.S().characters[0];
  ok('storage riparabile: personaggio preservato e corretto',
     c.name==='Rotto'&&c.hpCurrent===7&&c.scores.length===6&&c.conditions[0]==='Prono'&&c.exhaustion===3);
  ok('storage riparabile: originale conservato',store._map.get(KEY+'-originale')===corrupt);
  ok('storage riparabile: avviso con correzioni',/ripristinati con correzioni/.test(app.hint()));
  const saved=JSON.parse(store._map.get(KEY));
  ok('storage riparabile: riscritto pulito',invariants(saved.characters[0])&&saved.active===0);
  const app2=await boot(store);
  ok('secondo avvio pulito: nessun avviso',app2.hint()===''||!/ripristinati|leggibili/.test(app2.hint()));
}
{
  const denied={getItem(){throw new Error('denied')},setItem(){throw new Error('denied')},removeItem(){}};
  const app=await boot(denied);
  ok('storage negato: demo + avviso sessione',app.S().characters.length===1&&/non disponibile/.test(app.hint()));
  app.api.openSheet('iniziativa');
  ok('storage negato: scheda utilizzabile',app.sheetHtml().length>50);
  ok('storage negato: flushSave dichiara fallimento',app.api.flushSave(true)===false);
}
{
  // Quota: setItem fallisce finche' non lo sblocchiamo
  const m=new Map(); let full=true;
  const store={getItem:k=>m.get(k)??null,removeItem:k=>m.delete(k),
    setItem:(k,v)=>{if(full)throw new Error('QuotaExceeded');m.set(k,String(v));}};
  const app=await boot(store);
  app.api.openSheet('pf');
  app.documentStub.getElementById('hp-amount').value='3';
  app.tap({action:'hp',arg:'damage'});
  ok('quota piena: danno applicato in memoria',app.S().characters[0].hpCurrent===6);
  ok('quota piena: flushSave false, non finge successo',app.api.flushSave(true)===false);
  ok('quota piena: utente avvisato',/Salvataggio non riuscito/.test(app.hint()));
  full=false;
  ok('quota liberata: retry salva davvero',app.api.flushSave(true)===true
     &&JSON.parse(m.get(KEY)).characters[0].hpCurrent===6);
}
{
  // Quota parziale: entra solo senza registro tiri
  const m=new Map();
  const store={getItem:k=>m.get(k)??null,removeItem:k=>m.delete(k),
    setItem:(k,v)=>{if(v.includes('"rollLog":[{'))throw new Error('QuotaExceeded');m.set(k,String(v));}};
  const app=await boot(store);
  app.api.openSheet('iniziativa'); app.tap({action:'roll',label:'Iniziativa',bonus:'3',adv:'0'});
  ok('quota parziale: personaggi salvati senza registro',
     app.api.flushSave(true)===true&&JSON.parse(m.get(KEY)).rollLog.length===0
     &&JSON.parse(m.get(KEY)).characters[0].name==='Mira Valombra');
  ok('quota parziale: avviso esplicito',/registro dei tiri non salvato/.test(app.hint()));
}

// ---------- C. Import / export / personaggi ----------
async function importFile(app,file){
  app.els.get('btn-menu').onclick();
  const input=app.documentStub.getElementById('import-file');
  input.files=[file]; input.onchange();
  await new Promise(r=>setTimeout(r,30));
  return app.els.get('menu-msg')?.innerHTML||'';
}
{
  const app=await boot(memStore());
  const before=app.S().characters[0].name;
  let msg=await importFile(app,{size:20,text:async()=>'{rotto'});
  ok('import JSON rotto: intatti + messaggio',app.S().characters[0].name===before&&/non valido/.test(msg));
  msg=await importFile(app,{size:20,text:async()=>JSON.stringify({characters:[{name:'Nuovo',scores:'x'}]})});
  ok('import riparabile: conferma con correzioni elencate',/Importare 1 personaggi/.test(msg)&&/corretto così/.test(msg),msg.slice(0,80));
  ok('import riparabile: non ancora applicato',app.S().characters[0].name===before);
  app.tap({menu:'import-confirm'},'menu');
  ok('import confermato: personaggio sostituito e sanificato',
     app.S().characters[0].name==='Nuovo'&&invariants(app.S().characters[0]));
  msg=await importFile(app,{size:11*1024*1024,text:async()=>'{}'});
  ok('import oltre 10MB rifiutato, intatti',/troppo grande/.test(msg)&&app.S().characters[0].name==='Nuovo');
  msg=await importFile(app,{size:10,text:async()=>{throw new Error('io')}});
  ok('import file illeggibile gestito',/Impossibile leggere/.test(msg));
  // annulla import
  msg=await importFile(app,{size:50,text:async()=>JSON.stringify([{name:'Altro'}])});
  app.tap({menu:'import-cancel'},'menu');
  app.tap({menu:'import-confirm'},'menu');
  ok('import annullato: conferma successiva inerte',app.S().characters[0].name==='Nuovo');
}
{
  const app=await boot(memStore());
  app.els.get('btn-menu').onclick();
  app.tap({menu:'duplicate'},'menu');
  ok('duplica: copia attiva con suffisso',app.S().characters.length===2&&/\(copia\)$/.test(app.S().characters[1].name)&&app.S().active===1);
  app.tap({menu:'new'},'menu');
  ok('nuovo vuoto attivo',app.S().characters.length===3&&app.S().active===2);
  app.tap({menu:'demo'},'menu');
  ok('nuova demo attiva',app.S().characters.length===4&&app.S().active===3);
  app.tap({menu:'delete'},'menu');
  ok('elimina chiede conferma inline',app.S().characters.length===4);
  app.tap({menu:'delete-confirm'},'menu');
  ok('elimina: attivo riallineato in posizione',app.S().characters.length===3&&app.S().active===2);
  // undo non deve attraversare il cambio personaggio
  app.api.openSheet('pf');
  app.documentStub.getElementById('hp-amount').value='2';
  app.tap({action:'hp',arg:'damage'});
  ok('annulla presente dopo danni',app.sheetHtml().includes('Annulla'));
  app.tap({menu:'open',arg:'0'},'menu');
  app.api.openSheet('pf');
  ok('annulla azzerato dopo cambio personaggio',!app.sheetHtml().includes('Annulla:'));
  const hpBefore=app.S().characters[0].hpCurrent;
  app.tap({action:'undo'});
  ok('undo inerte sul personaggio sbagliato',app.S().characters[0].hpCurrent===hpBefore);
}
{
  // export: blob JSON v3 rileggibile e reimportabile
  const app=await boot(memStore());
  let blobText=null;
  const origCreate=URL.createObjectURL;
  URL.createObjectURL=b=>{blobText=b;return 'blob:test';};
  URL.revokeObjectURL=()=>{};
  try{ app.tap({menu:'export'},'menu'); }finally{ URL.createObjectURL=origCreate; }
  const text=blobText?await blobText.text():'';
  const parsed=JSON.parse(text||'{}');
  ok('export backup v3 con personaggi',parsed.app==='scheda-interattiva'&&parsed.version===3&&parsed.characters.length===1);
  const round=app.api.sanitizeState(parsed,[]);
  ok('export->import roundtrip pulito',!!round&&round.characters[0].name==='Mira Valombra');
}

// ---------- D. QA 109 hotspot, estremi, tocchi rapidi ----------
{
  const extreme={name:'Alessandro Ventolungo di Montebruno '.repeat(4),level:20,xp:999999,
    armorClass:40,shield:true,hpCurrent:999,hpMax:999,hpTemp:999,hitDiceSpent:20,hitDiceMax:20,
    hitDie:12,deathSuccess:3,deathFail:3,profBonus:10,speed:'Velocità lunghissima 99 m',size:'Mastodontica',
    scores:[30,30,30,30,30,30],saveProf:[0,1,2,3,4,5],
    skillProf:['Atletica','Percezione'],skillExpertise:['Percezione'],inspiration:true,
    training:'Armature leggere medie pesanti scudi\nArmi di ogni tipo\nStrumenti da ladro',
    weapons:Array.from({length:6},(_,i)=>({name:'Arma lunghissima numero '+(i+1)+' del drago antico',
      bonus:'+11',damage:'4d12+10 taglienti + 3d6 fuoco',notes:'Note molto lunghe '.repeat(6)})),
    classFeatures:'Privilegio. '.repeat(300),speciesTraits:'Tratto. '.repeat(200),feats:'Talento. '.repeat(200),
    spellAbility:5,slotsTotal:[4,3,3,3,3,2,2,1,1],slotsSpent:[4,3,3,3,3,2,2,1,1],
    spellRows:Array.from({length:30},(_,i)=>({level:Math.min(9,i),name:'Incantesimo dal nome lunghissimo '+(i+1),
      spellId:i===0?'desiderio':'',notes:'Nota '.repeat(20)})),
    appearance:'Aspetto '.repeat(100),story:'Storia '.repeat(300),alignment:'Legale neutrale',
    languages:'Comune, Elfico, Nanico, Draconico, Infernale, Celestiale, Silvano, Profondo',
    equipment:'Oggetto. '.repeat(300),attunement:'Anello\nMantello\nSpada\nQuarto oggetto',
    coins:[999999999,88888888,7777777,666666,55555],concentration:'Desiderio',
    conditions:['Avvelenato','Prono','Spaventato'],exhaustion:6};
  const store=memStore({[KEY]:JSON.stringify({characters:[extreme],active:0,rollLog:[]})});
  const app=await boot(store);
  ok('personaggio estremo caricato sanificato',invariants(app.S().characters[0]));
  let opened=0, empty=0;
  const t0=performance.now();
  for(const h of hotspots){
    app.api.setPage(h.page);
    app.api.openSheet(h.id);
    if(app.sheetHtml().length>30) opened++; else empty++;
    app.api.closeSheet();
  }
  const ms109=performance.now()-t0;
  ok('109/109 hotspot aprono con valori estremi',opened===109&&empty===0,opened+'/109 in '+ms109.toFixed(0)+'ms (Node, DOM minimo)');
  // tocchi rapidi/ripetuti e chiusure varie
  let rapidOk=true;
  try{
    for(let i=0;i<50;i++){ app.api.openSheet(hotspots[i%109].id); app.api.closeSheet(); }
    app.api.openSheet('pf');
    (app.listeners.keydown||[]).forEach(fn=>fn({key:'Escape'}));
    app.api.openSheet('ca');
    (app.winListeners.popstate||[]).forEach(fn=>fn({}));
    app.api.openSheet('livello');
    app.els.get('sheet-backdrop').onclick();
    app.api.openSheet('nome');
    app.els.get('sheet-close').onclick();
    app.api.openSheet('nome');
    app.els.get('sheet-close-bottom').onclick();
    app.api.openSheet(undefined); app.api.openSheet('voce-inventata'); app.api.openSheet(42);
    app.api.closeSheet(); app.api.closeSheet();
  }catch(e){rapidOk=false;console.log('rapid throw',e);}
  ok('apri/chiudi rapidi x50 + Escape/indietro/fuori/X + id invalidi',rapidOk);
  // stepper rapidi con tetti
  app.api.openSheet('livello');
  for(let i=0;i<30;i++) app.tap({action:'step',arg:'level',delta:'1'});
  ok('stepper livello rapido: tetto 20',app.S().characters[0].level===20);
  app.api.openSheet('monete-3');
  for(let i=0;i<5;i++) app.tap({action:'step-coin',arg:'3',delta:'100'});
  ok('monete +100 ripetute senza overflow',app.S().characters[0].coins[3]===666666+500);
  app.api.openSheet('pf');
  app.documentStub.getElementById('hp-amount').value='999999999';
  app.tap({action:'hp',arg:'damage'});
  ok('danni enormi limitati, PF a 0 senza crash',app.S().characters[0].hpCurrent===0);
}

// ---------- E. Perf statico + misure ----------
ok('cache firma etichette + shrink',js.includes('labelsKey')&&js.includes('shrinkCache'));
ok('cache hotspot (niente rebuild identico)',js.includes('hotspotsKey'));
ok('indice cerca-voce precalcolato',js.includes('VOICE_INDEX'));
ok('indice incantesimi in idle',js.includes('requestIdleCallback(()=>spellIndex()'));
ok('preload solo altra pagina',js.includes('page===1?2:1'));
ok('fetch dati con cache',js.includes("cache:'force-cache'"));
ok('preload immagine pagina 1 (versione cartella)',html.includes('rel="preload" as="image" href="pagina1.webp"'));
ok('build singolo rimuove preload esterno + gzip deterministico',
   build.includes('preload')&&build.includes('mtime=0'));
ok('morph transform/opacity invariato',js.includes('PERF-MORPH-START')&&js.includes('MORPH_OPEN_MS = 420'));
ok('109 hotspot nei dati',hotspots.length===109);
ok('391 incantesimi completi',spells.length===391&&spells.every(s=>s.description&&s.description.length>20));
{
  const app=await boot(memStore());
  const bench=(n,fn)=>{fn(0);const a=performance.now();for(let i=0;i<n;i++)fn(i);return (performance.now()-a)/n;};
  const pageMs=bench(200,i=>app.api.setPage(i%2+1));
  const openMs=bench(1090,i=>{const h=hotspots[i%109];app.api.setPage(h.page);app.api.openSheet(h.id);});
  app.api.closeSheet();
  console.log('MISURE Node/DOM minimo: cambio pagina '+pageMs.toFixed(3)+'ms/op, apertura voce '+openMs.toFixed(3)+'ms/op');
  ok('misure CPU sotto soglie larghe (regressione grossolana)',pageMs<5&&openMs<5);
}
console.log(`\nCiclo 3: ${total-fail}/${total} PASS`);
process.exit(fail?1:0);
