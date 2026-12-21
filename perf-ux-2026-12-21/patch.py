import pathlib
root=pathlib.Path.home()/'workspace/scheda-dnd-interattiva/web'
def rep(p,a,b):
 s=p.read_text(); assert a in s,(p,a[:80]); p.write_text(s.replace(a,b,1))
idx=root/'index.html'; css=root/'app.css'; js=root/'app.js'; build=root/'build-single-file.py'
rep(idx,'<button id="btn-p1" class="page-btn active">Pagina 1</button>','<button id="btn-p1" class="page-btn active" aria-label="Pagina 1" aria-current="page">Pagina 1</button>')
rep(idx,'<button id="btn-p2" class="page-btn">Pagina 2</button>','<button id="btn-p2" class="page-btn" aria-label="Pagina 2">Pagina 2</button>')
rep(idx,'<button id="btn-highlight" title="Evidenzia le voci cliccabili">Voci</button>','<button id="btn-search" title="Cerca una voce" aria-label="Cerca una voce">⌕</button>\n  <button id="btn-highlight" title="Evidenzia le voci cliccabili" aria-pressed="false">Voci</button>')
rep(idx,'<img id="sheet-img" alt="Scheda personaggio" draggable="false">','<img id="sheet-img" alt="Scheda personaggio" draggable="false" width="1843" height="2365" fetchpriority="high" decoding="async">')
rep(idx,'<div id="hint">','<div id="hint" role="status" aria-live="polite">')
rep(idx,'<button id="sheet-close" title="Chiudi" aria-label="Chiudi">✕</button>','<button id="sheet-close" title="Chiudi" aria-label="Chiudi">✕</button>\n  <button id="sheet-close-bottom" hidden>Chiudi</button>')
# CSS append
css.write_text(css.read_text()+r'''

/* ============================================================
   Leggibilità/usabilità/velocità (2026-12-21, da ricerca):
   scheda = mappa fedele; pannello = lettura vera. Corpo >=16px,
   controlli >=48px, contrasto AA, focus visibile, numeri
   tabulari. Forma/colore/centraggio approvati invariati.
   ============================================================ */
body { font-family: system-ui, Roboto, 'Noto Sans', Arial, sans-serif; }
#bar { gap:2px; padding-bottom:4px; }
#bar button { min-width:48px; min-height:48px; font-size:15px; padding:8px; }
#bar button:focus-visible, button:focus-visible, input:focus-visible,
textarea:focus-visible, select:focus-visible, label.ghost:focus-within {
  outline:3px solid #7fb0ff; outline-offset:2px;
}
#hint { font-size:13.5px; line-height:1.35; padding:7px 14px; white-space:normal; text-align:center; }
#sheet-content p { font-size:16px; line-height:1.58; }
#sheet-content .spell-text { font-size:17px; line-height:1.68; max-width:68ch; }
#sheet-content .sub { font-size:14.5px; line-height:1.45; color:#444; }
#sheet-content h3 { font-size:17px; }
button.act, button.ghost { min-height:48px; font-size:16px; padding:11px 18px; touch-action:manipulation; }
button.link { min-height:48px; display:inline-flex; align-items:center; justify-content:center; font-size:15.5px; padding:8px 10px; touch-action:manipulation; }
button:disabled { opacity:1; background:#e8e8e8 !important; color:#555 !important; border-color:#999 !important; }
input[type=text], input[type=number], input[type=search], textarea, select.cast-slot {
  font-size:16px; min-height:48px; padding:11px 14px; font-variant-numeric:tabular-nums;
}
textarea { line-height:1.55; }
label.field { font-size:13px; color:#333; margin-top:14px; }
.stepper { min-height:52px; gap:8px; }
.stepper .name { font-size:16px; line-height:1.35; }
.stepper .val { font-size:22px; font-variant-numeric:tabular-nums; }
.stepper button { width:48px; height:48px; flex:0 0 48px; touch-action:manipulation; }
.result { font-size:30px; font-variant-numeric:tabular-nums; }
.result-detail, .small { font-size:14px; line-height:1.5; color:#444; }
.spell-result { min-height:64px; padding:8px 0; }
.spell-result strong { font-size:16.5px; line-height:1.35; }
.spell-result .meta { font-size:13.5px; line-height:1.45; color:#444; margin-top:2px; }
.char-row, .log-row { min-height:56px; }
.char-row .meta { font-size:13.5px; color:#444; }
#dialog { font-size:16px; line-height:1.5; }
#dialog h2 { font-size:24px; }
#sheet-close { width:48px; height:48px; font-size:17px; }
#sheet-close-bottom {
  position:fixed; left:50%; bottom:calc(14px + env(safe-area-inset-bottom));
  transform:translateX(-50%); z-index:55; min-width:132px; min-height:52px;
  border:2px solid #6f6f6f; border-radius:999px; background:#fdfdfd; color:#1c1c1c;
  font:600 16px system-ui,Roboto,Arial,sans-serif; box-shadow:0 8px 24px rgba(30,30,30,.30);
  cursor:pointer; touch-action:manipulation;
}
.tap-feedback {
  position:fixed; z-index:39; pointer-events:none; border:3px solid #1e3a8a;
  border-radius:6px; background:rgba(30,58,138,.14); transform-origin:center;
}
.quick-amounts { display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin:8px 0; }
.quick-amounts button { min-width:56px; }
.spell-meta {
  display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin:10px 0 14px;
}
.spell-meta div { border:1.5px solid #8a8a8a; border-radius:4px; padding:9px 11px; background:#fdfdfd; min-width:0; }
.spell-meta span { display:block; font-size:12.5px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#444; }
.spell-meta strong { display:block; font-size:16px; line-height:1.4; color:#1c1c1c; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
mark.rule-hit { background:#dbe7ff; color:#10265c; padding:0 .12em; border-radius:2px; font-weight:700; }
.search-count { font-size:14px; color:#444; text-align:center; margin:8px 0; }
.voice-result { width:100%; justify-content:space-between !important; text-align:left !important; margin:4px 0; }
.voice-result small { color:#444; font-size:13px; }
@media (max-width:430px) {
  #bar button { font-size:14px; padding:8px 5px; }
  #bar .page-btn { min-width:64px; }
  .spell-meta { grid-template-columns:1fr 1fr; }
}
@media (max-width:380px) {
  #bar .page-btn { min-width:56px; font-size:13.5px; }
  #bar button { min-width:44px; }
  .sheet-scroll { padding-left:18px; padding-right:18px; }
}
''')
s=js.read_text()
# hit expansion + swipe + feedback
s=s.replace("""function hitAt(clientX, clientY){
  const p = toSheet(clientX, clientY);
  const hits = HOTSPOTS.filter(h => h.page === page &&
    p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  hits.sort((a,b) => a.w*a.h - b.w*b.h);
  return hits[0] || null;
}""",
"""const HIT_PRIORITY = id => /^(pf|ca|iniziativa|caratteristica-|ts-|abilita-|arma-|slot-|incantesimo-)/.test(id) ? 0 : 1;
function hitAt(clientX, clientY){
  const p = toSheet(clientX, clientY);
  const exact = HOTSPOTS.filter(h => h.page === page &&
    p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  if(exact.length){
    exact.sort((a,b) => HIT_PRIORITY(a.id)-HIT_PRIORITY(b.id) || a.w*a.h-b.w*b.h);
    return exact[0];
  }
  // Area attiva invisibile allargata: a pagina intera una riga è alta
  // ~9px sul telefono. Vince la casella più vicina al tocco (distanza
  // normalizzata), con priorità alle voci di combattimento a parità.
  const tolX = 26/Math.max(sheetW,1)*1000, tolY = 26/Math.max(sheetH,1)*1000;
  let best=null, bestScore=Infinity;
  for(const h of HOTSPOTS){
    if(h.page!==page) continue;
    const dx=Math.max(h.x-p.x,0,p.x-(h.x+h.w))/tolX;
    const dy=Math.max(h.y-p.y,0,p.y-(h.y+h.h))/tolY;
    const d=Math.hypot(dx,dy);
    if(d>1) continue;
    const score=d + HIT_PRIORITY(h.id)*0.04 + Math.min(h.w*h.h,20000)/2000000;
    if(score<bestScore){ bestScore=score; best=h; }
  }
  return best;
}
function tapFeedback(rect){
  if(!rect || reducedMotion()) return;
  const el=document.createElement('div'); el.className='tap-feedback';
  Object.assign(el.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
  document.body.appendChild(el);
  el.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.06)'}],
    {duration:220,easing:'ease-out'}).onfinish=()=>el.remove();
  setTimeout(()=>el.remove(),300);
}""")
s=s.replace("if(hit){ lastTap = 0; openSheet(hit.id, hotspotRect(hit)); return; }",
"if(hit){ lastTap = 0; const r=hotspotRect(hit); tapFeedback(r); openSheet(hit.id, r); return; }")
# swipe page in endPointer before quick tap: insert after wasSingle check
s=s.replace("""  const wasSingle = pointers.size === 1;
  pointers.delete(e.pointerId);
  if(!wasSingle) return;""",
"""  const wasSingle = pointers.size === 1;
  pointers.delete(e.pointerId);
  if(!wasSingle) return;
  // Swipe orizzontale a vista intera: cambia pagina (pulsanti restano).
  if(scale<=1.01 && downPos && Math.abs(e.clientX-downPos.x)>72 &&
     Math.abs(e.clientX-downPos.x)>Math.abs(e.clientY-downPos.y)*1.6 &&
     Date.now()-(downAt||0)<650){
    setPage(e.clientX<downPos.x ? 2 : 1); return;
  }""")
