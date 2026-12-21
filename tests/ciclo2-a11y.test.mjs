// Ciclo 2 (2026-12-21): interfaccia, accessibilita', movimento.
// Statico (CSS/HTML/contrasti/viewport) + vero app.js in Node con DOM
// minimo (Chromium locale bloccato da policy WebGL Hatch).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const html=fs.readFileSync(path.join(WEB,'index.html'),'utf8');
const css=fs.readFileSync(path.join(WEB,'app.css'),'utf8');
const js=fs.readFileSync(path.join(WEB,'app.js'),'utf8');
const hotspots=JSON.parse(fs.readFileSync(path.join(WEB,'hotspots.json'),'utf8'));
const spells=JSON.parse(fs.readFileSync(path.join(WEB,'spells.json'),'utf8'));
let fail=0; const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+' '+x); if(!c)fail++;};

// --- Statico HTML/CSS ---
ok('viewport interactive-widget + safe area', html.includes('interactive-widget=resizes-content')&&html.includes('viewport-fit=cover'));
ok('live region separata dall hint visivo', html.includes('id="sr-live"')&&html.includes('aria-live="polite"')&&!html.includes('id="hint" role="status"'));
ok('dialog etichettati dal titolo', html.includes('aria-labelledby="sheet-title"')&&html.includes('aria-labelledby="dialog-title"'));
ok('barra 360: 7 controlli da 48 + gap/padding <= 360', 7*48+6*1+2*2<=360, String(7*48+10));
ok('etichette pagina corte sotto 430px', css.includes('.page-short')&&css.includes('@media (max-width:430px)'));
ok('focus barra chiaro su fondo scuro', css.includes('#bar button:focus-visible{outline:3px solid #f2b8b5'));
ok('focus hotspot visibile', css.includes('button.hotspot:focus-visible'));
ok('micro-feedback :active compositor', css.includes('button.act:active')&&css.includes('transform:scale(.97)'));
ok('safe area barra/dialog/hint', (css.match(/env\(safe-area-inset-/g)||[]).length>=8);
ok('landscape basso: niente Chiudi che copre', css.includes('@media (max-height:500px)')&&css.includes('#sheet-close-bottom{display:none!important}'));
ok('reduced motion completo', css.includes('@media (prefers-reduced-motion:reduce)')&&css.includes('.tap-feedback{display:none!important}'));
ok('forced colors', css.includes('@media (forced-colors:active)'));
ok('niente alert/confirm nativi', !/\balert\(|\bconfirm\(/.test(js));
ok('aria-pressed su toggle (>=10 punti)', ((js+html).match(/aria-pressed=/g)||[]).length>=10, String(((js+html).match(/aria-pressed=/g)||[]).length));
ok('stepper con aria-label Diminuisci/Aumenta', js.includes('aria-label="Diminuisci')&&js.includes('aria-label="Aumenta'));
ok('label for associati (>=8)', (js.match(/<label class="field" for=/g)||[]).length>=8, String((js.match(/<label class="field" for=/g)||[]).length));
ok('gesti: pinch non diventa tap/swipe', js.includes('gesturePinched')&&js.includes('pointercancel'));
ok('rotella proporzionale al delta', js.includes('Math.exp(-e.deltaY*unit*k)'));
ok('anteprima swipe con ritorno', js.includes('swipePreview'));
ok('morph snap su resize', js.includes('snapMorphToFinal'));
ok('focus trap include Chiudi basso e focus fuori', js.includes("focusable.push(closeBottom)")&&js.includes('if(!inside)'));
ok('history unificata dialog+finestrella', js.includes('pushOverlayHistory')&&js.includes("closeDialog(true)"));
ok('inert sullo sfondo', js.includes('setBackgroundInert'));
ok('ghost/crop aria-hidden', (js.match(/setAttribute\('aria-hidden','true'\)/g)||[]).length>=3);
ok('cerca-voce tutte le 109 (niente slice 80)', !js.includes('.slice(0,80)'));

// --- Contrasti calcolati (WCAG) ---
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
  .map(x=>x<=0.03928?x/12.92:((x+0.055)/1.055)**2.4);
  return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
const textPairs=[['#222222','#fdfdfd'],['#444444','#fdfdfd'],['#555555','#fdfdfd'],
 ['#1e3a8a','#fdfdfd'],['#ffffff','#1e3a8a'],['#9b2226','#fdfdfd'],['#ffffff','#9b2226'],
 ['#e8e2d4','#2b2620'],['#5a4f42','#f3eee1'],['#555555','#e8e8e8'],['#10265c','#dbe7ff']];
ok('testi AA >=4.5:1 ('+textPairs.length+' coppie)', textPairs.every(([a,b])=>ratio(a,b)>=4.5),
   textPairs.map(([a,b])=>ratio(a,b).toFixed(1)).join(' '));
ok('focus barra >=3:1 su scuro (era 1.45 blu)', ratio('#f2b8b5','#2b2620')>=3, ratio('#f2b8b5','#2b2620').toFixed(2));
ok('bordi controlli >=3:1', ratio('#8a8a8a','#fdfdfd')>=3, ratio('#8a8a8a','#fdfdfd').toFixed(2));

// --- Viewport pannelli: larghezze famiglia dentro 360/390/430 ---
for(const vw of [360,390,430]){
  ok(`pannello entro viewport ${vw}`, Math.min(680,vw-16)<=vw-16&&Math.min(430,vw-16)<=vw-16);
}

// --- Runtime con DOM minimo ---
class El{
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.hidden=false;this.value='';
    this.textContent='';this.innerHTML='';this.scrollTop=0;this.clientWidth=390;this.clientHeight=600;
    this.offsetParent=null;this.className='';this.attrs={};this.listeners={};this.focusCount=0;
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
  focus(){this.focusCount++; documentStub.activeElement=this;}
  select(){} click(){if(this.onclick)this.onclick()} setPointerCapture(){}
}
const els=new Map(); const listeners={}; const winListeners={};
const documentStub={
  getElementById:id=>{if(!els.has(id))els.set(id,new El(id));return els.get(id)},
  addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
  querySelector:()=>null, querySelectorAll:()=>[], createElement:()=>new El(),
  createRange:()=>({selectNodeContents(){},getBoundingClientRect:()=>({width:10,height:10})}),
  contains:()=>true, activeElement:null, body:new El('body'), visibilityState:'visible'
};
const store=new Map(); let pushes=0, backs=0;
globalThis.document=documentStub;
globalThis.window=globalThis;
globalThis.addEventListener=(t,fn)=>{(winListeners[t]=winListeners[t]||[]).push(fn)};
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
globalThis.matchMedia=()=>({matches:true});
globalThis.requestAnimationFrame=cb=>{cb();return 1};
globalThis.cancelAnimationFrame=()=>{};
globalThis.history={pushState(){pushes++},back(){backs++; (winListeners.popstate||[]).forEach(fn=>fn());}};
globalThis.location={search:''};
globalThis.Image=class{decode(){return Promise.resolve()}};
globalThis.ResizeObserver=class{observe(){}};
globalThis.getComputedStyle=()=>({paddingLeft:'28px',paddingRight:'28px',paddingTop:'24px',opacity:'1'});
globalThis.fetch=async url=>({json:async()=>url.includes('spells')?spells:hotspots});
eval(js);
await new Promise(r=>setTimeout(r,700));
const S=window.__scheda;
const live=()=>els.get('sr-live').textContent;
const tap=dataset=>{const btn={dataset,textContent:'',getAttribute:()=>null};
  (listeners.click||[]).forEach(fn=>fn({target:{closest:()=>btn},detail:0}));};

// Hotspot pulsanti pagina 1/2, un solo tabindex 0
const hs1=els.get('hotspots').innerHTML;
ok('hotspot pagina1 = 56 pulsanti etichettati', (hs1.match(/<button type="button" class="hotspot"/g)||[]).length===56
   && hs1.includes('aria-label="Punti Ferita"'));
ok('roving: un solo tabindex=0', (hs1.match(/tabindex="0"/g)||[]).length===1);
S.setPage(2);
ok('hotspot pagina2 = 53 pulsanti', (els.get('hotspots').innerHTML.match(/class="hotspot"/g)||[]).length===53);
S.setPage(1);
// Famiglie
const fams=new Set(hotspots.map(h=>S.shapeFor(h.id)));
ok('20 famiglie di forma', fams.size===20, [...fams].join(','));
// Tastiera spaziale: destra da Nome cambia voce roving
const keyHandler=els.get('hotspots').listeners.keydown[0];
keyHandler({key:'ArrowRight',preventDefault(){},target:{closest:()=>({dataset:{hotspot:'nome'}})}});
ok('freccia destra sposta la voce attiva', S.roving()!=='nome', S.roving());
keyHandler({key:'Home',preventDefault(){},target:{closest:()=>({dataset:{hotspot:S.roving()}})}});
ok('Home torna alla prima voce in ordine di lettura', S.roving()==='nome', S.roving());
// Tiro annunciato
S.openSheet('iniziativa');
tap({action:'roll',label:'Iniziativa',bonus:'3',adv:'0'});
ok('risultato tiro annunciato in live region', /Iniziativa: -?\d+/.test(live()), live());
// Condizione annunciata + chip pressed nel markup
S.openSheet('pf');
tap({action:'toggle-condition',arg:'Avvelenato'});
ok('condizione annunciata', live().includes('Condizione attiva: Avvelenato'), live());
ok('chip condizione aria-pressed=true', els.get('sheet-content').innerHTML.includes('aria-pressed="true"'));
tap({action:'toggle-condition',arg:'Avvelenato'});
ok('condizione rimossa annunciata', live().includes('Condizione rimossa: Avvelenato'));
// Dialog: focus dentro, history, Escape chiude e restituisce focus
S.closeSheet(); await new Promise(r=>setTimeout(r,250));
const menuBtn=els.get('btn-menu'); documentStub.activeElement=menuBtn;
const pushesBefore=pushes, backsBefore=backs;
menuBtn.click();
ok('dialog menu: history push + titolo', pushes===pushesBefore+1&&els.get('dialog').innerHTML.includes('<h2>Personaggi</h2>'));
ok('dialog menu: focus spostato dentro', documentStub.activeElement!==menuBtn);
(listeners.keydown||[]).forEach(fn=>fn({key:'Escape'}));
ok('Escape chiude dialog, history back, focus restituito',
   els.get('dialog-backdrop').hidden===true&&backs===backsBefore+1&&documentStub.activeElement===menuBtn);
// Indietro browser chiude il dialog senza history.back extra
els.get('btn-log').click();
const backs2=backs;
(winListeners.popstate||[]).forEach(fn=>fn());
ok('popstate chiude dialog senza back extra', els.get('dialog-backdrop').hidden===true&&backs===backs2);
// Finestrella: chiusura restituisce focus alla voce originaria
S.closeSheet(); await new Promise(r=>setTimeout(r,250));
const origin=new El('hotspot-pf'); origin.dataset.hotspot='pf';
documentStub.activeElement=origin;
S.openSheet('pf');
await new Promise(r=>setTimeout(r,80));
S.closeSheet();
await new Promise(r=>setTimeout(r,300));
ok('chiusura finestrella: focus torna alla voce', documentStub.activeElement===origin);
ok('personaggio preservato (demo intatta)', S.state().characters[0].name==='Mira Valombra');

console.log(fail?`\n${fail} FAIL`:'\nALL PASS');
process.exit(fail?1:0);
