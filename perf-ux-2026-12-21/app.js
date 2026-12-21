'use strict';
/* Scheda D&D interattiva — web app separata da Compagno 5.5.
   Scheda esatta a due pagine, ogni voce cliccabile con finestrella. */

const ABILITIES = ['Forza','Destrezza','Costituzione','Intelligenza','Saggezza','Carisma'];
const SKILLS = [
  ['Atletica',0],['Acrobazia',1],['Furtività',1],['Rapidità di mano',1],
  ['Arcano',3],['Indagare',3],['Natura',3],['Religione',3],['Storia',3],
  ['Addestrare animali',4],['Intuizione',4],['Medicina',4],['Percezione',4],['Sopravvivenza',4],
  ['Inganno',5],['Intimidire',5],['Intrattenere',5],['Persuasione',5]
];
const mod = s => Math.floor((s - 10) / 2);
const signed = v => (v >= 0 ? '+' : '') + v;
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function stripHigherLevels(spell){
  let d=String(spell.description||'');
  if(spell.higherLevels){
    const hl=String(spell.higherLevels).trim();
    const idx=d.indexOf(hl.slice(0,60));
    if(idx>0) d=d.slice(0,idx).trim();
    d=d.replace(/\n*Utilizzo di uno slot incantesimo di livello superiore[\s\S]*$/,'').trim();
  }
  return d;
}

function blankCharacter() {
  return {
    name:'', background:'', clazz:'', species:'', subclass:'', level:1, xp:0,
    armorClass:10, shield:false, hpCurrent:10, hpMax:10, hpTemp:0,
    hitDiceSpent:0, hitDiceMax:1, hitDie:8, deathSuccess:0, deathFail:0,
    profBonus:2, initiativeOverride:null, speed:'9 m', size:'Media',
    scores:[10,10,10,10,10,10], saveProf:[], skillProf:[], skillExpertise:[],
    inspiration:false, training:'',
    weapons:Array.from({length:6},()=>({name:'',bonus:'',damage:'',notes:''})),
    classFeatures:'', speciesTraits:'', feats:'', spellAbility:4,
    slotsTotal:Array(9).fill(0), slotsSpent:Array(9).fill(0),
    spellRows:Array.from({length:30},()=>({level:0,name:'',spellId:'',notes:''})),
    appearance:'', story:'', alignment:'', languages:'', equipment:'', attunement:'',
    coins:[0,0,0,0,0], concentration:''
  };
}
function demoCharacter() {
  const c = blankCharacter();
  Object.assign(c, {
    name:'Mira Valombra', background:'Guida', clazz:'Ranger', species:'Elfo', subclass:'',
    level:1, armorClass:15, hpCurrent:9, hpMax:12, hitDie:10, profBonus:2,
    scores:[10,16,14,11,14,12], saveProf:[0,1],
    skillProf:['Furtività','Percezione','Sopravvivenza','Addestrare animali','Natura'], skillExpertise:['Furtività','Sopravvivenza'],
    inspiration:true,
    training:'Armature leggere e medie, scudi.\nArmi semplici e da guerra.\nStrumenti da cartografo.',
    classFeatures:'Nemico prescelto: Marchio del Cacciatore sempre preparato.\nEsploratore esperto: maestria in due abilità (Furtività e Sopravvivenza).\nMaestria nelle armi: Rallentamento (arco lungo), Vessazione (spada corta).',
    speciesTraits:'Scurovisione 18 m.\nAscendenza fatata: vantaggio contro affascinato.\nTrance: riposo lungo in 4 ore.\nSensi acuti: Percezione.\nLignaggio elfico: incantesimo del lignaggio al livello 3.',
    feats:'Iniziato alla magia (Druido): trucchetti Guida e Artigianato druidico, incantesimo di 1° livello una volta al giorno.',
    appearance:'Mantello verde scuro, arco lungo in legno chiaro, capelli neri raccolti.',
    story:'Guida delle Marche Boscose, conosce sentieri che non compaiono sulle mappe.',
    alignment:'Neutrale buono', languages:'Comune, Elfico, Silvano',
    equipment:'Armatura di cuoio borchiato, arco lungo, 20 frecce, due spade corte, zaino da esploratore, corda (15 m), razioni (5 giorni).'
  });
  c.weapons[0] = {name:'Arco lungo', bonus:'+5', damage:'1d8+3 perforanti', notes:'Rallentamento · gittata 45/180 m'};
  c.weapons[1] = {name:'Spada corta', bonus:'+5', damage:'1d6+3 perforanti', notes:'Vessazione · leggera'};
  c.weapons[2] = {name:'Marchio del Cacciatore', bonus:'CD 12', damage:'+1d6 a ogni colpo', notes:'Concentrazione, 1 ora'};
  c.slotsTotal[0] = 2;
  c.spellRows[0] = {level:0, name:'Guida', spellId:'guida', notes:''};
  c.spellRows[1] = {level:1, name:'Marchio del Cacciatore', spellId:'marchio-del-cacciatore', notes:''};
  c.spellRows[2] = {level:1, name:'Cura Ferite', spellId:'cura-ferite', notes:''};
  c.coins[3] = 15;
  return c;
}

/* Valori derivati */
const D = {
  mod: (c,i) => mod(c.scores[i]),
  save: (c,i) => mod(c.scores[i]) + (c.saveProf.includes(i) ? c.profBonus : 0),
  skill: (c,name) => {
    const a = SKILLS.find(s => s[0] === name)[1];
    return mod(c.scores[a]) + (c.skillExpertise.includes(name) ? c.profBonus*2
      : c.skillProf.includes(name) ? c.profBonus : 0);
  },
  initiative: c => c.initiativeOverride ?? mod(c.scores[1]),
  passive: c => 10 + D.skill(c,'Percezione'),
  spellMod: c => mod(c.scores[c.spellAbility]),
  spellDc: c => 8 + c.profBonus + D.spellMod(c),
  spellAttack: c => c.profBonus + D.spellMod(c)
};

/* Dadi */
function rollDie(sides){ return 1 + Math.floor(Math.random()*sides); }
function rollExpression(expr, label){
  const groups=[...String(expr).matchAll(/(\d+)\s*d\s*(\d+)/gi)];
  if(!groups.length) return null;
  let total=0; const parts=[];
  for(const m of groups){
    const count=Math.min(40,parseInt(m[1])), sides=parseInt(m[2]);
    const rolls=Array.from({length:count},()=>rollDie(sides));
    total+=rolls.reduce((a,b)=>a+b,0);
    parts.push(`${count}d${sides} [${rolls.join(', ')}]`);
  }
  const rest=String(expr).replace(/\d+\s*d\s*\d+/gi,'');
  const bonus=(rest.match(/[+-]\s*\d+/g)||[]).reduce((a,x)=>a+parseInt(x.replace(/\s/g,'')),0);
  total+=bonus;
  return {label, detail:parts.join(' + ')+(bonus?` ${signed(bonus)}`:''), total};
}
function rollD20(label, bonus, advantage=0, physical=null){
  if(physical!=null){
    const p = Math.max(1, Math.min(20, physical));
    return {label, detail:`d20 fisico ${p} ${signed(bonus)}`, total:p+bonus};
  }
  if(advantage>0){ const a=rollDie(20),b=rollDie(20),best=Math.max(a,b);
    return {label, detail:`d20 vantaggio [${a}, ${b}] → ${best} ${signed(bonus)}`, total:best+bonus}; }
  if(advantage<0){ const a=rollDie(20),b=rollDie(20),worst=Math.min(a,b);
    return {label, detail:`d20 svantaggio [${a}, ${b}] → ${worst} ${signed(bonus)}`, total:worst+bonus}; }
  const a=rollDie(20);
  return {label, detail:`d20 ${a} ${signed(bonus)}`, total:a+bonus};
}

/* Stato + salvataggio locale */
const STORE_KEY = 'scheda-interattiva-v1';
let state = { characters:[demoCharacter()], active:0, rollLog:[] };
try {
  const raw = localStorage.getItem(STORE_KEY);
  if(raw){
    const parsed = JSON.parse(raw);
    if(Array.isArray(parsed.characters) && parsed.characters.length){
      state.characters = parsed.characters.map(c => Object.assign(blankCharacter(), c));
      state.active = Math.min(parsed.active||0, state.characters.length-1);
      state.rollLog = Array.isArray(parsed.rollLog) ? parsed.rollLog : [];
    }
  }
} catch(e) { /* localStorage non disponibile: si lavora in memoria */ }
let page = 1, highlight = false, currentSheet = null, undoHp = null;
let SPELLS = [], SPELLS_BY_ID = {}, HOTSPOTS = [];
const C = () => state.characters[state.active];
let noSave=false;
/* Salvataggio debounced: JSON.stringify+localStorage sono sincroni e
   non devono cadere dentro un'animazione o a ogni stepper. Flush
   immediato su azioni critiche (menu/import/export) e quando la
   pagina sta per sparire, così non si perde nulla. */
let saveTimer=null, savePending=false;
function flushSave(force=false){
  if(noSave) return;
  if(!savePending && !force) return;
  clearTimeout(saveTimer); saveTimer=null; savePending=false;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch(e) { showToast('Salvataggio non riuscito: spazio del browser pieno. Esporta un backup.'); }
}
function save(immediate=false){
  if(noSave) return;
  if(immediate){ flushSave(true); return; }
  savePending=true;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>flushSave(), 220);
}
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='hidden') flushSave(); });
window.addEventListener('pagehide', ()=>flushSave());
window.addEventListener('beforeunload', ()=>flushSave());
function showToast(msg){ const h=$('hint'); if(!h) return; h.textContent=msg; h.style.display=''; h.style.opacity='1'; clearTimeout(showToast.t); showToast.t=setTimeout(()=>{h.style.opacity='0';},4200); }
function update(fn){
  const ae=document.activeElement;
  const fid=ae&&ae.id?ae.id:null, fval=fid?ae.value:null;
  const sel=fid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null;
  fn(C()); save(); renderLabels();
  if(currentSheet) renderSheet(currentSheet, true);
  if(fid){ const el=$(fid); if(el){ if(fval!=null && el.value!==fval && !el.dataset.keep) el.value=fval;
    el.focus({preventScroll:true});
    if(sel&&el.setSelectionRange) try{el.setSelectionRange(sel[0],sel[1]);}catch(e){} } }
}
function logRoll(r){ state.rollLog = [r, ...state.rollLog].slice(0,60); save(); }

/* Etichette valori sulla scheda: ogni scritta è ancorata al CENTRO della
   sua casella/riga/colonna stampata (coordinate normalizzate 0-1000,
   misurate sulla scheda reale). add(cx, cy, w, h, ...) definisce la
   casella utile; il testo viene centrato orizzontalmente e verticalmente
   e ridotto automaticamente se troppo lungo per la casella.
   Mappa condivisa e identica con lo Space (client/src/character.ts). */
