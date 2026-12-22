// Test statici prestazioni morph (2026-12-21): vietano nel percorso
// animato scritture layout/paint per frame e verificano durate,
// reduced motion, 109 hotspot / 20 famiglie, salvataggio debounced.
import fs from 'node:fs';
const js=fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../web/app.css',import.meta.url),'utf8');
const hotspots=JSON.parse(fs.readFileSync(new URL('../web/hotspots.json',import.meta.url),'utf8'));
let fail=0; const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+' '+x); if(!c)fail++;};

function extract(name){
  const start=js.indexOf('function '+name+'(');
  if(start<0) throw new Error('manca '+name);
  let depth=0; const i=js.indexOf('{',start);
  for(let j=i;j<js.length;j++){ if(js[j]==='{')depth++; if(js[j]==='}'){depth--; if(!depth)return js.slice(start,j+1);} }
  throw new Error('non chiusa '+name);
}
const morph=extract('morphGhost');
const makeGhost=extract('makeGhost');
const sizeGhost=extract('sizeGhost');
const openSheet=extract('openSheet');
const closeSheet=extract('closeSheet');
const applyTransform=extract('applyTransform');
const drawPanelFrame=extract('drawPanelFrame');

// 1) Percorso animato: SOLO transform/opacity via WAAPI
ok('placeGhost rimosso', !js.includes('placeGhost'));
for(const bad of ['.style.left','.style.top','.style.width','.style.height',
                  'clipPath','.style.filter','backgroundSize','backgroundPosition',
                  'drawFrame','querySelector','getBoundingClientRect','innerHTML'])
  ok('morphGhost senza '+bad, !morph.includes(bad));
