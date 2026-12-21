/* --- Riconoscimento locale universale (2026-12-21) ---
   Motore dentro la scheda, uguale su ogni tablet/browser moderno:
   PP-OCRv5 latin (solo riconoscimento riga) su ONNX Runtime Web
   WASM, senza thread/worker/WebGPU e senza inviare tratti fuori
   dal dispositivo. Niente dipendenza da Samsung S Pen to text,
   tastiere o Handwriting Recognition API del browser.
   Asset pigri: caricati solo al primo tocco su ✎ (mai all'avvio).
   Nel file unico sono incorporati gzip+base64 (EMBEDDED_OCR) e
   decodificati all'uso: funziona offline anche da content://.
   Nella versione cartella/Space sono file separati in ocr/,
   scaricati una volta e poi in cache del browser.
   Variante WASM SIMD se il browser la supporta, altrimenti la
   variante base: stessi risultati, solo più lenta. */
let ocrEnginePromise=null, ocrEngine=null, ocrLineCache=new Map();
function ocrSimdSupported(){
  try{
    return typeof WebAssembly!=='undefined'&&WebAssembly.validate(
      new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,
        10,10,1,8,0,65,0,253,15,253,98,11]));
  }catch(e){ return false; }
}
function ocrB64ToBytes(b64){
  const bin=atob(b64),out=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) out[i]=bin.charCodeAt(i);
  return out;
}
async function ocrGunzip(bytes){
  if(typeof DecompressionStream!=='undefined'&&typeof Blob!=='undefined'
     &&Blob.prototype.stream){
    try{
      const stream=new Blob([bytes]).stream()
        .pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }catch(e){ /* ripiega sul decoder JS puro qui sotto */ }
  }
  return inflateGzipBytes(bytes);
}
async function ocrAssetBytes(key,file){
  const embedded=typeof window!=='undefined'?window.EMBEDDED_OCR:null;
  if(embedded&&embedded[key]) return ocrGunzip(ocrB64ToBytes(embedded[key]));
  const res=await fetch('ocr/'+file,{cache:'force-cache'});
  if(!res.ok) throw new Error('asset OCR non trovato: '+file);
  return new Uint8Array(await res.arrayBuffer());
}
function ocrSetStatus(text){
  const el=typeof document!=='undefined'?$('pen-engine'):null;
  if(el) el.textContent=text;
}
function loadOcrEngine(){
  if(ocrEngine) return Promise.resolve(ocrEngine);
  if(ocrEnginePromise) return ocrEnginePromise;
  ocrEnginePromise=(async()=>{
    const t0=Date.now();
    ocrSetStatus('Preparo il riconoscimento sul dispositivo… '
      +'puoi già scrivere nella casella.');
    const simd=ocrSimdSupported();
    const embedded=typeof window!=='undefined'?window.EMBEDDED_OCR:null;
    const [jsBytes,wasmBytes,modelBytes,dictRaw]=await Promise.all([
      ocrAssetBytes('js','ort.min.js'),
      ocrAssetBytes(simd?'wasmSimd':'wasm',
        simd?'ort-wasm-simd.wasm':'ort-wasm.wasm'),
      ocrAssetBytes('model','latin-rec.onnx'),
      embedded&&embedded.dict?Promise.resolve(embedded.dict)
        :fetch('ocr/dict.json',{cache:'force-cache'}).then(r=>{
            if(!r.ok) throw new Error('dizionario OCR non trovato');
            return r.json(); })
    ]);
    if(!window.ort){
      const code=new TextDecoder().decode(jsBytes);
      (0,eval)(code); // UMD: espone window.ort, nessuno script esterno
    }
    const ort=window.ort;
    if(!ort||!ort.InferenceSession)
      throw new Error('runtime di riconoscimento non avviato');
    ort.env.wasm.numThreads=1;   // niente SharedArrayBuffer/COI
    ort.env.wasm.proxy=false;    // niente worker
    ort.env.wasm.simd=simd;
    const wasmUrl=URL.createObjectURL(
      new Blob([wasmBytes],{type:'application/wasm'}));
    ort.env.wasm.wasmPaths=simd?{'ort-wasm-simd.wasm':wasmUrl}
                               :{'ort-wasm.wasm':wasmUrl};
    const session=await ort.InferenceSession.create(modelBytes,{
      executionProviders:['wasm'],graphOptimizationLevel:'all'});
    const dict=Array.isArray(dictRaw)?dictRaw:JSON.parse(dictRaw);
    ocrEngine={ort,session,dict,simd,loadMs:Date.now()-t0,
               inputName:session.inputNames[0]};
    // Riscaldamento: la prima inferenza vera non paga il JIT WASM.
    try{
      await session.run({[ocrEngine.inputName]:new ort.Tensor(
        'float32',new Float32Array(3*48*96).fill(1),[1,3,48,96])});
    }catch(e){ /* il riscaldamento è facoltativo */ }
    ocrSetStatus('Scrivi direttamente nella casella: il testo viene '
      +'riconosciuto qui sul dispositivo, senza rete.');
    return ocrEngine;
  })().catch(err=>{
    ocrEnginePromise=null; // un nuovo tocco può riprovare
    throw err;
  });
  return ocrEnginePromise;
}
function prewarmPenEngine(){
  // Solo su intenzione esplicita (pointerdown su ✎ o apertura):
  // mai all'avvio della scheda, per non rallentarla.
  loadOcrEngine().catch(()=>{});
  return ocrEnginePromise;
}
/* Decodifica CTC: 0=blank, 1..N caratteri del dizionario,
   N+1=spazio (convenzione PP-OCR con use_space_char). */
