// Ciclo 1 (2026-12-21): simulazione sessione reale end-to-end.
// Chromium locale non parte (policy WebGL Hatch): si esegue il vero
// web/app.js in Node con DOM minimo e si guidano le azioni come tocchi.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const hotspots=JSON.parse(fs.readFileSync(path.join(WEB,'hotspots.json'),'utf8'));
const spells=JSON.parse(fs.readFileSync(path.join(WEB,'spells.json'),'utf8'));
class El{
  constructor(){this.style={};this.dataset={};this.children=[];this.hidden=false;this.value='';
    this.textContent='';this.innerHTML='';this.scrollTop=0;this.clientWidth=390;this.clientHeight=600;
    this.offsetParent=null;this.className='';
    const set=new Set(); this._classes=set;
    this.classList={add:(...c)=>c.forEach(x=>set.add(x)),remove:(...c)=>c.forEach(x=>set.delete(x)),
      toggle:(c,f)=>{f?set.add(c):set.delete(c)},contains:c=>set.has(c)};}
  setAttribute(){} removeAttribute(){} addEventListener(){} appendChild(c){return c} remove(){}
  querySelector(){return null} querySelectorAll(){return []}
  getBoundingClientRect(){return{left:0,top:0,width:390,height:600}}
  animate(){return{cancel(){},onfinish:null}} getAnimations(){return[]}
  focus(){} select(){} click(){if(this.onclick)this.onclick()}
  setPointerCapture(){}
}
const els=new Map(); const listeners={};
const documentStub={
  getElementById:id=>{if(!els.has(id))els.set(id,new El());return els.get(id)},
  addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
  querySelectorAll:()=>[], createElement:()=>new El(),
  createRange:()=>({selectNodeContents(){},getBoundingClientRect:()=>({width:10,height:10})}),
  activeElement:null, body:new El(), visibilityState:'visible'
};
const store=new Map();
globalThis.document=documentStub;
globalThis.window=globalThis; globalThis.addEventListener=()=>{};
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
globalThis.matchMedia=()=>({matches:true}); // reduced motion: apertura diretta
globalThis.requestAnimationFrame=cb=>{cb();return 1};
globalThis.cancelAnimationFrame=()=>{};
globalThis.history={pushState(){},back(){}};
globalThis.location={search:''};
globalThis.Image=class{decode(){return Promise.resolve()}};
globalThis.ResizeObserver=class{observe(){}};
globalThis.getComputedStyle=()=>({paddingLeft:'28px',paddingRight:'28px',paddingTop:'24px',opacity:'1'});
globalThis.fetch=async url=>({json:async()=>url.includes('spells')?spells:hotspots});
globalThis.confirm=()=>true; globalThis.alert=()=>{};
eval(fs.readFileSync(path.join(WEB,'app.js'),'utf8'));
await new Promise(r=>setTimeout(r,700)); // init + loadSpells
let fail=0; const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+' '+x); if(!c)fail++;};
const S=()=>window.__scheda.state();
const C=()=>S().characters[S().active];
const html=()=>els.get('sheet-content').innerHTML;
const setVal=(id,v)=>{documentStub.getElementById(id).value=String(v)};
function tap(dataset){const btn={dataset};const ev={target:{closest:()=>btn}};
  (listeners.click||[]).forEach(fn=>fn(ev));}
const open=id=>window.__scheda.openSheet(id);

ok('demo Mira caricata', C().name==='Mira Valombra'&&C().hpCurrent===9);
// Iniziativa vantaggio + ispirazione
open('iniziativa'); tap({action:'roll',label:'Iniziativa',bonus:'3',adv:'1'});
ok('iniziativa vantaggio nel registro', S().rollLog[0].label==='Iniziativa'&&/vantaggio/.test(S().rollLog[0].detail));
ok('ispirazione ritira offerta', html().includes('Spendi ispirazione e ritira'));
tap({action:'inspiration-reroll'});
ok('ispirazione spesa e ritiro', C().inspiration===false&&S().rollLog.length>=2);
tap({action:'undo'}); ok('annulla ispirazione', C().inspiration===true);
// Arma critico dado fisico
open('arma-0'); setVal('physical',20);
tap({action:'roll-physical',label:'Attacco Arco lungo',bonus:'5'});
ok('critico segnalato', html().includes('Colpo critico'));
tap({action:'weapon-damage',arg:'0',crit:'1'});
ok('danni critici raddoppiati', html().includes('dadi raddoppiati'));
// Lancio con slot + concentrazione
window.__scheda.setPage(2); open('incantesimo-1');
ok('meta Marchio completi', html().includes('Tempo di lancio')&&html().includes('Concentrazione'));
setVal('cast-slot',1); tap({action:'spell-cast',arg:'1'});
ok('slot consumato + concentrazione', C().slotsSpent[0]===1&&C().concentration==='Marchio del Cacciatore');
// Danni -> tiro concentrazione
window.__scheda.setPage(1); open('pf'); setVal('hp-amount',8);
tap({action:'hp',arg:'damage'});
ok('danni 9->1', C().hpCurrent===1);
ok('tiro concentrazione CD 10 proposto', html().includes('Concentrazione a rischio')&&html().includes('CD 10'));
setVal('conc-physical',18); tap({action:'conc-physical'});
ok('concentrazione mantenuta', C().concentration==='Marchio del Cacciatore'&&html().includes('mantenuta'));
// 0 PF, cura, temporanei, annulla
setVal('hp-amount',5); tap({action:'hp',arg:'damage'});
ok('0 PF concentrazione terminata', C().hpCurrent===0&&C().concentration==='');
setVal('hp-amount',4); tap({action:'hp',arg:'heal'});
ok('cura da 0', C().hpCurrent===4);
setVal('hp-amount',5); tap({action:'hp',arg:'temp'});
setVal('hp-amount',3); tap({action:'hp',arg:'temp'});
ok('temporanei non sommati', C().hpTemp===5&&html().includes('non si sommano'));
tap({action:'undo'}); ok('annulla PF', html().includes('annullata'));
// Condizioni + esaurimento
tap({action:'toggle-condition',arg:'Prono'});
ok('condizione Prono + effetto', C().conditions.includes('Prono')&&html().includes('Svantaggio ai tuoi attacchi'));
tap({action:'step',arg:'exhaustion',delta:'1'});
ok('esaurimento 1', C().exhaustion===1);
open('iniziativa');
ok('penalità esaurimento e condizioni in iniziativa',
  html().includes('Esaurimento 1: -2')&&html().includes('Condizioni attive: Prono'));