function labelsFor(c, pg){
  const out = [];
  const add = (cx,cy,w,h,text,size=15,cls='') => {
    if(text !== '' && text != null) out.push({cx,cy,w,h,text:String(text),size,cls});
  };
  const block = (cx,cy,w,h,text,size=11,cls='block') => add(cx,cy,w,h,text,size,cls);
  if(pg === 1){
    // Coordinate misurate sui pixel stampati (audit 2026-12-21):
    // centro ottico dello spazio utile, etichette stampate escluse.
    add(229.7,28.8,360,26,c.name,17,'bold wrap');
    add(139.2,57,190,24,c.background,12.5,'wrap');
    add(329.1,57,160,24,c.clazz,13,'wrap');
    add(138.9,85,190,24,c.species,13,'wrap');
    add(337,85,175,24,c.subclass,13,'wrap');
    add(458.5,39.8,80,36,c.level+'°',25,'bold');
    add(458.5,78.6,64,18,c.xp,11.5);
    add(563,66,72,36,c.armorClass,26,'bold');
    if(c.shield) add(563,98.5,18,18,'◆',11,'red diamond');
    add(668,62.6,100,46,c.hpCurrent,28,'bold'+(c.hpCurrent<=c.hpMax/4?' red':''));
    add(762,47.8,76,24,c.hpTemp>0?'+'+c.hpTemp:'—',15);
    add(762,82.7,76,20,c.hpMax,13.5);
    add(848,47.8,76,24,c.hitDiceSpent,15);
    add(848,82.7,76,20,`${c.hitDiceMax} (d${c.hitDie})`,11.5);
    [905.4,923.6,941.8].forEach((x,i)=>{
      if(i<c.deathSuccess) add(x,62.3,15,15,'◆',10,'red diamond');
      if(i<c.deathFail) add(x,90,15,15,'◆',10,'red diamond');
    });
    add(95.5,194.8,140,44,signed(c.profBonus),30,'bold');
    add(435,181.9,128,34,signed(D.initiative(c)),23,'bold');
    add(592,181.8,128,34,c.speed,21,'bold wrap');
    add(748.5,181.6,128,34,c.size,18,'bold wrap');
    add(906.5,181.9,133,34,D.passive(c),23,'bold');
    // [idx, modCx, modCy, scoreCx, scoreCy, dotCx, bonusCx, rowCenters]
    const blocks=[
      [0,72.9,289.9,126.5,294.2,36.2,60.2,[342,368]],
      [1,72.9,442.2,126.5,446.8,36.2,60.2,[495,520,538,556]],
      [2,72.9,630.6,126.5,635,36.2,60.2,[683]],
      [3,248.9,190.3,302.5,194.5,212.3,237,[243,268,286,304,322,340]],
      [4,248.9,415,302.5,418.9,212.3,237,[467,493,511,529,547,565]],
      [5,248.9,639.3,302.5,643.8,212.3,237,[692,718,736,754,772]]
    ];
    for(const [idx,modCx,modCy,scoreCx,scoreCy,dotCx,bonusCx,rowCenters] of blocks){
      add(modCx,modCy,58,36,signed(D.mod(c,idx)),22,'bold');
      add(scoreCx,scoreCy,42,22,c.scores[idx],15,'bold');
      const rows=[['ts',D.save(c,idx)], ...SKILLS.filter(s=>s[1]===idx).map(s=>[s[0],D.skill(c,s[0])])];
      rows.forEach(([kind,bonus],i)=>{
        const centerY=rowCenters[i] ?? rowCenters[rowCenters.length-1] ?? 0;
        const prof = kind==='ts' ? c.saveProf.includes(idx)
          : c.skillProf.includes(kind)||c.skillExpertise.includes(kind);
        const exp = kind!=='ts' && c.skillExpertise.includes(kind);
        if(prof) add(dotCx,centerY,13,13,'●',9,'red mark'+(exp?' expertise':''));
        add(bonusCx,centerY+0.8,30,18,signed(bonus),12.5,'skill');
      });
    }
    add(95.7,765.5,34,34,c.inspiration?'★':'☆',22,c.inspiration?'red star':'star-empty');
    // Addestramento: rombi armature dai dati testuali, armi e strumenti
    // nelle rispettive sezioni stampate.
    const train=String(c.training||'');
    const low=train.toLowerCase();
    [[104,'legger'],[161,'medi'],[234,'pesant'],[296,'scud']].forEach(([x,key])=>{
      if(low.includes(key)) add(x,837.8,14,14,'◆',10,'red diamond');
    });
    const trainLines=train.split('\n').filter(Boolean);
    const toolLines=trainLines.filter(l=>/strument/i.test(l));
    const weaponLines=trainLines.filter(l=>!/strument/i.test(l) && !/armatur/i.test(l));
    block(183,897,316,50,weaponLines.join('\n'),10.5);
    block(183,961,316,34,toolLines.join('\n'),10.5);
    c.weapons.forEach((w,i)=>{
      const cy=i===0?265.1:288+25.12*(i-1);
      add(464.5,cy,185,22,w.name,12.5);
      add(594.5,cy,74,22,w.bonus,13);
      add(698.5,cy,120,22,w.damage,11.5);
      add(868.5,cy,190,22,w.notes,10.5);
    });
    // Privilegi: due colonne stampate, testo in due colonne con vuoto
    // centrale sulla linea divisoria (mai attraversata).
    block(676,584.5,580,261,c.classFeatures,11.5,'block cols');
    block(513,872,270,212,c.speciesTraits,11);
    block(829.5,872,270,212,c.feats,11);
  } else {
    add(121.5,29.6,200,26,ABILITIES[c.spellAbility],15,'bold');
    add(47.5,76.3,56,28,signed(D.spellMod(c)),17,'bold');
    add(47.5,112,56,28,D.spellDc(c),17,'bold');
    add(47.5,148.2,56,28,signed(D.spellAttack(c)),17,'bold');
    const slotCols=[[312.5,337.8],[452.5,481.4],[582.5,612.4]];
    const slotCy=[117.7,135.7,153.9];
    const slotPrinted=[4,3,3,3,3,2,2,1,1];
    for(let lv=1;lv<=9;lv++){
      const col=slotCols[Math.floor((lv-1)/3)], cy=slotCy[(lv-1)%3];
      const total=c.slotsTotal[lv-1], spent=c.slotsSpent[lv-1];
      if(total>0){
        add(col[0],cy,26,18,total,12,'bold');
        for(let i=0;i<Math.min(total,slotPrinted[lv-1]);i++)
          if(i<spent) add(col[1]+i*15.55,cy,13,13,'◆',9,'red diamond');
      }
    }
    c.spellRows.forEach((row,i)=>{
      if(!row.name) return;
      const cy=236.8+25.15*i, spell=SPELLS_BY_ID[row.spellId];
      add(41,cy,30,20,row.level===0?'T':row.level,12.5);
      add(159.5,cy,185,20,row.name,13,spell&&spell.name===c.concentration?'bold':'');
      if(spell){
        add(281,cy,54,20,spell.castingTime.replace('azione bonus','az. bonus').replace('azione','az.').replace('reazione','reaz.'),9.5);
        add(347,cy,72,20,spell.range.replace(' metri',' m').replace('contatto','cont.'),9.5);
        if(spell.concentration) add(403.5,cy+3.3,13,13,'◆',9,'red diamond');
        if(spell.ritual) add(439.8,cy+3.3,13,13,'◆',9,'red diamond');
        if((spell.components||'').includes('M')) add(475.6,cy+3.3,13,13,'◆',9,'red diamond');
      }
      add(579.5,cy,150,20,row.notes,10.5);
    });
    block(829.5,88,270,86,c.appearance,11);
    block(829.5,269.5,270,175,c.story,11);
    add(829.5,381.5,260,22,c.alignment,12,'wrap');
    block(829.5,463,270,38,c.languages,11.5);
    block(829.5,643,270,222,c.equipment,11);
    String(c.attunement||'').split('\n').slice(0,3).forEach((line,i)=>{
      add(848,[780.1,802.4,828.3][i],230,20,line,11);
    });
    [710.5,769.5,828.5,886.5,945.5].forEach((x,i)=>{
      if(c.coins[i]) add(x,923,44,26,c.coins[i],16,'bold');
    });
  }
  return out;
}
/* Rendering scheda + zoom/pan */
const $ = id => document.getElementById(id);
const stage = $('stage'), sheet = $('sheet'), img = $('sheet-img');
let scale = 1, tx = 0, ty = 0, sheetW = 0, sheetH = 0;

function layout(){
  const r = stage.getBoundingClientRect();
  sheetW = Math.min(r.width, r.height * 1843/2365);
  sheetH = sheetW * 2365/1843;
  sheet.style.width = sheetW + 'px';
  sheet.style.height = sheetH + 'px';
  applyTransform(true);
  renderLabels();
  renderHotspots();
}
/* Zoom/pan: transform-only e coalesced in un rAF (mai una scrittura
   per pointermove); will-change solo mentre si interagisce. */