function ctcDecode(data,T,C,dict){
  let text='',confSum=0,confN=0,prev=-1;
  for(let t=0;t<T;t++){
    let bi=0,bv=-Infinity;
    const off=t*C;
    for(let c=0;c<C;c++){ const v=data[off+c]; if(v>bv){bv=v;bi=c;} }
    if(bi!==prev&&bi!==0){
      text+=bi===dict.length+1?' ':(dict[bi-1]||'');
      confSum+=bv; confN++;
    }
    prev=bi;
  }
  return {text:text.replace(/\s+/g,' ').trim(),
          confidence:confN?confSum/confN:0};
}
function strokeBBox(stroke){
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  stroke.points.forEach(p=>{
    if(p.x<minX)minX=p.x; if(p.x>maxX)maxX=p.x;
    if(p.y<minY)minY=p.y; if(p.y>maxY)maxY=p.y;
  });
  return {minX,minY,maxX,maxY,w:Math.max(1,maxX-minX),
          h:Math.max(1,maxY-minY),cy:(minY+maxY)/2};
}
/* Segmentazione in righe dai tratti: raggruppa per sovrapposizione
   verticale; puntini/apostrofi piccoli si agganciano alla riga
   più vicina. Righe lunghissime si spezzano ai vuoti tra parole. */
function segmentPenLines(strokes){
  const items=strokes.filter(s=>s.points&&s.points.length)
    .map(s=>({stroke:s,box:strokeBBox(s)}))
    .sort((a,b)=>a.box.cy-b.box.cy);
  const lines=[];
  items.forEach(item=>{
    let best=null,bestScore=Infinity;
    lines.forEach(line=>{
      const overlap=Math.min(item.box.maxY,line.maxY)
                   -Math.max(item.box.minY,line.minY);
      const small=item.box.h<0.42*line.h;
      const ok=overlap>0.32*Math.min(item.box.h,line.h)
        ||(small&&Math.abs(item.box.cy-line.cy)<0.72*line.h);
      if(ok){
        const score=Math.abs(item.box.cy-line.cy);
        if(score<bestScore){bestScore=score;best=line;}
      }
    });
    if(!best){
      best={items:[],minY:item.box.minY,maxY:item.box.maxY,
            cy:item.box.cy,h:item.box.h};
      lines.push(best);
    }
    best.items.push(item);
    best.minY=Math.min(best.minY,item.box.minY);
    best.maxY=Math.max(best.maxY,item.box.maxY);
    best.h=Math.max(1,best.maxY-best.minY);
    best.cy=(best.minY+best.maxY)/2;
  });
  lines.sort((a,b)=>a.cy-b.cy);
  const out=[];
  lines.forEach(line=>{
    const sorted=line.items.slice().sort((a,b)=>a.box.minX-b.box.minX);
    // Spezza ai vuoti grandi se la riga è troppo lunga per il modello.
    let chunk=[sorted[0]];
    const flush=()=>{
      if(!chunk.length) return;
      const minX=Math.min(...chunk.map(i=>i.box.minX));
      const maxX=Math.max(...chunk.map(i=>i.box.maxX));
      const minY=Math.min(...chunk.map(i=>i.box.minY));
      const maxY=Math.max(...chunk.map(i=>i.box.maxY));
      out.push({strokes:chunk.map(i=>i.stroke),
                box:{minX,minY,maxX,maxY,
                     w:Math.max(1,maxX-minX),h:Math.max(1,maxY-minY)}});
      chunk=[];
    };
    for(let i=1;i<sorted.length;i++){
      const prevMaxX=Math.max(...chunk.map(x=>x.box.maxX));
      const chunkW=prevMaxX-Math.min(...chunk.map(x=>x.box.minX));
      const gap=sorted[i].box.minX-prevMaxX;
      if(chunkW>26*line.h&&gap>0.55*line.h) flush();
      chunk.push(sorted[i]);
    }
    flush();
  });
  return out;
}
function penLineHash(line){
  let h=line.strokes.length*2654435761>>>0;
  line.strokes.forEach(s=>{
    h=(h^s.points.length*97)>>>0;
    const pts=s.points;
    [pts[0],pts[pts.length>>1],pts[pts.length-1]].forEach(p=>{
      if(p) h=((h*31)+Math.round(p.x*2)*131+Math.round(p.y*2))>>>0;
    });
  });
  return h.toString(36)+':'+Math.round(line.box.w)+'x'
    +Math.round(line.box.h);
}
/* Rende una riga di tratti come immagine del modello:
   inchiostro nero su bianco, altezza 48, larghezza proporzionale. */
