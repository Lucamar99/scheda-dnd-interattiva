// Modalità S Pen / scrittura a mano (2026-12-21).
// Mock Handwriting Recognition API (parole italiane, accenti,
// apostrofi, numeri, alternative), fallback senza API (Samsung +
// trascrizione manuale, nessun OCR simulato), penna vs palmo/dito,
// gomma/annulla/cancella, conferma aggiunge/sostituisce, numeri
// invalidi, campi brevi/blocchi, viewport tablet/telefono statici,
// 109 hotspot e personaggi preservati. DOM minimo Node come gli
// altri cicli: Chromium locale bloccato da policy WebGL, dichiarato.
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

class El{
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.hidden=false;this.value='';
    this.textContent='';this.innerHTML='';this.scrollTop=0;this.clientWidth=390;this.clientHeight=600;
    this.className='';this.attrs={};this.listeners={};this.files=[];this.children=[];
    this.tagName='DIV';this.type='';this.parentNode=null;this.nextSibling=null;
    const set=new Set(); this._classes=set;
    this.classList={add:(...c)=>c.forEach(x=>set.add(x)),remove:(...c)=>c.forEach(x=>set.delete(x)),
      toggle:(c,f)=>{f?set.add(c):set.delete(c)},contains:c=>set.has(c)};}
  setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(t,fn){(this.listeners[t]=this.listeners[t]||[]).push(fn)}
  appendChild(c){this.children.push(c);return c} remove(){} contains(){return false}
  querySelector(){return null} querySelectorAll(){return []}
  getBoundingClientRect(){return{left:0,top:0,width:390,height:600}}
  getClientRects(){return[{}]}
  animate(){return{cancel(){},onfinish:null}} getAnimations(){return[]}
  focus(){if(this._doc)this._doc.activeElement=this} select(){} click(){if(this.onclick)this.onclick()}
  setPointerCapture(){} setSelectionRange(){}
  dispatchEvent(e){(this.listeners[e.type]||[]).forEach(fn=>fn(e));return true}
}
async function boot(opts={}){
  const els=new Map(); const listeners={}; const winListeners={};
  const documentStub={
    getElementById:id=>{if(!els.has(id)){const e=new El(id);e._doc=documentStub;els.set(id,e);}return els.get(id)},
    addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
    querySelector:()=>null, querySelectorAll:()=>[],
    createElement:()=>{const e=new El();e._doc=documentStub;return e;},
    createRange:()=>({selectNodeContents(){},getBoundingClientRect:()=>({width:10,height:10})}),
    contains:()=>true, activeElement:null, body:null, visibilityState:'visible'
  };
  documentStub.body=new El('body'); documentStub.body._doc=documentStub;
  const store=new Map();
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
  if(opts.navigator) sandbox.navigator=opts.navigator;
  if(opts.HandwritingStroke) sandbox.HandwritingStroke=opts.HandwritingStroke;
  sandbox.window=sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js,sandbox);
  await new Promise(r=>setTimeout(r,160));
  const tap=(dataset,attr='action')=>{
    const btn={dataset,getAttribute:()=>null,textContent:''};
    (listeners.click||[]).forEach(fn=>fn({target:{closest:sel=>sel.includes(attr)?btn:null},detail:0}));
  };
  return {sandbox,els,listeners,documentStub,tap,api:sandbox.__scheda,
    pen:sandbox.__scheda.pen,
    C:()=>sandbox.__scheda.state().characters[sandbox.__scheda.state().active],
    sheetHtml:()=>els.get('sheet-content')?.innerHTML||'',
    dialogHtml:()=>els.get('dialog')?.innerHTML||'',
    penHtml:()=>els.get('pen-dialog')?.innerHTML||'',
    el:id=>documentStub.getElementById(id),
    set:(id,v)=>{documentStub.getElementById(id).value=v;}};
}
const fakeField=(over={})=>Object.assign({
  tagName:'INPUT',type:'text',id:'campo',value:'',dataset:{},
  attrs:{},events:[],parentNode:null,nextSibling:null,
  getAttribute(k){return this.attrs[k]??null},
  dispatchEvent(e){this.events.push(e.type);return true},
  focus(){this.focused=true},setSelectionRange(){}
},over);
const strokeEv=(type,x,y,t=0,extra={})=>Object.assign(
  {pointerType:type,pointerId:type==='pen'?7:3,x,y,timeStamp:t,pressure:0.6,tiltX:20,tiltY:-10},extra);