# page aria + highlight pressed
s=s.replace("""  $('btn-p1').classList.toggle('active', p === 1);
  $('btn-p2').classList.toggle('active', p === 2);""",
"""  $('btn-p1').classList.toggle('active', p === 1);
  $('btn-p2').classList.toggle('active', p === 2);
  $('btn-p1').toggleAttribute('aria-current', p===1);
  $('btn-p2').toggleAttribute('aria-current', p===2);""")
s=s.replace("pageImageSrc = p => (window.SHEET_IMAGES && window.SHEET_IMAGES[p]) || `pagina${p}.jpg`;",
"pageImageSrc = p => (window.SHEET_IMAGES && window.SHEET_IMAGES[p]) || `pagina${p}.webp`;")
s=s.replace("$('btn-highlight').textContent = highlight ? 'Voci ✓' : 'Voci';",
"$('btn-highlight').textContent = highlight ? 'Voci ✓' : 'Voci';\n  $('btn-highlight').setAttribute('aria-pressed', String(highlight));")
# bottom close visibility + focus return/trap basics
s=s.replace("function openSheet(id, sourceRect){",
"let lastFocus=null;\nfunction openSheet(id, sourceRect){\n  if(!currentSheet) lastFocus=document.activeElement;\n  $('sheet-close-bottom').hidden=false;\n  try{ localStorage.setItem('scheda-hint-seen','1'); }catch(e){}")
s=s.replace("function closeSheet(fromPopstate=false){\n  if(!currentSheet) return;",
"function closeSheet(fromPopstate=false){\n  if(!currentSheet) return;\n  $('sheet-close-bottom').hidden=true;")
s=s.replace("$('sheet-close').onclick = () => closeSheet();",
"$('sheet-close').onclick = () => closeSheet();\n$('sheet-close-bottom').onclick = () => closeSheet();")
s=s.replace("""document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ if(!$('dialog-backdrop').hidden) closeDialog(); else closeSheet(); }
});""",
"""document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ if(!$('dialog-backdrop').hidden) closeDialog(); else closeSheet(); }
  if(e.key === 'Tab'){
    const root = !$('dialog-backdrop').hidden ? $('dialog')
      : currentSheet ? $('bottom-sheet') : null;
    if(!root) return;
    const focusable=[...root.querySelectorAll('button,input,textarea,select,[tabindex]:not([tabindex="-1"])')]
      .filter(el=>!el.disabled && el.offsetParent!==null);
    if(!focusable.length) return;
    const first=focusable[0], last=focusable[focusable.length-1];
    if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
});""")
# inputs numeric modes
s=s.replace('<input type="number" id="physical"','<input type="number" inputmode="numeric" enterkeyhint="done" id="physical"')
s=s.replace('<input type="number" id="xp-input"','<input type="number" inputmode="numeric" enterkeyhint="done" id="xp-input"')
s=s.replace('<input type="number" id="hp-amount"','<input type="number" inputmode="numeric" enterkeyhint="done" id="hp-amount"')
# HP quick amounts
s=s.replace("""         <input type="number" inputmode="numeric" enterkeyhint="done" id="hp-amount" value="${sheetState.hpAmount ?? 1}" min="0">""",
"""         <input type="number" inputmode="numeric" enterkeyhint="done" id="hp-amount" value="${sheetState.hpAmount ?? 1}" min="0">
         <div class="quick-amounts" aria-label="Quantità rapide">${[1,5,10,20].map(n=>`<button class="ghost" data-action="hp-amount" data-arg="${n}">${n}</button>`).join('')}</div>""")