function renderLineTensor(line){
  const box=line.box;
  const padX=0.20*box.h+8,padY=0.18*box.h+4;
  const scale=48/(box.h+2*padY);
  const W=Math.max(96,Math.min(1600,
    Math.round((box.w+2*padX)*scale)));
  const canvas=document.createElement('canvas');
  canvas.width=W; canvas.height=48;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,W,48);
  ctx.strokeStyle='#000000'; ctx.fillStyle='#000000';
  ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.setTransform(scale,0,0,scale,
    (padX-box.minX)*scale,(padY-box.minY)*scale);
  line.strokes.forEach(stroke=>{
    const pts=stroke.points; if(!pts.length) return;
    if(pts.length===1){
      ctx.beginPath();
      ctx.arc(pts[0].x,pts[0].y,Math.max(1.6,1.5/scale),0,Math.PI*2);
      ctx.fill(); return;
    }
    for(let i=1;i<pts.length;i++){
      const p=pts[i],pressure=p.pressure==null?0.5:p.pressure;
      ctx.lineWidth=Math.max(2.2,1.6+3.4*pressure);
      ctx.beginPath(); ctx.moveTo(pts[i-1].x,pts[i-1].y);
      ctx.lineTo(p.x,p.y); ctx.stroke();
    }
  });
  ctx.setTransform(1,0,0,1,0,0);
  const img=ctx.getImageData(0,0,W,48).data;
  const data=new Float32Array(3*48*W);
  for(let i=0;i<48*W;i++){
    const v=(img[i*4]/255-0.5)/0.5; // grigio: canali BGR uguali
    data[i]=v; data[48*W+i]=v; data[2*48*W+i]=v;
  }
  return {data,W};
}
async function ocrRecognizeLine(engine,line){
  const hash=penLineHash(line);
  if(ocrLineCache.has(hash)) return ocrLineCache.get(hash);
  const {data,W}=renderLineTensor(line);
  const out=await engine.session.run({[engine.inputName]:
    new engine.ort.Tensor('float32',data,[1,3,48,W])});
  const tensor=out[Object.keys(out)[0]];
  const result=ctcDecode(tensor.data,tensor.dims[1],tensor.dims[2],
                         engine.dict);
  if(ocrLineCache.size>80) ocrLineCache.clear();
  ocrLineCache.set(hash,result);
  return result;
}
/* Dizionario locale per correggere senza inventare: nomi dei 391
   incantesimi + termini della scheda. Solo correzioni vicine e
   univoche; nomi propri sconosciuti restano come riconosciuti. */
const OCR_TERMS=['Forza','Destrezza','Costituzione','Intelligenza',
  'Saggezza','Carisma','Punti Ferita','Dadi Vita','Classe Armatura',
  'Bonus di Competenza','Iniziativa','Velocità','Percezione Passiva',
  'Ispirazione Eroica','Tiri Salvezza','Abilità','Privilegi','Tratti',
  'Talenti','Equipaggiamento','Sintonia','Monete','Allineamento',
  'Lingue','Aspetto','Storia','Background','Classe','Specie',
  'Sottoclasse','Livello','Incantesimi','Trucchetti','Slot',
  'Concentrazione','Rituale','Vantaggio','Svantaggio','Competenza',
  'Maestria','Attacco','Danni','Guarigione','Resistenza','Immunità',
  'Vulnerabilità','Legale','Neutrale','Caotico','Buono','Malvagio',
  'Umano','Elfo','Nano','Halfling','Tiefling','Dragonide','Gnomo',
  'Mezzelfo','Mezzorco','Guerriero','Mago','Chierico','Ladro',
  'Paladino','Ranger','Barbaro','Bardo','Druido','Monaco','Stregone',
  'Warlock','Artefice','Spada','Arco','Scudo','Armatura','Pozione',
  'Pergamena','Bacchetta','Anello','Amuleto','Mantello','Stivali',
  'Guanti','Elmo','Cintura','Zaino','Torcia','Corda','Razioni'];
