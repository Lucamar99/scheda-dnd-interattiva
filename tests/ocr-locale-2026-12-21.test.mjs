// Riconoscimento scrittura locale universale (2026-12-21 sera).
// Motore vero (PP-OCRv5 latin + ONNX Runtime Web WASM) caricato
// dagli asset incorporati nel file unico, tratti sintetici
// rasterizzati da un canvas 2d minimo Node. Chromium locale
// bloccato da policy WebGL (dichiarato): la prova sul tablet
// resta di Luca, qui si verifica l'intera pipeline reale.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const WEB=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web');
const js=fs.readFileSync(path.join(WEB,'app.js'),'utf8');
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
// Canvas 2d minimo che rasterizza davvero i tratti (pennello tondo).
function rasterCanvas(){
  const el=new El(); el.tagName='CANVAS'; el.width=0; el.height=0;
  el.getContext=()=>{
    const W=el.width,H=el.height;
    const buf=new Uint8ClampedArray(W*H*4).fill(255);
    let sx=1,sy=1,tx=0,ty=0,path=[];
    const ctx={lineWidth:3,fillStyle:'#fff',strokeStyle:'#000',
      setTransform(a,b,c,d,e,f){sx=a;sy=d;tx=e;ty=f;},
      fillRect(){buf.fill(255);},
      beginPath(){path=[];},
      moveTo(x,y){path.push([x*sx+tx,y*sy+ty]);},
      lineTo(x,y){path.push([x*sx+tx,y*sy+ty]);},
      arc(x,y,r){path.push([x*sx+tx,y*sy+ty]);ctx._r=r*sx;},
      fill(){stamp(path[0][0],path[0][1],ctx._r||2);},
      stroke(){
        const r=Math.max(1,(ctx.lineWidth*sx)/2);
        for(let i=1;i<path.length;i++){
          const [x1,y1]=path[i-1],[x2,y2]=path[i];
          const steps=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));
          for(let s2=0;s2<=steps;s2++)
            stamp(x1+(x2-x1)*s2/steps,y1+(y2-y1)*s2/steps,r);
        }
        if(path.length===1) stamp(path[0][0],path[0][1],r);
      },
      getImageData:()=>({data:buf})};
    function stamp(cx,cy,r){
      for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(H-1,cy+r);y++)
        for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(W-1,cx+r);x++)
          if(Math.hypot(x-cx,y-cy)<=r){
            const i=(y*W+x)*4; buf[i]=buf[i+1]=buf[i+2]=0; buf[i+3]=255;
          }
    }
    return ctx;
  };
  return el;
}
async function boot(){
  const els=new Map(); const listeners={}; const winListeners={};
  const documentStub={
    getElementById:id=>{if(!els.has(id)){const e=new El(id);e._doc=documentStub;els.set(id,e);}return els.get(id)},
    addEventListener:(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn)},
    querySelector:()=>null, querySelectorAll:()=>[],
    createElement:tag=>tag==='canvas'?rasterCanvas()
      :(()=>{const e=new El();e._doc=documentStub;return e;})(),
    createRange:()=>({selectNodeContents(){},getBoundingClientRect:()=>({width:10,height:10})}),
    contains:()=>true, activeElement:null, body:null, visibilityState:'visible'
  };
  documentStub.body=new El('body'); documentStub.body._doc=documentStub;
  const store=new Map();
  const m=single.match(/window\.EMBEDDED_OCR=(\{.*?\});\n/);
  const sandbox={
    document:documentStub,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    matchMedia:()=>({matches:true}),
    requestAnimationFrame:cb=>{cb();return 1}, cancelAnimationFrame:()=>{},
    requestIdleCallback:cb=>setTimeout(cb,0),
    history:{pushState(){},back(){}}, location:{search:''},
    Image:class{decode(){return Promise.resolve()}},
    ResizeObserver:class{observe(){}},
    getComputedStyle:()=>({paddingLeft:'28px',paddingRight:'28px',paddingTop:'24px',opacity:'1'}),
    fetch:async url=>String(url).startsWith('blob:')?fetch(url)
      :({ok:true,json:async()=>url.includes('spells')?spells:hotspots}),
    setTimeout, clearTimeout, console, URL, URLSearchParams, Blob, atob, Response, Event,
    TextDecoder, DecompressionStream,
    addEventListener:(t,fn)=>{(winListeners[t]=winListeners[t]||[]).push(fn)},
    removeEventListener:()=>{},
    __dirname:'/tmp', performance, navigator:{hardwareConcurrency:4},
  };
  sandbox.window=sandbox; sandbox.self=sandbox;
  sandbox.EMBEDDED_OCR=m?JSON.parse(m[1]):null;
  vm.createContext(sandbox);
  vm.runInContext(js,sandbox);
  await new Promise(r=>setTimeout(r,200));
  return {sandbox,api:sandbox.__scheda,pen:sandbox.__scheda.pen};
}
// Tratti stampatello sintetici (polilinee in scatola 0..0.7 x 0..1)
const LETTERS={
  O:[Array.from({length:25},(_,i)=>{const a=i/24*Math.PI*2;
      return [0.35+0.32*Math.cos(a),0.5+0.48*Math.sin(a)];})],
  T:[[[0,0],[0.7,0]],[[0.35,0],[0.35,1]]],
  M:[[[0,1],[0,0],[0.35,0.55],[0.7,0],[0.7,1]]],
  I:[[[0.1,0],[0.6,0]],[[0.35,0],[0.35,1]],[[0.1,1],[0.6,1]]],
  R:[[[0,1],[0,0],[0.45,0],[0.62,0.18],[0.62,0.38],[0.45,0.52],[0,0.52]],
     [[0.38,0.52],[0.68,1]]],
  A:[[[0,1],[0.35,0],[0.7,1]],[[0.16,0.62],[0.54,0.62]]],
  '1':[[[0.2,0.18],[0.42,0],[0.42,1]],[[0.15,1],[0.68,1]]],
  '6':[[[0.6,0.08],[0.3,0.3],[0.12,0.62],[0.16,0.9],[0.42,1],[0.64,0.86],
        [0.62,0.62],[0.4,0.52],[0.14,0.64]]],
};
function wordStrokes(word,x0=30,y0=30,h=72,gap=26){
  const strokes=[]; let x=x0;
  for(const ch of word){
    if(ch===' '){x+=h*0.55;continue;}
    (LETTERS[ch]||[]).forEach(line=>{
      strokes.push({pointerType:'pen',points:line.map(([lx,ly],i)=>({
        x:x+lx*h,y:y0+ly*h,t:i*16,pressure:0.65}))});
    });
    x+=h*0.7+gap;
  }
  return strokes;
}