ok('morphGhost WAAPI', (morph.match(/\.animate\(/g)||[]).length>=5);
ok('keyframe transform translate3d/scale', morph.includes('translate3d(') && morph.includes('scale(${sx}, ${sy})'));
ok('keyframe opacity layer', morph.includes('cropT') && morph.includes('opacity:String'));
ok('replica contro-scale anti-schiacciamento', morph.includes('counterY') && morph.includes('scale(1, ${counterY})'));
ok('ritaglio scala uniforme', morph.includes('scale(${cs})') && !morph.includes('scale(${cs},'));
ok('niente rAF per frame nel morph', !morph.includes('requestAnimationFrame'));

// 2) Ghost leggero: layout una volta sola, label da coordinate
ok('makeGhost label da labelsFor', makeGhost.includes('ghostLabelsHtml') && js.includes('labelsFor(C(), h.page)'));
ok('makeGhost niente rect sulle label', !makeGhost.includes("querySelectorAll('#labels") && !extract('ghostLabelsHtml').includes('.getBoundingClientRect('));
ok('riferimenti DOM ghost in cache', makeGhost.includes('g._replica=') && makeGhost.includes('g._frame=') && makeGhost.includes('g._crop='));
ok('sagoma/clip statiche a dimensione finale', sizeGhost.includes('drawFrame(g._frame') && sizeGhost.includes('g._clip.style.clipPath'));
ok('ombra layer separato', makeGhost.includes('ghost-shadow') && morph.includes('g._shadow.animate'));
ok('stroke non scalato', js.includes('vector-effect="non-scaling-stroke"'));

// 3) Coreografia e primo frame
const openMs=+js.match(/MORPH_OPEN_MS = (\d+)/)[1];
const closeMs=+js.match(/MORPH_CLOSE_MS = (\d+)/)[1];
ok('apertura 400-460ms', openMs>=400 && openMs<=460, String(openMs));
ok('chiusura 340-380ms', closeMs>=340 && closeMs<=380, String(closeMs));
ok('replica immediata prima dei dettagli', openSheet.indexOf('replicaFor(id)') < openSheet.indexOf('detailsBuild=()=>'));
ok('dettagli dopo primo frame', openSheet.includes('requestAnimationFrame(step)'));
ok('retarget senza salto', js.includes('rectStart') && js.includes('retargetGhost'));
ok('chiusura senza attesa 120ms', !closeSheet.includes('}, 120)') && closeSheet.includes('morphGhost(ghost, to, from, false'));
ok('contenuti opacity/translateY', openSheet.includes("translateY(12px)") && closeSheet.includes("translateY(8px)"));
ok('reduced motion invariato', js.includes("matchMedia('(prefers-reduced-motion: reduce)')")
   && openSheet.includes('reducedMotion()') && closeSheet.includes('reducedMotion()'));
ok('Escape/back/fuori/X', js.includes("e.key === 'Escape'") && js.includes('popstate')
   && js.includes("bindBackdropClose('sheet-backdrop'") && js.includes("bindClick('sheet-close'"));
ok('generazione anti-race tocchi rapidi', js.includes('sheetGen') && js.includes('gen!==sheetGen'));

// 4) Backdrop/ombre/will-change CSS
ok('backdrop scheda niente blur, glass blur solo capsule piccole',
   !/#sheet-backdrop\s*\{[^}]*backdrop-filter/.test(css)
   && !/#bottom-sheet\s*\{[^}]*backdrop-filter/.test(css)
   && (css.match(/backdrop-filter:blur\((\d+)px/g)||[])
      .every(x=>+x.match(/\d+/)[0]<=14)
   && (css.match(/backdrop-filter:blur/g)||[]).length<=10);
ok('backdrop solo opacity', /#sheet-backdrop \{[^}]*transition: opacity/.test(css));
ok('will-change niente left/top/width/height', !/will-change:[^;}]*\b(left|top|width|height)\b/.test(css));
ok('will-change non permanente su sheet/pannello', !/#sheet \{[^}]*will-change/.test(css)
   && !/#bottom-sheet \{[^}]*will-change/.test(css));
ok('ghost transform-origin 0 0 + contain', /\.flip-ghost \{[^}]*transform-origin: 0 0/.test(css)
   && css.includes('contain: strict'));

// 5) Zoom/pan, ResizeObserver, frame pannello
ok('zoom rAF-coalesced', applyTransform.includes('requestAnimationFrame(writeTransform)')
   && js.includes('translate3d(${tx}px, ${ty}px, 0) scale(${scale})'));
ok('pointermove passive', js.includes("}, {passive:true});"));
ok('ResizeObserver fermo durante morph', js.includes('if(morphActive || roRaf) return'));
ok('drawPanelFrame con cache', drawPanelFrame.includes('panelFrameKey') && drawPanelFrame.includes('key===panelFrameKey'));
ok('immagini pagine precaricate/decode', js.includes('preloadPages') && js.includes("im.decoding='async'"));

// 6) Salvataggio debounced con flush, dati intatti
ok('save debounced', js.includes('saveTimer=setTimeout(()=>flushSave(), 220)'));
ok('flush visibility/pagehide/beforeunload', js.includes("visibilityState==='hidden'")
   && js.includes("'pagehide'") && js.includes("'beforeunload'"));
ok('flush azioni critiche', js.includes('save(true); renderLabels();'));
ok('STORE_KEY intatta', js.includes("STORE_KEY = 'scheda-interattiva-v1'"));
ok('coordinate centraggio intatte', js.includes('229.7,28.8') && js.includes('906.5,181.9') && js.includes('236.8+25.15'));

// 7) 109 hotspot, 20 famiglie
ok('109 hotspot', hotspots.length===109);
const shapeFor=eval('('+extract('shapeFor').replace('function shapeFor','function')+')');
const families=new Set(hotspots.map(h=>shapeFor(h.id)));
ok('20 famiglie forma', families.size===20, [...families].join(','));
ok('ogni hotspot ha famiglia', hotspots.every(h=>!!shapeFor(h.id)));

console.log(fail?`\n${fail} FAIL`:'\nALL PASS');
process.exit(fail?1:0);