let transformRaf=null, hintShown=null, sheetWillTimer=null;
function writeTransform(){
  transformRaf=null;
  sheet.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
  const showHint = scale <= 1.01;
  if(showHint!==hintShown){ hintShown=showHint; $('hint').style.display = showHint ? '' : 'none'; }
}
function applyTransform(immediate=false){
  if(immediate){
    if(transformRaf) cancelAnimationFrame(transformRaf);
    writeTransform();
    return;
  }
  if(!transformRaf) transformRaf=requestAnimationFrame(writeTransform);
}
function flushTransform(){ if(transformRaf) applyTransform(true); }
function markSheetAnimating(){
  if(sheet.style.willChange!=='transform') sheet.style.willChange='transform';
  clearTimeout(sheetWillTimer);
  sheetWillTimer=setTimeout(()=>{ sheet.style.willChange=''; }, 350);
}
function resetZoom(){ scale = 1; tx = 0; ty = 0; applyTransform(true); }
function renderHotspots(){
  $('hotspots').innerHTML = HOTSPOTS.filter(h => h.page === page).map(h =>
    `<div class="hotspot" title="${esc(h.label)}" style="left:${h.x/10}%;top:${h.y/10}%;width:${h.w/10}%;height:${h.h/10}%"></div>`
  ).join('');
}
function renderLabels(){
  const fs = sheetW / 1000;
  $('labels').innerHTML = labelsFor(C(), page).map(l =>
    `<div class="label ${l.cls}" data-size="${l.size}" style="left:${(l.cx-l.w/2)/10}%;top:${(l.cy-l.h/2)/10}%;` +
    `width:${l.w/10}%;height:${l.h/10}%;font-size:${l.size*fs}px"><span class="label-text">${esc(l.text)}</span></div>`
  ).join('');
  // Riduzione automatica: valori lunghi restano centrati nella casella.
  // Batch: prima tutte le letture, poi le scritture (niente layout
  // thrash lettura/scrittura alternata per etichetta).
  const els=[...document.querySelectorAll('#labels .label')];
  const range=document.createRange();
  const measure=el=>{ range.selectNodeContents(el); const r=range.getBoundingClientRect();
    return {w:r.width, h:r.height, bw:el.clientWidth, bh:el.clientHeight}; };
  const shrunk=[];
  for(const el of els){
    const m=measure(el);
    if(m.w<=m.bw+1 && m.h<=m.bh+2) continue;
    const size=parseFloat(el.dataset.size)*fs, min=7.5*fs;
    const k=Math.min(m.bw/Math.max(m.w,1), m.bh/Math.max(m.h,1));
    const next=Math.max(min, size*k*0.985);
    if(next<size){ el.style.fontSize=next+'px'; shrunk.push([el,next,min]); }
  }
  for(const [el,size,min] of shrunk){
    const m=measure(el);
    if(m.w<=m.bw+1 && m.h<=m.bh+2) continue;
    const k=Math.min(m.bw/Math.max(m.w,1), m.bh/Math.max(m.h,1));
    el.style.fontSize=Math.max(min, size*k*0.985)+'px';
  }
}
const pageImageSrc = p => (window.SHEET_IMAGES && window.SHEET_IMAGES[p]) || `pagina${p}.jpg`;
let pagesPreloaded=false;
function preloadPages(){
  if(pagesPreloaded) return; pagesPreloaded=true;
  [1,2].forEach(p=>{
    const im=new Image(); im.decoding='async'; im.src=pageImageSrc(p);
    if(im.decode) im.decode().catch(()=>{});
  });
}
function setPage(p){
  page = p;
  img.decoding='async';
  img.src = pageImageSrc(p);
  $('btn-p1').classList.toggle('active', p === 1);
  $('btn-p2').classList.toggle('active', p === 2);
  resetZoom(); renderHotspots(); renderLabels();
}
/* Coordinate schermo -> coordinate scheda normalizzate 0-1000 */
function toSheet(clientX, clientY){
  const r = stage.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  const localX = cx + (clientX - cx - tx) / scale;
  const localY = cy + (clientY - cy - ty) / scale;
  const originX = r.left + (r.width - sheetW)/2;
  const originY = r.top + (r.height - sheetH)/2;
  return { x:(localX-originX)/sheetW*1000, y:(localY-originY)/sheetH*1000 };
}
function hitAt(clientX, clientY){
  const p = toSheet(clientX, clientY);
  const hits = HOTSPOTS.filter(h => h.page === page &&
    p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  hits.sort((a,b) => a.w*a.h - b.w*b.h);
  return hits[0] || null;
}

const pointers = new Map();
let downAt = null, downPos = null, moved = 0, pinchDist = 0, lastTap = 0, lastTapPos = null;
stage.addEventListener('pointerdown', e => {
  markSheetAnimating();
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(pointers.size === 1){ downAt = Date.now(); downPos = {x:e.clientX, y:e.clientY}; moved = 0; }
  if(pointers.size === 2){
    const [a,b] = [...pointers.values()];
    pinchDist = Math.hypot(a.x-b.x, a.y-b.y);
  }
}, {passive:true});
stage.addEventListener('pointermove', e => {
  if(!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(pointers.size === 2){
    const [a,b] = [...pointers.values()];
    const dist = Math.hypot(a.x-b.x, a.y-b.y);
    if(pinchDist > 0){
      const midX = (a.x+b.x)/2, midY = (a.y+b.y)/2;
      zoomAt(midX, midY, dist/pinchDist);
    }
    pinchDist = dist; moved += 10;
  } else if(pointers.size === 1){
    moved += Math.abs(dx) + Math.abs(dy);
    if(scale > 1.01 && moved > 6){ tx += dx; ty += dy; clampPan(); markSheetAnimating(); applyTransform(); }
  }
}, {passive:true});
function endPointer(e){
  const wasSingle = pointers.size === 1;
  pointers.delete(e.pointerId);
  if(!wasSingle) return;
  const quick = Date.now() - (downAt||0) < 400;
  if(moved < 8 && quick){
    const hit = hitAt(e.clientX, e.clientY);
    if(hit){ lastTap = 0; openSheet(hit.id, hotspotRect(hit)); return; }
    const now = Date.now();
    if(now - lastTap < 320 && lastTapPos &&
       Math.hypot(e.clientX-lastTapPos.x, e.clientY-lastTapPos.y) < 40){
      if(scale > 1.2) resetZoom(); else zoomAt(e.clientX, e.clientY, 2.4/scale);
      lastTap = 0;
    } else { lastTap = now; lastTapPos = {x:e.clientX, y:e.clientY}; }
  }
}
stage.addEventListener('pointerup', endPointer, {passive:true});
stage.addEventListener('pointercancel', e => pointers.delete(e.pointerId), {passive:true});
stage.addEventListener('wheel', e => {
  e.preventDefault();
  zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 1/1.15);
}, {passive:false});
function zoomAt(clientX, clientY, factor){
  const r = stage.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  const newScale = Math.max(1, Math.min(4.5, scale * factor));
  const k = newScale / scale;
  tx = (clientX - cx) - (clientX - cx - tx) * k;
  ty = (clientY - cy) - (clientY - cy - ty) * k;
  scale = newScale;
  if(scale <= 1.01){ tx = 0; ty = 0; }
  clampPan(); markSheetAnimating(); applyTransform();
}
function clampPan(){
  const maxX = sheetW * (scale - 1) / 2 + 60;
  const maxY = sheetH * (scale - 1) / 2 + 60;
  tx = Math.max(-maxX, Math.min(maxX, tx));
  ty = Math.max(-maxY, Math.min(maxY, ty));
}
let resizeT=null; window.addEventListener('resize',()=>{clearTimeout(resizeT); resizeT=setTimeout(layout,90);});
if(window.visualViewport) visualViewport.addEventListener('resize',()=>{clearTimeout(resizeT); resizeT=setTimeout(layout,90);});
$('btn-p1').onclick = () => setPage(1);
$('btn-p2').onclick = () => setPage(2);
$('btn-reset').onclick = resetZoom;
$('btn-highlight').onclick = () => {
  highlight = !highlight;
  document.body.classList.toggle('highlight', highlight);
  $('btn-highlight').classList.toggle('on', highlight);
  $('btn-highlight').textContent = highlight ? 'Voci ✓' : 'Voci';
};

/* ============================================================
   Forma e colore della finestrella = casella da cui parte
   (richiesta Luca 2026-12-21: «le finestrelle zoomate siano
   esattamente come quelle da cui partono come forma e colore»).
   Ogni hotspot è assegnato alla geometria stampata reale della
   sua casella (o sotto-casella/riga se contenuta in una più
   grande). La sagoma è ridisegnata in SVG a ogni dimensione:
   si allunga per i dettagli ma resta riconoscibile (scudo,
   cerchio, trapezio, targhetta, angoli ornamentali...).
   Colori campionati dalla scheda: carta #fdfdfd, inchiostro
   #1c1c1c/#555/#8a8a8a, valori blu #1e3a8a, rosso #9b2226
   solo rombi/pallini/stella come stampati.
   ============================================================ */
function shapeFor(id){
  if(['nome','background','classe','specie','sottoclasse'].includes(id)) return 'testata';
  if(id==='livello') return 'livello';
  if(id==='ca') return 'scudo';
  if(id==='pf') return 'pf';
  if(id==='dadi-vita') return 'dadi-vita';
  if(id==='morte') return 'morte';
  if(id==='bonus-competenza') return 'bonus';
  if(['iniziativa','velocita','taglia','percezione-passiva'].includes(id)) return 'stat';
  if(/^caratteristica-\d+$/.test(id)) return 'caratteristica';
  if(id.startsWith('ts-') || id.startsWith('abilita-')) return 'riga-abilita';
  if(id==='ispirazione') return 'ispirazione';
  if(id==='addestramento') return 'addestramento';
  if(id.startsWith('arma-')) return 'riga-arma';
  if(id==='privilegi') return 'riquadro-doppio';
  if(['tratti-specie','talenti','aspetto','storia','lingue','equipaggiamento'].includes(id)) return 'riquadro';
  if(id==='sintonia') return 'sintonia';
  if(id==='caratteristica-incantatore') return 'testata';
  if(['mod-incantatore','cd-incantesimo','attacco-incantesimo'].includes(id)) return 'incantatore-riga';
  if(id.startsWith('slot-')) return 'slot';
  if(id.startsWith('incantesimo-')) return 'riga-incantesimo';
  if(id.startsWith('monete-')) return 'moneta';
  return 'riquadro';
}
/* Silhouette stampata per famiglia, con inset i (per la doppia linea).
   Coordinate in pixel reali: archi e curve non si deformano. */
function silhouette(fam, w, h, i){
  const x0=i, y0=i, x1=w-i, y1=h-i, cx=w/2;
  switch(fam){
    case 'scudo': // scudo CA: lati curvi, punta in basso al centro
      return `M ${x0+7} ${y0+3} Q ${cx} ${y0+12} ${x1-7} ${y0+3} ` +
        `L ${x1-2} ${h*0.36} Q ${x1-5} ${h*0.74} ${cx} ${y1} ` +
        `Q ${x0+5} ${h*0.74} ${x0+2} ${h*0.36} Z`;
    case 'livello': { // cerchio livello allungato: semicerchi sopra/sotto
      const r=Math.max(10,(w/2)-i);
      return `M ${x0} ${y0+r} A ${r} ${r} 0 0 1 ${x1} ${y0+r} ` +
        `L ${x1} ${y1-r} A ${r} ${r} 0 0 1 ${x0} ${y1-r} Z`;
    }
    case 'moneta': // targhetta monete: dentino sopra, punta sotto
      return `M ${x0+3} ${y0+15} L ${cx-10} ${y0+15} L ${cx} ${y0+4} L ${cx+10} ${y0+15} ` +
        `L ${x1-3} ${y0+15} L ${x1-3} ${y1-36} L ${cx} ${y1} L ${x0+3} ${y1-36} Z`;
    case 'stat': case 'bonus': // caselle decorative con fianchi concavi
      return `M ${x0+18} ${y0+2} L ${x1-18} ${y0+2} Q ${x1-2} ${y0+2} ${x1-2} ${y0+18} ` +
        `Q ${x1-16} ${h/2} ${x1-2} ${y1-18} Q ${x1-2} ${y1-2} ${x1-18} ${y1-2} ` +
        `L ${x0+18} ${y1-2} Q ${x0+2} ${y1-2} ${x0+2} ${y1-18} ` +
        `Q ${x0+16} ${h/2} ${x0+2} ${y0+18} Q ${x0+2} ${y0+2} ${x0+18} ${y0+2} Z`;
    case 'ispirazione': // fondo curvo a scodella come stampato
      return `M ${x0+18} ${y0+2} L ${x1-18} ${y0+2} Q ${x1-2} ${y0+2} ${x1-2} ${y0+18} ` +
        `L ${x1-2} ${y1-30} Q ${cx} ${y1+6} ${x0+2} ${y1-30} ` +
        `L ${x0+2} ${y0+18} Q ${x0+2} ${y0+2} ${x0+18} ${y0+2} Z`;
    case 'incantatore-riga': // cella con fianco sinistro inclinato
      return `M ${x0+16} ${y0+2} L ${x1-8} ${y0+2} L ${x1-2} ${y0+8} L ${x1-2} ${y1-8} ` +
        `L ${x1-8} ${y1-2} L ${x0+16} ${y1-2} L ${x0+2} ${y1-16} L ${x0+2} ${y0+16} Z`;
    case 'riga-abilita': case 'slot': case 'riga-arma': case 'riga-incantesimo':
      // riga di tabella: angoli appena smussati, doppie linee orizzontali
      return `M ${x0+8} ${y0+2} L ${x1-8} ${y0+2} L ${x1-2} ${y0+8} L ${x1-2} ${y1-8} ` +
        `L ${x1-8} ${y1-2} L ${x0+8} ${y1-2} L ${x0+2} ${y1-8} L ${x0+2} ${y0+8} Z`;
    default: { // riquadri/testata/pf/dadi/morte/caratteristica: angoli ornamentali ad arco
      const r=Math.max(6,18-i*1.4);
      return `M ${x0+r} ${y0+2} L ${x1-r} ${y0+2} A ${r} ${r} 0 0 1 ${x1-2} ${y0+r} ` +
        `L ${x1-2} ${y1-r} A ${r} ${r} 0 0 1 ${x1-r} ${y1-2} ` +
        `L ${x0+r} ${y1-2} A ${r} ${r} 0 0 1 ${x0+2} ${y1-r} ` +
        `L ${x0+2} ${y0+r} A ${r} ${r} 0 0 1 ${x0+r} ${y0+2} Z`;
    }
  }
}
const ORNAMENT_FAMILIES = ['riquadro','riquadro-doppio','testata','pf','dadi-vita','morte',
  'caratteristica','addestramento','sintonia'];
function frameSVGInner(fam, w, h){
  if(w<8 || h<8) return '';
  const outer=silhouette(fam,w,h,1.5), inner=silhouette(fam,w,h,6.5);
  let ornaments='';
  if(ORNAMENT_FAMILIES.includes(fam)){
    // cerchietti ornamentali negli angoli, come stampati sui riquadri
    const pts=[[13,13],[w-13,13],[13,h-13],[w-13,h-13]];
    ornaments=pts.map(([x,y])=>
      `<circle cx="${x}" cy="${y}" r="3.2" fill="#fdfdfd" stroke="#6f6f6f" stroke-width="1.3" vector-effect="non-scaling-stroke"/>`).join('');
  }
  if(fam==='bonus'){
    // rombo ornamentale in basso al centro, come nella casella stampata
    ornaments+=`<path d="M ${w/2} ${h-16} l 6 6 l -6 6 l -6 -6 Z" fill="#fdfdfd" stroke="#6f6f6f" stroke-width="1.3" vector-effect="non-scaling-stroke"/>`;
  }
  return `<path d="${outer}" fill="#fdfdfd" stroke="#4d4d4d" stroke-width="2.4" vector-effect="non-scaling-stroke"/>` +
    `<path d="${inner}" fill="none" stroke="#9a9a9a" stroke-width="1.1" vector-effect="non-scaling-stroke"/>` + ornaments;
}
function drawFrame(svg, fam, w, h){
  if(!svg) return;
  svg.setAttribute('viewBox', `0 0 ${Math.max(w,1)} ${Math.max(h,1)}`);
  svg.innerHTML = frameSVGInner(fam, w, h);
}
/* Sagoma pannello statica: ridisegnata solo a dimensione stabile o
   cambio famiglia (cache per famiglia+dimensione), mai durante il
   morph e mai a ogni renderSheet se la misura non cambia. */
let panelFrameKey='';
let morphActive=false;
function drawPanelFrame(force=false){
  const box=$('bottom-sheet');
  if(box.hidden) return;
  const r=box.getBoundingClientRect();
  const fam=box.dataset.family||'riquadro';
  const key=fam+'|'+Math.round(r.width)+'x'+Math.round(r.height);
  if(!force && key===panelFrameKey) return;
  panelFrameKey=key;
  drawFrame($('sheet-frame'), fam, r.width, r.height);
  // il contenuto scorre dentro la sagoma: clip sulla stessa forma
  $('sheet-scroll').style.clipPath =
    `path('${silhouette(fam, r.width, r.height, 3)}')`;
}
let frameResizeT=null;
window.addEventListener('resize', ()=>{
  clearTimeout(frameResizeT);
  frameResizeT=setTimeout(()=>{ if(!morphActive) drawPanelFrame(); }, 60);
});
if(window.ResizeObserver){
  let roRaf=null;
  new ResizeObserver(()=>{
    if(morphActive || roRaf) return; // durante il morph: niente ridisegni
    roRaf=requestAnimationFrame(()=>{ roRaf=null; if(!morphActive) drawPanelFrame(); });
  }).observe($('bottom-sheet'));
}

/* Replica della casella stampata: etichetta in inchiostro e valore
   blu nella stessa posizione relativa dell'originale, in testa
   alla finestrella; i contenuti approfonditi stanno sotto. */
function replicaFor(id){
  const c=C(), fam=shapeFor(id);
  const L=t=>`<h2 class="rep-label">${esc(t)}</h2>`;
  const SL=t=>`<div class="rep-sublabel">${esc(t)}</div>`;
  const V=(t,cls='big')=>`<div class="rep-value ${cls}">${esc(t)}</div>`;
  const dia=(on,n)=>`<span class="rep-diamonds">${Array.from({length:n},(_,i)=>
    `<span class="${i<on?'':'off'}">◆</span>`).join('')}</span>`;
  const excerpt=(t,n=170)=>{ t=String(t||'').trim();
    return t.length>n ? t.slice(0,n-1).trimEnd()+'…' : t; };
  let inner='';
  if(fam==='testata'){
    const map={nome:['Nome del personaggio',c.name],background:['Background',c.background],
      classe:['Classe',c.clazz],specie:['Specie',c.species],sottoclasse:['Sottoclasse',c.subclass],
      'caratteristica-incantatore':['Caratteristica da incantatore',ABILITIES[c.spellAbility]]};
    const [label,value]=map[id]||[id,''];
    inner=V(value||'—','mid')+'<div class="rep-line"></div>'+L(label);
    return `<div class="replica testata">${inner}</div>`;
  }
  if(id==='livello'){
    inner=V(c.level+'°')+SL('Livello')+'<div class="rep-line"></div>'
      +V(c.xp,'mid')+SL('PE');
  } else if(id==='ca'){
    inner=L('Classe')+L('Armatura')+V(c.armorClass)
      +`<div class="rep-sublabel">Scudo ${c.shield?'<span style="color:#9b2226">◆</span>':'◇'}</div>`;
  } else if(id==='pf'){
    inner=L('Punti Ferita')+`<div class="rep-cells">
      <div class="rep-cell">${V(c.hpCurrent)}${SL('Correnti')}</div>
      <div class="rep-cell">${V(c.hpTemp>0?'+'+c.hpTemp:'—','small')}${SL('Temporanei')}
        <div class="rep-line"></div>${V(c.hpMax,'small')}${SL('Massimi')}</div></div>`;
  } else if(id==='dadi-vita'){
    inner=L('Dadi Vita')+V(c.hitDiceSpent,'mid')+SL('Spesi')+'<div class="rep-line"></div>'
      +V(`${c.hitDiceMax} (d${c.hitDie})`,'mid')+SL('Massimi');
  } else if(id==='morte'){
    inner=L('Tiri Salvezza')+`<div class="rep-rows">
      <div class="rep-rowline">${dia(c.deathSuccess,3)}${SL('Successi')}</div>
      <div class="rep-rowline">${dia(c.deathFail,3)}${SL('Fallimenti')}</div></div>`;
  } else if(id==='bonus-competenza'){
    inner=L('Bonus di competenza')+V(signed(c.profBonus));
  } else if(fam==='stat'){
    const map={iniziativa:['Iniziativa',signed(D.initiative(c))],
      velocita:['Velocità',c.speed],taglia:['Taglia',c.size],
      'percezione-passiva':['Percezione passiva',D.passive(c)]};
    const [label,value]=map[id];
    inner=L(label)+V(value, String(value).length>6?'mid':'big');
  } else if(fam==='caratteristica'){
    const idx=+id.split('-')[1];
    inner=L(ABILITIES[idx])+`<div class="rep-ability">
      <div class="rep-trap-wrap"><div class="rep-circle">${esc(signed(D.mod(c,idx)))}</div>${SL('Modificatore')}</div>
      <div class="rep-trap-wrap"><div class="rep-trap"><span>${esc(c.scores[idx])}</span></div>${SL('Punteggio')}</div>
      </div>`;
  } else if(fam==='riga-abilita'){
    let name,bonus,prof,exp=false,bold=false;
    if(id.startsWith('ts-')){
      const idx=+id.split('-')[1];
      name='Tiro salvezza'; bonus=D.save(c,idx); prof=c.saveProf.includes(idx); bold=true;
      inner=''; // etichetta completa per screen reader sotto
      const full='Tiro salvezza su '+ABILITIES[idx];
      return `<div class="replica riga-abilita"><div class="rep-rowline">
        <span class="rep-dot ${prof?'on':''}"></span>
        <span class="rep-bonus">${esc(signed(bonus))}</span>
        <h2 class="rep-name bold" aria-label="${esc(full)}">${esc(name)}</h2></div>
        ${SL(ABILITIES[idx])}</div>`;
    }
    name=id.slice('abilita-'.length); bonus=D.skill(c,name);
    prof=c.skillProf.includes(name)||c.skillExpertise.includes(name);
    exp=c.skillExpertise.includes(name);
    const ability=ABILITIES[SKILLS.find(s=>s[0]===name)[1]];
    return `<div class="replica riga-abilita"><div class="rep-rowline">
      <span class="rep-dot ${exp?'on exp':prof?'on':''}"></span>
      <span class="rep-bonus">${esc(signed(bonus))}</span>
      <h2 class="rep-name">${esc(name)}</h2></div>${SL(ability)}</div>`;
  } else if(id==='ispirazione'){
    inner=L('Ispirazione')+L('Eroica')
      +`<div class="rep-star ${c.inspiration?'':'off'}">★</div>`;
  } else if(id==='addestramento'){
    const low=String(c.training||'').toLowerCase();
    const armor=[['Leggere','legger'],['Medie','medi'],['Pesanti','pesant'],['Scudi','scud']]
      .map(([t,k])=>`<span><span class="rep-dia ${low.includes(k)?'':'off'}">◆</span> ${t}</span>`).join('');
    inner=L('Addestramento e competenza')+L("nell'equipaggiamento")
      +`<div class="rep-armor">${armor}</div>`
      +(excerpt(c.training,150)?`<div class="rep-hand" style="text-align:center;white-space:pre-wrap">${esc(excerpt(c.training,150))}</div>`:'');
    return `<div class="replica addestramento">${inner}</div>`;
  } else if(fam==='riga-arma'){
    const w=c.weapons[+id.split('-')[1]];
    inner=L('Armi & trucchetti da combattimento')
      +`<div class="rep-table" style="grid-template-columns:1.5fr .8fr 1.2fr 1.5fr">
        <div class="th">Nome</div><div class="th">Bonus att. / CD</div>
        <div class="th">Danno &amp; Tipo</div><div class="th">Note</div>
        <div class="td">${esc(w.name||'—')}</div><div class="td">${esc(w.bonus||'—')}</div>
        <div class="td">${esc(w.damage||'—')}</div><div class="td">${esc(w.notes||'—')}</div></div>`;
  } else if(fam==='riquadro-doppio'){
    const t=excerpt(c.classFeatures,340);
    const half=Math.ceil(t.length/2);
    const cut=t.lastIndexOf('\n',half)>40?t.lastIndexOf('\n',half):half;
    inner=L('Privilegi di classe')+'<div class="rep-line"></div>'
      +`<div class="rep-cols"><div class="rep-excerpt">${esc(t.slice(0,cut).trim())}</div>
        <div class="rep-excerpt">${esc(t.slice(cut).trim())}</div></div>`;
    return `<div class="replica riquadro">${inner}</div>`;
  } else if(fam==='riquadro'){
    const map={'tratti-specie':['Tratti della specie',c.speciesTraits],
      talenti:['Talenti',c.feats],aspetto:['Aspetto',c.appearance],
      storia:['Storia e tratti caratteriali',c.story],lingue:['Lingue',c.languages],
      equipaggiamento:['Equipaggiamento',c.equipment]};
    const [label,value]=map[id]||[id,''];
    inner=L(label)+'<div class="rep-line"></div>'
      +(excerpt(value)?`<div class="rep-excerpt">${esc(excerpt(value))}</div>`:'')
      +(id==='storia'&&c.alignment?`<div class="rep-line"></div>${SL('Allineamento')}
        <div class="rep-excerpt">${esc(c.alignment)}</div>`:'');
    return `<div class="replica riquadro">${inner}</div>`;
  } else if(id==='sintonia'){
    const lines=String(c.attunement||'').split('\n');
    inner=L('Sintonia con oggetti magici')+Array.from({length:3},(_,i)=>
      `<div class="rep-rowline"><span class="rep-dia ${lines[i]?'':'off'}">✦</span>
       <span class="rep-hand">${esc(lines[i]||'')}</span></div>`).join('');
    return `<div class="replica sintonia">${inner}</div>`;
  } else if(fam==='incantatore-riga'){
    const map={'mod-incantatore':['Modificatore da incantatore',signed(D.spellMod(c))],
      'cd-incantesimo':["CD tiro salvezza dell'incantesimo",D.spellDc(c)],
      'attacco-incantesimo':['Bonus di attacco con incantesimo',signed(D.spellAttack(c))]};
    const [label,value]=map[id];
    return `<div class="replica incantatore-riga">
      <div class="rep-value-cell"><span class="rep-value">${esc(value)}</span></div>
      <h2 class="rep-label">${esc(label)}</h2></div>`;
  } else if(fam==='slot'){
    const lv=+id.split('-')[1], printed=[4,3,3,3,3,2,2,1,1][lv-1];
    inner=L('Slot incantesimo')+`<div class="rep-rowline">
      <span class="rep-livello">Livello ${lv}</span>
      <span class="rep-totali">${SL('Totali')}<span class="rep-value">${esc(c.slotsTotal[lv-1]||'—')}</span></span>
      <span class="rep-spesi">${SL('Spesi')}${dia(Math.min(c.slotsSpent[lv-1],printed),printed)}</span></div>`;
    return `<div class="replica slot">${inner}</div>`;
  } else if(fam==='riga-incantesimo'){
    const row=c.spellRows[+id.split('-')[1]], spell=SPELLS_BY_ID[row.spellId];
    const crm=spell?`<span class="crm"><span class="${spell.concentration?'on':''}">◆</span>C
      <span class="${spell.ritual?'on':''}">◆</span>R
      <span class="${(spell.components||'').includes('M')?'on':''}">◆</span>M</span>`:'—';
    inner=L('Trucchetti & incantesimi preparati')
      +`<div class="rep-table" style="grid-template-columns:.55fr 1.7fr .85fr .85fr 1.15fr 1.2fr">
        <div class="th">Livello</div><div class="th">Nome</div><div class="th">Tempo di lancio</div>
        <div class="th">Gittata</div><div class="th">Concentrazione, Rituale &amp; Materiale</div><div class="th">Note</div>
        <div class="td">${esc(row.name?(row.level===0?'T':row.level):'—')}</div>
        <div class="td">${esc(row.name||'—')}</div>
        <div class="td">${esc(spell?spell.castingTime:'—')}</div>
        <div class="td">${esc(spell?spell.range:'—')}</div>
        <div class="td">${crm}</div>
        <div class="td">${esc(row.notes||'—')}</div></div>`;
  } else if(fam==='moneta'){
    const names=['MR','MA','ME','MO','MP'], i=+id.split('-')[1];
    inner=SL('Monete')+L(names[i])+V(c.coins[i]||0);
  }
  return `<div class="replica ${fam}">${inner}</div>`;
}

/* Pannello contestuale: la casella premuta si stacca dal foglio (FLIP),
   si solleva con ombra crescente, zooma verso il centro e si espande
   nel pannello dettagliato; in chiusura torna esattamente al suo posto. */
let sheetState = {};
let lastSourceRect = null, sheetAnim = null, sheetHistoryPushed = false;
let sheetGen = 0, suppressPop = false;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function hotspotRect(h){
  flushTransform();
  const r = sheet.getBoundingClientRect();
  return { left:r.left + h.x/1000*r.width, top:r.top + h.y/1000*r.height,
           width:h.w/1000*r.width, height:h.h/1000*r.height };
}
function sourceRectFor(id){
  const h = HOTSPOTS.find(x => x.id === id && x.page === page);
  return h ? hotspotRect(h) : null;
}
/* Ghost = ritaglio reale della scheda (immagine stampata + valori blu
   clonati) che si solleva con ombra neutra crescente e si trasforma
   senza salti nella finestrella: stessa sagoma SVG, stessa carta,
   stessa replica in testa. Il ritaglio sfuma mentre la sagoma
   ridisegnata (che si allunga senza schiacciare) prende il posto;
   alla fine ghost e pannello coincidono e si scambiano in dissolvenza.
   Chiusura inversa precisa fino alla casella originaria. */
/* PERF-MORPH-START — morph compositor-only (2026-12-21).
   Ghost pre-renderizzato a dimensione FINALE naturale: sagoma SVG,
   clip-path, ombra e replica calcolati una volta sola. L'animazione
   (WAAPI, keyframe campionati) scrive SOLO transform/opacity:
   niente left/top/width/height, niente clip-path/filter/
   backgroundSize ridisegnati per frame, niente querySelector o
   getBoundingClientRect nel percorso animato.
   Il ritaglio reale è un layer separato a dimensione sorgente,
   sfondo fissato una volta, che cresce in scala UNIFORME (testo
   stampato mai schiacciato) e sfuma nella replica; la replica
   compensa l'anisotropia del ghost con un contro-scale Y, così
   anche il suo testo resta naturale mentre la sagoma si allunga. */
const MORPH_OPEN_MS = 420;   // apertura 400-460ms totale con crossfade
const MORPH_CLOSE_MS = 360;  // chiusura ~340-380ms, senza attesa iniziale
let morphAnims = [], morphTimers = [], morphGhostEl = null;
let detailsReady = true, detailsBuild = null;
const clamp01 = v => Math.max(0, Math.min(1, v));
const frameFrozen = () => new URLSearchParams(location.search).has('frame');
const smooth = (e,a,b) => { const t=clamp01((e-a)/(b-a)); return t*t*(3-2*t); };
const lerpN = (a,b,t) => a+(b-a)*t;
/* cubic-bezier(.22,1,.36,1): partenza pronta, arrivo fisico morbido */
function morphEase(t){
  t=clamp01(t);
  let lo=0, hi=1, u=t;
  for(let i=0;i<6;i++){
    u=(lo+hi)/2;
    const x=3*(1-u)*(1-u)*u*0.22 + 3*(1-u)*u*u*0.36 + u*u*u;
    if(x<t) lo=u; else hi=u;
  }
  return 3*(1-u)*u*u + u*u*u;
}
function cancelMorph(){
  morphTimers.forEach(clearTimeout); morphTimers=[];
  morphAnims.forEach(a=>{ try{a.cancel();}catch(e){} }); morphAnims=[];
  morphActive=false;
  if(morphGhostEl){ morphGhostEl._crop.remove(); morphGhostEl.remove(); morphGhostEl=null; }
  document.querySelectorAll('.flip-ghost,.flip-crop').forEach(g=>g.remove());
  const box=$('bottom-sheet');
  box.getAnimations().forEach(a=>a.cancel());
  box.style.willChange='';
}
function ghostLabelsHtml(h, from){
  if(!h) return '';
  // Valori blu della casella da coordinate normalizzate (labelsFor):
  // nessun getBoundingClientRect sulle etichette del foglio.
  const pxPerUnit=from.width/Math.max(h.w,1);
  return labelsFor(C(), h.page)
    .filter(l=>l.cx>=h.x-4 && l.cx<=h.x+h.w+4 && l.cy>=h.y-4 && l.cy<=h.y+h.h+4)
    .map(l=>`<div class="label ${l.cls}" style="left:${(l.cx-l.w/2-h.x)/h.w*100}%;`+
      `top:${(l.cy-l.h/2-h.y)/h.h*100}%;width:${l.w/h.w*100}%;height:${l.h/h.h*100}%;`+
      `font-size:${l.size*pxPerUnit}px"><span class="label-text">${esc(l.text)}</span></div>`)
    .join('');
}
function sizeGhost(g, panel){
  // Unica scrittura di layout del ghost: dimensione finale naturale,
  // sagoma/clip/ombra/replica statiche. Richiamata solo a creazione
  // e all'eventuale retarget quando i dettagli cambiano l'altezza.
  const fam=g._fam;
  Object.assign(g.style,{left:panel.left+'px',top:panel.top+'px',
    width:panel.width+'px',height:panel.height+'px'});
  drawFrame(g._frame, fam, panel.width, panel.height);
  g._shadowSvg.innerHTML=
    `<path d="${silhouette(fam,panel.width,panel.height,1)}" fill="rgba(30,30,30,.30)"/>`;
  g._clip.style.clipPath=`path('${silhouette(fam,panel.width,panel.height,1)}')`;
  const cs=getComputedStyle($('sheet-scroll'));
  const padL=parseFloat(cs.paddingLeft)||28, padR=parseFloat(cs.paddingRight)||28,
        padT=parseFloat(cs.paddingTop)||24;
  Object.assign(g._replica.style,{left:padL+'px',top:padT+'px',
    width:Math.max(panel.width-padL-padR,40)+'px'});
  g._panel={...panel};
}
function makeGhost(id, from, panel){
  document.querySelectorAll('.flip-ghost,.flip-crop').forEach(g=>g.remove());
  const fam=shapeFor(id);
  const h=HOTSPOTS.find(x=>x.id===id);
  const imgSrc=pageImageSrc(h?h.page:page);
  const g=document.createElement('div');
  g.className='flip-ghost'; g.dataset.family=fam; g._fam=fam;
  g.innerHTML=
    `<div class="ghost-shadow"><svg class="ghost-shadow-svg" aria-hidden="true"></svg></div>
     <svg class="ghost-frame" aria-hidden="true"></svg>
     <div class="ghost-clip"><div class="ghost-replica">${replicaFor(id)}</div></div>`;
  g._shadow=g.querySelector('.ghost-shadow');
  g._shadowSvg=g.querySelector('.ghost-shadow-svg');
  g._frame=g.querySelector('.ghost-frame');
  g._clip=g.querySelector('.ghost-clip');
  g._replica=g.querySelector('.ghost-replica');
  g.style.willChange='transform, opacity';
  document.body.appendChild(g);
  sizeGhost(g, panel);
  // Ritaglio reale: dimensione sorgente, sfondo fissato una volta.
  const crop=document.createElement('div');
  crop.className='flip-crop'; crop.dataset.family=fam;
  const pxX=from.width/Math.max(h?h.w:100,1), pxY=from.height/Math.max(h?h.h:100,1);
  Object.assign(crop.style,{left:from.left+'px',top:from.top+'px',
    width:Math.max(from.width,10)+'px',height:Math.max(from.height,10)+'px',
    backgroundImage:`url("${imgSrc}")`,
    backgroundSize:`${1000*pxX}px ${1000*pxY}px`,
    backgroundPosition:`${-(h?h.x:0)*pxX}px ${-(h?h.y:0)*pxY}px`,
    clipPath:`path('${silhouette(fam,Math.max(from.width,10),Math.max(from.height,10),1)}')`});
  crop.style.willChange='transform, opacity';
  crop.innerHTML=`<div class="ghost-labels">${ghostLabelsHtml(h, from)}</div>`;
  document.body.appendChild(crop);
  g._crop=crop; g._from={...from};
  morphGhostEl=g;
  return g;
}
/* Keyframe campionati: ogni layer anima solo transform/opacity.
   from = rettangolo casella, to = rettangolo pannello finale. */
function morphGhost(g, from, to, opening, duration, gen, done, eStart=0, rectStart=null){
  morphActive=true;
  const panel=opening?to:from, source=opening?from:to;
  const crop=g._crop;
  const cropScaleFinal=Math.min(3.2, panel.width/Math.max(source.width,10));
  const targetCx=panel.left+panel.width/2;
  const targetCy=panel.top+Math.min(110, panel.height*0.22);
  const cropDx=targetCx-(source.left+source.width/2);
  const cropDy=targetCy-(source.top+source.height/2);
  const N=24, ghostK=[], cropK=[], repK=[], frameK=[], shadowK=[];
  for(let i=0;i<=N;i++){
    const offset=i/N;
    let e;
    if(opening) e=eStart+(1-eStart)*morphEase(offset);
    else e=morphEase(clamp01((offset-0.16)/0.84)); // 60ms: dettagli/pannello sfumano, poi parte
    const u=rectStart?morphEase(offset):null;
    const r=rectStart
      ? {left:lerpN(rectStart.left,panel.left,u), top:lerpN(rectStart.top,panel.top,u),
         width:lerpN(rectStart.width,panel.width,u), height:lerpN(rectStart.height,panel.height,u)}
      : {left:lerpN(source.left,panel.left,opening?e:1-e),
         top:lerpN(source.top,panel.top,opening?e:1-e),
         width:lerpN(source.width,panel.width,opening?e:1-e),
         height:lerpN(source.height,panel.height,opening?e:1-e)};
    const sx=r.width/panel.width, sy=r.height/panel.height;
    ghostK.push({offset, transform:
      `translate3d(${r.left-panel.left}px, ${r.top-panel.top}px, 0) scale(${sx}, ${sy})`});
    const cropT=opening ? 1-smooth(e,0.35,0.68) : smooth(e,0.45,0.88);
    const cs=opening ? lerpN(1,cropScaleFinal,e) : lerpN(cropScaleFinal,1,e);
    const cd=opening?e:1-e;
    cropK.push({offset, opacity:String(cropT), transform:
      `translate3d(${cropDx*cd}px, ${cropDy*cd}px, 0) scale(${cs})`});
    const counterY=Math.min(2.2, Math.max(1, sx/Math.max(sy,0.001)));
    repK.push({offset, transform:`scale(1, ${counterY})`, opacity:String(
      opening ? smooth(e,0.28,0.62) : 1-smooth(e,0.10,0.45))});
    frameK.push({offset, opacity:String(opening
      ? 0.12+0.88*smooth(e,0.05,0.55) : 1-0.88*smooth(e,0.40,0.90))});
    shadowK.push({offset, opacity:String(opening
      ? smooth(e,0.08,0.65) : 1-smooth(e,0.30,0.85))});
  }
  const opts={duration, easing:'linear', fill:'forwards'};
  morphAnims=[
    g.animate(ghostK,opts), crop.animate(cropK,opts),
    g._replica.animate(repK,opts), g._frame.animate(frameK,opts),
    g._shadow.animate(shadowK,opts)
  ];
  const frameParam=new URLSearchParams(location.search).get('frame');
  if(frameParam){ // fotogramma fermo per screenshot/verifica
    const at=duration*(frameParam==='mid'?0.5:frameParam==='late'?0.8:0.25);
    morphAnims.forEach(a=>{ a.currentTime=at; a.pause(); });
    return;
  }
  if(done) morphTimers.push(setTimeout(()=>{ if(gen===sheetGen) done(); }, duration));
}
function retargetGhost(g, from, newPanel, gen, startedAt, done){
  // I dettagli (costruiti dopo il primo frame) hanno cambiato
  // l'altezza finale: si ridimensiona il ghost una volta e si
  // ri-anima dal rettangolo visivo corrente, senza salto.
  const elapsed=performance.now()-startedAt;
  const remaining=Math.max(120, MORPH_OPEN_MS-elapsed);
  const e=morphEase(clamp01(elapsed/MORPH_OPEN_MS));
  const old=g._panel;
  const current={left:lerpN(from.left,old.left,e), top:lerpN(from.top,old.top,e),
    width:lerpN(from.width,old.width,e), height:lerpN(from.height,old.height,e)};
  morphAnims.forEach(a=>{ try{a.cancel();}catch(err){} }); morphAnims=[];
  sizeGhost(g, newPanel);
  morphGhost(g, from, newPanel, true, remaining, gen, done, e, current);
}
function openSheet(id, sourceRect){
  const alreadyOpen = !!currentSheet;
  const gen = ++sheetGen;
  cancelMorph();
  const box = $('bottom-sheet'), backdrop = $('sheet-backdrop');
  box.classList.remove('closing');
  currentSheet = id; sheetState = {};
  const from = sourceRect || sourceRectFor(id) || lastSourceRect;
  lastSourceRect = from;
  backdrop.hidden=false;
  requestAnimationFrame(()=>{ if(gen===sheetGen) backdrop.classList.add('on'); });
  if(!sheetHistoryPushed){ try{ history.pushState({scheda:id}, ''); sheetHistoryPushed = true; }catch(e){} }
  if(alreadyOpen || !from || reducedMotion()){
    detailsReady=true; detailsBuild=null;
    renderSheet(id);
    box.style.opacity='1'; box.style.pointerEvents='';
    if(reducedMotion() && !alreadyOpen)
      box.animate([{opacity:0},{opacity:1}],{duration:120,easing:'ease-out'});
    drawPanelFrame();
    return;
  }
  // Replica immediata + placeholder: il primo movimento parte entro
  // un frame, i dettagli pesanti si costruiscono dopo.
  box.dataset.family=shapeFor(id);
  $('sheet-content').innerHTML=replicaFor(id)+
    '<div class="sheet-details sheet-details-pending" aria-hidden="true"></div>';
  box.hidden=false;
  box.style.opacity='0'; box.style.pointerEvents='none';
  const to=box.getBoundingClientRect();
  const ghost=makeGhost(id, from, {left:to.left,top:to.top,width:to.width,height:to.height});
  const startedAt=performance.now();
  let panelRect={left:to.left,top:to.top,width:to.width,height:to.height};
  const finishOpen=()=>{
    if(gen!==sheetGen) return;
    if(detailsBuild) detailsBuild();
    box.style.pointerEvents=''; box.style.opacity='1'; box.style.willChange='';
    drawPanelFrame();
    morphActive=false;
    if(morphGhostEl){ morphGhostEl._crop.remove(); morphGhostEl.remove(); morphGhostEl=null; }
    morphAnims=[];
  };
  morphGhost(ghost, from, panelRect, true, MORPH_OPEN_MS, gen, null);
  // Crossfade ghost->pannello dentro la coreografia (totale ~460ms),
  // contenuti con opacity/translateY.
  if(!frameFrozen()) morphTimers.push(setTimeout(()=>{
    if(gen!==sheetGen) return;
    if(detailsBuild) detailsBuild();
    box.style.willChange='opacity';
    box.animate([{opacity:0},{opacity:1}],{duration:130,easing:'ease-out',fill:'forwards'});
    ghost.animate([{opacity:1},{opacity:0}],{duration:130,easing:'ease-out',fill:'forwards'});
    ghost._crop.animate([{opacity:getComputedStyle(ghost._crop).opacity},{opacity:0}],
      {duration:130,easing:'ease-out',fill:'forwards'});
    const det=box.querySelector('.sheet-details');
    if(det) det.animate(
      [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:150,delay:20,easing:'ease-out',fill:'backwards'});
  }, MORPH_OPEN_MS-90));
  if(!frameFrozen()) morphTimers.push(setTimeout(finishOpen, MORPH_OPEN_MS+40));
  // Dettagli dopo il primo frame dipinto: render completo fuori dal
  // percorso critico, con retarget se l'altezza finale cambia.
  detailsReady=false;
  detailsBuild=()=>{
    if(detailsReady || gen!==sheetGen) return;
    detailsReady=true; detailsBuild=null;
    renderSheet(id);
    box.style.opacity='0'; box.style.pointerEvents='none';
    const r=box.getBoundingClientRect();
    const next={left:r.left,top:r.top,width:r.width,height:r.height};
    if(Math.abs(next.height-panelRect.height)>2 || Math.abs(next.width-panelRect.width)>2){
      panelRect=next;
      if(morphGhostEl===ghost && performance.now()-startedAt<MORPH_OPEN_MS-60)
        retargetGhost(ghost, from, next, gen, startedAt, null);
      else sizeGhost(ghost, next);
    }
  };
  const step=()=>setTimeout(()=>{ if(gen===sheetGen && detailsBuild) detailsBuild(); },0);
  requestAnimationFrame(step);
}
function closeSheet(fromPopstate=false){
  if(!currentSheet) return;
  const gen = ++sheetGen;
  cancelMorph();
  const box = $('bottom-sheet'), backdrop = $('sheet-backdrop');
  const id = currentSheet;
  currentSheet = null;
  detailsReady=true; detailsBuild=null;
  backdrop.classList.remove('on');
  if(sheetHistoryPushed && !fromPopstate){
    sheetHistoryPushed=false; suppressPop=true;
    try{ history.back(); }catch(e){ suppressPop=false; }
  } else sheetHistoryPushed=false;
  const finish=()=>{ if(gen!==sheetGen) return;
    morphActive=false;
    box.hidden=true; backdrop.hidden=true; box.style.opacity='';
    box.style.pointerEvents=''; box.style.willChange='';
    box.classList.remove('closing');
    if(morphGhostEl){ morphGhostEl._crop.remove(); morphGhostEl.remove(); morphGhostEl=null; }
    morphAnims=[];
    flushSave(); };
  const from = sourceRectFor(id) || lastSourceRect;
  if(reducedMotion() || !from || box.hidden){
    if(reducedMotion() && !box.hidden){
      box.animate([{opacity:1},{opacity:0}],{duration:120,easing:'ease-in'}).onfinish=finish;
      setTimeout(finish,180);
    } else finish();
    return;
  }
  // Nessuna attesa: dettagli e pannello sfumano mentre il ghost
  // (già sotto, replica allineata) inizia a tornare nella casella.
  box.classList.add('closing');
  const r=box.getBoundingClientRect();
  const to={left:r.left,top:r.top,width:r.width,height:r.height};
  const ghost=makeGhost(id, from, to);
  box.style.pointerEvents='none'; box.style.willChange='opacity';
  const det=box.querySelector('.sheet-details');
  if(det) det.animate(
    [{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(8px)'}],
    {duration:90,easing:'ease-in',fill:'forwards'});
  box.animate([{opacity:1},{opacity:0}],{duration:90,easing:'ease-in',fill:'forwards'});
  morphGhost(ghost, to, from, false, MORPH_CLOSE_MS, gen, finish);
  if(!frameFrozen()) morphTimers.push(setTimeout(finish, MORPH_CLOSE_MS+120));
}
/* PERF-MORPH-END */
$('sheet-close').onclick = () => closeSheet();
$('sheet-backdrop').onclick = () => closeSheet();
window.addEventListener('popstate', () => {
  if(suppressPop){ suppressPop=false; return; }
  if(currentSheet) closeSheet(true);
});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ if(!$('dialog-backdrop').hidden) closeDialog(); else closeSheet(); }
});