# action hp-amount insert before hp case pattern search
if "case 'hp-amount'" not in s:
    s=s.replace("    case 'hp':", "    case 'hp-amount': sheetState.hpAmount=+arg; renderSheet(currentSheet,true); break;\n    case 'hp':",1)
# spell search index/count/input
s=s.replace("""function spellResultsHtml(index){
  const q=norm(sheetState.query||'').trim();
  const lf=sheetState.levelFilter??-1;
  const results=SPELLS.filter(sp=>(lf===-1||sp.level===lf) &&
    (!q || norm(sp.name).includes(q) || norm(sp.school).includes(q) ||
     norm((sp.classes||[]).join(' ')).includes(q))).slice(0,50);
  if(!results.length) return '<p>Nessun incantesimo trovato con questi criteri.</p>';
  return results.map(sp=>""",
"""let SPELL_INDEX=null;
function spellIndex(){
  if(!SPELL_INDEX) SPELL_INDEX=SPELLS.map(sp=>({sp,q:norm(sp.name+' '+sp.school+' '+(sp.classes||[]).join(' '))}));
  return SPELL_INDEX;
}
function spellResultsHtml(index){
  if(!SPELLS.length) return '<p>Caricamento degli incantesimi…</p>';
  const q=norm(sheetState.query||'').trim();
  const lf=sheetState.levelFilter??-1;
  const all=spellIndex().filter(x=>(lf===-1||x.sp.level===lf) && (!q || x.q.includes(q)));
  const results=all.slice(0,40).map(x=>x.sp);
  if(!results.length) return '<p>Nessun incantesimo trovato. Prova con meno lettere o azzera il filtro livello.</p>';
  return `<div class="search-count">${all.length} risultat${all.length===1?'o':'i'}${all.length>results.length?' · primi '+results.length:''}</div>` + results.map(sp=>""")