let ocrDictCache=null;
function ocrDictionary(){
  if(ocrDictCache) return ocrDictCache;
  const words=new Map();
  const add=w=>{
    const key=String(w||'').toLowerCase();
    if(key.length>=3&&!words.has(key)) words.set(key,String(w));
  };
  OCR_TERMS.forEach(t=>t.split(/\s+/).forEach(add));
  (typeof SPELLS!=='undefined'?SPELLS:[]).forEach(s=>{
    if(s&&s.name) s.name.split(/[\s/]+/).forEach(add);
  });
  ocrDictCache=words;
  return words;
}
function ocrNormalizeWord(w){
  return String(w).toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g,'').replace(/['’]/g,"'");
}
function editDistance(a,b,cap){
  if(Math.abs(a.length-b.length)>cap) return cap+1;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const cur=[i]; let rowMin=i;
    for(let j=1;j<=b.length;j++){
      cur[j]=Math.min(prev[j]+1,cur[j-1]+1,
        prev[j-1]+(a[i-1]===b[j-1]?0:1));
      if(cur[j]<rowMin) rowMin=cur[j];
    }
    if(rowMin>cap) return cap+1;
    prev=cur;
  }
  return prev[b.length];
}
function applyCasePattern(source,target){
  if(source===source.toUpperCase()&&source!==source.toLowerCase())
    return target.toUpperCase();
  if(source[0]===source[0].toUpperCase())
    return target[0].toUpperCase()+target.slice(1);
  return target.toLowerCase();
}
function correctOcrText(text){
  const dict=ocrDictionary();
  if(!dict.size) return text;
  const byNorm=new Map();
  dict.forEach((word,key)=>{
    const n=ocrNormalizeWord(word);
    if(!byNorm.has(n)) byNorm.set(n,word);
  });
  return String(text).replace(/[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g,
    token=>{
      const lower=token.toLowerCase();
      if(dict.has(lower)||token.length<4) return token;
      const norm=ocrNormalizeWord(token);
      // Solo accenti/apostrofo diversi: ripristina la forma nota.
      if(byNorm.has(norm))
        return applyCasePattern(token,byNorm.get(norm));
      const cap=token.length>=8?2:1;
      let best=null,bestD=cap+1,ties=0;
      dict.forEach(word=>{
        const wn=ocrNormalizeWord(word);
        if(wn[0]!==norm[0]) return;
        const d=editDistance(norm,wn,cap);
        if(d<bestD){bestD=d;best=word;ties=1;}
        else if(d===bestD) ties++;
      });
      if(best&&bestD<=cap&&ties===1)
        return applyCasePattern(token,best);
      return token;
    });
}
function cleanOcrNumber(text){
  return String(text||'')
    .replace(/[OoQ]/g,'0').replace(/[lI|!]/g,'1')
    .replace(/−/g,'-').replace(/\s+/g,'')
    .replace(/[^0-9+\-.,/]/g,'');
}
function ocrSpellAlternative(text){
  const norm=ocrNormalizeWord(text).replace(/\s+/g,' ').trim();
  if(norm.length<5||typeof SPELLS==='undefined') return null;
  let best=null,bestD=3;
  SPELLS.forEach(s=>{
    if(!s||!s.name) return;
    const sn=ocrNormalizeWord(s.name).replace(/\s+/g,' ').trim();
    if(sn===norm) { best=null; bestD=0; return; }
    const d=editDistance(norm,sn,2);
    if(d<bestD){bestD=d;best=s.name;}
  });
  return bestD>=1&&bestD<=2?best:null;
}
async function penRecognizeStrokes(strokes,kind){
  const engine=await loadOcrEngine();
  const lines=segmentPenLines(strokes);
  if(!lines.length) return {text:'',raw:'',alternatives:[],
                             confidence:0};
  const parts=[]; let confSum=0;
  for(const line of lines){
    const r=await ocrRecognizeLine(engine,line);
    if(r.text) parts.push(r.text);
    confSum+=r.confidence;
  }
  const raw=parts.join(kind==='multiline'?'\n':' ').trim();
  let text=raw;
  if(kind==='number'||kind==='per-character')
    text=cleanOcrNumber(raw);
  else text=correctOcrText(raw);
  const alternatives=[];
  if(raw&&raw!==text) alternatives.push(raw);
  if(kind!=='number'&&kind!=='per-character'){
    const spell=ocrSpellAlternative(text);
    if(spell&&spell!==text&&!alternatives.includes(spell))
      alternatives.push(spell);
  }
  return {text,raw,alternatives,
          confidence:lines.length?confSum/lines.length:0};
}