/* La testa della finestrella è la replica della casella stampata
   (replicaFor): etichetta e valore originari nella stessa posizione
   relativa. title() porta solo il sottotitolo di dettaglio. */
const title = (t, sub='') => sub ? `<div class="sub">${esc(sub)}</div>` : '';
const info = t => `<p>${esc(t)}</p>`;
const stepper = (label, value, action, arg='') =>
  `<div class="stepper"><span class="name">${esc(label)}</span>
   <button data-action="${action}" data-arg="${arg}" data-delta="-1">−</button>
   <span class="val">${value}</span>
   <button data-action="${action}" data-arg="${arg}" data-delta="1">+</button></div>`;
const textEdit = (label, field, value, multiline=false) =>
  `<label class="field">${esc(label)}</label>` +
  (multiline
    ? `<textarea id="edit-${field}">${esc(value)}</textarea>`
    : `<input type="text" id="edit-${field}" value="${esc(value)}">`) +
  `<div class="row"><button class="act" data-action="save-text" data-arg="${field}">Salva sulla scheda</button></div>`;
function rollButtons(label, bonus){
  const r = sheetState.lastRoll;
  return `<div class="row">
    <button class="act" data-action="roll" data-label="${esc(label)}" data-bonus="${bonus}" data-adv="0">Tira d20 ${signed(bonus)}</button>
    <button class="ghost" data-action="roll" data-label="${esc(label)}" data-bonus="${bonus}" data-adv="1">Vantaggio</button>
    <button class="ghost" data-action="roll" data-label="${esc(label)}" data-bonus="${bonus}" data-adv="-1">Svantaggio</button>
  </div>
  <div class="row">
    <input type="number" id="physical" min="1" max="20" placeholder="Dado fisico (1-20)" style="flex:1">
    <button class="ghost" data-action="roll-physical" data-label="${esc(label)}" data-bonus="${bonus}">Usa</button>
  </div>` +
  (r ? `<div class="result">Risultato: ${r.total}</div><div class="result-detail">${esc(r.detail)}</div>` : '');
}

