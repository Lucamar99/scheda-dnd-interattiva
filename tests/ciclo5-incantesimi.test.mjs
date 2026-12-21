// Ciclo 5 di 6 (2026-12-21): incantesimi e ricerca.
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

// ---------- A. Integrità compendio 391 ----------
{
  const byName=Object.fromEntries(spells.map(s=>[s.name,s]));
  const lvCount=lv=>spells.filter(s=>s.level===lv).length;
  ok('391 incantesimi, livelli 0-9 con conteggi noti',
     spells.length===391&&[34,64,63,52,41,48,34,21,18,16].every((n,lv)=>lvCount(lv)===n));
  ok('meta completi per tutti (scuola/tempo/gittata/componenti/durata/pagina/classi)',
     spells.every(s=>s.school&&s.castingTime&&s.range&&s.components&&s.duration
       &&s.page>=239&&s.page<=343&&Array.isArray(s.classes)&&s.classes.length
       &&s.description.length>40&&typeof s.concentration==='boolean'&&typeof s.ritual==='boolean'));
  ok('8 scuole, 8 classi, concentrazione 161, rituali 31',
     new Set(spells.map(s=>s.school)).size===8
     &&new Set(spells.flatMap(s=>s.classes)).size===8
     &&spells.filter(s=>s.concentration).length===161
     &&spells.filter(s=>s.ritual).length===31);
  ok('flag coerenti con testo (concentrazione in durata, rituale in tempo)',
     spells.every(s=>s.concentration===/concentrazione/i.test(s.duration)
       &&s.ritual===/rituale/i.test(s.castingTime)));
  ok('nessun duplicato id/nome', new Set(spells.map(s=>s.id)).size===391
     &&new Set(spells.map(s=>s.name.toLowerCase())).size===391);
  ok('Trova Famiglio ripulito (niente blocco cavalcatura/didascalia, niente cura estranea)',
     !/Schianto ultraterreno|GLISPIRITI|famiglie/.test(byName['Trova Famiglio'].description)
     &&byName['Trova Famiglio'].description.startsWith("L'incantatore ottiene i servigi")
     &&byName['Trova Famiglio'].healingDice.length===0);
  ok('OCR inequivocabili corretti, niente ldl/graffe',
     !/ldl\d|\(\d+d\d+\}/.test(JSON.stringify(spells))
     &&byName['Dardo Stregato'].higherLevels.includes('1d12'));
  const longest=[...spells].sort((a,b)=>b.description.length-a.description.length)[0];
  ok('campione lungo integro (Desiderio >4000 caratteri)', longest.name==='Desiderio'&&longest.description.length>4000);
  ok('campioni per livello con descrizione completa',
     [0,1,2,3,4,5,6,7,8,9].every(lv=>spells.some(s=>s.level===lv&&s.description.length>300)));
  ok('materiali con costo presenti nei dati (65)',
     spells.filter(s=>/valore di [\d.]+ mo/.test(s.components)).length===65);
}