// Riposo lungo + annulla
open('pf'); tap({action:'long-rest'});
ok('riposo lungo completo', C().hpCurrent===C().hpMax&&C().slotsSpent.every(x=>x===0)&&C().exhaustion===0&&C().hpTemp===0);
tap({action:'undo'});
ok('annulla riposo lungo', C().hpCurrent===4&&C().exhaustion===1);
// Dadi Vita riposo breve
open('dadi-vita'); const spentBefore=C().hitDiceSpent, hpBefore=C().hpCurrent;
tap({action:'hit-die'});
ok('Dado Vita speso e cura', C().hitDiceSpent===spentBefore+1&&C().hpCurrent>=hpBefore);
// Tiro contro morte
C().hpCurrent=0; open('morte'); tap({action:'death-roll'});
ok('tiro contro morte', C().deathSuccess+C().deathFail>0||C().hpCurrent===1,
  `succ=${C().deathSuccess} fail=${C().deathFail} hp=${C().hpCurrent}`);
tap({action:'undo'});
// Rituale senza slot + potenziato
window.__scheda.setPage(2); open('incantesimo-3');
tap({action:'spell-add',arg:'3',spell:'allarme'});
ok('Allarme aggiunto da compendio', C().spellRows[3].name==='Allarme');
const slotsBefore=JSON.stringify(C().slotsSpent);
tap({action:'spell-cast-ritual',arg:'3'});
ok('rituale senza slot', JSON.stringify(C().slotsSpent)===slotsBefore&&html().includes('nessuno slot consumato'));
// Cura incantesimo applicabile
open('incantesimo-2'); tap({action:'spell-dice',arg:'2d8',name:'Cura Ferite',heal:'heal'});
ok('applica cura offerta', html().includes('Applica la cura a me'));
const hpB=C().hpCurrent; tap({action:'apply-heal',arg:'heal'});
ok('cura applicata ai PF', C().hpCurrent>=hpB);
// Slot usa/recupera, monete
open('slot-1'); tap({action:'use-slot',arg:'1'}); const used=C().slotsSpent[0];
tap({action:'recover-slots'}); ok('slot usa/recupera', used>0&&C().slotsSpent[0]===0);
open('monete-3'); const coinsB=C().coins[3];
tap({action:'step-coin',arg:'3',delta:'10'});
ok('monete +10 e totale MO', C().coins[3]===coinsB+10&&html().includes('Totale in tasca'));
// Calcoli collegati: livello->competenza/Dadi Vita, caratteristica->abilità, scudo->CA
open('livello'); tap({action:'step',arg:'level',delta:'1'});tap({action:'step',arg:'level',delta:'1'});
tap({action:'step',arg:'level',delta:'1'});tap({action:'step',arg:'level',delta:'1'});
ok('livello 5 competenza +3 Dadi Vita 5', C().level===5&&C().profBonus===3&&C().hitDiceMax===5);
open('ca'); const caB=C().armorClass; tap({action:'toggle-shield'});
ok('scudo +2 CA', C().armorClass===caB+2&&C().shield===true);
// 391 incantesimi campioni/meta
const levels=[...new Set(spells.map(s=>s.level))].sort((a,b)=>a-b);
const bad=spells.filter(s=>!s.description||s.description.length<40||!s.castingTime||!s.range||!s.components||!s.duration||!s.school||!s.page);
ok('391 incantesimi livelli 0-9 meta completi', spells.length===391&&levels.length===10&&bad.length===0,
  bad.map(s=>s.name).join(','));
const sample=lv=>spells.find(s=>s.level===lv);
ok('campioni per livello con descrizione', levels.every(lv=>sample(lv).description.length>40),
  levels.map(lv=>sample(lv).name).join(' · '));
console.log(fail?`\n${fail} FAIL`:'\nALL PASS');
process.exit(fail?1:0);