function renderSheet(id, keepScroll=false){
  const c = C();
  const box = $('bottom-sheet'), content = $('sheet-content');
  const scroller = $('sheet-scroll');
  const scroll = keepScroll ? scroller.scrollTop : 0;
  box.dataset.family = shapeFor(id);
  let html = '';
  const EXPLAIN = {
    name:'Il nome con cui il personaggio è conosciuto al tavolo e nel mondo di gioco.',
    background:'Il background dà competenze, uno strumento, una lingua e un talento di origine (regole 2024).',
    clazz:'La classe determina Dadi Vita, competenze, privilegi e progressione fino al 20° livello.',
    species:'La specie determina taglia, velocità e tratti speciali del personaggio.',
    subclass:'La sottoclasse si sceglie al 3° livello e specializza i privilegi di classe.',
    speed:'Distanza che puoi percorrere con il movimento in un turno. Scatto la raddoppia per quel turno.',
    size:'La taglia influisce su spazio occupato, afferrare e armi pesanti.'
  };
  const simpleText = (t, field, multiline=false) =>
    title(t, c[field]||'—') + (EXPLAIN[field]?info(EXPLAIN[field]):'') + textEdit(t, field, c[field], multiline);

  if(id === 'nome') html = simpleText('Nome del personaggio','name');
  else if(id === 'background') html = simpleText('Background','background');
  else if(id === 'classe') html = simpleText('Classe','clazz');
  else if(id === 'specie') html = simpleText('Specie','species');
  else if(id === 'sottoclasse') html = simpleText('Sottoclasse','subclass');
  else if(id === 'velocita') html = simpleText('Velocità','speed');
  else if(id === 'taglia') html = simpleText('Taglia','size');
  else if(id === 'livello'){
    html = title('Livello e PE', `${c.clazz} di livello ${c.level}`)
      + stepper('Livello', c.level, 'step', 'level')
      + `<label class="field">Punti esperienza</label>
         <div class="row"><input type="number" id="xp-input" value="${c.xp}" min="0" style="flex:1">
         <button class="act" data-action="xp-save">Salva PE</button></div>`
      + info(`Bonus di competenza attuale: ${signed(c.profBonus)}. Passando di livello ricorda privilegi, PF e slot.`);
  }
  else if(id === 'ca'){
    html = title('Classe Armatura', `CA ${c.armorClass}${c.shield?' · scudo impugnato':''}`)
      + info('Un attacco colpisce se il totale è pari o superiore alla CA.')
      + stepper('Classe Armatura', c.armorClass, 'step', 'armorClass')
      + `<div class="row"><span class="grow">Scudo impugnato</span>
         <button class="ghost" data-action="toggle-shield">${c.shield?'Sì ◆':'No ◇'}</button></div>`;
  }
  else if(id === 'pf'){
    html = title('Punti Ferita', `${c.hpCurrent} / ${c.hpMax}` + (c.hpTemp?` · +${c.hpTemp} temporanei`:''))
      + `<label class="field">Quantità</label>
         <input type="number" id="hp-amount" value="${sheetState.hpAmount ?? 1}" min="0">
         <div class="row">
           <button class="act" data-action="hp" data-arg="damage">Danni</button>
           <button class="act green" data-action="hp" data-arg="heal">Cura</button>
           <button class="ghost" data-action="hp" data-arg="temp">PF temporanei</button>
         </div>`
      + (undoHp ? `<button class="link" data-action="hp-undo">Annulla ultima modifica PF</button>` : '')
      + stepper('PF correnti', c.hpCurrent, 'step', 'hpCurrent')
      + stepper('PF massimi', c.hpMax, 'step', 'hpMax')
      + stepper('PF temporanei', c.hpTemp, 'step', 'hpTemp')
      + `<div class="row"><button class="ghost" data-action="long-rest">Riposo lungo completo</button></div>`
      + (c.hpCurrent===0 ? info('Sei a 0 PF: tocca i tiri salvezza contro morte in alto a destra della scheda.') : '');
  }
  else if(id === 'dadi-vita'){
    html = title('Dadi Vita', `Spesi ${c.hitDiceSpent} di ${c.hitDiceMax} · dado d${c.hitDie}`)
      + info(`Durante un riposo breve puoi spendere Dadi Vita per recuperare PF: tira il dado e aggiungi il modificatore di Costituzione (${signed(D.mod(c,2))}).`)
      + `<div class="row"><button class="act" data-action="hit-die" ${c.hitDiceSpent>=c.hitDiceMax?'disabled':''}>Spendi un Dado Vita e curati</button></div>`
      + (sheetState.lastRoll ? info(`Recuperati ${sheetState.lastRoll.total} PF (${sheetState.lastRoll.detail}).`) : '')
      + stepper('Dadi spesi', c.hitDiceSpent, 'step', 'hitDiceSpent')
      + stepper('Dadi massimi', c.hitDiceMax, 'step', 'hitDiceMax')
      + `<div class="row"><button class="ghost" data-action="recover-hit-dice">Riposo lungo: recupera metà dadi</button></div>`;
  }
  else if(id === 'morte'){
    html = title('Tiri salvezza contro morte', `Successi ${c.deathSuccess}/3 · Fallimenti ${c.deathFail}/3`)
      + info('A 0 PF, all\'inizio del turno tira un d20 senza modificatori: 10+ è un successo, sotto è un fallimento. 20 naturale: torni a 1 PF. 1 naturale: due fallimenti.')
      + `<div class="row"><button class="act" data-action="death-roll">Tira il tiro contro morte</button></div>`
      + (c.deathSuccess>=3 ? info('Stabilizzato: non tiri più, resti a 0 PF finché non recuperi PF.') : '')
      + (c.deathFail>=3 ? info('Tre fallimenti: il personaggio muore, salvo interventi del master o magie di resurrezione.') : '')
      + (sheetState.lastRoll ? info(`Uscito ${sheetState.lastRoll.total}.`) : '')
      + stepper('Successi', c.deathSuccess, 'step', 'deathSuccess')
      + stepper('Fallimenti', c.deathFail, 'step', 'deathFail')
      + `<button class="link" data-action="death-reset">Azzera</button>`;
  }
  else if(id === 'bonus-competenza'){
    html = title('Bonus di competenza', signed(c.profBonus))
      + info('Si aggiunge a prove, tiri salvezza, attacchi e CD in cui sei competente. Cresce con il livello: +2 ai livelli 1-4, +3 ai 5-8, +4 ai 9-12, +5 ai 13-16, +6 ai 17-20.')
      + stepper('Bonus', c.profBonus, 'step', 'profBonus');
  }
  else if(id === 'iniziativa'){
    html = title('Iniziativa', signed(D.initiative(c)))
      + info(`Modificatore di Destrezza ${signed(D.mod(c,1))}${c.initiativeOverride!=null?' · valore forzato a mano':''}.`)
      + rollButtons('Iniziativa', D.initiative(c))
      + stepper('Valore forzato', c.initiativeOverride ?? D.mod(c,1), 'step', 'initiativeOverride')
      + `<button class="link" data-action="initiative-auto">Torna al calcolo automatico</button>`;
  }
  else if(id === 'percezione-passiva'){
    html = title('Percezione passiva', String(D.passive(c)))
      + info(`10 + bonus di Percezione (${signed(D.skill(c,'Percezione'))}). Il master la usa per notare minacce e dettagli senza tirare.`)
      + rollButtons('Percezione', D.skill(c,'Percezione'));
  }
  else if(/^caratteristica-\d+$/.test(id)){
    const idx = +id.split('-')[1];
    html = title(ABILITIES[idx], `Punteggio ${c.scores[idx]} · modificatore ${signed(D.mod(c,idx))}`)
      + stepper('Punteggio', c.scores[idx], 'step-score', idx)
      + info(`Prova di ${ABILITIES[idx]}: d20 ${signed(D.mod(c,idx))}.`)
      + rollButtons('Prova di '+ABILITIES[idx], D.mod(c,idx))
      + `<div><button class="link" data-action="open" data-arg="ts-${idx}">Tiro salvezza ${signed(D.save(c,idx))} →</button></div>`
      + SKILLS.filter(s=>s[1]===idx).map(([skill]) =>
          `<div><button class="link" data-action="open" data-arg="abilita-${esc(skill)}">${esc(skill)} ${signed(D.skill(c,skill))} →</button></div>`).join('');
  }
  else if(id.startsWith('ts-')){
    const idx = +id.split('-')[1];
    html = title('Tiro salvezza su '+ABILITIES[idx], signed(D.save(c,idx)))
      + info(`Modificatore ${signed(D.mod(c,idx))}` + (c.saveProf.includes(idx)?` + competenza ${signed(c.profBonus)}.`:' · non competente.'))
      + rollButtons('TS '+ABILITIES[idx], D.save(c,idx))
      + `<button class="ghost" data-action="toggle-save-prof" data-arg="${idx}">${c.saveProf.includes(idx)?'Competente ● (tocca per togliere)':'Non competente ○ (tocca per aggiungere)'}</button>`;
  }
  else if(id.startsWith('abilita-')){
    const skill = id.slice('abilita-'.length);
    const ability = SKILLS.find(s=>s[0]===skill)[1];
    html = title(skill, `${ABILITIES[ability]} · ${signed(D.skill(c,skill))}`)
      + info(`Modificatore ${signed(D.mod(c,ability))}` + (c.skillExpertise.includes(skill)
          ? ` + competenza doppia ${signed(c.profBonus*2)}.`
          : c.skillProf.includes(skill) ? ` + competenza ${signed(c.profBonus)}.` : ' · non competente.'))
      + rollButtons(skill, D.skill(c,skill))
      + `<div class="row">
           <button class="ghost" data-action="toggle-skill-prof" data-arg="${esc(skill)}">${c.skillProf.includes(skill)?'Competente ●':'Competenza ○'}</button>
           <button class="ghost" data-action="toggle-skill-exp" data-arg="${esc(skill)}">${c.skillExpertise.includes(skill)?'Maestria ●':'Maestria ○'}</button>
         </div>`;
  }
  else if(id === 'ispirazione'){
    html = title('Ispirazione eroica', c.inspiration?'Disponibile ★':'Non disponibile ☆')
      + info('Puoi spenderla per ritirare un d20 (prova, attacco o tiro salvezza) e usare il nuovo risultato.')
      + `<button class="act" data-action="toggle-inspiration">${c.inspiration?'Spendi l\'ispirazione':'Guadagna l\'ispirazione'}</button>`
      + (c.inspiration ? info('Usala dopo un tiro d20 che non ti convince: ritiri e tieni il nuovo risultato, poi segna qui che l\'hai spesa.') : '');
  }
  else if(id === 'addestramento') html = title('Addestramento e competenza nell\'equipaggiamento')
    + info('I rombi sulla scheda si accendono da soli se nel testo compaiono armature leggere, medie, pesanti o scudi. Le righe con «strumenti» vanno nella sezione Strumenti, le altre in Armi.')
    + textEdit('Armature, armi e strumenti','training',c.training,true);
  else if(id.startsWith('arma-')) html = weaponSheet(+id.split('-')[1]);
  else if(id === 'privilegi') html = title('Privilegi di classe') + info('Privilegi ottenuti con i livelli di classe. Sulla scheda il testo si dispone nelle due colonne stampate.') + textEdit('Privilegi','classFeatures',c.classFeatures,true);
  else if(id === 'tratti-specie') html = title('Tratti della specie') + info('Tratti speciali della specie: sensi, resistenze, incantesimi innati e simili.') + textEdit('Tratti','speciesTraits',c.speciesTraits,true);
  else if(id === 'talenti') html = title('Talenti') + info('Talento di origine dal background e talenti generali scelti con gli aumenti di caratteristica.') + textEdit('Talenti','feats',c.feats,true);
  else if(id === 'caratteristica-incantatore'){
    html = title('Caratteristica da incantatore', ABILITIES[c.spellAbility])
      + ABILITIES.map((name,i) =>
          `<div class="row"><span class="grow">${name}</span>${i===c.spellAbility?'<span style="color:#9b2226">●</span>':''}
           <button class="link" data-action="spell-ability" data-arg="${i}">Usa</button></div>`).join('');
  }
  else if(id === 'mod-incantatore'){
    html = title('Modificatore da incantatore', signed(D.spellMod(c)))
      + info(`Modificatore di ${ABILITIES[c.spellAbility]}. Determina CD e bonus di attacco degli incantesimi.`);
  }
  else if(id === 'cd-incantesimo'){
    html = title('CD tiro salvezza dell\'incantesimo', String(D.spellDc(c)))
      + info(`8 + bonus di competenza ${signed(c.profBonus)} + modificatore ${signed(D.spellMod(c))}.`);
  }
  else if(id === 'attacco-incantesimo'){
    html = title('Bonus di attacco con incantesimo', signed(D.spellAttack(c)))
      + info(`Bonus di competenza ${signed(c.profBonus)} + modificatore ${signed(D.spellMod(c))}.`)
      + rollButtons('Attacco con incantesimo', D.spellAttack(c));
  }
  else if(id.startsWith('slot-')){
    const lv = +id.split('-')[1];
    html = title(`Slot incantesimo di livello ${lv}`, `Totali ${c.slotsTotal[lv-1]} · spesi ${c.slotsSpent[lv-1]}`)
      + stepper('Slot totali', c.slotsTotal[lv-1], 'step-slot-total', lv)
      + stepper('Slot spesi', c.slotsSpent[lv-1], 'step-slot-spent', lv)
      + `<div class="row">
           <button class="act" data-action="use-slot" data-arg="${lv}">Usa uno slot</button>
           <button class="ghost" data-action="recover-slots">Riposo lungo: recupera tutti</button>
         </div>`;
  }
  else if(id.startsWith('incantesimo-')) html = spellRowSheet(+id.split('-')[1]);
  else if(id === 'aspetto') html = title('Aspetto') + info('Come appare il personaggio: tratti, abiti, segni distintivi.') + textEdit('Aspetto','appearance',c.appearance,true);
  else if(id === 'storia') html = title('Storia e tratti caratteriali')
    + info('Passato, legami e tratti caratteriali; l\'allineamento riassume la bussola morale del personaggio.')
    + textEdit('Storia e tratti','story',c.story,true) + textEdit('Allineamento','alignment',c.alignment);
  else if(id === 'lingue') html = title('Lingue') + info('Lingue conosciute da specie, background e classe.') + textEdit('Lingue','languages',c.languages,true);
  else if(id === 'equipaggiamento') html = title('Equipaggiamento') + info('Oggetti trasportati. Oggetti magici in sintonia: massimo tre, nella sezione Sintonia.') + textEdit('Equipaggiamento','equipment',c.equipment,true);
  else if(id === 'sintonia') html = title('Sintonia con oggetti magici')
    + info('Massimo tre oggetti magici in sintonia contemporaneamente.')
    + textEdit('Oggetti in sintonia','attunement',c.attunement,true);
  else if(id.startsWith('monete-')){
    const names=['MR · monete di rame','MA · monete d\'argento','ME · monete di electrum','MO · monete d\'oro','MP · monete di platino'];
    const i=+id.split('-')[1];
    html = title('Monete', names[i])
      + stepper(names[i].split(' ·')[0], c.coins[i], 'step-coin', i)
      + info('1 MO = 10 MA = 100 MR · 1 MP = 10 MO · 1 ME = 5 MA.');
  }
  else html = title(id) + info('Voce della scheda.');

  content.innerHTML = replicaFor(id) + '<div class="sheet-details">' + html + '</div>';
  box.hidden = false;
  $('sheet-backdrop').hidden = false;
  scroller.scrollTop = scroll;
  drawPanelFrame();
}