// ---------- B. Dadi: potenziamento/trucchetti/modificatore ----------
{
  const app=await boot(memStore()); const {spellDiceFor,materialInfo,cleanArea}=app.api;
  const byName=Object.fromEntries(spells.map(s=>[s.name,s]));
  const c=app.C(); // demo: Saggezza 14 -> mod +2, livello 1
  ok('Palla di Fuoco slot 5: 8d6->10d6', spellDiceFor(c,byName['Palla di Fuoco'],5).damage.join()==='10d6');
  ok('Palla di Fuoco slot 3: invariata', spellDiceFor(c,byName['Palla di Fuoco'],3).damage.join()==='8d6');
  const cura=spellDiceFor(c,byName['Cura Ferite'],3);
  ok('Cura Ferite slot 3: 6d8+2 (mod incluso)', cura.healing.join()==='6d8+2'&&cura.healMod===2, cura.healing.join());
  ok('Vita Falsata slot 3: 2d4+14 temporanei', spellDiceFor(c,byName['Vita Falsata'],3).healing.join()==='2d4+14');
  ok('Aiuto potenziato: nota +10 dichiarata, nessun dado inventato',
     spellDiceFor(c,byName['Aiuto'],4).notes.join(' ').includes('+10'));
  ok('Dardo Incantato potenziato: dado per dardo invariato',
     spellDiceFor(c,byName['Dardo Incantato'],4).damage.join()==='1d4+1');
  ok('Animare Oggetti (alternative per taglia): nessun calcolo automatico',
     spellDiceFor(c,byName['Animare Oggetti'],7).damage.length===0);
  const evoca=spellDiceFor(c,byName['Evoca Celestiale'],8);
  ok('Evoca Celestiale slot 8: danni e cura +1d12',
     evoca.damage.join()==='7d12'&&evoca.healing.join()==='5d12+2',
     evoca.damage.join()+' / '+evoca.healing.join()+' / '+evoca.notes.join(' '));
  const c5={...c,level:5}, c11={...c,level:11}, c17={...c,level:17};
  ok('Scheggia della Mente liv5: solo 1d6 cresce (1d4 penalità fermo)',
     spellDiceFor(c5,byName['Scheggia della Mente'],null).damage.join()==='2d6,1d4');
  ok('Rintocco dei Morti liv11: 3d8/3d12',
     spellDiceFor(c11,byName['Rintocco dei Morti'],null).damage.join()==='3d8,3d12');
  ok('Resistenza liv17: 1d4 non scalato (riduzione danni)',
     spellDiceFor(c17,byName['Resistenza'],null).damage.join()==='1d4');
  ok('Deflagrazione Occulta liv17: dado singolo (raggi extra nel testo)',
     spellDiceFor(c17,byName['Deflagrazione Occulta'],null).damage.join()==='1d10');
  const mat=materialInfo(byName['Anti-individuazione']);
  ok('materiale costo+consumo estratti', mat.cost==='25'&&mat.consumed===true);
  ok('area frammento troncato nascosta, area pulita mostrata',
     cleanArea(byName['Bagliore Lunare'])===''&&cleanArea(byName['Allarme']).includes('cubo'));
}

// ---------- C. Ricerca e filtri ----------
{
  const app=await boot(memStore()); const c=app.C();
  app.api.setPage(2); app.api.openSheet('incantesimo-5');
  const st=app.api.sheetState();
  const search=()=>app.api.spellSearch(c).map(s=>s.name);
  st.query='cura ferite'; ok('ricerca parole in ordine', search().includes('Cura Ferite'));
  st.query='ferite cura'; ok('ricerca parole invertite', search().includes('Cura Ferite'));
  st.query='gravita'; ok('ricerca senza accenti (Gravità)', search().some(n=>/Gravità/.test(n)));
  st.query=''; st.levelFilter=0;
  ok('filtro trucchetti: 34', search().length===34);
  st.levelFilter=-1; st.onlyRitual=true;
  ok('filtro rituale: 31', search().length===31);
  st.onlyRitual=false; st.onlyConc=true; st.levelFilter=1;
  ok('filtro concentrazione+livello1 coerente',
     app.api.spellSearch(c).every(s=>s.concentration&&s.level===1)&&search().length>0);
  st.onlyConc=false; st.levelFilter=-1; st.schoolFilter='Illusione'; st.classFilter='Mago';
  ok('filtro scuola+classe coerente',
     app.api.spellSearch(c).every(s=>s.school==='Illusione'&&s.classes.includes('Mago')));
  st.schoolFilter=''; st.classFilter=''; st.timeFilter='reazione';
  ok('filtro tempo reazione coerente',
     app.api.spellSearch(c).every(s=>/reazione/i.test(s.castingTime))&&search().length>=4);
  st.timeFilter=''; st.onlyPrepared=true;
  ok('filtro sulla scheda: solo preparati demo', search().sort().join()==='Cura Ferite,Guida,Marchio del Cacciatore');
  st.onlyPrepared=false; st.onlyCastable=true; st.levelFilter=9;
  ok('lanciabili ora: nessun 9° senza slot', search().length===0);
  st.levelFilter=1;
  ok('lanciabili ora: 1° con slot liberi demo', search().length>0);
  st.onlyCastable=false; st.levelFilter=-1; st.spellSort='level-desc';
  ok('ordinamento livello decrescente', app.api.spellSearch(c)[0].level===9);
  st.spellSort='name'; st.query='zzzzinesistente';
  app.api.renderSheet();
  ok('empty state con azzera filtri', app.sheetHtml().includes('Nessun incantesimo con questi criteri')
     &&app.sheetHtml().includes('spell-filters-reset'));
  app.tap({action:'spell-filters-reset'});
  ok('azzera filtri ripristina elenco', app.sheetHtml().includes('391 risultati'));
  ok('controlli filtro etichettati (scuola/classe/tempo/ordine)',
     ['spell-school','spell-class','spell-time','spell-sort'].every(id=>app.sheetHtml().includes('for="'+id+'"')));
  app.tap({action:'spell-more'});
  ok('mostra altri: 80 risultati renderizzati',
     (app.sheetHtml().match(/spell-result/g)||[]).length>=80);
}