// ---------- A. Statico: overlay, CSS, nessun servizio esterno ----------
{
  ok('overlay penna in index (dialog modale etichettato)',
     html.includes('id="pen-backdrop"')&&html.includes('id="pen-dialog"')
     &&html.includes('aria-labelledby="pen-title"'));
  ok('touch-action none solo sul canvas penna',
     (css.match(/touch-action:none/g)||[]).length===2
     &&css.includes('#pen-canvas')&&/#pen-canvas\{[^}]*touch-action:none/.test(css.replace(/\s+/g,' ')));
  ok('pulsante discreto telefono, testo su tablet >=700px',
     css.includes('.pen-btn-text{display:none}')
     &&/@media\(min-width:700px\)\{[\s\S]*?\.pen-btn-text\{display:inline\}/.test(css.replace(/\s+/g,'')));
  ok('canvas tablet portrait e landscape dedicati',
     css.includes('orientation:portrait')&&css.includes('orientation:landscape')
     &&css.includes('clamp(300px,44dvh,520px)')&&css.includes('clamp(240px,38dvh,420px)'));
  ok('telefono 360px: strumenti/conferme a due colonne, dialog entro viewport',
     css.includes('@media (max-width:520px)')&&css.includes('flex:1 1 42%')
     &&css.includes('width:min(980px,100%)')&&css.includes('max-height:94dvh'));
  ok('carta/inchiostro scheda nel dialog penna',
     /#pen-dialog\{[^}]*background:#fdfdfd/.test(css.replace(/\s+/g,''))
     &&css.includes("strokeStyle='#1e3a8a'")===false&&js.includes("ctx.strokeStyle='#1e3a8a'"));
  ok('reduced motion + forced colors penna',
     css.includes('#pen-dialog{transition:none}')
     &&/forced-colors[\s\S]*#pen-canvas/.test(css));
  ok('motore locale universale dichiarato, nessuna dipendenza Samsung/API',
     js.includes('PP-OCRv5 latin')&&js.includes('ONNX Runtime Web')
     &&js.includes('riconosciuto qui sul dispositivo, senza rete')
     &&js.includes('Scrivi direttamente nella casella')
     &&!js.includes('Riconoscimento nel browser disponibile')
     &&!js.includes('solo riferimento, non riconosce da solo'));
  ok('fallback dichiarato se il motore non parte',
     js.includes('Se il riconoscimento non parte')
     &&js.includes('Scrivi invece nel campo originale')
     &&js.includes('Riconoscimento non riuscito su questo dispositivo'));
  ok('casella unica: canvas primario, testo sistemato in fondo',
     js.includes('class="pen-box"')
     &&js.includes('placeholder="Il testo riconosciuto comparirà qui"')
     &&css.includes('.pen-box{border:2.5px solid #1e3a8a')
     &&css.includes('input#pen-transcript{min-height:64px'));
  ok('nessun invio tratti a servizi esterni nel modulo penna',
     !/myscript|mlkit|fetch\(['"]https?:/i.test(
       js.slice(js.indexOf('Scrittura a mano dentro'),js.indexOf('function renderSheet'))));
  // 2026-12-21 sera: Luca ha chiesto riconoscimento dentro la
  // casella su tutti i tablet: il motore locale incorporato
  // (modello + WASM SIMD e base) porta il file unico a ~18,8 MB.
  // Soglia alzata consapevolmente, avvio scheda invariato
  // (asset decodificati solo alla prima apertura penna).
  ok('file unico contiene motore penna incorporato e resta <19,5MB',
     single.includes('pen-canvas')&&single.includes('Scrivi a mano')
     &&single.includes('EMBEDDED_OCR')
     &&Buffer.byteLength(single)<19500000,Buffer.byteLength(single)+' byte');
  ok('backup v3 invariato',js.includes("version:3"));
}

// ---------- B. Logica pura: numeri, fusione, tipi campo ----------
{
  const app=await boot(); const P=app.pen;
  ok('tipo campo: textarea/numero/ricerca/bonus/testo',
     P.penKindFor(fakeField({tagName:'TEXTAREA'}))==='multiline'
     &&P.penKindFor(fakeField({type:'number'}))==='number'
     &&P.penKindFor(fakeField({type:'search'}))==='search'
     &&P.penKindFor(fakeField({id:'w-bonus'}))==='per-character'
     &&P.penKindFor(fakeField({}))==='text');
  ok('numeri: interi, migliaia italiane, virgola, segno',
     P.parsePenNumber('1250').value===1250
     &&P.parsePenNumber('1.250').value===1250
     &&P.parsePenNumber('7,5').value===7.5
     &&P.parsePenNumber('+5').value===5
     &&P.parsePenNumber(' 42 ').value===42);
  ok('numeri invalidi rifiutati con errore chiaro',
     !P.parsePenNumber('dodici').ok&&!P.parsePenNumber('').ok
     &&!P.parsePenNumber('12a').ok&&/non è un numero valido/.test(P.parsePenNumber('12a').error));
  ok('numeri fuori intervallo rifiutati (min/max)',
     !P.parsePenNumber('0','1','20').ok&&!P.parsePenNumber('21','1','20').ok
     &&P.parsePenNumber('20','1','20').ok);
  ok('fusione breve: aggiungi con spazio / sostituisci',
     P.mergePenText('Arco','lungo','add',false)==='Arco lungo'
     &&P.mergePenText('Arco','Spada corta','replace',false)==='Spada corta'
     &&P.mergePenText('','Guida','add',false)==='Guida');
  ok('fusione blocco: aggiungi a capo / sostituisci',
     P.mergePenText('Prima riga','Seconda riga','add',true)==='Prima riga\nSeconda riga'
     &&P.mergePenText('Vecchio','Nuovo','replace',true)==='Nuovo');
  const f=fakeField({value:'Mira'});
  ok('conferma aggiunge senza sovrascrivere + eventi input/change',
     P.applyPenConfirm(f,'Valombra','add').ok&&f.value==='Mira Valombra'
     &&f.events.join()=== 'input,change');
  ok('conferma sostituisce solo su scelta esplicita',
     P.applyPenConfirm(f,'Alessandro','replace').ok&&f.value==='Alessandro');
  const nf=fakeField({type:'number',value:'9',attrs:{min:'0',max:'999'}});
  const bad=P.applyPenConfirm(nf,'nove','replace');
  ok('numero invalido: campo intatto',!bad.ok&&nf.value==='9');
  ok('numero valido sostituisce (mai somma a testo)',
     P.applyPenConfirm(nf,'1.250','add').ok===false||nf.value==='1250');
  const sf=fakeField({type:'search',value:''});
  ok('ricerca: conferma scrive e scatena input (risultati aggiornati)',
     P.applyPenConfirm(sf,'cura ferite','replace').ok&&sf.value==='cura ferite'
     &&sf.events.includes('input'));
  ok('conferma vuota rifiutata',!P.applyPenConfirm(sf,'  ','replace').ok);
}

// ---------- C. Tratti: penna prioritaria, palmo, gomma, annulla ----------
{
  const app=await boot(); const P=app.pen;
  const s=P.createPenSession();
  ok('dito ammesso finché nessuna penna vista',
     P.penBeginStroke(s,strokeEv('touch',10,10))==='started');
  P.penAddPoint(s,strokeEv('touch',30,12,16));
  ok('penna cancella tratto dito/palmo in corso e prende priorità',
     P.penBeginStroke(s,strokeEv('pen',50,50,32))==='started'
     &&s.current.pointerType==='pen'&&s.penSeen);
  P.penAddPoint(s,strokeEv('pen',90,54,48,{pressure:0.9,tiltX:35}));
  ok('pressione e inclinazione registrate nei punti',
     s.current.points[1].pressure===0.9&&s.current.points[1].tiltX===35);
  ok('palmo/dito ignorati mentre la penna scrive',
     P.penBeginStroke(s,strokeEv('touch',200,200,64,{width:60,height:60}))==='ignored'
     &&P.penAddPoint(s,strokeEv('touch',210,210,80))==='ignored');
  ok('tratto penna confermato',P.penEndStroke(s,strokeEv('pen',90,54,96))==='committed'
     &&s.strokes.length===1);
  ok('dito ignorato anche dopo la penna (sessione)',
     P.penBeginStroke(s,strokeEv('touch',10,90,112))==='ignored');
  const s2=P.createPenSession();
  ok('contatto palmo largo ignorato anche senza penna',
     P.penBeginStroke(s2,strokeEv('touch',10,10,0,{width:80,height:70}))==='ignored');
  ok('mouse ammesso per prove desktop',
     P.penBeginStroke(s2,strokeEv('mouse',10,10))==='started');
  P.penEndStroke(s2,strokeEv('mouse',10,10,16));
  // gomma / annulla / cancella
  const g=P.createPenSession();
  const draw=(y)=>{P.penBeginStroke(g,strokeEv('pen',10,y));P.penAddPoint(g,strokeEv('pen',110,y,16));
    P.penEndStroke(g,strokeEv('pen',110,y,32));};
  draw(20); draw(90);
  ok('due tratti presenti',g.strokes.length===2);
  g.mode='erase';
  ok('gomma tratto rimuove il tratto toccato',
     P.penBeginStroke(g,strokeEv('pen',60,90,48))==='erased'&&g.strokes.length===1);
  ok('annulla ripristina il tratto cancellato con la gomma',
     P.penUndo(g)&&g.strokes.length===2);
  g.mode='pen';
  ok('cancella tutto + annulla ripristina',
     P.penClear(g)&&g.strokes.length===0&&P.penUndo(g)&&g.strokes.length===2);
  ok('annulla tratto rimuove ultimo tratto',
     P.penUndo(g)&&g.strokes.length===1);
}

// ---------- D. Riconoscimento mock: italiano, alternative, hint ----------
{
  const app=await boot(); const P=app.pen;
  class MockStroke{constructor(){this.points=[]}addPoint(p){this.points.push(p)}}
  const seenHints=[];
  const recognizer={startDrawing(hints){seenHints.push(hints);
    return {strokes:[],addStroke(s){this.strokes.push(s)},
      async getPrediction(){return [
        {text:"Città dell'Aquila"}, {text:"Citta dell'Aquila"},
        {text:"Città dell'Aquila"}, {text:'Città dell’Acquila'}];}};}};
  const strokes=[{pointerType:'pen',points:[{x:1,y:2,t:0},{x:9,y:3,t:16}]}];
  const alts=await P.penPredict(strokes,recognizer,'text','',MockStroke,'pen');
  ok('mock italiano: accenti/apostrofi, alternative deduplicate',
     alts[0]==="Città dell'Aquila"&&alts.length===3,alts.join(' | '));
  ok('hint testo: recognitionType text, alternative, stylus, contesto',
     seenHints[0].recognitionType==='text'&&seenHints[0].alternatives===4
     &&seenHints[0].inputType==='stylus');
  const numRec={startDrawing(hints){seenHints.push(hints);
    if(hints.recognitionType==='number') throw new Error('hint non supportato');
    return {addStroke(){},async getPrediction(){return[{text:'1250'},{text:'125O'}];}};}};
  const nums=await P.penPredict(strokes,numRec,'number','',MockStroke,'pen');
  ok('numeri: hint number con graphemeSet, ripiego per-character se rifiutato',
     seenHints.some(h=>h.recognitionType==='number'
       &&Array.isArray(h.graphemeSet)&&h.graphemeSet.includes('0'))
     &&seenHints.some(h=>h.recognitionType==='per-character')
     &&nums[0]==='1250');
  const hints=P.penHints('per-character','+','pen');
  ok('hint per-character per bonus/CD con graphemeSet simboli',
     hints.recognitionType==='per-character'&&hints.graphemeSet.includes('+')
     &&hints.textContext==='+');
  ok('nessun tratto o nessun riconoscitore: nessuna previsione finta',
     (await P.penPredict([],recognizer,'text','',MockStroke)).length===0
     &&(await P.penPredict(strokes,null,'text','',MockStroke)).length===0);
  ok('HandwritingStroke assente: null dichiarato, non crash',
     (await P.penPredict(strokes,recognizer,'text','',null))===null
     || Array.isArray(await P.penPredict(strokes,recognizer,'text','',null)));
  // detect: it-IT non supportato, it sì; alias Chrome; assenza totale
  const calls=[];
  const nav={queryHandwritingRecognizer:async({languages})=>{calls.push(languages[0]);
      return languages[0]==='it'?{textAlternatives:true}:null;},
    createHandwritingRecognizer:async({languages})=>({lang:languages[0]})};
  const found=await P.detectPenRecognizer(nav);
  ok('detect: prova it-IT poi it, crea riconoscitore italiano',
     calls.join()==='it-IT,it'&&found.lang==='it');
  const navAlias={queryHandwritingRecognizerSupport:async()=>({textAlternatives:true}),
    createHandwritingRecognizer:async()=>({ok:true})};
  ok('detect: alias queryHandwritingRecognizerSupport (Chrome)',
     (await P.detectPenRecognizer(navAlias)).lang==='it-IT');
  ok('detect: API assente o create che rifiuta -> null (fallback)',
     (await P.detectPenRecognizer({}))===null
     &&(await P.detectPenRecognizer({createHandwritingRecognizer:async()=>{throw new Error('no')}}))===null
     &&(await P.detectPenRecognizer(null))===null);
}

// ---------- E. Integrazione DOM: pulsante, overlay, fallback, conferma ----------
{
  const app=await boot(); const P=app.pen;
  const inserted=[];
  const parent={classList:{contains:()=>false},
    insertBefore(node){inserted.push(node);}};
  const field=fakeField({id:'edit-name',value:'Mira',parentNode:parent});
  const root={querySelectorAll:()=>[field,
    fakeField({type:'file',id:'import-file',parentNode:parent}),
    fakeField({id:'pen-transcript',dataset:{penSkip:'1'},parentNode:parent})]};
  ok('enhance: pulsante solo sui campi rilevanti (no file, no trascrizione)',
     P.enhancePenButtons(root)===1&&inserted.length===1
     &&inserted[0].children[0].attrs['aria-label'].startsWith('Scrivi a mano'));
  ok('enhance idempotente (niente doppi pulsanti)',
     P.enhancePenButtons(root)===0);
  // overlay con fallback (nessuna API nel sandbox)
  const btn=inserted[0].children[0];
  await P.openPen(field,btn);
  ok('overlay casella unica: canvas prima, testo riconosciuto in fondo',
     app.penHtml().includes('Scrivi direttamente dentro la casella')
     &&app.penHtml().indexOf('id="pen-canvas"')
       <app.penHtml().indexOf('id="pen-transcript"')
     &&app.penHtml().includes('Testo riconosciuto (modificabile)')
     &&app.penHtml().includes('Aggiungi al campo')
     &&app.penHtml().includes('Sostituisci il campo')
     &&app.penHtml().includes('Nel campo ora')
     &&P.state().engine==='local');
  ok('canvas focalizzato subito: si scrive nella casella',
     app.documentStub.activeElement===app.el('pen-canvas'));
  ok('fallback chiuso dichiarato, non percorso primario',
     app.penHtml().includes('Se il riconoscimento non parte')
     &&app.penHtml().includes('qualsiasi tablet'));
  // canvas: penna scrive, dito ignorato
  const canvas=app.el('pen-canvas');
  const fire=(type,ev)=>{(canvas.listeners[type]||[]).forEach(fn=>fn(
    Object.assign({preventDefault(){}},ev)));};
  fire('pointerdown',{pointerType:'pen',pointerId:7,clientX:40,clientY:60,timeStamp:0,pressure:0.7});
  fire('pointermove',{pointerType:'pen',pointerId:7,clientX:120,clientY:64,timeStamp:16,pressure:0.8,
    getCoalescedEvents:()=>[{pointerType:'pen',pointerId:7,clientX:80,clientY:62,timeStamp:8,pressure:0.75},
                            {pointerType:'pen',pointerId:7,clientX:120,clientY:64,timeStamp:16,pressure:0.8}]});
  fire('pointerdown',{pointerType:'touch',pointerId:3,clientX:200,clientY:200,timeStamp:20,width:70,height:70});
  fire('pointerup',{pointerType:'pen',pointerId:7,clientX:120,clientY:64,timeStamp:32});
  ok('canvas Pointer Events + coalesced: un tratto penna, palmo ignorato',
     P.state().session.strokes.length===1
     &&P.state().session.strokes[0].points.length===3);
  app.set('pen-transcript','Spen');
  P.confirmPen('add');
  ok('conferma aggiunge nel campo, overlay chiuso, focus sul campo',
     field.value==='Mira Spen'&&P.state()===null
     &&app.el('pen-backdrop').hidden===true&&field.focused===true);
  ok('personaggio non toccato dalla sola conferma nel campo',
     app.C().name==='Mira Valombra'); // demo invariata finché non si salva
  // Samsung: chiude e mette focus nel campo nativo
  await P.openPen(field,btn);
  field.focused=false;
  P.useSamsungPen();
  ok('campo originale secondario: overlay chiuso, focus nel campo originale',
     P.state()===null&&field.focused===true);
  // Escape/indietro: closePen senza modifiche
  await P.openPen(field,btn);
  app.set('pen-transcript','Non deve entrare');
  P.closePen(true);
  ok('chiusura indietro/Escape: nessuna scrittura nel campo',
     field.value==='Mira Spen'&&P.state()===null);
}

// ---------- F. Riconoscimento locale con motore finto (CTC) ----------
{
  const app=await boot();
  const P=app.pen;
  // Canvas 2d minimo per renderLineTensor nel sandbox Node.
  const origCreate=app.documentStub.createElement;
  app.documentStub.createElement=tag=>{
    const el=origCreate(tag);
    el.getContext=()=>({fillRect(){},beginPath(){},moveTo(){},lineTo(){},
      stroke(){},arc(){},fill(){},setTransform(){},
      getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)})});
    return el;
  };
  const word='Furtività';
  const dict=[...new Set(word.split(''))];
  const C=dict.length+2, T=word.length*2;
  const data=new Float32Array(T*C);
  word.split('').forEach((ch,i)=>{
    data[(i*2)*C+(dict.indexOf(ch)+1)]=0.97;
    data[(i*2+1)*C+0]=0.9;
  });
  P.ocr._setEngineForTest({dict,inputName:'x',
    ort:{Tensor:class{constructor(t,d,dims){this.data=d;this.dims=dims}}},
    session:{run:async()=>({out:{data,dims:[1,T,C]}})}});
  const field=fakeField({id:'voice-search',type:'search',value:''});
  await P.openPen(field,null);
  ok('motore locale dichiarato, canvas primario nella casella',
     app.penHtml().includes('riconosciuto qui sul dispositivo')
     &&app.penHtml().indexOf('id="pen-canvas"')
       <app.penHtml().indexOf('id="pen-transcript"')
     &&P.state().engine==='local');
  P.state().session.strokes.push({pointerType:'pen',points:[{x:10,y:30,t:0},{x:200,y:32,t:16}]});
  await P.runPenPrediction(true);
  ok('riconoscimento riempie testo sistemato nella casella',
     app.el('pen-transcript').value==='Furtività');
  P.confirmPen('replace');
  ok('conferma ricerca scrive nel campo e scatena input',
     field.value==='Furtività'&&field.events.includes('input'));
  P.ocr._setEngineForTest(null);
}

// ---------- G. Campi veri nelle finestrelle/dialoghi + 109 hotspot ----------
{
  const app=await boot();
  const cases=[
    ['nome','edit-name'],['pf','hp-amount'],['livello','xp-input'],
    ['arma-0','w-name'],['monete-3','coin-input'],['privilegi','edit-classFeatures'],
    ['equipaggiamento','edit-equipment']];
  for(const [id,fieldId] of cases){
    app.api.setPage(id==='monete-3'||id==='equipaggiamento'?2:1);
    app.api.openSheet(id);
    ok('finestrella '+id+': campo '+fieldId+' presente per pulsante penna',
       app.sheetHtml().includes('id="'+fieldId+'"'));
    app.api.closeSheet();
  }
  app.api.setPage(2); app.api.openSheet('incantesimo-29');
  ok('riga incantesimo vuota: ricerca incantesimi con campo penna',
     app.sheetHtml().includes('id="spell-search"'));
  app.api.closeSheet();
  app.el('btn-menu').click();
  ok('dialogo personaggi senza campi testo: nessun pulsante penna spurio',
     !app.dialogHtml().includes('pen-btn'));
  let opened=0;
  for(const h of hotspots){ app.api.setPage(h.page); app.api.openSheet(h.id);
    if(app.sheetHtml().length>50) opened++; app.api.closeSheet(); }
  ok('109/109 hotspot aprono con modalità penna attiva',opened===109,opened+'/109');
  ok('personaggi preservati dopo apertura voci',app.C().name==='Mira Valombra');
  // salvataggio esistente resta il percorso per scrivere sulla scheda
  app.api.setPage(1); app.api.openSheet('nome');
  app.set('edit-name','Mira Penna');
  ok('prima del Salva il personaggio è intatto',app.C().name==='Mira Valombra');
  app.tap({action:'save-text',arg:'name'});
  ok('Salva esistente scrive sulla scheda',app.C().name==='Mira Penna');
}

console.log(fail?`\n${fail} FAIL / ${total}`:`\nALL PASS (${total})`);
process.exit(fail?1:0);