const app=await boot(); const P=app.pen; const O=P.ocr;

// ---------- Logica pura ----------
ok('asset OCR incorporati nel file unico (js/wasm SIMD/base/modello/dizionario)',
   !!(app.sandbox.EMBEDDED_OCR&&app.sandbox.EMBEDDED_OCR.js
     &&app.sandbox.EMBEDDED_OCR.wasmSimd&&app.sandbox.EMBEDDED_OCR.wasm
     &&app.sandbox.EMBEDDED_OCR.model
     &&app.sandbox.EMBEDDED_OCR.dict.length===836));
ok('SIMD rilevata in questo ambiente',O.ocrSimdSupported()===true);
{
  const lines=O.segmentPenLines([
    ...wordStrokes('OTTO',30,30),
    ...wordStrokes('MIRA',30,150),
    {pointerType:'pen',points:[{x:60,y:118,t:0,pressure:0.5}]}, // puntino
  ]);
  ok('segmentazione: due righe, puntino agganciato',lines.length===2,
     lines.length+' righe');
}
ok('correzione dizionario: accenti ripristinati, nomi ignoti intatti',
   O.correctOcrText('Velocita')==='Velocità'
   &&O.correctOcrText('Furtivita')==='Furtività'
   &&O.correctOcrText('Zappaterra')==='Zappaterra'
   &&O.correctOcrText('Palla di Fuoco')==='Palla di Fuoco');
ok('numeri: lettere simili ripulite',
   O.cleanOcrNumber('1O')==='10'&&O.cleanOcrNumber('+7')==='+7'
   &&O.cleanOcrNumber('CD 15')==='15');
{
  const dict=['a','b']; const C=4,T=5;
  const data=new Float32Array(T*C);
  [1,0,3,2,0].forEach((idx,t)=>{data[t*C+idx]=0.9;});
  const r=O.ctcDecode(data,T,C,dict);
  ok('decodifica CTC: blank/spazio/caratteri',r.text==='a b',r.text);
}

// ---------- Motore vero dagli asset incorporati ----------
const t0=Date.now();
const engine=await O.loadOcrEngine();
const loadMs=Date.now()-t0;
ok('motore locale caricato (WASM, niente rete/thread/worker)',
   !!engine&&engine.dict.length===836,'caricamento '+loadMs+' ms, SIMD='+engine.simd);
{
  const t1=Date.now();
  const r=await O.penRecognizeStrokes(wordStrokes('OTTO'),'text');
  const ms=Date.now()-t1;
  ok('riconosce tratti OTTO',/OTTO/i.test(r.text),JSON.stringify(r)+' '+ms+' ms');
  const t2=Date.now();
  const r2=await O.penRecognizeStrokes(wordStrokes('OTTO'),'text');
  ok('seconda riga identica da cache, immediata',
     r2.text===r.text&&(Date.now()-t2)<ms,(Date.now()-t2)+' ms');
}
{
  const r=await O.penRecognizeStrokes(wordStrokes('MIRA'),'text');
  ok('riconosce tratti MIRA',/MIRA/i.test(r.text),JSON.stringify(r));
}
{
  const r=await O.penRecognizeStrokes(
    [...wordStrokes('OTTO',30,30),...wordStrokes('MIRA',30,150)],'multiline');
  ok('testo lungo su due righe riconosciuto in ordine',
     /OTTO/i.test(r.text)&&/MIRA/i.test(r.text)
     &&r.text.indexOf('OTTO')<r.text.indexOf('MIRA'),JSON.stringify(r.text));
}
{
  const r=await O.penRecognizeStrokes(wordStrokes('16'),'number');
  ok('campo numero: 16 riconosciuto e ripulito',r.text==='16',JSON.stringify(r));
}

console.log(fail?`\n${fail} FAIL / ${total}`:`\nALL PASS (${total})`);
process.exit(fail?1:0);