function weaponSheet(index){
  const c = C(), w = c.weapons[index];
  const bonusMatch = String(w.bonus).match(/[+-]?\d+/);
  const bonus = bonusMatch ? parseInt(bonusMatch[0]) : null;
  let html = title(w.name || 'Armi e trucchetti da combattimento', `Riga ${index+1} della scheda`);
  if(w.name && /^\s*CD\s*\d/i.test(w.bonus)){
    html += info(`Effetto con tiro salvezza: il bersaglio tira contro CD ${bonus}. Non è un tiro per colpire.`);
  } else if(w.name && bonus != null){
    html += info(`Attacco: d20 ${signed(bonus)} contro CA del bersaglio.`)
      + rollButtons('Attacco '+w.name, bonus);
  }
  if(w.damage){
    html += /\d+\s*d\s*\d+/i.test(w.damage)
      ? `<div class="row"><button class="act" data-action="weapon-damage" data-arg="${index}">Tira danni (${esc(w.damage)})</button></div>`
      : info('Danno senza dadi: ' + w.damage);
    if(sheetState.lastDamage)
      html += info(`Danni: ${sheetState.lastDamage.total} (${sheetState.lastDamage.detail}).`);
  }
  html += `<label class="field">Nome</label><input type="text" id="w-name" value="${esc(w.name)}">
    <div class="row">
      <div style="flex:1"><label class="field">Bonus att. / CD</label><input type="text" id="w-bonus" value="${esc(w.bonus)}"></div>
      <div style="flex:1.4"><label class="field">Danno e tipo</label><input type="text" id="w-damage" value="${esc(w.damage)}"></div>
    </div>
    <label class="field">Note</label><input type="text" id="w-notes" value="${esc(w.notes)}">
    <div class="row"><button class="act" data-action="weapon-save" data-arg="${index}">Salva sulla scheda</button></div>`;
  return html;
}