s=s.replace('<input type="text" id="spell-search"','<input type="search" inputmode="search" enterkeyhint="search" autocomplete="off" aria-label="Cerca incantesimo" id="spell-search"')
# spell meta grid + highlight
s=s.replace("""    html += info(`Tempo di lancio: ${spell.castingTime}\\nGittata: ${spell.range}\\nComponenti: ${spell.components}\\nDurata: ${spell.duration}`
      + (spell.concentration?'\\nConcentrazione: sì':'')
      + (spell.ritual?'\\nRituale: sì':'')
      + (spell.savingThrow?`\\nTiro salvezza: ${spell.savingThrow} (CD ${D.spellDc(c)})`:'')
      + (spell.area?`\\nArea: ${spell.area}`:''));""",
"""    const meta=[['Tempo di lancio',spell.castingTime],['Gittata',spell.range],
      ['Componenti',spell.components],['Durata',spell.duration]];
    if(spell.concentration) meta.push(['Concentrazione','Sì']);
    if(spell.ritual) meta.push(['Rituale','Sì']);
    if(spell.savingThrow) meta.push(['Tiro salvezza',`${spell.savingThrow} · CD ${D.spellDc(c)}`]);
    if(spell.area) meta.push(['Area',spell.area]);
    html += '<div class="spell-meta">' + meta.map(([k,v])=>
      `<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('') + '</div>';""")