// ---------- D. Righe: aggiungi/sostituisci/duplica/ordina/svuota + annulla ----------
{
  const app=await boot(memStore()); const c=()=>app.C();
  app.api.setPage(2); app.api.openSheet('incantesimo-3');
  app.tap({action:'spell-add',arg:'3',spell:'allarme'});
  ok('aggiungi in riga vuota', c().spellRows[3].name==='Allarme');
  app.set('row-notes','nota importante'); app.tap({action:'row-notes-save',arg:'3'});
  app.tap({action:'spell-search-open'});
  app.tap({action:'spell-add',arg:'3',spell:'scudo'});
  ok('sostituisci preserva le note', c().spellRows[3].name==='Scudo'&&c().spellRows[3].notes==='nota importante');
  app.tap({action:'undo'});
  ok('annulla sostituzione', c().spellRows[3].name==='Allarme');
  app.tap({action:'row-duplicate',arg:'3'});
  const dupAt=c().spellRows.findIndex((r,i)=>i!==3&&r.spellId==='allarme');
  ok('duplica in prima riga libera', dupAt>3&&c().spellRows[dupAt].notes==='nota importante');
  app.tap({action:'undo'});
  ok('annulla duplica', c().spellRows.filter(r=>r.spellId==='allarme').length===1);
  app.api.openSheet('incantesimo-0'); // Guida (trucchetto) in riga 1
  app.tap({action:'row-sort'});
  const levels=c().spellRows.filter(r=>r.name).map(r=>r.level);
  ok('ordina righe per livello, libere in fondo',
     levels.join()===[...levels].sort((a,b)=>a-b).join()
     &&c().spellRows[29].name==='');
  app.tap({action:'row-clear',arg:'0'});
  ok('svuota riga', c().spellRows[0].name==='');
  app.tap({action:'undo'});
  ok('annulla svuota', c().spellRows[0].name!=='');
}