function spellResultsHtml(index){
  const q=norm(sheetState.query||'').trim();
  const lf=sheetState.levelFilter??-1;
  const results=SPELLS.filter(sp=>(lf===-1||sp.level===lf) &&
    (!q || norm(sp.name).includes(q) || norm(sp.school).includes(q) ||
     norm((sp.classes||[]).join(' ')).includes(q))).slice(0,50);
  if(!results.length) return '<p>Nessun incantesimo trovato con questi criteri.</p>';
  return results.map(sp=>
    `<div class="spell-result"><div class="grow"><strong>${esc(sp.name)}</strong>
       <div class="meta">${sp.level===0?'Trucchetto':'Livello '+sp.level} · ${esc(sp.school)}${sp.classes&&sp.classes.length?' · '+esc(sp.classes.join(', ')):''}</div></div>
       <button class="act" data-action="spell-add" data-arg="${index}" data-spell="${esc(sp.id)}">Aggiungi</button></div>`).join('');
}
function updateSpellResults(index){
  const el=document.getElementById('spell-results');
  if(el) el.innerHTML=spellResultsHtml(index);
}
function spellRowSheet(index){
  const c = C(), row = c.spellRows[index], spell = SPELLS_BY_ID[row.spellId];
  if(sheetState.searching || !row.name){
    return title('Aggiungi incantesimo', `${SPELLS.length} incantesimi dal Manuale del Giocatore 2024`)
      + `<input type="text" id="spell-search" placeholder="Cerca per nome, scuola o classe" value="${esc(sheetState.query||'')}"
           oninput="sheetState.query=this.value; clearTimeout(sheetState._searchT); sheetState._searchT=setTimeout(()=>updateSpellResults(${index}),90);">
         <div class="row" id="spell-levels">${[-1,0,1,2,3,4,5,6,7,8,9].map(lv=>
           `<button class="${(sheetState.levelFilter??-1)===lv?'act':'ghost'}" data-action="spell-level" data-arg="${lv}">${lv===-1?'Tutti':lv===0?'Trucchetti':lv}</button>`).join('')}</div>
         <div id="spell-results">${spellResultsHtml(index)}</div>`
      + (row.name ? `<button class="link" data-action="spell-back">Torna all'incantesimo</button>` : '');
  }
  let html = title(row.name, spell
    ? `${spell.level===0?'Trucchetto':'Incantesimo di livello '+spell.level} · ${spell.school} · p. ${spell.page}`
    : 'Voce libera');
  if(spell){
    html += info(`Tempo di lancio: ${spell.castingTime}\nGittata: ${spell.range}\nComponenti: ${spell.components}\nDurata: ${spell.duration}`
      + (spell.concentration?'\nConcentrazione: sì':'')
      + (spell.ritual?'\nRituale: sì':'')
      + (spell.savingThrow?`\nTiro salvezza: ${spell.savingThrow} (CD ${D.spellDc(c)})`:'')
      + (spell.area?`\nArea: ${spell.area}`:''));
    if(spell.classes && spell.classes.length)
      html += info('Classi: ' + spell.classes.join(', ') + '.');
    if(spell.level>0){
      const opts=[];
      for(let lv=spell.level;lv<=9;lv++)
        if(c.slotsTotal[lv-1]>c.slotsSpent[lv-1]) opts.push(lv);
      html += `<label class="field">Slot da usare</label>
        <div class="row"><select id="cast-slot" class="cast-slot" style="flex:1;padding:9px;font:inherit">
          ${opts.length?opts.map(lv=>`<option value="${lv}">Slot di livello ${lv}${lv>spell.level?' (potenziato)':''}</option>`).join('')
                       :'<option value="">Nessuno slot disponibile</option>'}
        </select></div>`;
    }
    html += `<div class="row">
        <button class="act" data-action="spell-cast" data-arg="${index}">${spell.level===0?'Lancia':'Lancia con slot'}</button>
        ${spell.ritual?`<button class="ghost" data-action="spell-cast-ritual" data-arg="${index}">Rituale (senza slot)</button>`:''}
        <button class="ghost" data-action="spell-search-open">Sostituisci</button>
      </div>`
      + (sheetState.castMsg?info(sheetState.castMsg):'');
    if(c.concentration === spell.name){
      html += `<div class="row"><strong class="grow" style="color:#9b2226">Concentrazione attiva</strong>
        <button class="link" data-action="concentration-stop">Interrompi</button></div>`;
    }
    const cantripMult = spell.level===0 ? (c.level>=17?4:c.level>=11?3:c.level>=5?2:1) : 1;
    [...new Set([...(spell.damageDice||[]), ...(spell.healingDice||[])])].forEach(dice => {
      const scaled = cantripMult>1 ? dice.replace(/^(\d+)d/, (m,n)=>(+n*cantripMult)+'d') : dice;
      html += `<div class="row"><button class="ghost" data-action="spell-dice" data-arg="${esc(scaled)}" data-name="${esc(spell.name)}">Tira ${esc(scaled)}${cantripMult>1?' (trucchetto potenziato)':''}</button></div>`;
    });
    if(spell.healingDice && spell.healingDice.length)
      html += info(`Cura: aggiungi il modificatore da incantatore ${signed(D.spellMod(c))} al tiro, se l'incantesimo lo prevede.`);
    if(sheetState.lastDamage)
      html += info(`Risultato: ${sheetState.lastDamage.total} (${sheetState.lastDamage.detail}).`);
    html += `<p class="spell-text">${esc(stripHigherLevels(spell))}</p>`;
    if(spell.higherLevels)
      html += `<h3>A livelli superiori</h3><p class="spell-text">${esc(spell.higherLevels)}</p>`;
  } else {
    html += `<label class="field">Nome</label><input type="text" id="row-name" value="${esc(row.name)}">
      <div class="row"><button class="act" data-action="row-name-save" data-arg="${index}">Salva nome</button>
      <button class="ghost" data-action="spell-search-open">Cerca nel compendio</button></div>`
      + stepper('Livello', row.level, 'step-row-level', index);
  }
  html += `<label class="field">Note sulla scheda</label>
    <input type="text" id="row-notes" value="${esc(row.notes)}">
    <div class="row"><button class="act" data-action="row-notes-save" data-arg="${index}">Salva note</button></div>
    <button class="link" data-action="row-clear" data-arg="${index}">Svuota questa riga</button>`;
  return html;
}

