// Ciclo 4 di 6 (2026-12-21): personaggio e progressione.
// Vero web/app.js in contesti VM Node con DOM minimo (come cicli
// precedenti; Chromium locale bloccato da policy WebGL Hatch).
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const js=fs.readFileSync(path.join(WEB,'app.js'),'utf8');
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
    matchMedia:()=>({matches:true}),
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
  return {sandbox,els,documentStub,tap,
    S:()=>sandbox.__scheda.state(), api:sandbox.__scheda,
    C:()=>sandbox.__scheda.state().characters[sandbox.__scheda.state().active],
    sheetHtml:()=>els.get('sheet-content')?.innerHTML||'',
    dialogHtml:()=>els.get('dialog')?.innerHTML||'',
    hint:()=>els.get('hint')?.textContent||'',
    set:(id,v)=>{documentStub.getElementById(id).value=v;}};
}
const memStore=(init={})=>{const m=new Map(Object.entries(init));return{
  _map:m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const KEY='scheda-interattiva-v1';

// ---------- A. Regole pure: soglie, competenza, anteprima, creazione ----------
{
  const app=await boot(memStore()); const {profForLevel,levelForXp,levelPreview,createCharacter,XP_THRESHOLDS}=app.api;
  ok('soglie PE 2024: 20 valori, estremi giusti',
     XP_THRESHOLDS.length===20&&XP_THRESHOLDS[0]===0&&XP_THRESHOLDS[4]===6500&&XP_THRESHOLDS[19]===355000);
  ok('competenza per livello', [1,4,5,8,9,12,13,16,17,20].map(profForLevel).join()=== '2,2,3,3,4,4,5,5,6,6');
  ok('livello da PE ai confini', levelForXp(0)===1&&levelForXp(299)===1&&levelForXp(300)===2
     &&levelForXp(6499)===4&&levelForXp(6500)===5&&levelForXp(999999)===20);
  const c1=createCharacter({name:'  Aelia  ',clazz:'Ranger',species:'Elfo',level:1,hitDie:10,
    scores:[10,16,14,11,14,12]});
  ok('creazione liv1: PF=dado+Cos, CA=10+Des, prof, PE soglia',
     c1.name==='Aelia'&&c1.hpMax===12&&c1.hpCurrent===12&&c1.armorClass===13
     &&c1.profBonus===2&&c1.hitDiceMax===1&&c1.xp===0);
  const c5=createCharacter({name:'B',level:5,hitDie:10,scores:[10,16,14,11,14,12]});
  ok('creazione liv5: PF 12+4x8=44, prof +3, PE 6500',
     c5.hpMax===44&&c5.profBonus===3&&c5.hitDiceMax===5&&c5.xp===6500);
  const cx=createCharacter({name:'',level:99,hitDie:7,scores:[99,-5,'x',10,10]});
  ok('creazione estrema limitata senza crash',
     cx.level===20&&cx.hitDie===8&&cx.scores[0]===30&&cx.scores[1]===1&&cx.scores[2]===10&&cx.name==='');
  const pv=levelPreview(c1,5);
  ok('anteprima 1->5: prof 2->3, dadi 1->5, PF suggeriti +32, sottoclasse dovuta',
     pv.profTo===3&&pv.diceTo===5&&pv.hpPerLevel===8&&pv.hpGain===32&&pv.subclassDue&&pv.asiDue);
  const manual={...c1,profBonus:5,hitDiceMax:3};
  const pvm=levelPreview(manual,2);
  ok('anteprima dichiara override manuali non seguiti',
     !pvm.profTracked&&!pvm.diceTracked);
  const r=[]; const again=app.api.sanitizeCharacter(JSON.parse(JSON.stringify(c5)),r);
  ok('personaggio creato: sanitizzazione idempotente 0 correzioni',r.length===0,r.join(';'));
}

// ---------- B. Percorso completo: crea guidato -> 1->5->20 -> modifiche -> backup ----------
{
  const store=memStore(); const app=await boot(store);
  app.els.get('btn-menu').onclick();
  ok('menu: crea guidato + export singolo presenti',
     app.dialogHtml().includes('Crea guidato')&&app.dialogHtml().includes('Esporta solo attivo'));
  app.tap({menu:'create'},'menu');
  ok('dialogo creazione con punteggi e Dado Vita',
     app.dialogHtml().includes('create-score-0')&&app.dialogHtml().includes('create-hitdie'));
  app.set('create-name','Aelia Ventolungo'); app.set('create-clazz','Ranger');
  app.set('create-species','Elfo'); app.set('create-background','Guida');
  app.set('create-level','1'); app.set('create-hitdie','10');
  [10,16,14,11,14,12].forEach((v,i)=>app.set('create-score-'+i,String(v)));
  app.tap({menu:'create-confirm'},'menu');
  let c=app.C();
  ok('creato guidato attivo con derivati dichiarati',
     app.S().characters.length===2&&c.name==='Aelia Ventolungo'&&c.hpMax===12&&c.armorClass===13);
  ok('riepilogo creazione annunciato',/Personaggio creato/.test(app.hint()),app.hint().slice(0,60));

  // PE: invalidi intatti, aggiunta, soglia pronta
  app.api.openSheet('livello');
  app.set('xp-input','abc'); app.tap({action:'xp-save'});
  ok('PE non validi: intatti + messaggio',app.C().xp===0&&/PE non validi/.test(app.sheetHtml()));
  app.set('xp-add-input','6500'); app.tap({action:'xp-add'});
  ok('PE aggiunti: soglia liv5 segnalata',app.C().xp===6500&&/Soglia del livello 5/.test(app.sheetHtml()));
  ok('pannello livello offre anteprima al 5',app.sheetHtml().includes('Sali al livello 5: anteprima'));
  app.tap({action:'level-preview',arg:'5'});
  const pvHtml=app.sheetHtml();
  ok('anteprima mostra prof/dadi/PF/slot manuali',
     pvHtml.includes('Anteprima: livello 1 → 5')&&pvHtml.includes('PF massimi suggeriti: +32')
     &&pvHtml.includes('non le inventa'));
  ok('anteprima non applica nulla',app.C().level===1&&app.C().hpMax===12);
  app.tap({action:'level-preview-cancel'});
  ok('annulla anteprima: nessuna modifica',app.C().level===1&&!app.sheetHtml().includes('Anteprima:'));
  app.tap({action:'level-preview',arg:'5'});
  app.tap({action:'level-confirm'});
  c=app.C();
  ok('salita 1->5 applicata: livello/prof/dadi/PF',
     c.level===5&&c.profBonus===3&&c.hitDiceMax===5&&c.hpMax===44&&c.hpCurrent===44);
  ok('annulla salita disponibile',app.sheetHtml().includes('Annulla: salita al livello 5'));
  app.tap({action:'undo'});
  ok('annulla salita ripristina livello e PF',app.C().level===1&&app.C().hpMax===12);
  app.tap({action:'level-preview',arg:'5'}); app.tap({action:'level-confirm'});
  // 5 -> 20 con PF suggeriti disattivati
  app.set('xp-input','355000'); app.tap({action:'xp-save'});
  app.tap({action:'level-preview',arg:'20'});
  ok('anteprima 5->20 PF suggeriti +120',app.sheetHtml().includes('PF massimi suggeriti: +120'));
  app.tap({action:'level-apply-hp'});
  app.tap({action:'level-confirm'});
  c=app.C();
  ok('salita 5->20 senza PF imposti: prof +6 dadi 20 PF intatti',
     c.level===20&&c.profBonus===6&&c.hitDiceMax===20&&c.hpMax===44);
  ok('livello 20: niente ulteriore salita offerta',
     !app.sheetHtml().includes('anteprima</button>')||app.sheetHtml().includes('Livello massimo'));

  // Modifiche collegate in ogni direzione
  app.api.openSheet('caratteristica-1');
  app.tap({action:'step-score',arg:'1',delta:'1'}); app.tap({action:'step-score',arg:'1',delta:'1'});
  ok('Destrezza 16->18: modificatore +4 nel pannello',
     app.C().scores[1]===18&&app.sheetHtml().includes('modificatore +4'));
  app.api.openSheet('iniziativa');
  ok('iniziativa segue Destrezza',app.sheetHtml().includes('+4'));
  app.api.openSheet('abilita-Furtività');
  app.tap({action:'toggle-skill-prof',arg:'Furtività'});
  app.tap({action:'toggle-skill-exp',arg:'Furtività'});
  ok('maestria implica competenza, bonus Des+4+prof x2=+16',
     app.C().skillProf.includes('Furtività')&&app.sheetHtml().includes('+16'));
  app.tap({action:'toggle-skill-prof',arg:'Furtività'});
  ok('togliere competenza rimuove anche maestria, dichiarato',
     !app.C().skillExpertise.includes('Furtività')
     &&/rimossa anche la maestria/.test(app.els.get('sr-live')?.textContent||''));
  app.api.openSheet('percezione-passiva');
  ok('percezione passiva scomposta',app.sheetHtml().includes('Saggezza +2'));
  app.api.openSheet('dadi-vita');
  app.tap({action:'hit-die-type',arg:'12'});
  ok('Dado Vita cambiato a d12, PF non ricalcolati',
     app.C().hitDie===12&&app.C().hpMax===44&&app.sheetHtml().includes('Valore fisso'));
  // Override manuali rispettati alla correzione livello
  app.api.openSheet('bonus-competenza');
  app.tap({action:'step',arg:'profBonus',delta:'-1'});
  ok('competenza forzata a mano dichiarata',app.C().profBonus===5&&/forzato a mano/.test(app.sheetHtml()));
  app.api.openSheet('livello');
  app.tap({action:'step',arg:'level',delta:'-1'});
  ok('correzione livello 20->19 conserva competenza manuale',
     app.C().level===19&&app.C().profBonus===5&&app.C().hitDiceMax===19);
  app.api.openSheet('bonus-competenza');
  app.tap({action:'prof-auto'});
  ok('ripristina competenza dal livello',app.C().profBonus===6);
  // Coerenza stepper PF/Dadi
  app.api.openSheet('pf');
  for(let i=0;i<50;i++) app.tap({action:'step',arg:'hpMax',delta:'-1'});
  ok('PF massimi giu: correnti mai sopra i massimi',
     app.C().hpCurrent<=app.C().hpMax&&app.C().hpMax===1||app.C().hpCurrent===app.C().hpMax);
  app.api.openSheet('dadi-vita');
  for(let i=0;i<30;i++) app.tap({action:'step',arg:'hitDiceSpent',delta:'1'});
  ok('Dadi spesi mai oltre i massimi',app.C().hitDiceSpent===app.C().hitDiceMax);
  // Monete dirette
  app.api.openSheet('monete-3');
  app.set('coin-input','-5'); app.tap({action:'coin-save',arg:'3'});
  ok('monete negative rifiutate gentilmente',app.C().coins[3]===0&&/non valida/.test(app.sheetHtml()));
  app.set('coin-input','250'); app.tap({action:'coin-save',arg:'3'});
  ok('monete impostate esatte',app.C().coins[3]===250);
  // Testo con trim + annulla
  app.api.openSheet('nome');
  app.set('edit-name','  Aelia Nuova  '); app.tap({action:'save-text',arg:'name'});
  ok('nome salvato ripulito',app.C().name==='Aelia Nuova');
  ok('annulla modifica testo presente',app.sheetHtml().includes('Annulla: modifica testo'));
  app.tap({action:'undo'});
  ok('annulla testo ripristina nome',app.C().name==='Aelia Ventolungo');

  // Backup roundtrip completo + singolo
  app.api.flushSave(true);
  const saved=JSON.parse(store._map.get(KEY));
  const round=app.api.sanitizeState(saved,[]);
  ok('backup roundtrip: personaggi identici',
     JSON.stringify(round.characters)===JSON.stringify(app.S().characters));
  let blobText=null; const orig=URL.createObjectURL;
  URL.createObjectURL=b=>{blobText=b;return 'blob:x';}; URL.revokeObjectURL=()=>{};
  try{ app.tap({menu:'export-one'},'menu'); }finally{ URL.createObjectURL=orig; }
  const single=JSON.parse(await blobText.text());
  ok('export singolo: solo attivo, reimportabile',
     single.characters.length===1&&single.characters[0].name==='Aelia Ventolungo'
     &&app.api.sanitizeState(single,[]).characters.length===1);
}

// ---------- C. Personaggi multipli ----------
{
  const app=await boot(memStore());
  app.els.get('btn-menu').onclick();
  app.tap({menu:'duplicate'},'menu');
  app.tap({menu:'duplicate'},'menu');
  const names=app.S().characters.map(c=>c.name);
  ok('dupliche con nomi unici progressivi',
     names[1]==='Mira Valombra (copia)'&&names[2]==='Mira Valombra (copia 2)',names.join(' | '));
  // nome lunghissimo duplicato: suffisso mai tagliato
  app.api.openSheet('nome');
  app.set('edit-name','N'.repeat(500)); app.tap({action:'save-text',arg:'name'});
  app.tap({menu:'duplicate'},'menu');
  ok('duplica nome 500 caratteri: suffisso intero entro il tetto',
     app.C().name.endsWith('(copia)')&&app.C().name.length<=500);
  // stato temporaneo non travasa
  app.api.openSheet('livello');
  app.tap({action:'level-preview',arg:'2'});
  ok('anteprima aperta sul personaggio corrente',app.sheetHtml().includes('Anteprima:'));
  app.tap({menu:'open',arg:'0'},'menu');
  app.api.openSheet('livello');
  ok('cambio personaggio azzera anteprima e annulla',
     !app.sheetHtml().includes('Anteprima:')&&!app.sheetHtml().includes('Annulla:'));
  // elimina con conferma nominata + ripristino
  const before=app.S().characters.length;
  app.els.get('btn-menu').onclick();
  app.tap({menu:'delete'},'menu');
  ok('conferma eliminazione nomina il personaggio',
     app.S().characters.length===before);
  app.tap({menu:'delete-confirm'},'menu');
  ok('eliminato, attivo riallineato',app.S().characters.length===before-1);
  app.els.get('btn-menu').onclick();
  ok('menu offre annulla eliminazione',app.dialogHtml().includes('Annulla eliminazione di Mira Valombra'));
  app.tap({menu:'restore-deleted'},'menu');
  ok('ripristino reinserisce e attiva',
     app.S().characters.length===before&&app.C().name==='Mira Valombra');
  // nomi duplicati distinguibili in elenco
  app.tap({menu:'demo'},'menu');
  app.els.get('btn-menu').onclick();
  ok('elenco distingue omonimi con posizione',/di \d+\)/.test(app.dialogHtml()));
  ok('meta elenco senza classe vuota',!app.dialogHtml().includes('undefined'));
}

// ---------- D. Estremi e regressioni ----------
{
  const extreme={name:'E'.repeat(500),level:20,xp:355000,armorClass:40,shield:true,
    hpCurrent:999,hpMax:999,hitDiceSpent:20,hitDiceMax:20,hitDie:12,profBonus:6,
    scores:[30,30,30,30,30,30],skillProf:['Percezione'],skillExpertise:['Percezione'],
    coins:[999999999,0,0,0,0],conditions:['Prono'],exhaustion:6};
  const app=await boot(memStore({[KEY]:JSON.stringify({characters:[extreme],active:0,rollLog:[]})}));
  let opened=0;
  for(const h of hotspots){ app.api.setPage(h.page); app.api.openSheet(h.id);
    if(app.sheetHtml().length>30) opened++; app.api.closeSheet(); }
  ok('109/109 hotspot con personaggio estremo ciclo4',opened===109,opened+'/109');
  app.api.openSheet('livello');
  ok('estremo liv20: soglia finale dichiarata',app.sheetHtml().includes('Livello massimo'));
  app.api.openSheet('percezione-passiva');
  ok('passiva estrema 10+10+12=32',app.sheetHtml().includes('32'));
}
ok('nessuna tabella slot di classe inventata nel codice',
   !/slotsForLevel|classSlots|SLOT_TABLE/.test(js));
ok('morph/forma invariati (regressione statica)',
   js.includes('PERF-MORPH-START')&&js.includes('MORPH_OPEN_MS = 420'));
ok('109 hotspot e 391 incantesimi invariati',
   hotspots.length===109&&spells.length===391);
console.log(`\nCiclo 4: ${total-fail}/${total} PASS`);
process.exit(fail?1:0);