// ---------- E. Lancio: slot/potenziato/rituale/concentrazione/cura/danni ----------
{
  const app=await boot(memStore()); const c=()=>app.C();
  app.api.setPage(2);
  // demo: slot 1° totali 2; aggiungo slot 2° e 3° per il potenziamento
  app.api.openSheet('slot-2'); app.tap({action:'step-slot-total',arg:'2',delta:'1'});
  app.api.openSheet('slot-3'); app.tap({action:'step-slot-total',arg:'3',delta:'1'});
  app.api.openSheet('incantesimo-2'); // Cura Ferite
  app.api.sheetState().castSlotLv=3; app.api.renderSheet();
  ok('slot potenziato: effetto dichiarato + dado 6d8+2 in finestrella',
     app.sheetHtml().includes('Effetto potenziato dichiarato')
     &&app.sheetHtml().includes('Tira cura 6d8+2'));
  app.set('cast-slot','3'); app.tap({action:'spell-cast',arg:'2'});
  ok('lancio potenziato consuma slot 3°', c().slotsSpent[2]===1&&c().slotsSpent[0]===0);
  ok('messaggio un solo slot per turno', app.sheetHtml().includes('Un solo slot per turno'));
  app.tap({action:'undo'});
  ok('annulla lancio ripristina slot', c().slotsSpent[2]===0);
  // cura applicabile con modificatore incluso nel tiro
  app.tap({action:'spell-dice',arg:'6d8+2',name:'Cura Ferite',heal:'heal'});
  const before=c().hpCurrent;
  app.tap({action:'apply-heal',arg:'heal'});
  ok('cura applicata a me (tetto PF massimi)', c().hpCurrent>=before&&c().hpCurrent<=c().hpMax);
  // concentrazione: conflitto avvisato prima
  app.api.openSheet('incantesimo-1'); app.set('cast-slot','1');
  app.tap({action:'spell-cast',arg:'1'}); // Marchio del Cacciatore
  ok('concentrazione attiva dopo lancio', c().concentration==='Marchio del Cacciatore');
  app.api.openSheet('incantesimo-4');
  app.tap({action:'spell-add',arg:'4',spell:'benedizione'});
  ok('avviso conflitto concentrazione prima del lancio',
     app.sheetHtml().includes('la concentrazione su Marchio del Cacciatore termina'));
  app.set('cast-slot','1'); app.tap({action:'spell-cast',arg:'4'});
  ok('nuova concentrazione sostituisce la vecchia', c().concentration==='Benedizione');
  app.tap({action:'concentration-stop'});
  ok('interrompi concentrazione', c().concentration==='');
  app.tap({action:'undo'});
  ok('annulla interrompi concentrazione', c().concentration==='Benedizione');
  // danni applicabili a me con assorbimento temporanei
  app.api.openSheet('incantesimo-5');
  app.tap({action:'spell-add',arg:'5',spell:'palla-di-fuoco'});
  app.tap({action:'spell-dice',arg:'8d6',name:'Palla di Fuoco'});
  ok('bottone applica danni a me', app.sheetHtml().includes('Applica i danni a me'));
  const hpBefore=c().hpCurrent;
  app.tap({action:'apply-damage'});
  ok('danni applicati (PF scesi o a 0)', c().hpCurrent<hpBefore||c().hpCurrent===0);
  // lettura lunga: ricerca nel testo
  app.api.openSheet('incantesimo-6');
  app.tap({action:'spell-add',arg:'6',spell:'desiderio'});
  ok('descrizione lunga: paragrafi + cerca nel testo',
     app.sheetHtml().includes('spell-text-search')
     &&(app.sheetHtml().match(/class="spell-text"/g)||[]).length>=3
     &&app.sheetHtml().includes('Concentrazione</span><strong>No'));
  // collegamenti incantatore/slot
  app.api.openSheet('caratteristica-incantatore');
  ok('voce incantatore: riepilogo preparati/slot + collegamenti',
     app.sheetHtml().includes('righe occupate su 30')
     &&app.sheetHtml().includes('Aggiungi incantesimo'));
  app.api.openSheet('slot-1');
  ok('voce slot: preparati di livello + riposi',
     app.sheetHtml().includes('Preparati di livello 1')
     &&app.sheetHtml().includes('Riposo breve'));
  // riposo lungo recupera slot e concentrazione
  app.tap({action:'long-rest'});
  ok('riposo lungo: slot e concentrazione azzerati',
     c().slotsSpent.every(x=>x===0)&&c().concentration==='');
}

console.log(fail?`\nCiclo 5: ${total-fail}/${total} PASS (${fail} FAIL)`:`\nCiclo 5: ${total}/${total} PASS`);
process.exit(fail?1:0);