/* Azioni finestrelle */
const STEP_LIMITS = {
  level:[1,20], xp:[0,999999], armorClass:[1,40], hpCurrent:[0,999], hpMax:[1,999],
  hpTemp:[0,999], hitDiceSpent:[0,20], hitDiceMax:[0,20], deathSuccess:[0,3],
  deathFail:[0,3], profBonus:[0,10], initiativeOverride:[-10,20]
};
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if(!btn) return;
  const action = btn.dataset.action, arg = btn.dataset.arg, delta = parseInt(btn.dataset.delta||'0');
  const c = C();
  switch(action){
    case 'open': openSheet(arg); break;
    case 'save-text': {
      const el = $('edit-'+arg);
      update(ch => { ch[arg] = el.value; });
      break;
    }
    case 'step': {
      const [min,max] = STEP_LIMITS[arg] || [-999,999999];
      update(ch => {
        const cur = arg==='initiativeOverride' ? (ch.initiativeOverride ?? D.mod(ch,1)) : ch[arg];
        ch[arg] = Math.max(min, Math.min(max, cur + delta));
        if(arg==='level'){
          ch.hitDiceMax = ch.level;
          ch.hitDiceSpent = Math.min(ch.hitDiceSpent, ch.hitDiceMax);
          ch.profBonus = ch.level>=17?6:ch.level>=13?5:ch.level>=9?4:ch.level>=5?3:2;
        }
      });
      break;
    }
    case 'step-score': update(ch => { ch.scores[+arg] = Math.max(1, Math.min(30, ch.scores[+arg]+delta)); }); break;
    case 'step-slot-total': update(ch => { const cap=[4,3,3,3,3,2,2,1,1][+arg-1]; ch.slotsTotal[+arg-1] = Math.max(0, Math.min(cap, ch.slotsTotal[+arg-1]+delta)); ch.slotsSpent[+arg-1]=Math.min(ch.slotsSpent[+arg-1], ch.slotsTotal[+arg-1]); }); break;
    case 'step-slot-spent': update(ch => { ch.slotsSpent[+arg-1] = Math.max(0, Math.min(ch.slotsTotal[+arg-1], ch.slotsSpent[+arg-1]+delta)); }); break;
    case 'step-coin': update(ch => { ch.coins[+arg] = Math.max(0, ch.coins[+arg]+delta); }); break;
    case 'step-row-level': update(ch => { ch.spellRows[+arg].level = Math.max(0, Math.min(9, ch.spellRows[+arg].level+delta)); }); break;
    case 'toggle-shield': update(ch => { ch.shield = !ch.shield; ch.armorClass = Math.max(1, Math.min(40, ch.armorClass + (ch.shield?2:-2))); }); break;
    case 'toggle-inspiration': update(ch => { ch.inspiration = !ch.inspiration; }); break;
    case 'toggle-save-prof': update(ch => {
      const i=+arg, pos=ch.saveProf.indexOf(i);
      if(pos>=0) ch.saveProf.splice(pos,1); else ch.saveProf.push(i);
    }); break;
    case 'toggle-skill-prof': update(ch => {
      const pos=ch.skillProf.indexOf(arg);
      if(pos>=0) ch.skillProf.splice(pos,1); else ch.skillProf.push(arg);
      const epos=ch.skillExpertise.indexOf(arg); if(epos>=0) ch.skillExpertise.splice(epos,1);
    }); break;
    case 'toggle-skill-exp': update(ch => {
      const pos=ch.skillExpertise.indexOf(arg);
      if(pos>=0) ch.skillExpertise.splice(pos,1);
      else { ch.skillExpertise.push(arg); if(!ch.skillProf.includes(arg)) ch.skillProf.push(arg); }
    }); break;
    case 'xp-save': update(ch => { ch.xp = Math.max(0, parseInt($('xp-input').value)||0); }); break;
    case 'spell-level': sheetState.levelFilter=+arg; renderSheet(currentSheet,true); break;
    case 'initiative-auto': update(ch => { ch.initiativeOverride = null; }); break;
    case 'spell-ability': update(ch => { ch.spellAbility = +arg; }); break;
    case 'roll': {
      const r = rollD20(btn.dataset.label, +btn.dataset.bonus, +btn.dataset.adv);
      logRoll(r); sheetState.lastRoll = r; renderSheet(currentSheet, true);
      break;
    }
    case 'roll-physical': {
      const v = parseInt($('physical').value);
      if(v >= 1 && v <= 20){
        const r = rollD20(btn.dataset.label, +btn.dataset.bonus, 0, v);
        logRoll(r); sheetState.lastRoll = r; renderSheet(currentSheet, true);
      }
      break;
    }
    case 'hp': {
      const amt = Math.max(0, parseInt($('hp-amount').value) || 0);
      sheetState.hpAmount = amt;
      undoHp = [c.hpCurrent, c.hpMax, c.hpTemp];
      update(ch => {
        if(arg==='damage'){
          let rest = amt;
          const fromTemp = Math.min(ch.hpTemp, rest);
          ch.hpTemp -= fromTemp; rest -= fromTemp;
          ch.hpCurrent = Math.max(0, ch.hpCurrent - rest);
        } else if(arg==='heal'){
          const wasZero = ch.hpCurrent===0;
          ch.hpCurrent = Math.min(ch.hpMax, ch.hpCurrent + amt);
          if(wasZero && ch.hpCurrent>0){ ch.deathSuccess=0; ch.deathFail=0; }
        } else {
          ch.hpTemp = Math.max(ch.hpTemp, amt);
        }
      });
      break;
    }
    case 'hp-undo':
      if(undoHp){ const u = undoHp; undoHp = null;
        update(ch => { [ch.hpCurrent, ch.hpMax, ch.hpTemp] = u; }); }
      break;
    case 'long-rest': update(ch => {
      ch.hpCurrent = ch.hpMax; ch.hpTemp = 0; ch.deathSuccess = 0; ch.deathFail = 0;
      ch.slotsSpent = Array(9).fill(0);
      ch.hitDiceSpent = Math.max(0, ch.hitDiceSpent - Math.max(1, Math.floor(ch.hitDiceMax/2)));
    }); break;
    case 'hit-die': {
      if(c.hitDiceSpent < c.hitDiceMax){
        const r = rollExpression(`1d${c.hitDie}${signed(D.mod(c,2))}`, 'Dado Vita');
        logRoll(r); sheetState.lastRoll = r;
        update(ch => { ch.hitDiceSpent++; ch.hpCurrent = Math.min(ch.hpMax, ch.hpCurrent + Math.max(0,r.total)); if(ch.hpCurrent>0){ch.deathSuccess=0;ch.deathFail=0;} });
      }
      break;
    }
    case 'recover-hit-dice': update(ch => {
      ch.hitDiceSpent = Math.max(0, ch.hitDiceSpent - Math.max(1, Math.floor(ch.hitDiceMax/2)));
    }); break;
    case 'death-roll': {
      const r = rollD20('Tiro contro morte', 0);
      logRoll(r); sheetState.lastRoll = r;
      update(ch => {
        if(r.total === 20){ ch.hpCurrent = 1; ch.deathSuccess = 0; ch.deathFail = 0; }
        else if(r.total === 1){ ch.deathFail = Math.min(3, ch.deathFail + 2); }
        else if(r.total >= 10){ ch.deathSuccess = Math.min(3, ch.deathSuccess + 1); }
        else { ch.deathFail = Math.min(3, ch.deathFail + 1); }
      });
      break;
    }
    case 'death-reset': update(ch => { ch.deathSuccess = 0; ch.deathFail = 0; }); break;
    case 'use-slot': update(ch => {
      const lv=+arg;
      if(ch.slotsSpent[lv-1] < ch.slotsTotal[lv-1]) ch.slotsSpent[lv-1]++;
    }); break;
    case 'recover-slots': update(ch => { ch.slotsSpent = Array(9).fill(0); }); break;
    case 'weapon-damage': {
      const w = c.weapons[+arg];
      const r = rollExpression(w.damage, 'Danni '+w.name);
      if(r){ logRoll(r); sheetState.lastDamage = r; renderSheet(currentSheet, true); }
      break;
    }
    case 'weapon-save': update(ch => {
      ch.weapons[+arg] = { name:$('w-name').value, bonus:$('w-bonus').value,
                           damage:$('w-damage').value, notes:$('w-notes').value };
    }); break;
    case 'spell-search-open': sheetState.searching = true; sheetState.query=''; renderSheet(currentSheet); break;
    case 'spell-back': sheetState.searching = false; renderSheet(currentSheet); break;
    case 'spell-add': {
      const spell = SPELLS_BY_ID[btn.dataset.spell];
      sheetState.searching = false;
      update(ch => { ch.spellRows[+arg] = {level:spell.level, name:spell.name, spellId:spell.id, notes:''}; });
      break;
    }
    case 'spell-cast':
    case 'spell-cast-ritual': {
      const row = c.spellRows[+arg], spell = SPELLS_BY_ID[row.spellId];
      if(!spell) break;
      if(action==='spell-cast' && spell.level>0){
        const sel=$('cast-slot');
        const lv=sel?parseInt(sel.value):NaN;
        if(!lv || c.slotsSpent[lv-1]>=c.slotsTotal[lv-1]){
          sheetState.castMsg='Nessuno slot disponibile per lanciare '+spell.name+': riposa o usa un rituale, se previsto.';
          renderSheet(currentSheet,true); break;
        }
        sheetState.castMsg=`Lanciato ${spell.name} con uno slot di livello ${lv}.`;
        update(ch => { ch.slotsSpent[lv-1]++;
          if(spell.concentration) ch.concentration = spell.name; });
      } else {
        sheetState.castMsg = action==='spell-cast-ritual'
          ? `Lanciato ${spell.name} come rituale: nessuno slot consumato, tempo di lancio +10 minuti.`
          : `Lanciato ${spell.name}.`;
        update(ch => { if(spell.concentration) ch.concentration = spell.name; });
      }
      break;
    }
    case 'concentration-stop': update(ch => { ch.concentration = ''; }); break;
    case 'spell-dice': {
      const r = rollExpression(arg, `${btn.dataset.name} ${arg}`);
      if(r){ logRoll(r); sheetState.lastDamage = r; renderSheet(currentSheet, true); }
      break;
    }
    case 'row-name-save': update(ch => { ch.spellRows[+arg].name = $('row-name').value; }); break;
    case 'row-notes-save': update(ch => { ch.spellRows[+arg].notes = $('row-notes').value; }); break;
    case 'row-clear':
      sheetState.searching = true;
      update(ch => { ch.spellRows[+arg] = {level:0,name:'',spellId:'',notes:''}; });
      break;
  }
});

/* Menu personaggi + registro */
function showDialog(html){
  $('dialog').innerHTML = html;
  $('dialog-backdrop').hidden = false;
}
function closeDialog(){ $('dialog-backdrop').hidden = true; }
$('dialog-backdrop').addEventListener('click', e => { if(e.target === $('dialog-backdrop')) closeDialog(); });

$('btn-log').onclick = () => {
  showDialog('<h2>Registro dei tiri</h2>' +
    (state.rollLog.length
      ? state.rollLog.map(r =>
          `<div class="log-row"><div class="grow"><strong>${esc(r.label)}</strong>
             <div class="small">${esc(r.detail)}</div></div>
             <span class="total">${r.total}</span></div>`).join('')
      : '<p>Nessun tiro ancora. Tocca una voce della scheda per tirare.</p>') +
    '<div class="row"><button class="act" onclick="closeDialog()">Chiudi</button></div>');
};

$('btn-menu').onclick = () => {
  showDialog('<h2>Personaggi</h2>' +
    state.characters.map((ch,i) =>
      `<div class="char-row"><div class="grow"><strong>${esc(ch.name||'Senza nome')}</strong>
         <div class="meta">${esc(ch.species)} ${esc(ch.clazz)} ${ch.level}° · PF ${ch.hpCurrent}/${ch.hpMax}</div></div>
         ${i===state.active?'<span style="color:#9b2226">●</span>':''}
         <button class="link" data-menu="open" data-arg="${i}">Apri</button></div>`).join('') +
    `<div class="row">
       <button class="ghost" data-menu="duplicate">Duplica</button>
       <button class="ghost" data-menu="new">Nuovo vuoto</button>
       <button class="ghost" data-menu="demo">Nuova demo</button>
     </div>` +
    (state.characters.length > 1
      ? '<button class="link" data-menu="delete">Elimina personaggio attivo</button>' : '') +
    `<div class="row">
       <button class="ghost" data-menu="export">Esporta backup</button>
       <label class="ghost" style="display:inline-block;padding:9px 14px;border:1.5px solid #8a7a63;border-radius:10px;cursor:pointer">
         Importa backup<input type="file" id="import-file" accept="application/json" hidden>
       </label>
     </div>
     <p class="small">Scheda D&amp;D interattiva · web app separata da Compagno 5.5.
     I personaggi si salvano automaticamente in questo browser.</p>
     <div class="row"><button class="act" onclick="closeDialog()">Chiudi</button></div>`);
  const fileInput = $('import-file');
  if(fileInput) fileInput.onchange = () => {
    const file = fileInput.files[0];
    if(!file) return;
    file.text().then(text => {
      try {
        const parsed = JSON.parse(text);
        const list = parsed.characters || parsed;
        const valid = Array.isArray(list) && list.length && list.every(ch =>
          ch && typeof ch==='object' && Array.isArray(ch.scores) && ch.scores.length===6 &&
          Array.isArray(ch.weapons) && Array.isArray(ch.spellRows));
        if(valid && confirm(`Importare ${list.length} personaggi? Sostituiranno quelli attuali in questo browser.`)){
          state.characters = list.map(ch => Object.assign(blankCharacter(), ch));
          state.active = Math.min(parsed.active||0, list.length-1);
          state.rollLog = Array.isArray(parsed.rollLog)?parsed.rollLog:[];
          save(true); renderLabels(); closeDialog();
        } else if(!valid) alert('File di backup non valido: personaggi non riconosciuti.');
      } catch(e) { alert('File di backup non valido.'); }
    });
  };
};
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-menu]');
  if(!btn) return;
  const action = btn.dataset.menu;
  if(action === 'open'){ state.active = +btn.dataset.arg; save(true); renderLabels(); closeDialog(); }
  else if(action === 'duplicate'){
    const copy = JSON.parse(JSON.stringify(C()));
    copy.name += ' (copia)';
    state.characters.push(copy); state.active = state.characters.length - 1;
    save(true); renderLabels(); closeDialog();
  }
  else if(action === 'new'){
    const ch = blankCharacter(); ch.name = 'Nuovo personaggio';
    state.characters.push(ch); state.active = state.characters.length - 1;
    save(true); renderLabels(); closeDialog();
  }
  else if(action === 'demo'){
    state.characters.push(demoCharacter()); state.active = state.characters.length - 1;
    save(true); renderLabels(); closeDialog();
  }
  else if(action === 'delete'){
    if(!confirm('Eliminare definitivamente il personaggio attivo?')) return;
    state.characters.splice(state.active, 1); state.active = 0;
    save(true); renderLabels(); closeDialog();
  }
  else if(action === 'export'){
    flushSave();
    const blob = new Blob([JSON.stringify(
      {app:'scheda-interattiva', version:2, characters:state.characters, active:state.active, rollLog:state.rollLog}, null, 2)],
      {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'scheda-interattiva-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }
});

/* Avvio: dati incorporati (file unico) o fetch (cartella web) */
async function init(){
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
  SPELLS_BY_ID = Object.fromEntries(SPELLS.map(s => [s.id, s]));
  setPage(1);
  layout();
  // Parametri per screenshot/verifica: ?pagina=2&voce=pf&voci=1
  const params = new URLSearchParams(location.search);
  if(params.get('pagina') === '2') setPage(2);
  if(params.get('voci') === '1') $('btn-highlight').click();
  if(params.get('demo') === 'lungo'){ noSave=true;
    const c = demoCharacter();
    Object.assign(c,{name:'Alessandro Ventolungo di Montebruno',background:'Eremita delle Terre Selvagge',
      clazz:'Guerriero',species:'Dragonide',subclass:'Campione del Drago Antico',level:20,xp:355000,
      armorClass:24,shield:true,hpCurrent:187,hpMax:214,hpTemp:25,hitDiceSpent:13,hitDiceMax:20,
      deathSuccess:2,deathFail:1,profBonus:6,speed:'12 m',size:'Grande',
      scores:[20,18,16,14,15,13],alignment:'Legale neutrale',coins:[1234,567,89,12345,678],
      attunement:'Anello di protezione\nMantello elfico\nSpada fiammeggiante'});
    c.weapons[0]={name:'Spada lunga del drago antico',bonus:'+11',damage:'1d8+5 taglienti +2d6 fuoco',notes:'Versatile · maestria Vessazione'};
    c.slotsTotal=[4,3,3,3,2,1,1,1,1]; c.slotsSpent=[2,1,0,1,0,0,0,0,0];
    state.characters[state.active]=c; renderLabels();
  }
  if(params.get('voce')) openSheet(params.get('voce'));
  if(params.get('menu') === '1') $('btn-menu').click();
  if(window.requestIdleCallback) requestIdleCallback(preloadPages,{timeout:2500});
  else setTimeout(preloadPages, 800);
  setTimeout(()=>{ const h=$('hint'); if(h) h.style.opacity='0'; }, 5000);
}
window.__scheda={openSheet,closeSheet,setPage,shapeFor,replicaFor,hotspots:()=>HOTSPOTS};
init();