s=s.replace("html += `<p class=\"spell-text\">${esc(stripHigherLevels(spell))}</p>`;",
"html += `<p class=\"spell-text\">${highlightRules(stripHigherLevels(spell))}</p>`;")
s=s.replace("html += `<h3>A livelli superiori</h3><p class=\"spell-text\">${esc(spell.higherLevels)}</p>`;",
"html += `<h3>A livelli superiori</h3><p class=\"spell-text\">${highlightRules(spell.higherLevels)}</p>`;")
s=s.replace("function spellResultsHtml(index){",
"""function highlightRules(text){
  return esc(text).replace(/(\\b\\d+d\\d+(?:\\s*[+-]\\s*\\d+)?\\b|\\bCD\\s*\\d+\\b|\\b\\d+(?:[.,]\\d+)?\\s*(?:metri|metro|m)\\b)/gi,
    '<mark class="rule-hit">$1</mark>');
}
function spellResultsHtml(index){""",1)
# lazy spells + hint seen + search voices dialog
s=s.replace("""async function init(){
  if(window.EMBEDDED_HOTSPOTS && window.EMBEDDED_SPELLS){
    HOTSPOTS = window.EMBEDDED_HOTSPOTS;
    SPELLS = window.EMBEDDED_SPELLS;
  } else {
    try{
      const [h, s] = await Promise.all([
        fetch('hotspots.json').then(r => r.json()),
        fetch('spells.json').then(r => r.json())
      ]);
      HOTSPOTS = h; SPELLS = s;
    }catch(e){ showToast('Dati della scheda non caricati: ricarica la pagina.'); return; }
  }
  SPELLS_BY_ID = Object.fromEntries(SPELLS.map(s => [s.id, s]));""",
"""async function loadSpells(){
  if(SPELLS.length) return;
  try{
    if(window.EMBEDDED_SPELLS_GZIP){
      const bin=atob(window.EMBEDDED_SPELLS_GZIP);
      const bytes=Uint8Array.from(bin,ch=>ch.charCodeAt(0));
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      SPELLS=JSON.parse(await new Response(stream).text());
    } else if(window.EMBEDDED_SPELLS) SPELLS=window.EMBEDDED_SPELLS;
    else SPELLS=await fetch('spells.json').then(r=>r.json());
    SPELL_INDEX=null;
    SPELLS_BY_ID = Object.fromEntries(SPELLS.map(s => [s.id, s]));
    if(currentSheet && currentSheet.startsWith('incantesimo-')) renderSheet(currentSheet,true);
  }catch(e){ showToast('Incantesimi non caricati: ricarica la pagina.'); }
}
async function init(){
  if(window.EMBEDDED_HOTSPOTS){
    HOTSPOTS = window.EMBEDDED_HOTSPOTS;
  } else {
    try{ HOTSPOTS = await fetch('hotspots.json').then(r => r.json()); }
    catch(e){ showToast('Dati della scheda non caricati: ricarica la pagina.'); return; }
  }""")
s=s.replace("  setTimeout(()=>{ const h=$('hint'); if(h) h.style.opacity='0'; }, 5000);",
"""  if(window.requestIdleCallback) requestIdleCallback(loadSpells,{timeout:1800});
  else setTimeout(loadSpells,350);
  try{ if(localStorage.getItem('scheda-hint-seen')) $('hint').style.opacity='0'; }catch(e){}
  setTimeout(()=>{ const h=$('hint'); if(h) h.style.opacity='0'; }, 5000);""")
# ensure spell panel triggers load
s=s.replace("function spellRowSheet(index){","function spellRowSheet(index){\n  if(!SPELLS.length) loadSpells();")
# voice search
s=s.replace("window.__scheda=",
"""$('btn-search').onclick = () => {
  const renderList=q=>{
    const query=norm(q||'');
    const list=HOTSPOTS.filter(h=>!query||norm(h.label+' '+h.id).includes(query)).slice(0,80);
    return list.length ? list.map(h=>
      `<button class="ghost voice-result" data-voice="${esc(h.id)}" data-page="${h.page}"><span>${esc(h.label)}</span><small>Pagina ${h.page}</small></button>`).join('')
      : '<p>Nessuna voce trovata.</p>';
  };
  showDialog('<h2>Cerca una voce</h2><input type="search" id="voice-search" inputmode="search" autocomplete="off" placeholder="PF, Furtività, slot, monete…" aria-label="Cerca una voce"><div id="voice-results">'+renderList('')+'</div><div class="row"><button class="act" onclick="closeDialog()">Chiudi</button></div>');
  const input=$('voice-search');
  input.oninput=()=>{ $('voice-results').innerHTML=renderList(input.value); };
  setTimeout(()=>input.focus(),30);
};
document.addEventListener('click', e=>{
  const b=e.target.closest('[data-voice]'); if(!b) return;
  closeDialog(); if(+b.dataset.page!==page) setPage(+b.dataset.page);
  const h=HOTSPOTS.find(x=>x.id===b.dataset.voice);
  if(h) openSheet(h.id, hotspotRect(h));
});
window.__scheda=""")
js.write_text(s)
# build single: webp + gzip spells
b=build.read_text()
b=b.replace("import base64, json, pathlib","import base64, gzip, json, pathlib")
b=b.replace("def b64(p): return 'data:image/jpeg;base64,' + base64.b64encode((root/p).read_bytes()).decode()",
"def b64(p): return 'data:image/webp;base64,' + base64.b64encode((root/p).read_bytes()).decode()")
b=b.replace('f"window.EMBEDDED_SPELLS={spells};\\n"',
'f"window.EMBEDDED_SPELLS_GZIP={json.dumps(base64.b64encode(gzip.compress(spells.encode(),9)).decode())};\\n"')
b=b.replace("b64('pagina1.jpg')","b64('pagina1.webp')").replace("b64('pagina2.jpg')","b64('pagina2.webp')")
build.write_text(b)
print('patched')
