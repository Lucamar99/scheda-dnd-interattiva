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
/* Condizioni 2024: nome + effetto in breve, per il tavolo. */
const CONDITIONS = [
  ['Accecato','Non vedi: fallisci le prove che richiedono la vista; attacchi contro di te con vantaggio, i tuoi con svantaggio.'],
  ['Affascinato','Non puoi attaccare chi ti ha affascinato né sceglierlo come bersaglio di effetti dannosi; vantaggio sociale per lui.'],
  ['Afferrato','Velocità 0; svantaggio agli attacchi contro chi non ti afferra.'],
  ['Assordato','Non senti: fallisci le prove che richiedono l\'udito.'],
  ['Avvelenato','Svantaggio a tiri per colpire e prove di caratteristica.'],
  ['Inabile','Non puoi compiere azioni, azioni bonus o reazioni; concentrazione interrotta.'],
  ['Invisibile','Non puoi essere visto senza mezzi speciali: vantaggio ai tuoi attacchi, svantaggio a quelli contro di te.'],
  ['Paralizzato','Inabile e velocità 0; fallisci TS Forza e Destrezza; attacchi contro di te con vantaggio e critici automatici da vicino.'],
  ['Pietrificato','Trasformato in sostanza inanimata: inabile, resistenza a tutti i danni, immune a veleno e malattia.'],
  ['Prono','Svantaggio ai tuoi attacchi; attacchi da vicino contro di te con vantaggio, da lontano con svantaggio. Alzarti costa metà movimento.'],
  ['Privo di sensi','Inabile, prono, lasci cadere ciò che impugni; attacchi contro di te con vantaggio e critici automatici da vicino; concentrazione interrotta.'],
  ['Spaventato','Svantaggio a prove e attacchi finché vedi la fonte; non puoi avvicinarti volontariamente a essa.'],
  ['Stordito','Inabile, velocità 0; fallisci TS Forza e Destrezza; attacchi contro di te con vantaggio.'],
  ['Trattenuto','Velocità 0; attacchi contro di te con vantaggio, i tuoi con svantaggio; svantaggio ai TS Destrezza.']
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
    coins:[0,0,0,0,0], concentration:'', conditions:[], exhaustion:0,
    portrait:'', sessionNotes:'', effects:[],
    economy:{action:false,bonus:false,reaction:false,move:false}, vaiTuttoA:{}, vaiTuttoB:{}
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

/* ============================================================
   Ciclo 3 — robustezza dati. Ogni personaggio che entra in app
   (salvataggio locale, backup importato, annulla) passa da
   sanitizeCharacter: tipi verificati, intervalli limitati,
   array annidati ricostruiti alla lunghezza giusta, campi
   mancanti completati, condizioni/esaurimento migrati dai
   backup vecchi. Niente merge superficiale: un campo corrotto
   (scores stringa, weapons null, active negativo...) non deve
   mai far cadere scheda, pannelli o calcoli. Le correzioni
   vengono contate e riferite all'utente: nessuna perdita
   silenziosa (l'originale corrotto viene conservato a parte).
   ============================================================ */
const SLOT_CAPS = [4,3,3,3,3,2,2,1,1];
const TEXT_CAP_SHORT = 500, TEXT_CAP_LONG = 30000, MAX_CHARACTERS = 100;
const CONDITION_NAMES = CONDITIONS.map(c => c[0]);
const SKILL_NAMES = SKILLS.map(s => s[0]);
function repairNote(repairs, note){ if(repairs) repairs.push(note); }
function sanitizeCharacter(raw, repairs){
  const c = blankCharacter();
  if(!raw || typeof raw !== 'object' || Array.isArray(raw)){
    repairNote(repairs, 'personaggio non valido sostituito da scheda vuota');
    return c;
  }
  // Alias di backup molto vecchi / altri strumenti: solo se il
  // campo canonico manca, mai sopra un valore presente.
  const src = {...raw};
  if(src.clazz == null && typeof src.class === 'string'){ src.clazz = src.class; repairNote(repairs,'campo class migrato in classe'); }
  if(src.species == null && typeof src.race === 'string'){ src.species = src.race; repairNote(repairs,'campo race migrato in specie'); }
  if(src.exhaustion == null && src.exhaustionLevel != null){ src.exhaustion = src.exhaustionLevel; repairNote(repairs,'esaurimento migrato dal vecchio campo'); }
  const known = new Set([...Object.keys(c), 'class','race','exhaustionLevel']);
  if(Object.keys(src).some(k => !known.has(k)))
    repairNote(repairs, 'campi sconosciuti ignorati');
  const num = (field, def, min, max) => {
    let v = src[field];
    if(v == null){ if(!(field in src)) repairNote(repairs,'campi mancanti completati'); return def; }
    if(typeof v === 'string'){ const t = v.trim().replace(',','.'); v = t === '' ? NaN : Number(t);
      if(Number.isFinite(v)) repairNote(repairs,'numeri salvati come testo convertiti'); }
    if(typeof v !== 'number' || !Number.isFinite(v)){
      repairNote(repairs,'valori numerici non validi ripristinati'); return def; }
    const r = Math.round(v), cl = Math.max(min, Math.min(max, r));
    if(cl !== v) repairNote(repairs,'valori fuori intervallo limitati');
    return cl;
  };
  const str = (field, cap) => {
    const v = src[field];
    if(v == null){ if(!(field in src)) repairNote(repairs,'campi mancanti completati'); return ''; }
    if(typeof v !== 'string'){ repairNote(repairs,'testi non validi ripristinati'); return ''; }
    if(v.length > cap){ repairNote(repairs,'testi troppo lunghi accorciati'); return v.slice(0, cap); }
    return v;
  };
  const bool = field => {
    const v = src[field];
    if(typeof v === 'boolean') return v;
    if(v == null){ if(!(field in src)) repairNote(repairs,'campi mancanti completati'); return false; }
    repairNote(repairs,'valori sì/no non validi corretti');
    return v === 1 || v === 'true' || v === 'si' || v === 'sì';
  };
  for(const f of ['name','background','clazz','species','subclass','speed','size','alignment','concentration'])
    c[f] = str(f, TEXT_CAP_SHORT);
  for(const f of ['training','classFeatures','speciesTraits','feats','appearance','story','languages','equipment','attunement'])
    c[f] = str(f, TEXT_CAP_LONG);
  c.level = num('level',1,1,20); c.xp = num('xp',0,0,999999);
  c.armorClass = num('armorClass',10,1,40);
  c.hpCurrent = num('hpCurrent',10,0,999); c.hpMax = num('hpMax',10,1,999);
  c.hpTemp = num('hpTemp',0,0,999);
  c.hitDiceSpent = num('hitDiceSpent',0,0,20); c.hitDiceMax = num('hitDiceMax',1,0,20);
  c.deathSuccess = num('deathSuccess',0,0,3); c.deathFail = num('deathFail',0,0,3);
  c.profBonus = num('profBonus',2,0,10); c.spellAbility = num('spellAbility',4,0,5);
  c.exhaustion = num('exhaustion',0,0,6);
  c.shield = bool('shield'); c.inspiration = bool('inspiration');
  const hd = num('hitDie',8,4,20);
  c.hitDie = [4,6,8,10,12,20].includes(hd) ? hd : 8;
  if(c.hitDie !== hd) repairNote(repairs,'Dado Vita non valido ripristinato (d8)');
  c.initiativeOverride = src.initiativeOverride == null ? null
    : num('initiativeOverride',0,-10,20);
  const intList = (field, len, def, min, max, caps) => {
    const v = src[field];
    if(!Array.isArray(v)){ repairNote(repairs,'elenchi numerici ricostruiti');
      return Array.from({length:len},(_,i)=>def(i)); }
    if(v.length !== len) repairNote(repairs,'elenchi numerici riallineati');
    return Array.from({length:len},(_,i)=>{
      let x = v[i];
      if(typeof x === 'string') x = Number(x.trim().replace(',','.'));
      if(typeof x !== 'number' || !Number.isFinite(x)){
        if(i < v.length) repairNote(repairs,'valori numerici non validi ripristinati');
        return def(i); }
      const cap = caps ? caps[i] : max;
      const cl = Math.max(min, Math.min(cap, Math.round(x)));
      if(cl !== x) repairNote(repairs,'valori fuori intervallo limitati');
      return cl;
    });
  };
  c.scores = intList('scores',6,()=>10,1,30);
  c.slotsTotal = intList('slotsTotal',9,()=>0,0,4,SLOT_CAPS);
  c.slotsSpent = intList('slotsSpent',9,()=>0,0,4,SLOT_CAPS)
    .map((v,i)=>{ if(v > c.slotsTotal[i]){ repairNote(repairs,'slot spesi oltre il totale corretti'); return c.slotsTotal[i]; } return v; });
  c.coins = intList('coins',5,()=>0,0,999999999);
  const pickList = (field, allowed) => {
    const v = src[field];
    if(!Array.isArray(v)){ if(field in src) repairNote(repairs,'elenchi ricostruiti');
      else repairNote(repairs,'campi mancanti completati'); return []; }
    const out = [...new Set(v.filter(x => allowed.includes(x)))];
    if(out.length !== v.length) repairNote(repairs,'voci non riconosciute rimosse dagli elenchi');
    return out;
  };
  c.saveProf = pickList('saveProf',[0,1,2,3,4,5]);
  c.skillProf = pickList('skillProf',SKILL_NAMES);
  c.skillExpertise = pickList('skillExpertise',SKILL_NAMES);
  for(const sk of c.skillExpertise)
    if(!c.skillProf.includes(sk)){ c.skillProf.push(sk);
      repairNote(repairs,'maestria senza competenza completata'); }
  // Condizioni: array moderno, oppure mappa {nome:true} di vecchi backup.
  if(Array.isArray(src.conditions)) c.conditions = pickList('conditions',CONDITION_NAMES);
  else if(src.conditions && typeof src.conditions === 'object'){
    c.conditions = CONDITION_NAMES.filter(n => src.conditions[n]);
    repairNote(repairs,'condizioni migrate dal vecchio formato');
  } else { c.conditions = [];
    repairNote(repairs, 'conditions' in src ? 'condizioni ricostruite' : 'campi mancanti completati'); }
  const rows = (field, len, blank, fill) => {
    const v = src[field];
    if(!Array.isArray(v)){ repairNote(repairs,'righe della scheda ricostruite');
      return Array.from({length:len},blank); }
    if(v.length !== len) repairNote(repairs, v.length > len
      ? 'righe in eccesso oltre quelle della scheda rimosse' : 'righe mancanti completate');
    return Array.from({length:len},(_,i)=>{
      const r = v[i];
      if(!r || typeof r !== 'object' || Array.isArray(r)){
        if(i < v.length) repairNote(repairs,'righe non valide sostituite da righe vuote');
        return blank(); }
      return fill(r);
    });
  };
  const rowStr = (r,f) => typeof r[f] === 'string' ? r[f].slice(0,TEXT_CAP_SHORT) : '';
  c.weapons = rows('weapons',6,()=>({name:'',bonus:'',damage:'',notes:''}),
    r => ({name:rowStr(r,'name'),bonus:rowStr(r,'bonus'),damage:rowStr(r,'damage'),notes:rowStr(r,'notes')}));
  c.spellRows = rows('spellRows',30,()=>({level:0,name:'',spellId:'',notes:''}), r => {
    let lv = typeof r.level === 'string' ? Number(r.level) : r.level;
    if(typeof lv !== 'number' || !Number.isFinite(lv)) lv = 0;
    return {level:Math.max(0,Math.min(9,Math.round(lv))),
      name:rowStr(r,'name'), spellId:rowStr(r,'spellId'), notes:rowStr(r,'notes')};
  });
  c.portrait = (typeof src.portrait==='string'
    && /^data:image\/(jpeg|png|webp);base64,/.test(src.portrait)
    && src.portrait.length<=260000) ? src.portrait : '';
  if(src.portrait && !c.portrait) repairNote(repairs,'ritratto non valido rimosso');
  c.sessionNotes = typeof src.sessionNotes==='string'
    ? src.sessionNotes.slice(0,TEXT_CAP_LONG) : '';
  c.effects = Array.isArray(src.effects) ? src.effects.slice(0,30)
    .filter(e=>e&&typeof e==='object'&&typeof e.name==='string'&&e.name.trim())
    .map(e=>({name:e.name.slice(0,120),
      rounds:Math.max(0,Math.min(999,Math.round(+e.rounds)||0)),
      note:typeof e.note==='string'?e.note.slice(0,300):''})) : [];
  const eco=(src.economy&&typeof src.economy==='object')?src.economy:{};
  c.economy={action:!!eco.action,bonus:!!eco.bonus,
    reaction:!!eco.reaction,move:!!eco.move};
  c.vaiTuttoA={}; c.vaiTuttoB={};
  for(const f of ['vaiTuttoA','vaiTuttoB'])
  if(src[f]&&typeof src[f]==='object'&&!Array.isArray(src[f])){
    try{const s=JSON.stringify(src[f]);
      if(s.length<=400000)c[f]=JSON.parse(s);
      else repairNote(repairs,'dati aggiuntivi troppo grandi non importati');}catch(e){}
  }
  return c;
}
function sanitizeRollLog(raw, repairs){
  if(!Array.isArray(raw)){ if(raw != null) repairNote(repairs,'registro tiri ricostruito'); return []; }
  const out = [];
  for(const r of raw){
    if(r && typeof r === 'object' && typeof r.label === 'string'
       && typeof r.total === 'number' && Number.isFinite(r.total))
      out.push({label:r.label.slice(0,200),
        detail:typeof r.detail === 'string' ? r.detail.slice(0,500) : '',
        total:r.total});
    else repairNote(repairs,'voci del registro tiri non valide rimosse');
    if(out.length >= 60) break;
  }
  return out;
}
/* Accetta {characters,active,rollLog}, un array di personaggi o un
   singolo personaggio. Restituisce null se non c'è nulla di valido. */
function defaultExtras(){return{settings:{vibrate:true,sound:false,wake:false},
  compFav:[],compRecent:[],homebrew:[],snapshots:[],personalDict:{},
  lastBackupAt:0,savedAt:0,combatRound:0,extrasVaiTuttoA:{},extrasVaiTuttoB:{}};}
function sanitizeExtras(parsed,repairs){
  const x=defaultExtras(); if(!parsed||typeof parsed!=='object')return x;
  const st=(parsed.settings&&typeof parsed.settings==='object')?parsed.settings:{};
  x.settings={vibrate:st.vibrate!==false,sound:!!st.sound,wake:!!st.wake};
  const strList=(v,max)=>Array.isArray(v)?[...new Set(v.filter(i=>typeof i==='string'))].slice(0,max):[];
  x.compFav=strList(parsed.compFav,500); x.compRecent=strList(parsed.compRecent,60);
  x.homebrew=Array.isArray(parsed.homebrew)?parsed.homebrew.slice(0,200)
    .filter(i=>i&&typeof i==='object'&&typeof i.name==='string'&&i.name.trim())
    .map(i=>({id:String(i.id||('hb-'+Math.random().toString(36).slice(2,9))).slice(0,60),
      name:i.name.slice(0,160),cat:'Homebrew',
      sub:typeof i.sub==='string'?i.sub.slice(0,120):'Homebrew',
      summary:typeof i.summary==='string'?i.summary.slice(0,400):'',
      desc:typeof i.desc==='string'?i.desc.slice(0,20000):''})):[];
  x.snapshots=Array.isArray(parsed.snapshots)?parsed.snapshots.slice(0,20)
    .filter(sn=>sn&&typeof sn==='object'&&Array.isArray(sn.characters)&&sn.characters.length)
    .map(sn=>({at:+sn.at||0,label:String(sn.label||'Snapshot').slice(0,120),
      active:Math.max(0,Math.min(sn.characters.length-1,+sn.active||0)),
      characters:sn.characters.slice(0,MAX_CHARACTERS)
        .filter(ch=>ch&&typeof ch==='object').map(ch=>sanitizeCharacter(ch,repairs))})):[];
  if(parsed.personalDict&&typeof parsed.personalDict==='object')
    for(const[k,v]of Object.entries(parsed.personalDict).slice(0,1000))
      if(typeof v==='string'&&v.trim())x.personalDict[k.slice(0,60)]=v.slice(0,60);
  x.lastBackupAt=+parsed.lastBackupAt||0; x.savedAt=+parsed.savedAt||0;
  x.combatRound=Math.max(0,Math.min(9999,Math.round(+parsed.combatRound)||0));
  x.extrasVaiTuttoA={}; x.extrasVaiTuttoB={};
  for(const f of ['extrasVaiTuttoA','extrasVaiTuttoB'])
  if(parsed[f]&&typeof parsed[f]==='object'&&!Array.isArray(parsed[f])){
    try{const s=JSON.stringify(parsed[f]);
      if(s.length<=600000)x[f]=JSON.parse(s);}catch(e){}
  }
  return x;
}
function sanitizeState(parsed, repairs){
  let list = null, active = 0, rollLog = [];
  if(Array.isArray(parsed)) list = parsed;
  else if(parsed && typeof parsed === 'object'){
    if(Array.isArray(parsed.characters)){ list = parsed.characters;
      active = parsed.active; rollLog = parsed.rollLog; }
    else if(Array.isArray(parsed.scores) || typeof parsed.name === 'string') list = [parsed];
  }
  if(!list || !list.length) return null;
  const valid = list.filter(ch => ch && typeof ch === 'object' && !Array.isArray(ch));
  if(valid.length !== list.length)
    repairNote(repairs,'personaggi non validi scartati');
  if(!valid.length) return null;
  if(valid.length > MAX_CHARACTERS)
    repairNote(repairs,'personaggi oltre il massimo di '+MAX_CHARACTERS+' non importati');
  const characters = valid.slice(0,MAX_CHARACTERS)
    .map(ch => sanitizeCharacter(ch, repairs));
  let act = typeof active === 'string' ? Number(active) : active;
  if(typeof act !== 'number' || !Number.isFinite(act)) act = 0;
  act = Math.max(0, Math.min(characters.length-1, Math.floor(act)));
  if(act !== active) repairNote(repairs,'personaggio attivo riallineato');
  return {characters, active:act, rollLog:sanitizeRollLog(rollLog, repairs),
    ...sanitizeExtras(parsed,repairs)};
}
function repairsSummary(repairs){
  const notes = [...new Set(repairs||[])];
  return notes.length ? notes.slice(0,6).join('; ')
    + (notes.length > 6 ? '; e altre correzioni' : '') : '';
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
  spellAttack: c => c.profBonus + D.spellMod(c),
  exhPenalty: c => 2 * (c.exhaustion || 0)
};

/* ============================================================
   Ciclo 4 — personaggio e progressione. Soglie PE e bonus di
   competenza dal Manuale del Giocatore 2024; valore fisso del
   Dado Vita (meta' dado +1) come alternativa al tiro. Nessuna
   tabella di classe inventata: slot e privilegi restano manuali
   dichiarati, perche' dipendono da classe/sottoclasse. Gli
   override manuali (competenza, Dadi Vita massimi) vengono
   rispettati: si aggiornano da soli solo se seguivano gia' il
   livello, altrimenti l'anteprima lo dichiara e non li tocca.
   ============================================================ */
const XP_THRESHOLDS=[0,300,900,2700,6500,14000,23000,34000,48000,64000,
  85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
const profForLevel=l=>l>=17?6:l>=13?5:l>=9?4:l>=5?3:2;
const levelForXp=xp=>{let l=1;XP_THRESHOLDS.forEach((t,i)=>{if(xp>=t)l=i+1;});return l;};
const fixedHitDieValue=c=>Math.max(1,c.hitDie/2+1+mod(c.scores[2]));
function levelPreview(c,target){
  target=Math.max(1,Math.min(20,Math.round(target)||c.level));
  const levels=target-c.level;
  return {from:c.level,to:target,levels,
    profTracked:c.profBonus===profForLevel(c.level),
    profFrom:c.profBonus,profTo:profForLevel(target),
    diceTracked:c.hitDiceMax===c.level,
    diceFrom:c.hitDiceMax,diceTo:target,
    hpPerLevel:fixedHitDieValue(c),
    hpGain:levels>0?fixedHitDieValue(c)*levels:0,
    subclassDue:c.level<3&&target>=3,
    asiDue:[4,8,12,16,19].some(l=>c.level<l&&target>=l)};
}
function applyLevelChange(ch,target,applyHp){
  const p=levelPreview(ch,target);
  ch.level=p.to;
  if(p.profTracked) ch.profBonus=p.profTo;
  if(p.diceTracked){ ch.hitDiceMax=p.to;
    ch.hitDiceSpent=Math.min(ch.hitDiceSpent,ch.hitDiceMax); }
  if(applyHp&&p.hpGain>0){
    ch.hpMax=Math.min(999,ch.hpMax+p.hpGain);
    ch.hpCurrent=Math.min(ch.hpMax,ch.hpCurrent+p.hpGain);
  }
  return p;
}
function uniqueName(base,characters){
  // Duplicare una copia continua la serie: (copia), (copia 2)...
  const root=(String(base||'').trim().replace(/\s*\(copia(?: \d+)?\)$/,'')||'Senza nome');
  const taken=new Set(characters.map(c=>String(c.name||'').trim().toLowerCase()));
  const fit=suffix=>{
    const room=TEXT_CAP_SHORT-suffix.length;
    return root.slice(0,Math.max(0,room)).trimEnd()+suffix;
  };
  let name=fit(' (copia)');
  for(let n=2;taken.has(name.toLowerCase());n++) name=fit(' (copia '+n+')');
  return name;
}
/* Creazione guidata: valori derivati dichiarati e modificabili
   dopo (PF massimi dal Dado Vita, CA senza armatura 10+Des). */
function createCharacter(opts){
  const c=blankCharacter(), o=opts||{};
  const clamp=(v,min,max,def)=>{const n=Number(v);
    return Number.isFinite(n)?Math.max(min,Math.min(max,Math.round(n))):def;};
  c.name=String(o.name||'').trim().slice(0,TEXT_CAP_SHORT);
  c.clazz=String(o.clazz||'').trim().slice(0,TEXT_CAP_SHORT);
  c.species=String(o.species||'').trim().slice(0,TEXT_CAP_SHORT);
  c.background=String(o.background||'').trim().slice(0,TEXT_CAP_SHORT);
  c.subclass=String(o.subclass||'').trim().slice(0,TEXT_CAP_SHORT);
  c.level=clamp(o.level,1,20,1);
  c.xp=XP_THRESHOLDS[c.level-1];
  c.hitDie=[6,8,10,12].includes(+o.hitDie)?+o.hitDie:8;
  if(Array.isArray(o.scores))
    c.scores=o.scores.slice(0,6).map(v=>clamp(v,1,30,10))
      .concat([10,10,10,10,10,10]).slice(0,6);
  c.profBonus=profForLevel(c.level);
  c.hitDiceMax=c.level; c.hitDiceSpent=0;
  const first=Math.max(1,c.hitDie+mod(c.scores[2]));
  c.hpMax=Math.min(999,first+(c.level-1)*fixedHitDieValue(c));
  c.hpCurrent=c.hpMax;
  c.armorClass=Math.max(1,Math.min(40,10+mod(c.scores[1])));
  return c;
}

/* Dadi */
function rollDie(sides){ return 1 + Math.floor(Math.random()*sides); }
function rollExpression(expr, label, crit=false){
  const groups=[...String(expr).matchAll(/(\d+)\s*d\s*(\d+)/gi)].slice(0,20);
  if(!groups.length) return null;
  let total=0; const parts=[];
  for(const m of groups){
    const count=Math.min(40,parseInt(m[1])*(crit?2:1)), sides=Math.max(2,Math.min(1000,parseInt(m[2])));
    const rolls=Array.from({length:count},()=>rollDie(sides));
    total+=rolls.reduce((a,b)=>a+b,0);
    parts.push(`${count}d${sides} [${rolls.join(', ')}]`);
  }
  const rest=String(expr).replace(/\d+\s*d\s*\d+/gi,'');
  const bonus=(rest.match(/[+-]\s*\d+/g)||[]).reduce((a,x)=>a+parseInt(x.replace(/\s/g,'')),0);
  total+=bonus;
  return {label, detail:(crit?'critico: dadi raddoppiati · ':'')+parts.join(' + ')+(bonus?` ${signed(bonus)}`:''), total};
}
function rollD20(label, bonus, advantage=0, physical=null){
  if(physical!=null){
    const p = Math.max(1, Math.min(20, physical));
    return {label, detail:`d20 fisico ${p} ${signed(bonus)}`, total:p+bonus, raw:p};
  }
  if(advantage>0){ const a=rollDie(20),b=rollDie(20),best=Math.max(a,b);
    return {label, detail:`d20 vantaggio [${a}, ${b}] → ${best} ${signed(bonus)}`, total:best+bonus, raw:best}; }
  if(advantage<0){ const a=rollDie(20),b=rollDie(20),worst=Math.min(a,b);
    return {label, detail:`d20 svantaggio [${a}, ${b}] → ${worst} ${signed(bonus)}`, total:worst+bonus, raw:worst}; }
  const a=rollDie(20);
  return {label, detail:`d20 ${a} ${signed(bonus)}`, total:a+bonus, raw:a};
}

/* Stato + salvataggio locale */
const STORE_KEY = 'scheda-interattiva-v1';
let state = { characters:[demoCharacter()], active:0, rollLog:[], ...defaultExtras() };
let loadNotice = '';
let saveTimer=null, savePending=false, saveFailToastAt=0;
try {
  const raw = localStorage.getItem(STORE_KEY);
  if(raw){
    let parsed = null, parseOk = true;
    try { parsed = JSON.parse(raw); } catch(e) { parseOk = false; }
    const repairs = [];
    const clean = parseOk ? sanitizeState(parsed, repairs) : null;
    if(clean){
      state = clean;
      if(repairs.length){
        // Originale conservato a parte prima di riscrivere pulito:
        // il ripristino non deve mai essere una perdita silenziosa.
        let rescued = false;
        try { localStorage.setItem(STORE_KEY+'-originale', raw); rescued = true; } catch(e) {}
        loadNotice = 'Dati salvati ripristinati con correzioni ('+repairsSummary(repairs)+').'
          + (rescued ? ' Copia dell\'originale conservata nel browser.' : '');
        savePending = true;
      }
    } else {
      let rescued = false;
      try { localStorage.setItem(STORE_KEY+'-originale', raw); rescued = true; } catch(e) {}
      loadNotice = 'I dati salvati in questo browser non erano leggibili: parti dalla demo.'
        + (rescued ? ' Una copia dell\'originale è conservata nel browser; importa un backup per recuperare i personaggi.'
                    : ' Importa un backup per recuperare i personaggi.');
    }
  }
} catch(e) {
  loadNotice = 'Salvataggio nel browser non disponibile (spazio negato o navigazione privata): le modifiche restano solo in questa sessione, esporta un backup.';
}
let page = 1, highlight = false, currentSheet = null, undoState = null, redoState = null;
let SPELLS = [], SPELLS_BY_ID = {}, HOTSPOTS = [];
const C = () => state.characters[state.active];
let noSave=false;
/* Salvataggio debounced: JSON.stringify+localStorage sono sincroni e
   non devono cadere dentro un'animazione o a ogni stepper. Flush
   immediato su azioni critiche (menu/import/export) e quando la
   pagina sta per sparire, così non si perde nulla. */
function flushSave(force=false){
  if(noSave) return true;
  if(!savePending && !force) return true;
  clearTimeout(saveTimer); saveTimer=null;
  state.savedAt=Date.now();
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    savePending=false;
    if(typeof idbMirror==='function')idbMirror();
    if(typeof snapshotMaybe==='function')snapshotMaybe();
    if(typeof syncSendState==='function')syncSendState();
    return true;
  } catch(e) {
    // Spazio pieno/negato: prima si riprova senza registro tiri
    // (i personaggi contano più del registro), poi si resta in
    // attesa di riprovare alla prossima modifica: mai dichiarare
    // salvato ciò che non lo è.
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(
        {characters:state.characters, active:state.active, rollLog:[]}));
      savePending=false;
      showToast('Spazio del browser quasi pieno: personaggi salvati, registro dei tiri non salvato. Esporta un backup.');
      return true;
    } catch(e2) {
      savePending=true;
      if(!loadNotice && Date.now()-saveFailToastAt > 15000){
        saveFailToastAt=Date.now();
        showToast('Salvataggio non riuscito: spazio del browser pieno o negato. Le modifiche restano in memoria: esporta un backup.');
      }
      return false;
    }
  }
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
let announceFlip=false;
function announce(msg){
  const el=document.getElementById('sr-live'); if(!el||!msg) return;
  announceFlip=!announceFlip;
  el.textContent=String(msg)+(announceFlip?'\u00a0':'');
}
let toastUntil=0;
const toastQueue=[]; let toastActive=null, toastDefault=null;
function toastCleanup(h){
  clearTimeout(showToast.t); clearTimeout(showToast.t2);
  h.classList.remove('toast'); h.style.opacity=''; h.removeAttribute('title');
  if(toastDefault!=null) h.textContent=toastDefault;
  toastUntil=0; toastActive=null;
  if(typeof scale!=='undefined' && scale>1.01) h.style.display='none';
  else h.style.display='';
  if(typeof hintShown!=='undefined') hintShown = h.style.display!=='none';
}
function toastNext(){
  const h=$('hint'); if(!h){toastQueue.length=0;return;}
  const msg=toastQueue.shift();
  if(msg==null){ toastCleanup(h); return; }
  toastActive=msg; toastUntil=Date.now()+3000;
  const short=msg.length>96?msg.slice(0,93).trimEnd()+'…':msg;
  h.textContent=short; h.title=msg; h.classList.add('toast');
  h.style.display=''; h.style.opacity='1';
  clearTimeout(showToast.t); clearTimeout(showToast.t2);
  showToast.t=setTimeout(()=>{
    h.style.opacity='0';
    showToast.t2=setTimeout(()=>{ if(toastQueue.length) toastNext(); else toastCleanup(h); },260);
  },3000);
}
function showToast(msg){ const h=$('hint'); if(!h) return;
  const text=String(msg==null?'':msg).trim(); if(!text) return;
  announce(text);
  if(toastDefault==null && !h.classList.contains('toast')) toastDefault=h.textContent;
  /* Niente duplicati consecutivi, coda corta: un toast nuovo
     non resta bloccato dietro uno vecchio infinito. */
  if(text===toastActive || toastQueue[toastQueue.length-1]===text) return;
  if(toastQueue.length>=2) toastQueue.shift();
  toastQueue.push(text);
  if(toastActive==null) toastNext();
}
function focusSignature(el){
  if(!el||el===document.body) return null;
  if(el.id) return {id:el.id};
  const d=el.dataset||{};
  if(d.action) return {action:d.action,arg:d.arg||'',delta:d.delta||'',spell:d.spell||''};
  if(d.menu) return {menu:d.menu,arg:d.arg||''};
  if(d.voice) return {voice:d.voice};
  if(d.hotspot) return {hotspot:d.hotspot};
  return null;
}
function restoreFocusSignature(sig,root){
  if(!sig) return false;
  const scope=root||document;
  let el=null;
  if(sig.id) el=document.getElementById(sig.id);
  else if(scope.querySelectorAll){
    el=[...scope.querySelectorAll('button,input,textarea,select,[tabindex]')].find(x=>{
      const d=x.dataset||{};
      return (sig.action&&d.action===sig.action&&(d.arg||'')===sig.arg&&(d.delta||'')===sig.delta&&(d.spell||'')===sig.spell)
        || (sig.menu&&d.menu===sig.menu&&(d.arg||'')===sig.arg)
        || (sig.voice&&d.voice===sig.voice)
        || (sig.hotspot&&d.hotspot===sig.hotspot);
    });
  }
  if(el&&el.focus){ el.focus({preventScroll:true}); return true; }
  return false;
}
function update(fn){
  const ae=document.activeElement;
  const fid=ae&&ae.id?ae.id:null, fval=fid?ae.value:null;
  const sel=fid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null;
  fn(C()); charVersion++; save(); renderLabels();
  if(currentSheet) renderSheet(currentSheet, true);
  if(fid){ const el=$(fid); if(el){ if(fval!=null && el.value!==fval && !el.dataset.keep) el.value=fval;
    el.focus({preventScroll:true});
    if(sel&&el.setSelectionRange) try{el.setSelectionRange(sel[0],sel[1]);}catch(e){} } }
}
/* Annulla coerente: istantanea del personaggio prima di ogni azione
   rapida al tavolo (PF, riposi, slot, lancio, morte, ispirazione). */
function pushUndo(label){ undoState = {label, active:state.active, data:JSON.stringify(C())}; redoState=null; }
/* Per stepper/toggle ripetuti: l'annulla torna a prima della serie,
   non di un singolo tocco. */
function pushUndoOnce(label){
  if(!undoState||undoState.active!==state.active||undoState.label!==label)
    pushUndo(label);
}
function undoButton(){
  const u=undoState && undoState.active===state.active
    ? `<button class="ghost" data-action="undo">Annulla: ${esc(undoState.label)}</button>` : '';
  const r=redoState && redoState.active===state.active
    ? `<button class="ghost" data-action="redo">Ripeti: ${esc(redoState.label)}</button>` : '';
  return (u||r)?`<div class="row">${u}${r}</div>`:'';
}
function conditionsHtml(c){
  const active = c.conditions || [];
  return '<h3>Condizioni</h3><div class="cond-grid">' + CONDITIONS.map(([name]) =>
    `<button class="ghost cond-chip${active.includes(name)?' on':''}" data-action="toggle-condition" data-arg="${esc(name)}" aria-pressed="${active.includes(name)}">${active.includes(name)?'◆ ':''}${esc(name)}</button>`).join('')
    + '</div>' + CONDITIONS.filter(([name])=>active.includes(name))
      .map(([name,eff])=>info(name+': '+eff)).join('')
    + stepper('Esaurimento (0-6)', c.exhaustion||0, 'step', 'exhaustion')
    + info(`Esaurimento: ogni livello dà −2 alle prove con d20${c.exhaustion?` (ora ${signed(-D.exhPenalty(c))}, già applicato ai tiri qui)`:' e riduce la velocità di 1,5 m'}; al 6° livello si muore. Un riposo lungo ne rimuove un livello.`);
}
function logRoll(r){ state.rollLog = [r, ...state.rollLog].slice(0,60); save(); announce(`${r.label}: ${r.total}. ${r.detail}`); }

/* ============================================================
   Penna/gomma immediate sulla scheda (richiesta Luca 2026-12-22).
   Ogni valore blu modificabile ha una destinazione stabile
   (meta nelle etichette): la penna scrive sopra la pagina e il
   testo riconosciuto si inserisce dove Luca ha iniziato il
   primo tratto della sessione; la gomma cancella singole
   lettere dal valore vero. I valori
   derivati (modificatori, bonus abilità, CD, passiva, rombi)
   non hanno meta e non possono essere corrotti.
   ============================================================ */
const directDrafts = new Map(); // personaggio -> Map(key -> testo rimasto non rappresentabile)
function directDraftGet(key, ch){
  const m=directDrafts.get(ch||C());
  return m ? m.get(key) : undefined;
}
function directRawWithDraft(key, raw, ch){
  const d = directDraftGet(key,ch);
  return d == null ? raw : d;
}
function directSetDraft(key, raw, ch){
  const owner=ch||C();
  let m=directDrafts.get(owner);
  if(raw == null){ if(m){ m.delete(key); if(!m.size) directDrafts.delete(owner); } }
  else { if(!m){ m=new Map(); directDrafts.set(owner,m); } m.set(key,String(raw)); }
}
function directDisplayMap(display, raw, prefix='', suffix=''){
  // Mappa carattere mostrato -> indice nel valore grezzo (-1 = non cancellabile).
  const map = [];
  for(let i=0;i<prefix.length;i++) map.push(-1);
  for(let i=0;i<raw.length;i++) map.push(i);
  for(let i=0;i<suffix.length;i++) map.push(-1);
  return map.length === display.length ? map : display.split('').map((_,i)=>i<raw.length?i:-1);
}
function directTextSpec(key, label, get, set, opts={}){
  return {key, label, kind:opts.multiline?'multiline':'text',
    ocrKind:opts.ocrKind||(opts.multiline?'multiline':'text'),
    cap:opts.cap||TEXT_CAP_SHORT,
    getRaw:c=>String(get(c)??''),
    setRaw:(raw,ch)=>{ set(ch,String(raw).slice(0,opts.cap||TEXT_CAP_SHORT)); return true; },
    display:raw=>raw,
    map:(display,raw)=>display.split('').map((_,i)=>i)};
}
function directNumSpec(key, label, get, set, opts={}){
  const min=opts.min??0, max=opts.max??999;
  return {key, label, kind:'number', ocrKind:'number', min, max,
    getRaw:c=>String(get(c)??''),
    setRaw:(raw,ch)=>{
      const t=String(raw).trim();
      if(!t || t==='-' || t==='+'){ set(ch, opts.emptyValue ?? min); return false; }
      const n=Number(t.replace(',','.'));
      if(!Number.isFinite(n)) return false;
      set(ch, Math.max(min, Math.min(max, Math.round(n))));
      return true;
    },
    display:(raw,c)=>opts.display?opts.display(raw,c):raw,
    map:(display,raw,c)=>opts.map?opts.map(display,raw,c)
      :directDisplayMap(display,raw,
        display.startsWith('+')&&!raw.startsWith('+')?'+':'',
        display.endsWith('°')?'°':'')};
}
function directTargetSpec(key){
  if(!key || typeof key!=='string') return null;
  const [type,a,b] = key.split(':');
  const textField=(field,label,multiline=false,cap=TEXT_CAP_SHORT)=>
    directTextSpec(key,label,c=>c[field],(ch,v)=>{ch[field]=v;},{multiline,cap});
  if(type==='text'){
    const fields={name:'Nome del personaggio',background:'Background',clazz:'Classe',
      species:'Specie',subclass:'Sottoclasse',speed:'Velocità',size:'Taglia',
      alignment:'Allineamento'};
    return fields[a]?textField(a,fields[a]):null;
  }
  if(type==='long'){
    const fields={classFeatures:'Privilegi di classe',speciesTraits:'Tratti della specie',
      feats:'Talenti',appearance:'Aspetto',story:'Storia e tratti caratteriali',
      languages:'Lingue',equipment:'Equipaggiamento'};
    return fields[a]?textField(a,fields[a],true,TEXT_CAP_LONG):null;
  }
  if(type==='training'){
    const subset=c=>{
      const lines=String(c.training||'').split('\n').filter(Boolean);
      return {
        armor:lines.filter(l=>/armatur/i.test(l)),
        tools:lines.filter(l=>/strument/i.test(l)),
        weapons:lines.filter(l=>!/strument/i.test(l)&&!/armatur/i.test(l))
      };
    };
    const part=a==='tools'?'tools':'weapons';
    return directTextSpec(key,a==='tools'?'Strumenti':'Armi addestrate',
      c=>subset(c)[part].join('\n'),
      (ch,v)=>{
        const s=subset(ch), lines=v.split('\n').map(x=>x.trim()).filter(Boolean);
        if(part==='tools') s.tools=lines; else s.weapons=lines;
        ch.training=[...s.armor,...s.weapons,...s.tools].join('\n');
      },{multiline:true,cap:TEXT_CAP_LONG});
  }
  if(type==='attunement'){
    const i=Math.max(0,Math.min(2,+a||0));
    return directTextSpec(key,'Sintonia con oggetti magici',
      c=>String(c.attunement||'').split('\n')[i]||'',
      (ch,v)=>{
        const lines=String(ch.attunement||'').split('\n');
        while(lines.length<3) lines.push('');
        lines[i]=v.trim();
        while(lines.length&&!lines[lines.length-1].trim()) lines.pop();
        ch.attunement=lines.join('\n');
      },{cap:TEXT_CAP_SHORT});
  }
  if(type==='weapon'){
    const i=Math.max(0,Math.min(5,+a||0)), field=b;
    const labels={name:'Nome arma',bonus:'Bonus attacco / CD',damage:'Danno e tipo',notes:'Note arma'};
    if(!labels[field]) return null;
    return directTextSpec(key,labels[field],
      c=>c.weapons[i][field],(ch,v)=>{ch.weapons[i][field]=v;},
      {ocrKind:field==='bonus'?'per-character':'text'});
  }
  if(type==='spell'){
    const i=Math.max(0,Math.min(29,+a||0));
    if(b==='name') return directTextSpec(key,'Nome incantesimo',
      c=>c.spellRows[i].name,
      (ch,v)=>{
        ch.spellRows[i].name=v;
        const found=(typeof SPELLS!=='undefined'?SPELLS:[])
          .find(s=>norm(s.name)===norm(v.trim()));
        ch.spellRows[i].spellId=found?found.id:'';
        if(found) ch.spellRows[i].level=found.level;
      });
    if(b==='notes') return directTextSpec(key,'Note incantesimo',
      c=>c.spellRows[i].notes,(ch,v)=>{ch.spellRows[i].notes=v;});
    return null;
  }
  if(type==='choice'&&a==='spellAbility'){
    return {key,label:'Caratteristica da incantatore',kind:'choice',ocrKind:'text',
      getRaw:c=>ABILITIES[c.spellAbility],
      setRaw:(raw,ch)=>{
        const t=norm(raw).trim();
        const exact=ABILITIES.findIndex(x=>norm(x)===t);
        const pref=ABILITIES.map((x,i)=>[x,i]).filter(([x])=>norm(x).startsWith(t)&&t.length>=3);
        const idx=exact>=0?exact:(pref.length===1?pref[0][1]:-1);
        if(idx<0) return false;
        ch.spellAbility=idx; return true;
      },
      display:raw=>raw,
      map:(display,raw)=>display.split('').map((_,i)=>i)};
  }
  if(type!=='num') return null;
  const signedDisplay=raw=>raw.startsWith('-')?raw:'+'+raw;
  switch(a){
    case 'level': return directNumSpec(key,'Livello',c=>c.level,
      (ch,v)=>applyLevelChange(ch,v,false),
      {min:1,max:20,emptyValue:1,display:raw=>raw+'°'});
    case 'xp': return directNumSpec(key,'Punti esperienza',c=>c.xp,
      (ch,v)=>{ch.xp=v;},{min:0,max:999999});
    case 'armorClass': return directNumSpec(key,'Classe Armatura',c=>c.armorClass,
      (ch,v)=>{ch.armorClass=v;},{min:1,max:40,emptyValue:1});
    case 'hpCurrent': return directNumSpec(key,'Punti Ferita correnti',c=>c.hpCurrent,
      (ch,v)=>{ch.hpCurrent=Math.min(v,ch.hpMax);},{min:0,max:999});
    case 'hpTemp': return directNumSpec(key,'Punti Ferita temporanei',c=>c.hpTemp,
      (ch,v)=>{ch.hpTemp=v;},{min:0,max:999,
        display:raw=>raw==='0'?'—':'+'+raw,
        map:(display,raw)=>raw==='0'?[-1]:directDisplayMap(display,raw,'+')});
    case 'hpMax': return directNumSpec(key,'Punti Ferita massimi',c=>c.hpMax,
      (ch,v)=>{ch.hpMax=v;ch.hpCurrent=Math.min(ch.hpCurrent,v);},
      {min:1,max:999,emptyValue:1});
    case 'hitDiceSpent': return directNumSpec(key,'Dadi Vita spesi',c=>c.hitDiceSpent,
      (ch,v)=>{ch.hitDiceSpent=Math.min(v,ch.hitDiceMax);},{min:0,max:20});
    case 'hitDiceMax': return directNumSpec(key,'Dadi Vita massimi',c=>c.hitDiceMax,
      (ch,v)=>{ch.hitDiceMax=v;ch.hitDiceSpent=Math.min(ch.hitDiceSpent,v);},
      {min:0,max:20,display:(raw,c)=>`${raw} (d${c.hitDie})`,
       map:(display,raw,c)=>directDisplayMap(display,raw,'',` (d${c.hitDie})`)});
    case 'profBonus': return directNumSpec(key,'Bonus di competenza',c=>c.profBonus,
      (ch,v)=>{ch.profBonus=v;},{min:0,max:10,display:signedDisplay});
    case 'initiative': return directNumSpec(key,'Iniziativa',
      c=>c.initiativeOverride ?? D.mod(c,1),
      (ch,v)=>{ch.initiativeOverride=v;},
      {min:-10,max:20,emptyValue:null,display:signedDisplay,
       setRaw:undefined});
    case 'score': {
      const i=Math.max(0,Math.min(5,+b||0));
      return directNumSpec(key,'Punteggio '+ABILITIES[i],c=>c.scores[i],
        (ch,v)=>{ch.scores[i]=v;},{min:1,max:30,emptyValue:1});
    }
    case 'slotTotal': {
      const lv=Math.max(1,Math.min(9,+b||1));
      return directNumSpec(key,'Slot totali livello '+lv,c=>c.slotsTotal[lv-1],
        (ch,v)=>{ch.slotsTotal[lv-1]=v;
          ch.slotsSpent[lv-1]=Math.min(ch.slotsSpent[lv-1],v);},
        {min:0,max:SLOT_CAPS[lv-1]});
    }
    case 'spellLevel': {
      const i=Math.max(0,Math.min(29,+b||0));
      return directNumSpec(key,'Livello incantesimo',c=>c.spellRows[i].level,
        (ch,v)=>{ch.spellRows[i].level=v;},
        {min:0,max:9,display:raw=>raw==='0'?'T':raw,
         map:(display,raw)=>raw==='0'?[0]:[0]});
    }
    case 'coin': {
      const i=Math.max(0,Math.min(4,+b||0));
      const names=['Monete di rame','Monete d’argento','Monete di electrum',
        'Monete d’oro','Monete di platino'];
      return directNumSpec(key,names[i],c=>c.coins[i],
        (ch,v)=>{ch.coins[i]=v;},{min:0,max:999999999});
    }
  }
  return null;
}
/* Iniziativa svuotata = torna automatica (override null), non 0. */
function directApplyRaw(spec, raw, ch){
  if(spec.key==='num:initiative' && !/[0-9]/.test(String(raw))){
    ch.initiativeOverride=null; return false;
  }
  return spec.setRaw(raw,ch);
}
function directJoinText(existing, recognized, kind, joinHint){
  const cur=String(existing||''), add=String(recognized||'').trim();
  if(!add) return cur;
  if(!cur) return add;
  if(kind==='number'){
    const clean=cleanOcrNumber(add).replace(/^\+/,'');
    if(!clean) return cur;
    if(cur==='-'||cur==='+') return cur+clean.replace(/^-/,'');
    return cur+clean.replace(/^-/,'');
  }
  if(joinHint==='none') return cur+add;
  if(joinHint==='newline') return cur.replace(/\s+$/,'')+'\n'+add;
  if(/[\s\n]$/.test(cur)) return cur+add;
  if(/^[,.;:!?%)\]]/.test(add)) return cur+add;
  if(/[-'’/]$/.test(cur)) return cur+add;
  if(joinHint==='space') return cur.replace(/\s+$/,'')+' '+add;
  return kind==='multiline' ? cur+'\n'+add : cur+' '+add;
}
function directInsertText(existing, recognized, kind, insertion){
  const cur=String(existing||''), add=String(recognized||'').trim();
  if(!add) return cur;
  if(!cur) return add;
  const at=Math.max(0,Math.min(cur.length,
    insertion&&Number.isFinite(insertion.index)?insertion.index:cur.length));
  const left=cur.slice(0,at), right=cur.slice(at);
  if(kind==='number'){
    const clean=cleanOcrNumber(add);
    if(!clean) return cur;
    if(clean.startsWith('-')&&at===0&&!/^-/.test(cur))
      return '-'+cur.replace(/^\+/,'')+clean.slice(1);
    const digits=clean.replace(/^[+-]/,'');
    if(!digits) return cur;
    if(cur==='0') return digits; // scrivere sopra lo zero lo sostituisce
    if(left==='-'||left==='+') return left+digits+right;
    if(at===0&&/^[+-]/.test(cur)) return cur[0]+digits+cur.slice(1);
    return left+digits+right.replace(/^[+-]/,'');
  }
  const gapBefore=!!(insertion&&insertion.gapBefore);
  const gapAfter=!!(insertion&&insertion.gapAfter);
  const newlineBefore=!!(insertion&&insertion.newlineBefore);
  const wordChar=/[\p{L}\p{N}]/u;
  const leftChar=left.slice(-1), rightChar=right.slice(0,1);
  const insideWord=wordChar.test(leftChar)&&wordChar.test(rightChar)
    &&!gapBefore&&!gapAfter;
  let before='', after='';
  if(newlineBefore&&left&&!/\n\s*$/.test(left)) before='\n';
  else if(left&&!/\s$/.test(left)&&!/^[,.;:!?%)\]}»]/.test(add)
          &&!/[-'’/([{«]$/.test(left)
          &&(gapBefore||(kind==='multiline'&&at===cur.length&&gapBefore)
             ||(/[,.;:!?]$/.test(left)&&wordChar.test(add.slice(0,1)))))
    before=' ';
  if(right&&!/^\s/.test(right)&&!/[([{«]$/.test(add)
     &&!/^[,.;:!?%)\]}»]/.test(right)
     &&(gapAfter||(/[,.;:!?]$/.test(add)&&wordChar.test(rightChar))))
    after=' ';
  // In mezzo a una parola, senza vuoto visivo da una parte o
  // dall'altra, la scrittura completa la parola: niente spazi
  // inventati. Ai bordi conta la distanza reale dal punto iniziale.
  if(insideWord){ before=''; after=''; }
  return left+before+add+after+right;
}
function directEraseRaw(raw, deleted){
  return String(raw||'').split('').filter((_,i)=>!deleted.has(i)).join('');
}

/* Etichette valori sulla scheda: ogni scritta è ancorata al CENTRO della
   sua casella/riga/colonna stampata (coordinate normalizzate 0-1000,
   misurate sulla scheda reale). add(cx, cy, w, h, ...) definisce la
   casella utile; il testo viene centrato orizzontalmente e verticalmente
   e ridotto automaticamente se troppo lungo per la casella.
   Mappa condivisa e identica con lo Space (client/src/character.ts). */
function labelsFor(c, pg){
  const out = [];
  const add = (cx,cy,w,h,text,size=15,cls='',meta=null) => {
    let shown=String(text??'');
    if(meta){
      const draft=directDraftGet(meta,c);
      if(draft!=null){
        const spec=directTargetSpec(meta);
        shown=!draft?'':(spec?spec.display(draft,c):draft);
      }
    }
    if(shown !== '' || meta) out.push({cx,cy,w,h,text:shown,size,cls,meta});
  };
  const block = (cx,cy,w,h,text,size=11,cls='block',meta=null) => add(cx,cy,w,h,text,size,cls,meta);
  if(pg === 1){
    // Coordinate misurate sui pixel stampati (audit 2026-12-21):
    // centro ottico dello spazio utile, etichette stampate escluse.
    add(229.7,28.8,360,26,c.name,17,'bold wrap','text:name');
    add(139.2,57,190,24,c.background,12.5,'wrap','text:background');
    add(329.1,57,160,24,c.clazz,13,'wrap','text:clazz');
    add(138.9,85,190,24,c.species,13,'wrap','text:species');
    add(337,85,175,24,c.subclass,13,'wrap','text:subclass');
    add(458.5,39.8,80,36,c.level+'°',25,'bold','num:level');
    add(458.5,78.6,64,18,c.xp,11.5,'','num:xp');
    add(563,66,72,36,c.armorClass,26,'bold','num:armorClass');
    if(c.shield) add(563,98.5,18,18,'◆',11,'red diamond');
    add(668,62.6,100,46,c.hpCurrent,28,'bold'+(c.hpCurrent<=c.hpMax/4?' red':''),'num:hpCurrent');
    add(762,47.8,76,24,c.hpTemp>0?'+'+c.hpTemp:'—',15,'','num:hpTemp');
    add(762,82.7,76,20,c.hpMax,13.5,'','num:hpMax');
    add(848,47.8,76,24,c.hitDiceSpent,15,'','num:hitDiceSpent');
    add(848,82.7,76,20,`${c.hitDiceMax} (d${c.hitDie})`,11.5,'','num:hitDiceMax');
    [905.4,923.6,941.8].forEach((x,i)=>{
      if(i<c.deathSuccess) add(x,62.3,15,15,'◆',10,'red diamond');
      if(i<c.deathFail) add(x,90,15,15,'◆',10,'red diamond');
    });
    add(95.5,194.8,140,44,signed(c.profBonus),30,'bold','num:profBonus');
    add(435,181.9,128,34,signed(D.initiative(c)),23,'bold','num:initiative');
    add(592,181.8,128,34,c.speed,21,'bold wrap','text:speed');
    add(748.5,181.6,128,34,c.size,18,'bold wrap','text:size');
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
      add(scoreCx,scoreCy,42,22,c.scores[idx],15,'bold','num:score:'+idx);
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
    block(183,897,316,50,weaponLines.join('\n'),10.5,'block','training:weapons');
    block(183,961,316,34,toolLines.join('\n'),10.5,'block','training:tools');
    c.weapons.forEach((w,i)=>{
      const cy=i===0?265.1:288+25.12*(i-1);
      // Colonne ridistribuite su richiesta: Nome piu' stretto,
      // Note molto piu' lunghe; Bonus/Danno restano leggibili.
      // Intervalli senza sovrapposizioni: 383-533 / 540-610 /
      // 615-740 / 748-968, valori centrati in ciascuna casella.
      add(458,cy,150,22,w.name,12,'weapon-cell','weapon:'+i+':name');
      add(575,cy,70,22,w.bonus,13,'weapon-cell','weapon:'+i+':bonus');
      add(677.5,cy,125,22,w.damage,11.5,'weapon-cell','weapon:'+i+':damage');
      add(858,cy,220,22,w.notes,11,'weapon-cell','weapon:'+i+':notes');
    });
    // Privilegi: due colonne stampate, testo in due colonne con vuoto
    // centrale sulla linea divisoria (mai attraversata).
    block(676,584.5,580,261,c.classFeatures,11.5,'block cols','long:classFeatures');
    block(513,872,270,212,c.speciesTraits,11,'block','long:speciesTraits');
    block(829.5,872,270,212,c.feats,11,'block','long:feats');
  } else {
    add(121.5,29.6,200,26,ABILITIES[c.spellAbility],15,'bold','choice:spellAbility');
    add(47.5,76.3,56,28,signed(D.spellMod(c)),17,'bold');
    add(47.5,112,56,28,D.spellDc(c),17,'bold');
    add(47.5,148.2,56,28,signed(D.spellAttack(c)),17,'bold');
    const slotCols=[[312.5,337.8],[452.5,481.4],[582.5,612.4]];
    const slotCy=[117.7,135.7,153.9];
    const slotPrinted=[4,3,3,3,3,2,2,1,1];
    for(let lv=1;lv<=9;lv++){
      const col=slotCols[Math.floor((lv-1)/3)], cy=slotCy[(lv-1)%3];
      const total=c.slotsTotal[lv-1], spent=c.slotsSpent[lv-1];
      add(col[0],cy,26,18,total>0?total:'',12,'bold','num:slotTotal:'+lv);
      if(total>0){
        for(let i=0;i<Math.min(total,slotPrinted[lv-1]);i++)
          if(i<spent) add(col[1]+i*15.55,cy,13,13,'◆',9,'red diamond');
      }
    }
    c.spellRows.forEach((row,i)=>{
      const cy=236.8+25.15*i, spell=SPELLS_BY_ID[row.spellId];
      add(41,cy,30,20,row.name?(row.level===0?'T':row.level):(row.level>0?row.level:''),12.5,'','num:spellLevel:'+i);
      add(159.5,cy,185,20,row.name,13,spell&&spell.name===c.concentration?'bold':'','spell:'+i+':name');
      add(579.5,cy,150,20,row.notes,10.5,'','spell:'+i+':notes');
      if(!row.name) return;
      if(spell){
        add(281,cy,54,20,spell.castingTime.replace('azione bonus','az. bonus').replace('azione','az.').replace('reazione','reaz.'),9.5);
        add(347,cy,72,20,spell.range.replace(' metri',' m').replace('contatto','cont.'),9.5);
        if(spell.concentration) add(403.5,cy+3.3,13,13,'◆',9,'red diamond');
        if(spell.ritual) add(439.8,cy+3.3,13,13,'◆',9,'red diamond');
        if((spell.components||'').includes('M')) add(475.6,cy+3.3,13,13,'◆',9,'red diamond');
      }
    });
    block(829.5,88,270,86,c.appearance,11,'block','long:appearance');
    block(829.5,269.5,270,175,c.story,11,'block','long:story');
    add(829.5,381.5,260,22,c.alignment,12,'wrap','text:alignment');
    block(829.5,463,270,38,c.languages,11.5,'block','long:languages');
    block(829.5,643,270,222,c.equipment,11,'block','long:equipment');
    [0,1,2].forEach(i=>{
      const line=String(c.attunement||'').split('\n')[i]||'';
      add(848,[780.1,802.4,828.3][i],230,20,line,11,'','attunement:'+i);
    });
    [710.5,769.5,828.5,886.5,945.5].forEach((x,i)=>{
      add(x,923,44,26,c.coins[i]?c.coins[i]:'',16,'bold','num:coin:'+i);
    });
  }
  return out;
}
/* Rendering scheda + zoom/pan */
const $ = id => document.getElementById(id);
/* Avvio difensivo (bug tablet 2026-12-21): #sheet-close-bottom
   stava dopo <script src=app.js>, al parsing sincrono era null e
   $('sheet-close-bottom').onclick uccideva tutto lo script prima
   di init(). Ora l'elemento sta prima dello script E ogni
   controllo opzionale si collega con bindClick: se manca, avviso
   con nome e fase, ritento a DOMContentLoaded, mai blocco totale. */
window.__schedaBootWarnings = window.__schedaBootWarnings || [];
function bootWarn(msg){
  window.__schedaBootWarnings.push(msg);
  if(window.console && console.warn) console.warn('[Scheda] '+msg);
}
function bindClick(id, fn, phase='controlli'){
  window.__schedaBootPhase = phase;
  const el = $(id);
  if(el){ el.onclick = fn; return el; }
  bootWarn('controllo #'+id+' assente in fase '+phase
    +': funzione saltata, scheda utilizzabile');
  if(document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => {
      const late = $(id);
      if(late && !late.onclick) late.onclick = fn;
    }, {once:true});
  return null;
}
function setHidden(id, hidden){
  const el = $(id); if(el) el.hidden = hidden; return el;
}
/* Guardia click fantasma (bug tablet 2026-12-21: «ogni volta che
   apro qualcosa si richiude immediatamente»). La finestrella si
   apre su pointerup dello stage (passivo, niente preventDefault:
   l'apertura deve restare immediata), quindi Chrome Android
   emette subito dopo mousedown/mouseup/click di compatibilita'
   dello STESSO tocco, hit-testati alle stesse coordinate dove
   ora c'e' il backdrop appena montato: il suo onclick chiudeva
   tutto. Niente ritardi/blocchi a tempo: il backdrop chiude solo
   per un gesto INIZIATO sul backdrop dopo l'apertura
   (pointerdown+pointerup registrati per pointerId/coordinate/
   tempo, dito, S Pen o mouse) o per click tastiera/programmatico
   (detail=0). Il click fantasma non ha nessun pointerdown sul
   backdrop: ignorato. Un secondo tocco intenzionale fuori,
   anche immediato, ha il suo pointerdown sul backdrop: chiude.
   pointercancel annulla il gesto; markBackdropOpened a ogni
   apertura scarta gesti precedenti (mai chiudere un contenuto
   nuovo con un gesto vecchio). La modalita' penna non ha
   chiusura da fuori per scelta (inchiostro protetto): solo
   X/Escape/indietro, quindi nessun bindBackdropClose per lei. */
const bdOpenedAt=new Map(), bdGestures=new Map();
function markBackdropOpened(id){
  bdOpenedAt.set(id,Date.now()); bdGestures.delete(id);
}
function bindBackdropClose(id,closeFn,phase='finestrella'){
  const el=bindClick(id,e=>{
    if(e&&e.target&&e.target.id!==id) return; // iniziato nel pannello
    if(!e||!e.detail){ closeFn(); return; } // tastiera/programmatico
    const gs=bdGestures.get(id); bdGestures.delete(id);
    if(!gs) return; // click fantasma: nessun gesto sul backdrop
    const opened=bdOpenedAt.get(id)||0, now=Date.now();
    for(const g of gs.values())
      if(g.upAt!=null&&g.downAt>=opened&&now-g.upAt<=1500
        &&Math.hypot((e.clientX||0)-g.upX,(e.clientY||0)-g.upY)<=96){
        closeFn(); return; }
  },phase);
  if(el&&!el._bdGuard){
    el._bdGuard=true;
    el.addEventListener('pointerdown',e=>{
      if(!e.target||e.target.id!==id) return;
      if(!bdGestures.has(id)) bdGestures.set(id,new Map());
      bdGestures.get(id).set(e.pointerId,{pointerType:e.pointerType||'mouse',
        downX:e.clientX,downY:e.clientY,downAt:Date.now(),upAt:null});
    });
    el.addEventListener('pointerup',e=>{
      const gs=bdGestures.get(id), g=gs&&gs.get(e.pointerId);
      if(g&&e.target&&e.target.id===id){
        g.upX=e.clientX; g.upY=e.clientY; g.upAt=Date.now(); }
    });
    el.addEventListener('pointercancel',e=>{
      const gs=bdGestures.get(id); if(gs) gs.delete(e.pointerId);
    });
  }
  return el;
}
const stage = $('stage'), sheet = $('sheet'), img = $('sheet-img');
if(!stage || !sheet || !img)
  throw new Error('elementi scheda assenti in fase struttura: '
    + [!stage&&'#stage', !sheet&&'#sheet', !img&&'#sheet-img']
      .filter(Boolean).join(' '));
let scale = 1, tx = 0, ty = 0, sheetW = 0, sheetH = 0;

function layout(){
  stageRectCache=null;
  const r = stageRect();
  // Inquadratura iniziale: scheda intera sul tavolo, margini
  // visibili su tutti i lati (niente bordi tagliati a filo).
  const mx = r.width<600 ? 14 : 30, my = r.height<600 ? 16 : 30;
  sheetW = Math.min(r.width-2*mx, (r.height-2*my) * 1843/2365);
  sheetH = sheetW * 2365/1843;
  sheet.style.width = sheetW + 'px';
  sheet.style.height = sheetH + 'px';
  if(scale<=1.01){ tx=0; ty=0; } else clampPan();
  applyTransform(true);
  renderLabels();
  renderHotspots();
  if(typeof resizeDirectCanvas==='function') resizeDirectCanvas();
  // Rotazione/resize/tastiera durante il morph: il bersaglio del
  // ghost non esiste piu', si atterra subito nello stato finale.
  if(typeof morphActive!=='undefined' && morphActive) snapMorphToFinal();
  const ae=document.activeElement;
  if(ae&&ae.scrollIntoView&&$('sheet-scroll').contains&&$('sheet-scroll').contains(ae)
     &&['INPUT','TEXTAREA','SELECT'].includes(ae.tagName))
    ae.scrollIntoView({block:'nearest'});
}
/* Zoom/pan: transform-only e coalesced in un rAF (mai una scrittura
   per pointermove); will-change solo mentre si interagisce. */
let transformRaf=null, hintShown=null, sheetWillTimer=null, sheetMoveUntil=0;
let stageRectCache=null;
function stageRect(){ if(!stageRectCache) stageRectCache=stage.getBoundingClientRect();
  return stageRectCache; }
function writeTransform(){
  transformRaf=null;
  sheet.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
  if(typeof scheduleDirectCanvasResize==='function') scheduleDirectCanvasResize();
  const showHint = scale <= 1.01 || Date.now()<toastUntil;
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
  const now=performance.now();
  if(now>sheetMoveUntil-120){ // timer riarmato di rado, non a ogni move
    sheetMoveUntil=now+300;
    document.body.classList.add('moving');
    clearTimeout(sheetWillTimer);
    sheetWillTimer=setTimeout(()=>{ sheet.style.willChange='';
      document.body.classList.remove('moving'); }, 300);
  }
}
function resetZoom(){ scale = 1; tx = 0; ty = 0; applyTransform(true); }
let rovingHotspotId=null, hotspotsKey='';
function renderHotspots(){
  const list=HOTSPOTS.filter(h => h.page === page);
  if(!list.some(h=>h.id===rovingHotspotId)) rovingHotspotId=list.length?list[0].id:null;
  const key=page+'|'+rovingHotspotId+'|'+list.length+'|'+(list[0]?list[0].id:'');
  if(key===hotspotsKey && $('hotspots').innerHTML) return; // niente rebuild identico: focus preservato
  hotspotsKey=key;
  const focusedId=document.activeElement&&document.activeElement.dataset
    ? document.activeElement.dataset.hotspot : null;
  $('hotspots').innerHTML = list.map(h =>
    `<button type="button" class="hotspot" data-hotspot="${esc(h.id)}" tabindex="${h.id===rovingHotspotId?'0':'-1'}" aria-label="${esc(h.label)}" title="${esc(h.label)}" style="left:${h.x/10}%;top:${h.y/10}%;width:${h.w/10}%;height:${h.h/10}%"></button>`
  ).join('');
  if(focusedId&&list.some(h=>h.id===focusedId)){
    const el=$('hotspots').querySelector(`[data-hotspot="${focusedId}"]`);
    if(el) el.focus({preventScroll:true});
  }
}
function focusHotspot(id){
  const h=HOTSPOTS.find(x=>x.id===id&&x.page===page); if(!h) return;
  rovingHotspotId=id;
  [...$('hotspots').querySelectorAll('[data-hotspot]')].forEach(el=>{
    el.tabIndex = el.dataset.hotspot===id ? 0 : -1;
    if(el.dataset.hotspot===id) el.focus({preventScroll:true});
  });
}
/* Ciclo 3 perf: la firma evita rebuild identici (init/layout/
   cambio pagina ripetuto); la cache shrink evita di rimisurare
   con Range ogni etichetta a ogni stepper/cambio pagina: si
   misura solo ciò che è cambiato (testo/casella/larghezza). */

/* Fit celle Armi: UNA riga per cella, mai wrap (le seconde righe
   venivano attraversate dalle linee stampate). Abbreviazioni sempre
   attive per danno/note/nomi lunghi, misura canvas conservativa:
   font fallback largo (Arial 600, non il condensed reale) + 20%
   di margine, testo entro colonna-12%. Ellipsis CSS solo ultima
   risorsa. Altezza cella = riga stampata, centrata verticalmente. */
const weaponMeasureCtx = (()=>{ try{ return document.createElement('canvas').getContext('2d'); }catch(e){ return null; } })();
function abbreviateWeaponText(t){
  return String(t)
    .replace(/marchio del cacciatore/gi,'Marchio Cacc.')
    .replace(/rallentamento/gi,'Rallent.').replace(/vessazione/gi,'Vessaz.')
    .replace(/concentrazione/gi,'conc.')
    /* «gittata» davanti a una distanza è ridondante: via del tutto
       («Rallent. · 45/180 m»); da sola resta «gitt.» */
    .replace(/gittata\s+(?=\d)/gi,'').replace(/gittata/gi,'gitt.')
    .replace(/perforanti/gi,'perf.').replace(/taglienti/gi,'tagl.')
    .replace(/contundenti/gi,'cont.').replace(/leggera/gi,'legg.')
    .replace(/pesante/gi,'pes.').replace(/accurata/gi,'acc.')
    .replace(/versatile/gi,'vers.').replace(/maestria/gi,'maestr.')
    .replace(/a ogni colpo/gi,'/colpo')
    .replace(/\s+/g,' ').trim();
}
function weaponTextWidth(text, px){
  const ctx=weaponMeasureCtx;
  if(!ctx) return text.length*px*0.62*1.20; // fallback largo
  ctx.font=`600 ${px}px Arial,Helvetica,Roboto,system-ui,sans-serif`;
  return ctx.measureText(text).width*1.20; // margine extra 20%
}
function fitWeaponCell(l, fs){
  const maxW=l.w*fs*0.88; // entro colonna-12%
  const maxPx=l.size*fs, minPx=5.0*fs;
  const text=abbreviateWeaponText(l.text);
  if(weaponTextWidth(text,maxPx)<=maxW) return {text, px:maxPx};
  if(weaponTextWidth(text,minPx)>maxW) return {text, px:minPx}; // ellipsis CSS
  let lo=minPx, hi=maxPx;
  for(let i=0;i<16;i++){
    const px=(lo+hi)/2;
    if(weaponTextWidth(text,px)<=maxW) lo=px; else hi=px;
  }
  return {text, px:lo};
}

let labelsKey = '', charVersion = 0, currentLabels = [];
const shrinkCache = new Map();
function renderLabels(){
  const fs = sheetW / 1000;
  // Chiave economica: pagina + larghezza + versione personaggio
  // (incrementata a ogni modifica), niente serializzazione.
  const key = page+'|'+Math.round(sheetW)+'|'+charVersion;
  if(key === labelsKey && $('labels').innerHTML) return;
  labelsKey = key;
  const labels = labelsFor(C(), page);
  currentLabels = labels;
  const shrinkKey = l => l.text+'|'+l.size+'|'+l.w+'x'+l.h+'|'+Math.round(sheetW);
  $('labels').innerHTML = labels.map(l => {
    if((l.cls||'').includes('weapon-cell')){
      const fit=fitWeaponCell(l, fs);
      /* Font base 16px + transform scale: il font-size calcolato
         (~5px a scheda 512px) sta sotto la dimensione minima che
         i browser impongono, quindi veniva reso piu' grande del
         previsto e l'ellipsis tagliava le note («Rallent. · 4…»)
         nonostante le metriche canvas dicessero che stava. Lo
         scale via transform non e' soggetto al minimo. */
      const k=fit.px/16;
      return `<div class="label ${l.cls}" data-size="${l.size}" data-shrink="1" data-wscale="${k}"${l.meta?` data-direct-target="${esc(l.meta)}"`:''} style="left:${(l.cx-l.w/2)/10}%;top:${(l.cy-l.h/2)/10}%;` +
      `width:${l.w/10}%;height:${l.h/10}%;font-size:16px"><span class="label-text" style="transform:scale(${k})">${esc(fit.text)}</span></div>`;
    }
    const mark=/\b(mark|diamond|star|star-empty)\b/.test(l.cls||'');
    if(mark){
      return `<div class="label ${l.cls}" data-size="${l.size}" data-shrink="1"${l.meta?` data-direct-target="${esc(l.meta)}"`:''} style="left:${(l.cx-l.w/2)/10}%;top:${(l.cy-l.h/2)/10}%;` +
      `width:${l.w/10}%;height:${l.h/10}%;font-size:${l.size*fs}px"><span class="label-text">${esc(l.text)}</span></div>`;
    }
    /* Font base 16px + transform scale come le celle Armi: il
       font-size calcolato (spesso <9px) sta sotto il minimo che
       i browser impongono e veniva reso piu' grande, con
       micro-troncamenti (Addestramento/Strumenti). Lo span e'
       largo 100/k% cosi' il wrap avviene alla misura reale. */
    const cached = shrinkCache.get(shrinkKey(l));
    const k = cached==null ? (l.size*fs)/16 : cached;
    const block=(l.cls||'').includes('block');
    return `<div class="label ${l.cls}" data-size="${l.size}" data-shrink="${cached==null?'':'1'}" data-kscale="${k}"${l.meta?` data-direct-target="${esc(l.meta)}"`:''} style="left:${(l.cx-l.w/2)/10}%;top:${(l.cy-l.h/2)/10}%;` +
    `width:${l.w/10}%;height:${l.h/10}%;font-size:16px"><span class="label-text" style="flex:0 0 auto;width:${(100/Math.max(k,.01)).toFixed(2)}%;transform:scale(${k});transform-origin:${block?'50% 0':'50% 50%'}">${esc(l.text)}</span></div>`;
  }).join('');
  // Riduzione automatica: valori lunghi restano centrati nella casella.
  // Batch: prima tutte le letture, poi le scritture (niente layout
  // thrash lettura/scrittura alternata per etichetta).
  /* Verifica DOM reale celle Armi: se il font vero (fallback
     largo, autosizing) supera la cella, riduci lo scale finche'
     il testo intero sta in una riga. Misura non scalata
     (offsetWidth) x scale corrente contro clientWidth. */
  for(const el of document.querySelectorAll('#labels .label.weapon-cell')){
    const span=el.querySelector('.label-text'); if(!span) continue;
    let k=parseFloat(el.dataset.wscale)||1;
    const w=span.offsetWidth, h=span.offsetHeight;
    if(w*k>el.clientWidth*0.97) k=el.clientWidth*0.97/Math.max(w,1);
    if(h*k>el.clientHeight*0.98) k=Math.min(k,el.clientHeight*0.98/Math.max(h,1));
    span.style.transform=`scale(${k})`;
  }
  const els=[...document.querySelectorAll('#labels .label')]
    .filter(el => !el.dataset || !el.dataset.shrink);
  const range=document.createRange();
  const measure=el=>{ range.selectNodeContents(el); const r=range.getBoundingClientRect();
    return {w:r.width, h:r.height, bw:el.clientWidth, bh:el.clientHeight}; };
  const shrunk=[];
  const applyK=(el,k)=>{
    el.dataset.kscale=String(k);
    const span=el.querySelector('.label-text');
    if(span){ span.style.width=(100/Math.max(k,.01)).toFixed(2)+'%';
      span.style.transform=`scale(${k})`; }
  };
  for(const el of els){
    const m=measure(el);
    if(m.w<=m.bw+1 && m.h<=m.bh+2) continue;
    const k0=parseFloat(el.dataset.kscale)||1, min=(6.5*fs)/16;
    const ratio=Math.min(m.bw/Math.max(m.w,1), m.bh/Math.max(m.h,1));
    const next=Math.max(min, k0*ratio*0.985);
    if(next<k0){ applyK(el,next); shrunk.push([el,next,min]); }
  }
  for(const [el,k0,min] of shrunk){
    const m=measure(el);
    if(m.w<=m.bw+1 && m.h<=m.bh+2) continue;
    const ratio=Math.min(m.bw/Math.max(m.w,1), m.bh/Math.max(m.h,1));
    applyK(el,Math.max(min, k0*ratio*0.985));
  }
  // Memorizza la misura finale di ogni etichetta appena misurata.
  if(shrinkCache.size > 800) shrinkCache.clear();
  const all=[...document.querySelectorAll('#labels .label')];
  all.forEach((el,i)=>{
    if(labels[i] && el.dataset.kscale) shrinkCache.set(shrinkKey(labels[i]),
      parseFloat(el.dataset.kscale) || (labels[i].size*fs)/16);
  });
}
const pageImageSrc = p => (window.SHEET_IMAGES && window.SHEET_IMAGES[p]) || `pagina${p}.webp`;
/* Immagine scheda non decodificata (formato non supportato o
   anteprima che blocca i data URI): avviso chiaro, valori e voci
   restano usabili su fondo carta invece di uno schermo vuoto. */
let sheetImageWarned=false;
img.addEventListener('error',()=>{
  document.getElementById('sheet').style.background='#fdfdfd';
  if(sheetImageWarned) return; sheetImageWarned=true;
  showToast('Immagine della scheda non caricata in questo browser: valori e voci restano toccabili. Prova ad aprire il file in Chrome o Samsung Internet aggiornato.');
});
let pagesPreloaded=false;
function preloadPages(){
  // Solo l'altra pagina: quella visibile è già decodificata, e
  // ogni bitmap 1843x2365 occupa ~17 MB in memoria.
  if(pagesPreloaded) return; pagesPreloaded=true;
  const im=new Image(); im.decoding='async'; im.src=pageImageSrc(page===1?2:1);
  if(im.decode) im.decode().catch(()=>{});
}
function setPage(p, announcePage=false){
  const changed = p!==page;
  page = p;
  img.alt = `Scheda personaggio D&D, pagina ${p}`;
  stage.setAttribute('aria-label', `Scheda personaggio, pagina ${p}`);
  img.decoding='async';
  img.src = pageImageSrc(p);
  const bp1=$('btn-p1'), bp2=$('btn-p2');
  if(bp1){ bp1.classList.toggle('active', p === 1);
    if(p===1) bp1.setAttribute('aria-current','page'); else bp1.removeAttribute('aria-current'); }
  if(bp2){ bp2.classList.toggle('active', p === 2);
    if(p===2) bp2.setAttribute('aria-current','page'); else bp2.removeAttribute('aria-current'); }
  resetZoom(); renderHotspots(); renderLabels();
  if(typeof drawDirectInk==='function') drawDirectInk();
  if(announcePage&&changed) announce(`Pagina ${p}`);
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
const HIT_PRIORITY = id => /^(pf|ca|iniziativa|caratteristica-|ts-|abilita-|arma-|slot-|incantesimo-)/.test(id) ? 0 : 1;
function hitAt(clientX, clientY){
  const p = toSheet(clientX, clientY);
  const exact = HOTSPOTS.filter(h => h.page === page &&
    p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  if(exact.length){
    exact.sort((a,b) => a.w*a.h-b.w*b.h || HIT_PRIORITY(a.id)-HIT_PRIORITY(b.id));
    return exact[0];
  }
  // Area attiva invisibile allargata: a pagina intera una riga è alta
  // ~9px sul telefono. Vince la casella più vicina al tocco (distanza
  // normalizzata), con priorità alle voci di combattimento a parità.
  const tolX = 14/Math.max(sheetW*scale,1)*1000, tolY = 14/Math.max(sheetH*scale,1)*1000;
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
  const el=document.createElement('div'); el.className='tap-feedback'; el.setAttribute('aria-hidden','true');
  Object.assign(el.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
  document.body.appendChild(el);
  el.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.06)'}],
    {duration:220,easing:'ease-out'}).onfinish=()=>el.remove();
  setTimeout(()=>el.remove(),300);
}

const pointers = new Map();
let downAt = null, downPos = null, moved = 0, pinchDist = 0, lastTap = 0, lastTapPos = null;
let gesturePinched = false, swipePreview = false;
stage.addEventListener('pointerdown', e => {
  if(currentSheet||penState) return;
  if(typeof directTool!=='undefined'&&(directTool||e.pointerType==='pen')
     &&directPointerDown(e)) return;
  if(e.pointerType==='mouse' && e.button>0) return;
  markSheetAnimating();
  try{ stage.setPointerCapture(e.pointerId); }catch(err){}
  pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(pointers.size === 1){ downAt = Date.now(); downPos = {x:e.clientX, y:e.clientY}; moved = 0; gesturePinched=false; }
  if(pointers.size >= 2){
    gesturePinched = true; swipePreview = false;
    if(scale<=1.01 && (tx||ty)){ tx=0; ty=0; applyTransform(); }
    const [a,b] = [...pointers.values()];
    pinchDist = Math.hypot(a.x-b.x, a.y-b.y);
  }
}, {passive:false});
stage.addEventListener('pointermove', e => {
  if(typeof directTool!=='undefined'&&(directTool||e.pointerType==='pen')
     &&directPointerMove(e)) return;
  if(!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(pointers.size >= 2){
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
    else if(scale <= 1.01 && downPos && !reducedMotion()){
      // Anteprima swipe pagina: la scheda segue il dito con
      // resistenza (solo transform), poi conferma o torna indietro.
      const totalX=e.clientX-downPos.x, totalY=e.clientY-downPos.y;
      if(Math.abs(totalX)>14 && Math.abs(totalX)>Math.abs(totalY)*1.4){
        swipePreview=true;
        tx=Math.max(-90,Math.min(90,totalX*0.35)); ty=0;
        markSheetAnimating(); applyTransform();
      }
    }
  }
}, {passive:false});
function endPointer(e){
  if(typeof directTool!=='undefined'&&(directTool||e.pointerType==='pen')
     &&directPointerUp(e)){
    pointers.delete(e.pointerId);
    if(e.pointerType==='touch'&&pointers.size===0){ downPos=null; moved=0; gesturePinched=false; swipePreview=false; }
    return;
  }
  const wasSingle = pointers.size === 1;
  pointers.delete(e.pointerId);
  if(gesturePinched){
    // Dopo un pinch, sollevare le dita non deve diventare tap/swipe.
    if(pointers.size===0){ gesturePinched=false; downPos=null; moved=0; }
    else { const rest=[...pointers.values()][0]; downPos={...rest}; moved=999; }
    return;
  }
  if(!wasSingle) return;
  // Swipe orizzontale a vista intera: cambia pagina (pulsanti restano).
  if(scale<=1.01 && downPos && Math.abs(e.clientX-downPos.x)>72 &&
     Math.abs(e.clientX-downPos.x)>Math.abs(e.clientY-downPos.y)*1.6 &&
     Date.now()-(downAt||0)<650){
    swipePreview=false;
    setPage(e.clientX<downPos.x ? Math.min(2,page+1) : Math.max(1,page-1), true); return;
  }
  if(swipePreview){
    swipePreview=false;
    const fromX=tx; tx=0; ty=0;
    if(fromX && sheet.animate && !reducedMotion()){
      const anim=sheet.animate(
        [{transform:`translate3d(${fromX}px,0,0) scale(${scale})`},
         {transform:`translate3d(0,0,0) scale(${scale})`}],
        {duration:180,easing:'ease-out'});
      anim.onfinish=()=>applyTransform(true);
    } else applyTransform(true);
    return;
  }
  if(typeof directTool!=='undefined'&&directTool&&e.pointerType==='touch'){
    // Dito in modalità Penna/Gomma: naviga e cambia pagina,
    // ma il tap non apre la finestrella finché il tool è attivo.
    if(moved<10) directStatus(effectiveDirectTool()==='pen'
      ? 'Penna attiva: scrivi con la penna su una casella, oppure tocca Penna per tornare ai tocchi.'
      : 'Gomma attiva: cancella con la penna, oppure tocca Gomma per tornare ai tocchi.');
    return;
  }
  const quick = Date.now() - (downAt||0) < 700;
  if(moved < 10 && quick){
    const hit = hitAt(e.clientX, e.clientY);
    if(hit){ lastTap = 0; const r=hotspotRect(hit); tapFeedback(r); openSheet(hit.id, r); return; }
    const now = Date.now();
    if(now - lastTap < 320 && lastTapPos &&
       Math.hypot(e.clientX-lastTapPos.x, e.clientY-lastTapPos.y) < 40){
      if(scale > 1.2) resetZoom(); else zoomAt(e.clientX, e.clientY, 2.4/scale);
      lastTap = 0;
    } else { lastTap = now; lastTapPos = {x:e.clientX, y:e.clientY}; }
  }
}
stage.addEventListener('pointerup', endPointer, {passive:false});
stage.addEventListener('pointercancel', e => {
  if(typeof directTool!=='undefined'&&(directTool||e.pointerType==='pen'))
    directPointerCancel(e);
  pointers.delete(e.pointerId);
  if(pointers.size===0){
    gesturePinched=false; downPos=null; moved=0; swipePreview=false;
    if(scale<=1.01&&(tx||ty)){ tx=0; ty=0; applyTransform(true); }
  } else {
    const rest=[...pointers.values()][0];
    downPos={...rest}; moved=999; // niente tap/swipe dopo un cancel
  }
}, {passive:true});
stage.addEventListener('wheel', e => {
  e.preventDefault();
  // Rotella, trackpad e pinch ctrl+rotella: fattore proporzionale
  // al delta (deltaMode righe/pagine normalizzato), mai salti fissi.
  const unit = e.deltaMode===1 ? 16 : e.deltaMode===2 ? 400 : 1;
  const k = e.ctrlKey ? 0.01 : 0.0016;
  const factor = Math.max(0.5, Math.min(2, Math.exp(-e.deltaY*unit*k)));
  zoomAt(e.clientX, e.clientY, factor);
}, {passive:false});
function zoomAt(clientX, clientY, factor){
  const r = stageRect();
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
bindClick('btn-p1', () => setPage(1, true), 'controlli pagina');
bindClick('btn-p2', () => setPage(2, true), 'controlli pagina');
bindClick('btn-reset', () => { resetZoom(); announce('Zoom azzerato'); }, 'controlli pagina');
/* Tastiera sulla scheda: frecce spaziali tra le voci (roving
   tabindex), Home/Fine, Pagina su/giu' cambia pagina, +/-/0 zoom.
   Invio/Spazio aprono la voce (click nativo del pulsante). */
if($('hotspots')) $('hotspots').addEventListener('keydown', e => {
  const btn=e.target.closest ? e.target.closest('[data-hotspot]') : null;
  if(!btn) return;
  const list=HOTSPOTS.filter(h=>h.page===page);
  const cur=list.find(h=>h.id===btn.dataset.hotspot); if(!cur) return;
  const reading=[...list].sort((a,b)=>a.y-b.y||a.x-b.x);
  if(e.key==='Home'){ e.preventDefault(); focusHotspot(reading[0].id); return; }
  if(e.key==='End'){ e.preventDefault(); focusHotspot(reading[reading.length-1].id); return; }
  if(e.key==='PageDown'||e.key==='PageUp'){
    e.preventDefault();
    const target=e.key==='PageDown'?Math.min(2,page+1):Math.max(1,page-1);
    if(target!==page){ setPage(target,true); focusHotspot(rovingHotspotId); }
    return;
  }
  if(e.key==='+'||e.key==='='||e.key==='-'||e.key==='0'){
    e.preventDefault();
    const r=stage.getBoundingClientRect();
    if(e.key==='0'){ resetZoom(); announce('Zoom azzerato'); }
    else zoomAt(r.left+r.width/2, r.top+r.height/2, e.key==='-'?1/1.3:1.3);
    return;
  }
  const dirs={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]};
  const dir=dirs[e.key]; if(!dir) return;
  e.preventDefault();
  const cx=cur.x+cur.w/2, cy=cur.y+cur.h/2;
  let best=null,bestScore=Infinity;
  for(const h of list){
    if(h.id===cur.id) continue;
    const dx=(h.x+h.w/2)-cx, dy=(h.y+h.h/2)-cy;
    const primary=dx*dir[0]+dy*dir[1];
    if(primary<=2) continue;
    const perp=Math.abs(dx*dir[1]-dy*dir[0]);
    const score=primary+perp*2.2;
    if(score<bestScore){ bestScore=score; best=h; }
  }
  if(best) focusHotspot(best.id);
});
document.addEventListener('click', e => {
  const btn=e.target.closest ? e.target.closest('[data-hotspot]') : null;
  if(typeof directTool!=='undefined'&&effectiveDirectTool()) return;
  if(!btn||e.detail>0) return; // tocco/mouse: gia' gestito dallo stage
  const h=HOTSPOTS.find(x=>x.id===btn.dataset.hotspot&&x.page===page);
  if(h) openSheet(h.id, hotspotRect(h));
});
bindClick('btn-highlight', () => {
  highlight = !highlight;
  document.body.classList.toggle('highlight', highlight);
  const bh=$('btn-highlight');
  if(bh){ bh.classList.toggle('on', highlight);
    bh.setAttribute('aria-pressed', String(highlight)); }
  announce(highlight ? 'Voci cliccabili evidenziate' : 'Evidenziazione voci rimossa');
}, 'controlli pagina');

/* Schermo intero (richiesta Luca 2026-12-22): Fullscreen API sul
   documento, stato sincronizzato da fullscreenchange (anche se
   si esce con gesto/tasto di sistema), layout e canvas ricalcolati
   dopo la transizione. Se il browser/iframe la nega, messaggio
   onesto: niente finto fullscreen. */
function fullscreenElement(){
  return typeof document!=='undefined'
    ? (document.fullscreenElement||document.webkitFullscreenElement||null)
    : null;
}
function updateFullscreenUI(){
  const on=!!fullscreenElement(), btn=$('btn-fullscreen');
  if(btn){
    btn.setAttribute('aria-pressed',String(on));
    btn.setAttribute('aria-label',on?'Esci da schermo intero':'Schermo intero');
    btn.title=on?'Esci da schermo intero':'Schermo intero';
    const label=btn.querySelector?btn.querySelector('.fs-label'):null;
    if(label) label.textContent=on?'Esci':'Schermo intero';
  }
  if(document.body&&document.body.classList)
    document.body.classList.toggle('is-fullscreen',on);
  return on;
}
function afterFullscreenChange(){
  updateFullscreenUI();
  const relayout=()=>{ layout(); if(typeof drawDirectInk==='function') drawDirectInk(); };
  if(typeof requestAnimationFrame==='function') requestAnimationFrame(relayout);
  setTimeout(relayout,90);
}
async function toggleFullscreen(){
  const root=typeof document!=='undefined'?document.documentElement:null;
  try{
    if(fullscreenElement()){
      const exit=document.exitFullscreen||document.webkitExitFullscreen;
      if(!exit) throw new Error('uscita fullscreen non supportata');
      await exit.call(document);
    } else {
      if(!root||!(root.requestFullscreen||root.webkitRequestFullscreen))
        throw new Error('fullscreen non supportato');
      const request=root.requestFullscreen||root.webkitRequestFullscreen;
      try{ await request.call(root,{navigationUI:'hide'}); }
      catch(e){ await request.call(root); }
    }
    afterFullscreenChange();
    return true;
  }catch(e){
    updateFullscreenUI();
    showToast('Schermo intero non disponibile in questo contesto: prova dal link della web app in Chrome, oppure usa Aggiungi a schermata Home dal menu del browser.');
    return false;
  }
}
bindClick('btn-fullscreen',()=>{ toggleFullscreen(); },'schermo intero');
if(document.addEventListener){
  document.addEventListener('fullscreenchange',afterFullscreenChange);
  document.addEventListener('webkitfullscreenchange',afterFullscreenChange);
  document.addEventListener('fullscreenerror',()=>{
    updateFullscreenUI();
    showToast('Schermo intero negato dal browser: prova dal link della web app in Chrome, oppure Aggiungi a schermata Home.');
  });
}
updateFullscreenUI();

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
  if(typeof id !== 'string') return 'riquadro';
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
      +`<div class="rep-table" style="grid-template-columns:1.15fr .55fr 1fr 1.7fr">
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
let lastSourceRect = null, sheetAnim = null, overlayHistoryPushed = false, morphClosing = false;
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
  g.setAttribute('aria-hidden','true');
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
  crop.setAttribute('aria-hidden','true');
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
let lastFocus=null, dialogLastFocus=null;
function setBackgroundInert(on){
  ['bar','stage'].forEach(id=>{ const el=$(id); if(el) el.inert=!!on; });
}
function pushOverlayHistory(){
  if(overlayHistoryPushed) return;
  try{ history.pushState({schedaOverlay:true}, ''); overlayHistoryPushed=true; }catch(e){}
}
function releaseOverlayHistory(fromPopstate){
  if(overlayHistoryPushed && !fromPopstate){
    overlayHistoryPushed=false; suppressPop=true;
    try{ history.back(); }catch(e){ suppressPop=false; }
  } else overlayHistoryPushed=false;
}
function snapMorphToFinal(){
  // Resize/rotazione a meta' morph: niente bersagli vecchi.
  const box=$('bottom-sheet'), backdrop=$('sheet-backdrop');
  cancelMorph();
  if(currentSheet){
    box.hidden=false; backdrop.hidden=false; backdrop.classList.add('on');
    box.style.opacity='1'; box.style.pointerEvents=''; box.style.willChange='';
    setHidden('sheet-close-bottom', false);
    drawPanelFrame(true);
  } else if(morphClosing){
    morphClosing=false;
    box.hidden=true; backdrop.hidden=true; backdrop.classList.remove('on');
    box.style.opacity=''; box.style.pointerEvents=''; box.style.willChange='';
    box.classList.remove('closing');
    setBackgroundInert(false);
  }
}
function openSheet(id, sourceRect){
  // Id sconosciuto (es. ?voce=xyz, tocco rapido dopo cambio pagina):
  // ignorato, mai un crash a metà morph.
  if(typeof id !== 'string' || (HOTSPOTS.length && !HOTSPOTS.some(h=>h.id===id))) return;
  const ae=document.activeElement;
  const aeInOverlay=ae&&(($('bottom-sheet').contains&&$('bottom-sheet').contains(ae))
    ||($('dialog').contains&&$('dialog').contains(ae)));
  if(!currentSheet && !aeInOverlay && ae && ae!==document.body) lastFocus=ae;
  setHidden('sheet-close-bottom', false);
  setBackgroundInert(true);
  try{ localStorage.setItem('scheda-hint-seen','1'); }catch(e){}
  const alreadyOpen = !!currentSheet;
  morphClosing=false;
  const gen = ++sheetGen;
  setTimeout(()=>{
    if(gen!==sheetGen||currentSheet!==id) return;
    const cur=document.activeElement;
    const inside=cur&&$('bottom-sheet').contains&&$('bottom-sheet').contains(cur);
    if(!inside) $('sheet-close').focus({preventScroll:true});
  }, reducedMotion()?30:460);
  cancelMorph();
  const box = $('bottom-sheet'), backdrop = $('sheet-backdrop');
  box.classList.remove('closing');
  currentSheet = id; sheetState = {};
  const from = sourceRect || sourceRectFor(id) || lastSourceRect;
  lastSourceRect = from;
  backdrop.hidden=false;
  markBackdropOpened('sheet-backdrop');
  requestAnimationFrame(()=>{ if(gen===sheetGen) backdrop.classList.add('on'); });
  pushOverlayHistory();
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
  markSheetAnimating();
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
  setHidden('sheet-close-bottom', true);
  morphClosing=true;
  const gen = ++sheetGen;
  cancelMorph();
  const box = $('bottom-sheet'), backdrop = $('sheet-backdrop');
  const id = currentSheet;
  currentSheet = null;
  detailsReady=true; detailsBuild=null;
  backdrop.classList.remove('on');
  releaseOverlayHistory(fromPopstate);
  const finish=()=>{ if(gen!==sheetGen) return;
    morphActive=false; morphClosing=false;
    box.hidden=true; backdrop.hidden=true; box.style.opacity='';
    box.style.pointerEvents=''; box.style.willChange='';
    box.classList.remove('closing');
    if(morphGhostEl){ morphGhostEl._crop.remove(); morphGhostEl.remove(); morphGhostEl=null; }
    morphAnims=[];
    setBackgroundInert(false);
    if(lastFocus&&document.contains&&document.contains(lastFocus)&&lastFocus.focus)
      lastFocus.focus({preventScroll:true});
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
bindClick('sheet-close', () => closeSheet(), 'finestrella');
bindClick('sheet-close-bottom', () => closeSheet(), 'finestrella');
bindBackdropClose('sheet-backdrop', () => closeSheet(), 'finestrella');
window.addEventListener('popstate', () => {
  if(penSuppressPop){ penSuppressPop=false; return; }
  if(penState){ closePen(true); return; }
  if(suppressPop){ suppressPop=false; return; }
  if(!$('dialog-backdrop').hidden) closeDialog(true);
  else if(currentSheet) closeSheet(true);
});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ if(penState) closePen(); else if(!$('dialog-backdrop').hidden) closeDialog(); else if(currentSheet) closeSheet(); else if(typeof directTool!=='undefined'&&directTool) setDirectTool(directTool); }
  if(e.key === 'Tab'){
    const root = penState ? $('pen-dialog')
      : !$('dialog-backdrop').hidden ? $('dialog')
      : currentSheet ? $('bottom-sheet') : null;
    if(!root) return;
    let focusable=[...root.querySelectorAll('button,input,textarea,select,[tabindex]:not([tabindex="-1"])')];
    const closeBottom=$('sheet-close-bottom');
    if(root.id==='bottom-sheet'&&closeBottom&&!closeBottom.hidden)
      focusable.push(closeBottom);
    focusable=focusable.filter(el=>!el.disabled&&!el.hidden
      &&(!el.getClientRects||el.getClientRects().length));
    if(!focusable.length) return;
    const first=focusable[0], last=focusable[focusable.length-1];
    const inside=focusable.includes(document.activeElement);
    if(!inside){ e.preventDefault(); (e.shiftKey?last:first).focus(); }
    else if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
});

/* La testa della finestrella è la replica della casella stampata
   (replicaFor): etichetta e valore originari nella stessa posizione
   relativa. title() porta solo il sottotitolo di dettaglio. */
const title = (t, sub='') => sub ? `<div class="sub">${esc(sub)}</div>` : '';
const info = t => `<p>${esc(t)}</p>`;
const stepper = (label, value, action, arg='') =>
  `<div class="stepper"><span class="name">${esc(label)}</span>
   <button data-action="${action}" data-arg="${arg}" data-delta="-1" aria-label="Diminuisci ${esc(label)}">−</button>
   <span class="val" aria-label="${esc(label)}: ${esc(value)}">${value}</span>
   <button data-action="${action}" data-arg="${arg}" data-delta="1" aria-label="Aumenta ${esc(label)}">+</button></div>`;
const textEdit = (label, field, value, multiline=false, suggestions=null) =>
  `<label class="field" for="edit-${field}">${esc(label)}</label>` +
  (multiline
    ? `<textarea id="edit-${field}">${esc(value)}</textarea>`
    : `<input type="text" id="edit-${field}" value="${esc(value)}"${suggestions?` list="edit-${field}-list"`:''}>`
      + (suggestions?`<datalist id="edit-${field}-list">${suggestions.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>`:'')) +
  `<div class="row"><button class="act" data-action="save-text" data-arg="${field}">Salva sulla scheda</button></div>`;
function rollButtons(label, bonus){
  const r = sheetState.lastRoll;
  const pen = D.exhPenalty(C()), eff = bonus - pen;
  return (pen ? info(`Esaurimento ${C().exhaustion}: ${signed(-pen)} già incluso nei tiri qui sotto.`) : '')
  + `<div class="row">
    <button class="act" data-action="roll" data-label="${esc(label)}" data-bonus="${eff}" data-adv="0">Tira d20 ${signed(eff)}</button>
    <button class="ghost" data-action="roll" data-label="${esc(label)}" data-bonus="${eff}" data-adv="1">Vantaggio</button>
    <button class="ghost" data-action="roll" data-label="${esc(label)}" data-bonus="${eff}" data-adv="-1">Svantaggio</button>
  </div>
  <div class="row">
    <input type="number" inputmode="numeric" enterkeyhint="done" id="physical" min="1" max="20" placeholder="Dado fisico (1-20)" aria-label="Dado fisico, da 1 a 20" style="flex:1">
    <button class="ghost" data-action="roll-physical" data-label="${esc(label)}" data-bonus="${eff}">Usa</button>
  </div>` +
  (r ? `<div class="result">Risultato: ${r.total}</div><div class="result-detail">${esc(r.detail)}</div>`
     + (C().inspiration && sheetState.lastRollMeta
        ? `<div class="row"><button class="ghost" data-action="inspiration-reroll">★ Spendi ispirazione e ritira</button></div>` : '')
     : '');
}

/* ============================================================
   Scrittura a mano dentro la casella (2026-12-21).
   Ogni campo testo/numero/ricerca ha un pulsante discreto
   «✎ Scrivi a mano». Si scrive direttamente nella casella
   ingrandita con penna o dito (palmo ignorato); dopo una breve
   pausa il testo viene riconosciuto e sistemato come testo
   digitato nella stessa casella. Motore locale universale
   (PP-OCRv5 latin + ONNX Runtime Web WASM): uguale su tutti i
   tablet/browser moderni, offline, tratti mai inviati fuori
   dal dispositivo, nessuna dipendenza da Samsung/tastiere/API
   del browser. Il campo originale e i personaggi non vengono
   toccati finché l'utente non conferma con Aggiungi/Sostituisci.
   ============================================================ */
let penState=null, penSuppressPop=false, penOpening=false;
function penKindFor(field){
  if(!field) return 'text';
  if(field.tagName==='TEXTAREA') return 'multiline';
  const t=String(field.type||'text').toLowerCase();
  if(t==='number') return 'number';
  if(t==='search') return 'search';
  if(field.id==='w-bonus') return 'per-character';
  return 'text';
}
function penLabelFor(field){
  if(field.id&&document.querySelector){
    const lab=document.querySelector('label[for="'+field.id+'"]');
    if(lab&&lab.textContent.trim()) return lab.textContent.trim();
  }
  return field.getAttribute&&field.getAttribute('aria-label')
    || field.placeholder || field.id || 'Campo';
}
function enhancePenButtons(root){
  if(!root||!root.querySelectorAll) return 0;
  let added=0;
  [...root.querySelectorAll('input,textarea')].forEach(field=>{
    const t=String(field.type||(field.tagName==='TEXTAREA'?'textarea':'text')).toLowerCase();
    if(!['text','number','search','textarea',''].includes(t)) return;
    if(field.disabled||field.readOnly||field.dataset.penEnhanced
       ||field.dataset.penSkip||field.id==='import-file') return;
    field.dataset.penEnhanced='1';
    const label=penLabelFor(field);
    const btn=document.createElement('button');
    btn.type='button'; btn.className='ghost pen-btn';
    btn.innerHTML='✎<span class="pen-btn-text"> Scrivi a mano</span>';
    btn.setAttribute('aria-label','Scrivi a mano: '+label);
    btn.title='Scrivi a mano con S Pen o dito';
    btn.onclick=()=>openPen(field,btn);
    if(btn.addEventListener) btn.addEventListener('pointerdown',prewarmPenEngine);
    const parent=field.parentNode;
    if(parent&&parent.classList&&parent.classList.contains('row')){
      parent.insertBefore(btn,field.nextSibling);
    } else if(parent){
      /* Campo e matita nella stessa riga: la matita resta
         agganciata al suo campo (prima cadeva sotto, scollegata
         a destra, es. nei campi Homebrew). */
      const wrap=document.createElement('div');
      wrap.className='pen-field';
      parent.insertBefore(wrap,field);
      wrap.appendChild(field); wrap.appendChild(btn);
    }
    added++;
  });
  return added;
}
/* --- Sessione tratti pura (testabile senza DOM) --- */
function createPenSession(){
  return {strokes:[],undoStack:[],mode:'pen',penSeen:false,
          penActive:false,current:null};
}
function penSnapshot(s){
  s.undoStack.push(s.strokes.slice());
  if(s.undoStack.length>60) s.undoStack.shift();
}
function penAcceptsPointer(s,ev){
  const type=ev.pointerType||'mouse';
  if(type==='pen') return true;
  if(type==='touch'){
    if(s.penSeen||s.penActive) return false; // palmo/dito dopo la penna
    if((ev.width||0)>42||(ev.height||0)>42) return false; // contatto palmo
    return true; // dito ammesso finché nessuna penna è stata vista
  }
  return true; // mouse: prove su desktop
}
function penPoint(ev,t0){
  return {x:ev.x,y:ev.y,t:Math.max(0,(ev.timeStamp||0)-(t0||0)),
    pressure:ev.pressure==null?0.5:ev.pressure,
    tiltX:ev.tiltX||0,tiltY:ev.tiltY||0};
}
function penDistToSegment(p,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
  let t=len2?((p.x-a.x)*dx+(p.y-a.y)*dy)/len2:0;
  t=Math.max(0,Math.min(1,t));
  const qx=a.x+t*dx,qy=a.y+t*dy;
  return Math.hypot(p.x-qx,p.y-qy);
}
function penEraseAt(s,ev,radius=28){
  let best=-1,bestD=radius;
  s.strokes.forEach((stroke,i)=>{
    const pts=stroke.points;
    for(let j=0;j<pts.length;j++){
      const d=pts.length===1?Math.hypot(ev.x-pts[0].x,ev.y-pts[0].y)
        :j?penDistToSegment(ev,pts[j-1],pts[j]):Infinity;
      if(d<bestD){bestD=d;best=i;}
    }
  });
  if(best<0) return false;
  penSnapshot(s); s.strokes.splice(best,1); return true;
}
function penBeginStroke(s,ev){
  if(ev.pointerType==='pen'){ s.penSeen=true; s.penActive=true; }
  if(!penAcceptsPointer(s,ev)) return 'ignored';
  if(s.mode==='erase') return penEraseAt(s,ev)?'erased':'ignored';
  if(s.current){
    // La penna ha priorità: un tratto dito/palmo in corso si scarta.
    if(ev.pointerType==='pen'&&s.current.pointerType==='touch') s.current=null;
    else return 'ignored';
  }
  s.current={pointerId:ev.pointerId,pointerType:ev.pointerType||'mouse',
             t0:ev.timeStamp||0,points:[penPoint(ev,ev.timeStamp||0)]};
  return 'started';
}
function penAddPoint(s,ev){
  if(s.mode==='erase'&&penAcceptsPointer(s,ev))
    return ev.buttons===0?'ignored':(penEraseAt(s,ev)?'erased':'ignored');
  if(!s.current||s.current.pointerId!==ev.pointerId) return 'ignored';
  s.current.points.push(penPoint(ev,s.current.t0));
  return 'added';
}
function penEndStroke(s,ev){
  if(ev.pointerType==='pen') s.penActive=false;
  if(!s.current||s.current.pointerId!==ev.pointerId) return 'ignored';
  penSnapshot(s);
  s.strokes.push({pointerType:s.current.pointerType,points:s.current.points});
  s.current=null;
  return 'committed';
}
function penUndo(s){
  if(!s.undoStack.length) return false;
  s.strokes=s.undoStack.pop(); return true;
}
function penClear(s){
  if(!s.strokes.length) return false;
  penSnapshot(s); s.strokes=[]; return true;
}
/* --- Numeri e fusione testo (mai sovrascrivere senza scelta) --- */
function parsePenNumber(text,min,max){
  let v=String(text==null?'':text).trim().replace(/−/g,'-')
    .replace(/[\s  ]/g,'');
  if(!v) return {ok:false,error:'Scrivi o trascrivi un numero prima di confermare.'};
  if(/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(v)) v=v.replace(/\./g,'').replace(',','.');
  else if(/^[+-]?\d+,\d+$/.test(v)) v=v.replace(',','.');
  if(!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(v))
    return {ok:false,error:'«'+text+'» non è un numero valido: correggi il testo, il campo resta intatto.'};
  const n=Number(v);
  if(min!=null&&min!==''&&n<Number(min))
    return {ok:false,error:'Numero sotto il minimo consentito ('+min+'): campo intatto.'};
  if(max!=null&&max!==''&&n>Number(max))
    return {ok:false,error:'Numero sopra il massimo consentito ('+max+'): campo intatto.'};
  return {ok:true,value:n,text:String(n)};
}
function mergePenText(existing,text,mode,multiline){
  const add=String(text||'').trim();
  const cur=String(existing||'');
  if(mode==='replace'||!cur.trim()) return add;
  const sep=multiline?(cur.endsWith('\n')?'':'\n'):(cur.endsWith(' ')?'':' ');
  return cur+sep+add;
}
function applyPenConfirm(field,text,mode){
  const kind=penKindFor(field);
  const clean=String(text||'').trim();
  if(!clean) return {ok:false,error:'Niente da inserire: scrivi prima nella casella e attendi il riconoscimento.'};
  let value;
  if(kind==='number'){
    const parsed=parsePenNumber(clean,
      field.getAttribute&&field.getAttribute('min'),
      field.getAttribute&&field.getAttribute('max'));
    if(!parsed.ok) return parsed;
    value=parsed.text; // i numeri si sostituiscono, non si sommano a testo
  } else {
    value=mergePenText(field.value,clean,mode,kind==='multiline');
  }
  field.value=value;
  if(field.dispatchEvent&&typeof Event!=='undefined'){
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.dispatchEvent(new Event('change',{bubbles:true}));
  }
  return {ok:true,value};
}
/* --- Riconoscimento nel browser (italiano, con ripieghi) --- */
async function detectPenRecognizer(nav){
  nav=nav||(typeof navigator!=='undefined'?navigator:null);
  if(!nav||typeof nav.createHandwritingRecognizer!=='function') return null;
  const query=nav.queryHandwritingRecognizer||nav.queryHandwritingRecognizerSupport;
  for(const lang of ['it-IT','it']){
    try{
      if(typeof query==='function'){
        const support=await query.call(nav,{languages:[lang]});
        if(!support) continue;
      }
      const recognizer=await nav.createHandwritingRecognizer({languages:[lang]});
      if(recognizer) return {recognizer,lang};
    }catch(e){ /* prova la lingua successiva, poi fallback dichiarato */ }
  }
  return null;
}
function penHints(kind,existing,inputType){
  const hints={alternatives:4,
    recognitionType:kind==='number'?'number'
      :kind==='per-character'?'per-character':'text',
    inputType:inputType==='pen'?'stylus':(inputType||'stylus')};
  if(existing) hints.textContext=String(existing).slice(-80);
  if(kind==='number') hints.graphemeSet='0123456789+-.,'.split('');
  if(kind==='per-character') hints.graphemeSet='+-0123456789CD '.split('');
  return hints;
}
async function penPredict(strokes,recognizer,kind,existing,StrokeCtor,inputType){
  if(!recognizer||!strokes.length) return [];
  const Ctor=StrokeCtor||(typeof HandwritingStroke!=='undefined'?HandwritingStroke:null);
  if(!Ctor) return null;
  const attempts=[penHints(kind,existing,inputType),
    {alternatives:4,recognitionType:kind==='number'?'per-character':'text'},
    {alternatives:4},{}];
  let lastError=null;
  for(const hints of attempts){
    try{
      const drawing=recognizer.startDrawing(hints);
      strokes.forEach(stroke=>{
        const hs=new Ctor();
        stroke.points.forEach(p=>hs.addPoint({x:p.x,y:p.y,t:p.t}));
        drawing.addStroke(hs);
      });
      const predictions=await drawing.getPrediction();
      const seen=new Set(),out=[];
      (predictions||[]).forEach(p=>{
        const text=String(p&&p.text||'').trim();
        if(text&&!seen.has(text)){seen.add(text);out.push(text);}
      });
      return out;
    }catch(e){ lastError=e; }
  }
  throw lastError||new Error('riconoscimento non riuscito');
}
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
    ocrSetStatus('Riconoscimento non partito su questo dispositivo: '
      +'puoi scrivere il testo nel riquadro in fondo alla casella.');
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
        ||Math.abs(item.box.cy-line.cy)
          <=0.58*Math.max(item.box.h,line.h)
        ||(small&&Math.abs(item.box.cy-line.cy)<0.85*line.h);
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
  const ctx=canvas.getContext&&canvas.getContext('2d');
  if(!ctx||!ctx.getImageData) throw new Error('canvas 2d non disponibile');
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
  if(typeof ABILITIES!=='undefined') ABILITIES.forEach(add);
  if(typeof SKILLS!=='undefined') SKILLS.forEach(x=>add(x[0]));
  if(typeof CONDITIONS!=='undefined')
    CONDITIONS.forEach(c=>c[0].split(/\s+/).forEach(add));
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
  const personal=(typeof state!=='undefined'&&state.personalDict)||{};
  text=String(text).replace(/[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g,
    token=>personal[ocrNormalizeWord(token)]||token);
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
/* --- Penna/gomma immediate sulla pagina (2026-12-22) ---
   Nessuna finestrella nel percorso principale: si scrive sopra
   la scheda, i tratti vanno alla casella sottostante e dopo una
   breve pausa il riconoscimento locale aggiunge il testo alla
   fine di ciò che resta. La gomma cancella lettere già scritte
   in blu (anche in mezzo) e tratti non ancora riconosciuti. */
let directTool=null, directGroups=[], directQueue=Promise.resolve();
let directGroupSeq=0, directStrokeSeq=0, directActiveStroke=null;
let directEraserGesture=null, directPenActive=false, directPenSeenAt=0;
let directContactPointerId=null, directCanvasResizeTimer=null;
let directRecognizeImpl=null; // solo test: sostituisce penRecognizeStrokes
function directStatus(msg){
  const el=$('direct-status');
  if(el){ el.hidden=!msg; el.textContent=msg||''; }
  if(msg) announce(msg);
}
function effectiveDirectTool(){
  return directTool;
}
function updateDirectToolUI(){
  const tool=effectiveDirectTool();
  document.body.classList.toggle('direct-pen',tool==='pen');
  document.body.classList.toggle('direct-eraser',tool==='eraser');
  const bh=$('btn-direct-hand'), bp=$('btn-direct-pen'), be=$('btn-direct-eraser');
  if(bh) bh.setAttribute('aria-pressed',String(!tool));
  if(bp) bp.setAttribute('aria-pressed',String(tool==='pen'));
  if(be) be.setAttribute('aria-pressed',String(tool==='eraser'));
  const seg=$('direct-segmented');
  if(seg) seg.dataset.active=tool||'hand';
  return tool;
}
function directToolStatus(){
  if(directTool==='pen')
    return 'Penna attiva: il testo va dove inizi a scrivere.';
  if(directTool==='eraser')
    return 'Gomma attiva: passa sopra lettere o tratti da cancellare. Tocca Gomma per uscire.';
  return '';
}
function setDirectTool(tool,exact){
  directTool = exact ? (tool==='hand'?null:tool)
    : (directTool===tool||tool==='hand' ? null : tool);
  updateDirectToolUI();
  if(directTool==='pen'){
    prewarmPenEngine();
    directStatus(directToolStatus());
  } else if(directTool==='eraser'){
    directStatus(directToolStatus());
  } else {
    // Bozze non rappresentabili (numero svuotato, scelta parziale)
    // scadono all'uscita, salvo quelle attese da tratti in coda.
    const pending=new Set(directGroups.map(g=>g.character));
    [...directDrafts.keys()].forEach(ch=>{ if(!pending.has(ch)) directDrafts.delete(ch); });
    charVersion++; renderLabels();
    directStatus('');
    announce('Modalità penna/gomma chiusa: tocchi normali sulle caselle.');
  }
  drawDirectInk();
  return directTool;
}
function directCanvas(){
  return typeof document!=='undefined' ? $('direct-ink') : null;
}
function directCanvasFactor(){
  if(!sheetW||!sheetH) return 1;
  const dpr=Math.max(1,(typeof window!=='undefined'&&window.devicePixelRatio)||1);
  // Il canvas vive dentro la scheda trasformata: senza includere
  // lo zoom, a 2-4x il browser stira una bitmap da scala 1 e
  // l'inchiostro diventa pixellato. Tetti: fattore 3,25, lato
  // 4096 e circa 12 MP, per non appesantire il Tab S9 FE.
  const desired=Math.min(3.25,dpr*Math.max(1,scale||1));
  const byPixels=Math.sqrt(12000000/(sheetW*sheetH));
  return Math.max(1,Math.min(desired,byPixels,4096/sheetW,4096/sheetH));
}
function resizeDirectCanvas(){
  const canvas=directCanvas(); if(!canvas||!sheetW) return;
  const factor=directCanvasFactor();
  const w=Math.max(1,Math.round(sheetW*factor));
  const h=Math.max(1,Math.round(sheetH*factor));
  canvas._directFactor=factor;
  if(canvas.width!==w||canvas.height!==h){ canvas.width=w; canvas.height=h; }
  drawDirectInk();
}
function scheduleDirectCanvasResize(){
  if(typeof directCanvas!=='function'||!directCanvas()) return;
  clearTimeout(directCanvasResizeTimer);
  directCanvasResizeTimer=setTimeout(()=>{
    // Mai ridimensionare sotto la punta: a penna giù la bitmap
    // resta ferma, al sollevamento si ridisegna dai tratti.
    if(directContactPointerId!=null){ scheduleDirectCanvasResize(); return; }
    resizeDirectCanvas();
  },140);
}
function drawDirectInk(){
  const canvas=directCanvas(); if(!canvas||!canvas.getContext) return;
  const ctx=canvas.getContext('2d'); if(!ctx||typeof ctx.clearRect!=='function') return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const sx=canvas.width/1000, sy=canvas.height/1000;
  const drawStroke=(stroke,failed)=>{
    const pts=stroke.points; if(!pts.length) return;
    ctx.strokeStyle=failed?'#9b2226':'#1e3a8a';
    ctx.fillStyle=ctx.strokeStyle;
    ctx.lineCap='round'; ctx.lineJoin='round';
    if(pts.length===1){
      ctx.beginPath();
      ctx.ellipse(pts[0].x*sx,pts[0].y*sy,
        Math.max(1.2,(pts[0].width||3)*sx/2),
        Math.max(1.2,(pts[0].width||3)*sy/2),0,0,Math.PI*2);
      ctx.fill(); return;
    }
    // Curve quadratiche tra punti medi: solo resa visiva, i punti
    // originali restano quelli passati all'OCR.
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1], b=pts[i];
      const start=i===1?a:{x:(pts[i-2].x+a.x)/2,y:(pts[i-2].y+a.y)/2};
      const end=i===pts.length-1?b:{x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      ctx.lineWidth=Math.max(1.2,(((a.width||3)+(b.width||3))/2)*sx);
      ctx.beginPath();
      ctx.moveTo(start.x*sx,start.y*sy);
      if(i===1||i===pts.length-1) ctx.lineTo(end.x*sx,end.y*sy);
      else ctx.quadraticCurveTo(a.x*sx,a.y*sy,end.x*sx,end.y*sy);
      ctx.stroke();
    }
  };
  directGroups.filter(g=>g.page===page).forEach(g=>
    g.strokes.forEach(s=>drawStroke(s,g.failed)));
  if(directActiveStroke&&directActiveStroke.page===page)
    drawStroke(directActiveStroke.stroke,false);
  if(directEraserGesture){
    // Evidenziazione soltanto: lettere e tratti restano al loro
    // posto finché la penna non viene sollevata.
    ctx.fillStyle='rgba(155,34,38,.28)';
    ctx.strokeStyle='#9b2226'; ctx.lineWidth=Math.max(1.2,1.4*sx);
    directEraserGesture.pendingRects.forEach(r=>{
      ctx.fillRect(r.left*sx,r.top*sy,(r.right-r.left)*sx,(r.bottom-r.top)*sy);
      ctx.strokeRect(r.left*sx,r.top*sy,(r.right-r.left)*sx,(r.bottom-r.top)*sy);
    });
    directGroups.filter(g=>g.page===page).forEach(g=>
      g.strokes.filter(s=>directEraserGesture.pendingStrokeIds.has(s.id))
        .forEach(s=>drawStroke(s,true)));
    if(directEraserGesture.pendingActiveStroke&&directActiveStroke
       &&directActiveStroke.page===page)
      drawStroke(directActiveStroke.stroke,true);
  }
  // Cursore discreto nel punto ancorato dal primo tratto: mostra
  // dove entrerà il testo senza spostare la scritta esistente.
  directGroups.filter(g=>g.page===page&&g.insertion&&g.insertion.caret
      &&(g.strokes.length||g.status==='processing'
        ||(directActiveStroke&&directActiveStroke.group===g)))
    .forEach(g=>{
      const c=g.insertion.caret, half=Math.max(5,(c.height||14)/2);
      ctx.strokeStyle='#1e3a8a'; ctx.lineWidth=Math.max(1.4,1.5*sx);
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(c.x*sx,(c.y-half)*sy); ctx.lineTo(c.x*sx,(c.y+half)*sy);
      ctx.moveTo((c.x-2.2)*sx,(c.y-half)*sy);
      ctx.lineTo((c.x+2.2)*sx,(c.y-half)*sy);
      ctx.moveTo((c.x-2.2)*sx,(c.y+half)*sy);
      ctx.lineTo((c.x+2.2)*sx,(c.y+half)*sy);
      ctx.stroke();
    });
  if(directEraserGesture&&directEraserGesture.cursor&&effectiveDirectTool()==='eraser'){
    const p=directEraserGesture.cursor;
    ctx.strokeStyle='#9b2226'; ctx.lineWidth=Math.max(1.5,1.8*sx);
    ctx.beginPath();
    ctx.ellipse(p.x*sx,p.y*sy,6/(sheetW*scale)*1000*sx,
      6/(sheetH*scale)*1000*sy,0,0,Math.PI*2);
    ctx.stroke();
  }
}
function directPoint(e){
  const p=toSheet(e.clientX,e.clientY);
  const pressure=e.pressure==null||e.pressure===0?0.55:e.pressure;
  return {x:p.x,y:p.y,t:e.timeStamp||Date.now(),pressure,
    width:(2.1+2.6*pressure)/Math.max(sheetW*scale,1)*1000};
}
function directTargetAt(point,pageNum){
  const labels=(pageNum===page&&currentLabels.length)
    ? currentLabels : labelsFor(C(),pageNum);
  const tolX=20/Math.max(sheetW*scale,1)*1000;
  const tolY=20/Math.max(sheetH*scale,1)*1000;
  let best=null,bestScore=Infinity;
  labels.forEach((l,idx)=>{
    if(!l.meta) return;
    const dx=Math.max(l.cx-l.w/2-point.x,0,point.x-(l.cx+l.w/2));
    const dy=Math.max(l.cy-l.h/2-point.y,0,point.y-(l.cy+l.h/2));
    const dist=Math.hypot(dx/tolX,dy/tolY);
    if(dist>1.35) return;
    const inside=dx===0&&dy===0;
    const centerDist=Math.hypot((point.x-l.cx)/Math.max(l.w,18),
      (point.y-l.cy)/Math.max(l.h,14));
    const score=(inside?0:2)+dist+centerDist*0.22
      +Math.min(l.w*l.h,60000)/300000;
    if(score<bestScore){ bestScore=score; best={label:l,index:idx,score}; }
  });
  return best;
}
function directLabelTextRect(found){
  const l=found.label;
  if(found.index!=null&&typeof document!=='undefined'){
    const els=document.querySelectorAll('#labels .label');
    const el=els&&els[found.index];
    const node=el&&el.querySelector?el.querySelector('.label-text'):null;
    if(node&&node.firstChild&&document.createRange){
      try{
        const range=document.createRange();
        range.selectNodeContents(node);
        const r=range.getBoundingClientRect();
        if(r.width||r.height){
          const a=toSheet(r.left,r.top), b=toSheet(r.right,r.bottom);
          return {left:a.x,top:a.y,right:b.x,bottom:b.y,
            width:Math.abs(b.x-a.x),height:Math.abs(b.y-a.y)};
        }
      }catch(e){ /* stima sotto */ }
    }
  }
  const w=Math.min(l.w,Math.max(0,l.text.length*l.size*0.52));
  const h=Math.min(l.h,l.size*1.25);
  const top=l.cls&&l.cls.includes('block')?l.cy-l.h/2:l.cy-h/2;
  return {left:l.cx-w/2,top,right:l.cx+w/2,bottom:top+h,width:w,height:h};
}
function directCharGeometry(found,spec,raw,display){
  const l=found.label, chars=[];
  const map=spec.map(display,raw,C());
  let usedRange=false;
  if(found.index!=null&&typeof document!=='undefined'
     &&document.querySelectorAll&&document.createRange){
    const els=document.querySelectorAll('#labels .label');
    const el=els&&els[found.index];
    const node=el&&el.querySelector?el.querySelector('.label-text'):null;
    const textNode=node&&node.firstChild;
    if(textNode&&textNode.length>=display.length){
      try{
        for(let i=0;i<display.length;i++){
          const range=document.createRange();
          range.setStart(textNode,i); range.setEnd(textNode,i+1);
          const r=range.getBoundingClientRect();
          if(!r.width&&!r.height&&display[i]!==' ') throw new Error('range vuoto');
          const a=toSheet(r.left,r.top), b=toSheet(r.right,r.bottom);
          chars.push({displayIndex:i,rawIndex:map[i],
            rect:{left:Math.min(a.x,b.x),top:Math.min(a.y,b.y),
              right:Math.max(a.x,b.x),bottom:Math.max(a.y,b.y)}});
        }
        usedRange=chars.length===display.length;
      }catch(e){ chars.length=0; usedRange=false; }
    }
  }
  if(!usedRange&&display.length){
    // Fallback stimato (test/Range assente): wrap per parole,
    // righe centrate, blocco dall'alto, due colonne se previste,
    // shrink approssimato per valori lunghi. In browser vero
    // vince la geometria Range qui sopra, zoom/pan inclusi.
    const block=!!(l.cls&&l.cls.includes('block'));
    const cols=!!(l.cls&&l.cls.includes('cols'));
    let size=l.size||14;
    const lineH=()=>size*(block?1.3:1.16);
    const charW=()=>Math.max(2.4,size*.52);
    const wrapLines=maxW=>{
      const lines=[]; let line=[], width=0;
      const push=()=>{ if(line.length){lines.push(line);line=[];width=0;} };
      display.split('').forEach((ch,i)=>{
        if(ch==='\n'){ line.push(i); push(); return; }
        const w=charW();
        if(line.length&&width+w>maxW&&ch!==' '){
          // Spezza all'ultimo spazio se possibile.
          let cut=-1;
          for(let j=line.length-1;j>0;j--)
            if(display[line[j]]===' '){cut=j;break;}
          if(cut>0){
            const rest=line.splice(cut+1);
            lines.push(line); line=rest;
            width=line.length*charW();
          } else push();
        }
        line.push(i); width+=w;
      });
      push(); return lines.length?lines:[[]];
    };
    const colW=cols?l.w*.455:l.w*.94;
    let lines=wrapLines(colW);
    const rowsPerCol=cols?Math.ceil(lines.length/2):lines.length;
    if(rowsPerCol*lineH()>l.h&&rowsPerCol>0){
      size=Math.max(6.5,size*(l.h/(rowsPerCol*lineH())));
      lines=wrapLines(colW);
    }
    const totalH=(cols?Math.ceil(lines.length/2):lines.length)*lineH();
    const startY=block?l.cy-l.h/2+1:l.cy-totalH/2;
    lines.forEach((line,li)=>{
      const col=cols?(li>=Math.ceil(lines.length/2)?1:0):0;
      const row=cols?li-col*Math.ceil(lines.length/2):li;
      const lineW=line.length*charW();
      const colCx=cols?l.cx+(col?l.w*.25:-l.w*.25):l.cx;
      let x=colCx-lineW/2;
      const y=startY+row*lineH();
      line.forEach(i=>{
        chars.push({displayIndex:i,rawIndex:map[i],
          rect:{left:x,top:y,right:x+charW(),bottom:y+lineH()}});
        x+=charW();
      });
    });
    chars.sort((a,b)=>a.displayIndex-b.displayIndex);
  }
  return {chars,map,usedRange};
}
function directInsertionAt(found,firstPoint,spec){
  const l=found.label, ch=C();
  const raw=directRawWithDraft(found.label.meta,spec.getRaw(ch),ch);
  const draft=directDraftGet(found.label.meta,ch);
  const display=draft!=null?draft:spec.display(raw,ch);
  const emptyCaret={x:l.cx,
    y:(l.cls&&l.cls.includes('block'))?l.cy-l.h/2+Math.max(7,l.size*.6):l.cy,
    height:Math.max(10,l.size*1.15)};
  if(!display)
    return {index:0,displayIndex:0,gapBefore:false,gapAfter:false,
      newlineBefore:false,caret:emptyCaret,baseRaw:raw,display};
  const geo=directCharGeometry(found,spec,raw,display);
  const chars=geo.chars;
  if(!chars.length)
    return {index:raw.length,displayIndex:display.length,
      gapBefore:true,gapAfter:false,newlineBefore:false,
      caret:emptyCaret,baseRaw:raw,display};
  // Raggruppa in righe visive: nuova riga se cambia y o se x
  // riparte a sinistra (seconda colonna / wrap).
  const tolY=Math.max(3,(l.size||14)*.45), lines=[];
  chars.slice().sort((a,b)=>a.rect.top-b.rect.top||a.rect.left-b.rect.left)
    .forEach(c=>{
      let line=lines[lines.length-1];
      if(!line||Math.abs(c.rect.top-line.top)>tolY
         ||c.rect.left<line.right-Math.max(3,(l.size||14)*.3)){
        line={top:c.rect.top,bottom:c.rect.bottom,left:c.rect.left,
          right:c.rect.right,chars:[]};
        lines.push(line);
      }
      line.chars.push(c);
      line.top=Math.min(line.top,c.rect.top);
      line.bottom=Math.max(line.bottom,c.rect.bottom);
      line.left=Math.min(line.left,c.rect.left);
      line.right=Math.max(line.right,c.rect.right);
    });
  lines.forEach(line=>line.chars.sort((a,b)=>a.rect.left-b.rect.left));
  const avgCharW=Math.max(3,chars.reduce((sum,c)=>
    sum+Math.max(0,c.rect.right-c.rect.left),0)/chars.length);
  const lastLine=lines[lines.length-1];
  const lineH=Math.max(8,lastLine.bottom-lastLine.top);
  if(spec.kind==='multiline'
     &&firstPoint.y>lastLine.bottom+Math.max(6,lineH*.62)){
    return {index:raw.length,displayIndex:display.length,
      gapBefore:false,gapAfter:false,newlineBefore:true,
      caret:{x:l.cx,y:Math.min(l.cy+l.h/2-lineH/2,
        lastLine.bottom+lineH/2),height:lineH},
      baseRaw:raw,display};
  }
  let line=lines[0], bestDy=Infinity;
  lines.forEach(candidate=>{
    const cy=(candidate.top+candidate.bottom)/2;
    const dy=Math.abs(firstPoint.y-cy);
    if(dy<bestDy){bestDy=dy;line=candidate;}
  });
  // Confini carattere della riga scelta: vince il più vicino al
  // punto in cui Luca ha iniziato il primo tratto.
  let boundary=line.chars.length, boundaryX=line.right, bestDx=Infinity;
  line.chars.forEach((c,i)=>{
    const dx=Math.abs(firstPoint.x-c.rect.left);
    if(dx<bestDx){bestDx=dx;boundary=i;boundaryX=c.rect.left;}
  });
  if(Math.abs(firstPoint.x-line.right)<bestDx){
    boundary=line.chars.length; boundaryX=line.right;
  }
  const prev=boundary>0?line.chars[boundary-1]:null;
  const next=boundary<line.chars.length?line.chars[boundary]:null;
  const displayIndex=next?next.displayIndex
    :(prev?prev.displayIndex+1:display.length);
  let index;
  const mapped=geo.map;
  if(displayIndex<display.length&&mapped[displayIndex]>=0)
    index=mapped[displayIndex];
  else if(displayIndex<display.length){
    const later=mapped.slice(displayIndex).find(v=>v>=0);
    index=later==null?raw.length:later;
  } else {
    const before=mapped.slice(0,displayIndex).filter(v=>v>=0);
    index=before.length?before[before.length-1]+1:raw.length;
  }
  // Segnaposto non cancellabile (— per PF temporanei a 0):
  // scrivere sopra equivale ad aggiungere dopo lo zero.
  if(mapped.every(v=>v<0)) index=raw.length;
  index=Math.max(0,Math.min(raw.length,index));
  const gapBefore=!!prev
    &&firstPoint.x-prev.rect.right>avgCharW*.72;
  const gapAfter=!!next
    &&next.rect.left-firstPoint.x>avgCharW*.72;
  return {index,displayIndex,gapBefore,gapAfter,newlineBefore:false,
    caret:{x:boundaryX,y:(line.top+line.bottom)/2,
      height:Math.max(9,line.bottom-line.top)},
    baseRaw:raw,display};
}
function directJoinHint(found,firstPoint,spec){
  // Compatibilità: l'ancora vera è directInsertionAt; questo
  // resta solo come descrizione grossolana per vecchi chiamanti.
  const ins=directInsertionAt(found,firstPoint,spec);
  if(ins.newlineBefore) return 'newline';
  if(ins.gapBefore) return 'space';
  return 'none';
}
function directGroupFor(found,firstPoint){
  const key=found.label.meta, ch=C();
  let group=directGroups.find(g=>g.character===ch&&g.page===page
    &&g.targetKey===key&&g.status==='collecting');
  if(!group){
    const spec=directTargetSpec(key);
    group={id:++directGroupSeq,character:ch,activeIndex:state.active,
      page,targetKey:key,label:found.label,spec,strokes:[],
      status:'collecting',timer:null,failed:false,dirty:false,
      insertion:directInsertionAt(found,firstPoint,spec)};
    group.joinHint=group.insertion.newlineBefore?'newline'
      :group.insertion.gapBefore?'space':'none';
    directGroups.push(group);
  } else if(!group.strokes.length&&!directActiveStroke
            &&group.pendingText==null){
    // Sessione svuotata dalla gomma: il prossimo primo tratto
    // ancora un nuovo punto. Con tratti presenti l'ancora resta
    // quella iniziale, anche se i tratti successivi sono altrove.
    group.label=found.label;
    group.insertion=directInsertionAt(found,firstPoint,group.spec);
    group.joinHint=group.insertion.newlineBefore?'newline'
      :group.insertion.gapBefore?'space':'none';
  }
  return group;
}
function scheduleDirectGroup(group,delay=550){
  clearTimeout(group.timer);
  if(directContactPointerId!=null){
    group.dueWhileContact=true;
    if(group.status!=='processing') group.status='collecting';
    return;
  }
  group.timer=setTimeout(()=>enqueueDirectGroup(group),delay);
}
function enqueueDirectGroup(group){
  if(group.status==='processing'||group.status==='done') return directQueue;
  if(directContactPointerId!=null){
    group.dueWhileContact=true; group.status='collecting';
    return directQueue;
  }
  group.status='queued';
  directQueue=directQueue.then(()=>processDirectGroup(group))
    .catch(()=>{});
  return directQueue;
}
function directScaledStrokes(strokes){
  return strokes.map(s=>({pointerType:s.pointerType,
    points:s.points.map(p=>({x:p.x*1.843,y:p.y*2.365,t:p.t,
      pressure:p.pressure}))}));
}
async function processDirectGroup(group){
  if(directContactPointerId!=null){
    group.dueWhileContact=true;
    if(group.status!=='processing') group.status='collecting';
    return;
  }
  if(!group.strokes.length){ group.status='done'; cleanupDirectGroup(group); return; }
  group.status='processing'; group.dirty=false;
  const snapshot=group.strokes.slice();
  const snapshotIds=new Set(snapshot.map(s=>s.id));
  directStatus('Riconosco la scrittura in «'+group.spec.label+'»…');
  let result;
  try{
    const recognize=directRecognizeImpl||penRecognizeStrokes;
    result=await recognize(directScaledStrokes(snapshot),group.spec.ocrKind);
  }catch(e){
    group.status='collecting'; group.failed=true;
    directStatus('Riconoscimento non riuscito in «'+group.spec.label
      +'»: tratti conservati, cancellali con la gomma o riscrivi.');
    drawDirectInk(); return;
  }
  const erasedDuring=group.dirty
    ||snapshot.some(s=>!group.strokes.includes(s));
  if(erasedDuring){
    // La gomma ha tolto tratti mentre riconoscevo: mai applicare
    // il vecchio insieme, si riparte da ciò che resta.
    group.status='collecting'; group.failed=false;
    if(group.strokes.length) scheduleDirectGroup(group,120);
    else { group.status='done'; cleanupDirectGroup(group); }
    drawDirectInk(); return;
  }
  const text=String(result&&result.text||'').trim();
  if(!text){
    group.status='collecting'; group.failed=true;
    directStatus('Non ho riconosciuto la scrittura in «'+group.spec.label
      +'»: scrivi più grande o cancella i tratti con la gomma.');
    drawDirectInk(); return;
  }
  if(directContactPointerId!=null){
    // OCR finito mentre si scrive ancora: testo pronto ma la
    // scritta blu si sposta solo al sollevamento della penna.
    group.pendingText=text;
    group.pendingSnapshotIds=snapshotIds;
    group.status='collecting';
    drawDirectInk(); return;
  }
  applyDirectRecognized(group,text);
  group.strokes=group.strokes.filter(s=>!snapshotIds.has(s.id));
  group.status='done';
  cleanupDirectGroup(group);
  drawDirectInk();
}
function resumeDirectAfterLift(){
  directGroups.slice().forEach(group=>{
    if(group.pendingText!=null){
      const snapshotIds=group.pendingSnapshotIds||new Set();
      const erased=group.dirty
        ||[...snapshotIds].some(id=>!group.strokes.some(s=>s.id===id));
      const text=group.pendingText;
      group.pendingText=null; group.pendingSnapshotIds=null;
      if(erased){
        group.dirty=false; group.failed=false; group.status='collecting';
        if(group.strokes.length) scheduleDirectGroup(group,120);
        else { group.status='done'; cleanupDirectGroup(group); }
      } else {
        applyDirectRecognized(group,text);
        group.strokes=group.strokes.filter(s=>!snapshotIds.has(s.id));
        if(group.strokes.length){
          group.status='collecting'; scheduleDirectGroup(group,550);
        } else { group.status='done'; cleanupDirectGroup(group); }
      }
    } else if(group.dueWhileContact&&group.strokes.length
              &&group.status!=='processing'){
      group.dueWhileContact=false;
      enqueueDirectGroup(group);
    }
  });
  drawDirectInk();
}
function cleanupDirectGroup(group){
  clearTimeout(group.timer);
  directGroups=directGroups.filter(g=>g!==group);
  directStatus(directToolStatus());
}
function applyDirectRecognized(group,text){
  const ch=group.character, spec=group.spec;
  if(!state.characters.includes(ch)) return false;
  const base=directRawWithDraft(group.targetKey,spec.getRaw(ch),ch);
  const insertion=group.insertion||{index:base.length,gapBefore:true};
  const candidate=spec.kind==='choice' ? text.trim()
    : directInsertText(base,text,spec.kind,insertion);
  const isActive=ch===C();
  if(isActive) pushUndo('scrittura diretta in '+spec.label);
  const represented=directApplyRaw(spec,candidate,ch);
  directSetDraft(group.targetKey,represented?null:candidate,ch);
  if(isActive){
    charVersion++; save(); renderLabels();
    if(currentSheet) renderSheet(currentSheet,true);
  } else save();
  // Altre sessioni in coda sulla stessa casella: sposta la loro
  // ancora della lunghezza inserita prima del loro punto.
  const delta=candidate.length-base.length;
  directGroups.forEach(other=>{
    if(other!==group&&other.character===ch
       &&other.targetKey===group.targetKey&&other.insertion){
      if(insertion.index<=other.insertion.index)
        other.insertion.index=Math.max(0,other.insertion.index+delta);
      other.insertion.baseRaw=candidate;
    }
  });
  const shown=represented?spec.display(spec.getRaw(ch),ch):candidate;
  directStatus('Inserito in «'+spec.label+'» nel punto scelto: '+(shown||'—'));
  announce('Inserito in '+spec.label+' nel punto scelto: '+(shown||'vuoto'));
  return true;
}
function directSegmentRectDistance(a,b,r){
  // Distanza approssimata segmento-rettangolo in coordinate scheda.
  const pts=[a,b,{x:(a.x+b.x)/2,y:(a.y+b.y)/2}];
  let best=Infinity;
  pts.forEach(p=>{
    const dx=Math.max(r.left-p.x,0,p.x-r.right);
    const dy=Math.max(r.top-p.y,0,p.y-r.bottom);
    best=Math.min(best,Math.hypot(dx,dy));
  });
  // Segmento che attraversa il rettangolo con estremi lontani.
  const steps=12;
  for(let i=0;i<=steps;i++){
    const p={x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps};
    if(p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom) return 0;
  }
  return best;
}
function directEraseSnapshot(){
  // Geometria lettere congelata a inizio gesto: il testo si
  // richiude subito, ma la gomma continua a colpire le lettere
  // che erano sotto il percorso, senza cascata da ricentraggio.
  const out=[];
  const els=typeof document!=='undefined'
    ? document.querySelectorAll('#labels .label') : [];
  currentLabels.forEach((l,idx)=>{
    if(!l.meta||!l.text) return;
    const spec=directTargetSpec(l.meta); if(!spec) return;
    const raw=directRawWithDraft(l.meta,spec.getRaw(C()),C());
    const map=spec.map(l.text,raw,C());
    const el=els&&els[idx];
    const node=el&&el.querySelector?el.querySelector('.label-text'):null;
    const textNode=node&&node.firstChild;
    for(let i=0;i<l.text.length;i++){
      const rawIndex=map[i];
      if(rawIndex==null||rawIndex<0) continue;
      let rect=null;
      if(textNode&&document.createRange){
        try{
          const range=document.createRange();
          range.setStart(textNode,Math.min(i,textNode.length));
          range.setEnd(textNode,Math.min(i+1,textNode.length));
          const r=range.getBoundingClientRect();
          const a=toSheet(r.left,r.top), b=toSheet(r.right,r.bottom);
          rect={left:a.x,top:a.y,right:b.x,bottom:b.y};
        }catch(e){ rect=null; }
      }
      if(!rect){
        const tr=directLabelTextRect({label:l,index:idx});
        const cw=tr.width/Math.max(1,l.text.length);
        rect={left:tr.left+cw*i,top:tr.top,
          right:tr.left+cw*(i+1),bottom:tr.bottom};
      }
      out.push({targetKey:l.meta,spec,raw,rawIndex,rect});
    }
  });
  return out;
}
function directEraseSegment(a,b,gesture){
  const radiusX=10/Math.max(sheetW*scale,1)*1000;
  const radiusY=10/Math.max(sheetH*scale,1)*1000;
  const radius=Math.max(radiusX,radiusY);
  let changed=false;
  // Registra soltanto: nessuna cancellazione visiva, chiusura
  // degli spazi o ricentraggio finché la penna è a contatto.
  directGroups.filter(g=>g.page===page).forEach(group=>{
    group.strokes.forEach(stroke=>{
      if(gesture.pendingStrokeIds.has(stroke.id)) return;
      const pts=stroke.points;
      for(let i=0;i<pts.length;i++){
        const p=pts[i], q=pts[Math.min(i+1,pts.length-1)];
        if(directSegmentRectDistance(a,b,
          {left:Math.min(p.x,q.x),top:Math.min(p.y,q.y),
           right:Math.max(p.x,q.x),bottom:Math.max(p.y,q.y)})<=radius){
          gesture.pendingStrokeIds.add(stroke.id); changed=true; break;
        }
      }
    });
  });
  if(directActiveStroke&&directActiveStroke.page===page
     &&directActiveStroke.pointerId!==gesture.pointerId){
    const pts=directActiveStroke.stroke.points;
    if(pts.some(p=>Math.hypot(p.x-b.x,p.y-b.y)<=radius)
       &&!gesture.pendingActiveStroke){
      gesture.pendingActiveStroke=true; changed=true;
    }
  }
  const letterRadius=Math.max(3/Math.max(sheetW*scale,1)*1000,
    3/Math.max(sheetH*scale,1)*1000);
  gesture.snapshot.forEach(item=>{
    if(directSegmentRectDistance(a,b,item.rect)>letterRadius) return;
    let hit=gesture.deletedByTarget.get(item.targetKey);
    if(!hit){
      hit={spec:item.spec,raw:item.raw,deleted:new Set()};
      gesture.deletedByTarget.set(item.targetKey,hit);
    }
    if(!hit.deleted.has(item.rawIndex)){
      hit.deleted.add(item.rawIndex);
      gesture.pendingRects.push(item.rect);
      changed=true;
    }
  });
  if(changed){
    gesture.changed=true;
    directStatus('Gomma: lettere evidenziate, si cancellano quando sollevi la penna.');
    drawDirectInk();
  }
  return changed;
}
function commitDirectErase(gesture){
  if(!gesture||!gesture.changed) return false;
  let changed=false;
  directGroups.slice().filter(g=>g.page===page).forEach(group=>{
    const before=group.strokes.length;
    group.strokes=group.strokes.filter(
      stroke=>!gesture.pendingStrokeIds.has(stroke.id));
    if(group.strokes.length!==before){
      changed=true; group.dirty=true; group.failed=false;
      clearTimeout(group.timer);
      if(group.status==='collecting'&&group.strokes.length)
        scheduleDirectGroup(group,550);
      if(!group.strokes.length&&group.status!=='processing'
         &&group.pendingText==null){
        group.status='done'; cleanupDirectGroup(group);
      }
    }
  });
  if(gesture.pendingActiveStroke&&directActiveStroke
     &&directActiveStroke.page===page){
    directActiveStroke=null; changed=true;
  }
  let last=null;
  gesture.deletedByTarget.forEach((hit,key)=>{
    if(!hit.deleted.size) return;
    if(!gesture.undoPushed){
      pushUndo('cancellazione con gomma'); gesture.undoPushed=true;
    }
    const remaining=directEraseRaw(hit.raw,hit.deleted);
    directGroups.forEach(group=>{
      if(group.targetKey===key&&group.insertion){
        const before=[...hit.deleted]
          .filter(i=>i<group.insertion.index).length;
        group.insertion.index=Math.max(0,group.insertion.index-before);
        group.insertion.baseRaw=remaining;
      }
    });
    const represented=directApplyRaw(hit.spec,remaining,C());
    directSetDraft(key,represented?null:remaining,C());
    changed=true; last={spec:hit.spec,remaining};
  });
  if(changed){
    charVersion++; save(); renderLabels();
    if(currentSheet) renderSheet(currentSheet,true);
    if(last) directStatus('Gomma: «'+last.spec.label+'» ora è '
      +(last.remaining?('«'+last.remaining+'»'):'vuota')
      +'. Con la Penna scrivi nel punto in cui vuoi inserire.');
    else directStatus(directToolStatus());
  }
  drawDirectInk();
  return changed;
}
function directIsPalm(e){
  return e.pointerType==='touch'
    &&(directPenActive||Date.now()-directPenSeenAt<900
      ||(e.width||0)>42||(e.height||0)>42);
}
function startDirectEraserGesture(e,p){
  if(directEraserGesture&&directEraserGesture.pointerId===e.pointerId){
    directEraserGesture.last=p; directEraserGesture.cursor=p;
    directEraseSegment(p,p,directEraserGesture);
    return directEraserGesture;
  }
  directEraserGesture={pointerId:e.pointerId,last:p,cursor:p,
    snapshot:directEraseSnapshot(),deletedByTarget:new Map(),
    pendingRects:[],pendingStrokeIds:new Set(),
    pendingActiveStroke:false,changed:false,undoPushed:false};
  directEraseSegment(p,p,directEraserGesture);
  return directEraserGesture;
}
function startDirectPenStroke(e,p){
  const found=directTargetAt(p,page);
  if(!found){
    directStatus('Qui non c’è una casella modificabile: scrivi sopra un valore blu o in una casella vuota della scheda.');
    return false;
  }
  const group=directGroupFor(found,p);
  clearTimeout(group.timer); group.failed=false;
  directActiveStroke={pointerId:e.pointerId,page,group,
    stroke:{id:++directStrokeSeq,pointerType:e.pointerType,points:[p]}};
  directStatus('Scrivo in «'+group.spec.label+'» nel punto scelto…');
  drawDirectInk();
  return true;
}
function finishDirectPenStroke(e,addPoint=true){
  if(!directActiveStroke||directActiveStroke.pointerId!==e.pointerId)
    return false;
  if(addPoint) directActiveStroke.stroke.points.push(directPoint(e));
  const group=directActiveStroke.group;
  group.strokes.push(directActiveStroke.stroke);
  directActiveStroke=null;
  group.dueWhileContact=true;
  return group;
}
function directPointerDown(e){
  if(e.pointerType==='touch'){
    if(!directTool) return false;
    if(directIsPalm(e)) return true;
    return false;
  }
  if(e.pointerType==='mouse'&&e.button>0) return !!directTool;
  if(e.pointerType!=='pen'&&e.pointerType!=='mouse') return false;
  if(!directTool) return false;
  e.preventDefault();
  try{ stage.setPointerCapture(e.pointerId); }catch(err){}
  pointers.clear(); gesturePinched=false; swipePreview=false;
  if(scale<=1.01&&(tx||ty)){ tx=0; ty=0; applyTransform(true); }
  resizeDirectCanvas();
  const p=directPoint(e);
  directContactPointerId=e.pointerId;
  if(e.pointerType==='pen'){
    directPenActive=true; directPenSeenAt=Date.now();
  }
  if(directTool==='eraser') startDirectEraserGesture(e,p);
  else startDirectPenStroke(e,p);
  drawDirectInk();
  return true;
}
function directPointerMove(e){
  if(e.pointerType==='touch')
    return directTool?directIsPalm(e):false;
  if(e.pointerType==='pen') directPenSeenAt=Date.now();
  if(!directTool&&directContactPointerId!==e.pointerId)
    return false;
  if(directActiveStroke&&directActiveStroke.pointerId===e.pointerId
     &&directTool==='pen'){
    e.preventDefault();
    const events=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    (events.length?events:[e]).forEach(ev=>
      directActiveStroke.stroke.points.push(directPoint(ev)));
    drawDirectInk(); return true;
  }
  if(directEraserGesture&&directEraserGesture.pointerId===e.pointerId
     &&directTool==='eraser'
     &&directContactPointerId===e.pointerId){
    e.preventDefault();
    const events=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    (events.length?events:[e]).forEach(ev=>{
      const p=directPoint(ev);
      directEraseSegment(directEraserGesture.last,p,directEraserGesture);
      directEraserGesture.last=p; directEraserGesture.cursor=p;
    });
    drawDirectInk(); return true;
  }
  return directContactPointerId===e.pointerId;
}
function directPointerUp(e){
  if(e.pointerType==='touch')
    return directTool?directIsPalm(e):false;
  if(e.pointerType==='pen') directPenSeenAt=Date.now();
  if(directContactPointerId!==e.pointerId){
    if(e.pointerType==='pen'){ directPenActive=false; directPenSeenAt=Date.now(); }
    return !!directTool&&(e.pointerType==='pen'||e.pointerType==='mouse');
  }
  e.preventDefault();
  const p=directPoint(e);
  let group=null;
  if(directActiveStroke&&directActiveStroke.pointerId===e.pointerId)
    group=finishDirectPenStroke(e,true);
  if(directEraserGesture&&directEraserGesture.pointerId===e.pointerId
     &&directTool==='eraser')
    directEraseSegment(directEraserGesture.last,p,directEraserGesture);
  // Da qui la penna è sollevata: solo ora cancellazione,
  // ricentraggio e riconoscimento possono aggiornare la scritta.
  directContactPointerId=null;
  if(e.pointerType==='pen'){ directPenActive=false; directPenSeenAt=Date.now(); }
  if(directEraserGesture&&directEraserGesture.pointerId===e.pointerId){
    const gesture=directEraserGesture;
    directEraserGesture=null;
    commitDirectErase(gesture);
  }
  if(group){
    group.dueWhileContact=false;
    scheduleDirectGroup(group,550);
    directStatus('Scrivo in «'+group.spec.label+'»: riconoscimento tra un attimo, puoi continuare o cambiare casella.');
  }
  resumeDirectAfterLift();
  scheduleDirectCanvasResize();
  drawDirectInk();
  return true;
}
function directPointerCancel(e){
  if(directContactPointerId===e.pointerId) directContactPointerId=null;
  if(e.pointerType==='pen'){
    directPenActive=false; directPenSeenAt=Date.now();
  }
  let handled=false;
  if(directActiveStroke&&directActiveStroke.pointerId===e.pointerId){
    const group=finishDirectPenStroke(e,false);
    if(group&&group.strokes[group.strokes.length-1].points.length>1){
      group.dueWhileContact=false;
      scheduleDirectGroup(group,550);
    } else if(group){
      group.strokes.pop();
    }
    handled=true;
  }
  if(directEraserGesture&&directEraserGesture.pointerId===e.pointerId){
    directEraserGesture=null; handled=true;
    directStatus(directToolStatus());
  }
  if(handled){ resumeDirectAfterLift(); drawDirectInk(); }
  return handled;
}
if(typeof window!=='undefined'&&window.addEventListener){
  window.addEventListener('pointercancel',e=>{
    if(e.pointerType==='pen') directPointerCancel(e);
  },{passive:true});
}
bindClick('btn-direct-hand',()=>setDirectTool('hand',true),'mano');
bindClick('btn-direct-pen',()=>setDirectTool('pen',true),'penna diretta');
bindClick('btn-direct-eraser',()=>setDirectTool('eraser',true),'gomma diretta');
(function initDirectSegmentedDrag(){
  const seg=$('direct-segmented');
  if(!seg||!seg.addEventListener) return;
  let dragging=false;
  const pick=e=>{
    const r=seg.getBoundingClientRect();
    if(!r.width) return;
    const i=Math.max(0,Math.min(2,Math.floor((e.clientX-r.left)/r.width*3)));
    setDirectTool(['hand','pen','eraser'][i],true);
  };
  seg.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button>0) return;
    dragging=true;
    try{ seg.setPointerCapture(e.pointerId); }catch(err){}
  });
  seg.addEventListener('pointermove',e=>{ if(dragging) pick(e); });
  ['pointerup','pointercancel'].forEach(t=>
    seg.addEventListener(t,()=>{ dragging=false; }));
})();

/* --- Overlay carta --- */
function penSetInert(on){
  ['bar','stage','bottom-sheet','dialog-backdrop'].forEach(id=>{
    const el=$(id); if(el) el.inert=!!on;
  });
  if(!on){
    const dialogOpen=!$('dialog-backdrop').hidden;
    // Ripristina lo stato dell'overlay sottostante, non tutto attivo.
    $('bar').inert=!!(currentSheet||dialogOpen);
    $('stage').inert=!!(currentSheet||dialogOpen);
    $('bottom-sheet').inert=dialogOpen;
    $('dialog-backdrop').inert=false;
  }
}
function openPen(field,btn){
  if(penState||penOpening||!field) return;
  // Apertura immediata nel gesto (niente click fantasma tra
  // pulsante e overlay): il motore si prepara in sottofondo
  // mentre l'utente scrive già nella casella.
  prewarmPenEngine();
  renderPen(field,btn);
}
function renderPen(field,btn){
  const kind=penKindFor(field),label=penLabelFor(field);
  const existing=String(field.value||'');
  const multiline=kind==='multiline';
  const session=createPenSession();
  penState={field,btn,kind,label,existing,session,
    engine:'local',transcriptDirty:false,
    predictToken:0,predictTimer:null,resizeHandler:null};
  const kindHint=kind==='number'?'numero':kind==='search'?'ricerca'
    :multiline?'testo lungo (una riga alla volta)':'testo breve';
  const confirmButtons=!existing.trim()
    ? '<button class="act" data-pen-confirm="replace">Inserisci nel campo</button>'
    : kind==='number'
    ? '<button class="act" data-pen-confirm="replace">Sostituisci il numero</button>'
    : '<button class="act" data-pen-confirm="add">Aggiungi al campo</button>'
      +'<button class="ghost" data-pen-confirm="replace">Sostituisci il campo</button>';
  const transcriptAttrs=' id="pen-transcript" data-pen-skip="1" lang="it" '
    +'autocomplete="off" enterkeyhint="done" '
    +(kind==='number'?'autocapitalize="off" spellcheck="false"'
      :multiline?'autocapitalize="sentences" spellcheck="true"'
      :'autocapitalize="words" spellcheck="true"');
  const transcript=multiline
    ? '<textarea'+transcriptAttrs+' rows="3" '
      +'placeholder="Il testo riconosciuto comparirà qui"></textarea>'
    : '<input type="text"'+transcriptAttrs
      +' placeholder="Il testo riconosciuto comparirà qui">';
  $('pen-dialog').innerHTML=
    '<button id="pen-close" aria-label="Chiudi modalità penna">✕</button>'
    +'<h2 id="pen-title">✎ Scrivi a mano</h2>'
    +'<p class="pen-field">Campo: <strong>'+esc(label)+'</strong> · '
    +kindHint+'</p>'
    +(existing.trim()?'<p class="pen-existing">Nel campo ora: «'
      +esc(existing.trim().slice(0,160))+(existing.trim().length>160?'…':'')
      +'» — nulla viene sovrascritto senza la tua scelta qui sotto.</p>':'')
    +'<p id="pen-engine" role="status">'
    +(ocrEngine
      ? 'Scrivi direttamente nella casella: il testo viene riconosciuto '
        +'qui sul dispositivo, senza rete.'
      : 'Preparo il riconoscimento sul dispositivo… '
        +'puoi già scrivere nella casella.')
    +'</p>'
    +'<p class="pen-guide" id="pen-guide">Scrivi direttamente dentro la casella, grande, '
    +'in stampatello o corsivo, con penna o dito. Dopo una breve pausa il '
    +'testo viene riconosciuto e sistemato in fondo alla casella: '
    +'correggilo se serve, poi conferma. La penna ha priorità: dopo il '
    +'primo tratto, palmo e dito vengono ignorati.</p>'
    +'<div class="pen-box">'
    +'<div class="row pen-tools" role="group" '
    +'aria-label="Strumenti di scrittura">'
    +'<button class="ghost" id="pen-tool-pen" aria-pressed="true">✎ Penna</button>'
    +'<button class="ghost" id="pen-tool-erase" aria-pressed="false">Gomma tratto</button>'
    +'<button class="ghost" id="pen-undo">Annulla tratto</button>'
    +'<button class="ghost" id="pen-clear">Cancella tutto</button>'
    +'<button class="ghost" id="pen-recognize">Riconosci ora</button>'
    +'</div>'
    +'<canvas id="pen-canvas" tabindex="0" role="img" '
    +'aria-label="Casella di scrittura a mano" '
    +'aria-describedby="pen-guide"></canvas>'
    +'<div class="pen-result">'
    +'<label class="field pen-result-label" for="pen-transcript">'
    +'Testo riconosciuto (modificabile)</label>'
    +transcript
    +'</div></div>'
    +'<div id="pen-alternatives" class="row" '
    +'aria-label="Alternative di riconoscimento"></div>'
    +'<p id="pen-msg" role="alert"></p>'
    +'<div class="row pen-confirm">'+confirmButtons
    +'<button class="ghost" id="pen-cancel">Annulla</button></div>'
    +'<details class="pen-samsung" id="pen-samsung-details">'
    +'<summary>Se il riconoscimento non parte</summary>'
    +'<p>Il riconoscimento gira dentro la scheda, su qualsiasi tablet e '
    +'browser moderno, anche senza rete: la prima apertura prepara il '
    +'motore sul dispositivo (qualche secondo), poi è immediato. Se '
    +'qualcosa va storto puoi sempre scrivere o correggere il testo '
    +'direttamente nel riquadro «Testo riconosciuto», oppure usare la '
    +'scrittura del sistema nel campo originale.</p>'
    +'<div class="row"><button class="ghost" id="pen-samsung-btn">'
    +'Scrivi invece nel campo originale</button></div></details>';
  $('pen-backdrop').hidden=false;
  markBackdropOpened('pen-backdrop');
  penSetInert(true);
  try{ history.pushState({schedaPen:true},''); }catch(e){}
  wirePenCanvas();
  bindClick('pen-close',()=>closePen(),'Penna');
  bindClick('pen-cancel',()=>closePen(),'Penna');
  bindClick('pen-samsung-btn',useSamsungPen,'Penna');
  bindClick('pen-tool-pen',()=>setPenMode('pen'),'Penna');
  bindClick('pen-tool-erase',()=>setPenMode('erase'),'Penna');
  bindClick('pen-undo',()=>{ if(penUndo(session)){drawPen();schedulePenPrediction();}
    else penMsg('Nessun tratto da annullare.'); },'Penna');
  bindClick('pen-clear',()=>{ if(penClear(session)){drawPen();
      const pa=$('pen-alternatives'); if(pa) pa.innerHTML='';
      penMsg('Inchiostro cancellato: Annulla tratto lo ripristina.');}
    else penMsg('Non c’è inchiostro da cancellare.'); },'Penna');
  bindClick('pen-recognize',()=>runPenPrediction(true),'Penna');
  const penTranscript=$('pen-transcript');
  if(penTranscript) penTranscript.addEventListener('input',()=>{
    if(penState) penState.transcriptDirty=true; });
  const penDialog=$('pen-dialog');
  [...(penDialog?penDialog.querySelectorAll('[data-pen-confirm]'):[])].forEach(b=>{
    b.onclick=()=>confirmPen(b.dataset.penConfirm); });
  const canvas=$('pen-canvas');
  requestAnimationFrame(()=>{ sizePenCanvas(); drawPen();
    if(canvas&&canvas.focus) canvas.focus({preventScroll:true}); });
  penState.resizeHandler=()=>{ sizePenCanvas(); drawPen(); };
  window.addEventListener('resize',penState.resizeHandler);
  announce('Modalità scrittura a mano per il campo '+label
    +': scrivi nella casella, il testo viene riconosciuto sul dispositivo.');
}
function penMsg(text){
  const el=$('pen-msg'); if(el) el.textContent=text||'';
  if(text) announce(text);
}
function setPenMode(mode){
  if(!penState) return;
  penState.session.mode=mode;
  $('pen-tool-pen').setAttribute('aria-pressed',String(mode==='pen'));
  $('pen-tool-erase').setAttribute('aria-pressed',String(mode==='erase'));
  announce(mode==='erase'?'Gomma tratto attiva: tocca un tratto per rimuoverlo'
                         :'Penna attiva');
}
function sizePenCanvas(){
  const canvas=$('pen-canvas'); if(!canvas||!canvas.getBoundingClientRect) return;
  const rect=canvas.getBoundingClientRect();
  const dpr=Math.min(3,window.devicePixelRatio||1);
  // Rotazione/resize: l'inchiostro si adatta in proporzione.
  if(penState&&canvas._cssW&&canvas._cssH
     &&(Math.abs(rect.width-canvas._cssW)>2||Math.abs(rect.height-canvas._cssH)>2)){
    const sx=rect.width/canvas._cssW,sy=rect.height/canvas._cssH;
    penState.session.strokes.forEach(stroke=>stroke.points.forEach(pt=>{
      pt.x*=sx; pt.y*=sy; }));
  }
  canvas.width=Math.max(1,Math.round(rect.width*dpr));
  canvas.height=Math.max(1,Math.round(rect.height*dpr));
  canvas._dpr=dpr; canvas._cssW=rect.width; canvas._cssH=rect.height;
}
function drawPen(){
  const canvas=$('pen-canvas'); if(!canvas||!canvas.getContext||!penState) return;
  const ctx=canvas.getContext('2d'); if(!ctx) return;
  const dpr=canvas._dpr||1,w=canvas._cssW||canvas.width/dpr,h=canvas._cssH||canvas.height/dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle='#fdfdfd'; ctx.fillRect(0,0,w,h);
  const lineH=w>=700?64:52;
  ctx.lineWidth=1;
  for(let y=lineH;y<h;y+=lineH){
    ctx.strokeStyle='#c9c9c9'; ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke();
    ctx.strokeStyle='#e3e3e3'; ctx.beginPath();
    ctx.moveTo(0,y-lineH*0.62); ctx.lineTo(w,y-lineH*0.62); ctx.stroke();
  }
  ctx.strokeStyle='#9b2226'; ctx.globalAlpha=0.45;
  ctx.beginPath(); ctx.moveTo(28,0); ctx.lineTo(28,h); ctx.stroke();
  ctx.globalAlpha=1; ctx.strokeStyle='#1e3a8a';
  ctx.lineCap='round'; ctx.lineJoin='round';
  const drawStroke=stroke=>{
    const pts=stroke.points; if(!pts.length) return;
    if(pts.length===1){
      ctx.fillStyle='#1e3a8a'; ctx.beginPath();
      ctx.arc(pts[0].x,pts[0].y,2.2,0,Math.PI*2); ctx.fill(); return;
    }
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],p=pts[i];
      const pressure=((a.pressure==null?0.5:a.pressure)
        +(p.pressure==null?0.5:p.pressure))/2;
      const tilt=Math.min(1,Math.hypot(p.tiltX||0,p.tiltY||0)/60);
      const start=i===1?a:{x:(pts[i-2].x+a.x)/2,y:(pts[i-2].y+a.y)/2};
      const end=i===pts.length-1?p:{x:(a.x+p.x)/2,y:(a.y+p.y)/2};
      ctx.lineWidth=1.6+3.4*pressure+0.8*tilt;
      ctx.beginPath(); ctx.moveTo(start.x,start.y);
      if(i===1||i===pts.length-1) ctx.lineTo(end.x,end.y);
      else ctx.quadraticCurveTo(a.x,a.y,end.x,end.y);
      ctx.stroke();
    }
  };
  penState.session.strokes.forEach(drawStroke);
  if(penState.session.current) drawStroke(penState.session.current);
}
function penEventPoint(canvas,e){
  const rect=canvas.getBoundingClientRect();
  return {pointerId:e.pointerId,pointerType:e.pointerType||'mouse',
    x:e.clientX-rect.left,y:e.clientY-rect.top,timeStamp:e.timeStamp||Date.now(),
    pressure:e.pressure,tiltX:e.tiltX,tiltY:e.tiltY,
    width:e.width,height:e.height,buttons:e.buttons};
}
function wirePenCanvas(){
  const canvas=$('pen-canvas'); if(!canvas||!canvas.addEventListener) return;
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(!penState) return;
    if(e.pointerType==='pen'&&document.body&&document.body.classList)
      document.body.classList.add('pen-seen');
    const result=penBeginStroke(penState.session,penEventPoint(canvas,e));
    if(result!=='ignored'){
      e.preventDefault();
      if(canvas.setPointerCapture&&e.pointerId!=null){
        try{canvas.setPointerCapture(e.pointerId);}catch(err){}
      }
      drawPen();
      if(result==='erased') schedulePenPrediction();
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(!penState) return;
    const events=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    let changed=false;
    (events.length?events:[e]).forEach(ev=>{
      if(penAddPoint(penState.session,penEventPoint(canvas,ev))!=='ignored')
        changed=true;
    });
    if(changed){ e.preventDefault(); drawPen(); }
  });
  const end=e=>{
    if(!penState) return;
    if(penEndStroke(penState.session,penEventPoint(canvas,e))==='committed'){
      drawPen(); schedulePenPrediction();
    }
  };
  canvas.addEventListener('pointerup',end);
  canvas.addEventListener('pointercancel',end);
}
function schedulePenPrediction(){
  if(!penState) return;
  clearTimeout(penState.predictTimer);
  penState.predictTimer=setTimeout(()=>runPenPrediction(false),550);
}
async function runPenPrediction(force){
  if(!penState) return;
  if(!penState.session.strokes.length){
    if(force) penMsg('Scrivi prima qualcosa nella casella.');
    return;
  }
  const token=++penState.predictToken;
  const strokeCount=penState.session.strokes.length;
  penMsg(ocrEngine?'Riconosco…':'Preparo il riconoscimento…');
  try{
    const result=await penRecognizeStrokes(
      penState.session.strokes.slice(),penState.kind);
    if(!penState||token!==penState.predictToken) return;
    // Ha continuato a scrivere durante il riconoscimento:
    // il risultato è già vecchio, si riparte con i nuovi tratti.
    if(penState.session.strokes.length!==strokeCount){
      schedulePenPrediction(); return;
    }
    const box=$('pen-alternatives'); box.innerHTML='';
    result.alternatives.slice(0,4).forEach(text=>{
      const b=document.createElement('button');
      b.type='button'; b.className='ghost pen-alt'; b.textContent=text;
      b.setAttribute('aria-label','Usa alternativa: '+text);
      b.onclick=()=>{ $('pen-transcript').value=text;
        penState.transcriptDirty=false;
        penMsg('Alternativa scelta: controllala e conferma.'); };
      box.appendChild(b);
    });
    if(typeof renderPenWordChips==='function')
      renderPenWordChips(result.text);
    if(result.text&&(force||!penState.transcriptDirty)){
      $('pen-transcript').value=result.text;
      penState.transcriptDirty=false;
      penMsg('Riconosciuto: «'+result.text
        +'». Correggi se serve, poi conferma.');
    } else if(result.text){
      penMsg('Nuovo riconoscimento pronto: il testo che hai corretto '
        +'non è stato toccato.');
    } else {
      penMsg('Nessun testo riconosciuto: scrivi più grande e staccato, '
        +'oppure trascrivi nel riquadro.');
    }
  }catch(e){
    if(penState&&token===penState.predictToken)
      penMsg('Riconoscimento non riuscito su questo dispositivo: '
        +'scrivi o correggi il testo nel riquadro «Testo riconosciuto» '
        +'(la scheda e i personaggi sono intatti).');
  }
}
function confirmPen(mode){
  if(!penState) return;
  const field=penState.field,label=penState.label;
  if(document.contains&&!document.contains(field)){
    penMsg('Il campo originale non è più presente: chiudi e riapri la voce, personaggi intatti.');
    return;
  }
  if(typeof learnPersonalDict==='function')
    learnPersonalDict($('pen-transcript').value);
  const result=applyPenConfirm(field,$('pen-transcript').value,mode);
  if(!result.ok){ penMsg(result.error); return; }
  closePen(false,{focusField:true});
  announce('Testo inserito nel campo '+label
    +'. Se la finestrella ha un pulsante Salva, toccalo per scrivere sulla scheda.');
}
function useSamsungPen(){
  if(!penState) return;
  const field=penState.field,label=penState.label;
  closePen(false,{focusField:true});
  showToast('Campo '+label+' attivo: scrivi dentro il campo con la scrittura del sistema, se il tuo tablet la offre.');
}
function closePen(fromPopstate=false,opts={}){
  if(!penState) return;
  const state=penState; penState=null;
  clearTimeout(state.predictTimer);
  if(state.resizeHandler) window.removeEventListener('resize',state.resizeHandler);
  $('pen-backdrop').hidden=true;
  $('pen-dialog').innerHTML='';
  penSetInert(false);
  if(!fromPopstate){
    penSuppressPop=true;
    try{ history.back(); }catch(e){ penSuppressPop=false; }
  }
  const target=opts.focusField?state.field:state.btn;
  if(target&&target.focus&&(!document.contains||document.contains(target))){
    target.focus({preventScroll:true});
    if(opts.focusField&&target.setSelectionRange){
      try{ const n=String(target.value||'').length;
        target.setSelectionRange(n,n); }catch(e){}
    }
  }
}
if(document.addEventListener) document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='pen'&&document.body&&document.body.classList)
    document.body.classList.add('pen-seen');
},true);

function renderSheet(id, keepScroll=false){
  const c = C();
  const box = $('bottom-sheet'), content = $('sheet-content');
  const aeBefore=document.activeElement;
  const focusSig=(aeBefore&&content.contains&&content.contains(aeBefore))
    ? focusSignature(aeBefore) : null;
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
  const SUGGEST={speed:['7,5 m','9 m','10,5 m','12 m'],
    size:['Minuscola','Piccola','Media','Grande','Enorme','Mastodontica'],
    alignment:['Legale buono','Neutrale buono','Caotico buono','Legale neutrale',
      'Neutrale','Caotico neutrale','Legale malvagio','Neutrale malvagio','Caotico malvagio']};
  const simpleText = (t, field, multiline=false) =>
    title(t, c[field]||'—') + (EXPLAIN[field]?info(EXPLAIN[field]):'')
    + undoButton() + textEdit(t, field, c[field], multiline, SUGGEST[field]);

  if(id === 'nome'){
    const dup=c.name&&state.characters.some((x,i)=>i!==state.active
      &&String(x.name||'').trim().toLowerCase()===c.name.trim().toLowerCase());
    html = simpleText('Nome del personaggio','name')
      + (dup?info('Un altro personaggio ha lo stesso nome: in elenco li distingui da classe e livello. Va bene cosi\' se e\' voluto.'):'')
      + (!c.name?info('Nome vuoto: in elenco comparira\' come «Senza nome».'):'');
  }
  else if(id === 'background') html = simpleText('Background','background');
  else if(id === 'classe') html = simpleText('Classe','clazz')
    + info('La classe e\' un testo libero: Dadi Vita, slot e privilegi si impostano nelle loro voci, la scheda non inventa tabelle di classe.');
  else if(id === 'specie') html = simpleText('Specie','species');
  else if(id === 'sottoclasse') html = simpleText('Sottoclasse','subclass')
    + (c.level<3&&c.subclass?info('Nota gentile: la sottoclasse si sceglie al 3° livello; puoi lasciarla scritta come promemoria.')
       :c.level>=3&&!c.subclass?info('Dal 3° livello la sottoclasse e\' attiva: scrivila qui quando la scegli.'):'');
  else if(id === 'velocita') html = simpleText('Velocità','speed')
    + info('Testo libero (es. 9 m): esaurimento e condizioni la modificano al tavolo, il valore scritto resta la base.');
  else if(id === 'taglia') html = simpleText('Taglia','size');
  else if(id === 'livello'){
    const ready=levelForXp(c.xp), next=c.level<20?XP_THRESHOLDS[c.level]:null;
    const pv=sheetState.levelPreviewTarget
      ? levelPreview(c,sheetState.levelPreviewTarget) : null;
    html = title('Livello e PE', `${c.clazz||'Classe da definire'} di livello ${c.level}`)
      + stepper('Livello (correzione a mano)', c.level, 'step', 'level')
      + info('Lo stepper corregge il livello subito; per salire con calma usa l\'anteprima qui sotto: mostra prima cosa cambia e non tocca i valori forzati a mano.')
      + `<label class="field" for="xp-input">Punti esperienza totali</label>
         <div class="row"><input type="number" inputmode="numeric" enterkeyhint="done" id="xp-input" value="${c.xp}" min="0" style="flex:1">
         <button class="act" data-action="xp-save">Salva PE</button></div>
         <label class="field" for="xp-add-input">PE guadagnati da aggiungere</label>
         <div class="row"><input type="number" inputmode="numeric" enterkeyhint="done" id="xp-add-input" value="" min="0" placeholder="Es. 450" style="flex:1">
         <button class="ghost" data-action="xp-add">Aggiungi PE</button></div>`
      + (sheetState.xpMsg?info(sheetState.xpMsg):'')
      + info(next==null?'Livello massimo (20°): soglia finale 355.000 PE.'
          :`Prossimo livello (${c.level+1}°) a ${next.toLocaleString('it-IT')} PE`
           +(c.xp>=next?': soglia raggiunta, puoi salire di livello.'
             :`: mancano ${(next-c.xp).toLocaleString('it-IT')} PE.`)
           +(ready<c.level?' I PE sono sotto la soglia del livello attuale: normale con avanzamento a pietre miliari, il livello non scende da solo.':''))
      + info(`Bonus di competenza attuale: ${signed(c.profBonus)}`
          +(c.profBonus===profForLevel(c.level)?' (dal livello).'
            :` (forzato a mano: dal livello sarebbe ${signed(profForLevel(c.level))}, la salita non lo tocca).`))
      + undoButton()
      + (c.level<20&&!pv
          ? `<div class="row"><button class="act" data-action="level-preview" data-arg="${Math.max(c.level+1,ready)}">Sali al livello ${Math.max(c.level+1,ready)}: anteprima</button></div>`:'')
      + (pv?`<h3>Anteprima: livello ${pv.from} → ${pv.to}</h3>`
          + info(`Bonus di competenza: ${signed(pv.profFrom)} → ${signed(pv.profTracked?pv.profTo:pv.profFrom)}`
              +(pv.profTracked?'.':' (valore manuale conservato).'))
          + info(`Dadi Vita massimi: ${pv.diceFrom} → ${pv.diceTracked?pv.diceTo:pv.diceFrom}`
              +(pv.diceTracked?' (uno per livello).':' (valore manuale conservato: correggilo in Dadi Vita se serve).'))
          + `<div class="row"><span class="grow">PF massimi suggeriti: +${pv.hpGain} (${pv.hpPerLevel} a livello: valore fisso d${c.hitDie} + Costituzione ${signed(D.mod(c,2))})</span>
             <button class="ghost" data-action="level-apply-hp" aria-pressed="${sheetState.levelApplyHp!==false}">${sheetState.levelApplyHp!==false?'Applico ◆':'Non applico ◇'}</button></div>`
          + info('Il suggerimento usa il valore fisso invece del tiro: se preferisci tirare il Dado Vita, disattivalo e aggiorna i PF massimi a mano. Anche i PF correnti salgono della stessa quantita\' se lo applichi.')
          + (pv.subclassDue?info('Al 3° livello si sceglie la sottoclasse: scrivila nella sua voce.'):'')
          + (pv.asiDue?info('Questo passaggio include un livello da aumento di caratteristica o talento (se la classe lo prevede): aggiorna punteggi o talenti.'):'')
          + info(`Da aggiornare a mano secondo classe e sottoclasse: privilegi, slot incantesimo (ora totali ${c.slotsTotal.join('/')}), incantesimi preparati, maestrie. La scheda non ha le tabelle di classe e non le inventa.`)
          + `<div class="row"><button class="act" data-action="level-confirm">Conferma salita al ${pv.to}°</button>
             <button class="ghost" data-action="level-preview-cancel">Annulla anteprima</button></div>`:'');
  }
  else if(id === 'ca'){
    html = title('Classe Armatura', `CA ${c.armorClass}${c.shield?' · scudo impugnato':''}`)
      + info('Un attacco colpisce se il totale è pari o superiore alla CA.')
      + info(`Riferimento senza armatura: 10 + Destrezza ${signed(D.mod(c,1))} = ${10+D.mod(c,1)}. Il valore sulla scheda e\' quello che conta (armatura, magie, oggetti): modificalo qui, resta tuo.`)
      + (c.shield?info('Scudo impugnato: il +2 dello scudo e\' gia\' incluso nella CA scritta; togliendo lo scudo qui sotto la CA scende di 2.'):'')
      + undoButton()
      + stepper('Classe Armatura', c.armorClass, 'step', 'armorClass')
      + `<div class="row"><span class="grow">Scudo impugnato</span>
         <button class="ghost" data-action="toggle-shield" aria-pressed="${c.shield}" aria-label="Scudo impugnato">${c.shield?'Sì ◆':'No ◇'}</button></div>`;
  }
  else if(id === 'pf'){
    const conds = (c.conditions||[]).join(', ');
    html = title('Punti Ferita', `${c.hpCurrent} / ${c.hpMax}` + (c.hpTemp?` · +${c.hpTemp} temporanei`:'')
        + (conds?` · ${conds}`:'') + (c.exhaustion?` · esaurimento ${c.exhaustion}`:''))
      + `<label class="field" for="hp-amount">Quantità</label>
         <input type="number" inputmode="numeric" enterkeyhint="done" id="hp-amount" value="${sheetState.hpAmount ?? 1}" min="0">
         <div class="quick-amounts" role="group" aria-label="Quantità rapide">${[1,5,10,20].map(n=>`<button class="ghost" data-action="hp-amount" data-arg="${n}" aria-pressed="${(sheetState.hpAmount??1)===n}" aria-label="Quantità ${n} PF">${n}</button>`).join('')}</div>
         <div class="row">
           <button class="act" data-action="hp" data-arg="damage">Danni</button>
           <button class="act green" data-action="hp" data-arg="heal">Cura</button>
           <button class="ghost" data-action="hp" data-arg="temp">PF temporanei</button>
         </div>`
      + (sheetState.hpMsg ? info(sheetState.hpMsg) : '')
      + undoButton()
      + (sheetState.concCheck ? `<h3>Concentrazione a rischio</h3>`
          + info(`Hai subito danni mentre concentravi su ${sheetState.concCheck.spell}: tiro salvezza su Costituzione CD ${sheetState.concCheck.dc} (metà dei danni, minimo 10) per mantenerla.`)
          + `<div class="row">
               <button class="act" data-action="conc-roll" data-adv="0">Tira TS Costituzione ${signed(D.save(c,2)-D.exhPenalty(c))}</button>
               <button class="ghost" data-action="conc-roll" data-adv="1">Vantaggio</button>
               <button class="ghost" data-action="conc-roll" data-adv="-1">Svantaggio</button>
             </div>
             <div class="row">
               <input type="number" inputmode="numeric" enterkeyhint="done" id="conc-physical" min="1" max="20" placeholder="Dado fisico (1-20)" aria-label="Dado fisico per la concentrazione, da 1 a 20" style="flex:1">
               <button class="ghost" data-action="conc-physical">Usa</button>
             </div>` : '')
      + (c.concentration ? `<div class="row"><strong class="grow" style="color:#9b2226">Concentrazione: ${esc(c.concentration)}</strong>
           <button class="link" data-action="concentration-stop">Interrompi</button></div>` : '')
      + (c.hpCurrent>c.hpMax?info(`Attenzione gentile: PF correnti (${c.hpCurrent}) sopra i massimi (${c.hpMax}). I dati restano come li hai scritti: correggi con gli stepper se e\' un errore.`):'')
      + stepper('PF correnti', c.hpCurrent, 'step', 'hpCurrent')
      + stepper('PF massimi', c.hpMax, 'step', 'hpMax')
      + stepper('PF temporanei', c.hpTemp, 'step', 'hpTemp')
      + info('I PF temporanei assorbono i danni per primi e non si sommano: resta il valore più alto. A 0 PF la concentrazione termina.')
      + `<div class="row">
           <button class="ghost" data-action="open" data-arg="dadi-vita">Riposo breve (Dadi Vita)</button>
           <button class="ghost" data-action="long-rest">Riposo lungo completo</button>
         </div>`
      + (c.hpCurrent===0 ? info('Sei a 0 PF: tocca i tiri salvezza contro morte in alto a destra della scheda. Altri danni a 0 PF contano come un fallimento.') : '')
      + conditionsHtml(c);
  }
  else if(id === 'dadi-vita'){
    html = title('Dadi Vita', `Spesi ${c.hitDiceSpent} di ${c.hitDiceMax} · dado d${c.hitDie}`)
      + info(`Durante un riposo breve puoi spendere Dadi Vita per recuperare PF: tira il dado e aggiungi il modificatore di Costituzione (${signed(D.mod(c,2))}).`)
      + `<div class="row"><button class="act" data-action="hit-die" ${c.hitDiceSpent>=c.hitDiceMax?'disabled':''}>Spendi un Dado Vita e curati</button></div>`
      + (sheetState.lastRoll ? info(`Recuperati ${sheetState.lastRoll.total} PF (${sheetState.lastRoll.detail}).`) : '')
      + stepper('Dadi spesi', c.hitDiceSpent, 'step', 'hitDiceSpent')
      + stepper('Dadi massimi', c.hitDiceMax, 'step', 'hitDiceMax')
      + (c.hitDiceSpent>c.hitDiceMax?info(`Attenzione gentile: Dadi spesi (${c.hitDiceSpent}) oltre i massimi (${c.hitDiceMax}). Dati conservati: correggi con gli stepper se e\' un errore.`):'')
      + (c.hitDiceMax!==c.level?info(`Dadi massimi forzati a mano (${c.hitDiceMax} invece di ${c.level} dal livello): la salita di livello li conserva, utile in multiclasse.`):'')
      + `<h3>Tipo di Dado Vita</h3><div class="row">${[6,8,10,12].map(d=>
          `<button class="${c.hitDie===d?'act':'ghost'}" data-action="hit-die-type" data-arg="${d}" aria-pressed="${c.hitDie===d}" aria-label="Dado Vita d${d}">d${d}</button>`).join('')}</div>`
      + info(`Valore fisso alla salita di livello: ${fixedHitDieValue(c)} PF (meta\' d${c.hitDie} +1, piu\' Costituzione ${signed(D.mod(c,2))}). Cambiare dado non ricalcola i PF gia\' scritti.`)
      + undoButton()
      + info('Riposo breve: almeno 1 ora di attività leggera. Spendi i Dadi Vita uno alla volta qui sopra; alcuni privilegi si ricaricano.')
      + `<div class="row"><button class="ghost" data-action="long-rest">Riposo lungo completo (PF, slot, metà Dadi Vita)</button></div>`;
  }
  else if(id === 'morte'){
    html = title('Tiri salvezza contro morte', `Successi ${c.deathSuccess}/3 · Fallimenti ${c.deathFail}/3`)
      + info('A 0 PF, all\'inizio del turno tira un d20 (solo penalità da esaurimento, se presente): 10+ è un successo, sotto è un fallimento. 20 naturale: torni a 1 PF. 1 naturale: due fallimenti.')
      + `<div class="row"><button class="act" data-action="death-roll">Tira il tiro contro morte</button></div>`
      + (c.deathSuccess>=3 ? info('Stabilizzato: non tiri più, resti a 0 PF finché non recuperi PF.') : '')
      + (c.deathFail>=3 ? info('Tre fallimenti: il personaggio muore, salvo interventi del master o magie di resurrezione.') : '')
      + (sheetState.lastRoll ? info(`Uscito ${sheetState.lastRoll.total}.`) : '')
      + (sheetState.deathMsg ? info(sheetState.deathMsg) : '')
      + stepper('Successi', c.deathSuccess, 'step', 'deathSuccess')
      + stepper('Fallimenti', c.deathFail, 'step', 'deathFail')
      + undoButton()
      + `<button class="link" data-action="death-reset">Azzera</button>`;
  }
  else if(id === 'bonus-competenza'){
    html = title('Bonus di competenza', signed(c.profBonus))
      + info('Si aggiunge a prove, tiri salvezza, attacchi e CD in cui sei competente. Cresce con il livello: +2 ai livelli 1-4, +3 ai 5-8, +4 ai 9-12, +5 ai 13-16, +6 ai 17-20.')
      + info(c.profBonus===profForLevel(c.level)
          ?`Valore dal livello ${c.level}: si aggiorna da solo alla salita di livello.`
          :`Valore forzato a mano: dal livello ${c.level} sarebbe ${signed(profForLevel(c.level))}. La salita di livello lo conserva.`)
      + undoButton()
      + stepper('Bonus', c.profBonus, 'step', 'profBonus')
      + (c.profBonus!==profForLevel(c.level)
          ?`<div class="row"><button class="ghost" data-action="prof-auto">Ripristina dal livello (${signed(profForLevel(c.level))})</button></div>`:'');
  }
  else if(id === 'iniziativa'){
    html = title('Iniziativa', signed(D.initiative(c)))
      + info(`Modificatore di Destrezza ${signed(D.mod(c,1))}${c.initiativeOverride!=null?' · valore forzato a mano':''}.`)
      + rollButtons('Iniziativa', D.initiative(c))
      + ((c.conditions||[]).length ? info('Condizioni attive: '+c.conditions.join(', ')+'.') : '')
      + (c.concentration ? `<div class="row"><strong class="grow" style="color:#9b2226">Concentrazione: ${esc(c.concentration)}</strong><button class="link" data-action="concentration-stop">Interrompi</button></div>` : '')
      + (c.hpCurrent===0 ? `<div class="row"><button class="act" data-action="open" data-arg="morte">A 0 PF: tiro contro morte</button></div>` : '')
      + (c.inspiration ? info('Ispirazione eroica disponibile ★: dopo un d20 puoi ritirarlo dal pannello del tiro.') : '')
      + undoButton()
      + stepper('Valore forzato', c.initiativeOverride ?? D.mod(c,1), 'step', 'initiativeOverride')
      + `<button class="link" data-action="initiative-auto">Torna al calcolo automatico</button>`;
  }
  else if(id === 'percezione-passiva'){
    html = title('Percezione passiva', String(D.passive(c)))
      + info(`10 + bonus di Percezione (${signed(D.skill(c,'Percezione'))} = Saggezza ${signed(D.mod(c,4))}`
          +(c.skillExpertise.includes('Percezione')?` + competenza doppia ${signed(c.profBonus*2)}`
            :c.skillProf.includes('Percezione')?` + competenza ${signed(c.profBonus)}`:' · senza competenza')
          +`). Si aggiorna da sola con Saggezza, competenza, maestria e bonus di competenza. Il master la usa per notare minacce e dettagli senza tirare.`)
      + rollButtons('Percezione', D.skill(c,'Percezione'));
  }
  else if(/^caratteristica-\d+$/.test(id)){
    const idx = +id.split('-')[1];
    html = title(ABILITIES[idx], `Punteggio ${c.scores[idx]} · modificatore ${signed(D.mod(c,idx))}`)
      + undoButton()
      + stepper('Punteggio', c.scores[idx], 'step-score', idx)
      + info(`Prova di ${ABILITIES[idx]}: d20 ${signed(D.mod(c,idx))}. Cambiando il punteggio si aggiornano da soli modificatore, tiro salvezza, abilita\' collegate`
          +(idx===1?', iniziativa (se automatica) e riferimento CA senza armatura'
            :idx===2?', valore fisso dei PF alla salita di livello':'')
          +(c.spellAbility===idx?', CD e attacco incantesimi':'')+'.')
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
      + undoButton()
      + `<button class="ghost" data-action="toggle-save-prof" data-arg="${idx}" aria-pressed="${c.saveProf.includes(idx)}">${c.saveProf.includes(idx)?'Competente ● (tocca per togliere)':'Non competente ○ (tocca per aggiungere)'}</button>`;
  }
  else if(id.startsWith('abilita-')){
    const skill = id.slice('abilita-'.length);
    const ability = SKILLS.find(s=>s[0]===skill)[1];
    html = title(skill, `${ABILITIES[ability]} · ${signed(D.skill(c,skill))}`)
      + info(`Modificatore ${signed(D.mod(c,ability))}` + (c.skillExpertise.includes(skill)
          ? ` + competenza doppia ${signed(c.profBonus*2)}.`
          : c.skillProf.includes(skill) ? ` + competenza ${signed(c.profBonus)}.` : ' · non competente.'))
      + rollButtons(skill, D.skill(c,skill))
      + undoButton()
      + (skill==='Percezione'?info(`Percezione passiva attuale: ${D.passive(c)} (10 + bonus qui sopra).`):'')
      + `<div class="row">
           <button class="ghost" data-action="toggle-skill-prof" data-arg="${esc(skill)}" aria-pressed="${c.skillProf.includes(skill)}">${c.skillProf.includes(skill)?'Competente ●':'Competenza ○'}</button>
           <button class="ghost" data-action="toggle-skill-exp" data-arg="${esc(skill)}" aria-pressed="${c.skillExpertise.includes(skill)}">${c.skillExpertise.includes(skill)?'Maestria ●':'Maestria ○'}</button>
         </div>`;
  }
  else if(id === 'ispirazione'){
    html = title('Ispirazione eroica', c.inspiration?'Disponibile ★':'Non disponibile ☆')
      + info('Puoi spenderla per ritirare un d20 (prova, attacco o tiro salvezza) e usare il nuovo risultato.')
      + undoButton() + `<button class="act" data-action="toggle-inspiration" aria-pressed="${c.inspiration}">${c.inspiration?'Spendi l\'ispirazione':'Guadagna l\'ispirazione'}</button>`
      + (c.inspiration ? info('Usala dopo un tiro d20 che non ti convince: ritiri e tieni il nuovo risultato, poi segna qui che l\'hai spesa.') : '');
  }
  else if(id === 'addestramento') html = title('Addestramento e competenza nell\'equipaggiamento')
    + info('I rombi sulla scheda si accendono da soli se nel testo compaiono armature leggere, medie, pesanti o scudi. Le righe con «strumenti» vanno nella sezione Strumenti, le altre in Armi.')
    + undoButton() + textEdit('Armature, armi e strumenti','training',c.training,true);
  else if(id.startsWith('arma-')) html = weaponSheet(+id.split('-')[1]);
  else if(id === 'privilegi') html = title('Privilegi di classe') + info('Privilegi ottenuti con i livelli di classe. Sulla scheda il testo si dispone nelle due colonne stampate.') + undoButton() + textEdit('Privilegi','classFeatures',c.classFeatures,true);
  else if(id === 'tratti-specie') html = title('Tratti della specie') + info('Tratti speciali della specie: sensi, resistenze, incantesimi innati e simili.') + undoButton() + textEdit('Tratti','speciesTraits',c.speciesTraits,true);
  else if(id === 'talenti') html = title('Talenti') + info('Talento di origine dal background e talenti generali scelti con gli aumenti di caratteristica.') + undoButton() + textEdit('Talenti','feats',c.feats,true);
  else if(id === 'caratteristica-incantatore'){
    const firstRow=c.spellRows.findIndex(r=>r.name);
    const freeRow=c.spellRows.findIndex(r=>!r.name);
    html = title('Caratteristica da incantatore', ABILITIES[c.spellAbility])
      + info('Modificatore '+signed(D.spellMod(c))+' · CD tiro salvezza '+D.spellDc(c)
          +' · bonus di attacco '+signed(D.spellAttack(c))+'. '+preparedSummary(c).text+'.'
          +' Slot liberi per livello: '+c.slotsTotal.map((t,i)=>(t-c.slotsSpent[i])+'/'+t).join(' · ')+'.'
          +(c.concentration?' Concentrazione attiva: '+c.concentration+'.':''))
      + `<div class="row spell-links">
          ${firstRow>=0?`<button class="ghost" data-action="open" data-arg="incantesimo-${firstRow}">Incantesimi preparati</button>`:''}
          ${freeRow>=0?`<button class="ghost" data-action="open" data-arg="incantesimo-${freeRow}">Aggiungi incantesimo</button>`:''}
          <button class="ghost" data-action="open" data-arg="slot-1">Slot</button>
          <button class="ghost" data-action="open" data-arg="pf">PF ${c.hpCurrent}/${c.hpMax}</button>
        </div>`
      + undoButton()
      + ABILITIES.map((name,i) =>
          `<div class="row"><span class="grow">${name}</span>${i===c.spellAbility?'<span style="color:#9b2226">●</span>':''}
           <button class="link" data-action="spell-ability" data-arg="${i}" aria-pressed="${i===c.spellAbility}" aria-label="Usa ${name} come caratteristica da incantatore">${i===c.spellAbility?'In uso ●':'Usa'}</button></div>`).join('');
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
      + (c.slotsTotal[lv-1]===0 ? info('Nessuno slot di questo livello: imposta il totale qui sopra secondo la tua classe e il tuo livello.') : '')
      + `<div class="row">
           <button class="act" data-action="use-slot" data-arg="${lv}" ${c.slotsSpent[lv-1]>=c.slotsTotal[lv-1]?'disabled':''}>Usa uno slot</button>
           <button class="ghost" data-action="recover-slots">Recupera tutti gli slot</button>
         </div>`
      + undoButton()
      + (()=>{ const rows=c.spellRows.map((r,i)=>({r,i})).filter(x=>x.r.name&&x.r.level===lv);
          return '<h3>Preparati di livello '+lv+' ('+rows.length+')</h3>'
            +(rows.length?rows.map(x=>`<div class="row"><span class="grow">${esc(x.r.name)}</span>`
              +`<button class="link" data-action="open" data-arg="incantesimo-${x.i}">Apri riga ${x.i+1}</button></div>`).join('')
              :info('Nessun incantesimo preparato di questo livello sulle 30 righe.')); })()
      + `<div class="row spell-links">
          <button class="ghost" data-action="open" data-arg="dadi-vita">Riposo breve (Dadi Vita)</button>
          <button class="ghost" data-action="long-rest">Riposo lungo (recupera slot)</button>
        </div>`
      + info('Gli slot si recuperano con un riposo lungo; alcune classi li recuperano anche con un riposo breve (es. Warlock): in quel caso usa «Recupera tutti gli slot» qui sopra. Un solo slot per turno per lanciare incantesimi con slot. I trucchetti non consumano slot.');
  }
  else if(id.startsWith('incantesimo-')) html = spellRowSheet(+id.split('-')[1]);
  else if(id === 'aspetto') html = title('Aspetto') + info('Come appare il personaggio: tratti, abiti, segni distintivi.') + undoButton() + textEdit('Aspetto','appearance',c.appearance,true);
  else if(id === 'storia') html = title('Storia e tratti caratteriali')
    + info('Passato, legami e tratti caratteriali; l\'allineamento riassume la bussola morale del personaggio.')
    + undoButton() + textEdit('Storia e tratti','story',c.story,true) + textEdit('Allineamento','alignment',c.alignment,false,SUGGEST.alignment);
  else if(id === 'lingue') html = title('Lingue') + info('Lingue conosciute da specie, background e classe.') + undoButton() + textEdit('Lingue','languages',c.languages,true);
  else if(id === 'equipaggiamento') html = title('Equipaggiamento') + info(c.equipment?'Oggetti trasportati. Oggetti magici in sintonia: massimo tre, nella sezione Sintonia.':'Zaino vuoto sulla scheda: scrivi qui armi di riserva, attrezzi, razioni, torce e bottino, una riga per oggetto.') + undoButton() + textEdit('Equipaggiamento','equipment',c.equipment,true);
  else if(id === 'sintonia') html = title('Sintonia con oggetti magici')
    + info('Massimo tre oggetti magici in sintonia contemporaneamente, uno per riga.'
        + (String(c.attunement||'').split('\n').filter(Boolean).length>3 ? ' Attenzione: sulla scheda ci sono più di tre righe, solo le prime tre compaiono.' : ''))
    + undoButton() + textEdit('Oggetti in sintonia','attunement',c.attunement,true);
  else if(id.startsWith('monete-')){
    const names=['MR · monete di rame','MA · monete d\'argento','ME · monete di electrum','MO · monete d\'oro','MP · monete di platino'];
    const i=+id.split('-')[1];
    const totalMr = c.coins[0] + c.coins[1]*10 + c.coins[2]*50 + c.coins[3]*100 + c.coins[4]*1000;
    html = title('Monete', names[i])
      + stepper(names[i].split(' ·')[0], c.coins[i], 'step-coin', i)
      + `<div class="row">
           <button class="ghost" data-action="step-coin" data-arg="${i}" data-delta="-10">−10</button>
           <button class="ghost" data-action="step-coin" data-arg="${i}" data-delta="10">+10</button>
           <button class="ghost" data-action="step-coin" data-arg="${i}" data-delta="100">+100</button>
         </div>`
      + info(`Totale in tasca: ${c.coins.map((n,j)=>n+' '+['MR','MA','ME','MO','MP'][j]).join(' · ')} = ${(totalMr/100).toLocaleString('it-IT',{maximumFractionDigits:2})} MO.`)
      + `<label class="field" for="coin-input">Imposta quantita\' esatta (${names[i].split(' ·')[0]})</label>
         <div class="row"><input type="number" inputmode="numeric" enterkeyhint="done" id="coin-input" value="${c.coins[i]}" min="0" style="flex:1">
         <button class="act" data-action="coin-save" data-arg="${i}">Imposta</button></div>`
      + (sheetState.coinMsg?info(sheetState.coinMsg):'')
      + undoButton()
      + info('Conversioni: 1 MP = 10 MO · 1 MO = 2 ME = 10 MA = 100 MR · 1 ME = 5 MA.');
  }
  else html = title(id) + info('Voce della scheda.');

  content.innerHTML = replicaFor(id) + '<div class="sheet-details">' + html + '</div>';
  const heading=content.querySelector ? content.querySelector('.replica h2') : null;
  if(heading){ heading.id='sheet-title';
    box.setAttribute('aria-labelledby','sheet-title'); box.removeAttribute('aria-label'); }
  else { const h=HOTSPOTS.find(x=>x.id===id);
    box.removeAttribute('aria-labelledby');
    box.setAttribute('aria-label', h?h.label:'Dettaglio voce della scheda'); }
  enhancePenButtons(content);
  box.hidden = false;
  $('sheet-backdrop').hidden = false;
  scroller.scrollTop = scroll;
  drawPanelFrame();
  if(focusSig) restoreFocusSignature(focusSig, content);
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
  const atk = sheetState.lastAttack && sheetState.lastAttack.index===index ? sheetState.lastAttack : null;
  if(atk && atk.raw===20) html += info('★ Colpo critico (20 naturale): colpisce sempre e i dadi del danno si raddoppiano, il modificatore no.');
  if(atk && atk.raw===1) html += info('Fallimento critico (1 naturale): manca sempre, qualunque sia il totale.');
  if(!w.name) html += info('Riga vuota: scrivi nome, bonus di attacco (es. +5) o CD, danno (es. 1d8+3 perforanti) e note (gittata, maestria). Poi potrai tirare attacco e danni da qui.');
  if(w.name&&bonus!=null&&!/^\s*CD\s*\d/i.test(w.bonus)&&/\d+\s*d\s*\d+/i.test(w.damage||'')){
    html += `<h3>Macro attacco</h3><div class="row">
      <button class="ghost" data-action="macro-attack" data-arg="${index}" data-adv="1">Vantaggio</button>
      <button class="act" data-action="macro-attack" data-arg="${index}" data-adv="0">Attacca</button>
      <button class="ghost" data-action="macro-attack" data-arg="${index}" data-adv="-1">Svantaggio</button></div>`
      + info('Un gesto: tiro per colpire e danni insieme (critico con dadi raddoppiati sul 20 naturale; sull\'1 naturale niente danni). Di\' il totale al master: decide lui se colpisce.');
  }
  if(w.damage){
    html += /\d+\s*d\s*\d+/i.test(w.damage)
      ? `<div class="row"><button class="act" data-action="weapon-damage" data-arg="${index}" data-crit="${atk&&atk.raw===20?1:0}">Tira danni${atk&&atk.raw===20?' critici':''} (${esc(w.damage)})</button></div>`
      : info('Danno senza dadi: ' + w.damage);
    if(sheetState.lastDamage)
      html += info(`Danni: ${sheetState.lastDamage.total} (${sheetState.lastDamage.detail}).`);
  }
  html += `<label class="field" for="w-name">Nome</label><input type="text" id="w-name" value="${esc(w.name)}">
    <div class="row">
      <div style="flex:1"><label class="field" for="w-bonus">Bonus att. / CD</label><input type="text" id="w-bonus" value="${esc(w.bonus)}"></div>
      <div style="flex:1.4"><label class="field" for="w-damage">Danno e tipo</label><input type="text" id="w-damage" value="${esc(w.damage)}"></div>
    </div>
    <label class="field" for="w-notes">Note</label><input type="text" id="w-notes" value="${esc(w.notes)}">
    <div class="row"><button class="act" data-action="weapon-save" data-arg="${index}">Salva sulla scheda</button></div>`
    + undoButton();
  return html;
}

/* ============================================================
   Ciclo 5 — incantesimi e ricerca. Solo dati del compendio
   presente (391 incantesimi): classi/scuole/tempi derivano dai
   campi esistenti, il potenziamento si calcola solo quando il
   testo "a livelli superiori" lo dichiara in forma regolare
   (dadi o valore fisso per slot); negli altri casi si mostra
   l'effetto dichiarato senza inventare numeri.
   ============================================================ */
const SPELL_SCHOOLS = ['Abiurazione','Ammaliamento','Divinazione','Evocazione',
  'Illusione','Invocazione','Necromanzia','Trasmutazione'];
const SPELL_CLASSES = ['Bardo','Chierico','Druido','Mago','Paladino','Ranger',
  'Stregone','Warlock'];
function spellTimeCat(sp){
  const t = String(sp.castingTime||'').toLowerCase();
  if(t.includes('reazione')) return 'reazione';
  if(t.includes('azione bonus')) return 'bonus';
  if(t.startsWith('azione')) return 'azione';
  return 'lungo';
}
let SPELL_INDEX=null;
function spellIndex(){
  if(!SPELL_INDEX) SPELL_INDEX=SPELLS.map(sp=>({sp,
    q:norm(sp.name+' '+sp.school+' '+(sp.classes||[]).join(' ')),
    nameQ:norm(sp.name), timeCat:spellTimeCat(sp)}));
  return SPELL_INDEX;
}
function preparedSpellIds(c){
  return new Set(c.spellRows.map(r=>r.spellId).filter(Boolean));
}
function spellCastableNow(c,sp){
  if(sp.level===0 || sp.ritual) return true;
  for(let lv=sp.level;lv<=9;lv++)
    if(c.slotsTotal[lv-1]>c.slotsSpent[lv-1]) return true;
  return false;
}
/* Ricerca: parole in qualsiasi ordine, senza accenti; filtri per
   livello/scuola/classe/tempo/concentrazione/rituale/preparati/
   lanciabili ora; ordinamento nome o livello. */
function spellSearch(c){
  const tokens=norm(sheetState.query||'').trim().split(/\s+/).filter(Boolean);
  const lf=sheetState.levelFilter??-1;
  const prepared=preparedSpellIds(c);
  const out=spellIndex().filter(x=>{
    const sp=x.sp;
    if(lf!==-1 && sp.level!==lf) return false;
    if(sheetState.schoolFilter && sp.school!==sheetState.schoolFilter) return false;
    if(sheetState.classFilter && !(sp.classes||[]).includes(sheetState.classFilter)) return false;
    if(sheetState.timeFilter && x.timeCat!==sheetState.timeFilter) return false;
    if(sheetState.onlyConc && !sp.concentration) return false;
    if(sheetState.onlyRitual && !sp.ritual) return false;
    if(sheetState.onlyPrepared && !prepared.has(sp.id)) return false;
    if(sheetState.onlyCastable && !spellCastableNow(c,sp)) return false;
    return tokens.every(t=>x.q.includes(t));
  }).map(x=>x.sp);
  const byName=(a,b)=>a.name.localeCompare(b.name,'it');
  if(sheetState.spellSort==='level') out.sort((a,b)=>a.level-b.level||byName(a,b));
  else if(sheetState.spellSort==='level-desc') out.sort((a,b)=>b.level-a.level||byName(a,b));
  else out.sort(byName);
  return out;
}
function highlightRules(text){
  return esc(text).replace(
    /(\b\d+d\d+(?:\s*[+-]\s*\d+)?\b|\bCD\s*\d+\b|\b\d+(?:[.,]\d+)?\s*(?:metri|metro)\b|tiro salvezza su \w+|vantaggio|svantaggio)/gi,
    '<mark class="rule-hit">$1</mark>');
}
/* Lettura lunga: paragrafi veri dal testo, ricerca nel testo con
   evidenziazione che non altera la descrizione. */
function spellTextHtml(text){
  const q=norm(sheetState.textQuery||'').trim();
  const paras=String(text||'').split(/\n{2,}|\n/).map(p=>p.trim()).filter(Boolean);
  return paras.map(p=>{
    if(!q) return `<p class="spell-text">${highlightRules(p)}</p>`;
    const np=norm(p); let out='', i=0, at;
    while((at=np.indexOf(q,i))>=0){
      out+=highlightRules(p.slice(i,at))
        +'<mark class="text-hit">'+esc(p.slice(at,at+q.length))+'</mark>';
      i=at+q.length;
    }
    return `<p class="spell-text">${out+highlightRules(p.slice(i))}</p>`;
  }).join('');
}
function updateSpellText(){
  const el=document.getElementById('spell-desc');
  if(!el || !sheetState.currentSpellText) return;
  el.innerHTML=spellTextHtml(sheetState.currentSpellText);
  const q=norm(sheetState.textQuery||'').trim();
  const count=q?norm(sheetState.currentSpellText).split(q).length-1:0;
  const lab=document.getElementById('spell-text-count');
  if(lab) lab.textContent=q?(count?count+' occorrenz'+(count===1?'a':'e'):'nessuna occorrenza'):'';
}
function materialInfo(sp){
  const m=String(sp.components||'').match(/\(([\s\S]*)\)\s*$/);
  if(!m) return null;
  const cost=(m[1].match(/del valore di ([\d.]+) mo/)||[])[1]||'';
  return {text:m[1], cost, consumed:/consuma/.test(m[1])};
}
/* Area: il campo a volte è un frammento troncato dall'estrazione;
   si mostra solo se è una forma completa, il testo integrale
   resta comunque nella descrizione. */
function cleanArea(sp){
  const a=String(sp.area||'').trim();
  if(!a || a.length>70) return '';
  if(!/^(sfera|cubo|cilindro|cono|linea|emanazione|quadrato)/.test(a)) return '';
  if(!/(metri|metro)$/.test(a)) return '';
  return a;
}
const parseDiceExpr = e => {
  const m=String(e).match(/^(\d+)d(\d+)([+-]\d+)?$/);
  return m?{n:+m[1],sides:+m[2],flat:m[3]?+m[3]:0}:null;
};
const diceExprStr = d => d.n+'d'+d.sides+(d.flat?signed(d.flat):'');
/* Dadi effettivi per il lancio: trucchetto potenziato dal livello
   del personaggio (solo i dadi che il testo dichiara crescenti),
   potenziamento con slot superiore (solo pattern regolari del
   testo), modificatore da incantatore nella cura quando la
   descrizione lo prevede accanto ai dadi di guarigione. */
function spellDiceFor(c,sp,slotLv){
  const damage=(sp.damageDice||[]).map(parseDiceExpr).filter(Boolean);
  const healing=(sp.healingDice||[]).map(parseDiceExpr).filter(Boolean);
  const notes=[]; const hl=String(sp.higherLevels||'');
  if(sp.level===0){
    const mult=c.level>=17?4:c.level>=11?3:c.level>=5?2:1;
    if(mult>1){
      const grow=new Set();
      const m=hl.match(/aumentano di (?:un dado|\d+d(\d+))/);
      if(m && m[1]) grow.add(+m[1]);
      if(/aumentano di un dado/.test(hl))
        [...hl.matchAll(/\((\d+)d(\d+) o (\d+)d(\d+)\)/g)]
          .forEach(x=>{grow.add(+x[2]);grow.add(+x[4]);});
      damage.forEach(d=>{ if(grow.has(d.sides)) d.n*=mult; });
      if(grow.size) notes.push('Trucchetto potenziato al livello '+c.level+': dadi ×'+mult+' come dichiarato nel testo.');
    }
  } else if(slotLv && slotLv>sp.level){
    const diff=slotLv-sp.level;
    const seg=(hl.match(/(danni|guarigione)[^.]*?aumenta(?:no)? di ([^.]*?) per ogni slot/i)||[])[2]||'';
    const head=(hl.match(/(danni e la guarigione|danni|guarigione)[^.]*?aumenta(?:no)? di/i)||[])[1]||'';
    const tokens=[...seg.matchAll(/(\d+)d(\d+)/g)];
    const alternatives=/\bo\b|taglia/.test(seg);
    if(tokens.length && !alternatives){
      const targets=head.includes('guarigione')&&head.includes('danni')
        ?[damage,healing]:head.includes('guarigione')?[healing]:[damage];
      tokens.forEach(t=>{
        let applied=false;
        targets.forEach(list=>{
          const d=list.find(x=>x.sides===+t[2] && !x._up);
          if(d){ d.n+=+t[1]*diff; d._up=true; applied=true; }
        });
        if(!applied) notes.push('Potenziamento dichiarato: +'+t[1]+'d'+t[2]+' per slot sopra il '+sp.level+'° (dado non presente tra i tiri rapidi: aggiungilo a mano).');
      });
    }
    const flat=(hl.match(/aumentano di (\d+) per ogni slot/)
      ||hl.match(/aumenta di (\d+) per ogni slot/)
      ||hl.match(/(\d+) punti ferita(?: temporanei)? aggiuntivi per ogni slot/)||[])[1];
    if(flat){
      const extra=+flat*diff;
      if(healing.length){ healing[0].flat+=extra; }
      else notes.push('Potenziamento dichiarato: +'+extra+' ('+flat+' per slot sopra il '+sp.level+'°), da sommare a mano.');
    }
  }
  let healMod=0;
  if(healing.length && /\d+d\d+ più il modificatore di caratteristica da incantatore/.test(sp.description)){
    healMod=D.spellMod(c); healing[0].flat+=healMod;
  }
  damage.concat(healing).forEach(d=>delete d._up);
  return {damage:damage.map(diceExprStr), healing:healing.map(diceExprStr),
          notes, healMod};
}
function preparedSummary(c){
  const rows=c.spellRows.filter(r=>r.name);
  const cantrips=rows.filter(r=>r.level===0).length;
  const byLevel={};
  rows.forEach(r=>{ if(r.level>0) byLevel[r.level]=(byLevel[r.level]||0)+1; });
  const parts=Object.keys(byLevel).sort((a,b)=>a-b)
    .map(lv=>byLevel[lv]+' di '+lv+'°');
  return {total:rows.length, empty:30-rows.length, cantrips,
    text:rows.length+' righe occupate su 30 · '+cantrips+' trucchett'+(cantrips===1?'o':'i')
      +(parts.length?' · '+parts.join(', '):'')
      +' · '+(30-rows.length)+' righe libere'};
}
function spellResultsHtml(index){
  if(!SPELLS.length) return '<p role="status">Caricamento degli incantesimi…</p>';
  const c=C(), all=spellSearch(c);
  const shown=sheetState.spellShown||40;
  const results=all.slice(0,shown);
  if(!results.length)
    return '<p role="status">Nessun incantesimo con questi criteri.</p>'
      +'<div class="row"><button class="ghost" data-action="spell-filters-reset">Azzera ricerca e filtri</button></div>';
  const prepared=preparedSpellIds(c);
  const row=c.spellRows[index];
  return `<div class="search-count" role="status">${all.length} risultat${all.length===1?'o':'i'}`
    +(all.length>results.length?' · primi '+results.length:'')+'</div>'
    + results.map(sp=>{
      const badges=[sp.concentration?'C':'',sp.ritual?'R':'',
        (sp.components||'').includes('M')?'M':''].filter(Boolean).join(' · ');
      return `<div class="spell-result"><div class="grow"><strong>${esc(sp.name)}</strong>`
        +(prepared.has(sp.id)?' <span class="on-sheet">◆ sulla scheda</span>':'')
        +`<div class="meta">${sp.level===0?'Trucchetto':'Livello '+sp.level} · ${esc(sp.school)}`
        +` · ${esc(sp.castingTime.split(',')[0])} · ${esc(sp.range)}`
        +(badges?' · '+badges:'')
        +(sp.classes&&sp.classes.length?'<br>'+esc(sp.classes.join(', ')):'')
        +`</div></div>`
        +`<button class="act" data-action="spell-add" data-arg="${index}" data-spell="${esc(sp.id)}" aria-label="${row&&row.name?'Sostituisci con':'Aggiungi'} ${esc(sp.name)}">${row&&row.name?'Sostituisci':'Aggiungi'}</button></div>`;
    }).join('')
    +(all.length>results.length
      ?`<div class="row"><button class="ghost" data-action="spell-more">Mostra altri (restano ${all.length-results.length})</button></div>`:'');
}
function updateSpellResults(index){
  const el=document.getElementById('spell-results');
  if(!el) return;
  const ae=document.activeElement;
  const sig=(ae&&el.contains&&el.contains(ae))?focusSignature(ae):null;
  el.innerHTML=spellResultsHtml(index);
  if(sig) restoreFocusSignature(sig, el);
  clearTimeout(updateSpellResults.t);
  updateSpellResults.t=setTimeout(()=>{
    const count=el.querySelector?el.querySelector('.search-count'):null;
    announce(count?count.textContent:'Nessun incantesimo trovato');
  },600);
}
function spellFilterControls(index){
  const sel=(id,label,value,options,onchange)=>
    `<div class="spell-filter"><label class="field" for="${id}">${label}</label>`
    +`<select id="${id}" class="cast-slot" onchange="${onchange}">`
    +options.map(([v,t])=>`<option value="${esc(v)}"${String(value)===String(v)?' selected':''}>${esc(t)}</option>`).join('')
    +'</select></div>';
  const upd=`sheetState.spellShown=40;updateSpellResults(${index})`;
  const toggle=(key,label)=>
    `<button class="${sheetState[key]?'act':'ghost'}" data-action="spell-filter-toggle" data-arg="${key}" aria-pressed="${!!sheetState[key]}">${label}${sheetState[key]?' ◆':''}</button>`;
  return '<div class="spell-filters">'
    + sel('spell-school','Scuola',sheetState.schoolFilter||'',
        [['','Tutte le scuole'],...SPELL_SCHOOLS.map(s=>[s,s])],
        `sheetState.schoolFilter=this.value;${upd}`)
    + sel('spell-class','Classe',sheetState.classFilter||'',
        [['','Tutte le classi'],...SPELL_CLASSES.map(s=>[s,s])],
        `sheetState.classFilter=this.value;${upd}`)
    + sel('spell-time','Tempo di lancio',sheetState.timeFilter||'',
        [['','Qualsiasi tempo'],['azione','Azione'],['bonus','Azione bonus'],
         ['reazione','Reazione'],['lungo','1 minuto o più']],
        `sheetState.timeFilter=this.value;${upd}`)
    + sel('spell-sort','Ordine',sheetState.spellSort||'name',
        [['name','Nome A-Z'],['level','Livello crescente'],['level-desc','Livello decrescente']],
        `sheetState.spellSort=this.value;${upd}`)
    + '</div><div class="row spell-toggles" role="group" aria-label="Filtri rapidi">'
    + toggle('onlyConc','Concentrazione') + toggle('onlyRitual','Rituale')
    + toggle('onlyPrepared','Sulla scheda') + toggle('onlyCastable','Lanciabili ora')
    + '</div>';
}
function spellRowSheet(index){
  if(!SPELLS.length){ loadSpells(); const row=C().spellRows[index]; if(row && row.spellId) return title(row.name||'Incantesimo')+info('Caricamento della descrizione completa…'); }
  const c = C(), row = c.spellRows[index], spell = SPELLS_BY_ID[row.spellId];
  if(sheetState.searching || !row.name){
    return title(row.name?'Sostituisci incantesimo':'Aggiungi incantesimo',
        `${SPELLS.length} incantesimi dal Manuale del Giocatore 2024 · riga ${index+1} di 30`)
      + info(preparedSummary(c).text+'. La ricerca ignora gli accenti e accetta parole in qualsiasi ordine (nome, scuola, classe).')
      + `<input type="search" inputmode="search" enterkeyhint="search" autocomplete="off" aria-label="Cerca incantesimo" id="spell-search" placeholder="Cerca per nome, scuola o classe" value="${esc(sheetState.query||'')}"
           oninput="sheetState.query=this.value;sheetState.spellShown=40; clearTimeout(sheetState._searchT); sheetState._searchT=setTimeout(()=>updateSpellResults(${index}),90);">
         <div class="row" id="spell-levels" role="group" aria-label="Filtro livello">${[-1,0,1,2,3,4,5,6,7,8,9].map(lv=>
           `<button class="${(sheetState.levelFilter??-1)===lv?'act':'ghost'}" data-action="spell-level" data-arg="${lv}" aria-pressed="${(sheetState.levelFilter??-1)===lv}" aria-label="Filtro livello: ${lv===-1?'tutti':lv===0?'trucchetti':lv}">${lv===-1?'Tutti':lv===0?'Trucchetti':lv}</button>`).join('')}</div>`
      + spellFilterControls(index)
      + (sheetState.castMsg?info(sheetState.castMsg):'')
      + undoButton()
      + `<div id="spell-results">${spellResultsHtml(index)}</div>`
      + (row.name ? `<button class="link" data-action="spell-back">Torna all'incantesimo</button>` : '');
  }
  let html = title(row.name, spell
    ? `${spell.level===0?'Trucchetto':'Incantesimo di livello '+spell.level} · ${spell.school} · p. ${spell.page} · riga ${index+1} di 30`
    : 'Voce libera · riga '+ (index+1) + ' di 30');
  if(spell){
    const mat=materialInfo(spell);
    const meta=[['Tempo di lancio',spell.castingTime],['Gittata',spell.range],
      ['Componenti',String(spell.components||'').split('(')[0].trim()],
      ['Durata',spell.duration],
      ['Concentrazione',spell.concentration?'Sì ◆':'No'],
      ['Rituale',spell.ritual?'Sì ◆':'No']];
    if(mat) meta.push(['Materiale',mat.text+(mat.consumed?' · consumato ◆':'')]);
    if(spell.savingThrow) meta.push(['Tiro salvezza',`${spell.savingThrow} · CD ${D.spellDc(c)}`]);
    const area=cleanArea(spell);
    if(area) meta.push(['Area',area]);
    if(spell.classes && spell.classes.length)
      meta.push(['Classi',spell.classes.join(', ')]);
    html += '<div class="spell-meta">' + meta.map(([k,v])=>
      `<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('') + '</div>';
    /* Avvisi prima del lancio, non dopo. */
    if(spell.concentration && c.concentration && c.concentration!==spell.name)
      html += info('Attenzione: lanciando questo incantesimo la concentrazione su '+c.concentration+' termina (una sola concentrazione alla volta).');
    if(c.hpCurrent===0)
      html += info('Sei a 0 PF: di norma non puoi lanciare incantesimi finché non recuperi PF.');
    const blocking=(c.conditions||[]).filter(x=>
      ['Inabile','Privo di sensi','Paralizzato','Pietrificato','Stordito'].includes(x));
    if(blocking.length)
      html += info('Condizione attiva: '+blocking.join(', ')+'. Di norma impedisce di lanciare incantesimi: verifica al tavolo prima di consumare lo slot.');
    if(mat && (mat.cost || mat.consumed))
      html += info('Componente materiale'+(mat.cost?' del valore di '+mat.cost+' mo o più':'')
        +(mat.consumed?', che l\'incantesimo consuma':'')+': controlla di averla.');
    let slotLv=null;
    if(spell.level>0){
      const opts=[];
      for(let lv=spell.level;lv<=9;lv++)
        if(c.slotsTotal[lv-1]>c.slotsSpent[lv-1]) opts.push(lv);
      slotLv=opts.includes(sheetState.castSlotLv)?sheetState.castSlotLv:(opts[0]??null);
      html += `<label class="field" for="cast-slot">Slot da usare (totali ${c.slotsTotal.join('/')} · spesi ${c.slotsSpent.join('/')})</label>
        <div class="row"><select id="cast-slot" class="cast-slot" style="flex:1;padding:9px;font:inherit"
          onchange="sheetState.castSlotLv=parseInt(this.value)||null;renderSheet(currentSheet,true)">
          ${opts.length?opts.map(lv=>`<option value="${lv}"${lv===slotLv?' selected':''}>Slot di livello ${lv} · liberi ${c.slotsTotal[lv-1]-c.slotsSpent[lv-1]}${lv>spell.level?' (potenziato)':''}</option>`).join('')
                       :'<option value="">Nessuno slot disponibile</option>'}
        </select></div>`;
      if(slotLv && slotLv>spell.level && spell.higherLevels)
        html += info('Effetto potenziato dichiarato: '+spell.higherLevels
          .replace(/^Utilizzo di uno slot incantesimo di livello superiore\.\s*/,''));
      if(slotLv && slotLv>spell.level && !spell.higherLevels)
        html += info('Questo incantesimo non dichiara effetti aggiuntivi con slot superiori: lo slot più alto viene comunque consumato.');
    }
    html += `<div class="row">
        <button class="act" data-action="spell-cast" data-arg="${index}">${spell.level===0?'Lancia (trucchetto)':'Lancia con slot'}</button>
        ${spell.ritual?`<button class="ghost" data-action="spell-cast-ritual" data-arg="${index}">Rituale (senza slot, +10 min)</button>`:''}
        <button class="ghost" data-action="spell-search-open">Sostituisci</button>
      </div>`
      + (sheetState.castMsg?info(sheetState.castMsg):'');
    if(c.concentration === spell.name){
      html += `<div class="row"><strong class="grow" style="color:#9b2226">Concentrazione attiva su questo incantesimo</strong>
        <button class="link" data-action="concentration-stop">Interrompi</button></div>`;
    }
    const isAttack=/attacco (?:a distanza |da mischia )?con incantesimo/i.test(spell.description);
    if(isAttack)
      html += info(`Attacco con incantesimo: d20 ${signed(D.spellAttack(c))} contro CA. 20 naturale: critico, dadi del danno raddoppiati.`)
        + rollButtons('Attacco '+spell.name, D.spellAttack(c));
    const crit=isAttack && sheetState.lastRoll
      && sheetState.lastRoll.label==='Attacco '+spell.name && sheetState.lastRoll.raw===20;
    const dice=spellDiceFor(c,spell,slotLv);
    dice.notes.forEach(n=>{ html+=info(n); });
    [...new Set(dice.damage)].forEach(expr => {
      html += `<div class="row"><button class="ghost" data-action="spell-dice" data-arg="${esc(expr)}" data-name="${esc(spell.name)}" data-crit="${crit?1:0}">Tira danni ${esc(expr)}${crit?' critici (dadi ×2)':''}${slotLv&&slotLv>spell.level?' (slot '+slotLv+'°)':''}</button></div>`;
    });
    const isTemp=/punti ferita temporanei/i.test(spell.description)
      && !/recupera[^.]*punti ferita(?! temporanei)/i.test(spell.description);
    [...new Set(dice.healing)].forEach(expr => {
      html += `<div class="row"><button class="ghost" data-action="spell-dice" data-arg="${esc(expr)}" data-name="${esc(spell.name)}" data-heal="${isTemp?'temp':'heal'}">Tira ${isTemp?'PF temporanei':'cura'} ${esc(expr)}${dice.healMod?' (modificatore incluso)':''}${slotLv&&slotLv>spell.level?' (slot '+slotLv+'°)':''}</button></div>`;
    });
    if(sheetState.lastDamage && sheetState.lastDamageSpell===spell.id){
      html += info(`Risultato: ${sheetState.lastDamage.total} (${sheetState.lastDamage.detail}).`);
      if(sheetState.lastHealKind)
        html += `<div class="row"><button class="act green" data-action="apply-heal" data-arg="${sheetState.lastHealKind}">Applica ${sheetState.lastHealKind==='temp'?'come PF temporanei':'la cura'} a me (${sheetState.lastDamage.total})</button></div>`;
      else if(sheetState.lastDamageKind==='damage')
        html += `<div class="row"><button class="ghost" data-action="apply-damage">Applica i danni a me (${sheetState.lastDamage.total})</button></div>`;
    }
    html += undoButton();
    const descText=stripHigherLevels(spell);
    sheetState.currentSpellText=descText;
    html += '<h3>Descrizione</h3>';
    if(descText.length>900)
      html += `<div class="row spell-text-search"><input type="search" inputmode="search" autocomplete="off"
          id="spell-text-search" aria-label="Cerca nella descrizione" placeholder="Cerca nella descrizione…"
          value="${esc(sheetState.textQuery||'')}" style="flex:1"
          oninput="sheetState.textQuery=this.value;clearTimeout(sheetState._textT);sheetState._textT=setTimeout(updateSpellText,120)">
        <span id="spell-text-count" class="small" role="status"></span></div>`;
    html += `<div id="spell-desc">${spellTextHtml(descText)}</div>`;
    if(spell.higherLevels)
      html += `<h3>${spell.level===0?'Trucchetto potenziato':'A livelli superiori'}</h3>`
        + spellTextHtml(spell.higherLevels);
    html += `<div class="row spell-links" role="group" aria-label="Voci collegate">
        <button class="ghost" data-action="open" data-arg="caratteristica-incantatore">Incantatore (CD ${D.spellDc(c)} · att. ${signed(D.spellAttack(c))})</button>
        ${spell.level>0?`<button class="ghost" data-action="open" data-arg="slot-${spell.level}">Slot di ${spell.level}°</button>`:''}
        <button class="ghost" data-action="open" data-arg="pf">PF ${c.hpCurrent}/${c.hpMax}</button>
        ${/arma/.test(spell.castingTime)||/attacco con un'arma|attacco con arma/.test(spell.description)
          ?'<button class="ghost" data-action="open" data-arg="arma-0">Armi</button>':''}
      </div>`;
  } else {
    html += info('Voce libera: nome e livello scritti a mano, senza descrizione dal compendio.')
      + `<label class="field" for="row-name">Nome</label><input type="text" id="row-name" value="${esc(row.name)}">
      <div class="row"><button class="act" data-action="row-name-save" data-arg="${index}">Salva nome</button>
      <button class="ghost" data-action="spell-search-open">Cerca nel compendio</button></div>`
      + stepper('Livello', row.level, 'step-row-level', index)
      + undoButton();
  }
  html += `<label class="field" for="row-notes">Note sulla scheda</label>
    <input type="text" id="row-notes" value="${esc(row.notes)}">
    <div class="row"><button class="act" data-action="row-notes-save" data-arg="${index}">Salva note</button>
    <button class="ghost" data-action="row-duplicate" data-arg="${index}">Duplica in riga libera</button></div>
    <div class="row"><button class="ghost" data-action="row-sort">Ordina le 30 righe per livello</button></div>
    <button class="link" data-action="row-clear" data-arg="${index}">Svuota questa riga</button>`;
  return html;
}

/* Azioni finestrelle */
const STEP_LIMITS = {
  level:[1,20], xp:[0,999999], armorClass:[1,40], hpCurrent:[0,999], hpMax:[1,999],
  hpTemp:[0,999], hitDiceSpent:[0,20], hitDiceMax:[0,20], deathSuccess:[0,3],
  deathFail:[0,3], profBonus:[0,10], initiativeOverride:[-10,20], exhaustion:[0,6]
};
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if(!btn) return;
  const action = btn.dataset.action, arg = btn.dataset.arg, delta = parseInt(btn.dataset.delta||'0');
  const c = C();
  switch(action){
    case 'open': openSheet(arg); break;
    case 'undo':
      if(undoState && undoState.active===state.active){
        redoState={label:undoState.label,active:state.active,data:JSON.stringify(C())};
        state.characters[state.active] = sanitizeCharacter(JSON.parse(undoState.data));
        charVersion++;
        undoState = null; sheetState.concCheck = null;
        sheetState.castMsg=''; sheetState.lastDamage=null;
        sheetState.lastHealKind=null; sheetState.lastDamageKind=null;
        sheetState.hpMsg = 'Modifica annullata.'; announce(sheetState.hpMsg);
        save(); renderLabels(); renderSheet(currentSheet, true);
      }
      break;
    case 'redo':
      if(redoState && redoState.active===state.active){
        undoState={label:redoState.label,active:state.active,data:JSON.stringify(C())};
        state.characters[state.active]=sanitizeCharacter(JSON.parse(redoState.data));
        charVersion++; redoState=null; sheetState.concCheck=null;
        sheetState.hpMsg='Modifica ripetuta.'; announce(sheetState.hpMsg);
        save(); renderLabels(); renderSheet(currentSheet,true);
        if(typeof renderHud==='function')renderHud();
      }
      break;
    case 'toggle-condition': {
      const willActivate=!(c.conditions||[]).includes(arg);
      pushUndoOnce('condizioni modificate');
      update(ch => {
      ch.conditions = ch.conditions || [];
      const pos = ch.conditions.indexOf(arg);
      if(pos>=0) ch.conditions.splice(pos,1); else ch.conditions.push(arg);
      if((arg==='Inabile'||arg==='Privo di sensi'||arg==='Paralizzato'||arg==='Pietrificato'||arg==='Stordito')
         && ch.conditions.includes(arg)) ch.concentration = '';
      });
      announce(willActivate?`Condizione attiva: ${arg}`:`Condizione rimossa: ${arg}`);
      break;
    }
    case 'conc-roll':
    case 'conc-physical': {
      const chk = sheetState.concCheck; if(!chk) break;
      let r;
      if(action==='conc-physical'){
        const v = parseInt($('conc-physical').value);
        if(!(v>=1 && v<=20)){
          announce('Dado fisico non valido: scrivi un numero tra 1 e 20.'); break; }
        r = rollD20('Concentrazione su '+chk.spell, D.save(c,2)-D.exhPenalty(c), 0, v);
      } else r = rollD20('Concentrazione su '+chk.spell, D.save(c,2)-D.exhPenalty(c), +btn.dataset.adv);
      logRoll(r); sheetState.lastRoll = r;
      const kept = r.total >= chk.dc;
      sheetState.hpMsg = kept
        ? `Concentrazione mantenuta su ${chk.spell}: ${r.total} contro CD ${chk.dc}.`
        : `Concentrazione persa su ${chk.spell}: ${r.total} contro CD ${chk.dc}.`;
      sheetState.concCheck = null;
      announce(sheetState.hpMsg);
      if(!kept) update(ch => { if(ch.concentration===chk.spell) ch.concentration=''; });
      else renderSheet(currentSheet, true);
      break;
    }
    case 'inspiration-reroll': {
      const meta = sheetState.lastRollMeta; if(!meta || !c.inspiration) break;
      pushUndo('ispirazione spesa');
      const r = rollD20(meta.label, meta.bonus, meta.adv);
      logRoll(r); sheetState.lastRoll = r;
      if(currentSheet && currentSheet.startsWith('arma-'))
        sheetState.lastAttack = {index:+currentSheet.split('-')[1], raw:r.raw};
      update(ch => { ch.inspiration = false; });
      break;
    }
    case 'apply-heal': {
      const amt = sheetState.lastDamage ? sheetState.lastDamage.total : 0;
      if(!(amt>0)){ announce('Risultato non positivo: nessuna cura da applicare.'); break; }
      pushUndo(arg==='temp' ? 'PF temporanei applicati' : 'cura applicata');
      sheetState.lastHealKind = null;
      update(ch => {
        if(arg==='temp') ch.hpTemp = Math.max(ch.hpTemp, amt);
        else { const wasZero = ch.hpCurrent===0;
          ch.hpCurrent = Math.min(ch.hpMax, ch.hpCurrent + amt);
          if(wasZero && ch.hpCurrent>0){ ch.deathSuccess=0; ch.deathFail=0; } }
      });
      break;
    }
    case 'save-text': {
      const el = $('edit-'+arg);
      const cap = ['training','classFeatures','speciesTraits','feats','appearance','story','languages','equipment','attunement'].includes(arg)
        ? TEXT_CAP_LONG : TEXT_CAP_SHORT;
      const val = String(el.value||'').trim();
      if(val !== c[arg]) pushUndo('modifica testo');
      update(ch => { ch[arg] = val.slice(0, cap); });
      if(val.length > cap) showToast('Testo troppo lungo: salvati i primi '+cap+' caratteri.');
      else if(arg==='name'&&!val) showToast('Nome vuoto: in elenco comparira\' come «Senza nome». Annulla disponibile qui sopra.');
      break;
    }
    case 'step': {
      const [min,max] = STEP_LIMITS[arg] || [-999,999999];
      const labels={level:'livello corretto a mano',armorClass:'CA modificata',
        hpMax:'PF massimi modificati',hpCurrent:'PF correnti modificati',
        hitDiceMax:'Dadi Vita massimi modificati',hitDiceSpent:'Dadi Vita spesi modificati',
        profBonus:'bonus di competenza forzato',initiativeOverride:'iniziativa forzata',
        hpTemp:'PF temporanei modificati',deathSuccess:'successi contro morte modificati',
        deathFail:'fallimenti contro morte modificati',exhaustion:'esaurimento modificato'};
      if(labels[arg]) pushUndoOnce(labels[arg]);
      update(ch => {
        if(arg==='level'){
          // Correzione a mano: competenza/Dadi seguono il livello
          // solo se lo seguivano gia'; override manuali intatti.
          applyLevelChange(ch, Math.max(min,Math.min(max,ch.level+delta)), false);
          return;
        }
        const cur = arg==='initiativeOverride' ? (ch.initiativeOverride ?? D.mod(ch,1)) : ch[arg];
        let next = Math.max(min, Math.min(max, cur + delta));
        // Sopra il massimo (dato importato/forzato): un tocco fa un
        // passo, non crolla al massimo in un colpo solo.
        if(arg==='hpCurrent' && cur<=ch.hpMax) next = Math.min(next, ch.hpMax);
        if(arg==='hitDiceSpent' && cur<=ch.hitDiceMax) next = Math.min(next, ch.hitDiceMax);
        ch[arg] = next;
        if(arg==='hpMax') ch.hpCurrent = Math.min(ch.hpCurrent, ch.hpMax);
        if(arg==='hitDiceMax') ch.hitDiceSpent = Math.min(ch.hitDiceSpent, ch.hitDiceMax);
      });
      break;
    }
    case 'level-preview':
      sheetState.levelPreviewTarget=+arg; sheetState.levelApplyHp=true;
      renderSheet(currentSheet,true); break;
    case 'level-preview-cancel':
      sheetState.levelPreviewTarget=null; renderSheet(currentSheet,true);
      announce('Anteprima di salita annullata, nessuna modifica'); break;
    case 'level-apply-hp':
      sheetState.levelApplyHp=sheetState.levelApplyHp===false;
      renderSheet(currentSheet,true); break;
    case 'level-confirm': {
      const target=sheetState.levelPreviewTarget;
      if(!target||target<=c.level) break;
      pushUndo('salita al livello '+target);
      let pv=null;
      update(ch => { pv=applyLevelChange(ch,target,sheetState.levelApplyHp!==false); });
      sheetState.levelPreviewTarget=null;
      sheetState.xpMsg=`Salito al livello ${pv.to}.`
        +(pv.hpGain&&sheetState.levelApplyHp!==false?` PF massimi e correnti +${pv.hpGain}.`:' PF non toccati.')
        +' Ricorda privilegi, slot e incantesimi secondo la classe. Annulla disponibile qui sopra.';
      announce(sheetState.xpMsg);
      renderSheet(currentSheet,true);
      break;
    }
    case 'prof-auto':
      pushUndo('bonus di competenza ripristinato');
      update(ch => { ch.profBonus=profForLevel(ch.level); }); break;
    case 'hit-die-type':
      if([6,8,10,12].includes(+arg)&&c.hitDie!==+arg){
        pushUndoOnce('tipo di Dado Vita cambiato');
        update(ch => { ch.hitDie=+arg; });
      }
      break;
    case 'coin-save': {
      const rawCoin=$('coin-input').value;
      const v=Number(rawCoin);
      if(String(rawCoin).trim()===''||!Number.isFinite(v)||v<0){
        sheetState.coinMsg='Quantita\' non valida: scrivi un numero da 0 in su, monete intatte.';
        announce(sheetState.coinMsg); renderSheet(currentSheet,true); break;
      }
      pushUndoOnce('monete modificate');
      sheetState.coinMsg=null;
      update(ch => { ch.coins[+arg]=Math.min(999999999,Math.round(v)); });
      break;
    }
    case 'step-score': pushUndoOnce('punteggio caratteristica modificato'); update(ch => { ch.scores[+arg] = Math.max(1, Math.min(30, ch.scores[+arg]+delta)); }); break;
    case 'step-slot-total': pushUndoOnce('slot modificati'); update(ch => { const cap=[4,3,3,3,3,2,2,1,1][+arg-1]; ch.slotsTotal[+arg-1] = Math.max(0, Math.min(cap, ch.slotsTotal[+arg-1]+delta)); ch.slotsSpent[+arg-1]=Math.min(ch.slotsSpent[+arg-1], ch.slotsTotal[+arg-1]); }); break;
    case 'step-slot-spent': pushUndoOnce('slot modificati'); update(ch => { ch.slotsSpent[+arg-1] = Math.max(0, Math.min(ch.slotsTotal[+arg-1], ch.slotsSpent[+arg-1]+delta)); }); break;
    case 'step-coin': pushUndoOnce('monete modificate'); update(ch => { ch.coins[+arg] = Math.max(0, Math.min(999999999, ch.coins[+arg]+delta)); }); break;
    case 'step-row-level': pushUndoOnce('livello riga modificato'); update(ch => { ch.spellRows[+arg].level = Math.max(0, Math.min(9, ch.spellRows[+arg].level+delta)); }); break;
    case 'toggle-shield': pushUndoOnce('scudo cambiato'); update(ch => { ch.shield = !ch.shield; ch.armorClass = Math.max(1, Math.min(40, ch.armorClass + (ch.shield?2:-2))); }); break;
    case 'toggle-inspiration': pushUndo(c.inspiration?'ispirazione spesa':'ispirazione guadagnata'); update(ch => { ch.inspiration = !ch.inspiration; }); break;
    case 'toggle-save-prof': pushUndoOnce('competenza tiro salvezza cambiata'); update(ch => {
      const i=+arg, pos=ch.saveProf.indexOf(i);
      if(pos>=0) ch.saveProf.splice(pos,1); else ch.saveProf.push(i);
    }); break;
    case 'toggle-skill-prof': {
      const hadExp=c.skillExpertise.includes(arg);
      pushUndoOnce('competenza abilita\' cambiata');
      update(ch => {
        const pos=ch.skillProf.indexOf(arg);
        if(pos>=0) ch.skillProf.splice(pos,1); else ch.skillProf.push(arg);
        const epos=ch.skillExpertise.indexOf(arg); if(epos>=0) ch.skillExpertise.splice(epos,1);
      });
      if(hadExp&&!C().skillProf.includes(arg))
        sheetState.announceOnce='Competenza rimossa da '+arg+': rimossa anche la maestria, che la richiede. Annulla disponibile.';
      break;
    }
    case 'toggle-skill-exp': pushUndoOnce('maestria abilita\' cambiata'); update(ch => {
      const pos=ch.skillExpertise.indexOf(arg);
      if(pos>=0) ch.skillExpertise.splice(pos,1);
      else { ch.skillExpertise.push(arg); if(!ch.skillProf.includes(arg)) ch.skillProf.push(arg); }
    }); break;
    case 'xp-save':
    case 'xp-add': {
      const raw=$((action==='xp-save'?'xp-input':'xp-add-input')).value;
      const v=Number(raw);
      if(String(raw).trim()===''||!Number.isFinite(v)||v<0){
        sheetState.xpMsg='PE non validi: scrivi un numero da 0 in su. PE attuali intatti ('+c.xp.toLocaleString('it-IT')+').';
        announce(sheetState.xpMsg); renderSheet(currentSheet,true); break;
      }
      pushUndoOnce('PE modificati');
      const total=action==='xp-save'?Math.round(v):c.xp+Math.round(v);
      update(ch => { ch.xp=Math.max(0,Math.min(999999,total)); });
      const ready=levelForXp(C().xp);
      sheetState.xpMsg='PE aggiornati: '+C().xp.toLocaleString('it-IT')+'.'
        +(ready>C().level?' Soglia del livello '+ready+' raggiunta: usa l\'anteprima di salita qui sotto.':'');
      announce(sheetState.xpMsg);
      renderSheet(currentSheet,true);
      break;
    }
    case 'spell-level': sheetState.levelFilter=+arg; sheetState.spellShown=40; renderSheet(currentSheet,true); break;
    case 'spell-filter-toggle':
      sheetState[arg]=!sheetState[arg]; sheetState.spellShown=40;
      renderSheet(currentSheet,true); break;
    case 'spell-filters-reset':
      sheetState.query=''; sheetState.levelFilter=-1; sheetState.schoolFilter='';
      sheetState.classFilter=''; sheetState.timeFilter='';
      sheetState.onlyConc=sheetState.onlyRitual=sheetState.onlyPrepared=sheetState.onlyCastable=false;
      sheetState.spellShown=40; renderSheet(currentSheet,true);
      announce('Ricerca e filtri azzerati'); break;
    case 'spell-more':
      sheetState.spellShown=(sheetState.spellShown||40)+40;
      renderSheet(currentSheet,true); break;
    case 'initiative-auto':
      if(c.initiativeOverride!=null) pushUndo('iniziativa automatica');
      update(ch => { ch.initiativeOverride = null; }); break;
    case 'spell-ability': pushUndoOnce('caratteristica da incantatore cambiata'); update(ch => { ch.spellAbility = +arg; }); break;
    case 'roll': {
      const r = rollD20(btn.dataset.label, +btn.dataset.bonus, +btn.dataset.adv);
      logRoll(r); sheetState.lastRoll = r;
      sheetState.lastRollMeta = {label:btn.dataset.label, bonus:+btn.dataset.bonus, adv:+btn.dataset.adv};
      if(currentSheet && currentSheet.startsWith('arma-'))
        sheetState.lastAttack = {index:+currentSheet.split('-')[1], raw:r.raw};
      renderSheet(currentSheet, true);
      break;
    }
    case 'roll-physical': {
      const v = parseInt($('physical').value);
      if(!(v >= 1 && v <= 20))
        announce('Dado fisico non valido: scrivi un numero tra 1 e 20.');
      else {
        const r = rollD20(btn.dataset.label, +btn.dataset.bonus, 0, v);
        logRoll(r); sheetState.lastRoll = r;
        sheetState.lastRollMeta = {label:btn.dataset.label, bonus:+btn.dataset.bonus, adv:0};
        if(currentSheet && currentSheet.startsWith('arma-'))
          sheetState.lastAttack = {index:+currentSheet.split('-')[1], raw:r.raw};
        renderSheet(currentSheet, true);
      }
      break;
    }
    case 'hp-amount': sheetState.hpAmount=+arg; { const el=$('hp-amount'); if(el){el.value=arg; el.focus({preventScroll:true}); el.select();} } break;
    case 'hp': {
      const amt = Math.max(0, Math.min(99999, parseInt($('hp-amount').value) || 0));
      sheetState.hpAmount = amt;
      if(amt===0){ sheetState.hpMsg='Quantità 0: scrivi quanti PF, poi tocca Danni, Cura o PF temporanei.'; announce(sheetState.hpMsg); renderSheet(currentSheet,true); break; }
      pushUndo(arg==='damage' ? amt+' danni' : arg==='heal' ? 'cura di '+amt : amt+' PF temporanei');
      const concSpell = c.concentration, wasZero = c.hpCurrent===0;
      let msg = '';
      update(ch => {
        if(arg==='damage'){
          let rest = amt;
          const fromTemp = Math.min(ch.hpTemp, rest);
          ch.hpTemp -= fromTemp; rest -= fromTemp;
          const before = ch.hpCurrent;
          ch.hpCurrent = Math.max(0, ch.hpCurrent - rest);
          const excess = rest - before;
          if(wasZero){ ch.deathFail = Math.min(3, ch.deathFail+1);
            msg = 'Danni a 0 PF: conta come un fallimento ai tiri contro morte (due se era un critico: correggi con lo stepper).'; }
          else if(ch.hpCurrent===0 && excess >= ch.hpMax){ ch.deathFail = 3;
            msg = 'Danno massiccio: i danni in eccesso eguagliano i PF massimi, morte istantanea salvo interventi del master.'; }
          else if(ch.hpCurrent===0) msg = 'Sei a 0 PF: privo di sensi, tiri contro morte all\'inizio del turno.';
          if(ch.hpCurrent===0 && ch.concentration){ ch.concentration='';
            msg += ' Concentrazione terminata.'; }
        } else if(arg==='heal'){
          const healed = Math.min(ch.hpMax, ch.hpCurrent + amt) - ch.hpCurrent;
          ch.hpCurrent += healed;
          if(wasZero && ch.hpCurrent>0){ ch.deathSuccess=0; ch.deathFail=0; }
          msg = healed===0 ? 'Già al massimo dei PF: nessuna cura applicata.'
            : `Recuperati ${healed} PF${healed<amt?' (tetto: PF massimi)':''}.`;
        } else {
          const eff = Math.min(amt, 999);
          if(eff <= ch.hpTemp) msg = `Hai già ${ch.hpTemp} PF temporanei: non si sommano, resta il valore più alto.`;
          else { ch.hpTemp = eff; msg = `PF temporanei: ${eff}.`
            + (amt>999?' (tetto della scheda: 999)':''); }
        }
      });
      sheetState.hpMsg = msg;
      if(msg) announce(msg);
      buzz(arg==='damage'?[40,30,40]:25);
      sheetState.concCheck = (arg==='damage' && concSpell && C().hpCurrent>0 && C().concentration===concSpell)
        ? {dc:Math.max(10, Math.floor(amt/2)), spell:concSpell} : null;
      renderSheet(currentSheet, true);
      break;
    }
    case 'long-rest':
      pushUndo('riposo lungo');
      sheetState.concCheck = null;
      sheetState.hpMsg = 'Riposo lungo: PF al massimo, slot recuperati, metà Dadi Vita recuperati, esaurimento −1. Privilegi con ricarica a riposo lungo: segnali a mano.';
      announce(sheetState.hpMsg);
      update(ch => {
        ch.hpCurrent = ch.hpMax; ch.hpTemp = 0; ch.deathSuccess = 0; ch.deathFail = 0;
        ch.slotsSpent = Array(9).fill(0); ch.concentration = '';
        ch.exhaustion = Math.max(0, (ch.exhaustion||0)-1);
        ch.hitDiceSpent = Math.max(0, ch.hitDiceSpent - Math.max(1, Math.floor(ch.hitDiceMax/2)));
      });
      if(typeof vtAOnRest==='function')vtAOnRest('lungo');
      renderSheet(currentSheet, true);
      break;
    case 'hit-die': {
      if(c.hitDiceSpent < c.hitDiceMax){
        pushUndo('Dado Vita speso');
        const r = rollExpression(`1d${c.hitDie}${signed(D.mod(c,2))}`, 'Dado Vita');
        logRoll(r); sheetState.lastRoll = r;
        update(ch => { ch.hitDiceSpent++; ch.hpCurrent = Math.min(ch.hpMax, ch.hpCurrent + Math.max(0,r.total)); if(ch.hpCurrent>0){ch.deathSuccess=0;ch.deathFail=0;} });
      }
      break;
    }
    case 'death-roll': {
      const guard = c.hpCurrent>0
        ? 'I tiri contro morte si fanno solo a 0 PF: ora sei a '+c.hpCurrent+' PF. Gli stepper restano per le correzioni a mano.'
        : c.deathSuccess>=3
        ? 'Stabilizzato (3 successi): niente altri tiri finché non recuperi PF o subisci danni.'
        : c.deathFail>=3
        ? 'Tre fallimenti: il personaggio è morto, salvo interventi del master o magie di resurrezione. Niente altri tiri.'
        : '';
      if(guard){ sheetState.deathMsg=guard; announce(guard);
        renderSheet(currentSheet,true); break; }
      sheetState.deathMsg=null;
      pushUndo('tiro contro morte');
      const r = rollD20('Tiro contro morte', -D.exhPenalty(c));
      logRoll(r); sheetState.lastRoll = r;
      update(ch => {
        if(r.raw === 20){ ch.hpCurrent = 1; ch.deathSuccess = 0; ch.deathFail = 0; }
        else if(r.raw === 1){ ch.deathFail = Math.min(3, ch.deathFail + 2); }
        else if(r.total >= 10){ ch.deathSuccess = Math.min(3, ch.deathSuccess + 1); }
        else { ch.deathFail = Math.min(3, ch.deathFail + 1); }
      });
      break;
    }
    case 'death-reset':
      if(c.deathSuccess||c.deathFail) pushUndo('tiri contro morte azzerati');
      sheetState.deathMsg=null;
      update(ch => { ch.deathSuccess = 0; ch.deathFail = 0; }); break;
    case 'use-slot': pushUndo('slot di livello '+arg+' usato'); update(ch => {
      const lv=+arg;
      if(ch.slotsSpent[lv-1] < ch.slotsTotal[lv-1]) ch.slotsSpent[lv-1]++;
    }); break;
    case 'recover-slots': pushUndo('slot recuperati'); update(ch => { ch.slotsSpent = Array(9).fill(0); }); break;
    case 'macro-attack': {
      const w=c.weapons[+arg];
      const bm=String(w.bonus).match(/[+-]?\d+/);
      if(!bm)break;
      const atk=rollD20('Attacco '+w.name,parseInt(bm[0]),+btn.dataset.adv);
      logRoll(atk); sheetState.lastRoll=atk;
      sheetState.lastRollMeta={label:'Attacco '+w.name,bonus:parseInt(bm[0]),adv:+btn.dataset.adv};
      sheetState.lastAttack={index:+arg,raw:atk.raw};
      if(atk.raw===1){sheetState.lastDamage=null;
        announce('Macro '+w.name+': 1 naturale, manca sempre.');}
      else{
        const dmg=rollExpression(w.damage,'Danni '+w.name,atk.raw===20);
        if(dmg){logRoll(dmg);sheetState.lastDamage=dmg;}
        announce('Macro '+w.name+': colpire '+atk.total
          +(atk.raw===20?' critico':'')+', danni '+(dmg?dmg.total:'—')+'.');
      }
      buzz(atk.raw===20?[30,40,30]:20);
      renderSheet(currentSheet,true);
      break;
    }
    case 'weapon-damage': {
      const w = c.weapons[+arg];
      const r = rollExpression(w.damage, 'Danni '+w.name, btn.dataset.crit==='1');
      if(r){ logRoll(r); sheetState.lastDamage = r; renderSheet(currentSheet, true); }
      break;
    }
    case 'weapon-save': pushUndo('arma modificata'); update(ch => {
      const cut=v=>String(v||'').slice(0,TEXT_CAP_SHORT);
      ch.weapons[+arg] = { name:cut($('w-name').value), bonus:cut($('w-bonus').value),
                           damage:cut($('w-damage').value), notes:cut($('w-notes').value) };
    }); break;
    case 'spell-search-open': sheetState.searching = true; sheetState.query=''; sheetState.spellShown=40; renderSheet(currentSheet); break;
    case 'spell-back': sheetState.searching = false; renderSheet(currentSheet); break;
    case 'spell-add': {
      const spell = SPELLS_BY_ID[btn.dataset.spell];
      if(!spell) break; // compendio non ancora caricato / id stantio
      sheetState.searching = false;
      const replacing=!!c.spellRows[+arg].name;
      const dupRow=c.spellRows.findIndex((r,i)=>i!==+arg && r.spellId===spell.id);
      pushUndo((replacing?'sostituzione con ':'aggiunta di ')+spell.name);
      sheetState.castMsg=dupRow>=0
        ? spell.name+' era già sulla scheda (riga '+(dupRow+1)+'): ora è presente due volte. Annulla disponibile qui sotto.'
        : '';
      sheetState.lastDamage=null; sheetState.lastHealKind=null; sheetState.lastDamageSpell='';
      update(ch => { ch.spellRows[+arg] = {level:spell.level, name:spell.name,
        spellId:spell.id, notes:ch.spellRows[+arg].notes||''}; });
      break;
    }
    case 'row-duplicate': {
      const src=c.spellRows[+arg];
      const free=c.spellRows.findIndex(r=>!r.name);
      if(!src.name) break;
      if(free<0){ sheetState.castMsg='Nessuna riga libera: tutte le 30 righe sono occupate.';
        announce(sheetState.castMsg); renderSheet(currentSheet,true); break; }
      pushUndo('duplica di '+src.name);
      sheetState.castMsg=src.name+' duplicato nella riga '+(free+1)+'.';
      update(ch => { ch.spellRows[free]={...ch.spellRows[+arg]}; });
      announce(sheetState.castMsg);
      break;
    }
    case 'row-sort': {
      pushUndo('righe incantesimi ordinate');
      sheetState.castMsg='Righe ordinate per livello (trucchetti prima, righe libere in fondo). Annulla disponibile.';
      update(ch => {
        ch.spellRows=ch.spellRows.map((r,i)=>({r,i}))
          .sort((a,b)=>((a.r.name?0:1)-(b.r.name?0:1))||a.r.level-b.r.level||a.i-b.i)
          .map(x=>x.r);
      });
      announce(sheetState.castMsg);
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
          announce(sheetState.castMsg);
          renderSheet(currentSheet,true); break;
        }
        sheetState.castMsg=`Lanciato ${spell.name} con uno slot di livello ${lv}. Un solo slot per turno per lanciare incantesimi con slot.`
          + (spell.concentration && c.concentration && c.concentration!==spell.name
             ? ` La concentrazione su ${c.concentration} termina.` : '')
          + (spell.concentration && c.concentration===spell.name
             ? ' Concentrazione rinnovata su questo incantesimo.' : '')
          + (spell.concentration && !c.concentration
             ? ' Ora concentri su '+spell.name+'.' : '');
        pushUndo('lancio di '+spell.name);
        update(ch => { ch.slotsSpent[lv-1]++;
          if(spell.concentration) ch.concentration = spell.name; });
      } else {
        sheetState.castMsg = action==='spell-cast-ritual'
          ? `Lanciato ${spell.name} come rituale: nessuno slot consumato, tempo di lancio +10 minuti.`
          : `Lanciato ${spell.name}.`;
        if(spell.concentration && c.concentration && c.concentration!==spell.name)
          sheetState.castMsg += ` La concentrazione su ${c.concentration} termina.`;
        else if(spell.concentration && c.concentration===spell.name)
          sheetState.castMsg += ' Concentrazione rinnovata su questo incantesimo.';
        else if(spell.concentration)
          sheetState.castMsg += ' Ora concentri su '+spell.name+'.';
        pushUndo('lancio di '+spell.name);
        update(ch => { if(spell.concentration) ch.concentration = spell.name; });
      }
      break;
    }
    case 'concentration-stop':
      if(c.concentration) pushUndo('concentrazione interrotta');
      update(ch => { ch.concentration = ''; }); break;
    case 'spell-dice': {
      const r = rollExpression(arg, `${btn.dataset.name} ${arg}`, btn.dataset.crit==='1');
      if(r){ logRoll(r); sheetState.lastDamage = r;
        sheetState.lastHealKind = btn.dataset.heal || null;
        sheetState.lastDamageKind = btn.dataset.heal ? 'heal' : 'damage';
        const rowNow=c.spellRows[+String(currentSheet||'').split('-')[1]];
        sheetState.lastDamageSpell = rowNow ? rowNow.spellId : '';
        renderSheet(currentSheet, true); }
      break;
    }
    case 'apply-damage': {
      const amt = sheetState.lastDamage ? sheetState.lastDamage.total : 0;
      if(!(amt>0)){ announce('Risultato non positivo: nessun danno da applicare.'); break; }
      pushUndo('danni applicati a me');
      const concSpell=c.concentration;
      let msg='';
      update(ch => {
        const absorbed=Math.min(ch.hpTemp,amt); ch.hpTemp-=absorbed;
        const rest=amt-absorbed;
        ch.hpCurrent=Math.max(0,ch.hpCurrent-rest);
        if(ch.hpCurrent===0 && ch.concentration) ch.concentration='';
        msg='Danni applicati: '+amt+(absorbed?' ('+absorbed+' assorbiti dai PF temporanei)':'')
          +'. PF ora '+ch.hpCurrent+'/'+ch.hpMax+'.';
      });
      sheetState.castMsg=msg; sheetState.lastDamageKind=null;
      sheetState.concCheck=(concSpell && C().hpCurrent>0 && C().concentration===concSpell)
        ? {dc:Math.max(10,Math.floor(amt/2)), spell:concSpell} : null;
      if(sheetState.concCheck)
        sheetState.castMsg+=' Concentrazione a rischio: TS Costituzione CD '
          +sheetState.concCheck.dc+' (controllo nella voce PF).';
      announce(sheetState.castMsg);
      renderSheet(currentSheet,true);
      break;
    }
    case 'row-name-save': pushUndoOnce('nome riga modificato'); update(ch => { ch.spellRows[+arg].name = String($('row-name').value||'').slice(0,TEXT_CAP_SHORT); }); break;
    case 'row-notes-save': pushUndoOnce('note riga modificate'); update(ch => { ch.spellRows[+arg].notes = String($('row-notes').value||'').slice(0,TEXT_CAP_SHORT); }); break;
    case 'row-clear':
      pushUndo('riga svuotata'+(c.spellRows[+arg].name?' ('+c.spellRows[+arg].name+')':''));
      sheetState.searching = true;
      sheetState.lastDamage=null; sheetState.lastHealKind=null;
      update(ch => { ch.spellRows[+arg] = {level:0,name:'',spellId:'',notes:''}; });
      announce('Riga svuotata. Annulla disponibile nella finestrella.');
      break;
  }
  if(sheetState.announceOnce){ announce(sheetState.announceOnce); sheetState.announceOnce=null; }
  else if(/^(step|toggle-|use-slot|recover-|spell-add|spell-cast|apply-heal|apply-damage|row-duplicate|row-sort|concentration-stop|death-reset|initiative-auto|spell-ability)/.test(action)){
    if(sheetState.castMsg&&(action==='spell-cast'||action==='spell-cast-ritual')) announce(sheetState.castMsg);
    else if(action==='spell-add') announce(sheetState.castMsg||'Incantesimo aggiunto alla scheda');
    else if(action==='concentration-stop') announce('Concentrazione interrotta');
    else {
      const fresh=document.querySelector&&currentSheet
        ? [...document.querySelectorAll('#sheet-content [data-action]')].find(x=>
            x.dataset.action===action&&(x.dataset.arg||'')===(arg||'')&&(x.dataset.delta||'')===(btn.dataset.delta||''))
        : null;
      const label=(btn.getAttribute&&btn.getAttribute('aria-label'))||(btn.textContent||'').trim();
      announce(fresh&&fresh.getAttribute('aria-pressed')!=null
        ? `${label}: ${fresh.getAttribute('aria-pressed')==='true'?'attivo':'non attivo'}`
        : label);
    }
  }
});

/* Menu personaggi + registro */
function showDialog(html){
  const wasOpen=!$('dialog-backdrop').hidden;
  if(!wasOpen){
    const ae=document.activeElement;
    if(ae&&ae!==document.body&&!($('dialog').contains&&$('dialog').contains(ae)))
      dialogLastFocus=ae;
    pushOverlayHistory();
    setBackgroundInert(true);
    if(currentSheet) $('bottom-sheet').inert=true;
  }
  $('dialog').innerHTML = html;
  $('dialog').scrollTop = 0;
  enhancePenButtons($('dialog'));
  const heading=$('dialog').querySelector?$('dialog').querySelector('h2'):null;
  if(heading) heading.id='dialog-title';
  $('dialog-backdrop').hidden = false;
  markBackdropOpened('dialog-backdrop');
  if(heading) heading.setAttribute('tabindex','-1');
  (heading||$('dialog')).focus({preventScroll:true});
  $('dialog').scrollTop=0;
  requestAnimationFrame(()=>{ $('dialog').scrollTop=0; });
}
function closeDialog(fromPopstate=false, opts={}){
  if($('dialog-backdrop').hidden) return;
  $('dialog-backdrop').hidden = true;
  // Niente contenuto residuo in un overlay chiuso: un #dialog
  // vuoto ma visibile era la barra bianca che bloccava il tablet.
  $('dialog').innerHTML = '';
  $('bottom-sheet').inert=false;
  if(!opts.keepHistory) releaseOverlayHistory(fromPopstate);
  if(!opts.keepInert&&!currentSheet) setBackgroundInert(false);
  if(!opts.keepFocus&&dialogLastFocus&&document.contains
     &&document.contains(dialogLastFocus)&&dialogLastFocus.focus)
    dialogLastFocus.focus({preventScroll:true});
}
bindBackdropClose('dialog-backdrop', () => closeDialog(), 'dialogo');

bindClick('btn-log', () => {
  showDialog('<h2>Registro dei tiri</h2>' +
    (state.rollLog.length
      ? state.rollLog.map(r =>
          `<div class="log-row"><div class="grow"><strong>${esc(r.label)}</strong>
             <div class="small">${esc(r.detail)}</div></div>
             <span class="total">${r.total}</span></div>`).join('')
      : '<p role="status">Nessun tiro ancora. Tocca una voce della scheda per tirare.</p>') +
    (state.rollLog.length ? '<div class="row"><button class="ghost" id="log-clear">Svuota registro</button></div>' : '') +
    '<div class="row"><button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
  const lc=$('log-clear'); if(lc) lc.onclick=()=>{ state.rollLog=[]; save(true); announce('Registro dei tiri svuotato'); closeDialog(); };
}, 'registro tiri');

let pendingImport=null;
let lastDeleted=null; // ripristino eliminazione: solo questa sessione, dichiarato in menu
function resetTransient(){
  // Annulla e stato pannello appartengono al personaggio precedente:
  // mai applicarli a un altro dopo cambio/duplica/elimina/import.
  undoState=null; redoState=null; sheetState={}; charVersion++;
}
bindClick('btn-menu', () => {
  pendingImport=null;
  const nameCount={};
  state.characters.forEach(ch=>{const k=String(ch.name||'').trim().toLowerCase();
    nameCount[k]=(nameCount[k]||0)+1;});
  showDialog('<h2>Personaggi</h2>' +
    state.characters.map((ch,i) =>
      `<div class="char-row">${ch.portrait?`<img class="char-thumb" src="${ch.portrait}" alt="">`:''}<div class="grow"><strong>${esc(ch.name||'Senza nome')}</strong>${nameCount[String(ch.name||'').trim().toLowerCase()]>1?' <span class="meta">('+(i+1)+' di '+state.characters.length+')</span>':''}
         <div class="meta">${esc([ch.species,ch.clazz].filter(Boolean).join(' ')||'Classe da definire')} ${ch.level}° · PF ${ch.hpCurrent}/${ch.hpMax}${(ch.conditions||[]).length?' · '+esc(ch.conditions.join(', ')):''}</div></div>
         ${i===state.active?'<span style="color:#9b2226" aria-hidden="true">●</span><span class="visually-hidden">(attivo)</span>':''}
         <button class="link" data-menu="open" data-arg="${i}" ${i===state.active?'aria-current="true"':''} aria-label="Apri ${esc(ch.name||'Senza nome')}">Apri</button></div>`).join('') +
    `<div class="row">
       <button class="ghost" data-menu="create">Crea guidato</button>
       <button class="ghost" data-menu="duplicate">Duplica</button>
       <button class="ghost" data-menu="new">Nuovo vuoto</button>
     </div>` +
    (lastDeleted
      ? `<div class="row"><button class="ghost" data-menu="restore-deleted">Annulla eliminazione di ${esc(lastDeleted.char.name||'Senza nome')}</button></div>` : '') +
    (state.characters.length > 1
      ? `<button class="link" data-menu="delete">Elimina personaggio attivo (${esc(C().name||'Senza nome')})</button>` : '') +
    `<div class="row">
       <button class="ghost" data-menu="tools">Strumenti e aggiunte</button>
     </div>
     <div class="row">
       <button class="ghost" data-menu="export">Esporta backup</button>
       <button class="ghost" data-menu="export-one">Esporta solo attivo</button>
       <label class="ghost" style="display:inline-block;padding:9px 14px;border:1.5px solid #8a7a63;border-radius:10px;cursor:pointer">
         Importa backup<input type="file" id="import-file" accept=".json,application/json" hidden>
       </label>
     </div>
     <div id="menu-msg" role="alert"></div>
     <p class="small">Scheda D&amp;D interattiva · web app separata da Compagno 5.5.
     I personaggi si salvano automaticamente in questo browser.
     L'importazione sostituisce quelli attuali: esporta prima un backup se vuoi conservarli.</p>
     <div class="row"><button class="act" onclick="closeDialog(false)">Chiudi</button></div>`);
  const fileInput = $('import-file');
  if(fileInput) fileInput.onchange = () => {
    const file = fileInput.files[0];
    fileInput.value=''; // stesso file riselezionabile dopo un annulla
    if(!file) return;
    const msg=$('menu-msg');
    const fail = text => { if(msg) msg.innerHTML='<p>'+esc(text)+'</p>'; announce(text); };
    if(file.size > 10*1024*1024){
      fail('File troppo grande (oltre 10 MB): non è un backup di questa scheda. Personaggi attuali intatti.');
      return;
    }
    file.text().then(text => {
      let parsed;
      try { parsed = JSON.parse(text); }
      catch(e){ fail('File di backup non valido: non è JSON leggibile. Personaggi attuali intatti.'); return; }
      const repairs=[];
      const clean = sanitizeState(parsed, repairs);
      if(!clean){
        fail('File di backup non valido: nessun personaggio riconosciuto. Personaggi attuali intatti.');
        return;
      }
      pendingImport=clean;
      const summary = repairsSummary(repairs);
      if(msg) msg.innerHTML=`<p>Importare ${clean.characters.length} personaggi? Sostituiranno quelli attuali in questo browser.</p>`
        + (summary ? `<p>Il file verrà corretto così: ${esc(summary)}.</p>` : '')
        + `<div class="row"><button class="act" data-menu="import-confirm">Sostituisci e importa</button>
            <button class="ghost" data-menu="import-cancel">Annulla</button></div>`;
      announce('Backup letto: '+clean.characters.length+' personaggi pronti da importare'
        + (summary ? ', con correzioni: '+summary : ''));
      const confirmBtn=document.querySelector('[data-menu="import-confirm"]');
      if(confirmBtn) confirmBtn.focus({preventScroll:true});
    }).catch(()=>fail('Impossibile leggere il file scelto. Personaggi attuali intatti.'));
  };
}, 'personaggi');
function showCreateDialog(){
  const field=(id,label,value='')=>
    `<label class="field" for="create-${id}">${label}</label>
     <input type="text" id="create-${id}" value="${esc(value)}">`;
  showDialog('<h2>Nuovo personaggio</h2>'
    + '<p class="small">Compila quello che sai: tutto resta modificabile toccando le voci della scheda. '
    + 'PF massimi, Dadi Vita, bonus di competenza e CA senza armatura vengono calcolati e dichiarati; '
    + 'competenze, privilegi, slot ed equipaggiamento li imposti nelle loro voci secondo classe, specie e background.</p>'
    + field('name','Nome') + field('clazz','Classe') + field('species','Specie')
    + field('background','Background') + field('subclass','Sottoclasse (dal 3° livello)')
    + `<div class="row">
         <div style="flex:1"><label class="field" for="create-level">Livello (1-20)</label>
           <input type="number" inputmode="numeric" id="create-level" value="1" min="1" max="20"></div>
         <div style="flex:1"><label class="field" for="create-hitdie">Dado Vita</label>
           <select id="create-hitdie" class="cast-slot" style="width:100%">
             <option value="6">d6</option><option value="8" selected>d8</option>
             <option value="10">d10</option><option value="12">d12</option></select></div>
       </div>
       <h3 style="text-align:center">Punteggi di caratteristica</h3>
       <div class="create-grid">${ABILITIES.map((a,i)=>
         `<div><label class="field" for="create-score-${i}">${a.slice(0,3)}</label>
          <input type="number" inputmode="numeric" id="create-score-${i}" value="10" min="1" max="30"
            aria-label="Punteggio ${a}"></div>`).join('')}</div>
       <div id="create-msg" role="alert"></div>
       <p class="small">Nomi uguali ad altri personaggi sono ammessi: in elenco si distinguono da classe e livello. '
    + 'I PE partono dalla soglia del livello scelto.</p>
       <div class="row"><button class="act" data-menu="create-confirm">Crea personaggio</button>
       <button class="ghost" data-menu="create-back">Torna all'elenco</button></div>`);
}
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-menu]');
  if(!btn) return;
  const action = btn.dataset.menu;
  if(action === 'import-confirm'&&pendingImport){
    state = pendingImport; pendingImport=null; lastDeleted=null; resetTransient();
    const saved = flushSave(true);
    renderLabels();
    announce(saved ? 'Backup importato' : 'Backup importato ma non salvato: spazio del browser pieno. Esporta un backup.');
    closeDialog();
  }
  else if(action === 'import-cancel'){ pendingImport=null;
    const msg=$('menu-msg'); if(msg) msg.innerHTML='';
    announce('Importazione annullata'); }
  else if(action === 'open'){
    const idx = Math.max(0, Math.min(state.characters.length-1, +btn.dataset.arg || 0));
    if(idx !== state.active){ state.active = idx; resetTransient(); }
    save(true); renderLabels();
    announce(`Personaggio attivo: ${C().name||'Senza nome'}`); closeDialog(); }
  else if(action === 'create'){ showCreateDialog(); }
  else if(action === 'create-back'){ const bm=$('btn-menu'); if(bm&&bm.onclick) bm.onclick(); }
  else if(action === 'create-confirm'){
    if(state.characters.length >= MAX_CHARACTERS){
      announce('Massimo '+MAX_CHARACTERS+' personaggi: elimina o esporta un backup prima di aggiungerne altri.'); return; }
    const val=id=>{const el=$('create-'+id);return el?el.value:'';};
    const ch=createCharacter({name:val('name'),clazz:val('clazz'),
      species:val('species'),background:val('background'),subclass:val('subclass'),
      level:val('level'),hitDie:val('hitdie'),
      scores:ABILITIES.map((a,i)=>val('score-'+i))});
    state.characters.push(ch); state.active=state.characters.length-1;
    resetTransient();
    save(true); renderLabels();
    const summary='Personaggio creato: '+(ch.name||'Senza nome')+', livello '+ch.level
      +', PF '+ch.hpMax+', CA '+ch.armorClass+' senza armatura, competenza '+signed(ch.profBonus)
      +'. Ora imposta competenze, privilegi ed equipaggiamento dalle voci della scheda.';
    announce(summary); closeDialog(); showToast(summary);
  }
  else if(action === 'restore-deleted'){
    if(!lastDeleted) return;
    if(state.characters.length >= MAX_CHARACTERS){
      announce('Massimo '+MAX_CHARACTERS+' personaggi: impossibile ripristinare ora.'); return; }
    const idx=Math.min(lastDeleted.index,state.characters.length);
    state.characters.splice(idx,0,lastDeleted.char);
    state.active=idx; const restored=lastDeleted.char; lastDeleted=null;
    resetTransient();
    save(true); renderLabels();
    announce('Personaggio ripristinato: '+(restored.name||'Senza nome')); closeDialog();
  }
  else if(action === 'duplicate'){
    if(state.characters.length >= MAX_CHARACTERS){
      announce('Massimo '+MAX_CHARACTERS+' personaggi: elimina o esporta un backup prima di duplicare.'); return; }
    const copy = sanitizeCharacter(JSON.parse(JSON.stringify(C())));
    copy.name = uniqueName(copy.name, state.characters);
    state.characters.push(copy); state.active = state.characters.length - 1;
    resetTransient();
    save(true); renderLabels(); announce('Personaggio duplicato: '+copy.name); closeDialog();
  }
  else if(action === 'new' || action === 'demo'){
    if(state.characters.length >= MAX_CHARACTERS){
      announce('Massimo '+MAX_CHARACTERS+' personaggi: elimina o esporta un backup prima di aggiungerne altri.'); return; }
    const ch = action === 'demo' ? demoCharacter() : blankCharacter();
    if(action === 'new') ch.name = 'Nuovo personaggio';
    state.characters.push(ch); state.active = state.characters.length - 1;
    resetTransient();
    save(true); renderLabels(); announce('Personaggio attivo: '+ch.name); closeDialog();
  }
  else if(action === 'delete'){
    btn.textContent='Confermi eliminazione di '+(C().name||'Senza nome')
      +' ('+(C().clazz||'classe da definire')+' '+C().level+'°)? Potrai annullarla dal menu in questa sessione.';
    btn.dataset.menu='delete-confirm';
    announce('Tocca di nuovo per eliminare '+(C().name||'Senza nome'));
  }
  else if(action === 'delete-confirm'){
    if(state.characters.length <= 1) return;
    const removed=C().name||'Senza nome';
    lastDeleted={char:state.characters[state.active],index:state.active};
    state.characters.splice(state.active, 1);
    state.active = Math.min(state.active, state.characters.length-1);
    resetTransient();
    save(true); renderLabels();
    announce(`Personaggio eliminato: ${removed}. Annulla disponibile nel menu Personaggi in questa sessione.`);
    closeDialog();
  }
  else if(action === 'export' || action === 'export-one'){
    try {
      const single=action==='export-one';
      const blob = new Blob([JSON.stringify(
        {app:'scheda-interattiva', version:4,
         characters:single?[C()]:state.characters,
         active:single?0:state.active, rollLog:single?[]:state.rollLog,
         settings:state.settings,compFav:state.compFav,compRecent:state.compRecent,
         homebrew:state.homebrew,personalDict:state.personalDict,
         combatRound:state.combatRound,extrasVaiTuttoA:state.extrasVaiTuttoA||{},extrasVaiTuttoB:state.extrasVaiTuttoB||{}}, null, 2)],
        {type:'application/json'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = single
        ? 'scheda-'+(norm(C().name||'personaggio').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'personaggio')+'.json'
        : 'scheda-interattiva-backup.json';
      document.body.appendChild(a); a.click(); a.remove();
      if(!single){state.lastBackupAt=Date.now();save(true);}
      announce(single?'Personaggio attivo esportato':'Backup esportato');
      // Revoca ritardata: subito dopo il click alcuni browser
      // annullano il download.
      setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
    } catch(e){ showToast('Esportazione non riuscita in questo browser.'); }
  }
});

/* Avvio: dati incorporati (file unico) o fetch (cartella web) */
/* Decompressione gzip di riserva in JS puro: DecompressionStream
   manca su browser vecchi (Samsung Internet <13, Chrome <80) e in
   alcune anteprime; senza riserva gli incantesimi sparivano.
   Decoder DEFLATE (RFC 1951) completo: blocchi stored/fissi/
   dinamici. Usato solo se la via nativa non c'e' o fallisce. */
function inflateGzipBytes(input){
  const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
  if(bytes.length<18||bytes[0]!==0x1f||bytes[1]!==0x8b||bytes[2]!==8)
    throw new Error('gzip non valido');
  let p=10; const flg=bytes[3];
  if(flg&4){ const xlen=bytes[p]|(bytes[p+1]<<8); p+=2+xlen; }
  if(flg&8){ while(p<bytes.length&&bytes[p++]){} }
  if(flg&16){ while(p<bytes.length&&bytes[p++]){} }
  if(flg&2) p+=2;
  let bitBuf=0, bitCnt=0;
  const bits=n=>{
    while(bitCnt<n){ bitBuf|=bytes[p++]<<bitCnt; bitCnt+=8; }
    const v=bitBuf&((1<<n)-1); bitBuf>>>=n; bitCnt-=n; return v;
  };
  const LEN_BASE=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  const LEN_EXT=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DIST_BASE=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  const DIST_EXT=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  const CLEN_ORDER=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  function huffman(lengths){
    const max=Math.max(...lengths,0), counts=new Array(max+1).fill(0);
    for(const l of lengths) if(l) counts[l]++;
    const offs=new Array(max+2).fill(0);
    for(let i=1;i<=max;i++) offs[i+1]=offs[i]+counts[i];
    const symbols=new Array(lengths.length);
    lengths.forEach((l,i)=>{ if(l) symbols[offs[l]++]=i; });
    return {counts,symbols,max};
  }
  function decode(h){
    let code=0, first=0, index=0;
    for(let len=1;len<=h.max;len++){
      code|=bits(1);
      const count=h.counts[len]||0;
      if(code-first<count) return h.symbols[index+(code-first)];
      index+=count; first=(first+count)<<1; code<<=1;
    }
    throw new Error('codice deflate non valido');
  }
  const out=[];
  let last=0;
  while(!last){
    last=bits(1); const type=bits(2);
    if(type===0){
      bitBuf=0; bitCnt=0;
      const len=bytes[p]|(bytes[p+1]<<8); p+=4;
      for(let i=0;i<len;i++) out.push(bytes[p++]);
      continue;
    }
    let litLen, dist;
    if(type===1){
      litLen=huffman(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));
      dist=huffman(new Array(32).fill(5));
    } else if(type===2){
      const hlit=bits(5)+257, hdist=bits(5)+1, hclen=bits(4)+4;
      const clen=new Array(19).fill(0);
      for(let i=0;i<hclen;i++) clen[CLEN_ORDER[i]]=bits(3);
      const ch=huffman(clen), lengths=[];
      while(lengths.length<hlit+hdist){
        const sym=decode(ch);
        if(sym<16) lengths.push(sym);
        else if(sym===16){
          const prev=lengths[lengths.length-1], rep=3+bits(2);
          for(let i=0;i<rep;i++) lengths.push(prev);
        } else if(sym===17){
          const rep=3+bits(3); for(let i=0;i<rep;i++) lengths.push(0);
        } else {
          const rep=11+bits(7); for(let i=0;i<rep;i++) lengths.push(0);
        }
      }
      litLen=huffman(lengths.slice(0,hlit));
      dist=huffman(lengths.slice(hlit,hlit+hdist));
    } else throw new Error('tipo blocco deflate non valido');
    for(;;){
      const sym=decode(litLen);
      if(sym<256){ out.push(sym); continue; }
      if(sym===256) break;
      const li=sym-257;
      if(li>=29) throw new Error('lunghezza deflate non valida');
      const length=LEN_BASE[li]+(LEN_EXT[li]?bits(LEN_EXT[li]):0);
      const dsym=decode(dist);
      if(dsym>=30) throw new Error('distanza deflate non valida');
      const distance=DIST_BASE[dsym]+(DIST_EXT[dsym]?bits(DIST_EXT[dsym]):0);
      if(distance>out.length) throw new Error('distanza deflate oltre inizio');
      let from=out.length-distance;
      for(let i=0;i<length;i++) out.push(out[from++]);
    }
  }
  return new Uint8Array(out);
}
function gzipTextFallback(b64){
  const bin=atob(b64), bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  const raw=inflateGzipBytes(bytes);
  if(typeof TextDecoder!=='undefined') return new TextDecoder('utf-8').decode(raw);
  let s=''; for(let i=0;i<raw.length;i+=8192)
    s+=String.fromCharCode(...raw.subarray(i,i+8192));
  return decodeURIComponent(escape(s));
}
let spellsLoading=null;
async function loadSpells(){
  if(SPELLS.length) return;
  if(spellsLoading) return spellsLoading;
  spellsLoading=(async()=>{
  try{
    if(window.EMBEDDED_SPELLS_GZIP){
      let text=null;
      try{
        if(typeof DecompressionStream === 'undefined' ||
           typeof Blob==='undefined' || !Blob.prototype.stream ||
           typeof Response==='undefined')
          throw new Error('DecompressionStream non supportato');
        const bin=atob(window.EMBEDDED_SPELLS_GZIP);
        const bytes=new Uint8Array(bin.length);
        for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
        const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        text=await new Response(stream).text();
      }catch(eNative){
        /* Browser vecchio/anteprima: decompressione JS pura,
           gli incantesimi restano disponibili offline. */
        text=gzipTextFallback(window.EMBEDDED_SPELLS_GZIP);
      }
      SPELLS=JSON.parse(text);
    } else if(window.EMBEDDED_SPELLS) SPELLS=window.EMBEDDED_SPELLS;
    else SPELLS=await fetch('spells.json',{cache:'force-cache'}).then(r=>{
      if(r.ok===false) throw new Error('spells '+r.status); return r.json(); });
    // File unico: incantesimi codificati a array [chiavi, righe...]
    // per peso; qui tornano oggetti identici a spells.json.
    if(Array.isArray(SPELLS) && Array.isArray(SPELLS[0])){
      const keys=SPELLS[0];
      SPELLS=SPELLS.slice(1).map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]])));
    }
    if(!Array.isArray(SPELLS) || !SPELLS.length) throw new Error('incantesimi vuoti');
    SPELL_INDEX=null;
    SPELLS_BY_ID = Object.fromEntries(SPELLS.map(s => [s.id, s]));
    if(page===2){ charVersion++; renderLabels(); } // compaiono tempo/gittata/CRM
    // Indice di ricerca pronto in idle: la prima ricerca non paga
    // la normalizzazione dei 391 incantesimi.
    if(window.requestIdleCallback) requestIdleCallback(()=>spellIndex(),{timeout:3000});
    if(currentSheet && currentSheet.startsWith('incantesimo-') && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) renderSheet(currentSheet,true);
  }catch(e){ SPELLS=[]; showToast('Incantesimi non caricati: controlla la connessione e ricarica la pagina. La scheda resta utilizzabile.'); } finally { spellsLoading=null; } })();
  return spellsLoading;
}
async function init(){
  window.__schedaBootPhase='init';
  if(window.EMBEDDED_HOTSPOTS){
    HOTSPOTS = window.EMBEDDED_HOTSPOTS;
  } else {
    try{ HOTSPOTS = await fetch('hotspots.json',{cache:'force-cache'}).then(r=>{
      if(r.ok===false) throw new Error('hotspots '+r.status); return r.json(); }); }
    catch(e){ showToast('Dati della scheda non caricati: controlla la connessione e ricarica la pagina.'); return; }
    if(!Array.isArray(HOTSPOTS) || !HOTSPOTS.length){
      showToast('Dati della scheda non validi: ricarica la pagina.'); return; }
  }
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
    state.characters[state.active]=c; charVersion++; renderLabels();
  }
  if(params.get('voce')) openSheet(params.get('voce'));
  if(params.get('menu') === '1') $('btn-menu').click();
  if(window.requestIdleCallback) requestIdleCallback(preloadPages,{timeout:2500});
  else setTimeout(preloadPages, 800);
  if(window.requestIdleCallback) requestIdleCallback(loadSpells,{timeout:1800});
  else setTimeout(loadSpells,350);
  try{ if(localStorage.getItem('scheda-hint-seen')) $('hint').style.opacity='0'; }catch(e){}
  setTimeout(()=>{ const h=$('hint'); if(h) h.style.opacity='0'; }, 5000);
  if(loadNotice){ showToast(loadNotice); if(savePending) flushSave(true); }
  /* Scheda interattiva: via la rete di sicurezza di avvio. */
  if(typeof tuttoInit==='function')tuttoInit(params);
  window.__schedaReady=true;
  const bootHelp=document.getElementById('boot-help');
  if(bootHelp) bootHelp.remove();
}
let VOICE_INDEX=null;
function voiceIndex(){
  if(!VOICE_INDEX){
    const ALIAS={pf:'punti ferita danni cura condizioni esaurimento riposo concentrazione',ca:'classe armatura scudo',
      iniziativa:'turno combattimento','dadi-vita':'riposo breve cura',morte:'tiro contro morte stabilizzato',
      ispirazione:'eroica ritira',equipaggiamento:'inventario zaino oggetti',sintonia:'oggetti magici'};
    VOICE_INDEX=HOTSPOTS.map(h=>({h, q:norm(h.label+' '+h.id+' '+(ALIAS[h.id]||'')
      +' '+(h.id.startsWith('slot-')?'slot incantesimo riposo':'')
      +' '+(h.id.startsWith('monete-')?'monete oro argento rame platino electrum':'')
      +' '+(h.id.startsWith('incantesimo-')?'incantesimo trucchetto lancia concentrazione rituale':''))}));
  }
  return VOICE_INDEX;
}
bindClick('btn-search', () => {
  const renderList=q=>{
    const query=norm(q||'').trim();
    const list=voiceIndex().filter(x=>!query||x.q.includes(query)).map(x=>x.h);
    return list.length ? `<div class="search-count">${list.length} voci</div>` + list.map(h=>
      `<button class="ghost voice-result" data-voice="${esc(h.id)}" data-page="${h.page}"><span>${esc(h.label)}</span><small>Pagina ${h.page}</small></button>`).join('')
      : '<p role="status">Nessuna voce trovata.</p>';
  };
  showDialog('<h2>Cerca una voce</h2><input type="search" id="voice-search" inputmode="search" autocomplete="off" placeholder="PF, Furtività, slot, monete…" aria-label="Cerca una voce"><div id="voice-results">'+renderList('')+'</div><div class="row"><button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
  const input=$('voice-search');
  if(!input){ bootWarn('campo #voice-search assente in fase cerca-voce'); return; }
  input.oninput=()=>{ const vr=$('voice-results'); if(vr) vr.innerHTML=renderList(input.value);
    clearTimeout(input._announceT);
    input._announceT=setTimeout(()=>{
      const count=document.querySelector('#voice-results .search-count');
      announce(count?count.textContent:'Nessuna voce trovata');
    },600); };
  
}, 'cerca-voce');
document.addEventListener('click', e=>{
  const b=e.target.closest('[data-voice]'); if(!b) return;
  closeDialog(false,{keepHistory:true,keepFocus:true,keepInert:true});
  if(+b.dataset.page!==page) setPage(+b.dataset.page);
  const h=HOTSPOTS.find(x=>x.id===b.dataset.voice);
  if(h){
    rovingHotspotId=h.id; renderHotspots();
    const btn=$('hotspots').querySelector(`[data-hotspot="${h.id}"]`);
    if(btn) lastFocus=btn;
    openSheet(h.id, hotspotRect(h));
  }
});
window.__scheda={openSheet,closeSheet,currentSheet:()=>currentSheet,setPage,shapeFor,replicaFor,announce,focusHotspot,inflateGzipBytes,gzipTextFallback,loadSpells,spells:()=>SPELLS,sanitizeCharacter,sanitizeState,flushSave,profForLevel,levelForXp,levelPreview,createCharacter,uniqueName,XP_THRESHOLDS,sheetState:()=>sheetState,spellSearch,spellDiceFor,materialInfo,cleanArea,preparedSummary,spellTimeCat,roving:()=>rovingHotspotId,hotspots:()=>HOTSPOTS,state:()=>state,renderSheet:()=>renderSheet(currentSheet,true),
  pen:{enhancePenButtons,openPen,closePen,penKindFor,parsePenNumber,mergePenText,
    applyPenConfirm,detectPenRecognizer,penHints,penPredict,createPenSession,
    penBeginStroke,penAddPoint,penEndStroke,penEraseAt,penUndo,penClear,
    penAcceptsPointer,confirmPen,runPenPrediction,setPenMode,useSamsungPen,state:()=>penState,
    ocr:{ctcDecode,segmentPenLines,correctOcrText,cleanOcrNumber,editDistance,
      ocrSimdSupported,penRecognizeStrokes,loadOcrEngine,engine:()=>ocrEngine,
      _setEngineForTest:e=>{ocrEngine=e;ocrEnginePromise=e?Promise.resolve(e):null;}},
    resetRecognizerCache:()=>{ocrLineCache.clear();}},
  ui:{toggleFullscreen,updateFullscreenUI,
    isFullscreen:()=>!!fullscreenElement()},
  direct:{setTool:setDirectTool,tool:()=>directTool,
    effectiveTool:effectiveDirectTool,
    canvasFactor:directCanvasFactor,resizeCanvas:resizeDirectCanvas,
    contact:()=>directContactPointerId,labelsFor,
    targetAt:directTargetAt,targetSpec:directTargetSpec,
    joinText:directJoinText,insertText:directInsertText,
    insertionAt:directInsertionAt,charGeometry:directCharGeometry,
    eraseRaw:directEraseRaw,
    applyRaw:directApplyRaw,rawWithDraft:directRawWithDraft,
    groups:()=>directGroups,queue:()=>directQueue,
    pointerDown:directPointerDown,pointerMove:directPointerMove,
    pointerUp:directPointerUp,pointerCancel:directPointerCancel,
    eraseSnapshot:directEraseSnapshot,eraseSegment:directEraseSegment,
    commitErase:commitDirectErase,eraserGesture:()=>directEraserGesture,
    setRecognizerForTest:fn=>{directRecognizeImpl=fn;},
    drafts:()=>directDrafts,view:()=>({scale,tx,ty,sheetW,sheetH,page}),toSheet}}

/* ===== Compendio (caricato solo alla prima apertura) ===== */
let compItems=null, compById={}, compCat='Tutte', compSub='', compQuery='', compShown=80, compDetail=null, compLoading=null;
const COMP_CATS=['Tutte','Preferiti','Recenti','Incantesimi','Specie','Classi','Sottoclassi','Background','Talenti','Equipaggiamento','Condizioni','Regole','Opzioni','Servizi','Creature','Lingue','Homebrew'];
function compSpellItem(sp){
  const lvl=+sp.level===0?'Trucchetto':'Livello '+sp.level;
  const meta=[['Livello',lvl],['Scuola',sp.school],['Classi',String(sp.classes||'').replace(/[\[\]']/g,'')],
    ['Tempo di lancio',sp.castingTime],['Gittata',sp.range],['Componenti',sp.components],['Durata',sp.duration],
    ['Concentrazione',sp.concentration==='True'?'Sì':''],['Rituale',sp.ritual==='True'?'Sì':''],
    ['Danni',String(sp.damageDice||'').replace(/[\[\]']/g,'')],['Cura',String(sp.healingDice||'').replace(/[\[\]']/g,'')],
    ['Tiro salvezza',sp.savingThrow],['Area',sp.area]].filter(m=>m[1]);
  return {id:sp.id,name:sp.name,cat:'Incantesimi',sub:lvl+' · '+sp.school,
    summary:(sp.description||'').slice(0,180),desc:sp.description||'',higher:sp.higherLevels||'',
    page:sp.page||'',chapter:'Capitolo 7: Incantesimi',meta,tags:[],related:[],tables:[]};
}
async function loadCompendio(){
  if(compItems) return compItems;
  if(compLoading) return compLoading;
  compLoading=(async()=>{
    const [data]=await Promise.all([
      fetch('compendio.json',{cache:'force-cache'}).then(r=>{if(r.ok===false)throw new Error('compendio '+r.status);return r.json();}),
      loadSpells()]);
    compItems=[...data.items,...SPELLS.map(compSpellItem),
      ...(state.homebrew||[]).map(i=>({...i,meta:[],tags:['homebrew'],related:[],tables:[],page:'',chapter:'Homebrew di Luca'}))]
      .sort((a,b)=>a.name.localeCompare(b.name,'it'));
    compItems.forEach(i=>{i._key=i.cat+'/'+i.id;compById[i._key]=i;if(!compById[i.id])compById[i.id]=i;
      i._hay=norm(i.name+' '+i.cat+' '+i.sub+' '+i.summary+' '+(i.tags||[]).join(' '));});
    return compItems;
  })();
  try{return await compLoading;}catch(e){compLoading=null;throw e;}
}
function compFiltered(){
  const words=norm(compQuery).split(/\s+/).filter(Boolean);
  let base=compItems||[];
  if(compCat==='Preferiti')base=base.filter(i=>(state.compFav||[]).includes(i._key));
  else if(compCat==='Recenti'){const order=new Map((state.compRecent||[]).map((k,n)=>[k,n]));
    base=base.filter(i=>order.has(i._key)).sort((a,b)=>order.get(a._key)-order.get(b._key));}
  const out=base.filter(i=>
    (compCat==='Tutte'||compCat==='Preferiti'||compCat==='Recenti'||i.cat===compCat)
    &&(!compSub||i.sub===compSub||i.sub.startsWith(compSub+' ·'))&&
    words.every(w=>i._hay.includes(w)||norm(i.desc).includes(w)));
  if(words.length){ const q=words.join(' ');
    const rank=i=>{const n=norm(i.name);return n===q?0:n.startsWith(q)?1:n.includes(q)?2:3;};
    out.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'it')); }
  return out;
}
function compRenderCats(){
  const counts={}; (compItems||[]).forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
  counts['Tutte']=(compItems||[]).length;
  counts['Preferiti']=(state.compFav||[]).filter(k=>compById[k]).length;
  counts['Recenti']=(state.compRecent||[]).filter(k=>compById[k]).length;
  $('comp-cats').innerHTML=COMP_CATS.filter(c=>counts[c]).map(c=>
    `<button class="comp-chip${c===compCat?' on':''}" data-comp-cat="${esc(c)}" aria-pressed="${c===compCat}">${esc(c)}<small>${counts[c]}</small></button>`).join('');
  let subs=[];
  if(compCat==='Incantesimi') subs=['Trucchetto',...Array.from({length:9},(_,n)=>'Livello '+(n+1))];
  else if(!['Tutte','Preferiti','Recenti'].includes(compCat)) subs=[...new Set(compItems.filter(i=>i.cat===compCat).map(i=>i.sub))].sort((a,b)=>a.localeCompare(b,'it'));
  $('comp-filters').innerHTML=subs.length>1?subs.map(x=>
    `<button class="comp-chip${x===compSub?' on':''}" data-comp-sub="${esc(x)}" aria-pressed="${x===compSub}">${esc(x)}</button>`).join(''):'';
}
function compRenderList(){
  compDetail=null; $('comp-back').hidden=true; $('comp-tools').hidden=false;
  $('comp-title').textContent='Compendio';
  $('comp-sub').textContent=compItems?compItems.length.toLocaleString('it')+' voci · Manuale del Giocatore 2024':'Manuale del Giocatore 2024';
  compRenderCats();
  const list=compFiltered();
  $('comp-body').innerHTML=`<p class="comp-count">${list.length.toLocaleString('it')} risultat${list.length===1?'o':'i'}</p>`+
    list.slice(0,compShown).map(i=>`<button class="comp-item" data-comp-id="${esc(i._key)}"><em>${esc(i.cat)} · ${esc(i.sub)}</em><b>${esc(i.name)}</b><span>${esc(i.summary)}</span></button>`).join('')+
    (list.length>compShown?`<button class="comp-more" id="comp-more">Mostra altri (${list.length-compShown})</button>`:'')+
    (!list.length?'<p class="comp-count">Nessuna voce trovata. Prova con meno parole.</p>':'');
  const more=$('comp-more'); if(more) more.onclick=()=>{compShown+=120;compRenderList();};
}
function compRenderDetail(i){
  compDetail=i; $('comp-back').hidden=false; $('comp-tools').hidden=true;
  $('comp-title').textContent=i.cat;
  $('comp-sub').textContent=[i.chapter,i.page?'pag. '+i.page:''].filter(Boolean).join(' · ');
  const paras=String(i.desc||'').split(/\n{2,}/).filter(Boolean)
    .map(t=>`<p>${esc(t.trim())}</p>`).join('');
  const higher=i.higher?`<p><strong>A livelli superiori.</strong> ${esc(i.higher.replace(/^Utilizzo di uno slot incantesimo di livello superiore\.\s*/i,''))}</p>`:'';
  const tables=(i.tables||[]).map(t=>`<div class="comp-table">${t.title?`<p><strong>${esc(t.title)}</strong></p>`:''}<table>`+
    (t.headers&&t.headers.length?`<tr>${t.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>`:'')+
    (t.rows||[]).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')+'</table></div>').join('');
  const related=(i.related||[]).map(id=>compById[id]).filter(Boolean);
  const isFav=(state.compFav||[]).includes(i._key);
  $('comp-body').innerHTML=`<article class="comp-detail"><h3>${esc(i.name)}</h3>
    <div class="row comp-actions">
      <button class="ghost" data-comp-fav="${esc(i._key)}" aria-pressed="${isFav}">${isFav?'★ Preferita':'☆ Preferiti'}</button>
      <button class="act" data-comp-add="${esc(i._key)}">Aggiungi alla scheda</button>
    </div>
    <p class="comp-count">${esc(i.cat)} · ${esc(i.sub)}</p>
    ${i.meta&&i.meta.length?`<dl class="comp-meta">${i.meta.map(m=>`<div><dt>${esc(m[0])}</dt><dd>${esc(m[1])}</dd></div>`).join('')}</dl>`:''}
    <div class="comp-text">${paras}${higher}</div>${tables}
    ${related.length?`<div class="comp-related">${related.map(r=>`<button class="comp-chip" data-comp-id="${esc(r.id)}">${esc(r.name)}</button>`).join('')}</div>`:''}
  </article>`;
  $('comp-body').scrollTop=0;
}
async function openCompendio(){
  const el=$('compendio'); el.hidden=false;
  if(!compItems){ $('comp-body').innerHTML='<p class="comp-count" role="status">Caricamento del compendio…</p>';
    try{await loadCompendio();}catch(e){
      $('comp-body').innerHTML='<p class="comp-count" role="alert">Compendio non caricato. Controlla la connessione e riapri.</p>'; return;} }
  compRenderList(); $('comp-search').focus({preventScroll:true});
}
function closeCompendio(){ $('compendio').hidden=true; const b=$('btn-compendio'); if(b)b.focus({preventScroll:true}); }
bindClick('btn-compendio',openCompendio);
bindClick('comp-close',closeCompendio);
bindClick('comp-back',()=>{compRenderList();$('comp-body').scrollTop=0;});
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='comp-search'){
  compQuery=e.target.value; compShown=80; if(compItems&&!compDetail) compRenderList(); }});
document.addEventListener('click',e=>{
  const cat=e.target.closest&&e.target.closest('[data-comp-cat]');
  if(cat){compCat=cat.dataset.compCat;compSub='';compShown=80;compRenderList();return;}
  const sub=e.target.closest&&e.target.closest('[data-comp-sub]');
  if(sub){compSub=compSub===sub.dataset.compSub?'':sub.dataset.compSub;compShown=80;compRenderList();return;}
  const item=e.target.closest&&e.target.closest('[data-comp-id]');
  if(item&&compById[item.dataset.compId]){const it=compById[item.dataset.compId];
    state.compRecent=[it._key,...(state.compRecent||[]).filter(k=>k!==it._key)].slice(0,60);
    save(); compRenderDetail(it);}
});
document.addEventListener('keydown',e=>{
  if($('compendio').hidden) return;
  if(e.key==='Escape'){ if(compDetail){compRenderList();} else closeCompendio(); }
});

/* ============================================================
   Dadi 3D sulla scheda (richiesta Luca 2026-12-23).
   Canvas 2D con poliedri veri proiettati: nessuna libreria,
   geometrie costruite pigre al primo uso e riusate, DPR
   limitato, ombre finte ellittiche, fisica semplice a
   timestep fisso, rendering fermo quando i dadi si arrestano.
   Il risultato è deciso dal caso; l'orientamento finale
   mostra quella faccia in alto, leggibile.
   ============================================================ */
const DICE_TYPES=[
  {id:'d4',sides:4,hue:152},{id:'d6',sides:6,hue:216},
  {id:'d8',sides:8,hue:36},{id:'d10',sides:10,hue:272},
  {id:'d%',sides:10,hue:272,percent:true},{id:'d12',sides:12,hue:188},
  {id:'d20',sides:20,hue:356}];
const diceState={type:'d20',qty:1,mod:0,mode:'normal',material:'classico',dice:[],raf:0,last:0,acc:0,rolling:false,geom:{}};
const DV={
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]),
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
};
function diceQuatAxis(axis,ang){const s=Math.sin(ang/2);return[Math.cos(ang/2),axis[0]*s,axis[1]*s,axis[2]*s];}
function diceQuatMul(a,b){return[
  a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],
  a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],
  a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],
  a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];}
function diceQuatRot(q,v){
  const u=[q[1],q[2],q[3]],t=DV.mul(DV.cross(u,v),2);
  return DV.add(v,DV.add(DV.mul(t,q[0]),DV.cross(u,t)));}
function diceQuatSlerp(a,b,t){
  let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];
  if(d<0){b=b.map(x=>-x);d=-d;}
  if(d>0.9995){const r=a.map((x,i)=>x+(b[i]-x)*t);
    const l=Math.hypot(...r)||1;return r.map(x=>x/l);}
  const th=Math.acos(Math.min(1,d)),s=Math.sin(th);
  return a.map((x,i)=>(Math.sin((1-t)*th)*x+Math.sin(t*th)*b[i])/s);
}
function diceQuatFromBasis(u,v,n,tu,tv,tn){
  // R = T * L^T, colonne L=(u,v,n), T=(tu,tv,tn)
  const L=[u,v,n],T=[tu,tv,tn],m=[];
  for(let r=0;r<3;r++){m[r]=[];for(let c=0;c<3;c++)
    m[r][c]=T[0][r]*L[0][c]+T[1][r]*L[1][c]+T[2][r]*L[2][c];}
  const tr=m[0][0]+m[1][1]+m[2][2];let q;
  if(tr>0){const s=Math.sqrt(tr+1)*2;q=[s/4,(m[2][1]-m[1][2])/s,(m[0][2]-m[2][0])/s,(m[1][0]-m[0][1])/s];}
  else if(m[0][0]>m[1][1]&&m[0][0]>m[2][2]){const s=Math.sqrt(1+m[0][0]-m[1][1]-m[2][2])*2;
    q=[(m[2][1]-m[1][2])/s,s/4,(m[0][1]+m[1][0])/s,(m[0][2]+m[2][0])/s];}
  else if(m[1][1]>m[2][2]){const s=Math.sqrt(1+m[1][1]-m[0][0]-m[2][2])*2;
    q=[(m[0][2]-m[2][0])/s,(m[0][1]+m[1][0])/s,s/4,(m[1][2]+m[2][1])/s];}
  else{const s=Math.sqrt(1+m[2][2]-m[0][0]-m[1][1])*2;
    q=[(m[1][0]-m[0][1])/s,(m[0][2]+m[2][0])/s,(m[1][2]+m[2][1])/s,s/4];}
  const l=Math.hypot(...q)||1;return q.map(x=>x/l);
}
function diceGeometry(type){
  if(diceState.geom[type])return diceState.geom[type];
  const phi=(1+Math.sqrt(5))/2;let verts=[],faces=[];
  const triFaces=(vs)=>{ // facce triangolari: triple a distanza minima
    let min=1e9;for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++)
      min=Math.min(min,DV.len(DV.sub(vs[i],vs[j])));
    const f=[];for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++)
      for(let k=j+1;k<vs.length;k++){
        const d=[DV.len(DV.sub(vs[i],vs[j])),DV.len(DV.sub(vs[j],vs[k])),DV.len(DV.sub(vs[i],vs[k]))];
        if(d.every(x=>x<min*1.05))f.push([i,j,k]);}
    return f;};
  if(type==='d4'){verts=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];faces=triFaces(verts);}
  else if(type==='d6'){for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])verts.push([x,y,z]);
    faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];}
  else if(type==='d8'){verts=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];faces=triFaces(verts);}
  else if(type==='d10'||type==='d%'){
    // Trapezoedro pentagonale: due apici + due anelli sfalsati.
    verts=[[0,0,1.25],[0,0,-1.25]];
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2;
      verts.push([Math.cos(a)*0.92,Math.sin(a)*0.92,0.22]);
      const b=a+Math.PI/5;
      verts.push([Math.cos(b)*0.92,Math.sin(b)*0.92,-0.22]);}
    for(let i=0;i<5;i++){const u=2+i*2,l=3+i*2,u2=2+((i+1)%5)*2,l2=3+((i+1)%5)*2;
      faces.push([0,u,l,u2]);faces.push([1,l2,u2,l]);}
  }
  else if(type==='d20'){
    for(const s1 of[-1,1])for(const s2 of[-1,1]){
      verts.push([0,s1,s2*phi]);verts.push([s1,s2*phi,0]);verts.push([s1*phi,0,s2]);}
    faces=triFaces(verts);
  }
  else if(type==='d12'){
    for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])verts.push([x,y,z]);
    for(const s1 of[-1,1])for(const s2 of[-1,1]){
      verts.push([0,s1*phi,s2/phi]);verts.push([s1/phi,0,s2*phi]);verts.push([s1*phi,s2/phi,0]);}
    // Normali delle facce = vertici icosaedro; 5 vertici più allineati.
    const dirs=[];for(const s1 of[-1,1])for(const s2 of[-1,1]){
      dirs.push([0,s1,s2*phi]);dirs.push([s1,s2*phi,0]);dirs.push([s1*phi,0,s2]);}
    faces=dirs.map(d0=>{const d=DV.norm(d0);
      const idx=verts.map((v,i)=>[DV.dot(DV.norm(v),d),i])
        .sort((a,b)=>b[0]-a[0]).slice(0,5).map(x=>x[1]);
      const c=idx.reduce((s,i)=>DV.add(s,verts[i]),[0,0,0]);
      const u=DV.norm(DV.sub(verts[idx[0]],DV.mul(c,0.2)));
      const w=DV.cross(d,u);
      return idx.sort((a,b)=>{
        const pa=DV.sub(verts[a],DV.mul(c,0.2)),pb=DV.sub(verts[b],DV.mul(c,0.2));
        return Math.atan2(DV.dot(pa,w),DV.dot(pa,u))-Math.atan2(DV.dot(pb,w),DV.dot(pb,u));});
    });
  }
  verts=verts.map(v=>DV.norm(v));
  const sides=DICE_TYPES.find(t=>t.id===type).sides;
  const labels=type==='d%'
    ?['00','10','20','30','40','50','60','70','80','90']
    :Array.from({length:sides},(_,i)=>String(i+1));
  const faceData=faces.map((idx,i)=>{
    const c=DV.mul(idx.reduce((s,j)=>DV.add(s,verts[j]),[0,0,0]),1/idx.length);
    const n=DV.norm(c);
    let u=DV.sub(verts[idx[0]],c);u=DV.norm(DV.sub(u,DV.mul(n,DV.dot(u,n))));
    const v=DV.cross(n,u);
    return{idx,c,n,u,v,label:labels[i%labels.length],value:i};
  });
  // Numerazione da dado vero: facce opposte sommano a lati+1.
  if(type!=='d4'){
    const used=new Set();let low=1;
    for(let i=0;i<faceData.length;i++){
      if(used.has(i))continue;
      let opp=-1,best=1;
      for(let j=0;j<faceData.length;j++){
        if(j===i||used.has(j))continue;
        const d=DV.dot(faceData[i].n,faceData[j].n);
        if(d<best){best=d;opp=j;}
      }
      const hi=sides+1-low;
      faceData[i].value=low-1;faceData[i].label=labels[low-1];used.add(i);
      if(opp>=0&&best<-0.9){faceData[opp].value=hi-1;faceData[opp].label=labels[hi-1];used.add(opp);}
      low++;
    }
  }
  const g={verts,faces:faceData};
  diceState.geom[type]=g;return g;
}
function diceRandom(sides){
  const a=new Uint32Array(1),limit=Math.floor(4294967296/sides)*sides;
  do{crypto.getRandomValues(a);}while(a[0]>=limit);
  return a[0]%sides;
}
function diceQtyEff(){return diceState.mode==='normal'?diceState.qty:2;}
function diceFormula(){
  const t=diceState.type;
  return diceQtyEff()+t+(diceState.mode==='adv'?' vantaggio':diceState.mode==='dis'?' svantaggio':'')
    +(diceState.mod?(diceState.mod>0?'+':'')+diceState.mod:'');
}
function diceRenderControls(){
  $('dice-types').innerHTML=DICE_TYPES.map(t=>
    `<button data-dice-type="${t.id}" class="${t.id===diceState.type?'on':''}" aria-pressed="${t.id===diceState.type}">${t.id}</button>`).join('');
  $('dice-qty').textContent=diceState.qty;
  $('dice-mod').textContent=(diceState.mod>0?'+':'')+diceState.mod;
  $('dice-roll').textContent=diceState.dice.length?'Tira di nuovo':'Tira';
}
let diceDprScale=1, diceSlowFrames=0;
function diceCanvasSize(){
  const cv=$('dice-canvas');
  const w=window.innerWidth,h=window.innerHeight;
  const dpr=Math.max(1,Math.min(window.devicePixelRatio||1,1.5)*diceDprScale);
  cv.width=Math.max(1,Math.round(w*dpr));
  cv.height=Math.max(1,Math.round(h*dpr));
  return{cv,w,h,dpr};
}
function diceRadius(w,h,qty){
  const base=Math.min(w,h)*(qty>6?0.066:qty>3?0.080:0.098);
  return Math.max(34,Math.min(60,base*1.12));
}
function diceExclusions(R){
  const rects=[];
  const add=(el,pad)=>{if(!el)return;const r=el.getBoundingClientRect();
    if(r.width&&r.height)rects.push({x1:r.left-pad,y1:r.top-pad,x2:r.right+pad,y2:r.bottom+pad});};
  document.querySelectorAll('#bar .glass-group,#bar .glass-dock').forEach(el=>add(el,R));
  add(document.querySelector('.dice-panel'),R);
  add($('dice-result'),R*0.8);
  // La pillola risultato è nascosta durante il tiro: riserva
  // comunque la sua zona sopra la capsula.
  const pw=Math.min(520,window.innerWidth-24);
  rects.push({x1:(window.innerWidth-pw)/2-R*0.6,
    y1:window.innerHeight-176-R*0.6,
    x2:(window.innerWidth+pw)/2+R*0.6,
    y2:window.innerHeight-118+R*0.6});
  return rects;
}
function diceTargets(n,w,h,R){
  // Posizioni finali casuali sulla scheda, mai sotto controlli o capsula.
  const rects=diceExclusions(R);
  let top=R+14,bottom=h-R-14,left=R+14,right=w-R-14;
  const sheet=document.getElementById('sheet');
  if(sheet){const sr=sheet.getBoundingClientRect();
    if(sr.width>R*2.4&&sr.height>R*2.4){
      left=Math.max(left,sr.left+R*1.08);right=Math.min(right,sr.right-R*1.08);
      top=Math.max(top,sr.top+R*1.08);bottom=Math.min(bottom,sr.bottom-R*1.08);}}
  const free=(x,y)=>rects.every(r=>x<r.x1||x>r.x2||y<r.y1||y>r.y2);
  const out=[];let guard=0;
  while(out.length<n&&guard++<1200){
    const x=left+Math.random()*Math.max(1,right-left);
    const y=top+Math.random()*Math.max(1,bottom-top);
    if(free(x,y)&&out.every(o=>Math.hypot(o.x-x,o.y-y)>R*2.15))out.push({x,y});
  }
  guard=0;
  while(out.length<n&&guard++<1200){ // schermo stretto: rilassa solo la distanza
    const x=left+Math.random()*Math.max(1,right-left);
    const y=top+Math.random()*Math.max(1,bottom-top);
    if(free(x,y)&&out.every(o=>Math.hypot(o.x-x,o.y-y)>R*1.55))out.push({x,y});
  }
  while(out.length<n){const i=out.length;out.push({x:Math.min(right,Math.max(left,w/2+(i%3-1)*R*2.2)),y:Math.min(bottom,Math.max(top,h*0.30+Math.floor(i/3)*R*2.2))});}
  return out;
}
function diceTravel(v0,R){
  // Distanza percorsa con gli stessi parametri della simulazione:
  // serve a scegliere la velocità di lancio perché il dado si
  // fermi vicino al punto casuale assegnato, senza molle che lo
  // trascinano (era l'effetto "fluttuante").
  const g=30*R,a=7*R,dt=1/240;
  let z=1.8*R,vz=0,v=v0,x=0,t=0;
  while(t<4){
    t+=dt;
    if(z>0||vz>0){
      vz-=g*dt;z+=vz*dt;x+=v*dt;
      if(z<=0){z=0;const imp=Math.abs(vz);
        if(imp>2*R){vz=imp*0.45;v*=0.78;}else vz=0;}
    }else{
      if(v<=0)break;
      v=Math.max(0,v-a*dt);x+=v*dt;
      if(v<2.4*R&&t>1.05)break;
    }
  }
  return x;
}
function diceBounds(w,h,R){
  let x1=R+10,x2=w-R-10,y1=R+10;
  const panel=document.querySelector('.dice-panel');
  let y2=(panel?panel.getBoundingClientRect().top:h)-R-12;
  const sheet=document.getElementById('sheet');
  if(sheet){const sr=sheet.getBoundingClientRect();
    if(sr.width>R*2.4&&sr.height>R*2.4){
      x1=Math.max(x1,sr.left+R*1.08);x2=Math.min(x2,sr.right-R*1.08);
      y1=Math.max(y1,sr.top+R*1.08);y2=Math.min(y2,sr.bottom-R*1.08);}}
  if(x2<x1){const cx=(x1+x2)/2;x1=x2=cx;}
  if(y2<y1){const cy=(y1+y2)/2;y1=y2=cy;}
  return{x1,x2,y1,y2};
}
function diceRoll(flick){
  const t=DICE_TYPES.find(x=>x.id===diceState.type);
  const geom=diceGeometry(t.id);
  const{w,h}=diceCanvasSizeCache||diceCanvasSize();
  const R=diceRadius(w,h,diceQtyEff());
  const targets=diceTargets(diceQtyEff(),w,h,R);
  diceState.bounds=diceBounds(w,h,R);
  diceState.excl=diceExclusions(R);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  diceState.dice=targets.map((target,i)=>{
    const value=diceRandom(t.sides),face=geom.faces.find(f=>f.value===value);
    const tn=DV.norm([0,0.16,0.987]);let tu=[1,0,0];const tv=DV.norm(DV.cross(tn,tu));tu=DV.cross(tv,tn);
    // Lancio vero: il dado entra dall'alto/lato con velocità
    // orizzontale, cade per gravità, rimbalza perdendo energia,
    // rotola con attrito e si ferma vicino al punto assegnato.
    // Flick del dito/penna: direzione e forza del lancio sono
    // quelle del gesto; senza flick, lancio casuale dall'alto.
    let ang=(Math.random()-0.5)*2.1; // direzione prevalentemente in giù
    let dir=[Math.sin(ang),Math.cos(ang)];
    let dist=(5.5+Math.random()*4.5)*R;
    if(flick&&typeof flick.vx==='number'&&Math.hypot(flick.vx,flick.vy)>0.15){
      const sp=Math.hypot(flick.vx,flick.vy);
      dir=[flick.vx/sp,flick.vy/sp];
      dist=Math.max(3*R,Math.min(13*R,sp*7*R));
    }
    let lo=2*R,hi=17*R;
    for(let k=0;k<11;k++){const mid=(lo+hi)/2;
      if(diceTravel(mid,R)<dist)lo=mid;else hi=mid;}
    const v0=(lo+hi)/2,vx=dir[0]*v0,vy=dir[1]*v0;
    return{type:t,geom,face,value,target,R,
      x:target.x-dir[0]*dist,y:target.y-dir[1]*dist,
      z:1.8*R,vx,vy,vz:0,
      q:diceQuatAxis(DV.norm([Math.random()-0.5,Math.random()-0.5,Math.random()-0.5]),
        Math.random()*Math.PI*2),
      // Velocità angolare coerente col rotolamento (niente spin a caso):
      // asse perpendicolare alla direzione di marcia.
      w:[vy/R*1.12+(Math.random()-0.5)*2.4,
         vx/R*1.12+(Math.random()-0.5)*2.4,
         (Math.random()-0.5)*2.0],
      targetQ:diceQuatFromBasis(face.u,face.v,face.n,tu,tv,tn),
      t:0,delay:i*0.045,settled:false,entered:false,
      settling:false,settleT:0,settleDur:0.32,fromX:0,fromY:0,fromQ:null};
  });
  $('dice-result').hidden=true;
  diceState.rolling=true;diceState.acc=0;diceState.last=performance.now();
  document.body.classList.add('moving');
  if(reduced){for(const d of diceState.dice){
      d.x=d.target.x;d.y=d.target.y;d.z=0;d.q=d.targetQ;d.settled=true;d.t=99;}
    diceFinish();diceDraw();return;}
  cancelAnimationFrame(diceState.raf);
  diceState.raf=requestAnimationFrame(diceFrame);
}
function diceStep(dt){
  const{w,h}=diceCanvasSizeCache||diceCanvasSize();
  const B=diceState.bounds||diceBounds(w,h,diceState.dice[0]?diceState.dice[0].R:50);
  for(const d of diceState.dice){
    if(d.settled)continue;
    if(d.delay>0){d.delay-=dt;continue;}
    d.t+=dt;
    const R=d.R;
    if(d.settling){
      // Assestamento finale: il dado si appoggia sulla faccia del
      // risultato con un piccolo ribaltamento, senza scivolare.
      d.settleT+=dt;
      const k=Math.min(1,d.settleT/d.settleDur);
      const e=1-Math.pow(1-k,3);
      d.x=d.fromX+(d.target.x-d.fromX)*e;
      d.y=d.fromY+(d.target.y-d.fromY)*e;
      d.z=0;
      d.q=diceQuatSlerp(d.fromQ,d.targetQ,e);
      if(k>=1){d.x=d.target.x;d.y=d.target.y;d.q=d.targetQ;d.settled=true;}
      continue;
    }
    const airborne=d.z>0||d.vz>0;
    if(airborne){
      // Caduta libera: gravità vera, nessuna forza orizzontale.
      d.vz-=30*R*dt;d.z+=d.vz*dt;
      d.x+=d.vx*dt;d.y+=d.vy*dt;
      if(d.z<=0){
        d.z=0;
        const imp=Math.abs(d.vz);
        if(imp>2*R){
          // Impatto: rimbalzo più basso, attrito che frena la
          // marcia e riorienta la rotazione verso il rotolamento.
          d.vz=imp*0.45;d.vx*=0.78;d.vy*=0.78;
          const wr=[d.vy/R,d.vx/R,0];
          d.w=[d.w[0]*0.45+wr[0]*0.55+(Math.random()-0.5)*1.6,
               d.w[1]*0.45+wr[1]*0.55+(Math.random()-0.5)*1.6,
               d.w[2]*0.4+(Math.random()-0.5)*1.2];
        }else d.vz=0;
      }
    }else{
      // Rotolamento a contatto: attrito costante (decelerazione
      // lineare, non esponenziale) e rotazione senza slittamento,
      // ω = v/R attorno all'asse perpendicolare alla marcia.
      let sp=Math.hypot(d.vx,d.vy);
      if(sp>0||d.t>0.8){
        // A contatto l'attrito col foglio "guida" il dado: la
        // velocità desiderata punta al punto assegnato con la
        // giusta frenata d'arrivo. Correzione con tetto, solo
        // a contatto: in aria la traiettoria resta libera.
        if(d.t>0.8){
          const dx=d.target.x-d.x,dy=d.target.y-d.y,dl=Math.hypot(dx,dy)||1;
          const vDes=Math.sqrt(Math.pow(1.3*R,2)+2*7*R*dl);
          let ax=(dx/dl*vDes-d.vx)*1.7,ay=(dy/dl*vDes-d.vy)*1.7;
          const am=Math.hypot(ax,ay),cap=7.5*R;
          if(am>cap){ax*=cap/am;ay*=cap/am;}
          d.vx+=ax*dt;d.vy+=ay*dt;
          sp=Math.hypot(d.vx,d.vy);
        }
        if(sp>0){
          const ns=Math.max(0,sp-7*R*dt);
          d.vx*=ns/sp;d.vy*=ns/sp;
          d.x+=d.vx*dt;d.y+=d.vy*dt;
        }
      }
      d.w=[d.vy/R,d.vx/R,d.w[2]*Math.pow(0.02,dt)];
      // Avvicinandosi alla fermata il dado comincia a ribaltarsi
      // sulla faccia finale: l'assestamento non è uno scatto.
      if(sp<5.2*R&&d.t>0.85){
        const k=Math.min(1,dt*(1.1+(1-sp/(5.2*R))*2.4));
        d.q=diceQuatSlerp(d.q,d.targetQ,k*0.55);
      }
    }
    // Integrazione rotazione dalla velocità angolare.
    const dq=diceQuatMul([0,d.w[0],d.w[1],d.w[2]],d.q);
    d.q=d.q.map((v,i)=>v+0.5*dq[i]*dt);
    const ql=Math.hypot(...d.q)||1;d.q=d.q.map(v=>v/ql);
    // Pareti della scheda: attive solo dopo l'ingresso, così il
    // lancio può arrivare da fuori e poi resta sul foglio.
    if(!d.entered&&d.x>B.x1&&d.x<B.x2&&d.y>B.y1&&d.y<B.y2)d.entered=true;
    if(d.entered){
      if(d.x<B.x1){d.x=B.x1;d.vx=Math.abs(d.vx)*0.55;}
      if(d.x>B.x2){d.x=B.x2;d.vx=-Math.abs(d.vx)*0.55;}
      if(d.y<B.y1){d.y=B.y1;d.vy=Math.abs(d.vy)*0.55;}
      if(d.y>B.y2){d.y=B.y2;d.vy=-Math.abs(d.vy)*0.55;}
    }
    const sp=Math.hypot(d.vx,d.vy);
    if(d.z===0&&((d.t>0.95&&sp<3.0*R)||d.t>1.7)){
      // Il dado si ferma dove la fisica lo porta. Solo se finisce
      // sotto un controllo o addosso a un altro dado, l'ultimo
      // assestamento lo sposta di poco in un punto libero.
      d.settling=true;d.settleT=0;
      let fx=Math.max(B.x1,Math.min(B.x2,d.x));
      let fy=Math.max(B.y1,Math.min(B.y2,d.y));
      const rects=diceState.excl||diceExclusions(R);
      const free=(x,y)=>x>=B.x1&&x<=B.x2&&y>=B.y1&&y<=B.y2&&
        rects.every(r=>x<r.x1||x>r.x2||y<r.y1||y>r.y2)&&
        diceState.dice.every(o=>o===d||!(o.settled||o.settling)||
          Math.hypot(o.target.x-x,o.target.y-y)>R*2.05);
      if(!free(fx,fy)){
        let found=false;
        for(let ring=0.6;ring<=4.2&&!found;ring+=0.6)
          for(let a=0;a<12&&!found;a++){
            const x=d.x+Math.cos(a/12*Math.PI*2)*ring*R;
            const y=d.y+Math.sin(a/12*Math.PI*2)*ring*R;
            if(free(x,y)){fx=x;fy=y;found=true;}
          }
        if(!found){fx=d.target.x;fy=d.target.y;}
      }
      d.target={x:fx,y:fy};
      const dd=Math.hypot(fx-d.x,fy-d.y);
      d.settleDur=0.30+Math.min(0.22,dd/(6*R)*0.22);
      d.fromX=d.x;d.fromY=d.y;d.fromQ=d.q;
      d.vx=0;d.vy=0;d.vz=0;d.z=0;
    }
  }
  const ds=diceState.dice;
  for(let i=0;i<ds.length;i++)for(let j=i+1;j<ds.length;j++){
    const a=ds[i],b=ds[j];
    if(a.delay>0||b.delay>0||a.settled||b.settled||a.settling||b.settling)continue;
    const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy),min=(a.R+b.R)*1.02;
    if(dist>0.001&&dist<min&&Math.abs(a.z-b.z)<0.6*a.R){
      const ux=dx/dist,uy=dy/dist,push=(min-dist)/2;
      a.x-=ux*push;a.y-=uy*push;b.x+=ux*push;b.y+=uy*push;
      // Urto elastico smorzato: scambio della componente normale.
      const rvx=b.vx-a.vx,rvy=b.vy-a.vy,rel=rvx*ux+rvy*uy;
      if(rel<0){
        const imp=-rel*0.82;
        a.vx-=imp*ux;a.vy-=imp*uy;b.vx+=imp*ux;b.vy+=imp*uy;
        a.w[2]+=(Math.random()-0.5)*1.4;b.w[2]+=(Math.random()-0.5)*1.4;
      }
    }
  }
}
function diceFrame(now){
  if($('dice3d').hidden)return;
  let frame=Math.min(0.1,(now-diceState.last)/1000);diceState.last=now;
  // DPR adattivo: se i frame restano lenti, riduci la risoluzione
  // interna dei canvas dadi (il CSS resta a tutto schermo).
  if(frame>0.022 && diceDprScale>0.65){
    if(++diceSlowFrames>=24){ diceSlowFrames=0; diceDprScale*=0.8;
      diceCanvasSizeCache=diceCanvasSize(); }
  } else if(diceSlowFrames>0) diceSlowFrames--;
  diceState.acc+=frame;
  const step=1/60;let guard=0;
  while(diceState.acc>=step&&guard<4){diceStep(step);diceState.acc-=step;guard++;}
  if(guard===4)diceState.acc=0;
  diceDraw();
  if(diceState.dice.every(d=>d.settled)){diceFinish();return;}
  diceState.raf=requestAnimationFrame(diceFrame);
}
function diceFinish(){
  if(!diceState.rolling)return;
  diceState.rolling=false;
  document.body.classList.remove('moving');
  const vals=diceState.dice.map(d=>d.type.percent
    ?(d.value===0?100:d.value*10):d.value+1);
  let kept=vals, droppedIdx=-1;
  if(diceState.mode!=='normal'&&vals.length===2){
    const keepIdx=diceState.mode==='adv'
      ?(vals[0]>=vals[1]?0:1):(vals[0]<=vals[1]?0:1);
    droppedIdx=1-keepIdx; kept=[vals[keepIdx]];
  }
  const sum=kept.reduce((a,b)=>a+b,0),total=sum+diceState.mod;
  const labels=diceState.dice.map((d,i)=>i===droppedIdx
    ?'<s>'+d.face.label+'</s>':d.face.label);
  const crit=diceState.type==='d20'&&diceState.dice.some(d=>d.value===19);
  const fumble=diceState.type==='d20'&&diceState.dice.some(d=>d.value===0);
  $('dice-result').innerHTML=`${esc(diceFormula())} = <b>${total}</b>`+
    `<span> (${labels.join(' + ')}${diceState.mod?(diceState.mod>0?' + ':' − ')+Math.abs(diceState.mod):''})</span>`+
    (crit?' <span class="crit">20 naturale!</span>':'')+
    (fumble?' <span class="fumble">1 naturale</span>':'');
  $('dice-result').hidden=false;
  diceRenderControls();
  logRoll({label:'Dadi '+diceFormula(),total,
    detail:diceState.dice.map(d=>d.face.label).join(' + ')
      +(droppedIdx>=0?' (scartato '+diceState.dice[droppedIdx].face.label+')':'')
      +(diceState.mod?` ${diceState.mod>0?'+':'−'} ${Math.abs(diceState.mod)}`:'')});
  buzz(crit?[30,40,60]:25);
  if(typeof diceClack==='function')diceClack();
}
/* Renderer WebGL vero: poliedri con numeri come texture ancorate
   al piano di ogni faccia (mai testo piatto sopra il dado).
   Camera prospettica, depth test, backface culling, luce
   direzionale. Ombre su canvas 2D separato, a contatto. */
const diceGL={gl:null,prog:null,bufs:{},failed:false};
function diceHslRgb(h,sat,li){
  const c=(1-Math.abs(2*li-1))*sat,x=c*(1-Math.abs((h/60)%2-1)),m=li-c/2;
  const seg=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(h/60)%6];
  return[seg[0]+m,seg[1]+m,seg[2]+m];
}
function diceGLInit(cv){
  if(diceGL.gl||diceGL.failed)return diceGL.gl;
  try{
    const gl=cv.getContext('webgl',{alpha:true,antialias:true,depth:true});
    if(!gl)throw new Error('no webgl');
    const vs=`attribute vec3 aPos;attribute vec3 aNor;attribute vec2 aUv;
      uniform mat4 uMvp;uniform mat3 uRot;varying vec3 vNor;varying vec2 vUv;
      void main(){vNor=uRot*aNor;vUv=aUv;gl_Position=uMvp*vec4(aPos,1.0);}`;
    const fs=`precision mediump float;varying vec3 vNor;varying vec2 vUv;
      uniform vec3 uColor;uniform sampler2D uTex;uniform float uLine;
      void main(){
        if(uLine>0.5){gl_FragColor=vec4(0.10,0.04,0.04,0.30);return;}
        vec3 n=normalize(vNor);
        vec3 ld=normalize(vec3(-0.42,0.72,0.62));
        float dif=max(dot(n,ld),0.0);
        float spec=pow(max(dot(reflect(-ld,n),vec3(0.0,0.0,1.0)),0.0),42.0)*0.22;
        float rim=pow(1.0-max(n.z,0.0),3.0)*0.16;
        vec3 col=uColor*(0.30+0.80*dif)+spec+rim*vec3(1.0,0.92,0.80);
        vec4 tex=texture2D(uTex,vUv);
        col=mix(col,vec3(1.0,0.985,0.945),smoothstep(0.25,0.75,tex.a));
        gl_FragColor=vec4(col,1.0);
      }`;
    const sh=(type,src)=>{const o=gl.createShader(type);
      gl.shaderSource(o,src);gl.compileShader(o);
      if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(o));return o;};
    const prog=gl.createProgram();
    gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));
    gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(prog));
    diceGL.gl=gl;diceGL.prog=prog;
    diceGL.loc={};
    for(const n of['aPos','aNor','aUv'])diceGL.loc[n]=gl.getAttribLocation(prog,n);
    for(const n of['uMvp','uRot','uColor','uTex','uLine'])
      diceGL.loc[n]=gl.getUniformLocation(prog,n);
  }catch(e){diceGL.failed=true;diceGL.gl=null;}
  return diceGL.gl;
}
function diceAtlas(geom){
  const faces=geom.faces,cols=Math.ceil(Math.sqrt(faces.length)),
    rows=Math.ceil(faces.length/cols),cell=256;
  const cv=document.createElement('canvas');
  // WebGL1: texture NPOT con mipmap = incompleta (alpha 1 ovunque,
  // dado crema senza numeri). Atlante potenza di due E abbastanza
  // grande da contenere tutte le celle: il d20 ha 5 colonne da
  // 256px, in 1024px la quinta (5, 10, 13, 20) restava tagliata.
  const pot=n=>{let p=256;while(p<n)p*=2;return p;};
  cv.width=pot(cols*cell);cv.height=pot(rows*cell);
  const ctx=cv.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  faces.forEach((f,i)=>{
    const cx=(i%cols)*cell+cell/2,cy=Math.floor(i/cols)*cell+cell/2;
    // Numero dimensionato sull'inraggio della faccia: sulle facce
    // triangolari (d20/d8/d4) il font fisso veniva tagliato dai
    // bordi e il punto sotto 6/9 spariva fuori dalla faccia.
    const fr=Math.max(...f.idx.map(j=>DV.len(DV.sub(geom.verts[j],f.c))))||1;
    let inr=fr;
    for(let k=0;k<f.idx.length;k++){
      const a=geom.verts[f.idx[k]],b=geom.verts[f.idx[(k+1)%f.idx.length]];
      const e=DV.sub(b,a),el=DV.len(e)||1;
      inr=Math.min(inr,DV.len(DV.cross(DV.sub(f.c,a),e))/el);}
    const avail=cell*0.488*(inr/fr); // semilato utile nella cella UV
    const fs=Math.round(Math.min(118,avail*1.30/(f.label.length>1?1.18:1)));
    ctx.font=`800 ${fs}px system-ui,Roboto,Arial,sans-serif`;
    ctx.fillText(f.label,cx,cy+2);
    if(f.label==='6'||f.label==='9'){
      // Segno orientamento evidente: barra sotto la cifra.
      const bw=fs*0.66,bh=Math.max(10,fs*0.14),by=cy+fs*0.58;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(cx-bw/2,by,bw,bh,bh/2);
      else ctx.rect(cx-bw/2,by,bw,bh);
      ctx.fill();}
  });
  return{cv,cols,rows,cell,w:cv.width,h:cv.height};
}
function diceGLBuffer(type,geom){
  if(diceGL.bufs[type])return diceGL.bufs[type];
  const gl=diceGL.gl,atlas=diceAtlas(geom);
  const pos=[],nor=[],uv=[],lines=[];
  const edgeSeen=new Set();
  geom.faces.forEach((f,fi)=>{
    let idx=[...f.idx];
    // Winding coerente verso l'esterno per il backface culling.
    const a=geom.verts[idx[0]],b=geom.verts[idx[1]],c=geom.verts[idx[2]];
    const wn=DV.cross(DV.sub(b,a),DV.sub(c,a));
    if(DV.dot(wn,f.n)<0)idx.reverse();
    const fr=Math.max(...idx.map(i=>DV.len(DV.sub(geom.verts[i],f.c))))||1;
    const col=fi%atlas.cols,row=Math.floor(fi/atlas.cols);
    const uvOf=i=>{
      const p=DV.sub(geom.verts[i],f.c);
      const uu=0.5+DV.dot(p,f.u)/(2.05*fr),vv=0.5-DV.dot(p,f.v)/(2.05*fr);
      return[(col+uu)*atlas.cell/atlas.w,(row+vv)*atlas.cell/atlas.h];};
    for(let k=1;k<idx.length-1;k++){
      for(const i of[idx[0],idx[k],idx[k+1]]){
        pos.push(...geom.verts[i]);nor.push(...f.n);uv.push(...uvOf(i));
      }
    }
    for(let k=0;k<idx.length;k++){
      const i=idx[k],j=idx[(k+1)%idx.length],key=Math.min(i,j)+'-'+Math.max(i,j);
      if(edgeSeen.has(key))continue;edgeSeen.add(key);
      lines.push(...geom.verts[i],...geom.verts[j]);
    }
  });
  const mk=(arr)=>{const b=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return b;};
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas.cv);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  const buf={pos:mk(pos),nor:mk(nor),uv:mk(uv),lines:mk(lines),
    count:pos.length/3,lineCount:lines.length/3,tex};
  diceGL.bufs[type]=buf;return buf;
}
function diceMatMul(a,b){const o=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++){
    let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
let diceShadowSprite=null;
function diceDrawShadows(w,h,dpr){
  dpr=Math.min(dpr,1); // ombra morbida: DPR 1 basta, metà pixel
  const cv=$('dice-shadow');if(!cv)return;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  if(!diceShadowSprite){
    diceShadowSprite=document.createElement('canvas');
    diceShadowSprite.width=diceShadowSprite.height=256;
    const sc=diceShadowSprite.getContext('2d');
    const gr=sc.createRadialGradient(128,128,8,128,128,128);
    gr.addColorStop(0,'rgba(15,9,4,0.85)');
    gr.addColorStop(0.55,'rgba(15,9,4,0.45)');
    gr.addColorStop(1,'rgba(15,9,4,0)');
    sc.fillStyle=gr;sc.fillRect(0,0,256,256);
  }
  for(const d of diceState.dice){
    if(d.delay>0)continue;
    const lift=Math.min(2.2,d.z/d.R);
    const sx=d.x+d.R*(0.07+lift*0.16);
    const sy=d.y+d.R*(0.70+lift*0.10);
    const sr=d.R*(0.88+lift*0.30);
    const core=Math.exp(-lift*2.6);
    ctx.globalAlpha=Math.max(0.12,0.55+core*0.35-lift*0.14);
    const hh=sr*(0.26+lift*0.03);
    ctx.drawImage(diceShadowSprite,sx-sr,sy-hh,sr*2,hh*2);
    if(core>0.05){
      ctx.globalAlpha=0.45*core;
      const cr=d.R*0.62;
      ctx.drawImage(diceShadowSprite,sx-cr,sy-cr*0.26,cr*2,cr*0.52);
    }
  }
  ctx.globalAlpha=1;
}
function diceDraw(){
  const{cv,w,h,dpr}=diceCanvasSizeCache||diceCanvasSize();
  diceDrawShadows(w,h,dpr);
  const gl=diceGLInit(cv);
  if(!gl){diceDrawFallback(cv,w,h,dpr);return;}
  gl.viewport(0,0,cv.width,cv.height);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(diceGL.prog);
  const aspect=w/h,fov=32*Math.PI/180,dist=7;
  const f=1/Math.tan(fov/2),near=0.1,far=30;
  const proj=new Float32Array([f/aspect,0,0,0, 0,f,0,0,
    0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0]);
  const worldH=2*dist*Math.tan(fov/2);
  const order=[...diceState.dice].filter(d=>d.delay<=0).sort((a,b)=>a.y-b.y);
  for(const d of order){
    const buf=diceGLBuffer(d.type.id,d.geom);
    const rad=d.R/h*worldH;
    const xw=(d.x/w-0.5)*worldH*aspect;
    const yw=(0.5-d.y/h)*worldH+(d.z/h)*worldH*0.92;
    const zw=-dist+(d.z/h)*worldH*0.30;
    const q=d.q,[qw,qx,qy,qz]=q;
    const rot=[1-2*(qy*qy+qz*qz),2*(qx*qy+qz*qw),2*(qx*qz-qy*qw),
      2*(qx*qy-qz*qw),1-2*(qx*qx+qz*qz),2*(qy*qz+qx*qw),
      2*(qx*qz+qy*qw),2*(qy*qz-qx*qw),1-2*(qx*qx+qy*qy)];
    // rot è già in ordine column-major: le colonne vanno passate
    // così come sono. Trasporle rendeva l'orientamento inverso
    // (faccia dominante diversa dal risultato).
    const model=new Float32Array([
      rot[0]*rad,rot[1]*rad,rot[2]*rad,0,
      rot[3]*rad,rot[4]*rad,rot[5]*rad,0,
      rot[6]*rad,rot[7]*rad,rot[8]*rad,0,
      xw,yw,zw,1]);
    gl.uniformMatrix4fv(diceGL.loc.uMvp,false,diceMatMul(proj,model));
    gl.uniformMatrix3fv(diceGL.loc.uRot,false,new Float32Array(rot));
    gl.uniform3fv(diceGL.loc.uColor,
      diceState.material==='ossidiana'?diceHslRgb(260,0.25,0.10)
      :diceState.material==='perla'?diceHslRgb(diceState.customHue??d.type.hue,0.35,0.78)
      :diceState.material==='oro'?diceHslRgb(44,0.85,0.42)
      :diceHslRgb(diceState.customHue??d.type.hue,0.82,0.36));
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,buf.tex);
    gl.uniform1i(diceGL.loc.uTex,0);
    const bind=(loc,b,size)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);};
    bind(diceGL.loc.aPos,buf.pos,3);bind(diceGL.loc.aNor,buf.nor,3);
    bind(diceGL.loc.aUv,buf.uv,2);
    gl.uniform1f(diceGL.loc.uLine,0);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
    gl.drawArrays(gl.TRIANGLES,0,buf.count);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    bind(diceGL.loc.aPos,buf.lines,3);
    gl.uniform1f(diceGL.loc.uLine,1);
    gl.drawArrays(gl.LINES,0,buf.lineCount);
  }
}
function diceDrawFallback(cv,w,h,dpr){
  // Senza WebGL: proiezione ortografica corretta, numeri piccoli
  // solo sulle facce ben rivolte alla camera.
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  const light=DV.norm([-0.42,0.72,0.62]);
  for(const d of diceState.dice){
    if(d.delay>0)continue;
    const cy=d.y-d.z*0.92;
    const verts=d.geom.verts.map(v=>{const r=diceQuatRot(d.q,v);
      const sc=1/(1-r[2]*0.10);
      return[d.x+r[0]*d.R*sc,cy-r[1]*d.R*sc];});
    const faces=d.geom.faces.map(f=>{
      const n=diceQuatRot(d.q,f.n);
      return{f,n,vis:n[2]};}).filter(x=>x.vis>0.02)
      .sort((a,b)=>a.vis-b.vis);
    for(const{f,n,vis}of faces){
      const pts=f.idx.map(i=>verts[i]);
      const shade=0.5+0.5*Math.max(0,DV.dot(n,light));
      ctx.beginPath();
      pts.forEach((pt,i)=>i?ctx.lineTo(pt[0],pt[1]):ctx.moveTo(pt[0],pt[1]));
      ctx.closePath();
      ctx.fillStyle=diceState.material==='ossidiana'?`hsl(260 25% ${8+shade*14}%)`
        :diceState.material==='perla'?`hsl(${diceState.customHue??d.type.hue} 35% ${62+shade*24}%)`
        :diceState.material==='oro'?`hsl(44 85% ${30+shade*26}%)`
        :`hsl(${diceState.customHue??d.type.hue} 58% ${20+shade*28}%)`;ctx.fill();
      ctx.lineJoin='round';ctx.lineWidth=1.3;
      ctx.strokeStyle='rgba(255,255,255,.45)';ctx.stroke();
      if(vis>0.55){
        const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length;
        const cyy=pts.reduce((s,p)=>s+p[1],0)/pts.length;
        let inr=1e9;
        for(let k=0;k<pts.length;k++){
          const a=pts[k],b=pts[(k+1)%pts.length];
          const vx=b[0]-a[0],vy=b[1]-a[1],L=Math.hypot(vx,vy)||1;
          inr=Math.min(inr,Math.abs((cx-a[0])*vy-(cyy-a[1])*vx)/L);}
        const fs=Math.min(d.R*0.46,inr*(f.label.length>1?1.25:1.45));
        if(fs>9){
          ctx.font=`800 ${fs}px system-ui,Roboto,Arial,sans-serif`;
          ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.fillStyle='#fff8ea';ctx.fillText(f.label,cx,cyy);
        }
      }
    }
  }
}
let diceCanvasSizeCache=null;
function diceResize(){diceCanvasSizeCache=diceCanvasSize();const{w,h}=diceCanvasSizeCache;
  for(const d of diceState.dice){d.x=Math.max(d.R,Math.min(w-d.R,d.x));
    d.y=Math.max(d.R,Math.min(h-150-d.R,d.y));}
  if(!$('dice3d').hidden)diceDraw();}
function openDice(){
  document.body.classList.add('dice-open');
  $('dice3d').hidden=false;diceRenderControls();diceResize();
  if(!diceState.dice.length)diceDraw();
  $('dice-roll').focus({preventScroll:true});
}
function closeDice(){
  document.body.classList.remove('dice-open');
  cancelAnimationFrame(diceState.raf);diceState.rolling=false;
  $('dice3d').hidden=true;const b=$('btn-dice');if(b)b.focus({preventScroll:true});
}
bindClick('btn-dice',openDice);
bindClick('dice-close',closeDice);
bindClick('dice-roll',diceRoll);
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-dice-type]');
  if(t){diceState.type=t.dataset.diceType;diceRenderControls();return;}
  const s=e.target.closest&&e.target.closest('[data-dice-step]');
  if(s){const[k,delta]=s.dataset.diceStep.split(':');
    if(k==='qty')diceState.qty=Math.max(1,Math.min(10,diceState.qty+ +delta));
    else diceState.mod=Math.max(-10,Math.min(10,diceState.mod+ +delta));
    diceRenderControls();}
});
document.addEventListener('keydown',e=>{
  if($('dice3d').hidden)return;
  if(e.key==='Escape')closeDice();
  if(e.key===' '&&document.activeElement===$('dice-roll'))return;
});
let diceResizeT=0;
window.addEventListener('resize',()=>{clearTimeout(diceResizeT);
  diceResizeT=setTimeout(()=>{diceCanvasSizeCache=null;
    if(!$('dice3d').hidden)diceResize();},120);});
window.__dice3d={geometry:diceGeometry,state:()=>diceState,roll:diceRoll,open:openDice};


/* ============================================================
   Aggiunte «Fai tutto» (Luca, 2026-12-23): pacchetti rapido,
   medio e ambizioso in cicli separati, un solo caricamento.
   Identità intatta: scheda esatta, finestrelle stessa forma,
   slider Mano/Penna/Gomma, tavolo scuro liquid glass.
   Niente account, niente costi, master può sempre correggere.
   ============================================================ */
const APP_VERSION='2026-12-23-tutto';
function buzz(pattern){try{if(state.settings&&state.settings.vibrate
  &&navigator.vibrate)navigator.vibrate(pattern);}catch(e){}}
/* --- IndexedDB: specchio robusto, localStorage resta il
   percorso sincrono di avvio. Migrazione: se IDB è vuoto ci
   scrive lo stato attuale; se IDB è più recente (altro
   browser pulito ma IDB rimasto) lo adotta e ridisegna. --- */
let idbDb=null,idbTimer=null;
function idbOpen(){return new Promise((res,rej)=>{
  if(!window.indexedDB)return rej(new Error('no idb'));
  const rq=indexedDB.open('scheda-interattiva',1);
  rq.onupgradeneeded=()=>{rq.result.createObjectStore('kv');};
  rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error);});}
async function idbInit(){
  try{ idbDb=await idbOpen();
    const stored=await new Promise((res,rej)=>{
      const rq=idbDb.transaction('kv').objectStore('kv').get(STORE_KEY);
      rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error);});
    if(stored&&typeof stored==='object'){
      const clean=sanitizeState(stored,[]);
      if(clean&&(clean.savedAt||0)>(state.savedAt||0)
         &&JSON.stringify(clean.characters)!==JSON.stringify(state.characters)){
        state=clean; resetTransient(); renderLabels();
        if(currentSheet)renderSheet(currentSheet,true);
        showToast('Personaggi recuperati dalla copia di sicurezza del browser (IndexedDB).');
        flushSave(true); return;
      }
    }
    idbMirror(true);
  }catch(e){/* localStorage resta sufficiente, dichiarato in Strumenti */}
}
function idbMirror(now){
  if(!idbDb)return;
  clearTimeout(idbTimer);
  const write=()=>{try{
    idbDb.transaction('kv','readwrite').objectStore('kv')
      .put(JSON.parse(JSON.stringify(state)),STORE_KEY);
  }catch(e){}};
  if(now)write(); else idbTimer=setTimeout(write,600);
}
/* --- Snapshot automatici: al massimo uno ogni 5 minuti di
   modifiche, 20 conservati, ripristino dal menu Strumenti.
   Lo snapshot precede le modifiche successive: è una rete,
   non un secondo annulla. --- */
let lastSnapshotAt=0;
function takeSnapshot(label){
  state.snapshots=[{at:Date.now(),label:label||'Automatico',
    active:state.active,
    characters:JSON.parse(JSON.stringify(state.characters))},
    ...(state.snapshots||[])].slice(0,20);
  // Tetto dimensione: gli snapshot non devono far esplodere
  // localStorage (ritratti inclusi): via i più vecchi oltre ~1,5 MB.
  while(state.snapshots.length>1
        &&JSON.stringify(state.snapshots).length>1500000)
    state.snapshots.pop();
  lastSnapshotAt=Date.now();
}
function snapshotMaybe(){
  if(Date.now()-lastSnapshotAt<5*60*1000)return;
  takeSnapshot('Automatico');
  // Riscrive includendo lo snapshot, senza ricorsione infinita:
  // lastSnapshotAt appena aggiornato blocca il secondo giro.
  try{localStorage.setItem(STORE_KEY,JSON.stringify(state));}catch(e){}
  idbMirror();
}
function restoreSnapshot(idx){
  const sn=(state.snapshots||[])[idx]; if(!sn)return;
  takeSnapshot('Prima del ripristino');
  state.characters=sn.characters.map(ch=>sanitizeCharacter(
    JSON.parse(JSON.stringify(ch))));
  state.active=Math.max(0,Math.min(state.characters.length-1,sn.active||0));
  resetTransient(); save(true); renderLabels();
  if(currentSheet)renderSheet(currentSheet,true);
  renderHud();
  announce('Snapshot ripristinato: '+(C().name||'Senza nome'));
  closeDialog();
}
/* --- Wake-lock di sessione --- */
let wakeLock=null;
async function applyWakeLock(){
  try{
    if(state.settings.wake&&navigator.wakeLock&&!wakeLock
       &&document.visibilityState==='visible'){
      wakeLock=await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release',()=>{wakeLock=null;});
    }else if(!state.settings.wake&&wakeLock){
      await wakeLock.release(); wakeLock=null;
    }
  }catch(e){wakeLock=null;}
}
document.addEventListener('visibilitychange',()=>applyWakeLock());
/* --- PWA: registrazione + avviso nuova versione (mai
   aggiornamento silenzioso: decide Luca). --- */
function registerPwa(){
  if(!('serviceWorker' in navigator))return;
  if(!/^https?:$/.test(location.protocol))return;
  navigator.serviceWorker.register('sw.js').then(reg=>{
    const prompt=worker=>{
      if(!worker)return;
      showUpdateBanner(()=>{worker.postMessage({type:'SKIP_WAITING'});});
    };
    if(reg.waiting&&navigator.serviceWorker.controller)prompt(reg.waiting);
    reg.addEventListener('updatefound',()=>{
      const nw=reg.installing; if(!nw)return;
      nw.addEventListener('statechange',()=>{
        if(nw.state==='installed'&&navigator.serviceWorker.controller)
          prompt(nw);});
    });
    let reloaded=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(reloaded)return; reloaded=true; location.reload();});
  }).catch(()=>{});
}
function showUpdateBanner(onUpdate){
  let b=$('update-banner');
  if(!b){b=document.createElement('div');b.id='update-banner';
    b.setAttribute('role','alert');document.body.appendChild(b);}
  b.innerHTML='<span>Nuova versione della scheda pronta.</span>'
    +'<button class="act" id="update-now">Aggiorna ora</button>'
    +'<button class="ghost" id="update-later">Dopo</button>';
  b.hidden=false;
  $('update-now').onclick=()=>{b.hidden=true;onUpdate();};
  $('update-later').onclick=()=>{b.hidden=true;
    announce('Aggiornamento rimandato: la versione attuale resta attiva.');};
  announce('Nuova versione della scheda pronta: puoi aggiornarla dalla striscia in basso.');
}
/* --- Ritratto: ridimensionato sul dispositivo, mai caricato
   fuori; cap dimensione per non gonfiare salvataggi/backup. --- */
function setPortraitFromFile(file){
  if(!file)return;
  const url=URL.createObjectURL(file);
  const img=new Image();
  img.onload=()=>{
    URL.revokeObjectURL(url);
    const side=256,scale=Math.min(1,side/Math.max(img.width,img.height));
    const cv=document.createElement('canvas');
    cv.width=Math.max(1,Math.round(img.width*scale));
    cv.height=Math.max(1,Math.round(img.height*scale));
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
    let data=cv.toDataURL('image/jpeg',0.82);
    if(data.length>260000)data=cv.toDataURL('image/jpeg',0.6);
    pushUndo('ritratto cambiato');
    update(ch=>{ch.portrait=data;});
    renderHud(); showTools();
    announce('Ritratto aggiornato per '+(C().name||'Senza nome'));
  };
  img.onerror=()=>{URL.revokeObjectURL(url);
    showToast('Immagine non leggibile: ritratto intatto.');};
  img.src=url;
}
/* --- Compendio: preferiti e «Aggiungi alla scheda» --- */
function compAddToSheet(item){
  const c=C(); if(!item)return;
  if(item.cat==='Incantesimi'){
    const sp=SPELLS_BY_ID[item.id];
    const free=c.spellRows.findIndex(r=>!r.name);
    if(free<0){showToast('Nessuna riga incantesimo libera: libera una riga a pagina 2.');return;}
    pushUndo('aggiunta di '+item.name);
    update(ch=>{ch.spellRows[free]={level:sp?sp.level:0,name:item.name,
      spellId:item.id,notes:''};});
    showToast(item.name+' aggiunto alla riga '+(free+1)+' di pagina 2.');
  }else if(item.cat==='Condizioni'){
    if(!CONDITION_NAMES.includes(item.name)){showToast('Condizione non riconosciuta.');return;}
    pushUndoOnce('condizioni modificate');
    update(ch=>{if(!ch.conditions.includes(item.name))ch.conditions.push(item.name);});
    showToast('Condizione attiva: '+item.name);
  }else if(item.cat==='Talenti'||item.cat==='Homebrew'&&/talent/i.test(item.sub)){
    pushUndo('talento aggiunto');
    update(ch=>{ch.feats=(ch.feats?ch.feats.replace(/\n*$/,'\n'):'')+item.name;});
    showToast(item.name+' aggiunto ai Talenti.');
  }else if(item.cat==='Equipaggiamento'||item.cat==='Servizi'){
    pushUndo('equipaggiamento aggiunto');
    update(ch=>{ch.equipment=(ch.equipment?ch.equipment.replace(/\n*$/,'\n'):'')+item.name;});
    showToast(item.name+' aggiunto all’equipaggiamento.');
  }else if(item.cat==='Lingue'){
    pushUndo('lingua aggiunta');
    update(ch=>{ch.languages=ch.languages?ch.languages+', '+item.name:item.name;});
    showToast(item.name+' aggiunta alle Lingue.');
  }else{
    pushUndo('nota dal compendio');
    update(ch=>{ch.sessionNotes=(ch.sessionNotes?ch.sessionNotes.replace(/\n*$/,'\n'):'')
      +'• '+item.name+' ('+item.cat+')';});
    showToast(item.name+' annotato nelle note di sessione (Strumenti).');
  }
  buzz(15);
}
document.addEventListener('click',e=>{
  const fav=e.target.closest&&e.target.closest('[data-comp-fav]');
  if(fav){const k=fav.dataset.compFav;
    state.compFav=(state.compFav||[]).includes(k)
      ?state.compFav.filter(x=>x!==k):[k,...(state.compFav||[])];
    save(); if(compDetail)compRenderDetail(compDetail);
    announce(state.compFav.includes(k)?'Aggiunta ai preferiti':'Rimossa dai preferiti');
    return;}
  const add=e.target.closest&&e.target.closest('[data-comp-add]');
  if(add&&compById[add.dataset.compAdd])compAddToSheet(compById[add.dataset.compAdd]);
});


/* --- Modalità combattimento: lente rapida sopra la scheda,
   la scheda resta la casa. Economia azioni e round/effetti
   sono promemoria: il master può sempre correggere a mano. --- */
let hudOpen=false;
function toggleHud(force){
  hudOpen=force!=null?force:!hudOpen;
  const hud=$('combat-hud'); if(hud)hud.hidden=!hudOpen;
  const b=$('btn-combat');
  if(b)b.setAttribute('aria-pressed',String(hudOpen));
  if(hudOpen)renderHud();
}
function renderHud(){
  const hud=$('combat-hud'); if(!hud||!hudOpen)return;
  const c=C();
  const slots=c.slotsTotal.map((t,i)=>t?`<span class="hud-slot" title="Slot ${i+1}°">${i+1}° ${'●'.repeat(t-c.slotsSpent[i])}${'○'.repeat(c.slotsSpent[i])}</span>`:'').join('');
  const eco=c.economy||{};
  const ecoBtn=(k,label)=>`<button class="hud-eco${eco[k]?' used':''}" data-hud="eco" data-arg="${k}" aria-pressed="${!!eco[k]}">${label}${eco[k]?' ✓':''}</button>`;
  const effects=(c.effects||[]).map((e,i)=>
    `<span class="hud-effect">${esc(e.name)}${e.rounds?' · '+e.rounds+' round':''}
     <button data-hud="effect-del" data-arg="${i}" aria-label="Rimuovi effetto ${esc(e.name)}">✕</button></span>`).join('');
  hud.innerHTML=`
   <div class="hud-main">
    ${c.portrait?`<img class="hud-thumb" src="${c.portrait}" alt="">`:''}
    <div class="hud-id"><strong>${esc(c.name||'Senza nome')}</strong>
      <small>CA ${c.armorClass} · Iniz. ${signed(D.initiative(c))} · Perc. passiva ${D.passive(c)}</small></div>
    <div class="hud-hp"><button data-hud="hp" data-arg="-1" aria-label="Un danno">−</button>
      <strong>${c.hpCurrent}/${c.hpMax}${c.hpTemp?' +'+c.hpTemp:''}</strong>
      <button data-hud="hp" data-arg="1" aria-label="Una cura">+</button></div>
    <button class="hud-close" data-hud="close" aria-label="Chiudi combattimento">✕</button>
   </div>
   <div class="hud-row">
     <button data-hud="initiative">Tira iniziativa</button>
     <button data-hud="open" data-arg="pf">PF e condizioni${c.conditions.length?' ('+c.conditions.length+')':''}</button>
     ${c.concentration?`<span class="hud-conc">Concentrazione: ${esc(c.concentration)}</span>`:''}
     ${slots}
   </div>
   <div class="hud-row">${ecoBtn('action','Azione')}${ecoBtn('bonus','Bonus')}
     ${ecoBtn('reaction','Reazione')}${ecoBtn('move','Movimento')}
     <span class="hud-round">Round ${state.combatRound||0}</span>
     <button data-hud="next-turn" class="hud-next">Prossimo turno ▸</button>
   </div>
   ${effects?`<div class="hud-row">${effects}</div>`:''}
   <form class="hud-row" id="hud-effect-form">
     <input id="hud-effect-name" placeholder="Effetto (es. Benedizione)" aria-label="Nome effetto" autocomplete="off">
     <input id="hud-effect-rounds" type="number" min="0" max="999" value="10" aria-label="Round rimasti">
     <button type="submit">Aggiungi effetto</button>
   </form>`;
  const form=$('hud-effect-form');
  if(form)form.onsubmit=e=>{e.preventDefault();
    const name=$('hud-effect-name').value.trim(); if(!name)return;
    const rounds=Math.max(0,Math.min(999,parseInt($('hud-effect-rounds').value)||0));
    pushUndoOnce('effetti modificati');
    update(ch=>{ch.effects=[...(ch.effects||[]),{name:name.slice(0,120),rounds,note:''}].slice(0,30);});
    renderHud(); announce('Effetto aggiunto: '+name+(rounds?' per '+rounds+' round':''));};
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-hud]'); if(!b)return;
  const c=C(),act=b.dataset.hud,arg=b.dataset.arg;
  if(act==='close')toggleHud(false);
  else if(act==='hp'){const d=+arg;pushUndoOnce(d<0?'danni da HUD':'cura da HUD');
    update(ch=>{if(d<0){const ab=Math.min(ch.hpTemp,1);ch.hpTemp-=ab;
        ch.hpCurrent=Math.max(0,ch.hpCurrent-(1-ab));
        if(ch.hpCurrent===0)ch.concentration='';}
      else ch.hpCurrent=Math.min(ch.hpMax,ch.hpCurrent+1);});
    buzz(d<0?[40,30,40]:25);renderHud();}
  else if(act==='initiative'){const r=rollD20('Iniziativa',D.initiative(c));
    logRoll(r);showToast('Iniziativa: '+r.total+' ('+r.detail+')');buzz(20);}
  else if(act==='open')openSheet(arg);
  else if(act==='eco'){pushUndoOnce('economia azioni');
    update(ch=>{ch.economy={...ch.economy,[arg]:!ch.economy[arg]};});renderHud();}
  else if(act==='effect-del'){pushUndoOnce('effetti modificati');
    update(ch=>{ch.effects.splice(+arg,1);});renderHud();}
  else if(act==='next-turn'){
    pushUndo('nuovo turno');
    const expired=[];
    update(ch=>{
      ch.economy={action:false,bonus:false,reaction:false,move:false};
      ch.effects=(ch.effects||[]).flatMap(ef=>{
        if(ef.rounds>0){const left=ef.rounds-1;
          if(left===0){expired.push(ef.name);return[];}
          return[{...ef,rounds:left}];}
        return[ef];});
    });
    state.combatRound=(state.combatRound||0)+1; save(); renderHud(); buzz(30);
    announce('Round '+state.combatRound+'. Economia azioni ripristinata.'
      +(expired.length?' Effetti scaduti: '+expired.join(', ')+'.':'')
      +(C().concentration?' Concentrazione attiva: '+C().concentration+'.':'')
      +(C().conditions.length?' Condizioni: '+C().conditions.join(', ')+'.':''));
  }
});
/* --- Dadi: opzioni, flick, suono opzionale --- */
let diceAudio=null;
function diceClack(){
  if(!state.settings.sound)return;
  try{
    diceAudio=diceAudio||new (window.AudioContext||window.webkitAudioContext)();
    const t=diceAudio.currentTime;
    [0,0.07,0.15].forEach((off,i)=>{
      const o=diceAudio.createOscillator(),g=diceAudio.createGain();
      o.type='triangle';o.frequency.value=900-i*220+Math.random()*160;
      g.gain.setValueAtTime(0.12/(i+1),t+off);
      g.gain.exponentialRampToValueAtTime(0.001,t+off+0.06);
      o.connect(g).connect(diceAudio.destination);
      o.start(t+off);o.stop(t+off+0.07);});
  }catch(e){}
}
function renderDiceExtra(){
  document.querySelectorAll('[data-dice-mode]').forEach(b=>
    b.setAttribute('aria-pressed',String(b.dataset.diceMode===diceState.mode)));
  document.querySelectorAll('[data-dice-material]').forEach(b=>
    b.setAttribute('aria-pressed',String(b.dataset.diceMaterial===diceState.material)));
  const s=$('dice-sound');
  if(s)s.setAttribute('aria-pressed',String(!!state.settings.sound));
}
document.addEventListener('click',e=>{
  const m=e.target.closest&&e.target.closest('[data-dice-mode]');
  if(m){diceState.mode=m.dataset.diceMode;
    if(diceState.mode!=='normal'&&diceState.type!=='d20')diceState.type='d20';
    diceRenderControls();renderDiceExtra();
    announce(diceState.mode==='adv'?'Vantaggio: due d20, resta il più alto'
      :diceState.mode==='dis'?'Svantaggio: due d20, resta il più basso':'Tiro normale');
    return;}
  const mat=e.target.closest&&e.target.closest('[data-dice-material]');
  if(mat){diceState.material=mat.dataset.diceMaterial;renderDiceExtra();
    if(diceState.dice.length)diceDraw();return;}
  if(e.target.closest&&e.target.closest('#dice-sound')){
    state.settings.sound=!state.settings.sound;save();renderDiceExtra();
    announce('Suono dadi '+(state.settings.sound?'attivo':'spento'));
    if(state.settings.sound)diceClack();}
});
/* Flick: trascina sulla scheda a dadi aperti e rilascia.
   Solo dito/penna fuori dalla capsula; niente conflitti con
   zoom scheda perché la sezione dadi è sopra e modale. */
let flickTrack=null;
document.addEventListener('pointerdown',e=>{
  if($('dice3d').hidden)return;
  if(e.target.closest('.dice-panel')||e.target.closest('#dice-result'))return;
  flickTrack={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),
    pts:[{x:e.clientX,y:e.clientY,t:performance.now()}]};
});
document.addEventListener('pointermove',e=>{
  if(!flickTrack||e.pointerId!==flickTrack.id)return;
  flickTrack.pts.push({x:e.clientX,y:e.clientY,t:performance.now()});
  if(flickTrack.pts.length>12)flickTrack.pts.shift();
});
document.addEventListener('pointerup',e=>{
  if(!flickTrack||e.pointerId!==flickTrack.id)return;
  const pts=flickTrack.pts; flickTrack=null;
  const a=pts[0],b=pts[pts.length-1];
  const dt=Math.max(16,b.t-a.t);
  const vx=(b.x-a.x)/dt,vy=(b.y-a.y)/dt; // px/ms
  if(Math.hypot(b.x-a.x,b.y-a.y)>36&&Math.hypot(vx,vy)>0.15)
    diceRoll({vx,vy});
});
document.addEventListener('pointercancel',()=>{flickTrack=null;});
/* --- Penna: alternative toccando la parola + dizionario
   personale imparato dalle correzioni confermate. --- */
function wordAlternatives(word){
  const dict=ocrDictionary(); const out=new Set();
  const n=ocrNormalizeWord(word);
  const personal=state.personalDict||{};
  if(personal[n])out.add(personal[n]);
  dict.forEach(w=>{const wn=ocrNormalizeWord(w);
    if(wn[0]!==n[0])return;
    const cap=word.length>=8?2:1;
    if(editDistance(n,wn,cap)<=cap)out.add(applyCasePattern(word,w));});
  return [...out].filter(w=>w.toLowerCase()!==word.toLowerCase()).slice(0,6);
}
function renderPenWordChips(text){
  const box=$('pen-alternatives'); if(!box||!text)return;
  const words=String(text).split(/\s+/).filter(Boolean);
  if(words.length<1)return;
  const row=document.createElement('div');
  row.className='pen-words'; row.setAttribute('aria-label','Parole riconosciute: tocca per alternative');
  words.forEach((w,i)=>{
    const b=document.createElement('button');
    b.type='button';b.className='ghost pen-word';b.textContent=w;
    b.setAttribute('aria-label','Alternative per '+w);
    b.onclick=()=>{
      const alts=wordAlternatives(w);
      if(!alts.length){penMsg('Nessuna alternativa per «'+w+'»: correggila nel riquadro, la imparerò.');return;}
      box.querySelectorAll('.pen-word-alts').forEach(x=>x.remove());
      const altRow=document.createElement('div');
      altRow.className='row pen-word-alts';
      alts.forEach(a=>{
        const ab=document.createElement('button');
        ab.type='button';ab.className='ghost pen-alt';ab.textContent=a;
        ab.onclick=()=>{
          const cur=$('pen-transcript').value.split(/\s+/);
          if(cur[i]!=null)cur[i]=a;
          $('pen-transcript').value=cur.join(' ');
          penState.transcriptDirty=true;
          learnPersonalDict(a);
          renderPenWordChips($('pen-transcript').value);
          penMsg('Parola sostituita con «'+a+'».');};
        altRow.appendChild(ab);});
      box.appendChild(altRow);
    };
    row.appendChild(b);
  });
  box.appendChild(row);
}
function learnPersonalDict(text){
  if(!text)return;
  state.personalDict=state.personalDict||{};
  let changed=false;
  String(text).split(/[^A-Za-zÀ-ÖØ-öø-ÿ']+/).filter(w=>w.length>=3)
    .forEach(w=>{
      const key=ocrNormalizeWord(w);
      // Impara solo parole non già nel dizionario di gioco:
      // sono i nomi propri e le parole rare di Luca.
      if(!ocrDictionary().has(w.toLowerCase())
         &&state.personalDict[key]!==w){
        state.personalDict[key]=w;changed=true;}});
  const keys=Object.keys(state.personalDict);
  if(keys.length>1000)keys.slice(0,keys.length-1000)
    .forEach(k=>delete state.personalDict[k]);
  if(changed){ocrDictCache=null;save();}
}
/* --- Export PDF compilato: PDF vero generato sul dispositivo,
   niente librerie. Testo WinAnsi, due pagine riepilogo. --- */
function pdfEscape(s){
  return String(s||'').replace(/[^\x20-\x7E\xA0-\xFF]/g,'?')
    .replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
}
function buildCharacterPdf(c){
  const lines=[];
  const add=(t,size,bold,gap)=>lines.push({t:String(t||''),size:size||11,bold:!!bold,gap:gap||4});
  add(c.name||'Senza nome',22,true,8);
  add([c.species,c.clazz,c.subclass].filter(Boolean).join(' · ')
    +' — livello '+c.level+' · '+c.background,12,false,10);
  add('CA '+c.armorClass+(c.shield?' (scudo)':'')+' · PF '+c.hpCurrent+'/'+c.hpMax
    +(c.hpTemp?' +'+c.hpTemp+' temp.':'')+' · Iniziativa '+signed(D.initiative(c))
    +' · Velocità '+c.speed+' · Taglia '+c.size,11,true);
  add('Competenza '+signed(c.profBonus)+' · Percezione passiva '+D.passive(c)
    +' · CD incantesimi '+D.spellDc(c)+' · Attacco incantesimi '+signed(D.spellAttack(c)),11);
  add('',11,false,6);
  ABILITIES.forEach((a,i)=>{
    const skills=SKILLS.filter(s=>s[1]===i)
      .map(s=>s[0]+' '+signed(D.skill(c,s[0]))).join(' · ');
    add(a+' '+c.scores[i]+' ('+signed(D.mod(c,i))+') · TS '+signed(D.save(c,i))
      +(c.saveProf.includes(i)?' ●':''),11,true,2);
    if(skills)add('   '+skills,10,false,6);
  });
  if(c.conditions.length)add('Condizioni: '+c.conditions.join(', '),11,true);
  if(c.concentration)add('Concentrazione: '+c.concentration,11,true);
  add('',11,false,6); add('Armi e trucchetti da combattimento',13,true,6);
  c.weapons.filter(w=>w.name).forEach(w=>
    add(w.name+' · '+w.bonus+' · '+w.damage+(w.notes?' · '+w.notes:''),11));
  add('',11,false,6); add('Incantesimi preparati',13,true,6);
  add('Slot totali: '+c.slotsTotal.map((t,i)=>t?(i+1)+'°:'+(t-c.slotsSpent[i])+'/'+t:'')
    .filter(Boolean).join(' · '),11);
  c.spellRows.filter(r=>r.name).forEach(r=>
    add((r.level===0?'Trucchetto':'Livello '+r.level)+' · '+r.name
      +(r.notes?' — '+r.notes:''),11));
  const block=(title,text)=>{if(!text)return;add('',11,false,6);
    add(title,13,true,6);
    String(text).split('\n').forEach(l=>add(l,11));};
  block('Privilegi di classe',c.classFeatures);
  block('Tratti della specie',c.speciesTraits);
  block('Talenti',c.feats);
  block('Addestramento',c.training);
  block('Equipaggiamento',c.equipment);
  block('Sintonia',c.attunement);
  block('Lingue',c.languages);
  block('Aspetto',c.appearance);
  block('Storia e tratti',c.story);
  if(c.alignment)add('Allineamento: '+c.alignment,11);
  add('Monete: '+c.coins.map((n,i)=>n+' '+['MR','MA','ME','MO','MP'][i]).join(' · '),11);
  block('Note di sessione',c.sessionNotes);
  // Impagina: A4, margini 48pt, wrap semplice a ~92 caratteri.
  const pages=[[]]; let y=794;
  const wrap=(t,size)=>{
    const max=Math.floor(500/(size*0.52)); const out=[];
    String(t).split('\n').forEach(part=>{
      let rest=part;
      while(rest.length>max){let cut=rest.lastIndexOf(' ',max);
        if(cut<20)cut=max; out.push(rest.slice(0,cut)); rest=rest.slice(cut).trim();}
      out.push(rest);});
    return out;};
  for(const l of lines){
    for(const part of wrap(l.t,l.size)){
      const h=l.size+ (part===l.t?l.gap:2);
      if(y-h<48){pages.push([]);y=794;}
      y-=h;
      pages[pages.length-1].push(
        'BT /F'+(l.bold?'2':'1')+' '+l.size+' Tf 48 '+y.toFixed(1)
        +' Td ('+pdfEscape(part)+') Tj ET');
    }
  }
  const objects=[];
  const addObj=body=>{objects.push(body);return objects.length;};
  const font1=addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const font2=addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const pageIds=[];
  const contentIds=pages.map(p=>{
    const stream=p.join('\n');
    return addObj('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');});
  const pagesId=objects.length+pages.length+1;
  pages.forEach((p,i)=>{
    pageIds.push(addObj('<< /Type /Page /Parent '+pagesId+' 0 R '
      +'/MediaBox [0 0 595 842] /Contents '+contentIds[i]+' 0 R '
      +'/Resources << /Font << /F1 '+font1+' 0 R /F2 '+font2+' 0 R >> >> >>'));});
  addObj('<< /Type /Pages /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')
    +'] /Count '+pageIds.length+' >>');
  const catalogId=addObj('<< /Type /Catalog /Pages '+pagesId+' 0 R >>');
  let pdf='%PDF-1.4\n'; const offsets=[0];
  objects.forEach((body,i)=>{
    offsets.push(pdf.length);
    pdf+=(i+1)+' 0 obj\n'+body+'\nendobj\n';});
  const xref=pdf.length;
  pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
  for(let i=1;i<=objects.length;i++)
    pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
  pdf+='trailer\n<< /Size '+(objects.length+1)+' /Root '+catalogId
    +' 0 R >>\nstartxref\n'+xref+'\n%%EOF';
  return new Blob([pdf],{type:'application/pdf'});
}
function downloadBlob(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function exportPdf(){
  try{
    downloadBlob(buildCharacterPdf(C()),
      'scheda-'+(norm(C().name||'personaggio').replace(/[^a-z0-9]+/g,'-')||'personaggio')+'.pdf');
    announce('PDF della scheda esportato');
  }catch(e){showToast('Export PDF non riuscito in questo browser.');}
}
/* --- Condivisione personaggio via link: JSON compresso nel
   frammento URL (mai inviato a un server: il frammento resta
   nel browser di chi apre). Import con conferma. --- */
async function shareLink(){
  try{
    const payload=JSON.stringify({app:'scheda-interattiva',version:4,
      characters:[C()],active:0,rollLog:[]});
    let encoded;
    if(window.CompressionStream){
      const stream=new Blob([payload]).stream()
        .pipeThrough(new CompressionStream('gzip'));
      const buf=new Uint8Array(await new Response(stream).arrayBuffer());
      let bin='';buf.forEach(b=>bin+=String.fromCharCode(b));
      encoded='g'+btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    }else{
      encoded='r'+btoa(unescape(encodeURIComponent(payload)))
        .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    }
    const link=location.origin+location.pathname+'#personaggio='+encoded;
    if(navigator.share){
      await navigator.share({title:'Scheda di '+(C().name||'personaggio'),url:link});
    }else if(navigator.clipboard){
      await navigator.clipboard.writeText(link);
      showToast('Link del personaggio copiato: chi lo apre può importarlo con conferma.');
    }else{
      prompt('Copia il link del personaggio:',link);
    }
    return link;
  }catch(e){
    if(e&&e.name!=='AbortError')
      showToast('Condivisione non riuscita: usa Esporta solo attivo dal menu.');
    return null;
  }
}
async function checkSharedCharacter(){
  const m=location.hash.match(/#personaggio=([gr][A-Za-z0-9_-]+)/);
  if(!m)return;
  try{
    const kind=m[1][0],b64=m[1].slice(1).replace(/-/g,'+').replace(/_/g,'/');
    const bin=atob(b64);let text;
    if(kind==='g'){
      const bytes=new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
      text=gzipTextFallback(btoa(bin));
    }else text=decodeURIComponent(escape(bin));
    const clean=sanitizeState(JSON.parse(text),[]);
    if(!clean||!clean.characters.length)throw new Error('vuoto');
    const ch=clean.characters[0];
    history.replaceState(null,'',location.pathname+location.search);
    showDialog('<h2>Personaggio condiviso</h2>'
      +'<p>Vuoi aggiungere <strong>'+esc(ch.name||'Senza nome')+'</strong> ('
      +esc([ch.species,ch.clazz].filter(Boolean).join(' '))+' '+ch.level
      +'°) ai tuoi personaggi? Non sostituisce nessuno.</p>'
      +'<div class="row"><button class="act" id="shared-add">Aggiungi</button>'
      +'<button class="ghost" onclick="closeDialog(false)">No, grazie</button></div>');
    $('shared-add').onclick=()=>{
      if(state.characters.length>=MAX_CHARACTERS){
        showToast('Massimo '+MAX_CHARACTERS+' personaggi.');return;}
      state.characters.push(ch);state.active=state.characters.length-1;
      resetTransient();save(true);renderLabels();closeDialog();
      announce('Personaggio aggiunto: '+(ch.name||'Senza nome'));};
  }catch(e){
    showToast('Link personaggio non leggibile: personaggi intatti.');
  }
}


/* --- Homebrew nel compendio: voci proprie cercabili come le
   altre, salvate nello stato (backup incluso). --- */
function saveHomebrew(name,sub,desc){
  name=String(name||'').trim().slice(0,160);
  if(!name)return false;
  const item={id:'hb-'+Date.now().toString(36),name,cat:'Homebrew',
    sub:String(sub||'Homebrew').trim().slice(0,120)||'Homebrew',
    summary:String(desc||'').trim().slice(0,400),
    desc:String(desc||'').trim().slice(0,20000)};
  state.homebrew=[item,...(state.homebrew||[])].slice(0,200);
  compItems=null;compById={}; // ricarica pigra alla prossima apertura
  save(true);
  return true;
}
function deleteHomebrew(id){
  state.homebrew=(state.homebrew||[]).filter(i=>i.id!==id);
  compItems=null;compById={};save(true);
}
/* --- Vista master in sola lettura: tutti i personaggi di
   questo dispositivo + eventuale gruppo ricevuto via sync.
   Nessuna modifica possibile da qui. --- */
let peerGroup=null;
function masterRows(chars,source){
  return '<h3>'+esc(source)+'</h3>'+chars.map(ch=>
    `<div class="char-row">${ch.portrait?`<img class="char-thumb" src="${ch.portrait}" alt="">`:''}
     <div class="grow"><strong>${esc(ch.name||'Senza nome')}</strong>
     <div class="meta">${esc([ch.species,ch.clazz].filter(Boolean).join(' '))} ${ch.level}°
     · CA ${ch.armorClass} · PF ${ch.hpCurrent}/${ch.hpMax}${ch.hpTemp?' +'+ch.hpTemp:''}
     · Iniz. ${signed(D.initiative(ch))} · Perc. passiva ${D.passive(ch)}</div>
     <div class="meta">${ch.conditions&&ch.conditions.length?'Condizioni: '+esc(ch.conditions.join(', '))+' · ':''}
     ${ch.concentration?'Concentrazione: '+esc(ch.concentration)+' · ':''}
     Slot liberi: ${ch.slotsTotal.map((t,i)=>t?(i+1)+'°:'+(t-ch.slotsSpent[i])+'/'+t:'').filter(Boolean).join(' ')||'—'}</div>
     </div></div>`).join('');
}
function showMaster(){
  showDialog('<h2>Vista master (sola lettura)</h2>'
    +'<p class="small">Round attuale: '+(state.combatRound||0)
    +'. Da qui non si modifica nulla: le correzioni restano sulle schede dei giocatori.</p>'
    +masterRows(state.characters,'Personaggi su questo dispositivo')
    +(peerGroup?masterRows(peerGroup.characters,
        'Gruppo collegato via sync · aggiornato '
        +new Date(peerGroup.at).toLocaleTimeString('it-IT'))
      :'<p class="small">Nessun gruppo collegato: usa Sync qui sotto per collegare telefono e tablet o il gruppo.</p>')
    +'<div class="row"><button class="ghost" data-tools="sync">Sync e collegamento</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}
/* --- Sync senza account: collegamento diretto tra dispositivi
   (WebRTC), nessun server nostro, nessun costo, dati cifrati
   dal canale WebRTC (DTLS). Serve lo scambio di due codici
   (offerta/risposta) via copia-incolla o link di messaggistica.
   Limiti onesti: entrambi i dispositivi devono essere online
   insieme; reti molto chiuse (NAT simmetrico) possono impedire
   il collegamento diretto senza un server TURN a pagamento,
   che non usiamo. Niente cloud: chiuso il collegamento, i
   dati restano solo sui dispositivi. --- */
let peer=null,peerChannel=null,peerRole=null,syncSendTimer=null;
function syncCodeEncode(obj){
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
    .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function syncCodeDecode(code){
  const b64=String(code||'').trim().replace(/-/g,'+').replace(/_/g,'/');
  return JSON.parse(decodeURIComponent(escape(atob(b64))));
}
function syncPayload(){
  return {type:'scheda-sync',at:Date.now(),active:state.active,
    combatRound:state.combatRound,
    characters:JSON.parse(JSON.stringify(state.characters)),
    extrasVaiTuttoA:JSON.parse(JSON.stringify(state.extrasVaiTuttoA||{})),extrasVaiTuttoB:JSON.parse(JSON.stringify(state.extrasVaiTuttoB||{}))};
}
function syncSendState(){
  if(!peerChannel||peerChannel.readyState!=='open')return;
  clearTimeout(syncSendTimer);
  syncSendTimer=setTimeout(()=>{
    try{peerChannel.send(JSON.stringify(syncPayload()));}catch(e){}
  },400);
}
function syncWireChannel(ch){
  peerChannel=ch;
  ch.onopen=()=>{announce('Sync collegata: invio lo stato dei personaggi.');
    showToast('Dispositivi collegati: sync attiva finché restano aperti.');
    syncSendState(); if(!$('dialog-backdrop').hidden)showSync();};
  ch.onclose=()=>{peerChannel=null;
    showToast('Sync chiusa: i personaggi restano salvati su questo dispositivo.');};
  ch.onmessage=ev=>{
    try{
      const msg=JSON.parse(ev.data);
      if(msg.type!=='scheda-sync')return;
      const clean=sanitizeState({characters:msg.characters,
        active:msg.active,rollLog:[],extrasVaiTuttoA:msg.extrasVaiTuttoA,extrasVaiTuttoB:msg.extrasVaiTuttoB},[]);
      if(!clean)return;
      peerGroup={characters:clean.characters,at:msg.at||Date.now()};
      announce('Gruppo aggiornato via sync: '
        +clean.characters.map(c=>c.name||'Senza nome').join(', '));
      if(!$('dialog-backdrop').hidden
         &&$('dialog').textContent.includes('Vista master'))showMaster();
    }catch(e){}
  };
}
function syncNewPeer(){
  if(peer){try{peer.close();}catch(e){}}
  peer=new RTCPeerConnection({iceServers:[
    {urls:'stun:stun.l.google.com:19302'}]});
  peer.ondatachannel=e=>syncWireChannel(e.channel);
  peer.onconnectionstatechange=()=>{
    if(['failed','disconnected','closed'].includes(peer.connectionState)
       &&peerChannel&&peerChannel.readyState!=='open')
      showToast('Collegamento sync non riuscito su questa rete: riprova o usa backup/link personaggio.');
  };
  return peer;
}
function syncWaitIce(pc){
  return new Promise(res=>{
    if(pc.iceGatheringState==='complete')return res();
    const t=setTimeout(res,4000);
    pc.addEventListener('icegatheringstatechange',()=>{
      if(pc.iceGatheringState==='complete'){clearTimeout(t);res();}});
  });
}
async function syncCreateOffer(){
  peerRole='host';
  const pc=syncNewPeer();
  syncWireChannel(pc.createDataChannel('scheda'));
  await pc.setLocalDescription(await pc.createOffer());
  await syncWaitIce(pc);
  return syncCodeEncode({kind:'offerta',sdp:pc.localDescription});
}
async function syncAcceptOffer(code){
  peerRole='guest';
  const data=syncCodeDecode(code);
  if(data.kind!=='offerta')throw new Error('codice non è un’offerta');
  const pc=syncNewPeer();
  await pc.setRemoteDescription(data.sdp);
  await pc.setLocalDescription(await pc.createAnswer());
  await syncWaitIce(pc);
  return syncCodeEncode({kind:'risposta',sdp:pc.localDescription});
}
async function syncAcceptAnswer(code){
  const data=syncCodeDecode(code);
  if(data.kind!=='risposta')throw new Error('codice non è una risposta');
  await peer.setRemoteDescription(data.sdp);
}
function showSync(){
  const connected=peerChannel&&peerChannel.readyState==='open';
  showDialog('<h2>Sync telefono ↔ tablet</h2>'
    +'<p class="small">Collegamento diretto tra i tuoi dispositivi, senza account '
    +'e senza server: i dati viaggiano cifrati tra i due browser. '
    +'Entrambi devono restare aperti e online; su reti molto chiuse '
    +'il collegamento diretto può fallire (in quel caso usa backup o link personaggio).</p>'
    +(connected?'<p><strong>Collegato.</strong> Le modifiche vengono inviate all’altro dispositivo.</p>'
      +'<div class="row"><button class="ghost" data-tools="sync-send">Invia ora lo stato</button>'
      +'<button class="ghost" data-tools="sync-close">Chiudi collegamento</button></div>'
      :`<h3>1 · Su questo dispositivo</h3>
       <div class="row"><button class="act" data-tools="sync-offer">Crea codice di collegamento</button></div>
       <textarea id="sync-code-out" rows="3" readonly placeholder="Qui comparirà il codice da mandare all’altro dispositivo" aria-label="Codice di collegamento"></textarea>
       <h3>2 · Sull’altro dispositivo</h3>
       <p class="small">Apri Strumenti → Sync, incolla il codice qui sotto e tocca «Rispondi»: ti darà un codice di risposta da incollare sul primo dispositivo.</p>
       <textarea id="sync-code-in" rows="3" placeholder="Incolla qui il codice ricevuto" aria-label="Codice ricevuto"></textarea>
       <div class="row">
         <button class="ghost" data-tools="sync-answer">Rispondi a un codice</button>
         <button class="ghost" data-tools="sync-complete">Completa con la risposta</button>
       </div>
       <div id="sync-msg" role="alert"></div>`)
    +'<div class="row"><button class="ghost" data-tools="vt-a">Tavolo e interfaccia</button>'
    +'<button class="ghost" data-tools="vt-b">Penna, dadi e compendio</button>'
    +'<button class="ghost" data-tools="vt-c">Cloud, Drive, QR e storico</button></div>'
    +'<div class="row"><button class="ghost" data-tools="master">Vista master</button>'
    +'<button class="act" data-tools="back">Torna agli Strumenti</button></div>');
}
const syncMsg=t=>{const el=$('sync-msg');if(el)el.innerHTML='<p>'+esc(t)+'</p>';announce(t);};
/* --- Menu Strumenti: tutto in un posto, dialoghi esistenti --- */
function fmtWhen(at){
  if(!at)return 'mai';
  const d=new Date(at);
  return d.toLocaleDateString('it-IT')+' '+d.toLocaleTimeString('it-IT',
    {hour:'2-digit',minute:'2-digit'});
}
function showTools(){
  const c=C(),st=state.settings;
  const tog=(key,label)=>`<div class="row"><span class="grow">${label}</span>
    <button class="ghost" data-tools="setting" data-arg="${key}" aria-pressed="${!!st[key]}">${st[key]?'Attivo ◆':'Spento ◇'}</button></div>`;
  const backupOld=!state.lastBackupAt
    ||Date.now()-state.lastBackupAt>14*24*3600*1000;
  showDialog('<h2>Strumenti e aggiunte</h2>'
    +'<h3>'+esc(c.name||'Senza nome')+'</h3>'
    +'<div class="row">'
    +(c.portrait?`<img class="char-thumb big" src="${c.portrait}" alt="Ritratto di ${esc(c.name||'personaggio')}">`:'')
    +'<label class="ghost file-label">Ritratto<input type="file" id="portrait-file" accept="image/*" hidden></label>'
    +(c.portrait?'<button class="ghost" data-tools="portrait-del">Rimuovi ritratto</button>':'')
    +'<button class="ghost" data-tools="pdf">Esporta PDF</button>'
    +'<button class="ghost" data-tools="share">Condividi link</button></div>'
    +'<h3>Al tavolo</h3>'
    +tog('wake','Schermo sempre acceso in sessione')
    +tog('vibrate','Vibrazione su dadi e PF')
    +'<div class="row"><button class="ghost" data-tools="master">Vista master</button>'
    +'<button class="ghost" data-tools="sync">Sync telefono ↔ tablet</button></div>'
    +'<h3>Note di sessione</h3>'
    +'<textarea id="session-notes" rows="4" aria-label="Note di sessione" '
    +'placeholder="Appunti della sessione, collegati a questo personaggio…">'
    +esc(c.sessionNotes||'')+'</textarea>'
    +'<div class="row"><button class="ghost" data-tools="notes-save">Salva note</button>'
    +'<button class="ghost" data-tools="notes-stamp">Aggiungi data e ora</button></div>'
    +'<h3>Homebrew nel compendio</h3>'
    +'<input type="text" id="hb-name" placeholder="Nome: Spada del crepuscolo" aria-label="Nome homebrew">'
    +'<input type="text" id="hb-sub" placeholder="Tipo: oggetto, talento…" aria-label="Tipo homebrew">'
    +'<textarea id="hb-desc" rows="3" placeholder="Descrizione completa…" aria-label="Descrizione homebrew"></textarea>'
    +'<div class="row hb-add-row"><button class="ghost" data-tools="hb-add">Aggiungi al compendio</button></div>'
    +((state.homebrew||[]).map(i=>`<div class="row"><span class="grow">${esc(i.name)} <small>${esc(i.sub)}</small></span>
       <button class="link" data-tools="hb-del" data-arg="${esc(i.id)}">Elimina</button></div>`).join(''))
    +'<h3>Sicurezza dei personaggi</h3>'
    +'<p class="small">Ultimo backup esportato: '+fmtWhen(state.lastBackupAt)+'.'
    +(backupOld?' <strong>È passato un po’: esporta un backup dal menu Personaggi.</strong>':'')
    +' Snapshot automatici conservati: '+((state.snapshots||[]).length)
    +' (uno ogni 5 minuti di modifiche, massimo 20).</p>'
    +'<div class="row"><button class="ghost" data-tools="snapshot-now">Snapshot ora</button></div>'
    +((state.snapshots||[]).map((sn,i)=>`<div class="row"><span class="grow">${esc(sn.label)} · ${fmtWhen(sn.at)} · ${esc((sn.characters[sn.active]||{}).name||'')}</span>
       <button class="link" data-tools="snapshot-restore" data-arg="${i}">Ripristina</button></div>`).join(''))
    +'<p class="small">Installazione: dal menu del browser scegli «Installa app» o '
    +'«Aggiungi a schermata Home». Dopo la prima apertura completa (compendio e penna inclusi) '
    +'funziona offline; le nuove versioni vengono annunciate, mai applicate in silenzio.</p>'
    +'<div class="row"><button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
  const pf=$('portrait-file');
  if(pf)pf.onchange=()=>setPortraitFromFile(pf.files[0]);
}
document.addEventListener('click',async e=>{
  const menu=e.target.closest&&e.target.closest('[data-menu]');
  if(menu&&menu.dataset.menu==='tools'){showTools();return;}
  if(menu&&menu.dataset.menu==='combat'){closeDialog();toggleHud(true);return;}
  const b=e.target.closest&&e.target.closest('[data-tools]');
  if(!b)return;
  const act=b.dataset.tools,arg=b.dataset.arg;
  if(act==='back')showTools();
  else if(act==='combat'){closeDialog();toggleHud(true);}
  else if(act==='vt-a'&&typeof vtAOpen==='function')vtAOpen();
  else if(act==='vt-b'&&typeof vtBOpen==='function')vtBOpen();
  else if(act==='vt-c'&&typeof vtCOpen==='function')vtCOpen();
  else if(act==='master')showMaster();
  else if(act==='sync')showSync();
  else if(act==='pdf')exportPdf();
  else if(act==='share')shareLink();
  else if(act==='setting'){
    state.settings[arg]=!state.settings[arg];save(true);
    if(arg==='wake')applyWakeLock();
    renderDiceExtra();showTools();
    announce('Impostazione '+(state.settings[arg]?'attiva':'spenta'));}
  else if(act==='portrait-del'){pushUndo('ritratto rimosso');
    update(ch=>{ch.portrait='';});renderHud();showTools();}
  else if(act==='notes-save'){
    pushUndoOnce('note di sessione');
    const v=$('session-notes').value.slice(0,TEXT_CAP_LONG);
    update(ch=>{ch.sessionNotes=v;});announce('Note di sessione salvate');}
  else if(act==='notes-stamp'){
    const ta=$('session-notes');
    ta.value=(ta.value?ta.value.replace(/\n*$/,'\n'):'')
      +'— '+new Date().toLocaleString('it-IT')+' —\n';ta.focus();}
  else if(act==='hb-add'){
    if(saveHomebrew($('hb-name').value,$('hb-sub').value,$('hb-desc').value)){
      announce('Voce homebrew aggiunta al compendio');showTools();}
    else announce('Dai un nome alla voce homebrew.');}
  else if(act==='hb-del'){deleteHomebrew(arg);showTools();
    announce('Voce homebrew eliminata');}
  else if(act==='snapshot-now'){takeSnapshot('Manuale');save(true);showTools();
    announce('Snapshot salvato');}
  else if(act==='snapshot-restore')restoreSnapshot(+arg);
  else if(act==='sync-send'){syncSendState();announce('Stato inviato');}
  else if(act==='sync-close'){
    if(peerChannel)try{peerChannel.close();}catch(err){}
    if(peer)try{peer.close();}catch(err){}
    peer=null;peerChannel=null;showSync();}
  else if(act==='sync-offer'){
    try{syncMsg('Creo il codice…');
      const code=await syncCreateOffer();
      $('sync-code-out').value=code;
      if(navigator.clipboard)await navigator.clipboard.writeText(code).catch(()=>{});
      syncMsg('Codice creato e copiato: mandalo all’altro dispositivo, poi incolla qui la sua risposta e tocca «Completa».');
    }catch(err){syncMsg('Creazione codice non riuscita su questo browser.');}}
  else if(act==='sync-answer'){
    try{syncMsg('Preparo la risposta…');
      const code=await syncAcceptOffer($('sync-code-in').value);
      $('sync-code-out').value=code;
      if(navigator.clipboard)await navigator.clipboard.writeText(code).catch(()=>{});
      syncMsg('Risposta creata e copiata: incollala sul primo dispositivo e tocca «Completa». Poi il collegamento parte da solo.');
    }catch(err){syncMsg('Codice non valido o collegamento non riuscito: controlla di averlo incollato intero.');}}
  else if(act==='sync-complete'){
    try{await syncAcceptAnswer($('sync-code-in').value);
      syncMsg('Risposta accettata: collegamento in corso…');
    }catch(err){syncMsg('Risposta non valida: controlla il codice incollato.');}}
});
/* --- Avvio aggiunte --- */
function tuttoInit(params){
  registerPwa();
  idbInit();
  applyWakeLock();
  renderDiceExtra();
  checkSharedCharacter();
  const bc=$('btn-combat');
  if(bc)bc.onclick=()=>toggleHud();
  if(params&&params.get('combattimento')==='1')toggleHud(true);
  // Promemoria backup: una volta, senza insistere.
  if(state.lastBackupAt&&Date.now()-state.lastBackupAt>14*24*3600*1000)
    setTimeout(()=>showToast('Ultimo backup oltre due settimane fa: esportane uno dal menu Personaggi.'),6000);
}

/* ===== Vai tutto: a-interface-table.js ===== */
'use strict';
/* ============================================================
   Vai-tutto A — Tavolo e interfaccia (snippet autonomo).
   NON modifica la base: si carica DOPO app.js e usa solo i
   globali esistenti (state, C, update, pushUndo, save,
   showDialog, closeDialog, showToast, esc, renderHud,
   toggleHud, diceState) con fallback difensivi se mancano.
   Apri con vtAOpen(). Nessun account, nessun costo, nessuna
   rete: tutto resta in questo browser.

   Persistenza: state.extrasVaiTuttoA + character.vaiTuttoA.
   ATTENZIONE integrazione: sanitizeExtras/sanitizeCharacter
   della base oggi SCARTANO i campi sconosciuti, quindi al
   ricaricamento quei due campi spariscono. Perciò lo snippet
   tiene anche un mirror in localStorage ('scheda-vta-v1') e
   lo riusa come fallback: così funziona già senza toccare
   la base. Integrazione pulita = far conservare i due campi
   ai sanitize e includerli nell'export (vedi report).
   Il master può sempre correggere ogni valore a mano:
   niente blocchi rigidi, solo avvisi.
   ============================================================ */

/* ---------- Costanti e logica pura (testabile in Node) ---------- */
var VTA_DAMAGE_TYPES = ['Acido','Contundenti','Freddo','Fuoco','Forza',
  'Fulmine','Necrotici','Perforanti','Veleno','Psichici','Radiosi',
  'Taglienti','Tuono'];
var VTA_COIN_NAMES = ['MR','MA','ME','MO','MP'];
var VTA_COIN_IN_MR = [1,10,50,100,1000]; /* come la base: totale in MR */
var VTA_LS_KEY = 'scheda-vta-v1';

function vtAClamp(v, min, max, def){
  var n = Number(v);
  if(!Number.isFinite(n)) return def;
  return Math.max(min, Math.min(max, n));
}
function vtAInt(v, min, max, def){ return Math.round(vtAClamp(v, min, max, def)); }
function vtAStr(v, cap){
  return typeof v === 'string' ? v.slice(0, cap || 200) : '';
}
function vtANorm(s){
  return String(s || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').trim();
}
function vtAId(prefix){
  return (prefix || 'vta') + '-' + Math.random().toString(36).slice(2, 9);
}
function vtAEsc(s){
  try {
    if(typeof esc === 'function') return esc(s);
  } catch(e) { /* base assente: escape locale */ }
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(ch){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
  });
}
function vtAFmt(n, dec){
  var v = Number(n) || 0;
  return v.toLocaleString('it-IT', {maximumFractionDigits: dec == null ? 2 : dec});
}

/* --- Sanitizzazione difensiva: qualsiasi dato sporco diventa
       un valore sicuro, mai un crash. --- */
function vtADefaultUi(){
  return {theme:'chiaro', diceHue:null, anim:'suave', dock:'basso',
    lefty:false, oneHand:false};
}
function vtASanitizeUi(raw){
  var u = vtADefaultUi(), r = (raw && typeof raw === 'object') ? raw : {};
  if(['chiaro','scuro','sistema'].indexOf(r.theme) >= 0) u.theme = r.theme;
  if(r.diceHue != null && Number.isFinite(Number(r.diceHue)))
    u.diceHue = ((Math.round(Number(r.diceHue)) % 360) + 360) % 360;
  if(['off','suave','vivace'].indexOf(r.anim) >= 0) u.anim = r.anim;
  if(['basso','sinistra','destra'].indexOf(r.dock) >= 0) u.dock = r.dock;
  u.lefty = !!r.lefty; u.oneHand = !!r.oneHand;
  return u;
}
function vtASanitizeInitiative(raw){
  if(!Array.isArray(raw)) return [];
  return raw.slice(0, 60).filter(function(e){
    return e && typeof e === 'object' && typeof e.name === 'string' && e.name.trim();
  }).map(function(e){
    return {
      id: vtAStr(e.id, 60) || vtAId('ini'),
      name: e.name.slice(0, 80),
      init: vtAInt(e.init, -20, 60, 0),
      dex: vtAInt(e.dex, -10, 20, 0),
      side: ['pg','alleato','nemico'].indexOf(e.side) >= 0 ? e.side : 'nemico',
      hp: vtAInt(e.hp, 0, 9999, 0),
      hpMax: vtAInt(e.hpMax, 0, 9999, 0),
      charIndex: vtAInt(e.charIndex, -1, 999, -1),
      note: vtAStr(e.note, 200)
    };
  });
}
function vtADefaultCharData(key, name, index){
  return {
    key: key || vtAId('pg'), name: vtAStr(name, 120),
    index: vtAInt(index, -1, 999, -1),
    timedEffects: [], resources: [],
    prepared: {limit: 0, selected: []},
    attacks: {multiMax: 1, multiUsed: 0, legendaryMax: 3,
      legendaryUsed: 0, note: ''},
    damageProfile: {resist: [], vulnerable: [], immune: []},
    carry: {items: [], capacityKg: 0, coinWeight: true}
  };
}
function vtASanitizeCharData(raw, key, name, index){
  var d = vtADefaultCharData(key, name, index);
  if(!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  if(typeof raw.key === 'string' && raw.key) d.key = raw.key.slice(0, 60);
  if(typeof raw.name === 'string') d.name = raw.name.slice(0, 120);
  d.index = vtAInt(raw.index, -1, 999, d.index);
  if(Array.isArray(raw.timedEffects))
    d.timedEffects = raw.timedEffects.slice(0, 30).filter(function(e){
      return e && typeof e === 'object' && typeof e.name === 'string' && e.name.trim();
    }).map(function(e){
      return {id: vtAStr(e.id, 60) || vtAId('eff'), name: e.name.slice(0, 120),
        rounds: vtAInt(e.rounds, 0, 999, 0),
        expiry: e.expiry === 'fine' ? 'fine' : 'inizio',
        note: vtAStr(e.note, 300)};
    });
  if(Array.isArray(raw.resources))
    d.resources = raw.resources.slice(0, 30).filter(function(r){
      return r && typeof r === 'object' && typeof r.name === 'string' && r.name.trim();
    }).map(function(r){
      var max = vtAInt(r.max, 0, 999, 0);
      return {id: vtAStr(r.id, 60) || vtAId('ris'), name: r.name.slice(0, 80),
        max: max, spent: vtAInt(r.spent, 0, Math.max(max, 999), 0),
        recover: ['breve','lungo','turno','manuale'].indexOf(r.recover) >= 0
          ? r.recover : 'lungo',
        note: vtAStr(r.note, 200)};
    });
  if(raw.prepared && typeof raw.prepared === 'object'){
    d.prepared.limit = vtAInt(raw.prepared.limit, 0, 60, 0);
    if(Array.isArray(raw.prepared.selected))
      d.prepared.selected = Array.from(new Set(
        raw.prepared.selected.filter(function(s){ return typeof s === 'string'; })
          .map(function(s){ return s.slice(0, 160); }))).slice(0, 60);
  }
  if(raw.attacks && typeof raw.attacks === 'object'){
    var a = raw.attacks;
    d.attacks.multiMax = vtAInt(a.multiMax, 1, 20, 1);
    d.attacks.multiUsed = vtAInt(a.multiUsed, 0, 99, 0);
    d.attacks.legendaryMax = vtAInt(a.legendaryMax, 0, 20, 3);
    d.attacks.legendaryUsed = vtAInt(a.legendaryUsed, 0, 99, 0);
    d.attacks.note = vtAStr(a.note, 300);
  }
  if(raw.damageProfile && typeof raw.damageProfile === 'object'){
    ['resist','vulnerable','immune'].forEach(function(k){
      var list = raw.damageProfile[k];
      d.damageProfile[k] = Array.isArray(list)
        ? VTA_DAMAGE_TYPES.filter(function(t){
            return list.some(function(x){ return vtANorm(x) === vtANorm(t); });
          })
        : [];
    });
    /* Un tipo in più liste: vince immunità > resistenza > vulnerabilità. */
    d.damageProfile.resist = d.damageProfile.resist.filter(function(t){
      return d.damageProfile.immune.indexOf(t) < 0; });
    d.damageProfile.vulnerable = d.damageProfile.vulnerable.filter(function(t){
      return d.damageProfile.immune.indexOf(t) < 0
        && d.damageProfile.resist.indexOf(t) < 0; });
  }
  if(raw.carry && typeof raw.carry === 'object'){
    d.carry.capacityKg = vtAClamp(raw.carry.capacityKg, 0, 9999, 0);
    d.carry.coinWeight = raw.carry.coinWeight !== false;
    if(Array.isArray(raw.carry.items))
      d.carry.items = raw.carry.items.slice(0, 80).filter(function(i){
        return i && typeof i === 'object' && typeof i.name === 'string' && i.name.trim();
      }).map(function(i){
        return {id: vtAStr(i.id, 60) || vtAId('ogg'), name: i.name.slice(0, 120),
          kg: vtAClamp(i.kg, 0, 9999, 0), qty: vtAInt(i.qty, 1, 9999, 1)};
      });
  }
  return d;
}
function vtASanitizeStore(raw){
  var s = {v: 1, ui: vtADefaultUi(), initiativeGroup: [],
    turnIndex: 0, round: 1, chars: {}};
  if(!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  s.ui = vtASanitizeUi(raw.ui);
  s.initiativeGroup = vtASanitizeInitiative(raw.initiativeGroup);
  s.turnIndex = s.initiativeGroup.length
    ? vtAInt(raw.turnIndex, 0, s.initiativeGroup.length - 1, 0) : 0;
  s.round = vtAInt(raw.round, 1, 9999, 1);
  if(raw.chars && typeof raw.chars === 'object' && !Array.isArray(raw.chars)){
    Object.keys(raw.chars).slice(0, 100).forEach(function(k){
      var d = vtASanitizeCharData(raw.chars[k], k);
      s.chars[d.key] = d;
    });
  }
  return s;
}

/* --- Danno con resistenze/vulnerabilità/immunità.
       override: 'auto' usa il profilo; gli altri valori sono
       la correzione del master e vincono sempre. --- */
function vtADamageCalc(amount, type, profile, override){
  var amt = Math.max(0, Math.round(Number(amount) || 0));
  var p = profile || {};
  var has = function(list){
    return Array.isArray(list) && list.some(function(t){
      return vtANorm(t) === vtANorm(type); });
  };
  var kind = 'normale';
  if(override && override !== 'auto') kind = override;
  else if(has(p.immune)) kind = 'immunita';
  else if(has(p.resist)) kind = 'resistenza';
  else if(has(p.vulnerable)) kind = 'vulnerabilita';
  var final = kind === 'immunita' ? 0
    : kind === 'resistenza' ? Math.floor(amt / 2)
    : kind === 'vulnerabilita' ? amt * 2 : amt;
  var label = kind === 'immunita' ? 'immune: nessun danno'
    : kind === 'resistenza' ? 'resistenza: metà (arrotondata per difetto)'
    : kind === 'vulnerabilita' ? 'vulnerabilità: danno raddoppiato'
    : 'danno pieno';
  return {amount: amt, type: type || '', kind: kind, final: final, label: label};
}

/* --- Monete: valore in MO e peso (50 monete = 0,45 kg circa). --- */
function vtACoinTotalMr(coins){
  var c = Array.isArray(coins) ? coins : [];
  return VTA_COIN_IN_MR.reduce(function(sum, v, i){
    return sum + Math.max(0, Math.round(Number(c[i]) || 0)) * v;
  }, 0);
}
function vtACoinValueMo(coins){ return vtACoinTotalMr(coins) / 100; }
function vtACoinCount(coins){
  var c = Array.isArray(coins) ? coins : [];
  return c.reduce(function(sum, n){ return sum + Math.max(0, Math.round(Number(n) || 0)); }, 0);
}
function vtACoinWeightKg(coins){ return vtACoinCount(coins) * 0.009; }
/* Spesa in MO: restituisce le nuove monete riordinate nelle
   denominazioni maggiori, o null se i fondi non bastano. */
function vtACoinSpendCalc(coins, moAmount){
  var costMr = Math.round((Number(moAmount) || 0) * 100);
  if(costMr <= 0) return null;
  var left = vtACoinTotalMr(coins) - costMr;
  if(left < 0) return null;
  var out = [0,0,0,0,0];
  for(var i = 4; i >= 0; i--){
    out[i] = Math.floor(left / VTA_COIN_IN_MR[i]);
    left -= out[i] * VTA_COIN_IN_MR[i];
  }
  return out;
}

/* --- Ingombro: capacità dichiarata e correggibile.
       Automatica = Forza × 7,5 kg (approssimazione kg del
       manuale); soglie variante ingombro a 1/3 e 2/3. --- */
function vtACarryCalc(character, charData){
  var c = character || {}, d = charData || vtADefaultCharData();
  var str = Array.isArray(c.scores) ? (Number(c.scores[0]) || 10) : 10;
  var capacity = d.carry.capacityKg > 0 ? d.carry.capacityKg : str * 7.5;
  var itemsKg = d.carry.items.reduce(function(sum, i){
    return sum + (Number(i.kg) || 0) * (Number(i.qty) || 1); }, 0);
  var coinsKg = d.carry.coinWeight ? vtACoinWeightKg(c.coins) : 0;
  var total = itemsKg + coinsKg;
  var status = total > capacity ? 'sovraccarico'
    : total > capacity * 2 / 3 ? 'fortemente ingombrato (variante)'
    : total > capacity / 3 ? 'ingombrato (variante)' : 'libero';
  return {capacityKg: capacity, auto: !(d.carry.capacityKg > 0),
    itemsKg: itemsKg, coinsKg: coinsKg, totalKg: total,
    pct: capacity > 0 ? Math.round(total / capacity * 100) : 0,
    status: status};
}

/* --- Iniziativa: ordine decrescente, spareggio Destrezza. --- */
function vtAInitiativeSort(list){
  return (Array.isArray(list) ? list.slice() : []).sort(function(a, b){
    return (b.init - a.init) || (b.dex - a.dex)
      || String(a.name).localeCompare(String(b.name), 'it');
  });
}
/* --- Effetti a scadenza: scala solo quelli con scadenza
       'inizio' o 'fine' secondo il momento; rounds 0 = senza
       scadenza automatica. Restituisce nuovi effetti + scaduti. --- */
function vtATickEffects(effects, when){
  var expired = [], out = [];
  (Array.isArray(effects) ? effects : []).forEach(function(e){
    if(e.expiry === when && e.rounds > 0){
      var left = e.rounds - 1;
      if(left <= 0){ expired.push(e.name); return; }
      out.push(Object.assign({}, e, {rounds: left}));
    } else out.push(e);
  });
  return {effects: out, expired: expired};
}
/* --- Risorse: riposo breve recupera 'breve', lungo anche
       'lungo'; 'turno' si azzera a inizio turno; 'manuale' mai. --- */
function vtAResourcesAfterRest(resources, kind){
  return (Array.isArray(resources) ? resources : []).map(function(r){
    var back = (kind === 'breve' && r.recover === 'breve')
      || (kind === 'lungo' && (r.recover === 'breve' || r.recover === 'lungo'))
      || (kind === 'turno' && r.recover === 'turno');
    return back ? Object.assign({}, r, {spent: 0}) : r;
  });
}
function vtAPreparedKey(row){
  return (Number(row && row.level) || 0) + ':' + vtANorm(row && row.name);
}

/* ---------- Accesso difensivo ai globali della base ---------- */
function vtABaseState(){
  try { return (typeof state !== 'undefined' && state) ? state : null; }
  catch(e){ return null; }
}
function vtAChar(){
  try {
    if(typeof C === 'function') return C() || null;
  } catch(e) { /* continua sotto */ }
  var s = vtABaseState();
  return s && Array.isArray(s.characters) ? (s.characters[s.active] || null) : null;
}
function vtACharacters(){
  var s = vtABaseState();
  return s && Array.isArray(s.characters) ? s.characters : [];
}
function vtAToast(msg){
  try { if(typeof showToast === 'function'){ showToast(msg); return; } }
  catch(e) { /* niente toast: resta il messaggio in dialog */ }
  vtALastMsg = msg;
}
function vtABaseSave(){
  try { if(typeof save === 'function') save(); } catch(e) { /* mirror sotto */ }
}
function vtARenderHud(){
  try { if(typeof renderHud === 'function') renderHud(); } catch(e) { /* HUD chiuso */ }
}
/* Modifica il personaggio attivo passando da update() della base
   (salva + ridisegna etichette/finestrella); fallback diretto. */
function vtAUpdateChar(fn){
  var done = false;
  try {
    if(typeof update === 'function'){ update(fn); done = true; }
  } catch(e) { done = false; }
  if(!done){
    var c = vtAChar();
    if(c) fn(c);
    vtABaseSave();
  }
  vtARenderHud();
}
function vtAPushBaseUndo(label){
  try { if(typeof pushUndo === 'function') pushUndo(label); }
  catch(e) { /* annulla Tavolo resta disponibile */ }
}

/* ---------- Store: extrasVaiTuttoA + character.vaiTuttoA + mirror ---------- */
var vtAStoreCache = null;
var vtALastMsg = '';
var vtAHistory = [];
var vtADiceOriginalHues = null;

function vtAReadMirror(){
  try {
    var raw = localStorage.getItem(VTA_LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch(e){ return null; }
}
function vtAEnsureStore(){
  if(vtAStoreCache) return vtAStoreCache;
  var s = vtABaseState();
  var fromState = s && s.extrasVaiTuttoA ? s.extrasVaiTuttoA : null;
  /* La base (sanitize) oggi scarta extrasVaiTuttoA al ricaricamento:
     se manca, il mirror locale è la fonte; se c'è (integrazione
     futura), vince lui perché viaggia con backup/sync. */
  vtAStoreCache = vtASanitizeStore(fromState || vtAReadMirror());
  /* Adotta eventuali character.vaiTuttoA non ancora nello store. */
  vtACharacters().forEach(function(c, i){
    if(c && c.vaiTuttoA && typeof c.vaiTuttoA === 'object'){
      var d = vtASanitizeCharData(c.vaiTuttoA, null, c.name, i);
      if(!vtAStoreCache.chars[d.key]) vtAStoreCache.chars[d.key] = d;
    }
  });
  if(s) s.extrasVaiTuttoA = vtAStoreCache;
  return vtAStoreCache;
}
function vtACharDataFor(character, index){
  var store = vtAEnsureStore();
  var c = character || vtAChar();
  if(!c) return vtADefaultCharData();
  var idx = index != null ? index : vtACharacters().indexOf(c);
  var found = null;
  if(c.vaiTuttoA && typeof c.vaiTuttoA === 'object' && c.vaiTuttoA.key)
    found = store.chars[c.vaiTuttoA.key] || null;
  if(!found && c.vaiTuttoA && typeof c.vaiTuttoA === 'object'){
    found = vtASanitizeCharData(c.vaiTuttoA, null, c.name, idx);
    store.chars[found.key] = found;
  }
  if(!found){
    var entries = Object.keys(store.chars).map(function(k){ return store.chars[k]; });
    found = entries.filter(function(d){
      return d.index === idx && vtANorm(d.name) === vtANorm(c.name); })[0]
      || entries.filter(function(d){
        return c.name && vtANorm(d.name) === vtANorm(c.name); })[0]
      || null;
  }
  if(!found){
    found = vtADefaultCharData(null, c.name, idx);
    store.chars[found.key] = found;
  }
  found.name = vtAStr(c.name, 120);
  if(idx >= 0) found.index = idx;
  c.vaiTuttoA = found;
  return found;
}
function vtACharData(){ return vtACharDataFor(vtAChar()); }
function vtAPersist(){
  var store = vtAEnsureStore(), s = vtABaseState();
  if(s) s.extrasVaiTuttoA = store;
  vtACharacters().forEach(function(c, i){
    var d = vtACharDataFor(c, i);
    if(d) c.vaiTuttoA = d;
  });
  vtABaseSave();
  try { localStorage.setItem(VTA_LS_KEY, JSON.stringify(store)); }
  catch(e) { /* spazio pieno: resta state.extrasVaiTuttoA in sessione */ }
}

/* Annulla proprio dello snippet: la base annulla solo il
   personaggio attivo e sanitize scarta vaiTutto, quindi qui
   fotografiamo store + PF/monete di tutti prima di ogni azione. */
function vtABefore(label){
  var store = vtAEnsureStore();
  vtAHistory.push({
    label: label || 'modifica Tavolo',
    store: JSON.stringify(store),
    chars: vtACharacters().map(function(c){
      return {hpCurrent: c.hpCurrent, hpTemp: c.hpTemp,
        coins: Array.isArray(c.coins) ? c.coins.slice() : [0,0,0,0,0],
        concentration: c.concentration || '', deathFail: c.deathFail || 0};
    })
  });
  if(vtAHistory.length > 25) vtAHistory.shift();
}
function vtAUndo(){
  var snap = vtAHistory.pop();
  if(!snap){ vtAToast('Nessuna modifica Tavolo da annullare.'); return false; }
  vtAStoreCache = vtASanitizeStore(JSON.parse(snap.store));
  vtACharacters().forEach(function(c, i){
    var b = snap.chars[i];
    if(b){
      c.hpCurrent = b.hpCurrent; c.hpTemp = b.hpTemp;
      c.coins = b.coins.slice(); c.concentration = b.concentration;
      c.deathFail = b.deathFail;
    }
    delete c.vaiTuttoA;
  });
  vtAApplyUi();
  vtAPersist();
  vtAUpdateChar(function(){});
  vtALastMsg = 'Annullato: ' + snap.label + '.';
  vtAToast(vtALastMsg);
  return true;
}

/* ---------- Interfaccia: tema, dock, mano, animazioni, dadi ---------- */
function vtAEffectiveTheme(ui){
  if(ui.theme === 'sistema'){
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'scuro' : 'chiaro';
    } catch(e){ return 'chiaro'; }
  }
  return ui.theme;
}
function vtAApplyDiceHue(hue){
  /* CSS var per pannelli/anteprime + diceState.customHue per
     l'integrazione; finché diceDraw() della base legge
     d.type.hue, aggiorniamo anche le tonalità a runtime
     (materiali Classico/Perla; Ossidiana/Oro restano fissi
     nella base). Ripristino esatto con hue=null. */
  var root = document.documentElement || document.body || {style:{setProperty(){},removeProperty(){}},dataset:{}};
  if(hue == null){
    root.style.removeProperty&&root.style.removeProperty('--vta-dice-hue');
    root.style.removeProperty&&root.style.removeProperty('--vta-dice-color');
  } else {
    root.style.setProperty&&root.style.setProperty('--vta-dice-hue', String(hue));
    root.style.setProperty&&root.style.setProperty('--vta-dice-color', 'hsl(' + hue + ' 72% 42%)');
  }
  try {
    if(typeof diceState !== 'undefined' && diceState)
      diceState.customHue = hue;
  } catch(e) { /* dadi non ancora pronti */ }
  try {
    if(typeof DICE_TYPES !== 'undefined' && Array.isArray(DICE_TYPES)){
      if(!vtADiceOriginalHues)
        vtADiceOriginalHues = DICE_TYPES.map(function(t){ return t.hue; });
      DICE_TYPES.forEach(function(t, i){
        t.hue = hue == null ? vtADiceOriginalHues[i] : hue;
      });
    }
  } catch(e) { /* resta CSS var + customHue */ }
  try {
    if(typeof diceDraw === 'function'
      && typeof diceState !== 'undefined' && diceState.dice
      && diceState.dice.length) diceDraw();
  } catch(e) { /* ridisegno al prossimo tiro */ }
}
function vtAApplyUi(){
  if(typeof document === 'undefined' || !document.body) return;
  var ui = vtAEnsureStore().ui;
  var theme = vtAEffectiveTheme(ui);
  document.body.dataset.vtaTheme = theme;
  document.body.dataset.vtaThemeChoice = ui.theme;
  document.body.dataset.vtaDock = ui.dock;
  document.body.dataset.vtaAnim = ui.anim;
  document.body.classList.toggle('vt-a-theme-dark', theme === 'scuro');
  document.body.classList.toggle('vt-a-dock-left', ui.dock === 'sinistra');
  document.body.classList.toggle('vt-a-dock-right', ui.dock === 'destra');
  document.body.classList.toggle('vt-a-dock-bottom', ui.dock === 'basso');
  document.body.classList.toggle('vt-a-lefty', !!ui.lefty);
  document.body.classList.toggle('vt-a-one-hand', !!ui.oneHand);
  document.body.classList.toggle('vt-a-anim-off', ui.anim === 'off');
  document.body.classList.toggle('vt-a-anim-suave', ui.anim === 'suave');
  document.body.classList.toggle('vt-a-anim-vivace', ui.anim === 'vivace');
  var meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content', theme === 'scuro' ? '#171310' : '#eee7d7');
  vtAApplyDiceHue(ui.diceHue);
}
function vtASetUi(patch, label){
  vtABefore(label || 'interfaccia modificata');
  var store = vtAEnsureStore();
  store.ui = vtASanitizeUi(Object.assign({}, store.ui, patch));
  vtAApplyUi();
  vtAPersist();
}
function vtASetTheme(theme){ vtASetUi({theme: theme}, 'tema tavolo'); }
function vtASetDiceHue(hue){ vtASetUi({diceHue: hue}, 'colore dadi'); }

/* ---------- Hook per integrazione (e pulsanti nello snippet) ----------
   vtAOnRest('breve'|'lungo'): da chiamare nel riposo breve
   (oggi assente nella base) e nel case 'long-rest'.
   vtAOnTurnStart/End: da chiamare nel prossimo turno HUD.
   vtAApplyDamage: da usare al posto del danno grezzo quando
   il tipo è noto. Tutti correggibili a mano dopo. */
function vtATickCharEffects(when, silent){
  var d = vtACharData();
  var res = vtATickEffects(d.timedEffects, when);
  d.timedEffects = res.effects;
  if(res.expired.length && !silent)
    vtAToast('Effetti scaduti (' + when + ' turno): ' + res.expired.join(', ') + '.');
  return res.expired;
}
function vtAOnTurnStart(opts){
  opts = opts || {};
  if(!opts.skipHistory) vtABefore('inizio turno');
  var d = vtACharData();
  var expired = vtATickCharEffects('inizio', true);
  d.resources = vtAResourcesAfterRest(d.resources, 'turno');
  d.attacks.multiUsed = 0;
  d.attacks.legendaryUsed = 0;
  vtAPersist();
  vtALastMsg = 'Inizio turno: attacchi e azioni leggendarie ripristinati'
    + (expired.length ? '; scaduti: ' + expired.join(', ') : '') + '.';
  if(!opts.silent) vtAToast(vtALastMsg);
  return expired;
}
function vtAOnTurnEnd(opts){
  opts = opts || {};
  if(!opts.skipHistory) vtABefore('fine turno');
  var expired = vtATickCharEffects('fine', true);
  vtAPersist();
  vtALastMsg = 'Fine turno' + (expired.length
    ? ': scaduti ' + expired.join(', ') : ': nessun effetto scaduto') + '.';
  if(!opts.silent) vtAToast(vtALastMsg);
  return expired;
}
function vtAOnRest(kind, opts){
  opts = opts || {};
  if(kind !== 'breve' && kind !== 'lungo') kind = 'lungo';
  if(!opts.skipHistory) vtABefore('risorse da riposo ' + kind);
  var d = vtACharData();
  var before = d.resources.reduce(function(n, r){ return n + (r.spent > 0 ? 1 : 0); }, 0);
  d.resources = vtAResourcesAfterRest(d.resources, kind);
  if(kind === 'lungo'){
    d.attacks.multiUsed = 0; d.attacks.legendaryUsed = 0;
  }
  vtAPersist();
  vtALastMsg = 'Riposo ' + kind + ': risorse recuperate'
    + (before ? ' (' + before + ' erano spese)' : ' (nessuna era spesa)')
    + '. Slot/PF restano quelli della scheda.';
  if(!opts.silent) vtAToast(vtALastMsg);
  return vtALastMsg;
}
function vtAApplyDamage(amount, type, override){
  var c = vtAChar();
  if(!c) return null;
  var calc = vtADamageCalc(amount, type, vtACharData().damageProfile, override);
  vtABefore(calc.final + ' danni ' + (type || ''));
  vtAPushBaseUndo(calc.final + ' danni (' + calc.label + ')');
  var absorbed = 0, wasZero = c.hpCurrent === 0;
  vtAUpdateChar(function(ch){
    absorbed = Math.min(ch.hpTemp || 0, calc.final);
    ch.hpTemp = (ch.hpTemp || 0) - absorbed;
    var rest = calc.final - absorbed;
    ch.hpCurrent = Math.max(0, ch.hpCurrent - rest);
    if(wasZero && calc.final > 0)
      ch.deathFail = Math.min(3, (ch.deathFail || 0) + 1);
    if(ch.hpCurrent === 0) ch.concentration = '';
  });
  vtAPersist();
  vtALastMsg = 'Danni ' + (type || 'senza tipo') + ': ' + calc.amount
    + ' → ' + calc.final + ' (' + calc.label + ')'
    + (absorbed ? ', ' + absorbed + ' assorbiti dai PF temporanei' : '')
    + '. PF ora ' + c.hpCurrent + '/' + c.hpMax + '. Correggibile a mano.';
  vtAToast(vtALastMsg);
  return calc;
}
/* Avanza il gruppo: fine turno di chi esce, inizio di chi entra
   (effetti/attacchi solo se è il personaggio attivo in scheda). */
function vtANextTurn(dir){
  var store = vtAEnsureStore(), list = store.initiativeGroup;
  if(!list.length){ vtAToast('Gruppo iniziativa vuoto.'); return null; }
  vtABefore(dir < 0 ? 'turno precedente' : 'turno successivo');
  var activeIdx = vtABaseState() ? vtABaseState().active : -1;
  var outgoing = list[store.turnIndex];
  var notes = [];
  if(dir > 0 && outgoing && outgoing.charIndex === activeIdx)
    notes = notes.concat(vtATickCharEffects('fine', true)
      .map(function(n){ return 'scaduto a fine turno: ' + n; }));
  var next = store.turnIndex + (dir < 0 ? -1 : 1);
  if(next >= list.length){ next = 0; store.round++; }
  if(next < 0){ next = list.length - 1; store.round = Math.max(1, store.round - 1); }
  store.turnIndex = next;
  var incoming = list[next];
  if(dir > 0 && incoming && incoming.charIndex === activeIdx){
    var d = vtACharData();
    var ticked = vtATickEffects(d.timedEffects, 'inizio');
    notes = notes.concat(ticked.expired
      .map(function(n){ return 'scaduto a inizio turno: ' + n; }));
    d.timedEffects = ticked.effects;
    d.resources = vtAResourcesAfterRest(d.resources, 'turno');
    d.attacks.multiUsed = 0; d.attacks.legendaryUsed = 0;
  }
  vtAPersist();
  vtALastMsg = 'Round ' + store.round + ' · turno di ' + incoming.name
    + ' (iniziativa ' + incoming.init + ')'
    + (incoming.charIndex >= 0 && incoming.charIndex !== activeIdx
      ? '. Scheda attiva diversa: effetti/attacchi non scalati.' : '')
    + (notes.length ? ' ' + notes.join('; ') + '.' : '');
  vtAToast(vtALastMsg);
  return incoming;
}

/* ---------- Dialog «Tavolo e interfaccia» ---------- */
var vtAView = 'table'; /* table | master | portrait */
var vtAPortraitIndex = 0;
var vtAOpenSections = {interfaccia: true, iniziativa: true};
var vtAForm = {dmgAmount: 0, dmgType: 'Taglienti', dmgOverride: 'auto',
  spendMo: ''};

function vtASeg(label, action, options, current){
  return '<div class="vt-a-field"><span class="vt-a-label">' + vtAEsc(label)
    + '</span><div class="vt-a-seg" role="group" aria-label="' + vtAEsc(label) + '">'
    + options.map(function(o){
        return '<button type="button" class="vt-a-chip'
          + (String(o[0]) === String(current) ? ' on' : '')
          + '" data-vta="' + action + '" data-arg="' + vtAEsc(o[0])
          + '" aria-pressed="' + (String(o[0]) === String(current)) + '">'
          + vtAEsc(o[1]) + '</button>';
      }).join('') + '</div></div>';
}
function vtASection(id, title, body){
  return '<details class="vt-a-section" data-vta-section="' + id + '"'
    + (vtAOpenSections[id] ? ' open' : '') + '><summary>' + vtAEsc(title)
    + '</summary><div class="vt-a-section-body">' + body + '</div></details>';
}
function vtAInitBonus(c){
  if(!c) return 0;
  if(c.initiativeOverride != null) return Number(c.initiativeOverride) || 0;
  var dex = Array.isArray(c.scores) ? (Number(c.scores[1]) || 10) : 10;
  return Math.floor((dex - 10) / 2);
}
function vtAPassive(c){
  if(!c) return 10;
  var wis = Array.isArray(c.scores) ? (Number(c.scores[4]) || 10) : 10;
  var v = 10 + Math.floor((wis - 10) / 2);
  if(Array.isArray(c.skillProf) && c.skillProf.indexOf('Percezione') >= 0)
    v += (Number(c.profBonus) || 0)
      * (Array.isArray(c.skillExpertise)
        && c.skillExpertise.indexOf('Percezione') >= 0 ? 2 : 1);
  return v;
}
function vtACharLine(c){
  return [c.species, c.clazz, c.subclass].filter(Boolean).join(' ')
    + (c.level ? ' · ' + c.level + '° livello' : '');
}

function vtARenderTable(){
  var store = vtAEnsureStore(), ui = store.ui;
  var c = vtAChar() || {}, d = vtACharData();
  var h = vtAEsc;
  var html = '<div class="vt-a-root"><h2>Tavolo e interfaccia</h2>'
    + '<p class="vt-a-note">Personaggio attivo: <strong>'
    + h(c.name || 'Senza nome') + '</strong>. Ogni valore è correggibile '
    + 'a mano dal master; niente account, niente costi.</p>'
    + (vtALastMsg ? '<p class="vt-a-msg" role="status">' + h(vtALastMsg) + '</p>' : '');

  /* 1. Interfaccia */
  var presets = [[null,'Originali'],[356,'Rosso'],[36,'Ambra'],[152,'Verde'],
    [188,'Turchese'],[216,'Blu'],[272,'Viola'],[320,'Rosa']];
  html += vtASection('interfaccia', 'Interfaccia e tavolo',
    vtASeg('Tema tavolo', 'ui-theme',
      [['chiaro','Chiaro'],['scuro','Scuro'],['sistema','Sistema']], ui.theme)
    + '<p class="vt-a-note">Il tema scuro cambia tavolo, controlli e pannelli; '
    + 'la scheda carta resta com’è, leggibile.</p>'
    + vtASeg('Dock strumenti', 'ui-dock',
      [['sinistra','Sinistra'],['basso','Basso'],['destra','Destra']], ui.dock)
    + '<div class="vt-a-row">'
    + '<button type="button" class="vt-a-chip' + (ui.lefty ? ' on' : '')
    + '" data-vta="ui-lefty" aria-pressed="' + !!ui.lefty
    + '">Mancini: controlli specchiati</button>'
    + '<button type="button" class="vt-a-chip' + (ui.oneHand ? ' on' : '')
    + '" data-vta="ui-onehand" aria-pressed="' + !!ui.oneHand
    + '">Una mano: bersagli grandi e bassi</button></div>'
    + vtASeg('Animazioni HUD e pagina', 'ui-anim',
      [['off','Off'],['suave','Suavi'],['vivace','Vivaci']], ui.anim)
    + '<div class="vt-a-field"><span class="vt-a-label">Colore dadi '
    + '<span class="vt-a-dice-swatch" aria-hidden="true"></span>'
    + (ui.diceHue == null ? 'originali per tipo' : 'tonalità ' + ui.diceHue + '°')
    + '</span><div class="vt-a-seg" role="group" aria-label="Colore dadi">'
    + presets.map(function(p){
        return '<button type="button" class="vt-a-chip'
          + (ui.diceHue === p[0] ? ' on' : '')
          + '" data-vta="dice-preset" data-arg="'
          + (p[0] == null ? 'auto' : p[0]) + '" aria-pressed="'
          + (ui.diceHue === p[0]) + '">' + p[1] + '</button>';
      }).join('') + '</div>'
    + '<label class="vt-a-slider">Tonalità personalizzata '
    + '<input type="range" min="0" max="359" step="1" value="'
    + (ui.diceHue == null ? 216 : ui.diceHue)
    + '" data-vta-change="dice-hue" aria-label="Tonalità dadi da 0 a 359">'
    + '</label><p class="vt-a-note">Vale per materiali Classico e Perla; '
    + 'Ossidiana e Oro restano fissi nella base.</p></div>'
    + '<div class="vt-a-row">'
    + '<button type="button" class="ghost" data-vta="portrait">Ritratto grande</button>'
    + '<button type="button" class="ghost" data-vta="master">Vista master</button>'
    + '</div>');

  /* 2. Iniziativa gruppo */
  var list = store.initiativeGroup;
  var iniRows = list.map(function(e, i){
    return '<div class="vt-a-ini-row' + (i === store.turnIndex ? ' current' : '') + '">'
      + '<button type="button" class="vt-a-ini-turn" data-vta="ini-set" data-arg="'
      + h(e.id) + '" aria-label="Tocca a ' + h(e.name) + '">'
      + (i === store.turnIndex ? '▶' : '·') + '</button>'
      + '<span class="vt-a-grow"><strong>' + h(e.name) + '</strong> '
      + '<span class="vt-a-tag">' + h(e.side) + '</span>'
      + (e.note ? '<br><span class="vt-a-note">' + h(e.note) + '</span>' : '')
      + '</span>'
      + '<label>Iniz.<input type="number" value="' + e.init
      + '" data-vta-change="ini-init" data-id="' + h(e.id)
      + '" aria-label="Iniziativa di ' + h(e.name) + '"></label>'
      + (e.hpMax > 0
        ? '<label>PF<input type="number" value="' + e.hp + '" min="0"'
          + ' data-vta-change="ini-hp" data-id="' + h(e.id)
          + '" aria-label="PF di ' + h(e.name) + '">/' + e.hpMax + '</label>'
        : '')
      + '<button type="button" class="vt-a-mini" data-vta="ini-del" data-arg="'
      + h(e.id) + '" aria-label="Rimuovi ' + h(e.name) + '">✕</button></div>';
  }).join('');
  html += vtASection('iniziativa', 'Iniziativa del gruppo · round ' + store.round,
    (list.length ? iniRows
      : '<p class="vt-a-note">Nessuno in iniziativa: aggiungi i personaggi '
        + 'o una creatura a mano.</p>')
    + '<div class="vt-a-row">'
    + '<button type="button" class="ghost" data-vta="ini-prev">◀ Turno prec.</button>'
    + '<button type="button" class="act" data-vta="ini-next">Turno successivo ▶</button>'
    + '<button type="button" class="ghost" data-vta="ini-sort">Ordina</button></div>'
    + '<div class="vt-a-row">'
    + '<button type="button" class="ghost" data-vta="ini-add-all">Aggiungi tutti i PG</button>'
    + '<button type="button" class="ghost" data-vta="ini-add-active-roll">'
    + 'Tira iniziativa PG attivo</button>'
    + '<button type="button" class="ghost" data-vta="ini-round" data-arg="-1">Round −</button>'
    + '<button type="button" class="ghost" data-vta="ini-round" data-arg="1">Round +</button>'
    + (list.length ? '<button type="button" class="ghost" data-vta="ini-clear">Svuota</button>' : '')
    + '</div>'
    + '<form class="vt-a-form" data-vta-form="ini-add">'
    + '<input id="vta-ini-name" type="text" placeholder="Nome (es. Goblin 2)" '
    + 'aria-label="Nome in iniziativa" autocomplete="off">'
    + '<input id="vta-ini-init" type="number" placeholder="Iniz." '
    + 'aria-label="Valore iniziativa">'
    + '<input id="vta-ini-hp" type="number" min="0" placeholder="PF max" '
    + 'aria-label="PF massimi (facoltativo)">'
    + '<select id="vta-ini-side" aria-label="Parte">'
    + '<option value="nemico">Nemico</option><option value="alleato">Alleato</option>'
    + '<option value="pg">PG</option></select>'
    + '<button type="submit" class="ghost">Aggiungi</button></form>'
    + '<p class="vt-a-note">Avanzando il turno scalano effetti a scadenza, '
    + 'attacchi e azioni leggendarie solo se tocca al personaggio attivo '
    + 'in scheda; per gli altri il master corregge a mano.</p>');

  /* 3. Effetti a scadenza */
  var effRows = d.timedEffects.map(function(e){
    return '<div class="vt-a-row vt-a-item"><span class="vt-a-grow"><strong>'
      + h(e.name) + '</strong> · '
      + (e.rounds > 0 ? e.rounds + ' round' : 'senza scadenza')
      + (e.note ? '<br><span class="vt-a-note">' + h(e.note) + '</span>' : '')
      + '</span>'
      + '<select data-vta-change="eff-expiry" data-id="' + h(e.id)
      + '" aria-label="Scadenza di ' + h(e.name) + '">'
      + '<option value="inizio"' + (e.expiry === 'inizio' ? ' selected' : '')
      + '>scade a inizio turno</option>'
      + '<option value="fine"' + (e.expiry === 'fine' ? ' selected' : '')
      + '>scade a fine turno</option></select>'
      + '<button type="button" class="vt-a-mini" data-vta="eff-step" data-arg="'
      + h(e.id) + '" data-delta="-1" aria-label="Un round in meno">−</button>'
      + '<button type="button" class="vt-a-mini" data-vta="eff-step" data-arg="'
      + h(e.id) + '" data-delta="1" aria-label="Un round in più">+</button>'
      + '<button type="button" class="vt-a-mini" data-vta="eff-del" data-arg="'
      + h(e.id) + '" aria-label="Rimuovi effetto ' + h(e.name) + '">✕</button></div>';
  }).join('');
  html += vtASection('effetti', 'Effetti a scadenza (inizio/fine turno)',
    (effRows || '<p class="vt-a-note">Nessun effetto a scadenza per '
      + h(c.name || 'questo personaggio') + '.</p>')
    + '<div class="vt-a-row">'
    + '<button type="button" class="ghost" data-vta="eff-start">Inizio turno: scala</button>'
    + '<button type="button" class="ghost" data-vta="eff-end">Fine turno: scala</button>'
    + ((c.effects || []).length
      ? '<button type="button" class="ghost" data-vta="eff-import">'
        + 'Importa effetti HUD (' + c.effects.length + ')</button>' : '')
    + '</div>'
    + '<form class="vt-a-form" data-vta-form="eff-add">'
    + '<input id="vta-eff-name" type="text" placeholder="Effetto (es. Benedizione)" '
    + 'aria-label="Nome effetto" autocomplete="off">'
    + '<input id="vta-eff-rounds" type="number" min="0" max="999" value="10" '
    + 'aria-label="Round rimasti, zero senza scadenza">'
    + '<select id="vta-eff-expiry" aria-label="Momento di scadenza">'
    + '<option value="inizio">inizio turno</option>'
    + '<option value="fine">fine turno</option></select>'
    + '<button type="submit" class="ghost">Aggiungi</button></form>');

  /* 4. Risorse di classe */
  var resRows = d.resources.map(function(r){
    var left = Math.max(0, r.max - r.spent);
    return '<div class="vt-a-row vt-a-item"><span class="vt-a-grow"><strong>'
      + h(r.name) + '</strong> · rimaste ' + left + '/' + r.max
      + (r.note ? '<br><span class="vt-a-note">' + h(r.note) + '</span>' : '')
      + '</span>'
      + '<button type="button" class="vt-a-mini" data-vta="res-step" data-arg="'
      + h(r.id) + '" data-delta="1" aria-label="Usa ' + h(r.name) + '">Usa</button>'
      + '<button type="button" class="vt-a-mini" data-vta="res-step" data-arg="'
      + h(r.id) + '" data-delta="-1" aria-label="Recupera una ' + h(r.name) + '">+1</button>'
      + '<label>Max<input type="number" min="0" value="' + r.max
      + '" data-vta-change="res-max" data-id="' + h(r.id)
      + '" aria-label="Massimo di ' + h(r.name) + '"></label>'
      + '<select data-vta-change="res-recover" data-id="' + h(r.id)
      + '" aria-label="Recupero di ' + h(r.name) + '">'
      + [['breve','riposo breve'],['lungo','riposo lungo'],
         ['turno','inizio turno'],['manuale','manuale']].map(function(o){
          return '<option value="' + o[0] + '"'
            + (r.recover === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select>'
      + '<button type="button" class="vt-a-mini" data-vta="res-del" data-arg="'
      + h(r.id) + '" aria-label="Rimuovi risorsa ' + h(r.name) + '">✕</button></div>';
  }).join('');
  html += vtASection('risorse', 'Risorse di classe e riposi',
    (resRows || '<p class="vt-a-note">Nessuna risorsa: aggiungi es. Ira, '
      + 'Ispirazione bardica, Punti stregoneria, Forma selvatica.</p>')
    + '<div class="vt-a-row">'
    + '<button type="button" class="ghost" data-vta="rest" data-arg="breve">'
    + 'Riposo breve: recupera risorse</button>'
    + '<button type="button" class="ghost" data-vta="rest" data-arg="lungo">'
    + 'Riposo lungo: recupera risorse</button></div>'
    + '<p class="vt-a-note">Qui si recuperano solo le risorse elencate. '
    + 'PF, slot e Dadi Vita restano al riposo della scheda '
    + '(finestrella PF → Riposo lungo completo).</p>'
    + '<form class="vt-a-form" data-vta-form="res-add">'
    + '<input id="vta-res-name" type="text" placeholder="Risorsa (es. Ira)" '
    + 'aria-label="Nome risorsa" autocomplete="off">'
    + '<input id="vta-res-max" type="number" min="0" value="2" '
    + 'aria-label="Quantità massima">'
    + '<select id="vta-res-recover" aria-label="Recupero">'
    + '<option value="lungo">riposo lungo</option>'
    + '<option value="breve">riposo breve</option>'
    + '<option value="turno">inizio turno</option>'
    + '<option value="manuale">manuale</option></select>'
    + '<button type="submit" class="ghost">Aggiungi</button></form>');

  /* 5. Preparati: selezione rapida dalle righe scheda */
  var rows = Array.isArray(c.spellRows) ? c.spellRows : [];
  var cantrips = rows.filter(function(r){ return r.name && r.level === 0; });
  var spells = rows.filter(function(r){ return r.name && r.level > 0; });
  var selected = d.prepared.selected;
  var over = d.prepared.limit > 0 && selected.length > d.prepared.limit;
  html += vtASection('preparati', 'Incantesimi preparati · selezione rapida',
    '<div class="vt-a-row"><label>Limite preparati (0 = nessun limite) '
    + '<input type="number" min="0" max="60" value="' + d.prepared.limit
    + '" data-vta-change="prep-limit" aria-label="Limite incantesimi preparati">'
    + '</label><span class="vt-a-tag' + (over ? ' warn' : '') + '">'
    + selected.length + (d.prepared.limit ? '/' + d.prepared.limit : '')
    + ' preparati</span>'
    + '<button type="button" class="vt-a-mini" data-vta="prep-all">Tutti</button>'
    + '<button type="button" class="vt-a-mini" data-vta="prep-none">Nessuno</button></div>'
    + (over ? '<p class="vt-a-note vt-a-warn">Oltre il limite dichiarato: '
      + 'il master può lasciarlo così o correggere limite/selezione.</p>' : '')
    + (cantrips.length ? '<p class="vt-a-note">Trucchetti sempre pronti: '
      + h(cantrips.map(function(r){ return r.name; }).join(', ')) + '.</p>' : '')
    + (spells.length
      ? '<div class="vt-a-seg" role="group" aria-label="Seleziona preparati">'
        + spells.map(function(r){
            var key = vtAPreparedKey(r), on = selected.indexOf(key) >= 0;
            return '<button type="button" class="vt-a-chip' + (on ? ' on' : '')
              + '" data-vta="prep-toggle" data-arg="' + h(key)
              + '" aria-pressed="' + on + '">' + (on ? '◆ ' : '')
              + h(r.name) + ' · ' + r.level + '°</button>';
          }).join('') + '</div>'
      : '<p class="vt-a-note">Nessun incantesimo di livello 1+ sulle righe '
        + 'della scheda: scrivili lì, poi selezionali qui.</p>'));

  /* 6. Attacchi multipli e azioni leggendarie */
  var a = d.attacks;
  html += vtASection('attacchi', 'Attacchi multipli e azioni leggendarie',
    '<div class="vt-a-row vt-a-item"><span class="vt-a-grow"><strong>Attacchi '
    + 'nel turno</strong> · usati ' + a.multiUsed + '/' + a.multiMax + '</span>'
    + '<button type="button" class="vt-a-mini" data-vta="atk-step" '
    + 'data-arg="multi" data-delta="1">Attacca</button>'
    + '<button type="button" class="vt-a-mini" data-vta="atk-step" '
    + 'data-arg="multi" data-delta="-1" aria-label="Un attacco in meno">−1</button>'
    + '<label>Max<input type="number" min="1" max="20" value="' + a.multiMax
    + '" data-vta-change="atk-max-multi" aria-label="Attacchi massimi per turno">'
    + '</label></div>'
    + '<div class="vt-a-row vt-a-item"><span class="vt-a-grow"><strong>Azioni '
    + 'leggendarie</strong> · usate ' + a.legendaryUsed + '/' + a.legendaryMax
    + '</span>'
    + '<button type="button" class="vt-a-mini" data-vta="atk-step" '
    + 'data-arg="legendary" data-delta="1">Usa</button>'
    + '<button type="button" class="vt-a-mini" data-vta="atk-step" '
    + 'data-arg="legendary" data-delta="-1" aria-label="Una leggendaria in meno">−1</button>'
    + '<label>Max<input type="number" min="0" max="20" value="' + a.legendaryMax
    + '" data-vta-change="atk-max-legendary" aria-label="Azioni leggendarie massime">'
    + '</label></div>'
    + '<div class="vt-a-row"><button type="button" class="ghost" '
    + 'data-vta="atk-reset">Nuovo turno: ripristina entrambi</button></div>'
    + '<label class="vt-a-field"><span class="vt-a-label">Nota azioni '
    + 'leggendarie / multiattacco</span>'
    + '<input type="text" value="' + h(a.note) + '" data-vta-change="atk-note" '
    + 'placeholder="Es. coda 2 azioni, ali 2 azioni…" aria-label="Nota attacchi">'
    + '</label>');

  /* 7. Danni: profilo + applicazione corretta */
  var prof = d.damageProfile;
  var kindOf = function(t){
    return prof.immune.indexOf(t) >= 0 ? 'immunita'
      : prof.resist.indexOf(t) >= 0 ? 'resistenza'
      : prof.vulnerable.indexOf(t) >= 0 ? 'vulnerabilita' : 'normale';
  };
  var calc = vtADamageCalc(vtAForm.dmgAmount, vtAForm.dmgType, prof,
    vtAForm.dmgOverride);
  html += vtASection('danni', 'Danni: resistenze, vulnerabilità, immunità',
    '<p class="vt-a-note">Tocca un tipo per farlo ruotare: normale → '
    + 'resistenza → vulnerabilità → immunità.</p>'
    + '<div class="vt-a-seg" role="group" aria-label="Profilo danni">'
    + VTA_DAMAGE_TYPES.map(function(t){
        var k = kindOf(t);
        return '<button type="button" class="vt-a-chip vt-a-dmg-' + k
          + '" data-vta="dmg-cycle" data-arg="' + h(t)
          + '" aria-label="' + h(t) + ': ' + k + '">' + h(t)
          + (k === 'resistenza' ? ' ½' : k === 'vulnerabilita' ? ' ×2'
            : k === 'immunita' ? ' immune' : '') + '</button>';
      }).join('') + '</div>'
    + '<form class="vt-a-form" data-vta-form="dmg-apply">'
    + '<input id="vta-dmg-amount" type="number" min="0" value="'
    + (vtAForm.dmgAmount || '') + '" placeholder="Danni" '
    + 'data-vta-input="dmg-amount" aria-label="Quantità danni">'
    + '<select id="vta-dmg-type" data-vta-change="dmg-type" aria-label="Tipo di danno">'
    + VTA_DAMAGE_TYPES.map(function(t){
        return '<option' + (t === vtAForm.dmgType ? ' selected' : '') + '>'
          + h(t) + '</option>'; }).join('') + '</select>'
    + '<select id="vta-dmg-override" data-vta-change="dmg-override" '
    + 'aria-label="Correzione master">'
    + [['auto','automatico dal profilo'],['normale','master: pieno'],
       ['resistenza','master: resistenza'],['vulnerabilita','master: vulnerabilità'],
       ['immunita','master: immune']].map(function(o){
        return '<option value="' + o[0] + '"'
          + (vtAForm.dmgOverride === o[0] ? ' selected' : '') + '>'
          + o[1] + '</option>'; }).join('') + '</select>'
    + '<button type="submit" class="act">Applica a ' + h(c.name || 'PG') + '</button>'
    + '</form>'
    + '<p class="vt-a-note" id="vta-dmg-preview" role="status">Anteprima: '
    + calc.amount + ' ' + h(calc.type) + ' → <strong>' + calc.final
    + '</strong> (' + h(calc.label) + '). PF temporanei assorbono prima; '
    + 'a 0 PF concentrazione termina.</p>');

  /* 8. Monete, peso, ingombro */
  var coins = Array.isArray(c.coins) ? c.coins : [0,0,0,0,0];
  var carry = vtACarryCalc(c, d);
  html += vtASection('monete', 'Monete, peso e ingombro',
    '<div class="vt-a-coins">' + VTA_COIN_NAMES.map(function(n, i){
        return '<div class="vt-a-coin"><span>' + n + '</span>'
          + '<button type="button" class="vt-a-mini" data-vta="coin-step" '
          + 'data-arg="' + i + '" data-delta="-1" aria-label="Meno ' + n + '">−</button>'
          + '<input type="number" min="0" value="' + (coins[i] || 0)
          + '" data-vta-change="coin-set" data-id="' + i
          + '" aria-label="Monete ' + n + '">'
          + '<button type="button" class="vt-a-mini" data-vta="coin-step" '
          + 'data-arg="' + i + '" data-delta="1" aria-label="Più ' + n + '">+</button>'
          + '</div>';
      }).join('') + '</div>'
    + '<p class="vt-a-note">Totale: <strong>' + vtAFmt(vtACoinValueMo(coins))
    + ' MO</strong> · ' + vtACoinCount(coins) + ' monete · peso monete '
    + vtAFmt(vtACoinWeightKg(coins)) + ' kg.</p>'
    + '<form class="vt-a-form" data-vta-form="coin-spend">'
    + '<input id="vta-spend-mo" type="number" min="0" step="0.01" value="'
    + h(vtAForm.spendMo) + '" placeholder="Spendi (MO)" '
    + 'aria-label="Importo da spendere in monete d’oro">'
    + '<button type="submit" class="ghost">Spendi e fai resto</button></form>'
    + '<div class="vt-a-row vt-a-item"><span class="vt-a-grow"><strong>Peso '
    + 'totale ' + vtAFmt(carry.totalKg) + ' kg</strong> su '
    + vtAFmt(carry.capacityKg) + ' kg (' + carry.pct + '%) · '
    + h(carry.status) + '<br><span class="vt-a-note">Oggetti '
    + vtAFmt(carry.itemsKg) + ' kg + monete ' + vtAFmt(carry.coinsKg)
    + ' kg. Capacità ' + (carry.auto ? 'automatica Forza × 7,5 kg'
      : 'impostata a mano') + '.</span></span>'
    + '<label>Capacità kg (0=auto)<input type="number" min="0" step="0.5" value="'
    + (d.carry.capacityKg || 0) + '" data-vta-change="carry-capacity" '
    + 'aria-label="Capacità di carico in kg, zero automatica"></label>'
    + '<button type="button" class="vt-a-chip' + (d.carry.coinWeight ? ' on' : '')
    + '" data-vta="carry-coinweight" aria-pressed="' + !!d.carry.coinWeight
    + '">Conta peso monete</button></div>'
    + d.carry.items.map(function(i){
        return '<div class="vt-a-row vt-a-item"><span class="vt-a-grow">'
          + h(i.name) + '</span>'
          + '<label>kg<input type="number" min="0" step="0.1" value="' + i.kg
          + '" data-vta-change="item-kg" data-id="' + h(i.id)
          + '" aria-label="Peso di ' + h(i.name) + '"></label>'
          + '<label>×<input type="number" min="1" value="' + i.qty
          + '" data-vta-change="item-qty" data-id="' + h(i.id)
          + '" aria-label="Quantità di ' + h(i.name) + '"></label>'
          + '<button type="button" class="vt-a-mini" data-vta="item-del" '
          + 'data-arg="' + h(i.id) + '" aria-label="Rimuovi ' + h(i.name)
          + '">✕</button></div>';
      }).join('')
    + '<form class="vt-a-form" data-vta-form="item-add">'
    + '<input id="vta-item-name" type="text" placeholder="Oggetto" '
    + 'aria-label="Nome oggetto" autocomplete="off">'
    + '<input id="vta-item-kg" type="number" min="0" step="0.1" placeholder="kg" '
    + 'aria-label="Peso in kg">'
    + '<input id="vta-item-qty" type="number" min="1" value="1" '
    + 'aria-label="Quantità">'
    + '<button type="submit" class="ghost">Aggiungi</button></form>'
    + '<div class="vt-a-row"><button type="button" class="ghost" '
    + 'data-vta="item-import">Importa righe da Equipaggiamento (0 kg, da pesare)</button></div>'
    + '<p class="vt-a-note">Il testo Equipaggiamento della scheda non viene '
    + 'pesato da solo: i pesi li dichiara il master qui sopra.</p>');

  html += '<div class="vt-a-row vt-a-footer">'
    + '<button type="button" class="ghost" data-vta="undo"'
    + (vtAHistory.length ? '' : ' disabled') + '>Annulla ultima modifica Tavolo'
    + (vtAHistory.length ? ' (' + h(vtAHistory[vtAHistory.length - 1].label) + ')' : '')
    + '</button>'
    + '<button type="button" class="act" data-vta="close">Chiudi</button>'
    + '</div></div>';
  return html;
}

function vtAPortraitHtml(c, big){
  if(c && c.portrait)
    return '<img class="vt-a-portrait' + (big ? ' big' : '') + '" src="'
      + c.portrait + '" alt="Ritratto di ' + vtAEsc(c.name || 'personaggio') + '">';
  var initials = String((c && c.name) || '?').trim().split(/\s+/)
    .slice(0, 2).map(function(w){ return w.charAt(0).toUpperCase(); }).join('') || '?';
  return '<div class="vt-a-portrait vt-a-portrait-empty' + (big ? ' big' : '')
    + '" aria-hidden="true">' + vtAEsc(initials) + '</div>';
}
function vtARenderPortrait(){
  var chars = vtACharacters();
  var c = chars[vtAPortraitIndex] || vtAChar() || {};
  var h = vtAEsc;
  return '<div class="vt-a-root vt-a-portrait-view"><h2>'
    + h(c.name || 'Senza nome') + '</h2>'
    + vtAPortraitHtml(c, true)
    + '<p class="vt-a-note vt-a-center">' + h(vtACharLine(c)) + '</p>'
    + '<div class="vt-a-stats">'
    + '<span>CA <strong>' + (c.armorClass || 10) + '</strong></span>'
    + '<span>PF <strong>' + (c.hpCurrent || 0) + '/' + (c.hpMax || 0)
    + (c.hpTemp ? ' +' + c.hpTemp : '') + '</strong></span>'
    + '<span>Iniziativa <strong>' + (vtAInitBonus(c) >= 0 ? '+' : '')
    + vtAInitBonus(c) + '</strong></span>'
    + '<span>Percezione passiva <strong>' + vtAPassive(c) + '</strong></span>'
    + '</div>'
    + ((c.conditions || []).length
      ? '<p class="vt-a-msg">Condizioni: ' + h(c.conditions.join(', ')) + '</p>' : '')
    + (c.concentration
      ? '<p class="vt-a-msg">Concentrazione: ' + h(c.concentration) + '</p>' : '')
    + (!c.portrait ? '<p class="vt-a-note">Nessun ritratto sulla scheda: '
      + 'aggiungilo da Strumenti e aggiunte → Ritratto.</p>' : '')
    + '<div class="vt-a-row">'
    + '<button type="button" class="ghost" data-vta="master">Vista master</button>'
    + '<button type="button" class="ghost" data-vta="back-table">Tavolo e interfaccia</button>'
    + '<button type="button" class="act" data-vta="close">Chiudi</button>'
    + '</div></div>';
}
function vtARenderMaster(){
  var chars = vtACharacters(), h = vtAEsc;
  var store = vtAEnsureStore();
  var current = store.initiativeGroup[store.turnIndex];
  return '<div class="vt-a-root"><h2>Vista master</h2>'
    + '<p class="vt-a-note">Round gruppo ' + store.round
    + (current ? ' · turno di <strong>' + h(current.name) + '</strong>' : '')
    + '. PF correggibili qui; la scheda attiva non cambia.</p>'
    + (vtALastMsg ? '<p class="vt-a-msg" role="status">' + h(vtALastMsg) + '</p>' : '')
    + '<div class="vt-a-master-grid">'
    + chars.map(function(c, i){
        var d = vtACharDataFor(c, i);
        var res = d.resources.filter(function(r){ return r.spent < r.max; })
          .map(function(r){ return r.name + ' ' + (r.max - r.spent) + '/' + r.max; });
        return '<article class="vt-a-master-card">'
          + vtAPortraitHtml(c, false)
          + '<strong>' + h(c.name || 'Senza nome') + '</strong>'
          + '<span class="vt-a-note">' + h(vtACharLine(c)) + '</span>'
          + '<span>CA ' + (c.armorClass || 10) + ' · Iniz. '
          + (vtAInitBonus(c) >= 0 ? '+' : '') + vtAInitBonus(c)
          + ' · Perc. ' + vtAPassive(c) + '</span>'
          + '<span class="vt-a-master-hp">'
          + '<button type="button" class="vt-a-mini" data-vta="master-hp" '
          + 'data-arg="' + i + '" data-delta="-1" aria-label="Un danno a '
          + h(c.name || 'PG') + '">−</button>'
          + '<strong>PF ' + (c.hpCurrent || 0) + '/' + (c.hpMax || 0)
          + (c.hpTemp ? ' +' + c.hpTemp : '') + '</strong>'
          + '<button type="button" class="vt-a-mini" data-vta="master-hp" '
          + 'data-arg="' + i + '" data-delta="1" aria-label="Una cura a '
          + h(c.name || 'PG') + '">+</button></span>'
          + ((c.conditions || []).length
            ? '<span class="vt-a-tag warn">' + h(c.conditions.join(', ')) + '</span>' : '')
          + (c.concentration
            ? '<span class="vt-a-tag">Conc.: ' + h(c.concentration) + '</span>' : '')
          + (res.length ? '<span class="vt-a-note">' + h(res.join(' · ')) + '</span>' : '')
          + '<button type="button" class="ghost" data-vta="portrait-open" '
          + 'data-arg="' + i + '">Ritratto grande</button>'
          + '</article>';
      }).join('')
    + '</div><div class="vt-a-row">'
    + '<button type="button" class="ghost" data-vta="ini-next">Turno successivo ▶</button>'
    + '<button type="button" class="ghost" data-vta="back-table">Tavolo e interfaccia</button>'
    + '<button type="button" class="act" data-vta="close">Chiudi</button>'
    + '</div></div>';
}

var vtAResetScroll = false;
function vtAShow(html){
  var dlg = document.getElementById('dialog');
  var scroll = (dlg && !vtAResetScroll) ? dlg.scrollTop : 0;
  vtAResetScroll = false;
  var ae = document.activeElement;
  var sig = ae && ae.dataset && ae.dataset.vta
    ? {a: ae.dataset.vta, arg: ae.dataset.arg || '', id: ae.dataset.id || ''}
    : null;
  var shown = false;
  try {
    if(typeof showDialog === 'function'){ showDialog(html); shown = true; }
  } catch(e) { shown = false; }
  if(!shown){
    /* Fallback senza base: dialog proprio, mai schermo morto. */
    var back = document.getElementById('dialog-backdrop');
    if(back && dlg){ dlg.innerHTML = html; back.hidden = false; shown = true; }
  }
  if(dlg && scroll) dlg.scrollTop = scroll;
  if(sig && dlg){
    var el = Array.prototype.slice.call(
      dlg.querySelectorAll('[data-vta]')).filter(function(x){
        return x.dataset.vta === sig.a
          && (x.dataset.arg || '') === sig.arg
          && (x.dataset.id || '') === sig.id; })[0];
    if(el && el.focus) el.focus({preventScroll: true});
  }
  return shown;
}
function vtARerender(){
  vtAShow(vtAView === 'master' ? vtARenderMaster()
    : vtAView === 'portrait' ? vtARenderPortrait() : vtARenderTable());
}
function vtAOpen(section){
  vtAResetScroll = true;
  vtAEnsureStore();
  vtAApplyUi();
  vtAPersist(); /* ancora subito store, chiavi PG e mirror */
  vtAView = 'table';
  if(section) vtAOpenSections[section] = true;
  vtARerender();
}
function vtAPortraitOpen(index){
  vtAPortraitIndex = index != null ? index
    : (vtABaseState() ? vtABaseState().active : 0);
  vtAView = 'portrait';
  vtARerender();
}
function vtAMasterOpen(){ vtAView = 'master'; vtARerender(); }
function vtAClose(){
  try {
    if(typeof closeDialog === 'function'){ closeDialog(false); return; }
  } catch(e) { /* fallback sotto */ }
  var back = document.getElementById('dialog-backdrop');
  var dlg = document.getElementById('dialog');
  if(back) back.hidden = true;
  if(dlg) dlg.innerHTML = '';
}

/* ---------- Azioni dialog (delega propria, data-vta) ---------- */
function vtAById(list, id){
  return (list || []).filter(function(x){ return x.id === id; })[0] || null;
}
function vtAVal(id){
  var el = document.getElementById(id);
  return el ? el.value : '';
}
function vtACommit(label, msg){
  vtAPersist();
  if(msg){ vtALastMsg = msg; }
  vtARerender();
}
function vtAHandleAction(action, arg, delta){
  var store = vtAEnsureStore(), c = vtAChar() || {}, d = vtACharData();
  var entry, item;
  switch(action){
    case 'close': vtAClose(); return;
    case 'back-table': vtAView = 'table'; vtARerender(); return;
    case 'portrait': vtAPortraitOpen(); return;
    case 'portrait-open': vtAPortraitOpen(Number(arg) || 0); return;
    case 'master': vtAMasterOpen(); return;
    case 'undo': vtAUndo(); vtARerender(); return;
    case 'ui-theme': vtASetTheme(arg); vtARerender(); return;
    case 'ui-dock': vtASetUi({dock: arg}, 'posizione dock'); vtARerender(); return;
    case 'ui-anim': vtASetUi({anim: arg}, 'animazioni'); vtARerender(); return;
    case 'ui-lefty':
      vtASetUi({lefty: !store.ui.lefty}, 'controlli mancini'); vtARerender(); return;
    case 'ui-onehand':
      vtASetUi({oneHand: !store.ui.oneHand}, 'modalità una mano');
      vtARerender(); return;
    case 'dice-preset':
      vtASetDiceHue(arg === 'auto' ? null : Number(arg)); vtARerender(); return;

    case 'ini-next': vtANextTurn(1); vtARerender(); return;
    case 'ini-prev': vtANextTurn(-1); vtARerender(); return;
    case 'ini-sort': {
      vtABefore('iniziativa ordinata');
      var cur = store.initiativeGroup[store.turnIndex];
      store.initiativeGroup = vtAInitiativeSort(store.initiativeGroup);
      store.turnIndex = Math.max(0, store.initiativeGroup.indexOf(cur));
      vtACommit('ordina', 'Iniziativa ordinata (spareggio Destrezza).');
      return;
    }
    case 'ini-set': {
      var idx = store.initiativeGroup.findIndex(function(e){ return e.id === arg; });
      if(idx >= 0){
        vtABefore('turno impostato a mano');
        store.turnIndex = idx;
        vtACommit('turno', 'Turno impostato a mano: '
          + store.initiativeGroup[idx].name + ' (round ' + store.round + ').');
      }
      return;
    }
    case 'ini-del':
      vtABefore('rimosso da iniziativa');
      store.initiativeGroup = store.initiativeGroup.filter(function(e){
        return e.id !== arg; });
      store.turnIndex = Math.min(store.turnIndex,
        Math.max(0, store.initiativeGroup.length - 1));
      vtACommit('rimuovi', 'Rimosso dall’iniziativa.');
      return;
    case 'ini-clear':
      vtABefore('iniziativa svuotata');
      store.initiativeGroup = []; store.turnIndex = 0; store.round = 1;
      vtACommit('svuota', 'Iniziativa svuotata, round azzerato.');
      return;
    case 'ini-round':
      vtABefore('round corretto');
      store.round = Math.max(1, store.round + (Number(arg) || 0));
      vtACommit('round', 'Round gruppo: ' + store.round + '.');
      return;
    case 'ini-add-all': {
      vtABefore('PG aggiunti in iniziativa');
      var added = 0;
      vtACharacters().forEach(function(ch, i){
        var exists = store.initiativeGroup.some(function(e){
          return e.charIndex === i; });
        if(!exists){
          store.initiativeGroup.push({id: vtAId('ini'),
            name: ch.name || 'Senza nome', init: vtAInitBonus(ch),
            dex: vtAInitBonus(ch), side: 'pg',
            hp: ch.hpCurrent || 0, hpMax: ch.hpMax || 0,
            charIndex: i, note: 'bonus iniziativa, tira e correggi'});
          added++;
        }
      });
      vtACommit('aggiungi PG', added
        ? 'Aggiunti ' + added + ' PG col bonus iniziativa: tira e correggi i valori.'
        : 'Tutti i PG sono già in iniziativa.');
      return;
    }
    case 'ini-add-active-roll': {
      vtABefore('iniziativa tirata');
      var roll = 1 + Math.floor(Math.random() * 20);
      var total = roll + vtAInitBonus(c);
      var activeIdx = vtABaseState() ? vtABaseState().active : -1;
      entry = store.initiativeGroup.filter(function(e){
        return e.charIndex === activeIdx; })[0];
      if(entry){ entry.init = total; entry.hp = c.hpCurrent || 0;
        entry.hpMax = c.hpMax || 0; }
      else store.initiativeGroup.push({id: vtAId('ini'),
        name: c.name || 'Senza nome', init: total, dex: vtAInitBonus(c),
        side: 'pg', hp: c.hpCurrent || 0, hpMax: c.hpMax || 0,
        charIndex: activeIdx, note: ''});
      vtACommit('tiro iniziativa', 'Iniziativa ' + (c.name || 'PG') + ': d20 '
        + roll + ' → ' + total + '. Correggibile a mano.');
      return;
    }

    case 'eff-start': vtAOnTurnStart(); vtARerender(); return;
    case 'eff-end': vtAOnTurnEnd(); vtARerender(); return;
    case 'eff-del':
      vtABefore('effetto rimosso');
      d.timedEffects = d.timedEffects.filter(function(e){ return e.id !== arg; });
      vtACommit('effetto', 'Effetto rimosso.');
      return;
    case 'eff-step':
      item = vtAById(d.timedEffects, arg);
      if(item){
        vtABefore('durata effetto corretta');
        item.rounds = Math.max(0, Math.min(999, item.rounds + delta));
        vtACommit('effetto', item.name + ': '
          + (item.rounds ? item.rounds + ' round' : 'senza scadenza') + '.');
      }
      return;
    case 'eff-import': {
      vtABefore('effetti HUD importati');
      var n = 0;
      (c.effects || []).forEach(function(e){
        if(e && e.name){
          d.timedEffects.push({id: vtAId('eff'), name: String(e.name).slice(0, 120),
            rounds: vtAInt(e.rounds, 0, 999, 0), expiry: 'inizio',
            note: vtAStr(e.note, 300)});
          n++;
        }
      });
      d.timedEffects = d.timedEffects.slice(0, 30);
      vtACommit('importa effetti', 'Importati ' + n + ' effetti HUD come '
        + 'scadenza a inizio turno: correggi momento/durata, e rimuovi '
        + 'gli originali dall’HUD per non scalarli due volte.');
      return;
    }

    case 'rest': vtAOnRest(arg); vtARerender(); return;
    case 'res-del':
      vtABefore('risorsa rimossa');
      d.resources = d.resources.filter(function(r){ return r.id !== arg; });
      vtACommit('risorsa', 'Risorsa rimossa.');
      return;
    case 'res-step':
      item = vtAById(d.resources, arg);
      if(item){
        vtABefore('risorsa ' + item.name);
        item.spent = Math.max(0, item.spent + delta);
        vtACommit('risorsa', item.name + ': rimaste '
          + Math.max(0, item.max - item.spent) + '/' + item.max
          + (item.spent > item.max ? ' (oltre il massimo: correggi a mano)' : '')
          + '.');
      }
      return;

    case 'prep-toggle': {
      vtABefore('preparati modificati');
      var pos = d.prepared.selected.indexOf(arg);
      if(pos >= 0) d.prepared.selected.splice(pos, 1);
      else d.prepared.selected.push(arg);
      vtACommit('preparati', d.prepared.selected.length + ' incantesimi preparati'
        + (d.prepared.limit ? ' su limite ' + d.prepared.limit : '') + '.');
      return;
    }
    case 'prep-all':
      vtABefore('preparati: tutti');
      d.prepared.selected = (c.spellRows || [])
        .filter(function(r){ return r.name && r.level > 0; })
        .map(vtAPreparedKey);
      vtACommit('preparati', 'Preparati tutti: ' + d.prepared.selected.length + '.');
      return;
    case 'prep-none':
      vtABefore('preparati: nessuno');
      d.prepared.selected = [];
      vtACommit('preparati', 'Nessun incantesimo preparato.');
      return;

    case 'atk-step':
      vtABefore(arg === 'multi' ? 'attacchi nel turno' : 'azioni leggendarie');
      if(arg === 'multi')
        d.attacks.multiUsed = Math.max(0, d.attacks.multiUsed + delta);
      else
        d.attacks.legendaryUsed = Math.max(0, d.attacks.legendaryUsed + delta);
      vtACommit('attacchi', 'Attacchi ' + d.attacks.multiUsed + '/'
        + d.attacks.multiMax + ' · leggendarie ' + d.attacks.legendaryUsed
        + '/' + d.attacks.legendaryMax + '.');
      return;
    case 'atk-reset':
      vtAOnTurnStart();
      vtARerender();
      return;

    case 'dmg-cycle': {
      vtABefore('profilo danni corretto');
      var p = d.damageProfile;
      var cur2 = p.immune.indexOf(arg) >= 0 ? 'immunita'
        : p.resist.indexOf(arg) >= 0 ? 'resistenza'
        : p.vulnerable.indexOf(arg) >= 0 ? 'vulnerabilita' : 'normale';
      var next = cur2 === 'normale' ? 'resistenza'
        : cur2 === 'resistenza' ? 'vulnerabilita'
        : cur2 === 'vulnerabilita' ? 'immunita' : 'normale';
      ['resist','vulnerable','immune'].forEach(function(k){
        p[k] = p[k].filter(function(t){ return t !== arg; }); });
      if(next === 'resistenza') p.resist.push(arg);
      if(next === 'vulnerabilita') p.vulnerable.push(arg);
      if(next === 'immunita') p.immune.push(arg);
      vtACommit('profilo danni', arg + ': ' + next + '.');
      return;
    }

    case 'coin-step': {
      var ci = Number(arg) || 0;
      vtABefore('monete modificate');
      try {
        if(typeof pushUndoOnce === 'function') pushUndoOnce('monete modificate');
        else vtAPushBaseUndo('monete modificate');
      } catch(e) { /* annulla Tavolo resta */ }
      vtAUpdateChar(function(ch){
        if(!Array.isArray(ch.coins)) ch.coins = [0,0,0,0,0];
        ch.coins[ci] = Math.max(0, Math.min(999999999,
          (ch.coins[ci] || 0) + delta));
      });
      vtACommit('monete', 'Monete: ' + vtAFmt(vtACoinValueMo(c.coins)) + ' MO totali.');
      return;
    }
    case 'carry-coinweight':
      vtABefore('peso monete');
      d.carry.coinWeight = !d.carry.coinWeight;
      vtACommit('peso', 'Peso monete ' + (d.carry.coinWeight ? 'contato' : 'ignorato') + '.');
      return;
    case 'item-del':
      vtABefore('oggetto rimosso');
      d.carry.items = d.carry.items.filter(function(i){ return i.id !== arg; });
      vtACommit('oggetto', 'Oggetto rimosso dall’elenco peso.');
      return;
    case 'item-import': {
      vtABefore('equipaggiamento importato');
      var lines = String(c.equipment || '').split(/[\n;]+/)
        .map(function(s){ return s.trim(); }).filter(Boolean);
      if(lines.length === 1 && lines[0].indexOf(',') >= 0)
        lines = lines[0].split(',').map(function(s){ return s.trim(); })
          .filter(Boolean);
      var addedItems = 0;
      lines.slice(0, 40).forEach(function(name){
        if(!d.carry.items.some(function(i){
          return vtANorm(i.name) === vtANorm(name); })){
          d.carry.items.push({id: vtAId('ogg'), name: name.slice(0, 120),
            kg: 0, qty: 1});
          addedItems++;
        }
      });
      vtACommit('importa oggetti', addedItems
        ? 'Importati ' + addedItems + ' oggetti a 0 kg: imposta i pesi a mano.'
        : 'Nessuna riga nuova da Equipaggiamento.');
      return;
    }
    case 'master-hp': {
      var mi = Number(arg) || 0, mc = vtACharacters()[mi];
      if(mc){
        vtABefore('PF master ' + (mc.name || ''));
        if(delta < 0){
          var ab = Math.min(mc.hpTemp || 0, 1);
          mc.hpTemp = (mc.hpTemp || 0) - ab;
          mc.hpCurrent = Math.max(0, mc.hpCurrent - (1 - ab));
          if(mc.hpCurrent === 0) mc.concentration = '';
        } else mc.hpCurrent = Math.min(mc.hpMax, mc.hpCurrent + 1);
        vtABaseSave(); vtARenderHud();
        vtACommit('PF master', (mc.name || 'PG') + ': PF '
          + mc.hpCurrent + '/' + mc.hpMax + '.');
      }
      return;
    }
  }
}
function vtAHandleChange(kind, el){
  var store = vtAEnsureStore(), c = vtAChar() || {}, d = vtACharData();
  var id = el.dataset.id, item;
  switch(kind){
    case 'dice-hue':
      vtASetDiceHue(vtAInt(el.value, 0, 359, 216)); vtARerender(); return;
    case 'ini-init':
      item = vtAById(store.initiativeGroup, id);
      if(item){ vtABefore('iniziativa corretta');
        item.init = vtAInt(el.value, -20, 60, item.init);
        vtACommit('iniziativa', item.name + ': iniziativa ' + item.init + '.'); }
      return;
    case 'ini-hp':
      item = vtAById(store.initiativeGroup, id);
      if(item){ vtABefore('PF iniziativa corretti');
        item.hp = vtAInt(el.value, 0, 9999, item.hp);
        vtACommit('PF', item.name + ': PF ' + item.hp + '/' + item.hpMax + '.'); }
      return;
    case 'eff-expiry':
      item = vtAById(d.timedEffects, id);
      if(item){ vtABefore('scadenza effetto');
        item.expiry = el.value === 'fine' ? 'fine' : 'inizio';
        vtACommit('effetto', item.name + ' scade a ' + item.expiry + ' turno.'); }
      return;
    case 'res-max':
      item = vtAById(d.resources, id);
      if(item){ vtABefore('massimo risorsa');
        item.max = vtAInt(el.value, 0, 999, item.max);
        vtACommit('risorsa', item.name + ': massimo ' + item.max + '.'); }
      return;
    case 'res-recover':
      item = vtAById(d.resources, id);
      if(item){ vtABefore('recupero risorsa');
        item.recover = el.value;
        vtACommit('risorsa', item.name + ': recupero ' + el.value + '.'); }
      return;
    case 'prep-limit':
      vtABefore('limite preparati');
      d.prepared.limit = vtAInt(el.value, 0, 60, 0);
      vtACommit('preparati', 'Limite preparati: '
        + (d.prepared.limit || 'nessuno') + '.');
      return;
    case 'atk-max-multi':
      vtABefore('attacchi massimi');
      d.attacks.multiMax = vtAInt(el.value, 1, 20, 1);
      vtACommit('attacchi', 'Attacchi per turno: max ' + d.attacks.multiMax + '.');
      return;
    case 'atk-max-legendary':
      vtABefore('leggendarie massime');
      d.attacks.legendaryMax = vtAInt(el.value, 0, 20, 3);
      vtACommit('attacchi', 'Azioni leggendarie: max '
        + d.attacks.legendaryMax + '.');
      return;
    case 'atk-note':
      vtABefore('nota attacchi');
      d.attacks.note = vtAStr(el.value, 300);
      vtACommit('attacchi', 'Nota attacchi salvata.');
      return;
    case 'dmg-type': vtAForm.dmgType = el.value; vtARerender(); return;
    case 'dmg-override': vtAForm.dmgOverride = el.value; vtARerender(); return;
    case 'coin-set': {
      var ci = Number(id) || 0;
      vtABefore('monete corrette');
      vtAUpdateChar(function(ch){
        if(!Array.isArray(ch.coins)) ch.coins = [0,0,0,0,0];
        ch.coins[ci] = vtAInt(el.value, 0, 999999999, 0);
      });
      vtACommit('monete', 'Monete: ' + vtAFmt(vtACoinValueMo(c.coins)) + ' MO totali.');
      return;
    }
    case 'carry-capacity':
      vtABefore('capacità carico');
      d.carry.capacityKg = vtAClamp(el.value, 0, 9999, 0);
      vtACommit('peso', 'Capacità: ' + (d.carry.capacityKg
        ? vtAFmt(d.carry.capacityKg) + ' kg' : 'automatica') + '.');
      return;
    case 'item-kg':
      item = vtAById(d.carry.items, id);
      if(item){ vtABefore('peso oggetto');
        item.kg = vtAClamp(el.value, 0, 9999, 0);
        vtACommit('peso', item.name + ': ' + vtAFmt(item.kg) + ' kg.'); }
      return;
    case 'item-qty':
      item = vtAById(d.carry.items, id);
      if(item){ vtABefore('quantità oggetto');
        item.qty = vtAInt(el.value, 1, 9999, 1);
        vtACommit('peso', item.name + ' ×' + item.qty + '.'); }
      return;
  }
}
function vtAHandleForm(kind){
  var store = vtAEnsureStore(), c = vtAChar() || {}, d = vtACharData();
  if(kind === 'ini-add'){
    var name = vtAVal('vta-ini-name').trim();
    if(!name){ vtALastMsg = 'Scrivi un nome per l’iniziativa.'; vtARerender(); return; }
    vtABefore('aggiunto in iniziativa');
    var hpMax = vtAInt(vtAVal('vta-ini-hp'), 0, 9999, 0);
    store.initiativeGroup.push({id: vtAId('ini'), name: name.slice(0, 80),
      init: vtAInt(vtAVal('vta-ini-init'), -20, 60, 0), dex: 0,
      side: vtAVal('vta-ini-side') || 'nemico', hp: hpMax, hpMax: hpMax,
      charIndex: -1, note: ''});
    vtACommit('iniziativa', name + ' aggiunto/a in iniziativa.');
  } else if(kind === 'eff-add'){
    var ename = vtAVal('vta-eff-name').trim();
    if(!ename){ vtALastMsg = 'Scrivi il nome dell’effetto.'; vtARerender(); return; }
    vtABefore('effetto aggiunto');
    d.timedEffects.push({id: vtAId('eff'), name: ename.slice(0, 120),
      rounds: vtAInt(vtAVal('vta-eff-rounds'), 0, 999, 0),
      expiry: vtAVal('vta-eff-expiry') === 'fine' ? 'fine' : 'inizio', note: ''});
    d.timedEffects = d.timedEffects.slice(0, 30);
    vtACommit('effetto', 'Effetto aggiunto: ' + ename + '.');
  } else if(kind === 'res-add'){
    var rname = vtAVal('vta-res-name').trim();
    if(!rname){ vtALastMsg = 'Scrivi il nome della risorsa.'; vtARerender(); return; }
    vtABefore('risorsa aggiunta');
    d.resources.push({id: vtAId('ris'), name: rname.slice(0, 80),
      max: vtAInt(vtAVal('vta-res-max'), 0, 999, 0), spent: 0,
      recover: vtAVal('vta-res-recover') || 'lungo', note: ''});
    vtACommit('risorsa', 'Risorsa aggiunta: ' + rname + '.');
  } else if(kind === 'dmg-apply'){
    vtAForm.dmgAmount = vtAInt(vtAVal('vta-dmg-amount'), 0, 99999, 0);
    vtAForm.dmgType = vtAVal('vta-dmg-type') || vtAForm.dmgType;
    vtAForm.dmgOverride = vtAVal('vta-dmg-override') || 'auto';
    if(vtAForm.dmgAmount <= 0){
      vtALastMsg = 'Quantità danni 0: scrivi quanti danni applicare.';
      vtARerender(); return;
    }
    vtAApplyDamage(vtAForm.dmgAmount, vtAForm.dmgType, vtAForm.dmgOverride);
    vtARerender();
  } else if(kind === 'coin-spend'){
    vtAForm.spendMo = vtAVal('vta-spend-mo');
    var amount = Number(String(vtAForm.spendMo).replace(',', '.')) || 0;
    var next = vtACoinSpendCalc(c.coins, amount);
    if(!next){
      vtALastMsg = 'Spesa non possibile: importo nullo o fondi insufficienti ('
        + vtAFmt(vtACoinValueMo(c.coins)) + ' MO disponibili).';
      vtARerender(); return;
    }
    vtABefore('spesa ' + vtAFmt(amount) + ' MO');
    vtAPushBaseUndo('spesa ' + vtAFmt(amount) + ' MO');
    vtAUpdateChar(function(ch){ ch.coins = next; });
    vtAForm.spendMo = '';
    vtACommit('spesa', 'Spesi ' + vtAFmt(amount) + ' MO; restano '
      + vtAFmt(vtACoinValueMo(next)) + ' MO, monete riordinate nelle '
      + 'denominazioni maggiori (correggibili con gli stepper).');
  } else if(kind === 'item-add'){
    var iname = vtAVal('vta-item-name').trim();
    if(!iname){ vtALastMsg = 'Scrivi il nome dell’oggetto.'; vtARerender(); return; }
    vtABefore('oggetto aggiunto');
    d.carry.items.push({id: vtAId('ogg'), name: iname.slice(0, 120),
      kg: vtAClamp(vtAVal('vta-item-kg'), 0, 9999, 0),
      qty: vtAInt(vtAVal('vta-item-qty'), 1, 9999, 1)});
    vtACommit('oggetto', 'Oggetto aggiunto: ' + iname + '.');
  }
}

/* ---------- Init: delega, animazioni pagina/HUD, tema sistema ---------- */
var vtAInitDone = false;
function vtAInit(){
  if(typeof document === 'undefined' || vtAInitDone) return;
  vtAInitDone = true;
  vtAEnsureStore();
  vtAApplyUi();
  document.addEventListener('click', function(e){
    var btn = e.target.closest && e.target.closest('[data-vta]');
    if(!btn || btn.disabled) return;
    vtAHandleAction(btn.dataset.vta, btn.dataset.arg || '',
      Number(btn.dataset.delta) || 0);
  });
  document.addEventListener('change', function(e){
    var el = e.target.closest && e.target.closest('[data-vta-change]');
    if(el) vtAHandleChange(el.dataset.vtaChange, el);
  });
  document.addEventListener('input', function(e){
    var el = e.target.closest && e.target.closest('[data-vta-input]');
    if(!el) return;
    if(el.dataset.vtaInput === 'dmg-amount'){
      vtAForm.dmgAmount = vtAInt(el.value, 0, 99999, 0);
      var prev = document.getElementById('vta-dmg-preview');
      if(prev){
        var calc = vtADamageCalc(vtAForm.dmgAmount, vtAForm.dmgType,
          vtACharData().damageProfile, vtAForm.dmgOverride);
        prev.innerHTML = 'Anteprima: ' + calc.amount + ' '
          + vtAEsc(calc.type) + ' → <strong>' + calc.final + '</strong> ('
          + vtAEsc(calc.label) + '). PF temporanei assorbono prima; '
          + 'a 0 PF concentrazione termina.';
      }
    }
  });
  document.addEventListener('submit', function(e){
    var form = e.target.closest && e.target.closest('[data-vta-form]');
    if(!form) return;
    e.preventDefault();
    vtAHandleForm(form.dataset.vtaForm);
  });
  document.addEventListener('toggle', function(e){
    var sec = e.target.closest && e.target.closest('[data-vta-section]');
    if(sec) vtAOpenSections[sec.dataset.vtaSection] = !!sec.open;
  }, true);
  /* Animazione cambio pagina senza toccare setPage: osserva
     l'immagine della scheda. Solo opacity/transform brevi,
     spenta con animazioni Off o prefers-reduced-motion. */
  var img = document.getElementById('sheet-img');
  if(img && typeof MutationObserver !== 'undefined'){
    var first = true;
    new MutationObserver(function(){
      if(first){ first = false; return; }
      if(vtAEnsureStore().ui.anim === 'off') return;
      document.body.classList.remove('vt-a-page-in');
      void document.body.offsetWidth;
      document.body.classList.add('vt-a-page-in');
      setTimeout(function(){
        document.body.classList.remove('vt-a-page-in'); }, 650);
    }).observe(img, {attributes: true, attributeFilter: ['src']});
  }
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onScheme = function(){
      if(vtAEnsureStore().ui.theme === 'sistema') vtAApplyUi(); };
    if(mq.addEventListener) mq.addEventListener('change', onScheme);
    else if(mq.addListener) mq.addListener(onScheme);
  } catch(e) { /* tema sistema resta quello all'avvio */ }
}
if(typeof document !== 'undefined'){
  if(document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', vtAInit);
  else vtAInit();
}
/* Esposizione esplicita (utile se integrato in un bundle). */
if(typeof window !== 'undefined'){
  window.vtAOpen = vtAOpen;
  window.vtAClose = vtAClose;
  window.vtAPortraitOpen = vtAPortraitOpen;
  window.vtAMasterOpen = vtAMasterOpen;
  window.vtAApplyUi = vtAApplyUi;
  window.vtASetTheme = vtASetTheme;
  window.vtASetDiceHue = vtASetDiceHue;
  window.vtAOnRest = vtAOnRest;
  window.vtAOnTurnStart = vtAOnTurnStart;
  window.vtAOnTurnEnd = vtAOnTurnEnd;
  window.vtANextTurn = vtANextTurn;
  window.vtAApplyDamage = vtAApplyDamage;
  window.vtAUndo = vtAUndo;
  window.vtAInit = vtAInit;
}
if(typeof module !== 'undefined' && module.exports){
  module.exports = {vtASanitizeStore, vtASanitizeCharData, vtASanitizeUi,
    vtASanitizeInitiative, vtADamageCalc, vtACoinValueMo, vtACoinWeightKg,
    vtACoinSpendCalc, vtACarryCalc, vtAInitiativeSort, vtATickEffects,
    vtAResourcesAfterRest, vtAPreparedKey, vtANorm};
}


/* ===== Vai tutto: b-pen-dice-comp.js ===== */
/* ============================================================
   vtB — Penna, note a margine, dadi, compendio, homebrew
   Snippet "vai tutto" B per Scheda D&D interattiva.
   NON modifica la base: va caricato DOPO app.js (script separato
   o concatenato in fondo). Usa solo globali esistenti, tutti
   verificati con typeof: state, C, save, esc, norm, announce,
   showToast, update, pushUndo, renderLabels, directTool,
   setDirectTool, page, correctOcrText, ocrDictionary,
   ocrNormalizeWord, wordAlternatives, learnPersonalDict,
   diceState, diceRoll, diceClack, diceRenderControls,
   renderDiceExtra, openDice, rollExpression, logRoll,
   compItems, compById, compCat, compSub, compQuery, compShown,
   compDetail, loadCompendio, compRenderList, compRenderDetail,
   openCompendio, compAddToSheet, COMP_CATS, SPELLS.
   Ingresso: vtBOpen() / vtBOpen('penna'|'note'|'dadi'|'compendio'|'homebrew')
   Persistenza: state.extrasVaiTuttoB (globale) +
   character.vaiTuttoB (per personaggio). ATTENZIONE: il
   sanitizeState/sanitizeCharacter della base scarta i campi
   sconosciuti al ricaricamento, quindi lo snippet specchia gli
   stessi dati in localStorage 'scheda-vtB-v1' e li reidrata
   all'avvio se mancano. Se in futuro la base li conserva, lo
   specchio resta solo una copia di sicurezza coerente.
   ============================================================ */
(function(){
'use strict';

/* ---------- utilita' pure (testabili in node) ---------- */
function vtBNorm(s){
  return String(s==null?'':s).toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
}
function vtBEsc(s){
  if(typeof esc==='function') return esc(s);
  return String(s==null?'':s).replace(/[&<>"']/g,function(ch){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];});
}
function vtBClamp(v,min,max,def){
  var n=Number(v); if(!isFinite(n)) n=def;
  return Math.max(min,Math.min(max,n));
}
function vtBStr(v,cap){ return typeof v==='string'?v.slice(0,cap||500):''; }
function vtBId(prefix){
  return (prefix||'vtB')+'-'+Date.now().toString(36)+'-'
    +Math.random().toString(36).slice(2,7);
}
/* Distanza di edit pesata sulle confusioni OCR tipiche del
   corsivo: rn/m, cl/d, vv/w, 0/o, 1/l/i, 5/s, 8/b, u/v, i/j,
   doppie saltate, accenti. Costi bassi = scambi plausibili. */
var vtBConfuse={'0':'o','o':'0','1':'li','l':'1i','i':'1lj','j':'i',
  '5':'s','s':'5','8':'b','b':'8','u':'v','v':'u','c':'e','e':'c',
  'a':'o','g':'q','q':'g','z':'2','2':'z','t':'f','f':'t','n':'m','m':'n'};
function vtBEditDist(a,b,cap){
  a=vtBNorm(a); b=vtBNorm(b);
  if(Math.abs(a.length-b.length)>(cap||3)) return (cap||3)+1;
  var prev=[],i,j;
  for(j=0;j<=b.length;j++) prev[j]=j;
  for(i=1;i<=a.length;i++){
    var cur=[i],rowMin=i;
    for(j=1;j<=b.length;j++){
      var sub=prev[j-1]+(a[i-1]===b[j-1]?0
        :((vtBConfuse[a[i-1]]||'').indexOf(b[j-1])>=0?0.4:1));
      var del=prev[j]+(a[i-1]===a[i-2]?0.5:1);      /* doppia saltata */
      var ins=cur[j-1]+(b[j-1]===b[j-2]?0.5:1);
      var tra=(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])
        ?prev[j-2]+0.6:99;                          /* trasposizione */
      cur[j]=Math.min(sub,del,ins,tra);
      if(cur[j]<rowMin) rowMin=cur[j];
    }
    if(rowMin>(cap||3)) return (cap||3)+1;
    prev=cur;
  }
  /* fusioni corsive rn->m, cl->d, vv->w: sconto se la forma
     fusa combacia meglio */
  var fused=a.replace(/rn/g,'m').replace(/cl/g,'d').replace(/vv/g,'w');
  if(fused!==a){
    var d2=vtBEditDistRaw(fused,b);
    if(d2+0.5<prev[b.length]) return d2+0.5;
  }
  return prev[b.length];
}
function vtBEditDistRaw(a,b){
  var prev=[],i,j;
  for(j=0;j<=b.length;j++) prev[j]=j;
  for(i=1;i<=a.length;i++){
    var cur=[i];
    for(j=1;j<=b.length;j++)
      cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=cur;
  }
  return prev[b.length];
}
function vtBCaseLike(source,target){
  if(!source||!target) return target;
  if(source===source.toUpperCase()&&source!==source.toLowerCase())
    return target.toUpperCase();
  if(source[0]===source[0].toUpperCase())
    return target[0].toUpperCase()+target.slice(1);
  return target;
}
/* Alternative rifinite per una parola: dizionario passato dal
   chiamante (gioco + personale + compendio + scheda), correzioni
   imparate in testa, poi distanza pesata, prefisso, sottoparola.
   Ritorna [{word,score,why}] ordinate, senza la parola stessa. */
function vtBWordSuggestions(word,dictWords,opts){
  opts=opts||{};
  var w=String(word||'').trim(); if(w.length<2) return [];
  var n=vtBNorm(w), cap=opts.cursive?(w.length>=7?3:2):(w.length>=8?2.5:1.6);
  var seen={},out=[];
  function push(candidate,score,why){
    if(!candidate) return;
    var c=vtBCaseLike(w,String(candidate).trim());
    var k=vtBNorm(c);
    if(!k||k===n) return;
    if(seen[k]!=null){ if(score<seen[k].score){seen[k].score=score;seen[k].why=why;} return; }
    var e={word:c,score:score,why:why}; seen[k]=e; out.push(e);
  }
  var corr=opts.corrections||{};
  if(corr[n]) push(corr[n].to||corr[n],-2,'correzione imparata');
  var personal=opts.personal||{};
  if(personal[n]) push(personal[n],-1,'dizionario personale');
  (dictWords||[]).forEach(function(cand){
    var c=String(cand||'').trim(); if(c.length<2) return;
    var cn=vtBNorm(c); if(cn===n) return;
    if(Math.abs(cn.length-n.length)>3) return;
    var d=vtBEditDist(n,cn,cap);
    if(d<=cap) push(c,d,d<1?'confusione OCR probabile':'simile');
    else if(cn.indexOf(n)===0&&n.length>=3) push(c,cap+0.5,'inizia cosi\u2019');
    else if(n.indexOf(cn)===0&&cn.length>=4) push(c,cap+0.7,'forma piu\u2019 corta');
  });
  out.sort(function(x,y){return x.score-y.score
    ||Math.abs(x.word.length-w.length)-Math.abs(y.word.length-w.length)
    ||x.word.localeCompare(y.word,'it');});
  return out.slice(0,opts.limit||8);
}
/* Applica le correzioni imparate (parola intera, case preservato). */
function vtBApplyCorrections(text,corrections){
  if(!text||!corrections) return String(text||'');
  return String(text).replace(/[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF]+(?:['’][A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF]+)*/g,
    function(token){
      var hit=corrections[vtBNorm(token)];
      if(!hit) return token;
      return vtBCaseLike(token,hit.to||hit);
    });
}
/* Corsivo: lettere staccate ricucite solo se formano una parola
   nota del dizionario ("M a g o" -> "Mago"), mai a caso. */
function vtBJoinSplitLetters(text,dictSet){
  if(!text||!dictSet) return String(text||'');
  return String(text).replace(/(?:\b[A-Za-z\u00C0-\u00FF]\s+){2,}[A-Za-z\u00C0-\u00FF]\b/g,
    function(run){
      var joined=run.replace(/\s+/g,'');
      return dictSet.has(vtBNorm(joined))?joined:run;
    });
}

/* ---------- dadi: espressioni, set, statistiche ---------- */
function vtBParseDiceExpr(expr){
  var s=String(expr||'').trim().toLowerCase().replace(/\s+/g,'');
  if(!s) return null;
  var mode='normal';
  if(/(vantaggio|adv)$/.test(s)){mode='adv';s=s.replace(/(vantaggio|adv)$/,'');}
  else if(/(svantaggio|dis)$/.test(s)){mode='dis';s=s.replace(/(svantaggio|dis)$/,'');}
  var groups=[],re=/(\d*)d(\d+|%)/g,m,rest=s;
  while((m=re.exec(s))!==null){
    var sides=m[2]==='%'?100:parseInt(m[2],10);
    var qty=m[1]===''?1:parseInt(m[1],10);
    if(qty<1||qty>40||sides<2||sides>1000) return null;
    groups.push({qty:qty,sides:sides});
    if(groups.length>6) return null;
  }
  rest=s.replace(/(\d*)d(\d+|%)/g,'');
  if(!groups.length||!/^[+-]?\d*(?:[+-]\d+)*$/.test(rest)) return null;
  var mod=(rest.match(/[+-]\d+/g)||[]).reduce(function(a,x){return a+parseInt(x,10);},0);
  if(/^\d+$/.test(rest)) mod+=parseInt(rest,10);
  if(Math.abs(mod)>99) return null;
  var label=groups.map(function(g){return g.qty+'d'+(g.sides===100?'%':g.sides);}).join('+')
    +(mod?(mod>0?'+':'')+mod:'')
    +(mode==='adv'?' vantaggio':mode==='dis'?' svantaggio':'');
  /* Un solo gruppo d4/d6/d8/d10/d%/d12/d20 = animabile coi dadi 3D base
     (qty max 10, mod -10..10, vantaggio solo d20). */
  var baseTypes=[4,6,8,10,12,20];
  var animatable=groups.length===1&&baseTypes.indexOf(groups[0].sides)>=0
    &&groups[0].qty<=10&&Math.abs(mod)<=10
    &&(mode==='normal'||groups[0].sides===20);
  return {groups:groups,mod:mod,mode:mode,label:label,animatable:animatable};
}
function vtBDiceSetNormalize(raw){
  if(!raw||typeof raw!=='object') return null;
  var parsed=vtBParseDiceExpr(raw.expr||raw.label||'');
  if(!parsed) return null;
  return {id:vtBStr(raw.id,60)||vtBId('set'),
    name:vtBStr(raw.name,60).trim()||parsed.label,
    expr:parsed.label};
}
/* Raw d20 da detail del registro base: "d20 17 +5",
   "d20 vantaggio [3, 17] -> 17 +5", "d20 fisico 20 +2",
   "Dadi 1d20 vantaggio" detail "3 + 17 (scartato 3)". */
function vtBParseD20Raw(entry){
  if(!entry) return null;
  var detail=String(entry.detail||''),label=String(entry.label||'');
  var m=detail.match(/d20(?:\s+(?:vantaggio|svantaggio|fisico))?\s*(?:\[(\d+),\s*(\d+)\]\s*(?:→|->)\s*(\d+)|(\d+))/i);
  if(m) return parseInt(m[3]||m[4],10);
  if(/d20/.test(label)){
    var nums=(detail.match(/\d+/g)||[]).map(Number)
      .filter(function(x){return x>=1&&x<=20;});
    var scartato=detail.match(/scartato\s*(\d+)/i);
    if(nums.length===1) return nums[0];
    if(nums.length>=2&&scartato){
      var kept=nums.filter(function(x){return x!==parseInt(scartato[1],10);});
      if(kept.length) return kept[0];
    }
    if(nums.length>=2&&/vantaggio/i.test(label)) return Math.max(nums[0],nums[1]);
    if(nums.length>=2&&/svantaggio/i.test(label)) return Math.min(nums[0],nums[1]);
  }
  return null;
}
function vtBRollStats(rolls){
  var list=(rolls||[]).filter(function(r){
    return r&&typeof r.total==='number'&&isFinite(r.total);});
  var st={count:list.length,mean:0,median:0,min:null,max:null,
    crit:0,fumble:0,adv:0,dis:0,d20:[],hist:Array(20).fill(0),
    byLabel:[],totals:list.map(function(r){return r.total;})};
  if(!list.length) return st;
  var sorted=st.totals.slice().sort(function(a,b){return a-b;});
  st.min=sorted[0]; st.max=sorted[sorted.length-1];
  st.mean=st.totals.reduce(function(a,b){return a+b;},0)/list.length;
  st.median=sorted.length%2?sorted[(sorted.length-1)/2]
    :(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2;
  var labels={};
  list.forEach(function(r){
    var raw=vtBParseD20Raw(r);
    if(raw!=null&&raw>=1&&raw<=20){
      st.d20.push(raw); st.hist[raw-1]++;
      if(raw===20) st.crit++; if(raw===1) st.fumble++;
    }
    var text=(r.label||'')+' '+(r.detail||'');
    if(/vantaggio/i.test(text)) st.adv++;
    if(/svantaggio/i.test(text)) st.dis++;
    var key=String(r.label||'Tiro').replace(/\s*\d+d\d+.*$/,'').slice(0,40)||'Tiro';
    labels[key]=(labels[key]||0)+1;
  });
  st.byLabel=Object.keys(labels).map(function(k){return {label:k,n:labels[k]};})
    .sort(function(a,b){return b.n-a.n;}).slice(0,6);
  st.d20Mean=st.d20.length
    ?st.d20.reduce(function(a,b){return a+b;},0)/st.d20.length:null;
  return st;
}

/* ---------- tratti vettoriali compatti ---------- */
/* Punti normalizzati 0..1000 sulla pagina. Semplificazione a
   distanza minima + quantizzazione intera: un tratto di nota
   resta in poche decine di caratteri "x,y;x,y". */
function vtBSimplifyPoints(pts,minDist){
  var out=[],last=null;
  (pts||[]).forEach(function(p){
    var x=Math.round(vtBClamp(p[0],0,1000,0)),y=Math.round(vtBClamp(p[1],0,1000,0));
    if(!last||Math.hypot(x-last[0],y-last[1])>=(minDist||4)){
      out.push([x,y]); last=[x,y];
    }
  });
  var src=pts||[];
  if(src.length&&out.length){
    var end=[Math.round(vtBClamp(src[src.length-1][0],0,1000,0)),
             Math.round(vtBClamp(src[src.length-1][1],0,1000,0))];
    var tail=out[out.length-1];
    if(tail[0]!==end[0]||tail[1]!==end[1]) out.push(end);
  }
  return out.slice(0,240);
}
function vtBStrokeEncode(stroke){
  var pts=vtBSimplifyPoints(stroke.pts||[],4);
  return {p:stroke.p===2?2:1,
    c:vtBStr(stroke.c,16)||'#1e3a8a',
    w:vtBClamp(stroke.w,1,6,2.2),
    d:pts.map(function(p){return p[0]+','+p[1];}).join(';')};
}
function vtBStrokeDecode(raw){
  if(!raw||typeof raw!=='object'||typeof raw.d!=='string') return null;
  var pts=raw.d.split(';').map(function(pair){
    var xy=pair.split(','); return [Number(xy[0]),Number(xy[1])];
  }).filter(function(p){return isFinite(p[0])&&isFinite(p[1]);});
  if(!pts.length) return null;
  return {p:raw.p===2?2:1,c:vtBStr(raw.c,16)||'#1e3a8a',
    w:vtBClamp(raw.w,1,6,2.2),pts:pts};
}
function vtBStrokeNear(stroke,x,y,tol){
  var pts=stroke.pts||[];
  for(var i=0;i<pts.length;i++)
    if(Math.hypot(pts[i][0]-x,pts[i][1]-y)<=(tol||26)) return true;
  for(var j=1;j<pts.length;j++){
    var ax=pts[j-1][0],ay=pts[j-1][1],bx=pts[j][0],by=pts[j][1];
    var dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy||1;
    var t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/len2));
    if(Math.hypot(ax+dx*t-x,ay+dy*t-y)<=(tol||26)) return true;
  }
  return false;
}

/* ---------- homebrew import/export ---------- */
function vtBHomebrewSanitize(raw){
  if(!raw||typeof raw!=='object') return null;
  var name=vtBStr(raw.name,160).trim(); if(!name) return null;
  var desc=vtBStr(raw.desc,20000);
  return {id:/^[A-Za-z0-9_-]{1,60}$/.test(raw.id||'')?raw.id:vtBId('hb'),
    name:name,cat:'Homebrew',
    sub:vtBStr(raw.sub,120).trim()||'Homebrew',
    summary:vtBStr(raw.summary,400)||desc.slice(0,400),
    desc:desc};
}
function vtBHomebrewParseImport(text){
  var parsed;
  try{ parsed=JSON.parse(String(text||'')); }
  catch(e){ return {ok:false,error:'JSON non leggibile: incolla il file intero.',items:[]}; }
  var list=Array.isArray(parsed)?parsed
    :(parsed&&Array.isArray(parsed.items)?parsed.items
    :(parsed&&Array.isArray(parsed.homebrew)?parsed.homebrew:null));
  if(!list) return {ok:false,error:'Formato non riconosciuto: serve {items:[...]} o un elenco.',items:[]};
  var items=list.slice(0,200).map(vtBHomebrewSanitize).filter(Boolean);
  if(!items.length) return {ok:false,error:'Nessuna voce homebrew valida nel file.',items:[]};
  return {ok:true,items:items,skipped:list.length-items.length};
}
/* Unione senza duplicati (nome+tipo normalizzati); id in
   collisione rigenerati. Ritorna {items,added,duplicates}. */
function vtBHomebrewMerge(existing,incoming,replace){
  var base=replace?[]:(existing||[]).map(vtBHomebrewSanitize).filter(Boolean);
  var keys={},ids={};
  base.forEach(function(i){keys[vtBNorm(i.name)+'|'+vtBNorm(i.sub)]=1;ids[i.id]=1;});
  var added=0,duplicates=0;
  (incoming||[]).forEach(function(raw){
    var item=vtBHomebrewSanitize(raw); if(!item) return;
    var key=vtBNorm(item.name)+'|'+vtBNorm(item.sub);
    if(keys[key]){duplicates++;return;}
    if(ids[item.id]) item.id=vtBId('hb');
    keys[key]=1; ids[item.id]=1; base.unshift(item); added++;
  });
  return {items:base.slice(0,200),added:added,duplicates:duplicates};
}

/* ---------- compendio: filtri combinati + correlate ---------- */
function vtBCompFilter(items,filter,favKeys,recentKeys){
  filter=filter||{};
  var words=vtBNorm(filter.query||'').split(/\s+/).filter(Boolean);
  var cats=filter.cats||[],subs=filter.subs||[];
  var fav={}; (favKeys||[]).forEach(function(k){fav[k]=1;});
  var recent={}; (recentKeys||[]).forEach(function(k,i){recent[k]=i;});
  var out=(items||[]).filter(function(i){
    if(cats.length&&cats.indexOf(i.cat)<0) return false;
    if(subs.length&&!subs.some(function(s){
      return i.sub===s||String(i.sub||'').indexOf(s+' ·')===0;})) return false;
    if(filter.onlyFav&&!fav[i._key||(i.cat+'/'+i.id)]) return false;
    if(filter.onlyRecent&&recent[i._key||(i.cat+'/'+i.id)]==null) return false;
    if(filter.meta){
      var metaText=vtBNorm((i.meta||[]).map(function(m){return m.join(' ');}).join(' ')
        +' '+(i.tags||[]).join(' ')+' '+i.sub);
      if(vtBNorm(filter.meta).split(/\s+/).filter(Boolean)
        .some(function(w){return metaText.indexOf(w)<0;})) return false;
    }
    if(words.length){
      var hay=i._hay||vtBNorm(i.name+' '+i.cat+' '+i.sub+' '
        +(i.summary||'')+' '+(i.tags||[]).join(' '));
      var desc=vtBNorm(i.desc||'');
      if(!words.every(function(w){return hay.indexOf(w)>=0||desc.indexOf(w)>=0;}))
        return false;
    }
    return true;
  });
  if(filter.sort==='cat') out.sort(function(a,b){
    return a.cat.localeCompare(b.cat,'it')||a.name.localeCompare(b.name,'it');});
  else if(filter.sort==='recent') out.sort(function(a,b){
    var ra=recent[a._key||(a.cat+'/'+a.id)],rb=recent[b._key||(b.cat+'/'+b.id)];
    return (ra==null?999:ra)-(rb==null?999:rb);});
  else out.sort(function(a,b){return a.name.localeCompare(b.name,'it');});
  return out;
}
/* Correlate migliorate: riferimenti espliciti, stessa
   sottocategoria/classe/scuola (meta), tag condivisi, parole del
   nome, menzioni nella descrizione. Ogni voce porta il perche'. */
function vtBRelated(item,items,limit){
  if(!item) return [];
  var stop={'della':1,'delle':1,'degli':1,'del':1,'di':1,'da':1,'il':1,'la':1,'le':1,'lo':1,'un':1,'una':1,'e':1,'a':1,'in':1,'con':1,'per':1,'su':1};
  function tokens(s){return vtBNorm(s).split(/[^a-z0-9']+/).filter(function(w){
    return w.length>=4&&!stop[w];});}
  var nameTokens=tokens(item.name);
  var myTags={}; (item.tags||[]).forEach(function(t){myTags[vtBNorm(t)]=t;});
  var myMeta={};
  (item.meta||[]).forEach(function(m){
    if(/classe|scuola|livello|tipo/i.test(m[0]))
      String(m[1]).split(/[,/]/).forEach(function(v){
        v=v.trim(); if(v) myMeta[vtBNorm(v)]=m[0]+': '+v;});});
  var explicit={}; (item.related||[]).forEach(function(id){explicit[id]=1;});
  var descNorm=vtBNorm(item.desc||'');
  var scored=[];
  (items||[]).forEach(function(other){
    if(!other||other===item) return;
    if((other._key||other.id)===(item._key||item.id)&&other.cat===item.cat) return;
    var score=0,reasons=[];
    if(explicit[other.id]||explicit[other._key]){score+=50;reasons.push('riferimento nel manuale');}
    if(other.cat===item.cat&&other.sub===item.sub){score+=14;reasons.push('stessa sottocategoria');}
    else if(other.cat===item.cat){score+=5;reasons.push('stessa categoria');}
    (other.meta||[]).forEach(function(m){
      String(m[1]).split(/[,/]/).forEach(function(v){
        var hit=myMeta[vtBNorm(v.trim())];
        if(hit&&score<90){score+=12;if(reasons.indexOf(hit)<0)reasons.push(hit);}});});
    var sharedTags=(other.tags||[]).filter(function(t){return myTags[vtBNorm(t)];});
    if(sharedTags.length){score+=Math.min(18,sharedTags.length*6);
      reasons.push('tag: '+sharedTags.slice(0,2).join(', '));}
    var otherTokens=tokens(other.name);
    var sharedName=nameTokens.filter(function(t){return otherTokens.indexOf(t)>=0;});
    if(sharedName.length){score+=sharedName.length*8;reasons.push('nome simile');}
    if(descNorm&&vtBNorm(other.name).length>=5
      &&descNorm.indexOf(vtBNorm(other.name))>=0){
      score+=16;reasons.push('citata nella descrizione');}
    if(other.chapter&&item.chapter&&other.chapter===item.chapter) score+=2;
    if(score>=10) scored.push({item:other,score:score,why:reasons.slice(0,3).join(' · ')});
  });
  scored.sort(function(a,b){return b.score-a.score
    ||a.item.name.localeCompare(b.item.name,'it');});
  return scored.slice(0,limit||12);
}
/* Dove va una voce del compendio quando si tocca "Aggiungi".
   null = lascia fare alla base. */
function vtBAddTargetFor(item){
  if(!item) return null;
  var cat=item.cat||'',sub=item.sub||'',name=item.name||'';
  if(cat==='Sottoclassi') return {field:'subclass',kind:'set',
    also:{field:'classFeatures',line:'Sottoclasse: '+name}};
  if(cat==='Classi') return {field:'clazz',kind:'set-or-append'};
  if(cat==='Specie') return {field:'species',kind:'set-or-append'};
  if(cat==='Background') return {field:'background',kind:'set-or-append'};
  if(cat==='Opzioni'){
    if(/supplica|manovra|metamagia|opzioni di classe/i.test(sub))
      return {field:'classFeatures',kind:'append',prefix:sub+': '};
    return {field:'classFeatures',kind:'append',prefix:'Opzione: '};
  }
  if(/privileg|tratto di classe|caratteristica di classe/i.test(sub+' '+cat))
    return {field:'classFeatures',kind:'append',prefix:'Privilegio: '};
  if(/tratto.*specie|specie/i.test(sub)&&cat==='Homebrew')
    return {field:'speciesTraits',kind:'append',prefix:''};
  if(cat==='Homebrew'&&/sottoclasse/i.test(sub))
    return {field:'subclass',kind:'set',
      also:{field:'classFeatures',line:'Sottoclasse: '+name}};
  if(cat==='Homebrew'&&/privileg|opzione|supplica|manovra|metamagia|stile/i.test(sub))
    return {field:'classFeatures',kind:'append',prefix:sub+': '};
  return null;
}
function vtBAppendLineUnique(text,line){
  var cur=String(text||'');
  var lines=cur.split('\n').map(function(l){return vtBNorm(l.trim());});
  if(lines.indexOf(vtBNorm(String(line).trim()))>=0) return {text:cur,added:false};
  return {text:(cur?cur.replace(/\n*$/,'\n'):'')+line,added:true};
}

/* ---------- stato e persistenza difensiva ---------- */
var vtBMirrorKey='scheda-vtB-v1';
var vtBTab='penna';
var vtBFilter={query:'',cats:[],subs:[],meta:'',onlyFav:false,
  onlyRecent:false,sort:'name'};
var vtBResults=null,vtBRelatedFor=null,vtBMsg='';
var vtBMargin={on:false,erase:false,color:'#1e3a8a',width:2.2,
  drawing:null,show:true};
var vtBDefaultSets=[
  {id:'set-vantaggio',name:'Vantaggio',expr:'1d20 vantaggio'},
  {id:'set-attacco',name:'Attacco',expr:'1d20+5'},
  {id:'set-danni',name:'Danni 2d6+3',expr:'2d6+3'},
  {id:'set-guarigione',name:'Guarigione',expr:'1d8+3'},
  {id:'set-caratteristica',name:'Caratteristica 4d6',expr:'4d6'},
  {id:'set-percentuale',name:'Percentuale',expr:'1d%'}];
/* Preset materiale: la base conosce classico/ossidiana/perla/oro;
   gli altri colori sono quei materiali + filtro CSS sul canvas
   (classe body vtB-dice-<id>, vedi CSS). Numeri inclusi nel
   filtro: dichiarato, e' il prezzo di non toccare il renderer. */
var vtBDicePresets=[
  {id:'classico',name:'Classico',material:'classico',sw:'#b3232a'},
  {id:'ossidiana',name:'Ossidiana',material:'ossidiana',sw:'#241f33'},
  {id:'perla',name:'Perla',material:'perla',sw:'#e8e2d4'},
  {id:'oro',name:'Oro',material:'oro',sw:'#c9971c'},
  {id:'rubino',name:'Rubino',material:'classico',sw:'#8f0f2e'},
  {id:'smeraldo',name:'Smeraldo',material:'classico',sw:'#0e7a4a'},
  {id:'zaffiro',name:'Zaffiro',material:'classico',sw:'#1d4fa1'},
  {id:'ametista',name:'Ametista',material:'classico',sw:'#6d3bbf'},
  {id:'rame',name:'Rame',material:'oro',sw:'#a85b2a'},
  {id:'ghiaccio',name:'Ghiaccio',material:'perla',sw:'#bfe0ea'}];
var vtBSoundPresets=[
  {id:'base',name:'Classico (base)'},{id:'legno',name:'Legno'},
  {id:'vetro',name:'Vetro'},{id:'metallo',name:'Metallo'},
  {id:'felpa',name:'Felpa morbida'},{id:'nessuno',name:'Nessuno'}];

function vtBHasState(){
  return typeof state!=='undefined'&&state&&Array.isArray(state.characters);
}
function vtBChar(){
  if(typeof C==='function'){ try{ return C(); }catch(e){} }
  return vtBHasState()?state.characters[state.active||0]:null;
}
function vtBExtrasDefaults(){
  return {v:1,cursive:false,penHighlight:true,corrections:{},
    dicePreset:'classico',soundPreset:'base',soundVolume:0.8,
    compFilters:[],sessionRolls:[],sessionStart:0,marginShow:true};
}
function vtBSanitizeExtras(raw){
  var x=vtBExtrasDefaults();
  if(!raw||typeof raw!=='object') return x;
  if(raw.giro15&&typeof raw.giro15==='object')x.giro15=raw.giro15;
  if(raw.giro10&&typeof raw.giro10==='object')x.giro10=raw.giro10;
  for(const k of ['giroNextA','giroNextB','giroNextC','giocatore','giocatore2']) if(raw[k]&&typeof raw[k]==='object')x[k]=raw[k];
  x.cursive=!!raw.cursive;
  x.penHighlight=raw.penHighlight!==false;
  x.marginShow=raw.marginShow!==false;
  if(raw.corrections&&typeof raw.corrections==='object')
    Object.keys(raw.corrections).slice(0,500).forEach(function(k){
      var v=raw.corrections[k];
      var to=typeof v==='string'?v:(v&&v.to);
      if(typeof to==='string'&&to.trim())
        x.corrections[vtBNorm(k).slice(0,60)]={
          to:to.slice(0,60),n:vtBClamp(v&&v.n,1,999,1)};
    });
  if(vtBDicePresets.some(function(p){return p.id===raw.dicePreset;}))
    x.dicePreset=raw.dicePreset;
  if(vtBSoundPresets.some(function(p){return p.id===raw.soundPreset;}))
    x.soundPreset=raw.soundPreset;
  x.soundVolume=vtBClamp(raw.soundVolume,0,1,0.8);
  x.compFilters=(Array.isArray(raw.compFilters)?raw.compFilters:[])
    .slice(0,30).map(function(f){
      if(!f||typeof f!=='object') return null;
      return {id:vtBStr(f.id,60)||vtBId('filtro'),
        name:vtBStr(f.name,60).trim()||'Filtro',
        query:vtBStr(f.query,200),
        cats:(Array.isArray(f.cats)?f.cats:[]).filter(function(c){
          return typeof c==='string';}).slice(0,16),
        subs:(Array.isArray(f.subs)?f.subs:[]).filter(function(c){
          return typeof c==='string';}).slice(0,16),
        meta:vtBStr(f.meta,120),onlyFav:!!f.onlyFav,
        onlyRecent:!!f.onlyRecent,
        sort:['name','cat','recent'].indexOf(f.sort)>=0?f.sort:'name',
        baseCat:vtBStr(f.baseCat,40),baseSub:vtBStr(f.baseSub,120)};
    }).filter(Boolean);
  x.sessionRolls=(Array.isArray(raw.sessionRolls)?raw.sessionRolls:[])
    .slice(0,200).filter(function(r){
      return r&&typeof r.total==='number'&&isFinite(r.total);})
    .map(function(r){return {at:+r.at||0,label:vtBStr(r.label,200),
      detail:vtBStr(r.detail,500),total:r.total};});
  x.sessionStart=+raw.sessionStart||0;
  return x;
}
function vtBCharDefaults(){
  return {v:1,marginNotes:[],diceSets:null};
}
function vtBSanitizeCharExtras(raw){
  var x=vtBCharDefaults();
  if(!raw||typeof raw!=='object') return x;
  if(raw.giro15&&typeof raw.giro15==='object')x.giro15=raw.giro15;
  if(raw.giro10&&typeof raw.giro10==='object')x.giro10=raw.giro10;
  for(const k of ['giroNextA','giroNextB','giroNextC','giocatore','giocatore2']) if(raw[k]&&typeof raw[k]==='object')x[k]=raw[k];
  x.marginNotes=(Array.isArray(raw.marginNotes)?raw.marginNotes:[])
    .slice(0,600).map(vtBStrokeDecode).filter(Boolean)
    .map(vtBStrokeEncode);
  if(Array.isArray(raw.diceSets))
    x.diceSets=raw.diceSets.slice(0,30).map(vtBDiceSetNormalize).filter(Boolean);
  return x;
}
function vtBMirrorRead(){
  try{
    var raw=localStorage.getItem(vtBMirrorKey);
    return raw?JSON.parse(raw):null;
  }catch(e){ return null; }
}
function vtBMirrorWrite(){
  if(!vtBHasState()) return;
  try{
    var chars={};
    state.characters.forEach(function(ch,i){
      if(ch&&ch.vaiTuttoB) chars[i+'|'+vtBNorm(ch.name||'')] =
        vtBSanitizeCharExtras(ch.vaiTuttoB);
    });
    localStorage.setItem(vtBMirrorKey,JSON.stringify({
      extras:vtBSanitizeExtras(state.extrasVaiTuttoB),chars:chars}));
  }catch(e){/* quota: i dati restano in state finche' la base li conserva */}
}
/* Reidrata da specchio cio' che il sanitize della base ha
   scartato; non sovrascrive mai dati gia' presenti in state. */
function vtBHydrate(){
  if(!vtBHasState()) return;
  var mirror=vtBMirrorRead();
  if(!state.extrasVaiTuttoB&&mirror&&mirror.extras)
    state.extrasVaiTuttoB=mirror.extras;
  state.extrasVaiTuttoB=vtBSanitizeExtras(state.extrasVaiTuttoB);
  state.characters.forEach(function(ch,i){
    if(!ch) return;
    if(!ch.vaiTuttoB&&mirror&&mirror.chars)
      ch.vaiTuttoB=mirror.chars[i+'|'+vtBNorm(ch.name||'')]||null;
    ch.vaiTuttoB=vtBSanitizeCharExtras(ch.vaiTuttoB);
    if(!ch.vaiTuttoB.diceSets)
      ch.vaiTuttoB.diceSets=vtBDefaultSets.map(vtBDiceSetNormalize);
  });
  vtBMargin.show=state.extrasVaiTuttoB.marginShow!==false;
}
function vtBExtras(){
  if(!vtBHasState()) return vtBExtrasDefaults();
  if(!state.extrasVaiTuttoB) vtBHydrate();
  return state.extrasVaiTuttoB;
}
function vtBCharExtras(){
  var ch=vtBChar();
  if(!ch) return vtBCharDefaults();
  if(!ch.vaiTuttoB) vtBHydrate();
  return ch.vaiTuttoB;
}
function vtBSave(immediate){
  vtBMirrorWrite();
  if(typeof save==='function'){ try{ save(!!immediate); }catch(e){} }
}
function vtBToast(msg){
  vtBMsg=msg||'';
  if(typeof showToast==='function'){ try{ showToast(msg); return; }catch(e){} }
  if(typeof announce==='function'){ try{ announce(msg); }catch(e){} }
}
function vtBEl(id){ return typeof document!=='undefined'
  ?document.getElementById(id):null; }

/* ---------- dizionario per le alternative ---------- */
function vtBDictWords(){
  var words=[],seen={};
  function add(w){
    String(w||'').split(/[\s/]+/).forEach(function(part){
      part=part.replace(/^[^A-Za-z\u00C0-\u00FF']+|[^A-Za-z\u00C0-\u00FF']+$/g,'');
      var k=vtBNorm(part);
      if(part.length>=3&&!seen[k]){seen[k]=1;words.push(part);}
    });
  }
  if(typeof ocrDictionary==='function'){
    try{ ocrDictionary().forEach(function(w){add(w);}); }catch(e){}
  }
  if(vtBHasState()&&state.personalDict)
    Object.keys(state.personalDict).forEach(function(k){
      add(state.personalDict[k]);});
  if(typeof SPELLS!=='undefined'&&Array.isArray(SPELLS))
    SPELLS.forEach(function(s){ if(s) add(s.name); });
  if(typeof compItems!=='undefined'&&Array.isArray(compItems))
    compItems.forEach(function(i){ add(i.name); (i.tags||[]).forEach(add); });
  if(vtBHasState()&&(state.homebrew||[]).length)
    state.homebrew.forEach(function(i){ add(i.name); });
  var ch=vtBChar();
  if(ch) ['name','clazz','subclass','species','background'].forEach(function(f){
    add(ch[f]); });
  return words;
}
function vtBSuggest(word){
  var x=vtBExtras();
  var out=vtBWordSuggestions(word,vtBDictWords(),{
    cursive:x.cursive,corrections:x.corrections,
    personal:(vtBHasState()&&state.personalDict)||{}});
  /* Unisci le alternative della base, senza duplicati. */
  if(typeof wordAlternatives==='function'){
    try{
      var have={}; out.forEach(function(s){have[vtBNorm(s.word)]=1;});
      wordAlternatives(word).forEach(function(w){
        if(!have[vtBNorm(w)]) out.push({word:w,score:3,why:'dizionario di gioco'});
      });
    }catch(e){}
  }
  return out.slice(0,8);
}
function vtBLearnCorrection(wrong,right){
  wrong=String(wrong||'').trim(); right=String(right||'').trim();
  if(!wrong||!right||vtBNorm(wrong)===vtBNorm(right)) return false;
  var x=vtBExtras(),key=vtBNorm(wrong);
  x.corrections[key]={to:right,n:((x.corrections[key]||{}).n||0)+1};
  if(vtBHasState()){
    state.personalDict=state.personalDict||{};
    state.personalDict[vtBNorm(right)]=right;
  }
  if(typeof learnPersonalDict==='function'){
    try{ learnPersonalDict(right); }catch(e){}
  }
  try{ if(typeof ocrDictCache!=='undefined') ocrDictCache=null; }catch(e){}
  vtBSave();
  return true;
}

/* ---------- wrapper difensivi sulla base ---------- */
var vtBWrapped={};
function vtBWrapAll(){
  /* correctOcrText: dopo la correzione base applica correzioni
     imparate e, in corsivo, ricuce lettere staccate note. */
  if(!vtBWrapped.ocr&&typeof correctOcrText==='function'){
    var origCorrect=correctOcrText;
    try{
      correctOcrText=function(text){
        var out=origCorrect(text);
        try{
          var x=vtBExtras();
          out=vtBApplyCorrections(out,x.corrections);
          if(x.cursive){
            var set=new Set(vtBDictWords().map(vtBNorm));
            out=vtBJoinSplitLetters(out,set);
            out=vtBApplyCorrections(out,x.corrections);
          }
        }catch(e){}
        return out;
      };
      vtBWrapped.ocr=true;
    }catch(e){}
  }
  /* logRoll: timbra i tiri di sessione (il registro base non ha
     orari e tiene solo 60 voci). */
  if(!vtBWrapped.log&&typeof logRoll==='function'){
    var origLog=logRoll;
    try{
      logRoll=function(r){
        try{
          var x=vtBExtras();
          if(!x.sessionStart) x.sessionStart=Date.now();
          x.sessionRolls=[{at:Date.now(),label:String(r.label||''),
            detail:String(r.detail||''),total:r.total}]
            .concat(x.sessionRolls).slice(0,200);
          vtBMirrorWrite();
        }catch(e){}
        return origLog(r);
      };
      vtBWrapped.log=true;
    }catch(e){}
  }
  /* diceClack: preset suono nostri, altrimenti originale. */
  if(!vtBWrapped.clack&&typeof diceClack==='function'){
    var origClack=diceClack;
    try{
      diceClack=function(){
        var preset=vtBExtras().soundPreset;
        if(preset==='base') return origClack();
        if(preset==='nessuno') return;
        vtBPlayDiceSound(preset,3);
      };
      vtBWrapped.clack=true;
    }catch(e){}
  }
  /* diceRoll: fruscio iniziale coerente col preset, poi base. */
  if(!vtBWrapped.roll&&typeof diceRoll==='function'){
    var origRoll=diceRoll;
    try{
      diceRoll=function(flick){
        var preset=vtBExtras().soundPreset;
        if(preset!=='base'&&preset!=='nessuno')
          vtBPlayDiceSound(preset,5);
        return origRoll(flick);
      };
      vtBWrapped.roll=true;
    }catch(e){}
  }
  /* compAddToSheet: sottoclassi/privilegi/opzioni (e classe/
     specie/background) vanno nei campi giusti, con annulla e
     senza duplicati; tutto il resto resta alla base. */
  if(!vtBWrapped.compAdd&&typeof compAddToSheet==='function'){
    var origAdd=compAddToSheet;
    try{
      compAddToSheet=function(item){
        var target=vtBAddTargetFor(item);
        var ch=vtBChar();
        if(!target||!ch) return origAdd(item);
        var name=String(item.name||'').trim();
        if(target.kind==='set'||target.kind==='set-or-append'){
          var cur=String(ch[target.field]||'').trim();
          if(vtBNorm(cur)===vtBNorm(name)){
            vtBToast(name+' e\u2019 gia\u2019 sulla scheda.'); return;
          }
          if(target.kind==='set-or-append'&&cur
             &&vtBNorm(cur).indexOf(vtBNorm(name))>=0){
            vtBToast(name+' e\u2019 gia\u2019 sulla scheda.'); return;
          }
          if(typeof pushUndo==='function')
            try{ pushUndo('aggiunta di '+name); }catch(e){}
          var apply=function(c){
            if(target.kind==='set'||!String(c[target.field]||'').trim())
              c[target.field]=name;
            else c[target.field]=String(c[target.field]).trim()+' / '+name;
            if(target.also)
              c[target.also.field]=vtBAppendLineUnique(
                c[target.also.field],target.also.line).text;
          };
          if(typeof update==='function') update(apply);
          else { apply(ch); vtBSave(); }
          vtBToast(name+' aggiunto alla scheda'
            +(cur&&target.kind==='set'?' (prima: '+cur+'; Annulla per tornare indietro)':'')+'.');
          return;
        }
        /* append a privilegi/opzioni */
        var line=(target.prefix||'')+name;
        var summary=String(item.summary||'').trim();
        if(summary&&summary.length<=180&&vtBNorm(summary).indexOf(vtBNorm(name))<0)
          line+=' \u2014 '+summary.replace(/\s+/g,' ');
        var before=String(ch[target.field]||'');
        var res=vtBAppendLineUnique(before,line);
        if(!res.added){ vtBToast(name+' e\u2019 gia\u2019 sulla scheda.'); return; }
        if(typeof pushUndo==='function')
          try{ pushUndo('aggiunta di '+name); }catch(e){}
        var applyAppend=function(c){ c[target.field]=res.text; };
        if(typeof update==='function') update(applyAppend);
        else { applyAppend(ch); vtBSave(); }
        vtBToast(name+' aggiunto a '
          +(target.field==='speciesTraits'?'Tratti della specie':'Privilegi di classe')+'.');
      };
      vtBWrapped.compAdd=true;
    }catch(e){}
  }
}

/* ---------- suoni dadi WebAudio ---------- */
var vtBAudio=null;
function vtBPlayDiceSound(preset,hits){
  if(vtBHasState()&&state.settings&&!state.settings.sound
     &&preset!=='prova') return;
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return;
    vtBAudio=vtBAudio||new AC();
    if(vtBAudio.state==='suspended') vtBAudio.resume();
    var ctx=vtBAudio,vol=vtBExtras().soundVolume;
    var conf={
      legno:{type:'bandpass',freq:520,q:2.2,decay:0.09,noise:0.5,osc:'sine',of:210},
      vetro:{type:'highpass',freq:3200,q:0.7,decay:0.16,noise:0.35,osc:'sine',of:2600},
      metallo:{type:'bandpass',freq:2100,q:9,decay:0.28,noise:0.25,osc:'triangle',of:1750},
      felpa:{type:'lowpass',freq:420,q:0.6,decay:0.12,noise:0.8,osc:'sine',of:120},
      prova:{type:'bandpass',freq:700,q:2,decay:0.1,noise:0.5,osc:'sine',of:240}
    }[preset]||{type:'bandpass',freq:700,q:2,decay:0.1,noise:0.5,osc:'sine',of:240};
    var n=Math.max(1,Math.min(7,hits||3));
    for(var i=0;i<n;i++){
      (function(i){
        var t=ctx.currentTime+i*(0.055+Math.random()*0.05);
        var dur=conf.decay*(1-i*0.1);
        /* rumore filtrato: l'urto */
        var len=Math.max(1,Math.floor(ctx.sampleRate*dur));
        var buf=ctx.createBuffer(1,len,ctx.sampleRate);
        var data=buf.getChannelData(0);
        for(var s=0;s<len;s++)
          data[s]=(Math.random()*2-1)*Math.pow(1-s/len,2);
        var src=ctx.createBufferSource(); src.buffer=buf;
        var filter=ctx.createBiquadFilter();
        filter.type=conf.type;
        filter.frequency.value=conf.freq*(0.85+Math.random()*0.4);
        filter.Q.value=conf.q;
        var g=ctx.createGain();
        g.gain.setValueAtTime(vol*0.5*conf.noise/(1+i*0.45),t);
        g.gain.exponentialRampToValueAtTime(0.001,t+dur);
        src.connect(filter); filter.connect(g); g.connect(ctx.destination);
        src.start(t);
        /* risonanza del materiale */
        var osc=ctx.createOscillator(),og=ctx.createGain();
        osc.type=conf.osc;
        osc.frequency.setValueAtTime(conf.of*(0.9+Math.random()*0.25),t);
        osc.frequency.exponentialRampToValueAtTime(conf.of*0.72,t+dur);
        og.gain.setValueAtTime(vol*0.16/(1+i*0.5),t);
        og.gain.exponentialRampToValueAtTime(0.001,t+dur);
        osc.connect(og); og.connect(ctx.destination);
        osc.start(t); osc.stop(t+dur+0.02);
      })(i);
    }
  }catch(e){}
}
function vtBApplyDicePreset(id){
  var preset=vtBDicePresets.filter(function(p){return p.id===id;})[0]
    ||vtBDicePresets[0];
  vtBExtras().dicePreset=preset.id;
  if(typeof diceState!=='undefined'&&diceState){
    diceState.material=preset.material;
    if(typeof renderDiceExtra==='function')
      try{ renderDiceExtra(); }catch(e){}
    if(typeof diceDraw==='function'&&diceState.dice&&diceState.dice.length)
      try{ diceDraw(); }catch(e){}
  }
  if(typeof document!=='undefined'){
    vtBDicePresets.forEach(function(p){
      document.body.classList.toggle('vtB-dice-'+p.id,p.id===preset.id);});
  }
  vtBSave();
  return preset;
}

/* ---------- evidenzia caselle scrivibili in Penna ---------- */
function vtBSyncPenHighlight(){
  if(typeof document==='undefined') return;
  var tool=null;
  try{ tool=(typeof directTool!=='undefined')?directTool:null; }catch(e){}
  if(!tool&&document.body.classList.contains('direct-pen')) tool='pen';
  var on=tool==='pen'&&vtBExtras().penHighlight;
  document.body.classList.toggle('vtB-pen-highlight',!!on);
  document.body.classList.toggle('vtB-cursive',!!vtBExtras().cursive);
}

/* ---------- note a margine: overlay sulla scheda ---------- */
function vtBCurrentPage(){
  try{ return (typeof page!=='undefined'&&page===2)?2:1; }
  catch(e){ return 1; }
}
function vtBMarginStrokes(pageNo){
  return vtBCharExtras().marginNotes
    .map(vtBStrokeDecode).filter(Boolean)
    .filter(function(s){return s.p===pageNo;});
}
function vtBDrawStrokes(ctx,strokes,w,h){
  ctx.clearRect(0,0,w,h);
  ctx.lineCap='round'; ctx.lineJoin='round';
  strokes.forEach(function(s){
    ctx.strokeStyle=s.c; ctx.fillStyle=s.c;
    ctx.lineWidth=Math.max(1,s.w/1000*Math.min(w,h)*1.6);
    if(s.pts.length===1){
      ctx.beginPath();
      ctx.arc(s.pts[0][0]/1000*w,s.pts[0][1]/1000*h,
        ctx.lineWidth*0.7,0,Math.PI*2); ctx.fill();
      return;
    }
    ctx.beginPath();
    s.pts.forEach(function(p,i){
      var x=p[0]/1000*w,y=p[1]/1000*h;
      if(i===0) ctx.moveTo(x,y);
      else{
        var prev=s.pts[i-1];
        ctx.quadraticCurveTo(prev[0]/1000*w,prev[1]/1000*h,
          (prev[0]+p[0])/2000*w,(prev[1]+p[1])/2000*h);
      }
    });
    var last=s.pts[s.pts.length-1];
    ctx.lineTo(last[0]/1000*w,last[1]/1000*h);
    ctx.stroke();
  });
}
function vtBMarginCanvas(){
  var sheet=vtBEl('sheet'); if(!sheet) return null;
  var cv=vtBEl('vtB-margin-canvas');
  if(!cv){
    cv=document.createElement('canvas');
    cv.id='vtB-margin-canvas';
    cv.setAttribute('aria-hidden','true');
    sheet.appendChild(cv);
    vtBWireMarginCanvas(cv);
  }
  return cv;
}
function vtBRedrawMargin(){
  var cv=vtBMarginCanvas(); if(!cv) return;
  var sheet=vtBEl('sheet');
  var w=sheet?sheet.clientWidth:0,h=sheet?sheet.clientHeight:0;
  if(!w||!h) return;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){
    cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr);
  }
  cv.style.display=vtBMargin.show?'':'none';
  document.body.classList.toggle('vtB-margin-on',vtBMargin.on);
  var ctx=cv.getContext&&cv.getContext('2d'); if(!ctx)return;
  var strokes=vtBMarginStrokes(vtBCurrentPage());
  if(vtBMargin.drawing) strokes=strokes.concat([vtBMargin.drawing]);
  vtBDrawStrokes(ctx,strokes,cv.width,cv.height);
}
function vtBMarginPoint(cv,e){
  var r=cv.getBoundingClientRect();
  return [vtBClamp((e.clientX-r.left)/Math.max(1,r.width)*1000,0,1000,0),
          vtBClamp((e.clientY-r.top)/Math.max(1,r.height)*1000,0,1000,0)];
}
function vtBWireMarginCanvas(cv){
  cv.addEventListener('pointerdown',function(e){
    if(!vtBMargin.on) return;
    e.preventDefault(); e.stopPropagation();
    try{ cv.setPointerCapture(e.pointerId); }catch(err){}
    var p=vtBMarginPoint(cv,e);
    if(vtBMargin.erase){ vtBMarginEraseAt(p); return; }
    vtBMargin.drawing={p:vtBCurrentPage(),c:vtBMargin.color,
      w:vtBMargin.width,pts:[p]};
    vtBRedrawMargin();
  });
  cv.addEventListener('pointermove',function(e){
    if(!vtBMargin.on) return;
    e.preventDefault(); e.stopPropagation();
    var p=vtBMarginPoint(cv,e);
    if(vtBMargin.erase){
      if(e.buttons||e.pointerType==='pen') vtBMarginEraseAt(p);
      return;
    }
    if(!vtBMargin.drawing) return;
    var pts=vtBMargin.drawing.pts,last=pts[pts.length-1];
    if(Math.hypot(p[0]-last[0],p[1]-last[1])>=2.5){
      pts.push(p); vtBRedrawMargin();
    }
  });
  function end(e){
    if(!vtBMargin.on||!vtBMargin.drawing) return;
    e.preventDefault(); e.stopPropagation();
    var stroke=vtBMargin.drawing; vtBMargin.drawing=null;
    var x=vtBCharExtras();
    x.marginNotes=x.marginNotes.concat([vtBStrokeEncode(stroke)]).slice(-600);
    vtBSave();
    vtBRedrawMargin();
    vtBRefreshMarginCounts();
  }
  cv.addEventListener('pointerup',end);
  cv.addEventListener('pointercancel',end);
}
function vtBMarginEraseAt(p){
  var x=vtBCharExtras(),pageNo=vtBCurrentPage(),changed=false;
  x.marginNotes=x.marginNotes.filter(function(raw){
    var s=vtBStrokeDecode(raw);
    if(s&&s.p===pageNo&&vtBStrokeNear(s,p[0],p[1],26)){
      changed=true; return false;
    }
    return true;
  });
  if(changed){ vtBSave(); vtBRedrawMargin(); vtBRefreshMarginCounts(); }
}
function vtBMarginBar(){
  var bar=vtBEl('vtB-margin-bar');
  if(bar) return bar;
  bar=document.createElement('div');
  bar.id='vtB-margin-bar';
  bar.innerHTML='<span class="vtB-margin-title">Note a margine</span>'
    +'<button type="button" data-vtB-margin="pen" aria-pressed="true">Penna</button>'
    +'<button type="button" data-vtB-margin="erase" aria-pressed="false">Gomma tratto</button>'
    +'<button type="button" data-vtB-margin="undo">Annulla tratto</button>'
    +'<button type="button" data-vtB-margin="done" class="vtB-margin-done">Fine</button>';
  document.body.appendChild(bar);
  bar.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-vtB-margin]');
    if(!b) return;
    var act=b.getAttribute('data-vtb-margin');
    if(act==='pen') vtBMargin.erase=false;
    if(act==='erase') vtBMargin.erase=true;
    if(act==='undo'){
      var x=vtBCharExtras(),pageNo=vtBCurrentPage();
      for(var i=x.marginNotes.length-1;i>=0;i--){
        var s=vtBStrokeDecode(x.marginNotes[i]);
        if(s&&s.p===pageNo){ x.marginNotes.splice(i,1); break; }
      }
      vtBSave(); vtBRedrawMargin(); vtBRefreshMarginCounts();
    }
    if(act==='done') vtBMarginSet(false);
    vtBMarginBarSync();
  });
  return bar;
}
function vtBMarginBarSync(){
  var bar=vtBEl('vtB-margin-bar'); if(!bar) return;
  bar.hidden=!vtBMargin.on;
  bar.querySelectorAll('[data-vtB-margin]').forEach(function(b){
    if(b.getAttribute('data-vtb-margin')==='pen')
      b.setAttribute('aria-pressed',String(!vtBMargin.erase));
    if(b.getAttribute('data-vtb-margin')==='erase')
      b.setAttribute('aria-pressed',String(vtBMargin.erase));
  });
}
function vtBMarginSet(on){
  vtBMargin.on=!!on;
  if(on){ vtBMargin.show=true; vtBExtras().marginShow=true; vtBSave(); }
  vtBMarginBar(); vtBMarginBarSync(); vtBRedrawMargin();
  if(typeof announce==='function')
    try{ announce(on
      ?'Note a margine: scrivi sulla scheda, i tratti restano sul personaggio. Tocca Fine per uscire.'
      :'Note a margine chiuse.'); }catch(e){}
}
function vtBRefreshMarginCounts(){
  var el=vtBEl('vtB-margin-counts');
  if(el) el.textContent=vtBMarginCountsText();
  var preview=vtBEl('vtB-note-preview');
  if(preview) vtBDrawPreview(preview);
}
function vtBMarginCountsText(){
  var all=vtBCharExtras().marginNotes.map(vtBStrokeDecode).filter(Boolean);
  var p1=all.filter(function(s){return s.p===1;}).length;
  var p2=all.filter(function(s){return s.p===2;}).length;
  return 'Tratti salvati per '+(vtBChar()&&vtBChar().name||'questo personaggio')
    +': pagina 1 \u00b7 '+p1+', pagina 2 \u00b7 '+p2+'.';
}
function vtBDrawPreview(cv){
  var w=cv.clientWidth||300,h=cv.clientHeight||385;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  vtBDrawStrokes(cv.getContext('2d'),
    vtBMarginStrokes(vtBCurrentPage()),cv.width,cv.height);
}

/* ---------- set dadi un tocco ---------- */
function vtBRollSet(set){
  var parsed=vtBParseDiceExpr(set&&set.expr);
  if(!parsed){ vtBToast('Set non valido: controlla la formula.'); return; }
  var name=(set&&set.name)||parsed.label;
  if(parsed.animatable&&typeof diceState!=='undefined'
     &&typeof openDice==='function'&&typeof diceRoll==='function'){
    var g=parsed.groups[0];
    diceState.type=g.sides===100?'d%':'d'+g.sides;
    diceState.qty=parsed.mode==='normal'?g.qty:1;
    diceState.mod=parsed.mod;
    diceState.mode=parsed.mode;
    vtBApplyDicePreset(vtBExtras().dicePreset);
    vtBClose();
    openDice();
    if(typeof diceRenderControls==='function')
      try{ diceRenderControls(); }catch(e){}
    if(typeof renderDiceExtra==='function')
      try{ renderDiceExtra(); }catch(e){}
    setTimeout(function(){ try{ diceRoll(); }catch(e){} },60);
    if(typeof announce==='function')
      try{ announce('Set '+name+': '+parsed.label); }catch(e){}
    return;
  }
  /* Multi-gruppo o fuori dai limiti 3D: tiro immediato registrato. */
  var result=null;
  if(typeof rollExpression==='function'){
    try{ result=rollExpression(parsed.label.replace(/ (vantaggio|svantaggio)$/,''),
      name); }catch(e){}
  }
  if(!result){
    var total=parsed.mod,parts=[];
    parsed.groups.forEach(function(gr){
      var rolls=[];
      for(var i=0;i<gr.qty;i++)
        rolls.push(1+Math.floor(Math.random()*gr.sides));
      total+=rolls.reduce(function(a,b){return a+b;},0);
      parts.push(gr.qty+'d'+gr.sides+' ['+rolls.join(', ')+']');
    });
    result={label:name,total:total,
      detail:parts.join(' + ')+(parsed.mod?' '+(parsed.mod>0?'+':'')+parsed.mod:'')};
  } else result.label=name+' ('+parsed.label+')';
  if(typeof logRoll==='function'){ try{ logRoll(result); }catch(e){} }
  vtBToast(name+': '+result.total+' \u00b7 '+result.detail);
  vtBRender();
}
function vtBCurrentDiceExpr(){
  if(typeof diceState==='undefined'||!diceState) return '1d20';
  var qty=diceState.mode==='normal'?diceState.qty:1;
  return qty+diceState.type
    +(diceState.mod?(diceState.mod>0?'+':'')+diceState.mod:'')
    +(diceState.mode==='adv'?' vantaggio'
      :diceState.mode==='dis'?' svantaggio':'');
}

/* ---------- compendio: caricamento e apertura voci ---------- */
function vtBCompReady(){
  return typeof compItems!=='undefined'&&Array.isArray(compItems);
}
function vtBEnsureComp(){
  if(vtBCompReady()) return Promise.resolve(compItems);
  if(typeof loadCompendio==='function'){
    try{ return Promise.resolve(loadCompendio()); }catch(e){}
  }
  return Promise.reject(new Error('compendio non disponibile'));
}
function vtBCompCats(){
  if(typeof COMP_CATS!=='undefined'&&Array.isArray(COMP_CATS))
    return COMP_CATS.filter(function(c){
      return ['Tutte','Preferiti','Recenti'].indexOf(c)<0;});
  if(vtBCompReady())
    return Array.from(new Set(compItems.map(function(i){return i.cat;})));
  return ['Incantesimi','Specie','Classi','Sottoclassi','Background',
    'Talenti','Equipaggiamento','Condizioni','Regole','Opzioni',
    'Servizi','Creature','Lingue','Homebrew'];
}
function vtBOpenCompItem(item){
  if(!item) return;
  vtBRelatedFor=item;
  vtBEnsureComp().then(function(){
    var fresh=(typeof compById!=='undefined'&&compById[item._key||item.id])||item;
    if(vtBHasState()){
      state.compRecent=[fresh._key]
        .concat((state.compRecent||[]).filter(function(k){return k!==fresh._key;}))
        .slice(0,60);
      vtBSave();
    }
    vtBClose();
    var section=vtBEl('compendio');
    if(section&&typeof compRenderDetail==='function'){
      section.hidden=false;
      compRenderDetail(fresh);
      vtBInjectRelated();
    } else if(typeof openCompendio==='function') openCompendio();
  }).catch(function(){
    vtBToast('Compendio non caricato: controlla la connessione e riprova.');
  });
}
function vtBApplyBaseFilter(f){
  /* Filtro salvato dal compendio base: categoria+sotto+ricerca. */
  try{
    if(typeof compCat!=='undefined') compCat=f.baseCat||'Tutte';
    if(typeof compSub!=='undefined') compSub=f.baseSub||'';
    if(typeof compQuery!=='undefined') compQuery=f.query||'';
    if(typeof compShown!=='undefined') compShown=80;
  }catch(e){}
  var search=vtBEl('comp-search');
  if(search) search.value=f.query||'';
  vtBClose();
  if(typeof openCompendio==='function'){
    var p=openCompendio();
    if(p&&p.then) p.then(function(){
      try{ if(typeof compRenderList==='function') compRenderList(); }catch(e){}
    });
  }
}

/* ---------- homebrew: download / copia / condividi ---------- */
function vtBHomebrewExportText(){
  return JSON.stringify({
    type:'scheda-dnd-homebrew',version:1,
    exportedAt:new Date().toISOString(),
    items:(vtBHasState()?(state.homebrew||[]):[])
      .map(vtBHomebrewSanitize).filter(Boolean)
  },null,2);
}
function vtBDownload(name,text){
  var blob=new Blob([text],{type:'application/json'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=url; a.download=name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},4000);
}
function vtBImportHomebrew(text,replace){
  var parsed=vtBHomebrewParseImport(text);
  if(!parsed.ok){ vtBToast(parsed.error); return parsed; }
  if(!vtBHasState()){ vtBToast('Scheda non pronta.'); return parsed; }
  var merged=vtBHomebrewMerge(state.homebrew||[],parsed.items,replace);
  state.homebrew=merged.items;
  try{ if(typeof compItems!=='undefined'){ compItems=null; compById={}; } }catch(e){}
  vtBSave(true);
  vtBToast('Homebrew importate: '+merged.added+' nuove'
    +(merged.duplicates?', '+merged.duplicates+' duplicate saltate':'')
    +(parsed.skipped?', '+parsed.skipped+' non valide saltate':'')+'.');
  vtBRender();
  return parsed;
}

/* ---------- dialog vtB ---------- */
function vtBTabsHtml(){
  var tabs=[['penna','Penna'],['note','Note margini'],['dadi','Dadi'],
    ['compendio','Compendio'],['homebrew','Homebrew']];
  return '<div class="vtB-tabs" role="tablist" aria-label="Sezioni">'
    +tabs.map(function(t){
      return '<button type="button" role="tab" data-vtB-tab="'+t[0]+'"'
        +' aria-selected="'+(vtBTab===t[0])+'"'
        +' class="vtB-tab'+(vtBTab===t[0]?' vtB-on':'')+'">'+t[1]+'</button>';
    }).join('')+'</div>';
}
function vtBChip(action,arg,label,on,extra){
  return '<button type="button" class="vtB-chip'+(on?' vtB-on':'')+'"'
    +' data-vtB-action="'+action+'" data-vtB-arg="'+vtBEsc(arg)+'"'
    +' aria-pressed="'+!!on+'" '+(extra||'')+'>'+label+'</button>';
}
function vtBPennaHtml(){
  var x=vtBExtras();
  var tool='hand';
  try{ tool=(typeof directTool!=='undefined'&&directTool)||'hand'; }catch(e){}
  var dict=vtBHasState()?(state.personalDict||{}):{};
  var dictWords=Object.keys(dict).sort(function(a,b){
    return String(dict[a]).localeCompare(String(dict[b]),'it');});
  var corrections=Object.keys(x.corrections);
  return '<section class="vtB-sec"><h3>Penna e corsivo</h3>'
    +'<p class="vtB-small">Strumento attuale: <strong>'
    +(tool==='pen'?'Penna':tool==='eraser'?'Gomma':'Mano')+'</strong>. '
    +'In corsivo il riconoscimento sbaglia soprattutto su rn/m, cl/d, '
    +'doppie e accenti: qui sotto correggi una parola una volta e la '
    +'scheda la impara per le prossime.</p>'
    +'<div class="vtB-row">'
    +vtBChip('toggle-cursive','',x.cursive?'Corsivo attivo':'Modalita\u2019 corsivo',x.cursive)
    +vtBChip('toggle-highlight','',x.penHighlight?'Caselle scrivibili evidenziate':'Evidenzia caselle in Penna',x.penHighlight)
    +'<button type="button" class="vtB-btn" data-vtB-action="activate-pen">Attiva Penna sulla scheda</button>'
    +'</div>'
    +'<label class="vtB-label" for="vtB-pen-text">Testo riconosciuto da rifinire</label>'
    +'<textarea id="vtB-pen-text" rows="2" placeholder="Es. Marchio del Cacciatore, spada lunga\u2026"></textarea>'
    +'<div class="vtB-row">'
    +'<button type="button" class="vtB-btn" data-vtB-action="pen-analyze">Alternative per parola</button>'
    +'<button type="button" class="vtB-ghost" data-vtB-action="pen-apply">Applica correzioni imparate</button>'
    +'<button type="button" class="vtB-ghost" data-vtB-action="pen-copy">Copia testo</button>'
    +'</div><div id="vtB-pen-words" aria-live="polite"></div>'
    +'<h4>Correggi e insegna</h4>'
    +'<div class="vtB-grid2">'
    +'<input type="text" id="vtB-corr-wrong" placeholder="Come lo legge (es. Cacciatove)" aria-label="Parola letta male">'
    +'<input type="text" id="vtB-corr-right" placeholder="Come deve essere (Cacciatore)" aria-label="Parola giusta">'
    +'</div><div class="vtB-row">'
    +'<button type="button" class="vtB-btn" data-vtB-action="corr-learn">Impara correzione</button>'
    +'</div>'
    +(corrections.length
      ?'<p class="vtB-small">Correzioni imparate (tocca per dimenticare):</p><div class="vtB-row">'
        +corrections.map(function(k){
          return vtBChip('corr-delete',k,
            vtBEsc(k)+' \u2192 '+vtBEsc(x.corrections[k].to)+' \u00d7',false);
        }).join('')+'</div>'
      :'<p class="vtB-small">Nessuna correzione imparata finora.</p>')
    +'<h4>Dizionario personale ('+dictWords.length+')</h4>'
    +'<div class="vtB-grid2">'
    +'<input type="text" id="vtB-dict-word" placeholder="Nome o parola rara da imparare" aria-label="Parola da aggiungere al dizionario">'
    +'<button type="button" class="vtB-ghost" data-vtB-action="dict-add">Aggiungi parola</button>'
    +'</div>'
    +(dictWords.length
      ?'<div class="vtB-row vtB-scrollrow">'+dictWords.slice(0,80).map(function(k){
          return vtBChip('dict-delete',k,vtBEsc(dict[k])+' \u00d7',false);
        }).join('')+'</div>'
        +(dictWords.length>80?'<p class="vtB-small">Prime 80 di '+dictWords.length+'.</p>':'')
      :'<p class="vtB-small">Vuoto: si riempie con le correzioni confermate.</p>')
    +'</section>';
}
function vtBNoteHtml(){
  var x=vtBExtras();
  var colors=[['#1e3a8a','Blu'],['#9b2226','Rosso'],['#2e6b34','Verde'],['#2b2620','Nero']];
  return '<section class="vtB-sec"><h3>Note a mano libera nei margini</h3>'
    +'<p class="vtB-small" id="vtB-margin-counts">'+vtBEsc(vtBMarginCountsText())+'</p>'
    +'<p class="vtB-small">I tratti sono vettoriali compatti, salvati per '
    +'personaggio e pagina, e restano disegnati sopra la scheda. '
    +'Non entrano nei campi: sono appunti a margine, come a matita.</p>'
    +'<div class="vtB-row">'
    +'<button type="button" class="vtB-btn" data-vtB-action="margin-write">Scrivi sulla scheda (pagina '+vtBCurrentPage()+')</button>'
    +vtBChip('margin-toggle-show','',vtBMargin.show?'Note visibili':'Note nascoste',vtBMargin.show)
    +'<button type="button" class="vtB-ghost" data-vtB-action="margin-undo">Annulla ultimo tratto</button>'
    +'<button type="button" class="vtB-ghost" data-vtB-action="margin-clear">Cancella pagina '+vtBCurrentPage()+'</button>'
    +'</div>'
    +'<div class="vtB-row" role="group" aria-label="Colore nota">'
    +colors.map(function(c){
      return '<button type="button" class="vtB-swatch'+(vtBMargin.color===c[0]?' vtB-on':'')+'"'
        +' data-vtB-action="margin-color" data-vtB-arg="'+c[0]+'"'
        +' aria-label="Colore '+c[1]+'" aria-pressed="'+(vtBMargin.color===c[0])+'"'
        +' style="background:'+c[0]+'"></button>';
    }).join('')
    +[[1.4,'Fine'],[2.2,'Medio'],[3.6,'Grosso']].map(function(w){
      return vtBChip('margin-width',String(w[0]),w[1],vtBMargin.width===w[0]);
    }).join('')
    +'</div>'
    +'<canvas id="vtB-note-preview" class="vtB-note-preview" '
    +'aria-label="Anteprima note pagina '+vtBCurrentPage()+'"></canvas>'
    +'<p class="vtB-small">Anteprima pagina '+vtBCurrentPage()
    +': cambia pagina sulla scheda per vedere l\u2019altra. '
    +(x.marginShow?'':'Le note sono nascoste sulla scheda.')+'</p>'
    +'</section>';
}
function vtBStatsHtml(title,st){
  if(!st.count)
    return '<div class="vtB-card"><h4>'+title+'</h4>'
      +'<p class="vtB-small">Nessun tiro registrato.</p></div>';
  var maxHist=Math.max.apply(null,st.hist.concat([1]));
  var bars=st.hist.map(function(n,i){
    return '<span class="vtB-bar'+(i===0?' vtB-bar1':i===19?' vtB-bar20':'')+'"'
      +' title="d20 '+(i+1)+': '+n+'" style="height:'
      +Math.max(4,Math.round(n/maxHist*100))+'%"></span>';
  }).join('');
  return '<div class="vtB-card"><h4>'+title+'</h4>'
    +'<div class="vtB-statgrid">'
    +'<span><b>'+st.count+'</b>tiri</span>'
    +'<span><b>'+st.mean.toFixed(1)+'</b>media totale</span>'
    +'<span><b>'+st.median+'</b>mediana</span>'
    +'<span><b>'+st.min+'\u2013'+st.max+'</b>min\u2013max</span>'
    +'<span><b>'+st.crit+'</b>20 naturali</span>'
    +'<span><b>'+st.fumble+'</b>1 naturali</span>'
    +(st.d20Mean!=null?'<span><b>'+st.d20Mean.toFixed(1)+'</b>media d20 ('+st.d20.length+')</span>':'')
    +'<span><b>'+st.adv+' / '+st.dis+'</b>vant. / svant.</span>'
    +'</div>'
    +(st.d20.length?'<div class="vtB-hist" aria-label="Distribuzione d20 da 1 a 20">'+bars+'</div>'
      +'<p class="vtB-small vtB-histlab"><span>1</span><span>d20 grezzo</span><span>20</span></p>':'')
    +(st.byLabel.length?'<p class="vtB-small">Piu\u2019 tirati: '
      +st.byLabel.map(function(l){return vtBEsc(l.label)+' \u00d7'+l.n;}).join(' \u00b7 ')
      +'</p>':'')
    +'</div>';
}
function vtBDadiHtml(){
  var x=vtBExtras(),ch=vtBCharExtras();
  var sets=ch.diceSets||[];
  var session=vtBRollStats(x.sessionRolls);
  var registro=vtBRollStats(vtBHasState()?(state.rollLog||[]):[]);
  var soundOn=vtBHasState()&&state.settings&&state.settings.sound;
  return '<section class="vtB-sec"><h3>Set dadi: un tocco e tira</h3>'
    +'<p class="vtB-small">Set di '+(vtBChar()&&vtBChar().name||'questo personaggio')
    +'. Un gruppo solo (fino a 10 dadi) si anima in 3D sulla scheda; '
    +'formule miste come 2d6+1d4+3 tirano subito e finiscono nel registro.</p>'
    +'<div class="vtB-sets">'
    +(sets.length?sets.map(function(s){
      return '<span class="vtB-setwrap">'
        +'<button type="button" class="vtB-set" data-vtB-action="set-roll" data-vtB-arg="'+vtBEsc(s.id)+'">'
        +'<b>'+vtBEsc(s.name)+'</b><small>'+vtBEsc(s.expr)+'</small></button>'
        +'<button type="button" class="vtB-setdel" data-vtB-action="set-delete" data-vtB-arg="'+vtBEsc(s.id)+'" aria-label="Elimina set '+vtBEsc(s.name)+'">\u00d7</button>'
        +'</span>';
    }).join(''):'<p class="vtB-small">Nessun set: creane uno qui sotto.</p>')
    +'</div>'
    +'<div class="vtB-grid2">'
    +'<input type="text" id="vtB-set-name" placeholder="Nome set (es. Furtivita\u2019)" aria-label="Nome set">'
    +'<input type="text" id="vtB-set-expr" placeholder="Formula (es. 1d20+7, 2d6+1d4+3)" aria-label="Formula set">'
    +'</div><div class="vtB-row">'
    +'<button type="button" class="vtB-btn" data-vtB-action="set-add">Salva set</button>'
    +'<button type="button" class="vtB-ghost" data-vtB-action="set-add-current">Salva dadi attuali ('+vtBEsc(vtBCurrentDiceExpr())+')</button>'
    +'</div>'
    +'<h4>Materiale e colore</h4><div class="vtB-row">'
    +vtBDicePresets.map(function(p){
      return '<button type="button" class="vtB-chip vtB-preset'+(x.dicePreset===p.id?' vtB-on':'')+'"'
        +' data-vtB-action="dice-preset" data-vtB-arg="'+p.id+'"'
        +' aria-pressed="'+(x.dicePreset===p.id)+'">'
        +'<span class="vtB-dot" style="background:'+p.sw+'"></span>'+p.name+'</button>';
    }).join('')+'</div>'
    +'<h4>Suono</h4><div class="vtB-row">'
    +vtBSoundPresets.map(function(p){
      return vtBChip('sound-preset',p.id,p.name,x.soundPreset===p.id);
    }).join('')
    +'<button type="button" class="vtB-ghost" data-vtB-action="sound-test">Prova suono</button>'
    +'</div>'
    +'<p class="vtB-small">Suono dadi della scheda: <strong>'
    +(soundOn?'attivo':'spento')+'</strong>'
    +(soundOn?'':' (accendilo dal pannello Dadi per sentirlo nei tiri; la prova qui sopra suona comunque)')
    +'. Volume <input type="range" id="vtB-sound-vol" min="0" max="100" value="'
    +Math.round(x.soundVolume*100)+'" aria-label="Volume suono dadi"></p>'
    +'<h4>Storico e statistiche</h4>'
    +vtBStatsHtml('Questa sessione'+(x.sessionStart
      ?' (dal '+new Date(x.sessionStart).toLocaleTimeString('it-IT',
        {hour:'2-digit',minute:'2-digit'})+')':''),session)
    +vtBStatsHtml('Registro tiri (ultimi 60 della scheda)',registro)
    +(x.sessionRolls.length
      ?'<div class="vtB-log">'+x.sessionRolls.slice(0,15).map(function(r){
          return '<div class="vtB-logrow"><span>'+vtBEsc(r.label)
            +'<small>'+vtBEsc(r.detail)+'</small></span><b>'+r.total+'</b></div>';
        }).join('')+'</div>'
        +'<div class="vtB-row"><button type="button" class="vtB-ghost" data-vtB-action="session-clear">Azzera sessione</button></div>'
      :'')
    +'</section>';
}
function vtBCompendioHtml(){
  var x=vtBExtras();
  var cats=vtBCompCats();
  var detail=null;
  try{ detail=(typeof compDetail!=='undefined')?compDetail:null; }catch(e){}
  var relatedFor=vtBRelatedFor||detail;
  var related=(relatedFor&&vtBCompReady())
    ?vtBRelated(relatedFor,compItems,10):[];
  return '<section class="vtB-sec"><h3>Compendio: filtri combinati</h3>'
    +'<p class="vtB-small">'+(vtBCompReady()
      ?compItems.length.toLocaleString('it')+' voci caricate.'
      :'Compendio non ancora caricato: la ricerca lo carica.')
    +' Combina categorie, parole, meta (classe/scuola/tag), preferiti e recenti.</p>'
    +'<input type="search" id="vtB-comp-query" placeholder="Parole (tutte devono esserci)\u2026" '
    +'value="'+vtBEsc(vtBFilter.query)+'" aria-label="Parole da cercare">'
    +'<div class="vtB-row vtB-scrollrow" role="group" aria-label="Categorie">'
    +cats.map(function(c){
      return vtBChip('filter-cat',c,c,vtBFilter.cats.indexOf(c)>=0);
    }).join('')+'</div>'
    +'<div class="vtB-grid2">'
    +'<input type="text" id="vtB-comp-sub" placeholder="Sottocategoria (es. Livello 3, Manovra)" '
    +'value="'+vtBEsc(vtBFilter.subs.join(', '))+'" aria-label="Filtro sottocategoria">'
    +'<input type="text" id="vtB-comp-meta" placeholder="Meta: classe, scuola, tag\u2026" '
    +'value="'+vtBEsc(vtBFilter.meta)+'" aria-label="Filtro meta">'
    +'<select id="vtB-comp-sort" aria-label="Ordinamento">'
    +[['name','Nome'],['cat','Categoria'],['recent','Recenti']].map(function(o){
      return '<option value="'+o[0]+'"'+(vtBFilter.sort===o[0]?' selected':'')+'>'+o[1]+'</option>';
    }).join('')+'</select></div>'
    +'<div class="vtB-row">'
    +vtBChip('filter-fav','','Solo preferiti',vtBFilter.onlyFav)
    +vtBChip('filter-recent','','Solo recenti',vtBFilter.onlyRecent)
    +'<button type="button" class="vtB-btn" data-vtB-action="filter-run">Cerca con questi filtri</button>'
    +'<button type="button" class="vtB-ghost" data-vtB-action="filter-reset">Azzera</button>'
    +'</div>'
    +'<div id="vtB-comp-results">'
    +(vtBResults?vtBResultsHtml():'<p class="vtB-small">Nessuna ricerca combinata ancora.</p>')
    +'</div>'
    +'<h4>Filtri salvati</h4>'
    +(x.compFilters.length
      ?'<div class="vtB-row">'+x.compFilters.map(function(f){
          return '<span class="vtB-setwrap">'
            +'<button type="button" class="vtB-chip" data-vtB-action="filter-apply" data-vtB-arg="'+vtBEsc(f.id)+'">'+vtBEsc(f.name)+'</button>'
            +'<button type="button" class="vtB-setdel" data-vtB-action="filter-delete" data-vtB-arg="'+vtBEsc(f.id)+'" aria-label="Elimina filtro '+vtBEsc(f.name)+'">\u00d7</button></span>';
        }).join('')+'</div>'
      :'<p class="vtB-small">Nessuno: salva la combinazione qui sopra o il filtro attuale del Compendio.</p>')
    +'<div class="vtB-grid2">'
    +'<input type="text" id="vtB-filter-name" placeholder="Nome filtro (es. Incantesimi da Ranger)" aria-label="Nome filtro">'
    +'<button type="button" class="vtB-ghost" data-vtB-action="filter-save">Salva combinazione</button>'
    +'</div><div class="vtB-row">'
    +'<button type="button" class="vtB-ghost" data-vtB-action="filter-save-base">Salva filtro attuale del Compendio</button>'
    +'</div>'
    +'<h4>Voci correlate'+(relatedFor?' a '+vtBEsc(relatedFor.name):'')+'</h4>'
    +(relatedFor
      ?(related.length
        ?'<div class="vtB-related">'+related.map(function(r){
            return '<button type="button" class="vtB-rel" data-vtB-action="comp-open" data-vtB-arg="'+vtBEsc(r.item._key||r.item.id)+'">'
              +'<b>'+vtBEsc(r.item.name)+'</b><small>'+vtBEsc(r.item.cat)+' \u00b7 '
              +vtBEsc(r.item.sub)+' \u2014 '+vtBEsc(r.why)+'</small></button>';
          }).join('')+'</div>'
        :'<p class="vtB-small">Carica il compendio o apri una voce per vedere le correlate.</p>')
      :'<p class="vtB-small">Apri una voce dal Compendio (o cercala qui sopra): le correlate compaiono qui e in fondo alla sua scheda.</p>')
    +'</section>';
}
function vtBResultsHtml(){
  if(!vtBResults) return '';
  var list=vtBResults;
  return '<p class="vtB-small"><strong>'+list.length.toLocaleString('it')
    +'</strong> risultat'+(list.length===1?'o':'i')
    +(list.length>60?', prime 60':'')+'.</p>'
    +'<div class="vtB-results">'+list.slice(0,60).map(function(i){
      return '<div class="vtB-result"><span class="vtB-grow"><b>'+vtBEsc(i.name)+'</b>'
        +'<small>'+vtBEsc(i.cat)+' \u00b7 '+vtBEsc(i.sub)+'</small></span>'
        +'<button type="button" class="vtB-ghost" data-vtB-action="comp-open" data-vtB-arg="'+vtBEsc(i._key||i.id)+'">Apri</button>'
        +'<button type="button" class="vtB-ghost" data-vtB-action="comp-related" data-vtB-arg="'+vtBEsc(i._key||i.id)+'">Correlate</button>'
        +'<button type="button" class="vtB-btn" data-vtB-action="comp-add" data-vtB-arg="'+vtBEsc(i._key||i.id)+'">Aggiungi</button>'
        +'</div>';
    }).join('')+'</div>';
}
function vtBHomebrewHtml(){
  var items=vtBHasState()?(state.homebrew||[]):[];
  return '<section class="vtB-sec"><h3>Homebrew: condividi in JSON</h3>'
    +'<p class="vtB-small">'+items.length+' voci tue nel compendio. '
    +'L\u2019export contiene solo le homebrew (niente personaggi): '
    +'mandalo a chi vuoi, l\u2019import unisce senza duplicati.</p>'
    +'<div class="vtB-row">'
    +'<button type="button" class="vtB-btn" data-vtB-action="hb-download">Scarica JSON</button>'
    +'<button type="button" class="vtB-ghost" data-vtB-action="hb-copy">Copia JSON</button>'
    +'<button type="button" class="vtB-ghost" data-vtB-action="hb-share">Condividi\u2026</button>'
    +'</div>'
    +'<label class="vtB-label" for="vtB-hb-import">Importa: incolla JSON o scegli il file</label>'
    +'<textarea id="vtB-hb-import" rows="4" placeholder=\'{"type":"scheda-dnd-homebrew","items":[...]}\'></textarea>'
    +'<div class="vtB-row">'
    +'<label class="vtB-ghost vtB-file">File JSON<input type="file" id="vtB-hb-file" accept=".json,application/json" hidden></label>'
    +'<label class="vtB-small"><input type="checkbox" id="vtB-hb-replace"> Sostituisci le mie invece di unire</label>'
    +'<button type="button" class="vtB-btn" data-vtB-action="hb-import">Importa</button>'
    +'</div>'
    +(items.length
      ?'<div class="vtB-results">'+items.slice(0,40).map(function(i){
          return '<div class="vtB-result"><span class="vtB-grow"><b>'+vtBEsc(i.name)+'</b>'
            +'<small>'+vtBEsc(i.sub)+'</small></span>'
            +'<button type="button" class="vtB-ghost" data-vtB-action="hb-add" data-vtB-arg="'+vtBEsc(i.id)+'">Aggiungi alla scheda</button>'
            +'</div>';
        }).join('')+'</div>'
        +(items.length>40?'<p class="vtB-small">Prime 40 di '+items.length+'.</p>':'')
      :'<p class="vtB-small">Nessuna homebrew: aggiungine da Strumenti o importa un file.</p>')
    +'</section>';
}
function vtBBodyHtml(){
  if(vtBTab==='note') return vtBNoteHtml();
  if(vtBTab==='dadi') return vtBDadiHtml();
  if(vtBTab==='compendio') return vtBCompendioHtml();
  if(vtBTab==='homebrew') return vtBHomebrewHtml();
  return vtBPennaHtml();
}
function vtBRender(){
  var body=vtBEl('vtB-body'); if(!body) return;
  var keep={};
  ['vtB-pen-text','vtB-corr-wrong','vtB-corr-right','vtB-dict-word',
   'vtB-set-name','vtB-set-expr','vtB-comp-query','vtB-comp-meta','vtB-comp-sub',
   'vtB-filter-name','vtB-hb-import'].forEach(function(id){
    var el=vtBEl(id); if(el) keep[id]=el.value;
  });
  var tabs=vtBEl('vtB-tabs');
  if(tabs) tabs.innerHTML=vtBTabsHtml();
  body.innerHTML=vtBBodyHtml();
  Object.keys(keep).forEach(function(id){
    var el=vtBEl(id); if(el&&keep[id]) el.value=keep[id];
  });
  vtBWireBody();
  var preview=vtBEl('vtB-note-preview');
  if(preview){
    if(typeof requestAnimationFrame==='function')
      requestAnimationFrame(function(){ vtBDrawPreview(preview); });
    else vtBDrawPreview(preview);
  }
  var msg=vtBEl('vtB-msg');
  if(msg) msg.textContent=vtBMsg||'';
}
function vtBOpen(tab){
  if(typeof document==='undefined') return;
  vtBHydrate(); vtBWrapAll(); vtBSyncPenHighlight();
  if(tab&&['penna','note','dadi','compendio','homebrew'].indexOf(tab)>=0)
    vtBTab=tab;
  var backdrop=vtBEl('vtB-backdrop');
  if(!backdrop){
    backdrop=document.createElement('div');
    backdrop.id='vtB-backdrop';
    backdrop.innerHTML='<section id="vtB-dialog" role="dialog" aria-modal="true" '
      +'aria-labelledby="vtB-title">'
      +'<div class="vtB-head"><h2 id="vtB-title">Penna, dadi e compendio</h2>'
      +'<button type="button" id="vtB-close" aria-label="Chiudi">\u00d7</button></div>'
      +'<div id="vtB-tabs"></div>'
      +'<p id="vtB-msg" role="status"></p>'
      +'<div id="vtB-body"></div></section>';
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click',function(e){
      if(e.target===backdrop) vtBClose();
    });
    vtBEl('vtB-close').addEventListener('click',vtBClose);
    backdrop.addEventListener('click',vtBClick);
    backdrop.addEventListener('input',vtBInput);
    backdrop.addEventListener('change',vtBChange);
  }
  backdrop.hidden=false;
  document.body.classList.add('vtB-open');
  vtBRender();
  var vtBDlg=vtBEl('vtB-dialog'); if(vtBDlg) vtBDlg.scrollTop=0;
  var first=backdrop.querySelector('.vtB-tab.vtB-on')||vtBEl('vtB-close');
  if(first) first.focus({preventScroll:true});
}
function vtBClose(){
  var backdrop=vtBEl('vtB-backdrop');
  if(backdrop) backdrop.hidden=true;
  document.body.classList.remove('vtB-open');
  vtBRedrawMargin();
}

/* ---------- eventi del dialog ---------- */
function vtBVal(id){ var el=vtBEl(id); return el?el.value:''; }
function vtBReadFilterForm(){
  vtBFilter.query=vtBVal('vtB-comp-query');
  vtBFilter.meta=vtBVal('vtB-comp-meta');
  vtBFilter.subs=vtBVal('vtB-comp-sub').split(',')
    .map(function(s){return s.trim();}).filter(Boolean);
  var sort=vtBEl('vtB-comp-sort');
  if(sort) vtBFilter.sort=sort.value;
}
function vtBRunFilter(){
  vtBReadFilterForm();
  var box=vtBEl('vtB-comp-results');
  if(box) box.innerHTML='<p class="vtB-small" role="status">Carico il compendio\u2026</p>';
  vtBEnsureComp().then(function(items){
    vtBResults=vtBCompFilter(items,vtBFilter,
      vtBHasState()?(state.compFav||[]):[],
      vtBHasState()?(state.compRecent||[]):[]);
    vtBRender();
  }).catch(function(){
    vtBToast('Compendio non caricato: controlla la connessione e riprova.');
    vtBRender();
  });
}
function vtBPenAnalyze(){
  var text=vtBVal('vtB-pen-text');
  var box=vtBEl('vtB-pen-words'); if(!box) return;
  var words=text.split(/\s+/).filter(Boolean);
  if(!words.length){
    box.innerHTML='<p class="vtB-small">Scrivi o incolla prima il testo riconosciuto.</p>';
    return;
  }
  box.innerHTML='<p class="vtB-small">Tocca una parola per le alternative:</p>'
    +'<div class="vtB-row">'+words.map(function(w,i){
      return '<button type="button" class="vtB-chip" data-vtB-action="pen-word" '
        +'data-vtB-arg="'+i+'">'+vtBEsc(w)+'</button>';
    }).join('')+'</div><div id="vtB-pen-alts"></div>';
}
function vtBPenWordAlts(index){
  var text=vtBVal('vtB-pen-text');
  var words=text.split(/\s+/).filter(Boolean);
  var word=words[index]; if(!word) return;
  var box=vtBEl('vtB-pen-alts'); if(!box) return;
  var clean=word.replace(/^[^A-Za-z\u00C0-\u00FF']+|[^A-Za-z\u00C0-\u00FF']+$/g,'');
  var suggestions=vtBSuggest(clean);
  if(!suggestions.length){
    box.innerHTML='<p class="vtB-small">Nessuna alternativa per \u00ab'
      +vtBEsc(clean)+'\u00bb: correggila sotto in \u00abCorreggi e insegna\u00bb.</p>';
    return;
  }
  box.innerHTML='<p class="vtB-small">Alternative per \u00ab'+vtBEsc(clean)+'\u00bb:</p>'
    +'<div class="vtB-row">'+suggestions.map(function(s){
      return '<button type="button" class="vtB-chip" data-vtB-action="pen-replace" '
        +'data-vtB-arg="'+index+'" data-vtB-word="'+vtBEsc(s.word)+'" '
        +'title="'+vtBEsc(s.why)+'">'+vtBEsc(s.word)
        +' <small>'+vtBEsc(s.why)+'</small></button>';
    }).join('')+'</div>';
}
function vtBClick(e){
  var tab=e.target.closest&&e.target.closest('[data-vtB-tab]');
  if(tab){ vtBTab=tab.getAttribute('data-vtb-tab'); vtBMsg=''; vtBRender(); return; }
  var b=e.target.closest&&e.target.closest('[data-vtB-action]');
  if(!b) return;
  var act=b.getAttribute('data-vtb-action'),arg=b.getAttribute('data-vtb-arg')||'';
  var x=vtBExtras();
  if(act==='toggle-cursive'){
    x.cursive=!x.cursive; vtBSave(); vtBSyncPenHighlight(); vtBRender();
    vtBToast(x.cursive
      ?'Modalita\u2019 corsivo attiva: correzioni piu\u2019 permissive su rn/m, cl/d e doppie.'
      :'Modalita\u2019 corsivo spenta.');
  }
  else if(act==='toggle-highlight'){
    x.penHighlight=!x.penHighlight; vtBSave(); vtBSyncPenHighlight(); vtBRender();
  }
  else if(act==='activate-pen'){
    vtBClose();
    if(typeof setDirectTool==='function'){
      try{ setDirectTool('pen',true); }catch(err){}
    }
    vtBSyncPenHighlight();
  }
  else if(act==='pen-analyze') vtBPenAnalyze();
  else if(act==='pen-word') vtBPenWordAlts(parseInt(arg,10));
  else if(act==='pen-replace'){
    var idx=parseInt(arg,10),replacement=b.getAttribute('data-vtb-word')||'';
    var words=vtBVal('vtB-pen-text').split(/\s+/).filter(Boolean);
    var original=words[idx]||'';
    var clean=original.replace(/^[^A-Za-z\u00C0-\u00FF']+|[^A-Za-z\u00C0-\u00FF']+$/g,'');
    words[idx]=original.replace(clean,replacement);
    var ta=vtBEl('vtB-pen-text'); if(ta) ta.value=words.join(' ');
    vtBLearnCorrection(clean,replacement);
    vtBToast('Parola corretta e imparata: '+clean+' \u2192 '+replacement+'.');
    vtBPenAnalyze();
  }
  else if(act==='pen-apply'){
    var ta2=vtBEl('vtB-pen-text');
    if(ta2){
      var fixed=vtBApplyCorrections(ta2.value,x.corrections);
      if(x.cursive)
        fixed=vtBJoinSplitLetters(fixed,new Set(vtBDictWords().map(vtBNorm)));
      ta2.value=fixed;
      vtBToast('Correzioni imparate applicate.');
      vtBPenAnalyze();
    }
  }
  else if(act==='pen-copy'){
    var text=vtBVal('vtB-pen-text');
    if(navigator.clipboard&&text)
      navigator.clipboard.writeText(text).then(function(){
        vtBToast('Testo copiato.');},function(){});
  }
  else if(act==='corr-learn'){
    if(vtBLearnCorrection(vtBVal('vtB-corr-wrong'),vtBVal('vtB-corr-right'))){
      vtBToast('Correzione imparata: la applichero\u2019 al riconoscimento.');
      vtBRender();
    } else vtBToast('Servono parola letta male e parola giusta, diverse.');
  }
  else if(act==='corr-delete'){
    delete x.corrections[arg]; vtBSave(); vtBRender();
  }
  else if(act==='dict-add'){
    var word=vtBVal('vtB-dict-word').trim();
    if(word&&vtBHasState()){
      state.personalDict=state.personalDict||{};
      state.personalDict[vtBNorm(word)]=word;
      try{ if(typeof ocrDictCache!=='undefined') ocrDictCache=null; }catch(err){}
      vtBSave(); vtBToast('Parola imparata: '+word+'.'); vtBRender();
    }
  }
  else if(act==='dict-delete'){
    if(vtBHasState()&&state.personalDict) delete state.personalDict[arg];
    try{ if(typeof ocrDictCache!=='undefined') ocrDictCache=null; }catch(err){}
    vtBSave(); vtBRender();
  }
  else if(act==='margin-write'){ vtBClose(); vtBMarginSet(true); }
  else if(act==='margin-toggle-show'){
    vtBMargin.show=!vtBMargin.show;
    x.marginShow=vtBMargin.show; vtBSave(); vtBRedrawMargin(); vtBRender();
  }
  else if(act==='margin-undo'||act==='margin-clear'){
    var cx=vtBCharExtras(),pageNo=vtBCurrentPage();
    if(act==='margin-clear'){
      if(b.dataset.vtbConfirm!=='1'){
        b.dataset.vtbConfirm='1';
        b.textContent='Tocca di nuovo: cancello pagina '+pageNo;
        return;
      }
      cx.marginNotes=cx.marginNotes.filter(function(raw){
        var s=vtBStrokeDecode(raw); return !s||s.p!==pageNo;});
    } else {
      for(var i=cx.marginNotes.length-1;i>=0;i--){
        var s2=vtBStrokeDecode(cx.marginNotes[i]);
        if(s2&&s2.p===pageNo){ cx.marginNotes.splice(i,1); break; }
      }
    }
    vtBSave(); vtBRedrawMargin(); vtBRender();
  }
  else if(act==='margin-color'){ vtBMargin.color=arg; vtBRender(); }
  else if(act==='margin-width'){ vtBMargin.width=parseFloat(arg)||2.2; vtBRender(); }
  else if(act==='set-roll'){
    var set=(vtBCharExtras().diceSets||[]).filter(function(s){
      return s.id===arg;})[0];
    if(set) vtBRollSet(set);
  }
  else if(act==='set-delete'){
    var cx2=vtBCharExtras();
    cx2.diceSets=(cx2.diceSets||[]).filter(function(s){return s.id!==arg;});
    vtBSave(); vtBRender();
  }
  else if(act==='set-add'||act==='set-add-current'){
    var expr=act==='set-add-current'?vtBCurrentDiceExpr():vtBVal('vtB-set-expr');
    var parsed=vtBParseDiceExpr(expr);
    if(!parsed){
      vtBToast('Formula non valida: esempi 1d20+7, 2d6+3, 1d20 vantaggio.');
      return;
    }
    var cx3=vtBCharExtras();
    cx3.diceSets=(cx3.diceSets||[]).concat([{
      id:vtBId('set'),
      name:vtBVal('vtB-set-name').trim()||parsed.label,
      expr:parsed.label}]).slice(0,30);
    vtBSave(); vtBToast('Set salvato: '+parsed.label+'.'); vtBRender();
  }
  else if(act==='dice-preset'){
    var preset=vtBApplyDicePreset(arg);
    vtBToast('Materiale dadi: '+preset.name+'.');
    vtBRender();
  }
  else if(act==='sound-preset'){
    x.soundPreset=arg; vtBSave(); vtBRender();
    if(arg!=='nessuno'&&arg!=='base') vtBPlayDiceSound('prova',3);
  }
  else if(act==='sound-test'){
    if(x.soundPreset==='base'||x.soundPreset==='nessuno')
      vtBPlayDiceSound('prova',3);
    else vtBPlayDiceSound(x.soundPreset,3);
  }
  else if(act==='session-clear'){
    x.sessionRolls=[]; x.sessionStart=Date.now(); vtBSave(); vtBRender();
    vtBToast('Sessione azzerata: le statistiche ripartono da ora.');
  }
  else if(act==='filter-cat'){
    var at=vtBFilter.cats.indexOf(arg);
    if(at>=0) vtBFilter.cats.splice(at,1); else vtBFilter.cats.push(arg);
    vtBReadFilterForm(); vtBRender();
  }
  else if(act==='filter-fav'){ vtBFilter.onlyFav=!vtBFilter.onlyFav; vtBReadFilterForm(); vtBRender(); }
  else if(act==='filter-recent'){ vtBFilter.onlyRecent=!vtBFilter.onlyRecent; vtBReadFilterForm(); vtBRender(); }
  else if(act==='filter-run') vtBRunFilter();
  else if(act==='filter-reset'){
    vtBFilter={query:'',cats:[],subs:[],meta:'',onlyFav:false,
      onlyRecent:false,sort:'name'};
    vtBResults=null; vtBRender();
  }
  else if(act==='filter-save'){
    vtBReadFilterForm();
    var name=vtBVal('vtB-filter-name').trim()
      ||(vtBFilter.cats.join(', ')||'Filtro')+(vtBFilter.query?' \u00b7 '+vtBFilter.query:'');
    x.compFilters=[{id:vtBId('filtro'),name:name.slice(0,60),
      query:vtBFilter.query,cats:vtBFilter.cats.slice(),
      subs:vtBFilter.subs.slice(),meta:vtBFilter.meta,
      onlyFav:vtBFilter.onlyFav,onlyRecent:vtBFilter.onlyRecent,
      sort:vtBFilter.sort,baseCat:'',baseSub:''}]
      .concat(x.compFilters).slice(0,30);
    vtBSave(); vtBToast('Filtro salvato: '+name+'.'); vtBRender();
  }
  else if(act==='filter-save-base'){
    var baseCat='Tutte',baseSub='',baseQuery='';
    try{
      if(typeof compCat!=='undefined') baseCat=compCat;
      if(typeof compSub!=='undefined') baseSub=compSub;
      if(typeof compQuery!=='undefined') baseQuery=compQuery;
    }catch(err){}
    var bname=[baseCat,baseSub,baseQuery].filter(Boolean).join(' \u00b7 ');
    x.compFilters=[{id:vtBId('filtro'),name:bname.slice(0,60)||'Compendio',
      query:baseQuery,cats:[],subs:[],meta:'',onlyFav:false,
      onlyRecent:false,sort:'name',baseCat:baseCat,baseSub:baseSub}]
      .concat(x.compFilters).slice(0,30);
    vtBSave();
    vtBToast('Filtro del Compendio salvato: '+bname+'.');
    vtBRender();
  }
  else if(act==='filter-apply'){
    var f=x.compFilters.filter(function(y){return y.id===arg;})[0];
    if(!f) return;
    if(f.baseCat){ vtBApplyBaseFilter(f); return; }
    vtBFilter={query:f.query||'',cats:(f.cats||[]).slice(),
      subs:(f.subs||[]).slice(),meta:f.meta||'',
      onlyFav:!!f.onlyFav,onlyRecent:!!f.onlyRecent,sort:f.sort||'name'};
    vtBRender(); vtBRunFilter();
  }
  else if(act==='filter-delete'){
    x.compFilters=x.compFilters.filter(function(y){return y.id!==arg;});
    vtBSave(); vtBRender();
  }
  else if(act==='comp-open'||act==='comp-related'||act==='comp-add'){
    var item=(typeof compById!=='undefined')?compById[arg]:null;
    if(!item&&vtBResults)
      item=vtBResults.filter(function(i){
        return (i._key||i.id)===arg;})[0];
    if(!item){ vtBToast('Voce non trovata: ricarica il compendio.'); return; }
    if(act==='comp-open') vtBOpenCompItem(item);
    else if(act==='comp-related'){ vtBRelatedFor=item; vtBRender(); }
    else if(typeof compAddToSheet==='function'){
      try{ compAddToSheet(item); }catch(err){}
    }
  }
  else if(act==='hb-download'){
    vtBDownload('homebrew-scheda-dnd.json',vtBHomebrewExportText());
    vtBToast('JSON homebrew scaricato.');
  }
  else if(act==='hb-copy'){
    if(navigator.clipboard)
      navigator.clipboard.writeText(vtBHomebrewExportText()).then(function(){
        vtBToast('JSON homebrew copiato: incollalo dove vuoi condividerlo.');
      },function(){ vtBToast('Copia non riuscita su questo browser.'); });
  }
  else if(act==='hb-share'){
    var text=vtBHomebrewExportText();
    if(navigator.share){
      var file=null;
      try{ file=new File([text],'homebrew-scheda-dnd.json',
        {type:'application/json'}); }catch(err){}
      var payload=(file&&navigator.canShare&&navigator.canShare({files:[file]}))
        ?{files:[file],title:'Homebrew Scheda D&D'}
        :{title:'Homebrew Scheda D&D',text:text};
      navigator.share(payload).catch(function(){});
    } else vtBToast('Condivisione non disponibile qui: usa Scarica o Copia.');
  }
  else if(act==='hb-import'){
    var replace=vtBEl('vtB-hb-replace');
    vtBImportHomebrew(vtBVal('vtB-hb-import'),!!(replace&&replace.checked));
  }
  else if(act==='hb-add'){
    var hb=vtBHasState()?(state.homebrew||[]).filter(function(i){
      return i.id===arg;})[0]:null;
    if(hb&&typeof compAddToSheet==='function'){
      try{ compAddToSheet(Object.assign({},hb,{cat:'Homebrew'})); }catch(err){}
    }
  }
}
function vtBInput(e){
  if(e.target&&e.target.id==='vtB-sound-vol'){
    vtBExtras().soundVolume=vtBClamp(e.target.value/100,0,1,0.8);
    vtBSave();
  }
  if(e.target&&e.target.id==='vtB-pen-text'){
    /* Suggerimenti live sull'ultima parola, senza rubare il focus. */
    var words=e.target.value.split(/\s+/).filter(Boolean);
    if(words.length) vtBPenAnalyze();
  }
}
function vtBChange(e){
  if(e.target&&e.target.id==='vtB-hb-file'){
    var file=e.target.files&&e.target.files[0];
    e.target.value='';
    if(!file) return;
    file.text().then(function(text){
      var ta=vtBEl('vtB-hb-import');
      if(ta) ta.value=text;
      vtBToast('File letto: tocca Importa per unirlo alle tue homebrew.');
    }).catch(function(){ vtBToast('File non leggibile.'); });
  }
  if(e.target&&e.target.id==='vtB-comp-sort') vtBReadFilterForm();
}
function vtBWireBody(){
  var preview=vtBEl('vtB-note-preview');
  if(preview&&!preview.dataset.vtbWired){
    preview.dataset.vtbWired='1';
    var drawing=null;
    preview.addEventListener('pointerdown',function(e){
      e.preventDefault();
      try{ preview.setPointerCapture(e.pointerId); }catch(err){}
      drawing={p:vtBCurrentPage(),c:vtBMargin.color,w:vtBMargin.width,
        pts:[vtBMarginPoint(preview,e)]};
    });
    preview.addEventListener('pointermove',function(e){
      if(!drawing) return;
      e.preventDefault();
      var p=vtBMarginPoint(preview,e),last=drawing.pts[drawing.pts.length-1];
      if(Math.hypot(p[0]-last[0],p[1]-last[1])>=2.5){
        drawing.pts.push(p);
        var strokes=vtBMarginStrokes(vtBCurrentPage()).concat([drawing]);
        vtBDrawStrokes(preview.getContext('2d'),strokes,
          preview.width,preview.height);
      }
    });
    function endPreview(){
      if(!drawing) return;
      var cx=vtBCharExtras();
      cx.marginNotes=cx.marginNotes.concat([vtBStrokeEncode(drawing)]).slice(-600);
      drawing=null; vtBSave(); vtBRedrawMargin(); vtBRefreshMarginCounts();
    }
    preview.addEventListener('pointerup',endPreview);
    preview.addEventListener('pointercancel',endPreview);
  }
}

/* ---------- iniezioni leggere in compendio e dadi ---------- */
function vtBInjectRelated(){
  var body=vtBEl('comp-body'); if(!body) return;
  var detail=null;
  try{ detail=(typeof compDetail!=='undefined')?compDetail:null; }catch(e){}
  if(!detail||!vtBCompReady()) return;
  if(body.querySelector('.vtB-comp-related')) return;
  var article=body.querySelector('.comp-detail'); if(!article) return;
  var related=vtBRelated(detail,compItems,8);
  if(!related.length) return;
  var box=document.createElement('div');
  box.className='vtB-comp-related';
  box.innerHTML='<h4>Correlate</h4><div class="vtB-row">'
    +related.map(function(r){
      return '<button type="button" class="comp-chip" data-vtB-rel="'
        +vtBEsc(r.item._key||r.item.id)+'" title="'+vtBEsc(r.why)+'">'
        +vtBEsc(r.item.name)+'</button>';
    }).join('')+'</div>';
  box.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-vtB-rel]');
    if(!b) return;
    var item=(typeof compById!=='undefined')?compById[b.getAttribute('data-vtb-rel')]:null;
    if(item) vtBOpenCompItem(item);
  });
  article.appendChild(box);
}
function vtBInjectCompBar(){
  var tools=vtBEl('comp-tools'); if(!tools) return;
  if(vtBEl('vtB-comp-bar')) return;
  var bar=document.createElement('div');
  bar.id='vtB-comp-bar';
  bar.innerHTML='<button type="button" class="comp-chip" data-vtB-compbar="filters">Filtri combinati e salvati</button>'
    +'<button type="button" class="comp-chip" data-vtB-compbar="save">Salva questo filtro</button>';
  bar.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-vtB-compbar]');
    if(!b) return;
    if(b.getAttribute('data-vtb-compbar')==='filters') vtBOpen('compendio');
    else{
      var x=vtBExtras(),baseCat='Tutte',baseSub='',baseQuery='';
      try{
        if(typeof compCat!=='undefined') baseCat=compCat;
        if(typeof compSub!=='undefined') baseSub=compSub;
        if(typeof compQuery!=='undefined') baseQuery=compQuery;
      }catch(err){}
      var name=[baseCat,baseSub,baseQuery].filter(Boolean).join(' \u00b7 ');
      x.compFilters=[{id:vtBId('filtro'),name:name.slice(0,60),
        query:baseQuery,cats:[],subs:[],meta:'',onlyFav:false,
        onlyRecent:false,sort:'name',baseCat:baseCat,baseSub:baseSub}]
        .concat(x.compFilters).slice(0,30);
      vtBSave(); vtBToast('Filtro salvato: '+name+'.');
    }
  });
  tools.appendChild(bar);
}
function vtBInjectDiceSets(){
  var panel=document.querySelector('#dice3d .dice-panel');
  if(!panel||vtBEl('vtB-dice-sets')) return;
  var row=document.createElement('div');
  row.id='vtB-dice-sets';
  row.setAttribute('role','group');
  row.setAttribute('aria-label','Set dadi salvati');
  panel.insertBefore(row,panel.firstChild);
  row.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-vtB-diceset]');
    if(!b) return;
    var set=(vtBCharExtras().diceSets||[]).filter(function(s){
      return s.id===b.getAttribute('data-vtb-diceset');})[0];
    if(set) vtBRollSet(set);
  });
  vtBRefreshDiceSets();
}
function vtBRefreshDiceSets(){
  var row=vtBEl('vtB-dice-sets'); if(!row) return;
  var sets=(vtBCharExtras().diceSets||[]).slice(0,6);
  row.innerHTML=sets.map(function(s){
    return '<button type="button" data-vtB-diceset="'+vtBEsc(s.id)+'">'
      +vtBEsc(s.name)+'</button>';
  }).join('')
  +'<button type="button" data-vtB-diceset="__open" aria-label="Gestisci set dadi">Set\u2026</button>';
  var open=row.querySelector('[data-vtB-diceset="__open"]');
  if(open) open.addEventListener('click',function(){ vtBOpen('dadi'); });
}

/* ---------- avvio ---------- */
var vtBLastSignature='';
function vtBSignature(){
  var sheet=vtBEl('sheet');
  var detailKey='';
  try{ detailKey=(typeof compDetail!=='undefined'&&compDetail)
    ?(compDetail._key||compDetail.id):''; }catch(e){}
  return [vtBCurrentPage(),detailKey,
    vtBHasState()?state.active:-1,
    vtBChar()?vtBChar().name:'',
    sheet?sheet.clientWidth+'x'+sheet.clientHeight:'',
    (typeof directTool!=='undefined'&&directTool)||'',
    vtBMargin.show,vtBMargin.on].join('|');
}
function vtBInit(){
  if(typeof document==='undefined') return;
  if(!vtBHasState()){
    /* Caricato prima della base: riprova finche' app.js parte. */
    setTimeout(vtBInit,300);
    return;
  }
  vtBHydrate();
  vtBWrapAll();
  vtBApplyDicePreset(vtBExtras().dicePreset);
  vtBSyncPenHighlight();
  vtBMarginCanvas();
  vtBRedrawMargin();
  vtBInjectCompBar();
  vtBInjectDiceSets();
  /* Osserva cambi pagina/personaggio/strumento senza toccare la
     base: firma leggera ogni 600 ms + resize. */
  if(typeof setInterval==='function')setInterval(function(){
    var sig=vtBSignature();
    if(sig!==vtBLastSignature){
      vtBLastSignature=sig;
      vtBHydrate();
      vtBSyncPenHighlight();
      vtBRedrawMargin();
      vtBRefreshDiceSets();
      vtBInjectCompBar();
      vtBInjectRelated();
    }
  },600);
  if(typeof window!=='undefined'&&window.addEventListener)
    window.addEventListener('resize',function(){
      vtBRedrawMargin();
    });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){
      var backdrop=vtBEl('vtB-backdrop');
      if(backdrop&&!backdrop.hidden) vtBClose();
      else if(vtBMargin.on) vtBMarginSet(false);
    }
  });
  /* Cambio strumento penna: la classe body della base cambia
     subito, la firma la raccoglie entro 600 ms; il click sullo
     slider la sincronizza all'istante. */
  document.addEventListener('click',function(e){
    if(e.target.closest&&e.target.closest('#direct-segmented'))
      setTimeout(vtBSyncPenHighlight,0);
  });
}
if(typeof document!=='undefined'){
  if(document.readyState==='loading')
    document.addEventListener('DOMContentLoaded',vtBInit);
  else vtBInit();
}
if(typeof window!=='undefined'){
  window.vtBOpen=vtBOpen;
  window.vtBClose=vtBClose;
  window.vtBMarginSet=vtBMarginSet;
  window.vtBRollSet=vtBRollSet;
}
if(typeof module!=='undefined'&&module.exports){
  module.exports={vtBNorm:vtBNorm,vtBEditDist:vtBEditDist,
    vtBWordSuggestions:vtBWordSuggestions,
    vtBApplyCorrections:vtBApplyCorrections,
    vtBJoinSplitLetters:vtBJoinSplitLetters,
    vtBParseDiceExpr:vtBParseDiceExpr,
    vtBDiceSetNormalize:vtBDiceSetNormalize,
    vtBParseD20Raw:vtBParseD20Raw,vtBRollStats:vtBRollStats,
    vtBSimplifyPoints:vtBSimplifyPoints,
    vtBStrokeEncode:vtBStrokeEncode,vtBStrokeDecode:vtBStrokeDecode,
    vtBStrokeNear:vtBStrokeNear,
    vtBHomebrewSanitize:vtBHomebrewSanitize,
    vtBHomebrewParseImport:vtBHomebrewParseImport,
    vtBHomebrewMerge:vtBHomebrewMerge,
    vtBCompFilter:vtBCompFilter,vtBRelated:vtBRelated,
    vtBAddTargetFor:vtBAddTargetFor,
    vtBAppendLineUnique:vtBAppendLineUnique,
    vtBSanitizeExtras:vtBSanitizeExtras,
    vtBSanitizeCharExtras:vtBSanitizeCharExtras};
}
})();


/* ===== Vai tutto: c-data.js ===== */
/* ============================================================
   Scheda D&D interattiva — snippet C (dati), prefisso vtC.
   22 Sync cloud asincrona (client) · 23 Backup Drive guidato
   24 QR grafico · 25 Storico versioni con confronto.

   INTEGRAZIONE (nessuna modifica alla base richiesta):
   - caricare c-data.css dopo app.css e questo file dopo app.js
     (oppure concatenarlo in coda ad app.js);
   - chiamare vtCOpen() da un pulsante, es. in Strumenti:
       <button class="ghost" onclick="vtCOpen()">Dati, cloud e QR</button>
     vtCOpen('cloud'|'drive'|'qr'|'storico') apre una scheda precisa.
   - usa i globali esistenti: state, C(), showDialog/closeDialog,
     save/flushSave, renderLabels, sanitizeState, downloadBlob,
     takeSnapshot/restoreSnapshot, announce/showToast. Ogni uso è
     difensivo (typeof + try/catch): se manca, degrada e lo dichiara.

   LIMITI ONESTI, dichiarati anche in interfaccia:
   - 22: questo è solo il CLIENT. Non esiste nessun endpoint già
     pronto e qui non ne viene inventato nessuno: la sync cloud
     funziona solo se l'utente crea una Vercel Function collegata
     a uno storage KV/Blob attivato sul suo progetto e incolla qui
     l'URL completo di quella funzione. Contratto atteso:
       GET  {endpoint}?room=CODICE
            -> 200 {updatedAt, payload:{envelope cifrato}}
            -> 404 se la stanza è vuota
       PUT  {endpoint}?room=CODICE
            body {room, baseUpdatedAt, updatedAt, payload}
            -> 200 {updatedAt}
            -> 409 {updatedAt} se baseUpdatedAt non è più quello
               salvato (qualcun altro ha scritto nel frattempo)
     Il server deve: salvare un JSON per stanza (chiave = hash del
     codice stanza, non il codice in chiaro), confrontare
     baseUpdatedAt, limitare dimensione e frequenza, tenere i
     token KV/Blob solo lato server (variabili d'ambiente Vercel),
     mai nel client. Se endpoint e app stanno sullo stesso progetto
     Vercel non serve CORS; altrimenti la funzione deve rispondere
     alle OPTIONS e consentire l'origine dell'app.
     I dati viaggiano cifrati AES-GCM (WebCrypto, chiave da
     passphrase con PBKDF2): il server vede solo stanza, timestamp,
     dimensione e testo cifrato. La passphrase non viene mai
     inviata né salvata. Stanza+passphrase non sono autenticazione
     lato server: chi conosce il codice stanza può sovrascrivere il
     blob cifrato (non leggerlo); trattare anche la stanza come
     segreta e usare codici lunghi generati.
   - 23: niente upload diretto su Google Drive: servirebbero un
     client ID OAuth Google, consenso dell'utente e scope Drive
     configurati dal proprietario. Qui: export JSON datato,
     condivisione via Web Share (se il dispositivo offre Drive nel
     foglio di condivisione) e istruzioni. Nessuna credenziale
     viene chiesta o conservata.
   - 24: generatore QR proprio, byte mode UTF-8, correzione M,
     versioni 1-40 automatiche (max 2331 byte). Un link personaggio
     più lungo non ci sta: ripiego dichiarato su link breve o testo.
     QR molto densi (versione alta) vanno mostrati grandi.
   - 25: confronto in sola lettura tra uno snapshot esistente
     (state.snapshots, max 20, uno ogni 5 minuti di modifiche) e il
     personaggio attivo; il ripristino usa restoreSnapshot della
     base, con conferma in due tocchi.
   Persistenza propria: solo endpoint, codice stanza e timestamp
   di sync in localStorage 'scheda-vtC-config-v1' (mai passphrase,
   mai personaggi). Se localStorage è negato/pieno, resta in memoria
   per la sessione e viene dichiarato.
   ============================================================ */
(() => {
'use strict';

/* ---------- helper difensivi verso la base ---------- */
const vtCEsc = s => String(s ?? '').replace(/[&<>"']/g, ch =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const vtCEl = id => (typeof document !== 'undefined' && document.getElementById)
  ? document.getElementById(id) : null;
function vtCState(){ try { return (typeof state !== 'undefined' && state) ? state : null; }
  catch(e){ return null; } }
function vtCCurrent(){ const st = vtCState();
  try { if(typeof C === 'function') return C(); } catch(e){}
  return st && Array.isArray(st.characters) ? st.characters[st.active || 0] : null; }
function vtCToast(msg){ try { if(typeof showToast === 'function'){ showToast(msg); return; } } catch(e){}
  vtCAnnounce(msg); }
function vtCAnnounce(msg){ try { if(typeof announce === 'function') announce(msg); } catch(e){} }
function vtCSaveNow(){ try { if(typeof save === 'function'){ save(true); return true; } } catch(e){}
  try { if(typeof flushSave === 'function') return !!flushSave(true); } catch(e){}
  return false; }
function vtCRerender(){
  try { if(typeof renderLabels === 'function') renderLabels(); } catch(e){}
  try { if(typeof currentSheet !== 'undefined' && currentSheet
        && typeof renderSheet === 'function') renderSheet(currentSheet, true); } catch(e){}
  try { if(typeof renderHud === 'function') renderHud(); } catch(e){}
}
function vtCFmtWhen(at){
  if(!at || !Number.isFinite(+at)) return 'mai';
  try { if(typeof fmtWhen === 'function') return fmtWhen(+at); } catch(e){}
  const d = new Date(+at);
  return d.toLocaleDateString('it-IT') + ' ' +
    d.toLocaleTimeString('it-IT', {hour:'2-digit', minute:'2-digit'});
}
function vtCSlug(name){
  let s = '';
  try { if(typeof norm === 'function') s = norm(name || ''); } catch(e){}
  if(!s) s = String(name || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'personaggio';
}
function vtCDownload(blob, name){
  try { if(typeof downloadBlob === 'function'){ downloadBlob(blob, name); return true; } }
  catch(e){}
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  } catch(e){ return false; }
}
const vtCAbilities = ['Forza','Destrezza','Costituzione','Intelligenza','Saggezza','Carisma'];

/* ---------- configurazione persistente (difensiva) ---------- */
const vtCConfigKey = 'scheda-vtC-config-v1';
let vtCConfig = {endpoint:'', room:'', lastSyncAt:0, lastRemoteAt:0};
let vtCConfigPersistent = true;
function vtCSanitizeConfig(raw){
  const out = {endpoint:'', room:'', lastSyncAt:0, lastRemoteAt:0};
  if(!raw || typeof raw !== 'object') return out;
  if(typeof raw.endpoint === 'string') out.endpoint = raw.endpoint.trim().slice(0, 500);
  if(typeof raw.room === 'string') out.room = raw.room.trim().slice(0, 64);
  out.lastSyncAt = Number.isFinite(+raw.lastSyncAt) ? Math.max(0, +raw.lastSyncAt) : 0;
  out.lastRemoteAt = Number.isFinite(+raw.lastRemoteAt) ? Math.max(0, +raw.lastRemoteAt) : 0;
  return out;
}
function vtCLoadConfig(){
  try {
    const raw = localStorage.getItem(vtCConfigKey);
    if(raw) vtCConfig = vtCSanitizeConfig(JSON.parse(raw));
  } catch(e){ vtCConfigPersistent = false; }
  return vtCConfig;
}
function vtCSaveConfig(){
  vtCConfig = vtCSanitizeConfig(vtCConfig);
  try { localStorage.setItem(vtCConfigKey, JSON.stringify(vtCConfig));
    vtCConfigPersistent = true; }
  catch(e){ vtCConfigPersistent = false; }
  return vtCConfigPersistent;
}
vtCLoadConfig();

/* Stato solo di interfaccia/sessione: passphrase e anteprime non
   vengono MAI persistite; si azzerano alla chiusura del dialogo. */
const vtCUi = {tab:'cloud', passphrase:'', busy:false, status:{},
  pendingPull:null, pendingConflict:null, qrMode:'auto', qrInfo:null,
  qrFingerprint:'', snapshotIdx:0, snapshotCharIdx:null,
  restoreArmed:false, driveStatus:''};
function vtCClearSecrets(){
  vtCUi.passphrase = ''; vtCUi.pendingPull = null; vtCUi.pendingConflict = null;
  const p = vtCEl('vtC-passphrase'); if(p) p.value = '';
}

/* ---------- payload di export (stessa forma della base, v4) ---------- */
function vtCBuildExport(opts){
  const st = vtCState(); if(!st) return null;
  const o = opts || {};
  const payload = {app:'scheda-interattiva', version:4,
    exportedAt:new Date().toISOString(), source:'vtC-data',
    characters:JSON.parse(JSON.stringify(st.characters || [])),
    active:st.active || 0, rollLog:o.single ? [] : (st.rollLog || []),
    settings:st.settings, compFav:st.compFav || [], compRecent:st.compRecent || [],
    homebrew:st.homebrew || [], personalDict:st.personalDict || {},
    combatRound:st.combatRound || 0, lastBackupAt:st.lastBackupAt || 0};
  if(o.single){
    const c = vtCCurrent();
    payload.characters = c ? [JSON.parse(JSON.stringify(c))] : [];
    payload.active = 0;
  }
  if(o.includeSnapshots) payload.snapshots =
    JSON.parse(JSON.stringify(st.snapshots || []));
  return payload;
}
function vtCExportText(opts){
  const p = vtCBuildExport(opts);
  return p ? JSON.stringify(p, null, 2) : '';
}
function vtCBackupFilename(single){
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const stamp = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
    '-' + pad(d.getHours()) + pad(d.getMinutes());
  if(single){ const c = vtCCurrent();
    return 'scheda-' + vtCSlug(c && c.name) + '-' + stamp + '.json'; }
  return 'scheda-interattiva-backup-' + stamp + '.json';
}
/* Applica uno stato già sanitizzato senza perdere gli snapshot
   locali se il payload remoto non li contiene. */
function vtCApplyState(clean, keepLocalSnapshots){
  const st = vtCState(); if(!st || !clean) return false;
  if(keepLocalSnapshots){
    if(!Array.isArray(clean.snapshots) || !clean.snapshots.length)
      clean.snapshots = Array.isArray(st.snapshots) ? st.snapshots : [];
    if(!clean.lastBackupAt) clean.lastBackupAt = st.lastBackupAt || 0;
  }
  try { if(typeof takeSnapshot === 'function')
    takeSnapshot('Prima di applicare dati esterni'); } catch(e){}
  let replaced = false;
  try { state = clean; replaced = true; } catch(e){}
  if(!replaced){ /* ripiego: muta l'oggetto esistente */
    for(const k of Object.keys(st)) delete st[k];
    Object.assign(st, clean);
  }
  try { if(typeof resetTransient === 'function') resetTransient(); } catch(e){}
  try { charVersion++; } catch(e){}
  const saved = vtCSaveNow();
  vtCRerender();
  return saved;
}
function vtCSanitizeIncoming(parsed){
  const repairs = [];
  let clean = null;
  try { if(typeof sanitizeState === 'function')
    clean = sanitizeState(parsed, repairs); } catch(e){}
  if(!clean) return null;
  let summary = '';
  try { if(typeof repairsSummary === 'function')
    summary = repairsSummary(repairs); } catch(e){}
  return {clean, repairs:summary};
}

/* ---------- 22 · cloud: validazione, cifratura, conflitto ---------- */
function vtCValidateEndpoint(value){
  const raw = String(value || '').trim();
  if(!raw) return {ok:false, error:'Incolla l’URL completo della tua Vercel Function: senza endpoint la sync cloud non esiste e qui non ne viene inventato uno.'};
  if(raw.length > 500) return {ok:false, error:'URL endpoint troppo lungo.'};
  let url;
  try { url = new URL(raw); } catch(e){
    return {ok:false, error:'URL endpoint non valido: deve essere l’indirizzo completo della funzione che hai creato tu.'}; }
  const local = ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
    return {ok:false, error:'L’endpoint deve essere HTTPS (HTTP ammesso solo in locale per prove): la passphrase non viaggia, ma stanza e blob sì.'};
  if(url.username || url.password)
    return {ok:false, error:'Togli utente/password dall’URL: le credenziali KV/Blob stanno solo lato server.'};
  return {ok:true, url};
}
function vtCValidateRoom(value){
  const room = String(value || '').trim();
  if(!/^[A-Za-z0-9_-]{4,64}$/.test(room))
    return {ok:false, error:'Codice stanza: da 4 a 64 caratteri tra lettere, cifre, trattino e underscore. Usalo identico su ogni dispositivo.'};
  return {ok:true, room};
}
function vtCValidatePassphrase(value){
  const p = String(value || '');
  if(p.length < 10)
    return {ok:false, error:'Passphrase troppo corta: almeno 10 caratteri, meglio una frase lunga o il codice generato. Non viene salvata né inviata: se la perdi, il blob cloud è illeggibile.'};
  return {ok:true, passphrase:p,
    weak:p.length < 16 ? 'Passphrase corta: 16+ caratteri sono molto più sicuri.' : ''};
}
function vtCRandomCode(groups, size){
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const out = [];
  const buf = new Uint8Array(groups * size);
  if(typeof crypto !== 'undefined' && crypto.getRandomValues)
    crypto.getRandomValues(buf);
  else for(let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
  for(let g = 0; g < groups; g++){
    let s = '';
    for(let i = 0; i < size; i++) s += alphabet[buf[g * size + i] % alphabet.length];
    out.push(s);
  }
  return out.join('-');
}
/* Decisione di conflitto (funzione pura, testabile).
   remoteAt: timestamp del blob sul server (0 = stanza vuota).
   lastRemoteAt: ultimo timestamp remoto noto a questo dispositivo.
   localSavedAt/lastSyncAt: se il locale è cambiato dopo l'ultima sync. */
function vtCConflictDecision(input){
  const i = input || {};
  const remoteAt = +i.remoteAt || 0, lastRemoteAt = +i.lastRemoteAt || 0;
  const localChanged = (+i.localSavedAt || 0) > (+i.lastSyncAt || 0);
  if(!remoteAt) return {action:'push', reason:'stanza vuota'};
  if(remoteAt === lastRemoteAt) return {action:'push', reason:'remoto invariato'};
  if(remoteAt > lastRemoteAt && !localChanged)
    return {action:'pull-first', reason:'remoto più recente, locale invariato dall’ultima sync'};
  if(remoteAt > lastRemoteAt && localChanged)
    return {action:'conflict', reason:'sia locale sia remoto sono cambiati dall’ultima sync'};
  return {action:'push', reason:'remoto non più recente dell’ultimo noto'};
}
function vtCB64UrlEncode(bytes){
  let bin = '';
  const CH = 0x8000;
  for(let i = 0; i < bytes.length; i += CH)
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function vtCB64UrlDecode(text){
  const s = String(text || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  if(!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('base64 non valido');
  const bin = atob(s + '='.repeat((4 - s.length % 4) % 4));
  const out = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const vtCCryptoIterations = 600000;
async function vtCDeriveKey(passphrase, salt, iterations){
  if(typeof crypto === 'undefined' || !crypto.subtle)
    throw new Error('WebCrypto non disponibile: serve un contesto sicuro (HTTPS o localhost).');
  const material = await crypto.subtle.importKey('raw',
    new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    {name:'PBKDF2', salt, iterations, hash:'SHA-256'}, material,
    {name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']);
}
async function vtCEncryptText(plaintext, passphrase, room, updatedAt){
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await vtCDeriveKey(passphrase, salt, vtCCryptoIterations);
  const ct = await crypto.subtle.encrypt(
    {name:'AES-GCM', iv,
     additionalData:new TextEncoder().encode(String(room || ''))},
    key, new TextEncoder().encode(String(plaintext)));
  return {v:1, app:'scheda-interattiva', alg:'AES-GCM',
    kdf:'PBKDF2-SHA256', iter:vtCCryptoIterations,
    salt:vtCB64UrlEncode(salt), iv:vtCB64UrlEncode(iv),
    ct:vtCB64UrlEncode(new Uint8Array(ct)),
    updatedAt:+updatedAt || Date.now()};
}
function vtCValidateEnvelope(env){
  if(!env || typeof env !== 'object') return 'envelope assente';
  if(env.v !== 1 || env.alg !== 'AES-GCM' || env.kdf !== 'PBKDF2-SHA256')
    return 'formato di cifratura non riconosciuto';
  const iter = +env.iter;
  if(!Number.isFinite(iter) || iter < 100000 || iter > 2000000)
    return 'parametri di derivazione chiave fuori intervallo';
  if(typeof env.salt !== 'string' || typeof env.iv !== 'string' ||
     typeof env.ct !== 'string') return 'envelope incompleto';
  if(env.ct.length > 12 * 1024 * 1024) return 'blob cloud troppo grande';
  try {
    if(vtCB64UrlDecode(env.salt).length !== 16) return 'sale non valido';
    if(vtCB64UrlDecode(env.iv).length !== 12) return 'vettore iniziale non valido';
  } catch(e){ return 'envelope non decodificabile'; }
  return '';
}
async function vtCDecryptText(env, passphrase, room){
  const problem = vtCValidateEnvelope(env);
  if(problem) throw new Error(problem);
  const key = await vtCDeriveKey(passphrase,
    vtCB64UrlDecode(env.salt), +env.iter);
  let plain;
  try {
    plain = await crypto.subtle.decrypt(
      {name:'AES-GCM', iv:vtCB64UrlDecode(env.iv),
       additionalData:new TextEncoder().encode(String(room || ''))},
      key, vtCB64UrlDecode(env.ct));
  } catch(e){
    throw new Error('Decifratura non riuscita: passphrase o codice stanza diversi da quelli usati per caricare, oppure blob danneggiato. Personaggi locali intatti.');
  }
  return new TextDecoder().decode(plain);
}
function vtCEndpointUrl(endpoint, room){
  const checked = vtCValidateEndpoint(endpoint);
  if(!checked.ok) throw new Error(checked.error);
  const url = checked.url;
  url.searchParams.set('room', room);
  return url.toString();
}
async function vtCFetchJson(url, options){
  if(typeof fetch !== 'function') throw new Error('fetch non disponibile in questo browser.');
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
  let res;
  try {
    res = await fetch(url, Object.assign({cache:'no-store',
      credentials:'omit', referrerPolicy:'no-referrer',
      headers:{'Accept':'application/json'}}, options || {},
      ctrl ? {signal:ctrl.signal} : {}));
  } catch(e){
    throw new Error(e && e.name === 'AbortError'
      ? 'Endpoint lento o irraggiungibile (timeout 20 s). Controlla URL, deployment Vercel e connessione.'
      : 'Richiesta all’endpoint non riuscita: URL errato, funzione non deployata, CORS non consentito o rete assente. Nessun dato locale è stato toccato.');
  } finally { if(timer) clearTimeout(timer); }
  let text = '';
  try { text = await res.text(); } catch(e){}
  if(text.length > 12 * 1024 * 1024)
    throw new Error('Risposta dell’endpoint troppo grande: rifiutata.');
  let data = null;
  if(text){ try { data = JSON.parse(text); } catch(e){} }
  return {status:res.status, ok:res.ok, data, text:text.slice(0, 300)};
}
function vtCRemoteFromResponse(resp){
  if(resp.status === 404) return null;
  if(resp.status === 401 || resp.status === 403)
    throw new Error('Endpoint raggiunto ma accesso negato (' + resp.status + '): controlla la tua funzione Vercel e le sue variabili d’ambiente.');
  if(!resp.ok)
    throw new Error('Endpoint ha risposto ' + resp.status + ': controlla log della funzione e collegamento KV/Blob sul tuo progetto Vercel.');
  const data = resp.data || {};
  const env = data.payload || data.envelope || (data.ct ? data : null);
  if(!env) throw new Error('Risposta dell’endpoint senza payload cifrato: la funzione deve restituire {updatedAt, payload}.');
  const problem = vtCValidateEnvelope(env);
  if(problem) throw new Error('Blob remoto non valido: ' + problem + '.');
  return {envelope:env,
    updatedAt:+data.updatedAt || +env.updatedAt || 0};
}
async function vtCCloudGet(endpoint, room){
  return vtCRemoteFromResponse(
    await vtCFetchJson(vtCEndpointUrl(endpoint, room), {method:'GET'}));
}
async function vtCCloudPut(endpoint, room, envelope, baseUpdatedAt){
  const resp = await vtCFetchJson(vtCEndpointUrl(endpoint, room), {
    method:'PUT',
    headers:{'Accept':'application/json', 'Content-Type':'application/json'},
    body:JSON.stringify({room, baseUpdatedAt:+baseUpdatedAt || 0,
      updatedAt:envelope.updatedAt, payload:envelope})});
  if(resp.status === 409)
    return {conflict:true,
      updatedAt:+(resp.data && resp.data.updatedAt) || 0};
  if(resp.status === 401 || resp.status === 403)
    throw new Error('Endpoint raggiunto ma scrittura negata (' + resp.status + '): controlla funzione e storage KV/Blob.');
  if(!resp.ok)
    throw new Error('Caricamento rifiutato dall’endpoint (' + resp.status + '): controlla log Vercel, quota KV/Blob e limite dimensione nella tua funzione.');
  return {conflict:false,
    updatedAt:+(resp.data && resp.data.updatedAt) || envelope.updatedAt};
}

/* ---------- 24 · QR proprio: byte mode, ECC M, versioni 1-40 ----------
   Tabelle standard ISO/IEC 18004 per il solo livello M.
   Capacità byte note di controllo: V1=14, V10=213, V20=666,
   V30=1370, V34=1722, V40=2331 (verificate in vtCSelfTest). */
const vtCQrEccPerBlockM = [10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,
  28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28];
const vtCQrBlocksM = [1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,
  17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49];
function vtCQrRawDataModules(version){
  let result = (16 * version + 128) * version + 64;
  if(version >= 2){
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if(version >= 7) result -= 36;
  }
  return result;
}
function vtCQrDataCodewords(version){
  return Math.floor(vtCQrRawDataModules(version) / 8) -
    vtCQrEccPerBlockM[version - 1] * vtCQrBlocksM[version - 1];
}
function vtCQrCapacityBytes(version){
  const headerBits = 4 + (version <= 9 ? 8 : 16);
  return Math.floor((vtCQrDataCodewords(version) * 8 - headerBits) / 8);
}
const vtCQrMaxBytes = vtCQrCapacityBytes(40); /* 2331 */
function vtCQrUtf8(text){
  if(typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(text));
  const s = unescape(encodeURIComponent(String(text)));
  const out = new Uint8Array(s.length);
  for(let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
function vtCQrChooseVersion(byteLength){
  for(let v = 1; v <= 40; v++)
    if(byteLength <= vtCQrCapacityBytes(v)) return v;
  return 0;
}
/* Codeword dati: mode 0100, conteggio, byte, terminatore, pad EC/11. */
function vtCQrDataCodewordsFor(bytes, version){
  const capacityBits = vtCQrDataCodewords(version) * 8;
  const countBits = version <= 9 ? 8 : 16;
  if(4 + countBits + bytes.length * 8 > capacityBits)
    throw new Error('Contenuto troppo lungo per la versione QR ' + version + '.');
  const bits = [];
  const push = (value, len) => {
    for(let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  push(0x4, 4); push(bytes.length, countBits);
  for(const b of bytes) push(b, 8);
  push(0, Math.min(4, capacityBits - bits.length));
  while(bits.length % 8) bits.push(0);
  const out = [];
  for(let i = 0; i < bits.length; i += 8){
    let byte = 0;
    for(let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    out.push(byte);
  }
  for(let pad = 0xEC; out.length < vtCQrDataCodewords(version);
      pad ^= 0xEC ^ 0x11) out.push(pad);
  return out;
}
/* Reed-Solomon su GF(256), polinomio primitivo x^8+x^4+x^3+x^2+1. */
function vtCQrGfMultiply(x, y){
  let z = 0;
  for(let i = 7; i >= 0; i--){
    z = (z << 1) ^ ((z >>> 7) * 0x11D);
    if(((y >>> i) & 1) !== 0) z ^= x;
  }
  return z & 0xFF;
}
function vtCQrRsDivisor(degree){
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for(let i = 0; i < degree; i++){
    for(let j = 0; j < result.length; j++){
      result[j] = vtCQrGfMultiply(result[j], root);
      if(j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = vtCQrGfMultiply(root, 0x02);
  }
  return result;
}
function vtCQrRsRemainder(data, divisor){
  const result = new Array(divisor.length).fill(0);
  for(const b of data){
    const factor = b ^ result.shift();
    result.push(0);
    for(let i = 0; i < divisor.length; i++)
      result[i] ^= vtCQrGfMultiply(divisor[i], factor);
  }
  return result;
}
/* Blocchi + interleaving dati/ECC secondo la struttura M. */
function vtCQrInterleavedCodewords(dataCodewords, version){
  const numBlocks = vtCQrBlocksM[version - 1];
  const eccLen = vtCQrEccPerBlockM[version - 1];
  const rawCodewords = Math.floor(vtCQrRawDataModules(version) / 8);
  const numShort = numBlocks - (rawCodewords % numBlocks);
  const shortDataLen = Math.floor(rawCodewords / numBlocks) - eccLen;
  const divisor = vtCQrRsDivisor(eccLen);
  const blocks = [];
  let k = 0;
  for(let i = 0; i < numBlocks; i++){
    const dat = dataCodewords.slice(k, k + shortDataLen + (i < numShort ? 0 : 1));
    k += dat.length;
    blocks.push({data:dat, ecc:vtCQrRsRemainder(dat, divisor)});
  }
  const out = [];
  const maxData = Math.max.apply(null, blocks.map(b => b.data.length));
  for(let i = 0; i < maxData; i++)
    for(const b of blocks) if(i < b.data.length) out.push(b.data[i]);
  for(let i = 0; i < eccLen; i++)
    for(const b of blocks) out.push(b.ecc[i]);
  return out;
}
function vtCQrAlignmentPositions(version){
  if(version === 1) return [];
  const num = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 :
    Math.floor((version * 4 + num * 2 + 1) / (num * 2 - 2)) * 2;
  const size = version * 4 + 17;
  const result = new Array(num);
  result[0] = 6;
  let pos = size - 7;
  for(let i = num - 1; i >= 1; i--, pos -= step) result[i] = pos;
  return result;
}
function vtCQrFormatBits(mask){
  /* Livello M: bit di livello 00. BCH (15,5), maschera 0x5412. */
  const data = mask;
  let rem = data;
  for(let i = 0; i < 10; i++)
    rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}
function vtCQrVersionBits(version){
  let rem = version;
  for(let i = 0; i < 12; i++)
    rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1F25);
  return (version << 12) | rem;
}
function vtCQrMaskBit(mask, x, y){
  switch(mask){
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
    case 5: { const p = x * y; return p % 2 + p % 3 === 0; }
    case 6: { const p = x * y; return (p % 2 + p % 3) % 2 === 0; }
    case 7: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
    default: throw new Error('maschera QR non valida');
  }
}
function vtCQrPenalty(modules, size){
  let penalty = 0;
  const runPenalty = line => {
    let score = 0, runColor = line[0], runLen = 1;
    for(let i = 1; i <= line.length; i++){
      if(i < line.length && line[i] === runColor) runLen++;
      else {
        if(runLen >= 5) score += 3 + (runLen - 5);
        if(i < line.length){ runColor = line[i]; runLen = 1; }
      }
    }
    return score;
  };
  const finderLike = line => {
    const s = line.join('');
    let score = 0;
    for(const pat of ['10111010000', '00001011101']){
      let idx = s.indexOf(pat);
      while(idx !== -1){ score += 40; idx = s.indexOf(pat, idx + 1); }
    }
    return score;
  };
  let dark = 0;
  for(let y = 0; y < size; y++){
    const row = [], col = [];
    for(let x = 0; x < size; x++){
      row.push(modules[y][x]); col.push(modules[x][y]);
      if(modules[y][x]) dark++;
    }
    penalty += runPenalty(row) + runPenalty(col) +
      finderLike(row) + finderLike(col);
  }
  for(let y = 0; y < size - 1; y++)
    for(let x = 0; x < size - 1; x++){
      const c = modules[y][x];
      if(c === modules[y][x + 1] && c === modules[y + 1][x] &&
         c === modules[y + 1][x + 1]) penalty += 3;
    }
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  if(k > 0) penalty += k * 10;
  return penalty;
}
/* Codifica completa. Ritorna {version,size,mask,byteLength,modules}
   con modules[y][x] 0/1, senza quiet zone (aggiunta in rendering). */
function vtCQrEncode(text, forcedVersion){
  const bytes = vtCQrUtf8(text);
  const version = forcedVersion || vtCQrChooseVersion(bytes.length);
  if(!version || version < 1 || version > 40 ||
     bytes.length > vtCQrCapacityBytes(version)){
    const err = new Error('Contenuto di ' + bytes.length +
      ' byte: oltre la capacità QR livello M (' + vtCQrMaxBytes +
      ' byte, versione 40). Serve il ripiego su link breve o testo.');
    err.code = 'vtC-qr-too-long'; err.byteLength = bytes.length;
    throw err;
  }
  const size = version * 4 + 17;
  const modules = Array.from({length:size}, () => new Array(size).fill(0));
  const isFunction = Array.from({length:size}, () => new Array(size).fill(false));
  const setFn = (x, y, dark) => {
    if(x >= 0 && x < size && y >= 0 && y < size){
      modules[y][x] = dark ? 1 : 0; isFunction[y][x] = true; } };
  /* Timing */
  for(let i = 0; i < size; i++){
    setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
  /* Finder + separatori */
  const finder = (cx, cy) => {
    for(let dy = -4; dy <= 4; dy++)
      for(let dx = -4; dx <= 4; dx++){
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFn(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
  };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  /* Allineamento */
  const align = vtCQrAlignmentPositions(version);
  for(let i = 0; i < align.length; i++)
    for(let j = 0; j < align.length; j++){
      if((i === 0 && j === 0) || (i === 0 && j === align.length - 1) ||
         (i === align.length - 1 && j === 0)) continue;
      for(let dy = -2; dy <= 2; dy++)
        for(let dx = -2; dx <= 2; dx++)
          setFn(align[j] + dx, align[i] + dy,
            Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  /* Formato (provvisorio, poi per maschera) e versione */
  const drawFormat = mask => {
    const bits = vtCQrFormatBits(mask);
    const bit = i => ((bits >>> i) & 1) !== 0;
    for(let i = 0; i <= 5; i++) setFn(8, i, bit(i));
    setFn(8, 7, bit(6)); setFn(8, 8, bit(7)); setFn(7, 8, bit(8));
    for(let i = 9; i < 15; i++) setFn(14 - i, 8, bit(i));
    for(let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(i));
    for(let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(i));
    setFn(8, size - 8, true); /* modulo scuro */
  };
  drawFormat(0);
  if(version >= 7){
    const bits = vtCQrVersionBits(version);
    for(let i = 0; i < 18; i++){
      const dark = ((bits >>> i) & 1) !== 0;
      setFn(size - 11 + i % 3, Math.floor(i / 3), dark);
      setFn(Math.floor(i / 3), size - 11 + i % 3, dark);
    }
  }
  /* Dati a zigzag, coppie di colonne da destra, saltando la 6 */
  const codewords = vtCQrInterleavedCodewords(
    vtCQrDataCodewordsFor(bytes, version), version);
  const totalBits = vtCQrRawDataModules(version);
  let bitIndex = 0;
  for(let right = size - 1; right >= 1; right -= 2){
    if(right === 6) right = 5;
    for(let vert = 0; vert < size; vert++){
      for(let j = 0; j < 2; j++){
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if(!isFunction[y][x]){
          let dark = false;
          if(bitIndex < codewords.length * 8)
            dark = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
          modules[y][x] = dark ? 1 : 0;
          bitIndex++;
        }
      }
    }
  }
  if(bitIndex !== totalBits)
    throw new Error('Errore interno QR: moduli dati ' + bitIndex +
      ' invece di ' + totalBits + '.');
  /* Maschera migliore secondo le penalità standard */
  let best = null;
  for(let mask = 0; mask < 8; mask++){
    const trial = modules.map(row => row.slice());
    for(let y = 0; y < size; y++)
      for(let x = 0; x < size; x++)
        if(!isFunction[y][x] && vtCQrMaskBit(mask, x, y))
          trial[y][x] ^= 1;
    /* formato della maschera di prova, senza toccare il resto */
    const saved = trial.map(row => row.slice());
    const bits = vtCQrFormatBits(mask);
    const bit = i => ((bits >>> i) & 1) !== 0;
    const put = (x, y, dark) => { saved[y][x] = dark ? 1 : 0; };
    for(let i = 0; i <= 5; i++) put(8, i, bit(i));
    put(8, 7, bit(6)); put(8, 8, bit(7)); put(7, 8, bit(8));
    for(let i = 9; i < 15; i++) put(14 - i, 8, bit(i));
    for(let i = 0; i < 8; i++) put(size - 1 - i, 8, bit(i));
    for(let i = 8; i < 15; i++) put(8, size - 15 + i, bit(i));
    put(8, size - 8, true);
    const penalty = vtCQrPenalty(saved, size);
    if(!best || penalty < best.penalty)
      best = {mask, penalty, modules:saved};
  }
  return {version, size, mask:best.mask, penalty:best.penalty,
    byteLength:bytes.length, capacity:vtCQrCapacityBytes(version),
    modules:best.modules};
}
function vtCQrSvg(qr, opts){
  const o = opts || {};
  const quiet = o.quiet == null ? 4 : Math.max(0, o.quiet | 0);
  const total = qr.size + quiet * 2;
  let d = '';
  for(let y = 0; y < qr.size; y++){
    let x = 0;
    while(x < qr.size){
      if(!qr.modules[y][x]){ x++; continue; }
      let run = 1;
      while(x + run < qr.size && qr.modules[y][x + run]) run++;
      d += 'M' + (x + quiet) + ' ' + (y + quiet) + 'h' + run +
        'v1h-' + run + 'z';
      x += run;
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total +
    ' ' + total + '" width="' + (o.width || 512) + '" height="' +
    (o.width || 512) + '" role="img" aria-label="' +
    vtCEsc(o.label || 'Codice QR') + '">' +
    '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
    '<path d="' + d + '" fill="#000000"/></svg>';
}
function vtCQrDrawCanvas(canvas, qr){
  if(!canvas || !canvas.getContext) return false;
  const quiet = 4, total = qr.size + quiet * 2;
  const scale = Math.max(2, Math.floor(880 / total));
  canvas.width = total * scale; canvas.height = total * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000000';
  for(let y = 0; y < qr.size; y++)
    for(let x = 0; x < qr.size; x++)
      if(qr.modules[y][x])
        ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
  return true;
}
/* Scelta contenuto con ripiego dichiarato (funzione pura). */
function vtCQrChooseContent(input){
  const i = input || {};
  const candidates = [
    {kind:'personaggio', label:'Link del personaggio',
     content:String(i.characterLink || '')},
    {kind:'breve', label:'Link breve della scheda (senza personaggio)',
     content:String(i.shortLink || '')},
    {kind:'testo', label:'Testo riassuntivo del personaggio',
     content:String(i.text || '')}
  ];
  const mode = i.mode || 'auto';
  if(mode !== 'auto'){
    const chosen = candidates.find(c => c.kind === mode) || candidates[2];
    const len = vtCQrUtf8(chosen.content).length;
    return Object.assign({}, chosen, {byteLength:len,
      version:vtCQrChooseVersion(len),
      fits:!!chosen.content && len <= vtCQrMaxBytes,
      reason:chosen.content && len <= vtCQrMaxBytes ? ''
        : 'Il contenuto scelto non sta in un QR livello M (max ' +
          vtCQrMaxBytes + ' byte): passa ad Automatico o a un contenuto più corto.'});
  }
  for(const c of candidates){
    if(!c.content) continue;
    const len = vtCQrUtf8(c.content).length;
    if(len <= vtCQrMaxBytes)
      return Object.assign({}, c, {byteLength:len,
        version:vtCQrChooseVersion(len), fits:true,
        reason:c.kind === 'personaggio' ? '' :
          'Il link completo del personaggio supera i ' + vtCQrMaxBytes +
          ' byte di un QR livello M: questo QR contiene invece ' +
          c.label.toLowerCase() + '.'});
  }
  return {kind:'testo', label:'Nessun contenuto', content:'',
    byteLength:0, version:0, fits:false,
    reason:'Nessun contenuto disponibile per il QR.'};
}
function vtCCharacterSummaryText(c){
  if(!c) return '';
  const lines = [
    (c.name || 'Senza nome') + ' — ' +
      [c.species, c.clazz, c.subclass].filter(Boolean).join(' ') +
      ' ' + (c.level || 1) + '° livello',
    'PF ' + c.hpCurrent + '/' + c.hpMax +
      (c.hpTemp ? ' (+' + c.hpTemp + ' temp)' : '') +
      ' · CA ' + c.armorClass + ' · Velocità ' + (c.speed || '—'),
    vtCAbilities.map((a, i) => a.slice(0, 3) + ' ' +
      (Array.isArray(c.scores) ? c.scores[i] : 10)).join(' · ')
  ];
  const weapons = (c.weapons || []).filter(w => w && w.name)
    .map(w => w.name + (w.bonus ? ' ' + w.bonus : '') +
      (w.damage ? ' ' + w.damage : ''));
  if(weapons.length) lines.push('Armi: ' + weapons.join('; '));
  const spells = (c.spellRows || []).filter(s => s && s.name)
    .map(s => s.name);
  if(spells.length) lines.push('Incantesimi: ' + spells.join(', '));
  if((c.conditions || []).length)
    lines.push('Condizioni: ' + c.conditions.join(', '));
  return lines.join('\n').slice(0, 1200);
}
/* Link personaggio con la stessa codifica di shareLink della base
   (gzip nel frammento, o grezzo), ma senza aprire la condivisione. */
async function vtCBuildCharacterLink(){
  const c = vtCCurrent(); if(!c) return '';
  if(typeof location === 'undefined' ||
     !/^https?:$/.test(location.protocol)) return '';
  const payload = JSON.stringify({app:'scheda-interattiva', version:4,
    characters:[c], active:0, rollLog:[]});
  let encoded;
  if(typeof CompressionStream !== 'undefined' &&
     typeof Blob !== 'undefined' && Blob.prototype.stream){
    const stream = new Blob([payload]).stream()
      .pipeThrough(new CompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    encoded = 'g' + vtCB64UrlEncode(buf);
  } else {
    encoded = 'r' + vtCB64UrlEncode(vtCQrUtf8(payload));
  }
  return location.origin + location.pathname + '#personaggio=' + encoded;
}
function vtCShortLink(){
  if(typeof location === 'undefined' ||
     !/^https?:$/.test(location.protocol)) return '';
  return location.origin + location.pathname;
}

/* ---------- 25 · storico: confronto snapshot / personaggio ---------- */
const vtCDiffLabels = {
  name:'Nome', background:'Background', clazz:'Classe', species:'Specie',
  subclass:'Sottoclasse', level:'Livello', xp:'Punti esperienza',
  armorClass:'Classe Armatura', shield:'Scudo', hpCurrent:'PF correnti',
  hpMax:'PF massimi', hpTemp:'PF temporanei', hitDiceSpent:'Dadi Vita spesi',
  hitDiceMax:'Dadi Vita massimi', hitDie:'Dado Vita',
  deathSuccess:'TS morte riusciti', deathFail:'TS morte falliti',
  profBonus:'Bonus di competenza', initiativeOverride:'Iniziativa (override)',
  speed:'Velocità', size:'Taglia', inspiration:'Ispirazione',
  training:'Addestramento', classFeatures:'Privilegi di classe',
  speciesTraits:'Tratti della specie', feats:'Talenti',
  spellAbility:'Caratteristica da incantatore', appearance:'Aspetto',
  story:'Storia e tratti', alignment:'Allineamento', languages:'Lingue',
  equipment:'Equipaggiamento', attunement:'Sintonia', concentration:'Concentrazione',
  exhaustion:'Esaurimento', portrait:'Ritratto', sessionNotes:'Note di sessione'
};
function vtCDiffExcerpt(value){
  const s = String(value ?? '').replace(/\s+/g, ' ').trim();
  if(!s) return '(vuoto)';
  return s.length > 180 ? s.slice(0, 180) + '… (' + s.length + ' caratteri)' : s;
}
function vtCDiffValue(field, value){
  if(field === 'portrait') return value ? 'presente' : 'assente';
  if(field === 'spellAbility')
    return vtCAbilities[value] || String(value ?? '');
  if(field === 'hitDie') return 'd' + value;
  if(field === 'initiativeOverride')
    return value == null ? 'automatica' : String(value);
  if(typeof value === 'boolean') return value ? 'sì' : 'no';
  if(typeof value === 'string') return vtCDiffExcerpt(value);
  if(value == null) return '(vuoto)';
  return String(value);
}
/* Confronto puro e leggibile: prima = snapshot, dopo = attuale.
   Ritorna [{group,label,before,after}] solo per ciò che cambia.
   I testi lunghi sono estratti, il ritratto non viene mai mostrato. */
function vtCDiffCharacters(before, after){
  const out = [];
  if(!before || !after || typeof before !== 'object' || typeof after !== 'object')
    return out;
  const add = (group, label, b, a) => {
    if(String(b) !== String(a)) out.push({group, label,
      before:String(b), after:String(a)}); };
  const scalar = (group, field) => {
    const b = before[field], a = after[field];
    if(field === 'portrait'){
      if(!!b !== !!a || (b && a && b !== a))
        out.push({group, label:vtCDiffLabels[field],
          before:b ? 'presente' : 'assente',
          after:a ? (b && b !== a ? 'presente (cambiato)' : 'presente') : 'assente'});
      return;
    }
    if(b === a) return;
    let afterText = vtCDiffValue(field, a);
    if(typeof b === 'number' && typeof a === 'number' && a !== b)
      afterText += ' (' + (a > b ? '+' : '') + (a - b) + ')';
    out.push({group, label:vtCDiffLabels[field] || field,
      before:vtCDiffValue(field, b), after:afterText});
  };
  ['name','background','clazz','species','subclass','alignment','size']
    .forEach(f => scalar('Identità', f));
  ['level','xp','armorClass','shield','hpCurrent','hpMax','hpTemp',
   'hitDiceSpent','hitDiceMax','hitDie','deathSuccess','deathFail',
   'profBonus','initiativeOverride','speed','inspiration',
   'concentration','exhaustion','spellAbility']
    .forEach(f => scalar('Numeri e stato', f));
  /* Punteggi, tiri salvezza, abilità */
  const bScores = Array.isArray(before.scores) ? before.scores : [];
  const aScores = Array.isArray(after.scores) ? after.scores : [];
  vtCAbilities.forEach((name, i) => {
    if(bScores[i] !== aScores[i])
      add('Caratteristiche', name, bScores[i] ?? '—',
        (aScores[i] ?? '—') + (typeof bScores[i] === 'number' &&
          typeof aScores[i] === 'number'
          ? ' (' + (aScores[i] > bScores[i] ? '+' : '') +
            (aScores[i] - bScores[i]) + ')' : ''));
  });
  const setDiff = (group, label, bList, aList, nameOf) => {
    const b = new Set((Array.isArray(bList) ? bList : []).map(nameOf));
    const a = new Set((Array.isArray(aList) ? aList : []).map(nameOf));
    const added = [...a].filter(x => !b.has(x));
    const removed = [...b].filter(x => !a.has(x));
    if(added.length) out.push({group, label:label + ' aggiunte',
      before:'—', after:added.join(', ')});
    if(removed.length) out.push({group, label:label + ' rimosse',
      before:removed.join(', '), after:'—'});
  };
  setDiff('Caratteristiche', 'Competenze TS', before.saveProf, after.saveProf,
    i => vtCAbilities[i] || String(i));
  setDiff('Caratteristiche', 'Competenze abilità', before.skillProf,
    after.skillProf, x => String(x));
  setDiff('Caratteristiche', 'Maestrie', before.skillExpertise,
    after.skillExpertise, x => String(x));
  setDiff('Numeri e stato', 'Condizioni', before.conditions,
    after.conditions, x => String(x));
  /* Slot e monete */
  for(let lv = 1; lv <= 9; lv++){
    const bT = (before.slotsTotal || [])[lv - 1] || 0;
    const aT = (after.slotsTotal || [])[lv - 1] || 0;
    const bS = (before.slotsSpent || [])[lv - 1] || 0;
    const aS = (after.slotsSpent || [])[lv - 1] || 0;
    if(bT !== aT || bS !== aS)
      add('Incantesimi', 'Slot ' + lv + '° livello (spesi/totali)',
        bS + '/' + bT, aS + '/' + aT);
  }
  const coinNames = ['Rame','Argento','Electrum','Oro','Platino'];
  coinNames.forEach((name, i) => {
    const b = (before.coins || [])[i] || 0, a = (after.coins || [])[i] || 0;
    if(b !== a) add('Equipaggiamento', 'Monete di ' + name.toLowerCase(),
      b, a + ' (' + (a > b ? '+' : '') + (a - b) + ')');
  });
  /* Armi e incantesimi, riga per riga */
  const rowText = (row, fields) => fields
    .map(f => String((row && row[f]) ?? '').trim()).filter(Boolean).join(' · ')
    || '(vuota)';
  for(let i = 0; i < 6; i++){
    const b = rowText((before.weapons || [])[i],
      ['name','bonus','damage','notes']);
    const a = rowText((after.weapons || [])[i],
      ['name','bonus','damage','notes']);
    add('Armi', 'Arma ' + (i + 1), vtCDiffExcerpt(b), vtCDiffExcerpt(a));
  }
  for(let i = 0; i < 30; i++){
    const br = (before.spellRows || [])[i] || {};
    const ar = (after.spellRows || [])[i] || {};
    const fmt = r => (r.name
      ? (r.level === 0 ? 'Trucchetto' : r.level + '°') + ' ' + r.name +
        (r.notes ? ' · ' + r.notes : '')
      : '(vuota)');
    add('Incantesimi', 'Riga incantesimo ' + (i + 1),
      vtCDiffExcerpt(fmt(br)), vtCDiffExcerpt(fmt(ar)));
  }
  /* Effetti attivi ed economia azioni */
  const effectsText = list => (Array.isArray(list) ? list : [])
    .map(e => e.name + (e.rounds ? ' (' + e.rounds + ' round)' : '') +
      (e.note ? ': ' + e.note : '')).join('; ') || '(nessuno)';
  add('Numeri e stato', 'Effetti attivi',
    vtCDiffExcerpt(effectsText(before.effects)),
    vtCDiffExcerpt(effectsText(after.effects)));
  const ecoText = eco => {
    const e = eco || {};
    const used = [['action','azione'],['bonus','azione bonus'],
      ['reaction','reazione'],['move','movimento']]
      .filter(([k]) => e[k]).map(([,label]) => label);
    return used.length ? 'usati: ' + used.join(', ') : 'tutto disponibile';
  };
  add('Numeri e stato', 'Economia azioni',
    ecoText(before.economy), ecoText(after.economy));
  /* Testi lunghi */
  ['training','classFeatures','speciesTraits','feats','appearance',
   'story','languages','equipment','attunement','sessionNotes','portrait']
    .forEach(f => scalar('Testi', f));
  return out;
}
function vtCSnapshotList(){
  const st = vtCState();
  return st && Array.isArray(st.snapshots) ? st.snapshots : [];
}

/* ---------- interfaccia dialogo ---------- */
function vtCSetStatus(tab, msg, kind){
  vtCUi.status[tab] = {msg:String(msg || ''), kind:kind || ''};
  const el = vtCEl('vtC-status-' + tab);
  if(el){ el.textContent = msg || '';
    el.className = 'vtC-status' + (kind ? ' vtC-' + kind : ''); }
  if(msg) vtCAnnounce(msg);
}
function vtCStatusHtml(tab){
  const s = vtCUi.status[tab];
  return '<div id="vtC-status-' + tab + '" class="vtC-status' +
    (s && s.kind ? ' vtC-' + s.kind : '') + '" role="status">' +
    vtCEsc(s ? s.msg : '') + '</div>';
}
function vtCReadCloudFields(){
  const ep = vtCEl('vtC-endpoint'), room = vtCEl('vtC-room'),
    pass = vtCEl('vtC-passphrase');
  if(ep) vtCConfig.endpoint = ep.value.trim().slice(0, 500);
  if(room) vtCConfig.room = room.value.trim().slice(0, 64);
  if(pass) vtCUi.passphrase = pass.value;
  if(ep || room) vtCSaveConfig();
  return {endpoint:vtCConfig.endpoint, room:vtCConfig.room,
    passphrase:vtCUi.passphrase};
}
function vtCCloudHtml(){
  const c = vtCConfig;
  let pending = '';
  if(vtCUi.pendingConflict){
    const p = vtCUi.pendingConflict;
    pending = '<div class="vtC-card vtC-warn"><h3>Conflitto da decidere</h3>' +
      '<p>Il blob sul server è del <strong>' + vtCEsc(vtCFmtWhen(p.remoteAt)) +
      '</strong> (' + vtCEsc(p.reason) + '). Caricare ora sovrascriverebbe ' +
      'quella versione; scaricarla sostituirebbe i personaggi locali ' +
      '(prima viene preso uno snapshot locale). Nessuna delle due cose ' +
      'avviene senza il tuo tocco esplicito.</p>' +
      '<div class="vtC-row">' +
      '<button class="ghost vtC-btn" data-vtc="cloud-pull">Scarica e mostra anteprima</button>' +
      '<button class="ghost vtC-btn" data-vtc="cloud-push-force">Sovrascrivi il remoto</button>' +
      '<button class="ghost vtC-btn" data-vtc="cloud-pending-cancel">Annulla</button>' +
      '</div></div>';
  }
  if(vtCUi.pendingPull){
    const p = vtCUi.pendingPull;
    const names = p.clean.characters.map(ch =>
      (ch.name || 'Senza nome') + ' (' + (ch.level || 1) + '°)').join(', ');
    pending += '<div class="vtC-card"><h3>Anteprima scaricata</h3>' +
      '<p>Versione remota del <strong>' + vtCEsc(vtCFmtWhen(p.remoteAt)) +
      '</strong>: ' + p.clean.characters.length + ' personaggi — ' +
      vtCEsc(names) + '.</p>' +
      (p.repairs ? '<p>Correzioni applicate in lettura: ' +
        vtCEsc(p.repairs) + '.</p>' : '') +
      '<p class="vtC-hint">Applicando, i personaggi locali vengono ' +
      'sostituiti; gli snapshot locali restano e prima viene preso uno ' +
      'snapshot di sicurezza.</p>' +
      '<div class="vtC-row">' +
      '<button class="act vtC-btn" data-vtc="cloud-pull-apply">Applica sul dispositivo</button>' +
      '<button class="ghost vtC-btn" data-vtc="cloud-pending-cancel">Annulla</button>' +
      '</div></div>';
  }
  return '<div class="vtC-card vtC-warn"><h3>Prima di tutto: serve il tuo backend</h3>' +
    '<p>Questa scheda è solo il <strong>client</strong>. La sync cloud ' +
    'funziona soltanto se hai creato una <strong>Vercel Function</strong> ' +
    'collegata a uno storage <strong>KV o Blob attivato sul tuo ' +
    'progetto</strong> e incolli qui sotto il suo URL completo. Senza ' +
    'quella funzione non esiste nessun cloud: nessun endpoint è ' +
    'preimpostato o inventato.</p>' +
    '<details class="vtC-details"><summary>Contratto che la funzione deve rispettare</summary>' +
    '<p class="vtC-code">GET  {endpoint}?room=CODICE\n' +
    '  -&gt; 200 {updatedAt, payload:{envelope cifrato}}\n' +
    '  -&gt; 404 se la stanza è vuota\n' +
    'PUT  {endpoint}?room=CODICE\n' +
    '  body {room, baseUpdatedAt, updatedAt, payload}\n' +
    '  -&gt; 200 {updatedAt}\n' +
    '  -&gt; 409 {updatedAt} se baseUpdatedAt è cambiato</p>' +
    '<p class="vtC-hint">La funzione salva un JSON per stanza (chiave: ' +
    'hash del codice stanza), confronta baseUpdatedAt, limita dimensione ' +
    'e frequenza e tiene i token KV/Blob solo nelle variabili ' +
    'd’ambiente Vercel, mai nel client. Stesso progetto Vercel = niente ' +
    'CORS; progetto diverso = la funzione deve consentire l’origine ' +
    'dell’app. Con Blob pubblici il blob cifrato sarebbe scaricabile da ' +
    'chi ha l’URL: preferisci KV o Blob privati.</p></details></div>' +
    '<label class="vtC-field" for="vtC-endpoint">URL della tua Vercel Function</label>' +
    '<input class="vtC-input" id="vtC-endpoint" type="url" inputmode="url" ' +
    'autocomplete="off" spellcheck="false" placeholder="Incolla qui l’URL completo della funzione che hai creato" ' +
    'value="' + vtCEsc(c.endpoint) + '">' +
    '<label class="vtC-field" for="vtC-room">Codice stanza (identico su ogni dispositivo)</label>' +
    '<div class="vtC-row"><span class="vtC-grow">' +
    '<input class="vtC-input" id="vtC-room" type="text" autocomplete="off" ' +
    'spellcheck="false" placeholder="Es. generane uno lungo" value="' +
    vtCEsc(c.room) + '"></span>' +
    '<button class="ghost vtC-btn" data-vtc="cloud-gen-room">Genera stanza</button></div>' +
    '<label class="vtC-field" for="vtC-passphrase">Passphrase di cifratura</label>' +
    '<div class="vtC-row"><span class="vtC-grow">' +
    '<input class="vtC-input" id="vtC-passphrase" type="password" ' +
    'autocomplete="off" placeholder="Almeno 10 caratteri, meglio 16+" value="' +
    vtCEsc(vtCUi.passphrase) + '"></span>' +
    '<button class="ghost vtC-btn" data-vtc="cloud-gen-pass">Genera</button>' +
    '<button class="ghost vtC-btn" data-vtc="cloud-forget-pass">Dimentica</button></div>' +
    '<p class="vtC-hint">Cifratura AES-GCM nel browser (chiave da ' +
    'passphrase, PBKDF2): sul server arrivano solo stanza, timestamp e ' +
    'testo cifrato. La passphrase non viene inviata né salvata e si ' +
    'cancella chiudendo il dialogo: se la perdi, il blob è illeggibile. ' +
    'Endpoint e stanza sono salvati in questo browser' +
    (vtCConfigPersistent ? '' : ' (ora solo in memoria: salvataggio locale non disponibile)') +
    '. Chi conosce la stanza può sovrascrivere il blob senza leggerlo: ' +
    'tratta anche la stanza come segreta.</p>' +
    '<div class="vtC-row">' +
    '<button class="ghost vtC-btn" data-vtc="cloud-check">Verifica endpoint</button>' +
    '<button class="act vtC-btn" data-vtc="cloud-push">Carica cifrato</button>' +
    '<button class="ghost vtC-btn" data-vtc="cloud-pull">Scarica e anteprima</button>' +
    '</div>' +
    '<p class="vtC-hint">Ultima sync riuscita da questo dispositivo: ' +
    vtCEsc(vtCFmtWhen(c.lastSyncAt)) + ' · ultima versione remota nota: ' +
    vtCEsc(vtCFmtWhen(c.lastRemoteAt)) +
    '. La sync è manuale: niente caricamenti automatici a sorpresa. ' +
    'Se locale e remoto sono entrambi cambiati, ti viene chiesto di ' +
    'decidere, mai sovrascritto in silenzio.</p>' +
    pending + vtCStatusHtml('cloud') +
    '<div class="vtC-row"><button class="ghost vtC-btn" data-vtc="cloud-clear-config">' +
    'Cancella endpoint e stanza salvati</button></div>';
}
function vtCDriveHtml(){
  const st = vtCState();
  const count = st && Array.isArray(st.characters) ? st.characters.length : 0;
  let sizeKb = 0;
  try { sizeKb = Math.round(vtCExportText({includeSnapshots:true}).length / 102.4) / 10; }
  catch(e){}
  return '<div class="vtC-card"><h3>Backup guidato su Google Drive</h3>' +
    '<p>Backup completo: <strong>' + count + ' personaggi</strong>, ' +
    'impostazioni, homebrew, dizionario personale e snapshot locali ' +
    '(circa ' + sizeKb + ' KB). Il file è datato, così su Drive restano ' +
    'versioni distinguibili.</p>' +
    '<div class="vtC-row">' +
    '<button class="act vtC-btn" data-vtc="drive-download">Scarica backup JSON</button>' +
    '<button class="ghost vtC-btn" data-vtc="drive-share">Condividi file…</button>' +
    '<button class="ghost vtC-btn" data-vtc="drive-download-one">Solo personaggio attivo</button>' +
    '</div>' +
    '<p class="vtC-hint">«Condividi file» usa il foglio di condivisione ' +
    'del dispositivo: se tra le destinazioni c’è Drive, il file ci ' +
    'arriva in un tocco; se non c’è, scarica e carica a mano. Ultimo ' +
    'backup esportato: ' + vtCEsc(vtCFmtWhen(st && st.lastBackupAt)) + '.</p></div>' +
    '<div class="vtC-card"><h3>Passi su Drive</h3>' +
    '<ol class="vtC-steps">' +
    '<li>Scarica il backup JSON qui sopra (o condividilo verso Drive).</li>' +
    '<li>Apri l’app Google Drive, o <a href="https://drive.google.com/" ' +
    'target="_blank" rel="noopener noreferrer">drive.google.com</a>, ' +
    'nella cartella che preferisci.</li>' +
    '<li>Carica il file JSON scaricato, senza rinominarlo in modo da ' +
    'perdere la data.</li>' +
    '<li>Per ripristinare: scarica il JSON da Drive, poi qui in app ' +
    'Personaggi → Importa backup. L’importazione sostituisce i ' +
    'personaggi locali e chiede conferma.</li></ol></div>' +
    '<div class="vtC-card vtC-warn"><h3>Perché non carica da solo</h3>' +
    '<p>L’upload diretto su Drive richiederebbe un <strong>client ID ' +
    'OAuth Google</strong>, il consenso del tuo account e lo scope Drive ' +
    'configurati dal proprietario dell’app. Qui non ci sono credenziali ' +
    'e non te ne vengono chieste: <strong>non inserire mai la password ' +
    'Google in questa app</strong>. Finché OAuth non è configurato, il ' +
    'passaggio manuale qui sopra è la via onesta.</p></div>' +
    vtCStatusHtml('drive');
}
function vtCQrFingerprint(){
  const c = vtCCurrent();
  const s = c ? JSON.stringify(c) : '';
  let h = 2166136261;
  for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + ':' + s.length + ':' + vtCUi.qrMode;
}
function vtCQrHtml(){
  const info = vtCUi.qrInfo;
  const fresh = info && vtCUi.qrFingerprint === vtCQrFingerprint();
  let body = '';
  if(!fresh){
    body = '<p role="status">Preparo il QR del personaggio attivo…</p>';
  } else if(info.error){
    body = '<div class="vtC-card vtC-warn"><p>' + vtCEsc(info.error) + '</p></div>';
  } else if(info.qr){
    const q = info.qr, choice = info.choice;
    body = (choice.reason
      ? '<div class="vtC-card vtC-warn"><p>' + vtCEsc(choice.reason) + '</p></div>' : '') +
      '<div class="vtC-qr-box">' +
      '<canvas class="vtC-qr-canvas" id="vtC-qr-canvas" width="640" height="640" ' +
      'role="img" aria-label="Codice QR: ' + vtCEsc(choice.label) + '"></canvas>' +
      '<p class="vtC-qr-meta"><strong>' + vtCEsc(choice.label) + '</strong><br>' +
      'Versione ' + q.version + ' · ' + q.size + '×' + q.size + ' moduli · ' +
      choice.byteLength + ' byte · correzione M · maschera ' + q.mask + '</p>' +
      (q.version >= 25
        ? '<p class="vtC-hint">QR molto denso: mostralo il più grande ' +
          'possibile, luminosità alta, e fai una prova di lettura. Se ' +
          'fatica, usa «Link breve» o il backup JSON.</p>' : '') +
      '</div>' +
      '<div class="vtC-row">' +
      '<button class="ghost vtC-btn" data-vtc="qr-copy">Copia contenuto</button>' +
      '<button class="ghost vtC-btn" data-vtc="qr-png">Scarica PNG</button>' +
      '<button class="ghost vtC-btn" data-vtc="qr-svg">Scarica SVG</button>' +
      '</div>' +
      '<details class="vtC-details"><summary>Contenuto del QR</summary>' +
      '<p class="vtC-code">' + vtCEsc(choice.content.length > 600
        ? choice.content.slice(0, 600) + '… (' + choice.content.length + ' caratteri)'
        : choice.content) + '</p>' +
      '<p class="vtC-hint">Chi legge un QR con il link personaggio può ' +
      'importarlo con conferma: condividilo come condivideresti la scheda.</p></details>';
  }
  return '<div class="vtC-card"><h3>QR del personaggio attivo</h3>' +
    '<label class="vtC-field" for="vtC-qr-mode">Contenuto</label>' +
    '<select class="vtC-select" id="vtC-qr-mode" data-vtc-change="qr-mode">' +
    [['auto','Automatico (link personaggio, con ripiego dichiarato)'],
     ['personaggio','Link completo del personaggio'],
     ['breve','Link breve della scheda'],
     ['testo','Testo riassuntivo']]
    .map(([v, label]) => '<option value="' + v + '"' +
      (vtCUi.qrMode === v ? ' selected' : '') + '>' + label + '</option>').join('') +
    '</select>' +
    '<p class="vtC-hint">Generatore QR proprio, byte mode UTF-8, ' +
    'correzione M, versione automatica 1–40 (max ' + vtCQrMaxBytes +
    ' byte). Il link personaggio contiene la scheda compressa nel ' +
    'frammento: non passa da nessun server.</p>' +
    '<div class="vtC-row"><button class="ghost vtC-btn" data-vtc="qr-refresh">' +
    'Rigenera</button></div>' + body + '</div>' + vtCStatusHtml('qr');
}
function vtCHistoryHtml(){
  const snaps = vtCSnapshotList();
  const current = vtCCurrent();
  if(!snaps.length){
    return '<div class="vtC-card"><h3>Storico versioni</h3>' +
      '<p>Nessuno snapshot ancora. La scheda ne conserva uno automatico ' +
      'ogni 5 minuti di modifiche (massimo 20): torna qui dopo qualche ' +
      'modifica, oppure creane uno ora.</p>' +
      '<div class="vtC-row"><button class="act vtC-btn" data-vtc="history-snapshot-now">' +
      'Crea snapshot ora</button></div></div>' + vtCStatusHtml('storico');
  }
  vtCUi.snapshotIdx = Math.max(0, Math.min(snaps.length - 1, vtCUi.snapshotIdx || 0));
  const snap = snaps[vtCUi.snapshotIdx];
  const chars = Array.isArray(snap.characters) ? snap.characters : [];
  if(vtCUi.snapshotCharIdx == null){
    const byName = current ? chars.findIndex(ch =>
      String(ch.name || '').trim().toLowerCase() ===
      String(current.name || '').trim().toLowerCase()) : -1;
    vtCUi.snapshotCharIdx = byName >= 0 ? byName :
      Math.max(0, Math.min(chars.length - 1, snap.active || 0));
  }
  vtCUi.snapshotCharIdx = Math.max(0,
    Math.min(chars.length - 1, vtCUi.snapshotCharIdx));
  const before = chars[vtCUi.snapshotCharIdx];
  const diff = vtCDiffCharacters(before, current);
  let diffHtml;
  if(!diff.length){
    diffHtml = '<p role="status">Nessuna differenza tra questo snapshot ' +
      'e il personaggio attivo.</p>';
  } else {
    let lastGroup = '';
    diffHtml = '<p><strong>' + diff.length + ' differenze</strong> tra ' +
      'snapshot (prima) e personaggio attivo (ora).</p>';
    for(const entry of diff){
      if(entry.group !== lastGroup){
        if(lastGroup) diffHtml += '</tbody></table>';
        diffHtml += '<p class="vtC-group">' + vtCEsc(entry.group) + '</p>' +
          '<table class="vtC-diff"><thead><tr><th>Voce</th><th>Prima</th>' +
          '<th></th><th>Ora</th></tr></thead><tbody>';
        lastGroup = entry.group;
      }
      diffHtml += '<tr><td>' + vtCEsc(entry.label) + '</td>' +
        '<td class="vtC-before">' + vtCEsc(entry.before) + '</td>' +
        '<td class="vtC-arrow" aria-hidden="true">→</td>' +
        '<td>' + vtCEsc(entry.after) + '</td></tr>';
    }
    diffHtml += '</tbody></table>';
  }
  return '<div class="vtC-card"><h3>Storico versioni</h3>' +
    '<label class="vtC-field" for="vtC-snapshot">Snapshot</label>' +
    '<select class="vtC-select" id="vtC-snapshot" data-vtc-change="snapshot">' +
    snaps.map((sn, i) => '<option value="' + i + '"' +
      (i === vtCUi.snapshotIdx ? ' selected' : '') + '>' +
      vtCEsc((sn.label || 'Snapshot') + ' · ' + vtCFmtWhen(sn.at) + ' · ' +
        ((sn.characters[sn.active] || {}).name || 'Senza nome')) +
      '</option>').join('') + '</select>' +
    '<label class="vtC-field" for="vtC-snapshot-char">Personaggio nello snapshot</label>' +
    '<select class="vtC-select" id="vtC-snapshot-char" data-vtc-change="snapshot-char">' +
    chars.map((ch, i) => '<option value="' + i + '"' +
      (i === vtCUi.snapshotCharIdx ? ' selected' : '') + '>' +
      vtCEsc((ch.name || 'Senza nome') + ' · ' +
        [ch.species, ch.clazz].filter(Boolean).join(' ') + ' ' +
        (ch.level || 1) + '°') + '</option>').join('') + '</select>' +
    '<p class="vtC-hint">Confronto in sola lettura con il personaggio ' +
    'attivo (' + vtCEsc((current && current.name) || 'Senza nome') +
    '). Snapshot automatici: uno ogni 5 minuti di modifiche, massimo 20.</p>' +
    '<div class="vtC-row">' +
    '<button class="ghost vtC-btn" data-vtc="history-snapshot-now">Snapshot ora</button>' +
    '<button class="ghost vtC-btn" data-vtc="history-restore">' +
    (vtCUi.restoreArmed
      ? 'Conferma: ripristina questo snapshot'
      : 'Ripristina questo snapshot…') + '</button></div>' +
    (vtCUi.restoreArmed
      ? '<p class="vtC-hint">Il ripristino sostituisce tutti i personaggi ' +
        'con quelli dello snapshot; prima viene preso uno snapshot di ' +
        'sicurezza. Tocca di nuovo per confermare.</p>' : '') +
    diffHtml + '</div>' + vtCStatusHtml('storico');
}
function vtCDialogHtml(){
  const tabs = [['cloud','Sync cloud'],['drive','Backup Drive'],
    ['qr','QR'],['storico','Storico']];
  const body = vtCUi.tab === 'drive' ? vtCDriveHtml()
    : vtCUi.tab === 'qr' ? vtCQrHtml()
    : vtCUi.tab === 'storico' ? vtCHistoryHtml()
    : vtCCloudHtml();
  return '<div class="vtC-wrap"><h2>Dati, cloud e QR</h2>' +
    '<p class="vtC-intro small">Sincronizzazione cifrata con il tuo ' +
    'backend, backup guidato, QR del personaggio e confronto con gli ' +
    'snapshot. Niente viene inviato o sovrascritto senza un tuo tocco.</p>' +
    '<div class="vtC-tabs" role="tablist" aria-label="Sezioni dati">' +
    tabs.map(([id, label]) =>
      '<button class="vtC-tab" role="tab" data-vtc="tab:' + id + '"' +
      ' aria-selected="' + (vtCUi.tab === id) + '">' + label + '</button>').join('') +
    '</div>' + body +
    '<div class="row"><button class="act vtC-btn" data-vtc="close">Chiudi</button></div></div>';
}

let vtCFallbackOverlay = null;
function vtCMount(){
  const html = vtCDialogHtml();
  const dlg = vtCEl('dialog'), backdrop = vtCEl('dialog-backdrop');
  if(dlg && backdrop && !backdrop.hidden &&
     dlg.querySelector && dlg.querySelector('.vtC-wrap')){
    /* Aggiornamento in posto: niente salto di focus a ogni stato. */
    const ae = document.activeElement;
    const focusId = ae && ae.id && dlg.contains(ae) ? ae.id : null;
    const sel = focusId && ae.selectionStart != null
      ? [ae.selectionStart, ae.selectionEnd] : null;
    dlg.innerHTML = html;
    if(focusId){
      const el = vtCEl(focusId);
      if(el && el.focus){ el.focus({preventScroll:true});
        if(sel && el.setSelectionRange)
          try { el.setSelectionRange(sel[0], sel[1]); } catch(e){} }
    }
  } else if(typeof showDialog === 'function'){
    showDialog(html);
  } else if(typeof document !== 'undefined'){
    if(!vtCFallbackOverlay){
      vtCFallbackOverlay = document.createElement('div');
      vtCFallbackOverlay.className = 'vtC-backdrop';
      document.body.appendChild(vtCFallbackOverlay);
    }
    vtCFallbackOverlay.innerHTML =
      '<div class="vtC-panel" role="dialog" aria-modal="true">' + html + '</div>';
  }
  if(vtCUi.tab === 'qr'){
    const canvas = vtCEl('vtC-qr-canvas');
    if(canvas && vtCUi.qrInfo && vtCUi.qrInfo.qr &&
       vtCUi.qrFingerprint === vtCQrFingerprint())
      vtCQrDrawCanvas(canvas, vtCUi.qrInfo.qr);
    else vtCEnsureQr(false);
  }
}
function vtCClose(){
  vtCClearSecrets();
  vtCUi.restoreArmed = false;
  if(vtCFallbackOverlay){ vtCFallbackOverlay.remove(); vtCFallbackOverlay = null; return; }
  try { if(typeof closeDialog === 'function') closeDialog(false); } catch(e){}
}
let vtCWatchingBackdrop = false;
function vtCWatchBackdrop(){
  if(vtCWatchingBackdrop || typeof MutationObserver === 'undefined') return;
  const backdrop = vtCEl('dialog-backdrop');
  if(!backdrop) return;
  vtCWatchingBackdrop = true;
  new MutationObserver(() => {
    if(backdrop.hidden) vtCClearSecrets();
  }).observe(backdrop, {attributes:true, attributeFilter:['hidden']});
}
function vtCOpen(tab){
  if(!vtCState()){
    vtCToast('Dati non disponibili: la scheda non è ancora pronta.');
    return false;
  }
  if(['cloud','drive','qr','storico'].includes(tab)) vtCUi.tab = tab;
  vtCUi.restoreArmed = false;
  vtCWatchBackdrop();
  vtCMount();
  var vtCDlg=vtCEl('dialog'); if(vtCDlg) vtCDlg.scrollTop=0;
  if(vtCFallbackOverlay){var vtCP=vtCFallbackOverlay.querySelector('.vtC-panel'); if(vtCP) vtCP.scrollTop=0;}
  return true;
}

/* ---------- azioni cloud ---------- */
async function vtCWithBusy(tab, fn){
  if(vtCUi.busy){
    vtCSetStatus(tab, 'Operazione già in corso: aspetta che finisca.', 'err');
    return;
  }
  vtCUi.busy = true;
  try { await fn(); }
  catch(e){ vtCSetStatus(tab, String(e && e.message || e), 'err'); }
  finally { vtCUi.busy = false; }
}
function vtCCloudInputs(requirePassphrase){
  const fields = vtCReadCloudFields();
  const ep = vtCValidateEndpoint(fields.endpoint);
  if(!ep.ok) throw new Error(ep.error);
  const room = vtCValidateRoom(fields.room);
  if(!room.ok) throw new Error(room.error);
  let weak = '';
  if(requirePassphrase){
    const pass = vtCValidatePassphrase(fields.passphrase);
    if(!pass.ok) throw new Error(pass.error);
    weak = pass.weak;
  }
  return {endpoint:fields.endpoint, room:room.room,
    passphrase:fields.passphrase, weak};
}
async function vtCCloudCheck(){
  const input = vtCCloudInputs(false);
  vtCSetStatus('cloud', 'Verifico l’endpoint…');
  const remote = await vtCCloudGet(input.endpoint, input.room);
  vtCSetStatus('cloud', remote
    ? 'Endpoint raggiungibile. Nella stanza c’è una versione del ' +
      vtCFmtWhen(remote.updatedAt) + '. Per leggerla serve la passphrase ' +
      'usata per caricarla.'
    : 'Endpoint raggiungibile e stanza vuota: il primo caricamento ' +
      'creerà il blob cifrato.', 'ok');
}
async function vtCCloudPush(force){
  const input = vtCCloudInputs(true);
  const st = vtCState();
  const payload = vtCBuildExport({});
  const text = JSON.stringify(payload);
  if(text.length > 8 * 1024 * 1024)
    throw new Error('Dati troppo grandi per la sync cloud (' +
      Math.round(text.length / 104857.6) / 10 +
      ' MB, ritratti inclusi): usa il backup JSON.');
  vtCSetStatus('cloud', 'Controllo la versione remota…');
  const remote = await vtCCloudGet(input.endpoint, input.room);
  const remoteAt = remote ? remote.updatedAt : 0;
  const decision = vtCConflictDecision({remoteAt,
    lastRemoteAt:vtCConfig.lastRemoteAt,
    localSavedAt:st && st.savedAt, lastSyncAt:vtCConfig.lastSyncAt});
  if(!force && (decision.action === 'conflict' ||
                 decision.action === 'pull-first')){
    vtCUi.pendingConflict = {remoteAt, reason:decision.reason};
    vtCMount();
    vtCSetStatus('cloud', 'Non ho caricato nulla: ' + decision.reason +
      '. Scegli sopra come procedere.', 'err');
    return;
  }
  vtCSetStatus('cloud', 'Cifro e carico…');
  const updatedAt = Math.max(Date.now(), remoteAt + 1);
  const envelope = await vtCEncryptText(text, input.passphrase,
    input.room, updatedAt);
  const result = await vtCCloudPut(input.endpoint, input.room,
    envelope, remoteAt);
  if(result.conflict){
    vtCUi.pendingConflict = {remoteAt:result.updatedAt,
      reason:'qualcun altro ha caricato mentre preparavi questo caricamento'};
    vtCMount();
    vtCSetStatus('cloud', 'Conflitto rilevato dal server (409): ' +
      'nessuna sovrascrittura. Scegli sopra come procedere.', 'err');
    return;
  }
  vtCUi.pendingConflict = null;
  vtCConfig.lastRemoteAt = result.updatedAt || updatedAt;
  vtCConfig.lastSyncAt = Date.now();
  vtCSaveConfig();
  vtCMount();
  vtCSetStatus('cloud', 'Caricato cifrato il ' +
    vtCFmtWhen(vtCConfig.lastRemoteAt) + '. Il server ha solo il blob ' +
    'cifrato.' + (input.weak ? ' ' + input.weak : ''), 'ok');
}
async function vtCCloudPullPreview(){
  const input = vtCCloudInputs(true);
  vtCSetStatus('cloud', 'Scarico e decifro…');
  const remote = await vtCCloudGet(input.endpoint, input.room);
  if(!remote){
    vtCSetStatus('cloud', 'Stanza vuota: non c’è ancora nulla da ' +
      'scaricare. Carica prima da un dispositivo.', 'err');
    return;
  }
  const text = await vtCDecryptText(remote.envelope,
    input.passphrase, input.room);
  let parsed;
  try { parsed = JSON.parse(text); }
  catch(e){ throw new Error('Blob decifrato ma contenuto non leggibile: personaggi locali intatti.'); }
  const incoming = vtCSanitizeIncoming(parsed);
  if(!incoming)
    throw new Error('Blob decifrato senza personaggi riconosciuti: personaggi locali intatti.');
  vtCUi.pendingPull = {clean:incoming.clean, repairs:incoming.repairs,
    remoteAt:remote.updatedAt};
  vtCUi.pendingConflict = null;
  vtCMount();
  vtCSetStatus('cloud', 'Anteprima pronta: controlla personaggi e data, ' +
    'poi applica. Finché non applichi, i dati locali non cambiano.', 'ok');
}
function vtCCloudPullApply(){
  const pending = vtCUi.pendingPull;
  if(!pending) return;
  const saved = vtCApplyState(pending.clean, true);
  vtCConfig.lastRemoteAt = pending.remoteAt || vtCConfig.lastRemoteAt;
  vtCConfig.lastSyncAt = Date.now();
  vtCSaveConfig();
  vtCUi.pendingPull = null;
  vtCMount();
  vtCSetStatus('cloud', saved
    ? 'Versione cloud applicata e salvata su questo dispositivo.'
    : 'Versione cloud applicata ma salvataggio locale non riuscito ' +
      '(spazio pieno?): esporta subito un backup JSON.', saved ? 'ok' : 'err');
  const c = vtCCurrent();
  vtCToast('Personaggio attivo: ' + ((c && c.name) || 'Senza nome'));
}

/* ---------- azioni Drive ---------- */
function vtCDriveDownload(single){
  const text = vtCExportText(single ? {single:true}
    : {includeSnapshots:true});
  if(!text){ vtCSetStatus('drive', 'Nessun dato da esportare.', 'err'); return; }
  const name = vtCBackupFilename(single);
  const ok = vtCDownload(new Blob([text], {type:'application/json'}), name);
  if(ok && !single){
    const st = vtCState();
    if(st){ st.lastBackupAt = Date.now(); vtCSaveNow(); }
  }
  vtCMount();
  vtCSetStatus('drive', ok
    ? 'Scaricato ' + name + ': ora caricalo nella tua cartella Drive ' +
      '(passi qui sopra).'
    : 'Download non riuscito in questo browser: prova «Condividi file».',
    ok ? 'ok' : 'err');
}
async function vtCDriveShare(){
  const text = vtCExportText({includeSnapshots:true});
  const name = vtCBackupFilename(false);
  let file = null;
  try { file = new File([text], name, {type:'application/json'}); } catch(e){}
  if(file && typeof navigator !== 'undefined' && navigator.share &&
     (!navigator.canShare || navigator.canShare({files:[file]}))){
    try {
      await navigator.share({title:'Backup Scheda D&D', files:[file]});
      const st = vtCState();
      if(st){ st.lastBackupAt = Date.now(); vtCSaveNow(); }
      vtCMount();
      vtCSetStatus('drive', 'File condiviso: se hai scelto Drive, ' +
        'controlla che compaia nella cartella giusta.', 'ok');
      return;
    } catch(e){
      if(e && e.name === 'AbortError'){
        vtCSetStatus('drive', 'Condivisione annullata: nessun file inviato.');
        return;
      }
    }
  }
  vtCSetStatus('drive', 'Questo dispositivo non offre la condivisione ' +
    'di file (o Drive non è tra le destinazioni): scarico il JSON, poi ' +
    'caricalo a mano su Drive.', 'err');
  vtCDriveDownload(false);
}

/* ---------- azioni QR ---------- */
let vtCQrBuilding = '';
async function vtCEnsureQr(force){
  const fingerprint = vtCQrFingerprint();
  if(!force && vtCUi.qrInfo && vtCUi.qrFingerprint === fingerprint) return;
  if(vtCQrBuilding === fingerprint) return;
  vtCQrBuilding = fingerprint;
  try {
    const c = vtCCurrent();
    let characterLink = '';
    try { characterLink = await vtCBuildCharacterLink(); } catch(e){}
    const choice = vtCQrChooseContent({mode:vtCUi.qrMode,
      characterLink, shortLink:vtCShortLink(),
      text:vtCCharacterSummaryText(c)});
    let qr = null, error = '';
    if(choice.fits){
      try { qr = vtCQrEncode(choice.content); }
      catch(e){ error = String(e && e.message || e); }
    } else {
      error = choice.reason ||
        'Contenuto non disponibile: apri la scheda online per il link, ' +
        'oppure scegli il testo riassuntivo.';
      if(vtCUi.qrMode === 'personaggio' && !characterLink)
        error = 'Link personaggio non generabile da qui (serve la ' +
          'versione online https): scegli Automatico o Testo.';
      if(vtCUi.qrMode === 'breve' && !vtCShortLink())
        error = 'Link breve non disponibile fuori dalla versione ' +
          'online https: scegli Automatico o Testo.';
    }
    vtCUi.qrInfo = {choice, qr, error};
    vtCUi.qrFingerprint = fingerprint;
  } finally {
    if(vtCQrBuilding === fingerprint) vtCQrBuilding = '';
  }
  if(vtCUi.tab === 'qr') vtCMount();
}
async function vtCQrCopy(){
  const info = vtCUi.qrInfo;
  if(!info || !info.choice || !info.choice.content) return;
  try {
    await navigator.clipboard.writeText(info.choice.content);
    vtCSetStatus('qr', 'Contenuto del QR copiato.', 'ok');
  } catch(e){
    vtCSetStatus('qr', 'Copia automatica non riuscita: apri ' +
      '«Contenuto del QR» e copialo a mano.', 'err');
  }
}
function vtCQrDownload(kind){
  const info = vtCUi.qrInfo;
  if(!info || !info.qr) return;
  const c = vtCCurrent();
  const base = 'qr-' + vtCSlug(c && c.name);
  if(kind === 'svg'){
    const ok = vtCDownload(new Blob(
      [vtCQrSvg(info.qr, {label:info.choice.label})],
      {type:'image/svg+xml'}), base + '.svg');
    vtCSetStatus('qr', ok ? 'QR SVG scaricato.' : 'Download non riuscito.',
      ok ? 'ok' : 'err');
    return;
  }
  const canvas = vtCEl('vtC-qr-canvas') || document.createElement('canvas');
  vtCQrDrawCanvas(canvas, info.qr);
  if(canvas.toBlob){
    canvas.toBlob(blob => {
      const ok = blob && vtCDownload(blob, base + '.png');
      vtCSetStatus('qr', ok ? 'QR PNG scaricato.' : 'Download non riuscito.',
        ok ? 'ok' : 'err');
    }, 'image/png');
  } else {
    vtCSetStatus('qr', 'PNG non supportato qui: scarica l’SVG.', 'err');
  }
}

/* ---------- azioni storico ---------- */
function vtCHistorySnapshotNow(){
  let done = false;
  try {
    if(typeof takeSnapshot === 'function'){
      takeSnapshot('Manuale'); done = true; }
  } catch(e){}
  if(!done){
    const st = vtCState();
    if(st){
      st.snapshots = [{at:Date.now(), label:'Manuale',
        active:st.active || 0,
        characters:JSON.parse(JSON.stringify(st.characters || []))},
        ...(Array.isArray(st.snapshots) ? st.snapshots : [])].slice(0, 20);
      done = true;
    }
  }
  if(done) vtCSaveNow();
  vtCUi.snapshotIdx = 0; vtCUi.snapshotCharIdx = null;
  vtCUi.restoreArmed = false;
  vtCMount();
  vtCSetStatus('storico', done ? 'Snapshot creato ora.'
    : 'Snapshot non riuscito.', done ? 'ok' : 'err');
}
function vtCHistoryRestore(){
  const snaps = vtCSnapshotList();
  const snap = snaps[vtCUi.snapshotIdx];
  if(!snap) return;
  if(!vtCUi.restoreArmed){
    vtCUi.restoreArmed = true;
    vtCMount();
    return;
  }
  vtCUi.restoreArmed = false;
  let restored = false;
  try {
    if(typeof restoreSnapshot === 'function'){
      restoreSnapshot(vtCUi.snapshotIdx); restored = true; }
  } catch(e){}
  if(!restored){
    const incoming = vtCSanitizeIncoming({characters:snap.characters,
      active:snap.active, rollLog:[]});
    if(incoming) restored = vtCApplyState(incoming.clean, true) || true;
    vtCClose();
  }
  if(restored) vtCToast('Snapshot ripristinato.');
}

/* ---------- delega eventi (una sola volta) ---------- */
function vtCBindEvents(){
  if(typeof document === 'undefined' || !document.addEventListener) return;
  if(document.documentElement &&
     document.documentElement.dataset.vtcDataBound) return;
  if(document.documentElement)
    document.documentElement.dataset.vtcDataBound = '1';
  document.addEventListener('click', event => {
    const btn = event.target && event.target.closest
      ? event.target.closest('[data-vtc]') : null;
    if(!btn) return;
    const action = btn.dataset.vtc;
    if(action.startsWith('tab:')){
      if(vtCUi.tab === 'cloud') vtCReadCloudFields();
      vtCUi.tab = action.slice(4);
      vtCUi.restoreArmed = false;
      vtCMount();
      return;
    }
    switch(action){
      case 'close': vtCClose(); break;
      case 'cloud-gen-room': {
        const room = vtCRandomCode(4, 4);
        vtCConfig.room = room; vtCSaveConfig();
        const el = vtCEl('vtC-room'); if(el) el.value = room;
        vtCSetStatus('cloud', 'Stanza generata: usala identica sugli ' +
          'altri dispositivi e trattala come segreta.', 'ok');
        break; }
      case 'cloud-gen-pass': {
        vtCUi.passphrase = vtCRandomCode(5, 4);
        const el = vtCEl('vtC-passphrase');
        if(el){ el.value = vtCUi.passphrase; el.type = 'text'; }
        vtCSetStatus('cloud', 'Passphrase generata e mostrata in chiaro ' +
          'una volta: salvala nel tuo gestore password. Non viene ' +
          'conservata qui.', 'ok');
        break; }
      case 'cloud-forget-pass':
        vtCUi.passphrase = '';
        { const el = vtCEl('vtC-passphrase');
          if(el){ el.value = ''; el.type = 'password'; } }
        vtCSetStatus('cloud', 'Passphrase dimenticata da questa sessione.', 'ok');
        break;
      case 'cloud-clear-config':
        vtCConfig = {endpoint:'', room:'', lastSyncAt:0, lastRemoteAt:0};
        vtCSaveConfig(); vtCClearSecrets(); vtCMount();
        vtCSetStatus('cloud', 'Endpoint, stanza e timestamp cancellati ' +
          'da questo browser. Il blob sul tuo server non è stato toccato.', 'ok');
        break;
      case 'cloud-check':
        vtCWithBusy('cloud', vtCCloudCheck); break;
      case 'cloud-push':
        vtCWithBusy('cloud', () => vtCCloudPush(false)); break;
      case 'cloud-push-force':
        vtCWithBusy('cloud', () => vtCCloudPush(true)); break;
      case 'cloud-pull':
        vtCWithBusy('cloud', vtCCloudPullPreview); break;
      case 'cloud-pull-apply': vtCCloudPullApply(); break;
      case 'cloud-pending-cancel':
        vtCUi.pendingPull = null; vtCUi.pendingConflict = null;
        vtCMount();
        vtCSetStatus('cloud', 'Annullato: dati locali e remoti intatti.', 'ok');
        break;
      case 'drive-download': vtCDriveDownload(false); break;
      case 'drive-download-one': vtCDriveDownload(true); break;
      case 'drive-share': vtCWithBusy('drive', vtCDriveShare); break;
      case 'qr-refresh':
        vtCUi.qrInfo = null; vtCUi.qrFingerprint = '';
        vtCMount(); vtCEnsureQr(true);
        break;
      case 'qr-copy': vtCQrCopy(); break;
      case 'qr-png': vtCQrDownload('png'); break;
      case 'qr-svg': vtCQrDownload('svg'); break;
      case 'history-snapshot-now': vtCHistorySnapshotNow(); break;
      case 'history-restore': vtCHistoryRestore(); break;
    }
  });
  document.addEventListener('change', event => {
    const el = event.target;
    if(!el || !el.dataset || !el.dataset.vtcChange) return;
    const kind = el.dataset.vtcChange;
    if(kind === 'qr-mode'){
      vtCUi.qrMode = el.value;
      vtCUi.qrInfo = null; vtCUi.qrFingerprint = '';
      vtCMount(); vtCEnsureQr(true);
    } else if(kind === 'snapshot'){
      vtCUi.snapshotIdx = +el.value || 0;
      vtCUi.snapshotCharIdx = null;
      vtCUi.restoreArmed = false;
      vtCMount();
    } else if(kind === 'snapshot-char'){
      vtCUi.snapshotCharIdx = +el.value || 0;
      vtCUi.restoreArmed = false;
      vtCMount();
    }
  });
}
vtCBindEvents();

/* ---------- autotest puri (vettori noti, nessuna rete/DOM) ---------- */
function vtCSelfTest(){
  const checks = [];
  const check = (name, condition) => {
    checks.push({name, ok:!!condition});
    if(!condition) throw new Error('vtCSelfTest fallito: ' + name);
  };
  /* Capacità byte ECC M da tabella standard */
  const capacities = {1:14, 2:26, 3:42, 4:62, 5:84, 6:106, 7:122,
    8:152, 9:180, 10:213, 11:251, 15:412, 20:666, 25:997, 30:1370,
    31:1452, 34:1722, 35:1809, 40:2331};
  for(const [v, cap] of Object.entries(capacities))
    check('capacità V' + v + '-M=' + cap,
      vtCQrCapacityBytes(+v) === cap);
  check('massimo QR M 2331 byte', vtCQrMaxBytes === 2331);
  /* Vettore dati noto: "HELLO WORLD" byte mode, V1-M */
  const hello = vtCQrDataCodewordsFor(vtCQrUtf8('HELLO WORLD'), 1);
  check('codeword HELLO WORLD V1-M',
    JSON.stringify(hello) === JSON.stringify(
      [0x40,0xB4,0x84,0x54,0xC4,0xC4,0xF2,0x05,
       0x74,0xF5,0x24,0xC4,0x40,0xEC,0x11,0xEC]));
  /* Bit di formato/versione noti */
  check('formato M maschera 0',
    vtCQrFormatBits(0) === 0b101010000010010);
  check('versione 7 info', vtCQrVersionBits(7) === 0x07C94);
  check('versione 40 info', vtCQrVersionBits(40) === 0x28C69);
  /* Posizioni allineamento note */
  check('allineamento V2',
    JSON.stringify(vtCQrAlignmentPositions(2)) === '[6,18]');
  check('allineamento V7',
    JSON.stringify(vtCQrAlignmentPositions(7)) === '[6,22,38]');
  check('allineamento V40',
    JSON.stringify(vtCQrAlignmentPositions(40)) ===
      '[6,30,58,86,114,142,170]');
  /* Reed-Solomon: sindrome nulla su dati deterministici */
  const divisor = vtCQrRsDivisor(10);
  const sample = [0x40,0xB4,0x84,0x54,0xC4,0xC4,0xF2,0x05,0x74,0xF5,
    0x24,0xC4,0x40,0xEC,0x11,0xEC];
  const ecc = vtCQrRsRemainder(sample, divisor);
  check('RS sindrome nulla',
    vtCQrRsRemainder(sample.concat(ecc), divisor).every(x => x === 0));
  /* Struttura matrice V1 e scelta versione automatica */
  const qr1 = vtCQrEncode('HELLO WORLD');
  check('HELLO WORLD versione 1, 21 moduli',
    qr1.version === 1 && qr1.size === 21);
  check('finder alto-sinistra',
    qr1.modules[0][0] === 1 && qr1.modules[0][6] === 1 &&
    qr1.modules[1][1] === 0 && qr1.modules[3][3] === 1);
  check('modulo scuro V1', qr1.modules[13][8] === 1);
  check('timing', qr1.modules[6][8] === 1 && qr1.modules[6][9] === 0);
  check('UTF-8 conta byte', vtCQrUtf8('é').length === 2);
  check('versione automatica al limite',
    vtCQrEncode('a'.repeat(14)).version === 1 &&
    vtCQrEncode('a'.repeat(15)).version === 2 &&
    vtCQrEncode('a'.repeat(213)).version === 10 &&
    vtCQrEncode('a'.repeat(214)).version === 11);
  let tooLong = false;
  try { vtCQrEncode('a'.repeat(2332)); }
  catch(e){ tooLong = e.code === 'vtC-qr-too-long'; }
  check('oltre 2331 byte rifiutato', tooLong);
  const qr40 = vtCQrEncode('a'.repeat(2331));
  check('2331 byte in versione 40', qr40.version === 40 && qr40.size === 177);
  check('SVG con quiet zone',
    vtCQrSvg(qr1).includes('viewBox="0 0 29 29"'));
  /* Ripiego contenuto QR */
  const fallback = vtCQrChooseContent({mode:'auto',
    characterLink:'x'.repeat(3000), shortLink:'https://example.invalid/scheda',
    text:'Mira'});
  check('ripiego QR su link breve',
    fallback.kind === 'breve' && fallback.fits && !!fallback.reason);
  /* Conflitto cloud */
  check('conflitto: stanza vuota',
    vtCConflictDecision({remoteAt:0}).action === 'push');
  check('conflitto: remoto nuovo, locale fermo',
    vtCConflictDecision({remoteAt:200, lastRemoteAt:100,
      localSavedAt:50, lastSyncAt:100}).action === 'pull-first');
  check('conflitto: entrambi cambiati',
    vtCConflictDecision({remoteAt:200, lastRemoteAt:100,
      localSavedAt:150, lastSyncAt:100}).action === 'conflict');
  check('conflitto: remoto invariato',
    vtCConflictDecision({remoteAt:100, lastRemoteAt:100,
      localSavedAt:150, lastSyncAt:100}).action === 'push');
  /* Validazioni */
  check('endpoint http non locale rifiutato',
    !vtCValidateEndpoint('http://example.invalid/api').ok);
  check('endpoint https accettato',
    vtCValidateEndpoint('https://example.invalid/api').ok);
  check('stanza con spazi rifiutata', !vtCValidateRoom('a b').ok);
  check('passphrase corta rifiutata', !vtCValidatePassphrase('corta').ok);
  /* Diff storico */
  const before = {name:'Mira', level:1, hpCurrent:9, hpMax:12,
    scores:[10,16,14,11,14,12], saveProf:[0,1],
    skillProf:['Percezione'], skillExpertise:[], conditions:[],
    slotsTotal:[2,0,0,0,0,0,0,0,0], slotsSpent:[0,0,0,0,0,0,0,0,0],
    coins:[0,0,0,15,0], weapons:[{name:'Arco',bonus:'+5',damage:'1d8'}],
    spellRows:[{level:0,name:'Guida'}], portrait:'data:image/png;base64,x',
    story:'Prima.'};
  const after = JSON.parse(JSON.stringify(before));
  after.level = 2; after.hpCurrent = 12; after.scores[1] = 17;
  after.conditions = ['Avvelenato']; after.slotsSpent[0] = 1;
  after.coins[3] = 20; after.story = 'Dopo.';
  const diff = vtCDiffCharacters(before, after);
  const labels = diff.map(d => d.label);
  check('diff trova livello/PF/condizioni/slot/monete',
    ['Livello','PF correnti','Condizioni aggiunte',
     'Slot 1° livello (spesi/totali)','Monete di oro']
      .every(l => labels.includes(l)));
  check('diff non mostra il ritratto',
    !JSON.stringify(diff).includes('base64'));
  check('diff identico vuoto',
    vtCDiffCharacters(before, JSON.parse(JSON.stringify(before))).length === 0);
  /* Config difensiva: niente passphrase persistita */
  const cfg = vtCSanitizeConfig({endpoint:' https://x.invalid/a ',
    room:' stanza-1 ', passphrase:'segreta', lastSyncAt:'5'});
  check('config sanitizzata senza passphrase',
    cfg.endpoint === 'https://x.invalid/a' && cfg.room === 'stanza-1' &&
    !('passphrase' in cfg) && cfg.lastSyncAt === 5);
  return {ok:true, checks:checks.length,
    names:checks.map(c => c.name)};
}
async function vtCSelfTestCrypto(){
  const env = await vtCEncryptText('{"personaggi":[]}',
    'passphrase-di-prova-lunga', 'stanza-prova', 123456789);
  const plain = await vtCDecryptText(env,
    'passphrase-di-prova-lunga', 'stanza-prova');
  if(plain !== '{"personaggi":[]}')
    throw new Error('vtCSelfTestCrypto: andata/ritorno fallito');
  let rejected = false;
  try {
    await vtCDecryptText(env, 'passphrase-sbagliata-lunga', 'stanza-prova');
  } catch(e){ rejected = true; }
  if(!rejected)
    throw new Error('vtCSelfTestCrypto: passphrase errata accettata');
  let wrongRoom = false;
  try {
    await vtCDecryptText(env, 'passphrase-di-prova-lunga', 'altra-stanza');
  } catch(e){ wrongRoom = true; }
  if(!wrongRoom)
    throw new Error('vtCSelfTestCrypto: stanza errata accettata');
  return {ok:true, checks:3};
}

/* ---------- export ---------- */
const vtCDataApi = {vtCOpen, vtCClose, vtCSelfTest, vtCSelfTestCrypto,
  vtCQrEncode, vtCQrSvg, vtCQrCapacityBytes, vtCQrMaxBytes,
  vtCQrDataCodewordsFor, vtCQrFormatBits, vtCQrVersionBits,
  vtCQrAlignmentPositions, vtCQrRsDivisor, vtCQrRsRemainder,
  vtCQrChooseContent, vtCConflictDecision, vtCValidateEndpoint,
  vtCValidateRoom, vtCValidatePassphrase, vtCEncryptText,
  vtCDecryptText, vtCDiffCharacters, vtCBuildExport,
  vtCCharacterSummaryText};
if(typeof window !== 'undefined'){
  window.vtCOpen = vtCOpen;
  window.vtCClose = vtCClose;
  window.vtCData = vtCDataApi;
}
if(typeof module !== 'undefined' && module.exports)
  module.exports = vtCDataApi;
})();


/* ============================================================
   Giro 15 — le 15 proposte approvate da Luca (2026-12-23).
   Modulo finale autonomo: usa i globali esistenti, non tocca
   identità scheda, finestrelle, slider, dadi o fluidità.
   Persistenza: state.extrasVaiTuttoB.giro15 (globale) +
   character.vaiTuttoB.giro15 (per personaggio), già sanificati
   e inclusi in backup/sync dai contenitori esistenti.
   ============================================================ */
(function(){
'use strict';
function g15Settings(){
  if(!state.extrasVaiTuttoB||typeof state.extrasVaiTuttoB!=='object')state.extrasVaiTuttoB={};
  const b=state.extrasVaiTuttoB;
  if(!b.giro15||typeof b.giro15!=='object')b.giro15={};
  const s=b.giro15;
  if(![0.9,1,1.15,1.3].includes(s.textScale))s.textScale=1;
  if(!(s.timerMin>=1&&s.timerMin<=30))s.timerMin=2;
  s.timerOn=s.timerOn!==false;
  return s;
}
function g15Char(ch){
  const c=ch||C();
  if(!c.vaiTuttoB||typeof c.vaiTuttoB!=='object')c.vaiTuttoB={};
  if(!c.vaiTuttoB.giro15||typeof c.vaiTuttoB.giro15!=='object')c.vaiTuttoB.giro15={};
  const g=c.vaiTuttoB.giro15;
  if(typeof g.armor!=='string')g.armor='';
  if(!Array.isArray(g.images))g.images=[];
  g.images=g.images.filter(i=>i&&typeof i.src==='string'&&i.src.startsWith('data:image/'))
    .slice(0,12).map(i=>({src:i.src.slice(0,260000),
      caption:String(i.caption||'').slice(0,160),at:+i.at||0}));
  return g;
}
const g15Info=t=>`<p class="small">${t}</p>`;
const g15Row=(act,label,arg)=>`<button class="ghost" data-g15="${act}"${arg!=null?` data-arg="${esc(arg)}"`:''}>${label}</button>`;

/* ---------- 5. Condizioni: effetti veri sui tiri ---------- */
const G15_COND={
 'Accecato':{adv:-1,kinds:['attack','check'],note:'prove che richiedono la vista e attacchi con svantaggio'},
 'Affascinato':{adv:-1,kinds:['check'],note:'prove sociali verso chi ti ha affascinato con svantaggio'},
 'Avvelenato':{adv:-1,kinds:['attack','check'],note:'attacchi e prove con svantaggio'},
 'Inabile':{block:true,note:'niente azioni, azioni bonus o reazioni'},
 'Paralizzato':{block:true,note:'inabile; fallisci automaticamente TS Forza e Destrezza'},
 'Pietrificato':{block:true,note:'inabile; resistenza a tutti i danni'},
 'Privo di sensi':{block:true,note:'inabile e prono'},
 'Prono':{adv:-1,kinds:['attack'],note:'attacchi con svantaggio; movimento a strisciare costa doppio'},
 'Spaventato':{adv:-1,kinds:['attack','check'],note:'attacchi e prove con svantaggio finché la fonte è in vista'},
 'Stordito':{block:true,note:'inabile; fallisci automaticamente TS Forza e Destrezza'},
 'Trattenuto':{adv:-1,kinds:['attack'],note:'attacchi con svantaggio, velocità 0, TS Destrezza con svantaggio'}
};
function g15CondEffects(c){
  return (c.conditions||[]).filter(n=>G15_COND[n])
    .map(n=>({name:n,...G15_COND[n]}));
}
function g15EffectiveSpeed(c){
  const base=parseFloat(String(c.speed||'').replace(',','.'))||0;
  const names=c.conditions||[];
  if(names.includes('Trattenuto')||names.includes('Paralizzato')
     ||names.includes('Pietrificato'))return {base,eff:0,why:'velocità 0 per la condizione'};
  let eff=base,why='';
  if(c.exhaustion) {eff=Math.max(0,eff-1.5*c.exhaustion);why='esaurimento −'+(1.5*c.exhaustion)+' m';}
  if(names.includes('Prono'))why=(why?why+'; ':'')+'prono: strisciare costa il doppio';
  return {base,eff,why};
}
/* Intercetta in capture, prima del gestore esistente: combina
   vantaggio/svantaggio scelto con quello delle condizioni.
   Vantaggio+svantaggio si annullano (regola 2024). */
document.addEventListener('click',e=>{
  const btn=e.target.closest&&e.target.closest('[data-action="roll"],[data-action="macro-attack"]');
  if(!btn||btn.dataset.g15done)return;
  const c=C(); if(!c)return;
  const isAttack=btn.dataset.action==='macro-attack'
    ||/attacco|colpire/i.test(btn.dataset.label||'');
  const kind=isAttack?'attack':'check';
  const effs=g15CondEffects(c);
  const block=effs.find(x=>x.block);
  if(block&&isAttack){
    showToast(block.name+': '+block.note+'. Tiro bloccato — se il master decide diversamente, rimuovi la condizione.');
    e.preventDefault(); e.stopPropagation(); return;
  }
  const dis=effs.filter(x=>x.adv===-1&&x.kinds&&x.kinds.includes(kind));
  if(!dis.length)return;
  const chosen=parseInt(btn.dataset.adv||'0')||0;
  const combined=chosen>0?0:-1;
  btn.dataset.adv=String(combined);
  btn.dataset.g15done='1';
  showToast(dis.map(x=>x.name).join(', ')+': '
    +(chosen>0?'vantaggio e svantaggio si annullano, tiro normale.'
              :'svantaggio applicato al tiro.'));
},true);

/* ---------- 4. Inventario: armatura e scudo -> CA ---------- */
const G15_ARMORS=[
 ['Nessuna armatura',10,null],['Armatura imbottita',11,null],
 ['Armatura di cuoio',11,null],['Cuoio borchiato',12,null],
 ['Armatura di pelle',12,2],['Cotta di maglia (camicia)',13,2],
 ['Armatura a scaglie',14,2],['Corazza',14,2],['Mezza armatura',15,2],
 ['Cotta di anelli',14,0],['Cotta di maglia',16,0],
 ['Armatura a strisce',17,0],['Armatura completa',18,0]];
function g15ArmorCa(c,name){
  const a=G15_ARMORS.find(x=>x[0]===name)||G15_ARMORS[0];
  const dex=mod(c.scores[1]);
  const dexPart=a[2]==null?dex:Math.min(dex,a[2]);
  return a[1]+dexPart+(c.shield?2:0);
}

/* ---------- 1. Ricerca globale ---------- */
async function g15GlobalSearch(q){
  const query=norm(q||'').trim();
  const words=query.split(/\s+/).filter(Boolean);
  const hit=t=>!words.length||words.every(w=>norm(t).includes(w));
  const out=[];
  voiceIndex().forEach(x=>{ if(hit(x.h.label+' '+x.q))
    out.push({kind:'Voce scheda',label:x.h.label,sub:'Pagina '+x.h.page,
      act:'voice',arg:x.h.id,page:x.h.page}); });
  (state.homebrew||[]).forEach(i=>{ if(hit(i.name+' '+i.sub+' '+i.desc))
    out.push({kind:'Homebrew',label:i.name,sub:i.sub||'',act:'comp',arg:'Homebrew/'+i.id}); });
  const c=C();
  String(c.sessionNotes||'').split('\n').filter(Boolean).forEach((line,i)=>{
    if(hit(line))out.push({kind:'Nota di sessione',label:line.slice(0,90),
      sub:c.name||'',act:'notes',arg:String(i)}); });
  if(words.length){
    try{
      const items=await loadCompendio();
      items.filter(i=>i.cat!=='Homebrew'&&words.every(w=>i._hay.includes(w)))
        .slice(0,40).forEach(i=>out.push({kind:i.cat,label:i.name,
          sub:i.sub||'',act:'comp',arg:i._key}));
    }catch(e){/* compendio offline non ancora in cache: voci e note restano */}
  }
  return out.slice(0,80);
}
function g15ShowSearch(){
  showDialog('<h2>Ricerca globale</h2>'
    +'<input type="search" id="g15-search" inputmode="search" autocomplete="off" '
    +'placeholder="Voce, incantesimo, homebrew, nota…" aria-label="Ricerca globale">'
    +'<div id="g15-results"><p class="small">Cerca in voci della scheda, '
    +'compendio, homebrew e note di sessione.</p></div>'
    +'<div class="row"><button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
  const input=$('g15-search'); if(!input)return;
  let seq=0;
  input.oninput=async()=>{
    const my=++seq, box=$('g15-results'); if(!box)return;
    const res=await g15GlobalSearch(input.value);
    if(my!==seq||!$('g15-results'))return;
    $('g15-results').innerHTML=res.length
      ? `<div class="search-count">${res.length} risultati</div>`+res.map(r=>
        `<button class="ghost voice-result" data-g15="search-go" data-act="${r.act}" `
        +`data-arg="${esc(r.arg)}" data-page="${r.page||''}">`
        +`<span>${esc(r.label)}</span><small>${esc(r.kind)}${r.sub?' · '+esc(r.sub):''}</small></button>`).join('')
      : '<p role="status">Nessun risultato.</p>';
  };
  input.focus({preventScroll:true});
}

/* ---------- Hub Giro 15 + 7. Strumenti riordinati ---------- */
const G15_INDEX=[
 ['search','Ricerca globale','cerca voce incantesimo homebrew note'],
 ['rest','Riposo guidato','riposo breve lungo dadi vita slot preparati'],
 ['level','Salita di livello guidata','livello pe esperienza pf competenza'],
 ['armor','Armatura e CA','inventario armatura scudo classe armatura equipaggia'],
 ['conditions','Condizioni: effetti sui tiri','condizioni vantaggio svantaggio velocità'],
 ['damage','Subisci danni e concentrazione','danni concentrazione tiro salvezza costituzione'],
 ['timer','Timer del turno','timer turno tempo promemoria'],
 ['images','Immagini di sessione','immagini mappa foto note sessione'],
 ['print','Stampa pulita','stampa pdf foglio'],
 ['text','Dimensione del testo','testo grande accessibilità caratteri'],
 ['onboarding','Guida rapida','guida onboarding aiuto prima apertura'],
 ['single','Personaggio singolo: export/import','export import singolo personaggio file'],
 ['tools-search','Cerca nelle impostazioni','impostazioni strumenti ricerca'],
 ['cache','Cache e avvio','cache offline avvio velocità aggiornamento']];
function g15ShowHub(filter){
  const q=norm(filter||'');
  const items=G15_INDEX.filter(x=>!q||norm(x[1]+' '+x[2]).includes(q));
  showDialog('<h2>Al tavolo e impostazioni</h2>'
    +'<input type="search" id="g15-tools-search" inputmode="search" autocomplete="off" '
    +'placeholder="Cerca un’impostazione o uno strumento…" aria-label="Cerca nelle impostazioni" '
    +'value="'+esc(filter||'')+'">'
    +'<div class="g15-grid">'
    +(items.length?items.map(x=>g15Row(x[0],esc(x[1]))).join('')
      :'<p class="small">Nessuno strumento trovato.</p>')
    +'</div>'
    +'<div class="row"><button class="ghost" data-tools="vt-a">Tavolo e interfaccia</button>'
    +'<button class="ghost" data-tools="vt-b">Penna, dadi e compendio</button>'
    +'<button class="ghost" data-tools="vt-c">Cloud, Drive, QR e storico</button></div>'
    +'<div class="row"><button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
  const input=$('g15-tools-search');
  if(input){ input.oninput=()=>{
      const v=input.value, pos=input.selectionStart;
      g15ShowHub(v);
      const n=$('g15-tools-search');
      if(n){n.focus({preventScroll:true});
        try{n.setSelectionRange(pos,pos);}catch(e){}}
    };
    if(filter)input.focus({preventScroll:true}); }
}

/* ---------- 2. Riposo guidato ---------- */
function g15ShowRest(kind){
  const c=C();
  if(kind==='breve'){
    showDialog('<h2>Riposo breve guidato</h2>'
      +g15Info('Almeno 1 ora di attività leggera. Spendi i Dadi Vita uno alla volta: '
        +'ognuno cura 1d'+c.hitDie+' '+signed(mod(c.scores[2]))+' (Costituzione). '
        +'PF attuali: <strong>'+c.hpCurrent+'/'+c.hpMax+'</strong> · Dadi Vita rimasti: '
        +'<strong>'+(c.hitDiceMax-c.hitDiceSpent)+'/'+c.hitDiceMax+'</strong>.')
      +'<div class="row"><button class="act" data-g15="rest-hit-die" '
      +(c.hitDiceSpent>=c.hitDiceMax||c.hpCurrent>=c.hpMax?'disabled':'')
      +'>Spendi un Dado Vita</button>'
      +'<button class="ghost" data-g15="rest-short-done">Fine riposo breve</button></div>'
      +g15Info('Privilegi e risorse con ricarica a riposo breve vengono recuperati '
        +'alla fine del riposo; il master può sempre correggere a mano.')
      +'<div class="row"><button class="ghost" data-g15="rest">← Riposi</button>'
      +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
    return;
  }
  if(kind==='lungo'){
    showDialog('<h2>Riposo lungo guidato</h2>'
      +g15Info('Almeno 8 ore. Al risveglio: PF al massimo, PF temporanei azzerati, '
        +'slot recuperati, metà dei Dadi Vita recuperati, esaurimento −1, '
        +'concentrazione terminata, risorse a ricarica lunga recuperate.')
      +g15Info('Dopo il riposo potrai scegliere gli incantesimi preparati del giorno.')
      +'<div class="row"><button class="act" data-g15="rest-long-do">Dormi e applica tutto</button></div>'
      +'<div class="row"><button class="ghost" data-g15="rest">← Riposi</button>'
      +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
    return;
  }
  showDialog('<h2>Riposo guidato</h2>'
    +'<div class="g15-grid">'
    +g15Row('rest-breve','Riposo breve (Dadi Vita)')
    +g15Row('rest-lungo','Riposo lungo completo')
    +'</div>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}
function g15PreparedPicker(){
  const c=C();
  const rows=c.spellRows.map((r,i)=>({r,i})).filter(x=>x.r.name);
  showDialog('<h2>Incantesimi preparati di oggi</h2>'
    +(rows.length?g15Info('Tocca per segnare cosa prepari oggi. È un promemoria: '
        +'nessun blocco rigido, decide il master.')
      +rows.map(x=>'<div class="row"><span class="grow">'+esc(x.r.name)
        +' <small>'+(x.r.level===0?'trucchetto':'livello '+x.r.level)+'</small></span>'
        +'<button class="ghost" data-g15="prep-toggle" data-arg="'+x.i+'" aria-pressed="'
        +!/non preparato/i.test(x.r.notes||'')+'">'
        +(/non preparato/i.test(x.r.notes||'')?'Non preparato ◇':'Preparato ◆')
        +'</button></div>').join('')
      :g15Info('Nessun incantesimo sulla scheda: aggiungili dal Compendio o da Pagina 2.'))
    +'<div class="row"><button class="act" onclick="closeDialog(false)">Fatto</button></div>');
}

/* ---------- 3. Salita di livello guidata ---------- */
function g15ShowLevel(){
  const c=C();
  if(c.level>=20){
    showDialog('<h2>Salita di livello</h2>'+g15Info('Sei già al 20° livello.')
      +'<div class="row"><button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
    return;
  }
  const target=c.level+1, pv=levelPreview(c,target);
  const ready=levelForXp(c.xp||0);
  showDialog('<h2>Salita al '+target+'° livello</h2>'
    +(ready>target?g15Info('Con i tuoi PE ('+(c.xp||0)+') potresti salire fino al '
        +ready+'°: qui facciamo un livello alla volta, con calma.'):'')
    +g15Info('PF massimi: <strong>'+c.hpMax+' → '+(c.hpMax+pv.hpGain)+'</strong> '
      +'(valore fisso del Dado Vita; se tiri il dado col master, correggi dopo). '
      +'Bonus di competenza: <strong>'+signed(c.profBonus)+' → '+signed(pv.profAfter)+'</strong>. '
      +'Dadi Vita massimi: <strong>'+c.hitDiceMax+' → '+pv.hitDiceAfter+'</strong>.')
    +'<h3>Da ricordare col master</h3>'
    +'<ul class="g15-check"><li>Nuovi privilegi di classe o sottoclasse</li>'
    +'<li>Slot incantesimo e incantesimi preparati</li>'
    +'<li>Aumento di caratteristica o talento, se previsto</li>'
    +'<li>Nuove competenze, maestrie o opzioni di classe</li></ul>'
    +'<div class="row"><button class="act" data-g15="level-do">Conferma salita al '
    +target+'°</button></div>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}

/* ---------- 4/5/6 pannelli ---------- */
function g15ShowArmor(){
  const c=C(), g=g15Char(c);
  showDialog('<h2>Armatura, scudo e CA</h2>'
    +g15Info('CA attuale: <strong>'+c.armorClass+'</strong>'
      +(c.shield?' (scudo impugnato, +2 incluso)':'')
      +'. Equipaggiando un’armatura la CA si ricalcola da sola; '
      +'puoi sempre correggerla a mano dalla casella CA.')
    +'<div class="g15-grid">'
    +G15_ARMORS.map(a=>'<button class="ghost'+(g.armor===a[0]?' g15-on':'')
      +'" data-g15="armor-equip" data-arg="'+esc(a[0])+'" aria-pressed="'
      +(g.armor===a[0])+'">'+esc(a[0])+' · CA '+g15ArmorCa(c,a[0])+'</button>').join('')
    +'</div>'
    +'<div class="row"><span class="grow">Scudo</span>'
    +'<button class="ghost" data-g15="shield-toggle" aria-pressed="'+!!c.shield+'">'
    +(c.shield?'Impugnato ◆':'Non impugnato ◇')+'</button></div>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}
function g15ShowConditions(){
  const c=C(), effs=g15CondEffects(c), sp=g15EffectiveSpeed(c);
  showDialog('<h2>Condizioni: effetti sui tiri</h2>'
    +(effs.length?effs.map(x=>'<div class="row"><strong class="grow">'+esc(x.name)
        +'</strong><span>'+esc(x.note)+'</span></div>').join('')
        +g15Info('Gli svantaggi vengono applicati automaticamente ai tiri dalla scheda '
          +'(vantaggio + svantaggio si annullano). Velocità: '+sp.base+' m'
          +(sp.eff!==sp.base?' → <strong>'+sp.eff+' m</strong>':'')
          +(sp.why?' ('+esc(sp.why)+')':'')+'.')
      :g15Info('Nessuna condizione attiva. Le condizioni si accendono dalla casella PF; '
        +'da lì gli effetti su tiri e velocità valgono da soli.'))
    +'<div class="row"><button class="ghost" data-g15="open-pf">Apri PF e condizioni</button></div>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}
function g15ShowDamage(){
  const c=C();
  showDialog('<h2>Subisci danni</h2>'
    +g15Info('PF '+c.hpCurrent+'/'+c.hpMax
      +(c.hpTemp?' · temporanei '+c.hpTemp:'')
      +(c.concentration?' · concentrazione su <strong>'+esc(c.concentration)+'</strong>':'')
      +'. I PF temporanei assorbono per primi.')
    +'<div class="row"><input type="number" inputmode="numeric" id="g15-dmg" '
    +'min="0" max="9999" placeholder="Danni subiti" aria-label="Danni subiti" style="flex:1">'
    +'<button class="act" data-g15="damage-do">Applica danni</button></div>'
    +'<div id="g15-dmg-out"></div>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}

/* ---------- 9. Timer del turno ---------- */
let g15Timer={left:0,int:null,running:false};
function g15TimerPill(){
  let el=$('g15-timer-pill');
  if(!el){
    el=document.createElement('button');
    el.id='g15-timer-pill'; el.type='button';
    el.setAttribute('aria-label','Timer del turno: tocca per gestire');
    el.onclick=()=>g15ShowTimer();
    document.body.appendChild(el);
  }
  const s=g15Settings();
  if(!s.timerOn||(!g15Timer.running&&g15Timer.left<=0)){el.hidden=true;return el;}
  el.hidden=false;
  const m=Math.floor(g15Timer.left/60), sec=g15Timer.left%60;
  el.textContent='⏱ '+m+':'+String(sec).padStart(2,'0');
  el.classList.toggle('g15-timer-low',g15Timer.left<=15&&g15Timer.running);
  return el;
}
function g15TimerStop(){ if(g15Timer.int)clearInterval(g15Timer.int);
  g15Timer.int=null; g15Timer.running=false; }
function g15TimerStart(){
  const s=g15Settings(); if(!s.timerOn)return;
  if(g15Timer.left<=0)g15Timer.left=s.timerMin*60;
  g15TimerStop(); g15Timer.running=true;
  g15Timer.int=setInterval(()=>{
    g15Timer.left--;
    if(g15Timer.left<=0){
      g15Timer.left=0; g15TimerStop();
      if(typeof buzz==='function')buzz([120,60,120,60,200]);
      showToast('Tempo del turno finito.');
      announce('Tempo del turno finito.');
    }
    g15TimerPill();
  },1000);
  g15TimerPill();
}
function g15ShowTimer(){
  const s=g15Settings();
  showDialog('<h2>Timer del turno</h2>'
    +'<div class="row"><span class="grow">Timer attivo</span>'
    +'<button class="ghost" data-g15="timer-toggle" aria-pressed="'+s.timerOn+'">'
    +(s.timerOn?'Attivo ◆':'Spento ◇')+'</button></div>'
    +'<div class="row"><span class="grow">Durata</span>'
    +[1,2,3,5].map(n=>'<button class="ghost'+(s.timerMin===n?' g15-on':'')
      +'" data-g15="timer-min" data-arg="'+n+'" aria-pressed="'+(s.timerMin===n)
      +'">'+n+' min</button>').join('')+'</div>'
    +'<div class="row"><button class="act" data-g15="timer-start">'
    +(g15Timer.running?'Riavvia':'Avvia')+'</button>'
    +'<button class="ghost" data-g15="timer-pause">Pausa</button>'
    +'<button class="ghost" data-g15="timer-reset">Azzera</button></div>'
    +g15Info('Promemoria gentile: a fine tempo vibra e avvisa, senza bloccare nulla.')
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}

/* ---------- 10. Immagini di sessione ---------- */
function g15ShowImages(){
  const c=C(), g=g15Char(c);
  showDialog('<h2>Immagini di sessione</h2>'
    +g15Info('Mappe e foto salvate con '+(esc(c.name||'questo personaggio'))
      +' (ridimensionate sul dispositivo, massimo 12).')
    +'<div class="row"><label class="ghost file-label">Aggiungi immagine'
    +'<input type="file" id="g15-img-file" accept="image/*" multiple hidden></label></div>'
    +(g.images.length?g.images.map((im,i)=>
      '<figure class="g15-fig"><img src="'+im.src+'" alt="'
      +esc(im.caption||'Immagine di sessione')+'">'
      +'<figcaption><input type="text" data-g15-cap="'+i+'" value="'
      +esc(im.caption)+'" placeholder="Didascalia…" aria-label="Didascalia immagine">'
      +'<button class="link" data-g15="img-del" data-arg="'+i+'">Elimina</button>'
      +'</figcaption></figure>').join('')
      :g15Info('Nessuna immagine ancora.'))
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
  const f=$('g15-img-file');
  if(f)f.onchange=()=>g15AddImages([...f.files]);
  document.querySelectorAll('[data-g15-cap]').forEach(inp=>{
    inp.onchange=()=>{ const g2=g15Char(C());
      if(g2.images[+inp.dataset.g15Cap]){
        g2.images[+inp.dataset.g15Cap].caption=inp.value.slice(0,160);
        save(true); announce('Didascalia salvata'); } };
  });
}
function g15AddImages(files){
  files.slice(0,12).forEach(file=>{
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{
      URL.revokeObjectURL(url);
      const max=1100, k=Math.min(1,max/Math.max(img.width,img.height));
      const cv=document.createElement('canvas');
      cv.width=Math.max(1,Math.round(img.width*k));
      cv.height=Math.max(1,Math.round(img.height*k));
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      let src=cv.toDataURL('image/jpeg',0.78);
      if(src.length>260000)src=cv.toDataURL('image/jpeg',0.55);
      const g=g15Char(C());
      g.images=[{src,caption:file.name.replace(/\.[^.]+$/,'').slice(0,160),
        at:Date.now()},...g.images].slice(0,12);
      save(true); g15ShowImages(); announce('Immagine di sessione salvata');
    };
    img.onerror=()=>{URL.revokeObjectURL(url);
      announce('Immagine non leggibile su questo dispositivo.');};
    img.src=url;
  });
}

/* ---------- 11. Stampa pulita ---------- */
function g15Print(){
  const c=C();
  let el=$('g15-print');
  if(!el){ el=document.createElement('section'); el.id='g15-print';
    document.body.appendChild(el); }
  const line=(k,v)=>v?'<tr><th>'+esc(k)+'</th><td>'+esc(v)+'</td></tr>':'';
  el.innerHTML='<h1>'+esc(c.name||'Senza nome')+'</h1>'
    +'<p>'+esc([c.species,c.clazz,c.subclass].filter(Boolean).join(' · '))
    +' · Livello '+c.level+' · Background '+esc(c.background||'—')+'</p>'
    +'<table>'
    +line('Classe Armatura',String(c.armorClass)+(c.shield?' (scudo)':''))
    +line('Punti Ferita',c.hpCurrent+'/'+c.hpMax+(c.hpTemp?' · temporanei '+c.hpTemp:''))
    +line('Iniziativa',signed(D.initiative(c)))
    +line('Velocità',c.speed)+line('Taglia',c.size)
    +line('Bonus di competenza',signed(c.profBonus))
    +line('Percezione passiva',String(D.passive(c)))
    +line('Caratteristiche',ABILITIES.map((a,i)=>a+' '+c.scores[i]
      +' ('+signed(mod(c.scores[i]))+')').join(' · '))
    +line('Condizioni',(c.conditions||[]).join(', '))
    +line('Concentrazione',c.concentration)
    +line('Armi',c.weapons.filter(w=>w.name)
      .map(w=>[w.name,w.bonus,w.damage,w.notes].filter(Boolean).join(' · ')).join('\n'))
    +line('Privilegi di classe',c.classFeatures)
    +line('Tratti della specie',c.speciesTraits)
    +line('Talenti',c.feats)
    +line('Incantesimi',c.spellRows.filter(r=>r.name)
      .map(r=>(r.level===0?'Trucchetto':r.level+'°')+' '+r.name).join('\n'))
    +line('Equipaggiamento',c.equipment)
    +line('Lingue',c.languages)+line('Allineamento',c.alignment)
    +line('Aspetto',c.appearance)+line('Storia',c.story)
    +line('Note di sessione',c.sessionNotes)
    +'</table>';
  window.print();
}

/* ---------- 12. Testo grande ---------- */
function g15ApplyTextScale(){
  const s=g15Settings();
  document.documentElement.style.setProperty('--g15-text',String(s.textScale));
  document.body.classList.toggle('g15-bigtext',s.textScale>1);
}
function g15ShowText(){
  const s=g15Settings();
  showDialog('<h2>Dimensione del testo</h2>'
    +g15Info('Ingrandisce finestrelle, pannelli e compendio. '
      +'La scheda stampata resta identica.')
    +'<div class="row">'
    +[[0.9,'Piccolo'],[1,'Normale'],[1.15,'Grande'],[1.3,'Molto grande']]
      .map(x=>'<button class="ghost'+(s.textScale===x[0]?' g15-on':'')
        +'" data-g15="text-scale" data-arg="'+x[0]+'" aria-pressed="'
        +(s.textScale===x[0])+'">'+x[1]+'</button>').join('')
    +'</div><p class="g15-sample">Esempio: Furtività +7, CD 15, 1d8+3 perforanti.</p>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}

/* ---------- 8. Onboarding ---------- */
const G15_ONBOARD=[
 ['Tocca una casella','Ogni voce della scheda si stacca dal foglio e si ingrandisce con azioni, tiri e spiegazioni.'],
 ['Scrivi con la penna','Con lo slider su Penna scrivi direttamente sulla scheda: il testo riconosciuto va dove hai iniziato a scrivere. Con Gomma cancelli le singole lettere.'],
 ['Dadi sul tavolo','Dal dock, Dadi fa cadere i dadi 3D sulla scheda. Con un flick del dito li lanci tu.'],
 ['Compendio e Strumenti','Il Compendio ha 1.156 voci con Aggiungi alla scheda. In Strumenti trovi riposo guidato, timer, immagini e tutto il resto.']];
function g15ShowOnboarding(step){
  const i=Math.max(0,Math.min(G15_ONBOARD.length-1,step||0));
  const last=i===G15_ONBOARD.length-1;
  showDialog('<h2>'+esc(G15_ONBOARD[i][0])+'</h2>'
    +'<p>'+esc(G15_ONBOARD[i][1])+'</p>'
    +'<p class="small">Passo '+(i+1)+' di '+G15_ONBOARD.length+'</p>'
    +'<div class="row">'
    +(i>0?'<button class="ghost" data-g15="onboard" data-arg="'+(i-1)+'">← Indietro</button>':'')
    +(last?'<button class="act" data-g15="onboard-done">Inizia a giocare</button>'
          :'<button class="act" data-g15="onboard" data-arg="'+(i+1)+'">Avanti →</button>')
    +'<button class="link" data-g15="onboard-done">Salta la guida</button></div>');
}

/* ---------- 15. Singolo personaggio export/import ---------- */
function g15ExportSingle(){
  const c=C();
  const payload={type:'scheda-dnd-personaggio',version:1,
    exportedAt:new Date().toISOString(),character:c};
  const blob=new Blob([JSON.stringify(payload,null,2)],
    {type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='personaggio-'+norm(c.name||'senza-nome').replace(/[^a-z0-9]+/g,'-')
    .replace(/^-|-$/g,'')+'.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  announce('Personaggio esportato: '+(c.name||'Senza nome'));
}
function g15ImportSingle(file){
  if(!file)return;
  if(file.size>10*1024*1024){announce('File troppo grande (oltre 10 MB).');return;}
  file.text().then(t=>{
    let parsed; try{parsed=JSON.parse(t);}catch(e){
      announce('File non valido: non è un JSON leggibile.');return;}
    const raw=parsed&&parsed.character?parsed.character:parsed;
    if(!raw||typeof raw!=='object'||(!Array.isArray(raw.scores)
       &&typeof raw.name!=='string')){
      announce('Nel file non c’è un personaggio valido.');return;}
    if(state.characters.length>=MAX_CHARACTERS){
      announce('Hai già '+MAX_CHARACTERS+' personaggi: eliminane uno prima.');return;}
    const repairs=[];
    const ch=sanitizeCharacter(raw,repairs);
    ch.name=uniqueName(ch.name||'Senza nome',state.characters);
    state.characters.push(ch); state.active=state.characters.length-1;
    charVersion++; save(true); renderLabels();
    if(typeof renderHud==='function')renderHud();
    closeDialog();
    showToast('Personaggio importato e attivo: '+ch.name
      +(repairs.length?' (correzioni: '+repairsSummary(repairs)+')':''));
    announce('Personaggio importato: '+ch.name);
  }).catch(()=>announce('Importazione non riuscita su questo dispositivo.'));
}
function g15ShowSingle(){
  const c=C();
  showDialog('<h2>Personaggio singolo</h2>'
    +g15Info('Esporta solo <strong>'+esc(c.name||'Senza nome')
      +'</strong> in un file, oppure importa un personaggio da file: '
      +'viene <strong>aggiunto</strong> agli altri, senza sostituire nulla.')
    +'<div class="row"><button class="act" data-g15="single-export">Esporta '
    +esc(c.name||'personaggio')+'</button>'
    +'<label class="ghost file-label">Importa personaggio'
    +'<input type="file" id="g15-single-file" accept=".json,application/json" hidden></label></div>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
  const f=$('g15-single-file');
  if(f)f.onchange=()=>g15ImportSingle(f.files[0]);
}

/* ---------- 13. Cache e avvio ---------- */
function g15ShowCache(){
  showDialog('<h2>Cache e avvio</h2>'
    +g15Info('La scheda si apre subito dalla cache; compendio e motore penna '
      +'si scaricano in sottofondo quando la rete lo permette, così offline '
      +'sono già pronti. Le nuove versioni vengono annunciate, mai applicate in silenzio.')
    +'<div class="row"><button class="act" data-g15="cache-warm">Prepara tutto per offline</button></div>'
    +'<div id="g15-cache-out"></div>'
    +'<div class="row"><button class="ghost" data-g15="hub">← Strumenti</button>'
    +'<button class="act" onclick="closeDialog(false)">Chiudi</button></div>');
}
async function g15WarmCache(){
  const out=$('g15-cache-out');
  const say=t=>{if(out)out.innerHTML='<p class="small" role="status">'+esc(t)+'</p>';};
  say('Preparazione in corso…');
  try{
    await loadCompendio();
    if(typeof loadSpells==='function')await loadSpells();
    say('Pronto: compendio e incantesimi in cache. La penna si prepara alla prima scrittura.');
    announce('Cache offline pronta');
  }catch(e){
    say('Non riuscito: controlla la connessione e riprova. La scheda resta usabile.');
  }
}

/* ---------- Azioni ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-g15]');
  if(!b)return;
  const act=b.dataset.g15, arg=b.dataset.arg, c=C();
  if(act==='hub')g15ShowHub();
  else if(act==='search')g15ShowSearch();
  else if(act==='tools-search')g15ShowHub();
  else if(act==='search-go'){
    const kind=b.dataset.act;
    if(kind==='voice'){
      closeDialog(false,{keepHistory:true,keepFocus:true,keepInert:true});
      if(+b.dataset.page!==page)setPage(+b.dataset.page);
      const h=HOTSPOTS.find(x=>x.id===arg);
      if(h)openSheet(h.id,hotspotRect(h));
    }else if(kind==='comp'){
      closeDialog();
      openCompendio().then(()=>{
        const it=compById[arg]; if(it)compRenderDetail(it);
      }).catch(()=>showToast('Compendio non caricato: controlla la connessione.'));
    }else if(kind==='notes'){
      showTools();
      setTimeout(()=>{const ta=$('session-notes');
        if(ta){ta.focus();ta.scrollIntoView({block:'center'});}},60);
    }
  }
  else if(act==='rest')g15ShowRest();
  else if(act==='rest-breve')g15ShowRest('breve');
  else if(act==='rest-lungo')g15ShowRest('lungo');
  else if(act==='rest-hit-die'){
    if(c.hitDiceSpent<c.hitDiceMax){
      pushUndo('Dado Vita speso (riposo guidato)');
      const r=rollExpression('1d'+c.hitDie+signed(mod(c.scores[2])),'Dado Vita');
      logRoll(r);
      update(ch=>{ch.hitDiceSpent++;
        ch.hpCurrent=Math.min(ch.hpMax,ch.hpCurrent+Math.max(0,r.total));
        if(ch.hpCurrent>0){ch.deathSuccess=0;ch.deathFail=0;}});
      showToast('Dado Vita: +'+Math.max(0,r.total)+' PF ('+r.detail+')');
    }
    g15ShowRest('breve');
  }
  else if(act==='rest-short-done'){
    if(typeof vtAOnRest==='function')vtAOnRest('breve');
    showToast('Riposo breve finito: risorse a ricarica breve recuperate.');
    closeDialog();
  }
  else if(act==='rest-long-do'){
    pushUndo('riposo lungo guidato');
    update(ch=>{
      ch.hpCurrent=ch.hpMax; ch.hpTemp=0;
      ch.deathSuccess=0; ch.deathFail=0;
      ch.slotsSpent=Array(9).fill(0); ch.concentration='';
      ch.exhaustion=Math.max(0,(ch.exhaustion||0)-1);
      ch.hitDiceSpent=Math.max(0,ch.hitDiceSpent
        -Math.max(1,Math.floor(ch.hitDiceMax/2)));
    });
    if(typeof vtAOnRest==='function')vtAOnRest('lungo');
    if(typeof renderHud==='function')renderHud();
    showToast('Riposo lungo finito: PF e slot recuperati.');
    g15PreparedPicker();
  }
  else if(act==='prep-toggle'){
    const i=+arg;
    update(ch=>{ const r=ch.spellRows[i]; if(!r)return;
      r.notes=/non preparato/i.test(r.notes||'')
        ?String(r.notes).replace(/non preparato/i,'').replace(/^[\s·-]+|[\s·-]+$/g,'')
        :((r.notes?r.notes+' · ':'')+'non preparato'); });
    g15PreparedPicker();
  }
  else if(act==='level')g15ShowLevel();
  else if(act==='level-do'){
    pushUndo('salita di livello guidata');
    const target=c.level+1;
    update(ch=>applyLevelChange(ch,target,true));
    if(typeof renderHud==='function')renderHud();
    closeDialog();
    showToast('Livello '+target+' raggiunto. Ricorda privilegi, slot e scelte col master.');
    announce('Salita al livello '+target+' completata');
  }
  else if(act==='armor')g15ShowArmor();
  else if(act==='armor-equip'){
    pushUndo('armatura equipaggiata');
    update(ch=>{ g15Char(ch).armor=arg;
      ch.armorClass=Math.max(1,Math.min(40,g15ArmorCa(ch,arg))); });
    g15ShowArmor();
    announce(arg+': CA '+C().armorClass);
  }
  else if(act==='shield-toggle'){
    pushUndo('scudo cambiato');
    update(ch=>{ ch.shield=!ch.shield;
      const g=g15Char(ch);
      ch.armorClass=g.armor
        ?Math.max(1,Math.min(40,g15ArmorCa(ch,g.armor)))
        :Math.max(1,Math.min(40,ch.armorClass+(ch.shield?2:-2))); });
    g15ShowArmor();
  }
  else if(act==='conditions')g15ShowConditions();
  else if(act==='open-pf'){ closeDialog(false,{keepHistory:true,keepFocus:true,keepInert:true});
    openSheet('pf'); }
  else if(act==='damage')g15ShowDamage();
  else if(act==='damage-do'){
    const amt=Math.max(0,Math.min(9999,parseInt(($('g15-dmg')||{}).value)||0));
    if(!amt){announce('Scrivi quanti danni hai subito.');return;}
    const conc=c.concentration;
    pushUndo(amt+' danni (concentrazione assistita)');
    update(ch=>{
      let rest=amt;
      const fromTemp=Math.min(ch.hpTemp,rest);
      ch.hpTemp-=fromTemp; rest-=fromTemp;
      ch.hpCurrent=Math.max(0,ch.hpCurrent-rest);
      if(ch.hpCurrent===0)ch.concentration='';
    });
    if(typeof buzz==='function')buzz([40,30,40]);
    const out=$('g15-dmg-out'), now=C();
    if(conc&&now.hpCurrent>0&&now.concentration===conc){
      const dc=Math.max(10,Math.floor(amt/2));
      if(out)out.innerHTML=g15Info('Concentrazione su <strong>'+esc(conc)
        +'</strong>: tiro salvezza su Costituzione <strong>CD '+dc+'</strong> '
        +'(metà dei danni, minimo 10). Bonus '+signed(D.save(now,2)-D.exhPenalty(now))+'.')
        +'<div class="row"><button class="act" data-g15="conc-roll" data-arg="'+dc
        +'" data-adv="0">Tira TS Costituzione</button>'
        +'<button class="ghost" data-g15="conc-roll" data-arg="'+dc
        +'" data-adv="1">Vantaggio</button>'
        +'<button class="ghost" data-g15="conc-roll" data-arg="'+dc
        +'" data-adv="-1">Svantaggio</button></div>';
    }else if(out){
      out.innerHTML=g15Info(now.hpCurrent===0
        ?'Sei a 0 PF: concentrazione terminata, tiri contro morte all’inizio del turno.'
        :'Danni applicati. PF '+now.hpCurrent+'/'+now.hpMax+'.');
    }
    announce('Danni applicati: PF '+now.hpCurrent+' su '+now.hpMax);
  }
  else if(act==='conc-roll'){
    const dc=+arg, spell=C().concentration;
    const r=rollD20('Concentrazione su '+spell,
      D.save(C(),2)-D.exhPenalty(C()),+b.dataset.adv||0);
    logRoll(r);
    const kept=r.total>=dc;
    if(!kept)update(ch=>{if(ch.concentration===spell)ch.concentration='';});
    const out=$('g15-dmg-out');
    if(out)out.innerHTML=g15Info((kept?'Concentrazione mantenuta su '
      :'Concentrazione persa su ')+esc(spell)+': '+r.total+' contro CD '+dc
      +' ('+esc(r.detail)+').');
    announce((kept?'Concentrazione mantenuta: ':'Concentrazione persa: ')
      +r.total+' contro CD '+dc);
  }
  else if(act==='timer')g15ShowTimer();
  else if(act==='timer-toggle'){
    const s=g15Settings(); s.timerOn=!s.timerOn;
    if(!s.timerOn){g15TimerStop();g15Timer.left=0;}
    save(true); g15TimerPill(); g15ShowTimer();
  }
  else if(act==='timer-min'){
    g15Settings().timerMin=+arg; save(true);
    if(!g15Timer.running)g15Timer.left=0;
    g15ShowTimer();
  }
  else if(act==='timer-start'){ g15Timer.left=0; g15TimerStart();
    showToast('Timer del turno avviato: '+g15Settings().timerMin+' minuti.'); }
  else if(act==='timer-pause'){ g15TimerStop(); g15TimerPill();
    announce('Timer in pausa'); }
  else if(act==='timer-reset'){ g15TimerStop(); g15Timer.left=0;
    g15TimerPill(); announce('Timer azzerato'); }
  else if(act==='images')g15ShowImages();
  else if(act==='img-del'){
    const g=g15Char(C()); g.images.splice(+arg,1);
    save(true); g15ShowImages(); announce('Immagine eliminata');
  }
  else if(act==='print'){ closeDialog(); setTimeout(g15Print,80); }
  else if(act==='text')g15ShowText();
  else if(act==='text-scale'){
    g15Settings().textScale=+arg; save(true);
    g15ApplyTextScale(); g15ShowText();
    announce('Dimensione del testo aggiornata');
  }
  else if(act==='onboarding')g15ShowOnboarding(0);
  else if(act==='onboard')g15ShowOnboarding(+arg);
  else if(act==='onboard-done'){
    g15Settings().onboarded=true; save(true);
    try{localStorage.setItem('scheda-hint-seen','1');}catch(err){}
    closeDialog();
  }
  else if(act==='single')g15ShowSingle();
  else if(act==='single-export')g15ExportSingle();
  else if(act==='cache')g15ShowCache();
  else if(act==='cache-warm')g15WarmCache();
});

/* ---------- Ingressi: ricerca globale + sezioni esistenti ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#btn-search');
  if(!b)return;
  e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  g15ShowSearch();
},true);
function g15Inject(){
  const dlg=$('dialog'); if(!dlg||dlg.hidden)return;
  const h2=dlg.querySelector('h2'); if(!h2)return;
  const title=h2.textContent.trim();
  if(dlg.querySelector('[data-g15-inject]'))return;
  if(title==='Strumenti e aggiunte'){
    const sec=document.createElement('div');
    sec.dataset.g15Inject='1';
    sec.innerHTML='<h3>Al tavolo e impostazioni</h3>'
      +'<div class="g15-grid">'
      +g15Row('hub','Cerca strumenti e impostazioni')
      +g15Row('rest','Riposo guidato')
      +g15Row('level','Salita di livello')
      +g15Row('armor','Armatura e CA')
      +g15Row('damage','Subisci danni')
      +g15Row('timer','Timer del turno')
      +g15Row('images','Immagini di sessione')
      +g15Row('text','Dimensione del testo')
      +'</div>';
    const closeRow=[...dlg.querySelectorAll('.row')]
      .find(r=>r.querySelector('[onclick*="closeDialog"]'));
    if(closeRow)dlg.insertBefore(sec,closeRow); else dlg.appendChild(sec);
  }else if(title==='Personaggi'){
    const sec=document.createElement('div');
    sec.dataset.g15Inject='1';
    sec.innerHTML='<div class="row">'
      +g15Row('single','Personaggio singolo')
      +g15Row('print','Stampa pulita')
      +g15Row('onboarding','Guida rapida')
      +'</div>';
    const msg=$('menu-msg');
    if(msg)dlg.insertBefore(sec,msg); else dlg.appendChild(sec);
  }
}
const g15Observer=new MutationObserver(()=>{ try{g15Inject();}catch(e){} });

/* ---------- 14. Audit pulsanti (correzioni applicate) ----------
   - btn-search: da «Cerca una voce» a ricerca globale (etichetta
     aggiornata qui sotto, icona lente già corretta).
   - Doppione aria «Modalità combattimento» su pulsante e HUD:
     l'HUD diventa «Pannello combattimento».
   - Ogni pulsante del dock ha title+aria-label coerenti con
     l'etichetta visibile; nessun id duplicato in index. */
function g15AuditButtons(){
  const search=$('btn-search');
  if(search){ search.title='Ricerca globale';
    search.setAttribute('aria-label','Ricerca globale');
    const lab=search.querySelector('.dock-label');
    if(lab)lab.textContent='Cerca'; }
  const hud=$('combat-hud');
  if(hud)hud.setAttribute('aria-label','Pannello combattimento');
  document.querySelectorAll('button:not([type])').forEach(b=>{
    if(!b.closest('form'))b.type='button'; });
}

/* ---------- Avvio ---------- */
function g15Init(){
  g15Settings(); g15Char(C());
  g15ApplyTextScale(); g15AuditButtons(); g15TimerPill();
  const dlg=$('dialog');
  if(dlg)g15Observer.observe(dlg,{childList:true});
  /* 13. Avvio: compendio in sottofondo solo se la rete è libera. */
  const warm=()=>{
    const conn=navigator.connection;
    if(conn&&(conn.saveData||/2g/.test(conn.effectiveType||'')))return;
    if(typeof loadCompendio==='function')
      loadCompendio().catch(()=>{});
  };
  if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:6000});
  else setTimeout(warm,4000);
  /* 8. Onboarding solo alla primissima apertura. */
  let seen=false;
  try{seen=!!localStorage.getItem('scheda-hint-seen');}catch(e){}
  if(!seen&&!g15Settings().onboarded){
    setTimeout(()=>{
      if($('dialog-backdrop')&&$('dialog-backdrop').hidden)
        g15ShowOnboarding(0);
    },900);
  }
}
window.g15={hub:g15ShowHub,search:g15ShowSearch,rest:g15ShowRest,
  level:g15ShowLevel,armor:g15ShowArmor,conditions:g15ShowConditions,
  damage:g15ShowDamage,timer:g15ShowTimer,images:g15ShowImages,
  print:g15Print,text:g15ShowText,onboarding:g15ShowOnboarding,
  single:g15ShowSingle,cache:g15ShowCache,
  condEffects:g15CondEffects,effectiveSpeed:g15EffectiveSpeed,
  armorCa:g15ArmorCa,armors:G15_ARMORS,globalSearch:g15GlobalSearch};
if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',()=>setTimeout(g15Init,0));
else setTimeout(g15Init,0);
})();

init().catch(err=>{
  /* Mai schermo morto: il riquadro di avvio resta con istruzioni
     e dettaglio tecnico, la scheda statica resta visibile. */
  try{
    const b=document.getElementById('boot-help');
    if(b) b.classList.add('boot-show');
    const t=document.getElementById('boot-title');
    if(t) t.textContent='La scheda non è diventata interattiva';
    const d=document.getElementById('boot-error');
    if(d){ d.hidden=false;
      d.textContent='Dettaglio tecnico: '+String(err&&err.message||err)
        +(window.__schedaBootPhase?' (fase: '+window.__schedaBootPhase+')':''); }
  }catch(e){}
});

/* Giro10 modulo a */

/* ============================================================
   Giro 10 · Modulo A — proposte 1, 2, 10 + hub.
   Snippet da incollare in FONDO a app.js (dopo il modulo g15).
   1) Fix ricerca globale + etichetta Ritratto orfana (Strumenti)
   2) Addestramento leggibile a scheda intera (solo display)
   10) Tema tavolo pergamena / notte (scheda carta intatta)
   Persistenza: state.extrasVaiTuttoB.giro10 (globale) +
   C().vaiTuttoB.giro10 (per personaggio).
   ATTENZIONE integrazione: vtBSanitizeExtras/vtBSanitizeCharExtras
   scartano le chiavi sconosciute a ogni vtBHydrate() (anche per
   giro15): finche' il sanitize non ammette giro10, teniamo uno
   specchio minimo in localStorage e riagganciamo l'oggetto in
   state a ogni accesso, cosi' tema e toggle sopravvivono.
   Globali usati (verificati nella base giro15): state, C(), $,
   esc, save(), showDialog, closeDialog, showToast. renderAll
   NON esiste: ci sono renderLabels/renderHotspots/renderHud,
   qui non servono (display post-render + classi body).
   Espone window.__g10a = { openHub, ... }.
   ============================================================ */
(function(){
'use strict';

var G10A_MIRROR_KEY = 'scheda-giro10a-v1';
var g10aMem = null;      /* copia canonica {theme, chars:{}} */
var g10aApplying = false;

/* ---------- Persistenza ---------- */
function g10aCharKey(ch){
  var i = (typeof state !== 'undefined' && state && state.characters)
    ? state.characters.indexOf(ch) : -1;
  return i + '|' + String((ch && ch.name) || '').trim().toLowerCase();
}
function g10aReadMirror(){
  try{
    var raw = localStorage.getItem(G10A_MIRROR_KEY);
    var m = raw ? JSON.parse(raw) : null;
    return (m && typeof m === 'object') ? m : null;
  }catch(e){ return null; }
}
function g10aWriteMirror(){
  try{ localStorage.setItem(G10A_MIRROR_KEY, JSON.stringify(g10aMem)); }
  catch(e){ /* quota: resta la persistenza in state */ }
}
/* Legge una volta da state (prima che vtBHydrate lo ripulisca)
   e dallo specchio; state vince se presente, specchio se state
   e' gia' stato ripulito dal sanitize vtB. */
function g10aLoad(){
  if(g10aMem) return g10aMem;
  var mem = { theme:null, chars:{} };
  var mirror = g10aReadMirror();
  if(mirror){
    if(mirror.theme === 'pergamena' || mirror.theme === 'notte')
      mem.theme = mirror.theme;
    if(mirror.chars && typeof mirror.chars === 'object')
      mem.chars = mirror.chars;
  }
  try{
    var g = state.extrasVaiTuttoB && state.extrasVaiTuttoB.giro10;
    if(g && (g.theme === 'pergamena' || g.theme === 'notte'))
      mem.theme = g.theme;
    (state.characters || []).forEach(function(ch){
      var cg = ch && ch.vaiTuttoB && ch.vaiTuttoB.giro10;
      if(cg && typeof cg.trainingReadable === 'boolean')
        mem.chars[g10aCharKey(ch)] = { trainingReadable: cg.trainingReadable };
    });
  }catch(e){ /* state non pronto: vale lo specchio */ }
  g10aMem = mem;
  return mem;
}
/* Riaggancia giro10 nei contenitori esistenti (backup/sync li
   includono gia') e restituisce le impostazioni globali. */
function g10aSettings(){
  var mem = g10aLoad();
  try{
    if(!state.extrasVaiTuttoB || typeof state.extrasVaiTuttoB !== 'object')
      state.extrasVaiTuttoB = {};
    var b = state.extrasVaiTuttoB;
    if(!b.giro10 || typeof b.giro10 !== 'object') b.giro10 = {};
    if(b.giro10.theme !== mem.theme) b.giro10.theme = mem.theme;
    b.giro10.v = 1;
    return b.giro10;
  }catch(e){ return { theme: mem.theme, v:1 }; }
}
function g10aChar(ch){
  var c = ch || (typeof C === 'function' ? C() : null);
  var mem = g10aLoad();
  var key = g10aCharKey(c);
  if(!mem.chars[key] || typeof mem.chars[key] !== 'object')
    mem.chars[key] = { trainingReadable:true };
  if(typeof mem.chars[key].trainingReadable !== 'boolean')
    mem.chars[key].trainingReadable = true;
  try{
    if(c){
      if(!c.vaiTuttoB || typeof c.vaiTuttoB !== 'object') c.vaiTuttoB = {};
      if(!c.vaiTuttoB.giro10 || typeof c.vaiTuttoB.giro10 !== 'object')
        c.vaiTuttoB.giro10 = {};
      c.vaiTuttoB.giro10.trainingReadable = mem.chars[key].trainingReadable;
      return c.vaiTuttoB.giro10;
    }
  }catch(e){ /* personaggio non pronto */ }
  return mem.chars[key];
}
function g10aPersist(){
  g10aSettings(); g10aChar();
  g10aWriteMirror();
  if(typeof save === 'function') save(true);
}

/* ---------- 10. Tema pergamena / notte ---------- */
/* Senza scelta esplicita segue il tema tavolo vtA esistente
   (scuro -> notte, altrimenti pergamena): niente cambio a
   sorpresa al primo avvio. La scelta dal hub e' persistita. */
function g10aEffectiveTheme(){
  var t = g10aSettings().theme;
  if(t === 'pergamena' || t === 'notte') return t;
  try{
    if(document.body && document.body.dataset.vtaTheme === 'scuro')
      return 'notte';
  }catch(e){}
  return 'pergamena';
}
function g10aApplyTheme(){
  if(typeof document === 'undefined' || !document.body) return;
  var theme = g10aEffectiveTheme();
  document.body.classList.toggle('g10a-theme-pergamena', theme === 'pergamena');
  document.body.classList.toggle('g10a-theme-notte', theme === 'notte');
  document.body.dataset.g10aTheme = theme;
  var meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content', theme === 'notte' ? '#14100d' : '#e7d9ba');
}
function g10aSetTheme(theme){
  if(theme !== 'pergamena' && theme !== 'notte') return;
  g10aLoad().theme = theme;
  g10aPersist();
  g10aApplyTheme();
  if(typeof showToast === 'function')
    showToast(theme === 'notte'
      ? 'Tema notte: tavolo scuro, scheda invariata.'
      : 'Tema pergamena: tavolo chiaro e caldo, scheda invariata.');
}

/* ---------- 2. Addestramento leggibile a scheda intera ----------
   Solo display: il testo salvato (c.training) non cambia.
   Le label training:weapons / training:tools vengono abbreviate
   e, se ci sta in altezza, ingrandite del 14% agendo sullo
   stesso meccanismo scale della base (width 100/k% + scale k,
   origin 50% 0): posizione, box e centraggio orizzontale
   restano quelli misurati da renderLabels. */
function g10aAbbrevTraining(text){
  return String(text || '').split('\n').map(function(line){
    var s = line.trim()
      /* L'intestazione e' gia' stampata sulla scheda. */
      .replace(/^(strumenti|armi|addestramento|competenze?)\s*[:\-–—]\s*/i, '')
      .replace(/\bstrumenti musicali\b/gi, 'strum. mus.')
      .replace(/\bstrumenti\b/gi, 'strum.')
      .replace(/\bstrumento\b/gi, 'strum.')
      .replace(/\barmature\b/gi, 'arm.')
      .replace(/\barmatura\b/gi, 'arm.')
      .replace(/\bcompetenze\b/gi, 'comp.')
      .replace(/\bcompetenza\b/gi, 'comp.')
      .replace(/\barmi da guerra\b/gi, 'armi guerra')
      .replace(/\barmi semplici\b/gi, 'armi sempl.')
      .replace(/\barmi marziali\b/gi, 'armi marz.')
      .replace(/\battrezzi da scasso\b/gi, 'scasso')
      .replace(/\bkit da erborista\b/gi, 'kit erbor.')
      .replace(/\bforniture da calligrafo\b/gi, 'calligrafia')
      .replace(/\s+/g, ' ').trim();
    return s;
  }).filter(Boolean).join('\n');
}
function g10aRestoreTrainingLabel(el){
  var span = el.querySelector('.label-text');
  if(!span || span.dataset.g10aOrig == null) return;
  span.textContent = span.dataset.g10aOrig;
  var k0 = parseFloat(span.dataset.g10aK0);
  if(k0 > 0){
    span.style.width = (100 / Math.max(k0, .01)).toFixed(2) + '%';
    span.style.transform = 'scale(' + k0 + ')';
    el.dataset.kscale = String(k0);
  }
  delete span.dataset.g10aOrig;
  delete span.dataset.g10aK0;
  el.classList.remove('g10a-training');
  el.removeAttribute('title');
}
function g10aApplyTraining(){
  if(typeof document === 'undefined' || !document.querySelectorAll) return;
  var on = g10aChar().trainingReadable !== false;
  var labels = document.querySelectorAll(
    '#labels .label[data-direct-target="training:weapons"],' +
    '#labels .label[data-direct-target="training:tools"]');
  labels.forEach(function(el){
    var span = el.querySelector('.label-text');
    if(!span) return;
    if(!on){ g10aRestoreTrainingLabel(el); return; }
    if(span.dataset.g10aOrig == null){
      span.dataset.g10aOrig = span.textContent;
      span.dataset.g10aK0 = el.dataset.kscale || '';
    }
    var orig = span.dataset.g10aOrig;
    var short = g10aAbbrevTraining(orig);
    el.classList.add('g10a-training');
    if(short !== orig) el.title = orig; else el.removeAttribute('title');
    span.textContent = short;
    var k0 = parseFloat(span.dataset.g10aK0) || parseFloat(el.dataset.kscale) || 0;
    if(!(k0 > 0)) return;
    var k1 = k0 * 1.14;
    span.style.width = (100 / Math.max(k1, .01)).toFixed(2) + '%';
    span.style.transform = 'scale(' + k1 + ')';
    /* Se l'ingrandimento sfora in altezza si torna alla misura
       della base: abbreviazioni e contrasto restano. */
    if(span.offsetHeight * k1 > el.clientHeight * 0.98){
      span.style.width = (100 / Math.max(k0, .01)).toFixed(2) + '%';
      span.style.transform = 'scale(' + k0 + ')';
      el.dataset.kscale = String(k0);
    }else{
      el.dataset.kscale = String(k1);
    }
  });
  /* Rombi armature (cy 837.8 -> top 83.38% circa): piu' grandi
     e con alone, senza toccare gli slot di pagina 2. */
  document.querySelectorAll('#labels .label.diamond').forEach(function(el){
    var top = parseFloat(el.style.top), left = parseFloat(el.style.left);
    if(top > 80 && top < 87 && left < 34)
      el.classList.toggle('g10a-train-dia', on);
  });
}

/* ---------- 1. Fix ricerca + Ritratto orfana ----------
   Observer leggero sul solo #dialog: placeholder corti (il
   dettaglio resta in aria-label e nel testo sotto il campo),
   card risultati sistemate da CSS, etichetta Ritratto agganciata
   alla sua miniatura invece di restare sola a capo. */
function g10aFixSearch(dlg){
  var map = [
    ['g15-search', 'Cerca…', 'Ricerca globale: voce, incantesimo, homebrew o nota'],
    ['g15-tools-search', 'Cerca…', 'Cerca nelle impostazioni e negli strumenti'],
    ['voice-search', 'Cerca…', 'Cerca una voce della scheda']
  ];
  map.forEach(function(row){
    var input = dlg.querySelector('#' + row[0]);
    if(!input) return;
    if(input.getAttribute('placeholder') !== row[1])
      input.setAttribute('placeholder', row[1]);
    input.setAttribute('aria-label', row[2]);
    input.classList.add('g10a-search-input');
  });
  var results = dlg.querySelector('#g15-results, #voice-results');
  if(results) results.classList.add('g10a-results');
}
function g10aFixPortrait(dlg){
  var input = dlg.querySelector('#portrait-file');
  if(!input) return;
  var label = input.closest ? input.closest('label') : input.parentElement;
  if(!label || label.dataset.g10aDone) return;
  var row = label.parentElement;
  if(!row) return;
  var img = row.querySelector('.char-thumb.big');
  var del = row.querySelector('[data-tools="portrait-del"]');
  label.dataset.g10aDone = '1';
  label.classList.add('g10a-portrait-label');
  var textNode = null;
  for(var i = 0; i < label.childNodes.length; i++){
    if(label.childNodes[i].nodeType === 3){ textNode = label.childNodes[i]; break; }
  }
  var verb = img ? 'Cambia ritratto' : 'Aggiungi ritratto';
  if(textNode) textNode.textContent = verb;
  label.setAttribute('aria-label', verb + ' del personaggio');
  label.title = verb;
  if(img || del){
    /* Miniatura + azioni in un unico gruppo: niente etichetta
       orfana sulla riga successiva quando la riga va a capo. */
    var group = document.createElement('span');
    group.className = 'g10a-portrait-group';
    row.insertBefore(group, img || label);
    if(img) group.appendChild(img);
    group.appendChild(label);
    if(del) group.appendChild(del);
  }else{
    label.classList.add('g10a-portrait-solo');
  }
}
function g10aInjectHubEntry(dlg){
  if(dlg.querySelector('[data-g10a-inject]')) return;
  var h2 = dlg.querySelector('h2');
  if(!h2 || h2.textContent.trim() !== 'Strumenti e aggiunte') return;
  var sec = document.createElement('div');
  sec.dataset.g10aInject = '1';
  sec.innerHTML = '<h3>Ricerca, addestramento e tema</h3>'
    + '<div class="row"><button type="button" class="ghost" '
    + 'data-g10a="hub">Novità al tavolo: ricerca, addestramento, tema</button></div>';
  var closeRow = null;
  dlg.querySelectorAll('.row').forEach(function(r){
    if(!closeRow && r.querySelector('[onclick*="closeDialog"]')) closeRow = r;
  });
  if(closeRow) dlg.insertBefore(sec, closeRow); else dlg.appendChild(sec);
}
var g10aDialogQueued = false;
function g10aFixDialog(){
  if(g10aApplying || typeof document === 'undefined') return;
  var dlg = typeof $ === 'function' ? $('dialog') : document.getElementById('dialog');
  if(!dlg || dlg.hidden) return;
  g10aApplying = true;
  try{
    g10aFixSearch(dlg);
    g10aFixPortrait(dlg);
    g10aInjectHubEntry(dlg);
  }catch(e){ /* mai rompere il dialogo per un fix cosmetico */ }
  g10aApplying = false;
}
function g10aQueueFixDialog(){
  if(g10aDialogQueued) return;
  g10aDialogQueued = true;
  var run = function(){ g10aDialogQueued = false; g10aFixDialog(); };
  if(typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
  else setTimeout(run, 0);
}

/* ---------- Hub ---------- */
function g10aSectionButton(mod, label, note){
  var present = !!(window[mod] && typeof window[mod].open === 'function');
  return '<button type="button" class="ghost g10a-hub-btn" data-g10a="'
    + (mod === '__g10b' ? 'open-b' : 'open-c') + '"'
    + (present ? '' : ' disabled aria-disabled="true"') + '>'
    + '<span>' + esc(label) + '</span><small>'
    + esc(present ? note : 'Sezione non ancora caricata in questa versione.')
    + '</small></button>';
}
function g10aOpenHub(){
  var theme = g10aEffectiveTheme();
  var trainingOn = g10aChar().trainingReadable !== false;
  var c = (typeof C === 'function') ? C() : null;
  var preview = c ? g10aAbbrevTraining(c.training || '') : '';
  var html = '<h2>Novità al tavolo</h2>'
    + '<p class="small">Ricerca più pulita, addestramento leggibile '
    + 'a scheda intera e tema del tavolo. La scheda carta non cambia.</p>'

    + '<h3>1 · Ricerca e ritratto</h3>'
    + '<p class="small">Campo con invito corto, risultati su due righe '
    + 'ordinate (nome sopra, tipo sotto) e pulsante ritratto agganciato '
    + 'alla miniatura negli Strumenti.</p>'
    + '<div class="row"><button type="button" class="ghost" '
    + 'data-g10a="search">Apri la ricerca globale</button></div>'

    + '<h3>2 · Addestramento leggibile</h3>'
    + '<p class="small">A scheda intera armi e strumenti si abbreviano '
    + 'e si ingrandiscono un poco, con più contrasto. Solo a schermo: '
    + 'il testo salvato resta intero e toccando la casella lo vedi tutto.</p>'
    + (preview
        ? '<p class="small g10a-preview">Anteprima: ' + esc(preview) + '</p>'
        : '<p class="small">Nessun addestramento scritto per questo personaggio.</p>')
    + '<div class="row"><button type="button" class="ghost" '
    + 'data-g10a="training-toggle" aria-pressed="' + trainingOn + '">'
    + (trainingOn ? 'Addestramento leggibile: attivo ◆'
                  : 'Addestramento leggibile: spento ◇') + '</button></div>'

    + '<h3>10 · Tema del tavolo</h3>'
    + '<p class="small">Pergamena chiara e calda oppure notte scura: '
    + 'cambiano tavolo, controlli e dialoghi, mai la scheda.</p>'
    + '<div class="row g10a-theme-row" role="group" aria-label="Tema del tavolo">'
    + '<button type="button" class="ghost' + (theme === 'pergamena' ? ' g10a-on' : '')
    + '" data-g10a="theme-pergamena" aria-pressed="' + (theme === 'pergamena')
    + '">Pergamena</button>'
    + '<button type="button" class="ghost' + (theme === 'notte' ? ' g10a-on' : '')
    + '" data-g10a="theme-notte" aria-pressed="' + (theme === 'notte')
    + '">Notte</button></div>'

    + '<h3>Altre sezioni</h3>'
    + '<div class="g10a-hub-grid">'
    + g10aSectionButton('__g10b', 'Sezione B', 'Apri la sezione B delle novità.')
    + g10aSectionButton('__g10c', 'Sezione C', 'Apri la sezione C delle novità.')
    + '</div>'

    + '<div class="row"><button type="button" class="act" '
    + 'data-g10a="close">Chiudi</button></div>';
  showDialog(html);
  g10aQueueFixDialog();
}

document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('[data-g10a]');
  if(!b || b.disabled) return;
  var act = b.dataset.g10a;
  if(act === 'hub') g10aOpenHub();
  else if(act === 'close'){ if(typeof closeDialog === 'function') closeDialog(false); }
  else if(act === 'search'){
    if(window.g15 && typeof window.g15.search === 'function') window.g15.search();
    else if(typeof showToast === 'function')
      showToast('Ricerca globale non disponibile in questa versione.');
  }
  else if(act === 'training-toggle'){
    var ch = g10aChar();
    var next = !(ch.trainingReadable !== false);
    g10aLoad().chars[g10aCharKey(typeof C === 'function' ? C() : null)]
      .trainingReadable = next;
    g10aPersist();
    g10aApplyTraining();
    g10aOpenHub();
    if(typeof showToast === 'function')
      showToast(next ? 'Addestramento leggibile attivo a scheda intera.'
                     : 'Addestramento come prima, testo intero a scheda intera.');
  }
  else if(act === 'theme-pergamena' || act === 'theme-notte'){
    g10aSetTheme(act === 'theme-notte' ? 'notte' : 'pergamena');
    g10aOpenHub();
  }
  else if(act === 'open-b'){
    if(window.__g10b && typeof window.__g10b.open === 'function') window.__g10b.open();
    else if(typeof showToast === 'function') showToast('Sezione B non ancora caricata.');
  }
  else if(act === 'open-c'){
    if(window.__g10c && typeof window.__g10c.open === 'function') window.__g10c.open();
    else if(typeof showToast === 'function') showToast('Sezione C non ancora caricata.');
  }
});

/* ---------- Avvio ---------- */
function g10aInit(){
  g10aSettings(); g10aChar();
  g10aApplyTheme();
  g10aApplyTraining();
  g10aFixDialog();
}
if(typeof document !== 'undefined'){
  var dlg = document.getElementById('dialog');
  if(dlg && typeof MutationObserver === 'function'){
    new MutationObserver(g10aQueueFixDialog)
      .observe(dlg, { childList:true, subtree:true });
  }
  var labels = document.getElementById('labels');
  if(labels && typeof MutationObserver === 'function'){
    /* Solo childList diretto: le nostre modifiche allo span non
       riattivano l'observer. Scatta a ogni renderLabels. */
    new MutationObserver(function(){ g10aApplyTraining(); })
      .observe(labels, { childList:true });
  }
  if(document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(g10aInit, 0); });
  setTimeout(g10aInit, 0);
}

window.__g10a = {
  openHub: g10aOpenHub,
  open: g10aOpenHub,
  setTheme: g10aSetTheme,
  effectiveTheme: g10aEffectiveTheme,
  abbrevTraining: g10aAbbrevTraining,
  applyTraining: g10aApplyTraining
};
})();

/* Giro10 modulo b */

/* ===== Giro 10 · Modulo B (proposte 3, 4, 5) =====
   3) Scorciatoie gesti personalizzabili   4) Fine sessione
   5) Diario di sessione
   Snippet da incollare in fondo ad app.js (stesso scope: usa i
   globali state, C(), $, esc, save, showDialog, closeDialog,
   showToast e, con guardie, openDice/openCompendio/toggleHud/
   setPage/toggleFullscreen/setDirectTool/openSheet/hitAt).
   Persistenza: state.extrasVaiTuttoB.giro10 (globale) +
   character.vaiTuttoB.giro10 (per personaggio): contenitori già
   sanificati e inclusi in backup/sync dalla base.
   Ingresso: window.__g10b.open('gesti'|'fine'|'diario').
   Nessuna rete, nessun costo. */
(function(){
'use strict';
var G10B_ACTIONS=[
  ['none','Nessuna azione'],['dice','Dadi'],['compendio','Compendio'],
  ['combat','Combattimento (mostra/nascondi)'],['search','Ricerca'],
  ['page','Cambia pagina (1 ↔ 2)'],['fullscreen','Schermo intero'],
  ['pen','Penna (attiva/disattiva)'],['fine','Fine sessione'],
  ['diario','Diario di sessione']];
var G10B_GESTURES=[
  ['doubleTap','Doppio tocco sullo sfondo',
   'Se assegni un’azione sostituisce lo zoom con doppio tocco, ma solo sullo sfondo libero. «Nessuna» lascia lo zoom com’è.'],
  ['swipeUp','Swipe verso l’alto sullo sfondo','Solo a scheda intera (non zoomata): da zoomato il dito sposta la scheda.'],
  ['swipeDown','Swipe verso il basso sullo sfondo','Solo a scheda intera (non zoomata).'],
  ['longPress','Pressione lunga sullo sfondo','Circa mezzo secondo, senza muovere il dito.']];
var G10B_DEFAULTS={doubleTap:'none',swipeUp:'compendio',
  swipeDown:'combat',longPress:'search'};
var g10bSection='gesti', g10bResetArmed=false, g10bBannerEl=null;

function g10bSafe(fn,fb){ try{ return fn(); }catch(e){ return fb; } }
function g10bIsObj(v){ return !!v&&typeof v==='object'&&!Array.isArray(v); }
function g10bNum(v,fb){ v=+v; return Number.isFinite(v)?v:(fb||0); }
function g10bDay(at){ var d=new Date(at||Date.now());
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'
    +String(d.getDate()).padStart(2,'0'); }
function g10bWhen(at){ if(!at) return 'mai'; var d=new Date(at);
  return d.toLocaleDateString('it-IT')+' '+d.toLocaleTimeString('it-IT',
    {hour:'2-digit',minute:'2-digit'}); }
function g10bTime(at){ return new Date(at).toLocaleTimeString('it-IT',
  {hour:'2-digit',minute:'2-digit'}); }
function g10bToast(msg){ if(typeof showToast==='function') showToast(msg); }

/* ---------- Persistenza ---------- */
function g10bSettings(){
  if(!g10bIsObj(state.extrasVaiTuttoB)) state.extrasVaiTuttoB={};
  var b=state.extrasVaiTuttoB;
  if(!g10bIsObj(b.giro10)) b.giro10={};
  var s=b.giro10;
  if(!g10bIsObj(s.gestures)) s.gestures={};
  var g=s.gestures;
  g.enabled=g.enabled!==false;
  G10B_GESTURES.forEach(function(row){
    var k=row[0];
    if(!G10B_ACTIONS.some(function(a){return a[0]===g[k];}))
      g[k]=G10B_DEFAULTS[k];
  });
  if(!g10bIsObj(s.endReminder)) s.endReminder={};
  var r=s.endReminder;
  r.enabled=r.enabled!==false;
  r.backupDays=Math.max(1,Math.min(90,Math.round(g10bNum(r.backupDays,14))||14));
  r.lowHpPct=Math.max(0,Math.min(90,Math.round(g10bNum(r.lowHpPct,25))));
  r.lastPromptDay=typeof r.lastPromptDay==='string'?r.lastPromptDay:'';
  r.snoozedUntil=g10bNum(r.snoozedUntil,0);
  return s;
}
function g10bChar(ch){
  var c=ch||C(); if(!c) return null;
  if(!g10bIsObj(c.vaiTuttoB)) c.vaiTuttoB={};
  if(!g10bIsObj(c.vaiTuttoB.giro10)) c.vaiTuttoB.giro10={};
  var g=c.vaiTuttoB.giro10;
  if(!Array.isArray(g.hpEvents)) g.hpEvents=[];
  g.hpEvents=g.hpEvents.filter(g10bIsObj).slice(-200).map(function(e){
    return {at:g10bNum(e.at,0),kind:String(e.kind||'').slice(0,20),
      amount:g10bNum(e.amount,0),from:g10bNum(e.from,0),to:g10bNum(e.to,0),
      tempFrom:g10bNum(e.tempFrom,0),tempTo:g10bNum(e.tempTo,0),
      note:String(e.note||'').slice(0,120)};});
  if(!Array.isArray(g.rolls)) g.rolls=[];
  g.rolls=g.rolls.filter(g10bIsObj).slice(-200).map(function(r){
    return {at:g10bNum(r.at,0),label:String(r.label||'').slice(0,200),
      detail:String(r.detail||'').slice(0,500),total:g10bNum(r.total,0),
      raw:(typeof r.raw==='number'&&Number.isFinite(r.raw))?r.raw:null};});
  g.sessionStartedAt=g10bNum(g.sessionStartedAt,0);
  g.diarySavedAt=g10bNum(g.diarySavedAt,0);
  g.lastEndAt=g10bNum(g.lastEndAt,0);
  if(!g10bIsObj(g.endCheck)) g.endCheck={};
  if(g.endCheck.day!==g10bDay()) g.endCheck={day:g10bDay(),done:{}};
  if(!g10bIsObj(g.endCheck.done)) g.endCheck.done={};
  return g;
}
function g10bPersist(){ g10bSettings(); g10bChar(); save(); }

/* ---------- Azioni assegnabili ---------- */
function g10bClick(id){ var b=$(id); if(b){ b.click(); return true; } return false; }
function g10bRunAction(action){
  if(!action||action==='none') return false;
  if(action==='fine'){ g10bOpen('fine'); return true; }
  if(action==='diario'){ g10bOpen('diario'); return true; }
  /* Chiudi il dialogo impostazioni prima di aprire altro. */
  g10bSafe(function(){
    var bd=$('dialog-backdrop');
    if(bd&&!bd.hidden) closeDialog(false,{keepFocus:true});
  });
  var run=function(){
    if(action==='dice'){
      if(typeof openDice==='function') openDice(); else g10bClick('btn-dice');
    }else if(action==='compendio'){
      if(typeof openCompendio==='function') openCompendio();
      else g10bClick('btn-compendio');
    }else if(action==='combat'){
      if(typeof toggleHud==='function') toggleHud(); else g10bClick('btn-combat');
    }else if(action==='search'){
      if(!g10bClick('btn-search')) g10bToast('Ricerca non disponibile.');
    }else if(action==='page'){
      var p=g10bSafe(function(){return page;},1);
      if(typeof setPage==='function') setPage(p===1?2:1,true);
      else g10bClick(p===1?'btn-p2':'btn-p1');
    }else if(action==='fullscreen'){
      if(typeof toggleFullscreen==='function') toggleFullscreen();
      else g10bClick('btn-fullscreen');
    }else if(action==='pen'){
      if(typeof setDirectTool==='function') setDirectTool('pen');
      else g10bClick('btn-direct-pen');
    }
  };
  setTimeout(run,60);
  return true;
}

/* ---------- 3) Gesti: solo sfondo libero, mai hotspot/penna/zoom ----------
   Listener in capture su document: decidono PRIMA dei gesti base
   dello stage, ma intervengono (stopPropagation) solo quando il
   gesto personalizzato è riconosciuto per intero. In tutti gli
   altri casi non toccano l’evento: hotspot, pinch-zoom, pan,
   swipe orizzontale cambio pagina e penna restano quelli base.
   Eligibilità: un solo puntatore, non penna, nessuno strumento
   Penna/Gomma attivo, nessuna finestrella/dialogo/compendio/dadi
   aperti, punto di partenza fuori da ogni hotspot (hitAt null,
   tolleranza allargata inclusa) e non su controlli. */
var g10bTrack=null, g10bSuppressUp={}, g10bLastTap=null;
function g10bOverlayOpen(){
  return g10bSafe(function(){
    if(typeof currentSheet!=='undefined'&&currentSheet) return true;
    if(typeof penState!=='undefined'&&penState) return true;
    if(typeof directTool!=='undefined'&&directTool) return true;
    var ids=['dialog-backdrop','compendio','dice3d'];
    for(var i=0;i<ids.length;i++){ var el=$(ids[i]);
      if(el&&!el.hidden) return true; }
    return false;
  },true);
}
function g10bEligibleStart(e){
  var s=g10bSettings();
  if(!s.gestures.enabled) return false;
  if(e.pointerType==='pen') return false;
  if(e.pointerType==='mouse'&&e.button>0) return false;
  if(e.ctrlKey||e.metaKey||e.altKey) return false;
  if(g10bOverlayOpen()) return false;
  var stage=$('stage'); if(!stage) return false;
  var t=e.target;
  if(!t||!stage.contains(t)) return false;
  if(t.closest&&t.closest('button,input,textarea,select,a,[data-hotspot],'
      +'.glass-dock,#combat-hud,#direct-status')) return false;
  /* Sfondo libero: nessuna casella nemmeno nella tolleranza. */
  var hit=g10bSafe(function(){
    return (typeof hitAt==='function')?hitAt(e.clientX,e.clientY):null;},null);
  if(hit) return false;
  return true;
}
function g10bCleanupBase(e){
  /* Il gesto è nostro: lo stage base non deve vederne il pointerup
     (niente zoom/tap residui), quindi si ripulisce il suo stato. */
  g10bSafe(function(){
    if(typeof pointers!=='undefined') pointers.delete(e.pointerId);
    if(typeof pointers==='undefined'||pointers.size===0){
      downPos=null; downAt=null; moved=0;
      gesturePinched=false; swipePreview=false; lastTap=0;
    }
  });
}
function g10bConsume(e){ e.preventDefault(); e.stopPropagation();
  if(e.stopImmediatePropagation) e.stopImmediatePropagation();
  g10bCleanupBase(e); }
function g10bFire(gesture,e){
  var action=g10bSettings().gestures[gesture];
  if(!action||action==='none') return false;
  if(e) g10bConsume(e);
  g10bSafe(function(){ if(state.settings&&state.settings.vibrate
    &&navigator.vibrate) navigator.vibrate(15); });
  return g10bRunAction(action);
}
document.addEventListener('pointerdown',function(e){
  if(g10bTrack){ /* secondo dito: pinch base, gesto annullato */
    clearTimeout(g10bTrack.longTimer); g10bTrack=null; g10bLastTap=null;
    return;
  }
  if(!g10bEligibleStart(e)) return;
  var t={id:e.pointerId,x:e.clientX,y:e.clientY,at:Date.now(),
    maxMove:0,longTimer:null,longFired:false};
  g10bTrack=t;
  var lp=g10bSettings().gestures.longPress;
  if(lp&&lp!=='none'){
    t.longTimer=setTimeout(function(){
      if(g10bTrack!==t||t.maxMove>12) return;
      t.longFired=true; g10bSuppressUp[t.id]=true;
      g10bFire('longPress',null);
    },560);
  }
},true);
document.addEventListener('pointermove',function(e){
  var t=g10bTrack; if(!t||e.pointerId!==t.id) return;
  t.maxMove=Math.max(t.maxMove,
    Math.hypot(e.clientX-t.x,e.clientY-t.y));
  if(t.maxMove>12) clearTimeout(t.longTimer);
},true);
document.addEventListener('pointercancel',function(e){
  if(g10bTrack&&e.pointerId===g10bTrack.id){
    clearTimeout(g10bTrack.longTimer); g10bTrack=null; }
  delete g10bSuppressUp[e.pointerId];
},true);
document.addEventListener('pointerup',function(e){
  if(g10bSuppressUp[e.pointerId]){
    delete g10bSuppressUp[e.pointerId];
    if(g10bTrack&&e.pointerId===g10bTrack.id) g10bTrack=null;
    g10bConsume(e); return;
  }
  var t=g10bTrack; if(!t||e.pointerId!==t.id) return;
  g10bTrack=null; clearTimeout(t.longTimer);
  if(t.longFired){ g10bConsume(e); return; }
  var s=g10bSettings(); if(!s.gestures.enabled) return;
  var dx=e.clientX-t.x, dy=e.clientY-t.y, dt=Date.now()-t.at;
  var zoomed=g10bSafe(function(){return scale>1.01;},false);
  /* Swipe verticale: solo a scheda intera (zoomato = pan base). */
  if(!zoomed&&dt<650&&Math.abs(dy)>72&&Math.abs(dy)>Math.abs(dx)*1.6){
    g10bLastTap=null;
    g10bFire(dy<0?'swipeUp':'swipeDown',e);
    return;
  }
  /* Doppio tocco: due tocchi brevi e fermi sullo sfondo. */
  if(t.maxMove<12&&dt<400){
    var now=Date.now();
    if(g10bLastTap&&now-g10bLastTap.at<360
       &&Math.hypot(e.clientX-g10bLastTap.x,e.clientY-g10bLastTap.y)<44){
      g10bLastTap=null;
      /* Se nessuna azione è assegnata non si consuma nulla:
         il doppio tocco continua a fare zoom come prima. */
      g10bFire('doubleTap',e);
      return;
    }
    g10bLastTap={at:now,x:e.clientX,y:e.clientY};
  }else g10bLastTap=null;
},true);
document.addEventListener('contextmenu',function(e){
  var s=g10bSettings();
  if(s.gestures.enabled&&s.gestures.longPress!=='none'
     &&g10bEligibleStart({pointerType:'touch',button:0,target:e.target,
        clientX:e.clientX,clientY:e.clientY}))
    e.preventDefault();
},true);

/* ---------- 5) Diario: osservazione leggera dello stato ----------
   Nessun hook base per PF/tiri: si osserva a intervalli (1,2 s,
   e a pagina nascosta). rollLog non ha timestamp e tiene solo
   gli ultimi 60 tiri: si registrano i tiri NUOVI visti da ora,
   con ora; i vecchi restano riassunti dal registro attuale.
   Cambio personaggio/import/annulla possono apparire come
   variazione PF: il diario è un promemoria, correggibile. */
var g10bBase=null;
function g10bRollSig(r){ return [r&&r.label,r&&r.total,r&&r.detail].join('|'); }
function g10bSnapshot(){
  var c=C(); if(!c) return null;
  return {active:state.active,hp:+c.hpCurrent||0,temp:+c.hpTemp||0,
    max:+c.hpMax||0,
    slots:(c.slotsSpent||[]).map(function(v){return +v||0;}),
    rolls:(state.rollLog||[]).map(g10bRollSig)};
}
function g10bAddEvent(g,ev){
  var last=g.hpEvents[g.hpEvents.length-1];
  if(last&&last.kind===ev.kind&&ev.at-last.at<5000
     &&last.to===ev.from&&last.tempTo===ev.tempFrom
     &&(ev.kind==='danno'||ev.kind==='cura'||ev.kind==='slot')){
    last.amount+=ev.amount; last.to=ev.to; last.tempTo=ev.tempTo;
    last.at=ev.at;
  }else g.hpEvents.push(ev);
  g.hpEvents=g.hpEvents.slice(-200);
}
function g10bObserve(){
  var snap=g10bSnapshot(); if(!snap) return;
  if(!g10bBase||g10bBase.active!==snap.active){ g10bBase=snap; return; }
  var prev=g10bBase; g10bBase=snap;
  var g=g10bChar(), now=Date.now(), changed=false;
  if(!g.sessionStartedAt) g.sessionStartedAt=now;
  /* Tiri nuovi: voci aggiunte in testa a rollLog. */
  var added=0;
  if(snap.rolls.length&&prev.rolls.length){
    var idx=snap.rolls.indexOf(prev.rolls[0]);
    added=idx>0?idx:0;
  }else if(snap.rolls.length&&!prev.rolls.length){
    added=snap.rolls.length;
  }
  if(added>0){
    var fresh=(state.rollLog||[]).slice(0,added).reverse();
    fresh.forEach(function(r){
      g.rolls.push({at:now,label:String(r.label||'').slice(0,200),
        detail:String(r.detail||'').slice(0,500),total:g10bNum(r.total,0),
        raw:(typeof r.raw==='number')?r.raw:null});
    });
    g.rolls=g.rolls.slice(-200); changed=true;
  }
  /* Variazioni PF. */
  var dCur=snap.hp-prev.hp, dTemp=snap.temp-prev.temp,
      dMax=snap.max-prev.max;
  var evBase={at:now,from:prev.hp,to:snap.hp,
    tempFrom:prev.temp,tempTo:snap.temp,note:''};
  if(dMax!==0){
    g10bAddEvent(g,Object.assign({},evBase,
      {kind:'massimi',amount:dMax,
       note:'PF '+prev.hp+'/'+prev.max+' → '+snap.hp+'/'+snap.max}));
    changed=true;
  }else if(dCur<0||(dCur===0&&dTemp<0)){
    g10bAddEvent(g,Object.assign({},evBase,
      {kind:'danno',amount:-(Math.min(dCur,0)+Math.min(dTemp,0))}));
    changed=true;
  }else if(dCur>0){
    g10bAddEvent(g,Object.assign({},evBase,{kind:'cura',amount:dCur,
      note:dTemp<0?'PF temporanei azzerati/ridotti':''}));
    changed=true;
  }else if(dTemp>0){
    g10bAddEvent(g,Object.assign({},evBase,
      {kind:'temporanei',amount:dTemp}));
    changed=true;
  }
  /* Slot spesi/recuperati (totale). */
  var spentNow=snap.slots.reduce(function(a,v){return a+v;},0),
      spentPrev=prev.slots.reduce(function(a,v){return a+v;},0);
  if(spentNow!==spentPrev){
    g10bAddEvent(g,{at:now,kind:'slot',amount:spentNow-spentPrev,
      from:spentPrev,to:spentNow,tempFrom:snap.temp,tempTo:snap.temp,
      note:snap.slots.map(function(v,i){
        return v?(i+1)+'° spesi '+v:'';}).filter(Boolean).join(' · ')});
    changed=true;
  }
  if(changed) save();
}
setInterval(function(){
  if(document.visibilityState!=='hidden') g10bSafe(g10bObserve);
},1200);
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='hidden') g10bSafe(g10bObserve);
});

function g10bDiaryStats(g){
  var rolls=g.rolls, ev=g.hpEvents;
  var sum=function(kind){ return ev.filter(function(e){return e.kind===kind;})
    .reduce(function(a,e){return a+Math.abs(e.amount);},0); };
  var totals=rolls.map(function(r){return r.total;});
  var nat20=rolls.filter(function(r){return r.raw===20;}).length,
      nat1=rolls.filter(function(r){return r.raw===1;}).length;
  return {rolls:rolls.length,
    avg:totals.length?totals.reduce(function(a,v){return a+v;},0)/totals.length:null,
    max:totals.length?Math.max.apply(null,totals):null,
    min:totals.length?Math.min.apply(null,totals):null,
    nat20:nat20,nat1:nat1,
    damage:sum('danno'),healing:sum('cura'),temp:sum('temporanei'),
    slotsUsed:ev.filter(function(e){return e.kind==='slot'&&e.amount>0;})
      .reduce(function(a,e){return a+e.amount;},0),
    zeroHp:ev.some(function(e){return e.kind==='danno'&&e.to===0;})};
}
function g10bEventText(e){
  var pf='PF '+e.from+' → '+e.to
    +(e.tempFrom!==e.tempTo?' · temp. '+e.tempFrom+' → '+e.tempTo:'');
  if(e.kind==='danno') return 'Danni '+Math.abs(e.amount)+' ('+pf+')';
  if(e.kind==='cura') return 'Cura +'+Math.abs(e.amount)+' ('+pf+')'
    +(e.note?' · '+e.note:'');
  if(e.kind==='temporanei') return 'PF temporanei +'+Math.abs(e.amount)
    +' ('+pf+')';
  if(e.kind==='massimi') return 'PF massimi '+(e.amount>0?'+':'')+e.amount
    +' ('+(e.note||pf)+')';
  if(e.kind==='slot') return e.amount>0
    ? 'Slot usati: '+e.amount+(e.note?' ('+e.note+')':'')
    : 'Slot recuperati: '+Math.abs(e.amount);
  return e.kind+' '+e.amount;
}
function g10bDiaryText(){
  var c=C(), g=g10bChar(), st=g10bDiaryStats(g);
  var lines=['— Diario di sessione · '
    +new Date().toLocaleDateString('it-IT')
    +' · '+(c.name||'Senza nome')+' —'];
  if(g.sessionStartedAt)
    lines.push('Registrazione da: '+g10bWhen(g.sessionStartedAt));
  lines.push('PF finali: '+c.hpCurrent+'/'+c.hpMax
    +(c.hpTemp?' (+'+c.hpTemp+' temporanei)':'')
    +' · Round combattimento: '+(state.combatRound||0));
  var slots=(c.slotsTotal||[]).map(function(t,i){
    return t?(i+1)+'° liberi '+(t-(c.slotsSpent[i]||0))+'/'+t:'';})
    .filter(Boolean).join(' · ');
  if(slots) lines.push('Slot: '+slots);
  lines.push('Tiri registrati: '+st.rolls
    +(st.avg!=null?' · media '+st.avg.toFixed(1)
      +' · max '+st.max+' · min '+st.min:'')
    +(st.nat20?' · 20 naturali '+st.nat20:'')
    +(st.nat1?' · 1 naturali '+st.nat1:''));
  lines.push('Danni subiti: '+st.damage+' · Cure ricevute: '+st.healing
    +(st.temp?' · PF temporanei guadagnati: '+st.temp:'')
    +' · Slot usati: '+st.slotsUsed
    +(st.zeroHp?' · Sceso a 0 PF':''));
  if(g.hpEvents.length){
    lines.push('Eventi:');
    g.hpEvents.forEach(function(e){
      lines.push('· '+g10bTime(e.at)+' '+g10bEventText(e)); });
  }
  if(g.rolls.length){
    lines.push('Tiri:');
    g.rolls.forEach(function(r){
      lines.push('· '+g10bTime(r.at)+' '+r.label+': '+r.total
        +(r.detail?' ('+r.detail+')':''));
    });
  }
  if(!g.hpEvents.length&&!g.rolls.length)
    lines.push('Nessun tiro o variazione PF registrati da quando '
      +'il diario è attivo su questo personaggio.');
  return lines.join('\n');
}
function g10bSaveDiaryToNotes(){
  var c=C(), g=g10bChar(), text=g10bDiaryText();
  var cur=String(c.sessionNotes||'');
  var next=(cur?cur.replace(/\n*$/,'\n\n'):'')+text+'\n';
  if(next.length>30000){
    g10bToast('Note di sessione quasi piene (30.000 caratteri): '
      +'diario non aggiunto. Copialo o accorcia le note.');
    return false;
  }
  g10bSafe(function(){ if(typeof pushUndoOnce==='function')
    pushUndoOnce('diario nelle note'); });
  if(typeof update==='function')
    update(function(ch){ ch.sessionNotes=next; });
  else { c.sessionNotes=next; save(true); }
  g.diarySavedAt=Date.now();
  g.endCheck.done.notes=true;
  save(true);
  g10bToast('Diario salvato nelle note di sessione con la data di oggi.');
  return true;
}

/* ---------- 4) Fine sessione ---------- */
function g10bEndReasons(){
  var c=C(), s=g10bSettings(), r=s.endReminder, out=[];
  var backupAge=state.lastBackupAt?Date.now()-state.lastBackupAt:null;
  if(backupAge==null) out.push({key:'backup',
    text:'Nessun backup esportato finora.'});
  else if(backupAge>r.backupDays*24*3600*1000) out.push({key:'backup',
    text:'Ultimo backup: '+g10bWhen(state.lastBackupAt)
      +' (oltre '+r.backupDays+' giorni).'});
  if(c.hpMax>0&&c.hpCurrent<=Math.max(0,Math.floor(c.hpMax*r.lowHpPct/100)))
    out.push({key:'hp',text:'PF bassi: '+c.hpCurrent+'/'+c.hpMax+'.'});
  var g=g10bChar();
  var notesToday=g.diarySavedAt&&g10bDay(g.diarySavedAt)===g10bDay();
  if(!String(c.sessionNotes||'').trim()&&!notesToday)
    out.push({key:'notes',text:'Note di sessione vuote.'});
  else if(!notesToday&&g.lastEndAt&&g10bDay(g.lastEndAt)!==g10bDay())
    out.push({key:'notes',
      text:'Nessun diario/note di oggi salvati finora.'});
  return out;
}
function g10bHasActivityToday(){
  var g=g10bChar(), today=g10bDay();
  return g.rolls.some(function(r){return g10bDay(r.at)===today;})
    ||g.hpEvents.some(function(e){return g10bDay(e.at)===today;});
}
function g10bMaybeRemind(){
  var s=g10bSettings(), r=s.endReminder;
  if(!r.enabled||g10bBannerEl) return;
  if(r.lastPromptDay===g10bDay()||Date.now()<r.snoozedUntil) return;
  if(g10bOverlayOpen()) return;
  /* Niente promemoria a freddo: solo se oggi si è giocato davvero
     (tiri o PF registrati), così non disturba all’apertura. */
  if(!g10bHasActivityToday()) return;
  var reasons=g10bEndReasons();
  if(!reasons.length) return;
  r.lastPromptDay=g10bDay(); save();
  var el=document.createElement('div');
  el.className='g10b-banner'; el.setAttribute('role','status');
  el.innerHTML='<strong>Fine sessione?</strong><span>'
    +esc(reasons.map(function(x){return x.text;}).join(' '))
    +'</span><div class="g10b-banner-row">'
    +'<button type="button" class="g10b-banner-main" data-g10b="banner-open">'
    +'Apri checklist</button>'
    +'<button type="button" data-g10b="banner-snooze">Più tardi</button>'
    +'<button type="button" data-g10b="banner-close" '
    +'aria-label="Chiudi promemoria">✕</button></div>';
  document.body.appendChild(el);
  g10bBannerEl=el;
}
function g10bCloseBanner(){
  if(g10bBannerEl){ g10bBannerEl.remove(); g10bBannerEl=null; }
}

/* ---------- Dialogo a sezioni ---------- */
function g10bTabs(){
  var tab=function(key,label){
    return '<button type="button" class="ghost g10b-tab'
      +(g10bSection===key?' g10b-on':'')+'" data-g10b="tab" data-arg="'
      +key+'" aria-pressed="'+(g10bSection===key)+'">'+label+'</button>';
  };
  return '<div class="row g10b-tabs">'+tab('gesti','Gesti')
    +tab('fine','Fine sessione')+tab('diario','Diario')+'</div>';
}
function g10bGesturesHtml(){
  var s=g10bSettings(), g=s.gestures;
  var opts=function(sel){ return G10B_ACTIONS.map(function(a){
    return '<option value="'+a[0]+'"'+(a[0]===sel?' selected':'')+'>'
      +esc(a[1])+'</option>'; }).join(''); };
  var html='<p class="small">I gesti valgono solo sullo <strong>sfondo '
    +'libero</strong> della scheda: mai sulle caselle, mai con la penna '
    +'o con Penna/Gomma attive, mai da zoomato (lì il dito sposta la '
    +'scheda) e mai con finestrella, dialogo, compendio o dadi aperti. '
    +'Pinch-zoom e swipe orizzontale per cambiare pagina restano quelli '
    +'di sempre.</p>'
    +'<div class="row"><span class="grow"><strong>Scorciatoie gesti</strong></span>'
    +'<button type="button" class="ghost" data-g10b="gestures-toggle" '
    +'aria-pressed="'+g.enabled+'">'+(g.enabled?'Attive ◆':'Spente ◇')
    +'</button></div>';
  G10B_GESTURES.forEach(function(row){
    html+='<label class="g10b-field" for="g10b-g-'+row[0]+'">'
      +esc(row[1])+'</label>'
      +'<select class="g10b-select" id="g10b-g-'+row[0]+'" '
      +'data-g10b-gesture="'+row[0]+'"'+(g.enabled?'':' disabled')+'>'
      +opts(g[row[0]])+'</select>'
      +'<p class="small g10b-hint">'+esc(row[2])+'</p>'
      +'<div class="row"><button type="button" class="ghost" '
      +'data-g10b="gesture-test" data-arg="'+row[0]+'"'
      +(g[row[0]]==='none'||!g.enabled?' disabled':'')
      +'>Prova azione</button></div>';
  });
  html+='<div class="row"><button type="button" class="ghost" '
    +'data-g10b="gestures-reset">Ripristina predefiniti</button></div>';
  return html;
}
function g10bFineHtml(){
  var c=C(), g=g10bChar(), s=g10bSettings(), r=s.endReminder;
  var done=g.endCheck.done, reasons=g10bEndReasons();
  var reasonFor=function(k){ var x=reasons.filter(function(y){
    return y.key===k;})[0]; return x?x.text:''; };
  var backupToday=state.lastBackupAt
    &&g10bDay(state.lastBackupAt)===g10bDay();
  var slots=(c.slotsTotal||[]).map(function(t,i){
    return t?(i+1)+'° liberi '+(t-(c.slotsSpent[i]||0))+'/'+t:'';})
    .filter(Boolean).join(' · ')||'nessuno slot impostato';
  var notesLen=String(c.sessionNotes||'').trim().length;
  var item=function(key,title,detail,buttons){
    var ok=!!done[key];
    return '<div class="g10b-check'+(ok?' g10b-done':'')+'">'
      +'<label class="g10b-check-head"><input type="checkbox" '
      +'data-g10b-check="'+key+'"'+(ok?' checked':'')+'>'
      +'<span><strong>'+esc(title)+'</strong></span></label>'
      +'<p class="small">'+detail+'</p>'
      +(buttons?'<div class="row">'+buttons+'</div>':'')+'</div>';
  };
  var html='<p class="small">Checklist di chiusura per <strong>'
    +esc(c.name||'Senza nome')+'</strong>: si azzera ogni giorno, '
    +'le spunte restano su questo personaggio.</p>';
  html+=item('backup','Backup esportato',
    'Ultimo backup: '+esc(g10bWhen(state.lastBackupAt))+'.'
    +(reasonFor('backup')?' <strong>'+esc(reasonFor('backup'))+'</strong>':'')
    +(backupToday?' Esportato oggi ✓':''),
    '<button type="button" class="ghost" data-menu="export" '
    +'data-g10b="backup-export">Esporta backup ora</button>');
  html+=item('notes','Note / diario di oggi',
    notesLen?('Note presenti ('+notesLen+' caratteri).'
      +(g.diarySavedAt?' Diario salvato: '+esc(g10bWhen(g.diarySavedAt))+'.':''))
      :'<strong>Note di sessione vuote.</strong>',
    '<button type="button" class="ghost" data-g10b="diary-to-notes">'
    +'Salva diario nelle note</button>'
    +'<button type="button" class="ghost" data-g10b="tab" data-arg="diario">'
    +'Vedi diario</button>');
  html+='<label class="g10b-field" for="g10b-quick-note">Nota rapida '
    +'da aggiungere alle note di sessione</label>'
    +'<textarea class="g10b-textarea" id="g10b-quick-note" rows="2" '
    +'placeholder="Es. Ci siamo fermati davanti alla porta sigillata…">'
    +'</textarea><div class="row"><button type="button" class="ghost" '
    +'data-g10b="quick-note-save">Aggiungi nota con data</button></div>';
  html+=item('hp','Punti Ferita controllati',
    'PF '+c.hpCurrent+'/'+c.hpMax
    +(c.hpTemp?' (+'+c.hpTemp+' temporanei)':'')+'.'
    +(reasonFor('hp')?' <strong>'+esc(reasonFor('hp'))
      +' Valuta riposo o cure prima di chiudere.</strong>':''),
    '<button type="button" class="ghost" data-g10b="open-pf">'
    +'Apri PF e riposi</button>');
  html+=item('slots','Slot incantesimo controllati',
    'Slot: '+esc(slots)+'.',
    '<button type="button" class="ghost" data-g10b="open-slot">'
    +'Apri slot</button>');
  var all=['backup','notes','hp','slots'].every(function(k){return done[k];});
  html+='<div class="row"><button type="button" class="act" '
    +'data-g10b="end-complete">'
    +(all?'Completa fine sessione ✓':'Completa fine sessione')
    +'</button></div>'
    +(g.lastEndAt?'<p class="small">Ultima fine sessione completata: '
      +esc(g10bWhen(g.lastEndAt))+'.</p>':'');
  html+='<h3>Promemoria automatico</h3>'
    +'<div class="row"><span class="grow">Avvisami a fine giornata di gioco '
    +'se backup vecchio, PF bassi o note vuote (una volta al giorno, '
    +'solo se oggi hai tirato o cambiato PF)</span>'
    +'<button type="button" class="ghost" data-g10b="reminder-toggle" '
    +'aria-pressed="'+r.enabled+'">'+(r.enabled?'Attivo ◆':'Spento ◇')
    +'</button></div>'
    +'<label class="g10b-field" for="g10b-backup-days">Backup considerato '
    +'vecchio dopo (giorni)</label>'
    +'<input class="g10b-input" type="number" id="g10b-backup-days" '
    +'min="1" max="90" value="'+r.backupDays+'" data-g10b-setting="backupDays">'
    +'<label class="g10b-field" for="g10b-lowhp">PF bassi sotto il '
    +'(% dei massimi)</label>'
    +'<input class="g10b-input" type="number" id="g10b-lowhp" '
    +'min="0" max="90" value="'+r.lowHpPct+'" data-g10b-setting="lowHpPct">';
  return html;
}
function g10bDiarioHtml(){
  var c=C(), g=g10bChar(), st=g10bDiaryStats(g);
  var html='<p class="small">Riepilogo dai tiri e dalle variazioni PF '
    +'<strong>registrati da quando il diario è attivo</strong> su '
    +esc(c.name||'Senza nome')
    +(g.sessionStartedAt?' (dal '+esc(g10bWhen(g.sessionStartedAt))+')':'')
    +'. Il registro tiri della scheda tiene solo gli ultimi '
    +(state.rollLog||[]).length+' tiri e senza orari: quelli vecchi '
    +'non sono ricostruibili.</p>';
  html+='<div class="g10b-stats">'
    +'<span>Tiri <strong>'+st.rolls+'</strong></span>'
    +(st.avg!=null?'<span>Media <strong>'+st.avg.toFixed(1)+'</strong></span>'
      +'<span>Max <strong>'+st.max+'</strong></span>'
      +'<span>Min <strong>'+st.min+'</strong></span>':'')
    +(st.nat20?'<span>20 naturali <strong>'+st.nat20+'</strong></span>':'')
    +(st.nat1?'<span>1 naturali <strong>'+st.nat1+'</strong></span>':'')
    +'<span>Danni <strong>'+st.damage+'</strong></span>'
    +'<span>Cure <strong>'+st.healing+'</strong></span>'
    +'<span>Slot usati <strong>'+st.slotsUsed+'</strong></span>'
    +(st.zeroHp?'<span><strong>Sceso a 0 PF</strong></span>':'')
    +'</div>';
  html+='<label class="g10b-field" for="g10b-diary-text">Diario '
    +'(anteprima, modificabile prima di copiarlo)</label>'
    +'<textarea class="g10b-textarea g10b-diary" id="g10b-diary-text" '
    +'rows="12">'+esc(g10bDiaryText())+'</textarea>'
    +'<div class="row">'
    +'<button type="button" class="act" data-g10b="diary-to-notes">'
    +'Salva nelle note con data</button>'
    +'<button type="button" class="ghost" data-g10b="diary-copy">'
    +'Copia diario</button></div>'
    +'<div class="row"><button type="button" class="ghost" '
    +'data-g10b="diary-reset">'
    +(g10bResetArmed?'Tocca di nuovo: azzera registrazione e riparti da ora'
      :'Nuova sessione: azzera registrazione')
    +'</button></div>'
    +'<p class="small">L’azzeramento cancella solo tiri/eventi del '
    +'diario, non personaggi, note o registro tiri.</p>';
  return html;
}
function g10bOpen(section){
  if(section===3||section==='3') section='gesti';
  if(section===4||section==='4') section='fine';
  if(section===5||section==='5') section='diario';
  if(['gesti','fine','diario'].indexOf(section)>=0) g10bSection=section;
  g10bObserve();
  var titles={gesti:'Scorciatoie gesti',fine:'Fine sessione',
    diario:'Diario di sessione'};
  var body=g10bSection==='gesti'?g10bGesturesHtml()
    :g10bSection==='fine'?g10bFineHtml():g10bDiarioHtml();
  showDialog('<div class="g10b-wrap"><h2>'+titles[g10bSection]+'</h2>'
    +g10bTabs()+body
    +'<div class="row"><button type="button" class="act" '
    +'data-g10b="close">Chiudi</button></div></div>');
}

/* ---------- Eventi dialogo/banner (delegati, una volta sola) ---------- */
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-g10b]');
  if(!b) return;
  var act=b.dataset.g10b, arg=b.dataset.arg;
  if(act==='tab'){ g10bResetArmed=false; g10bOpen(arg); }
  else if(act==='close'){ closeDialog(false); }
  else if(act==='open'){ g10bOpen(arg); }
  else if(act==='gestures-toggle'){
    var g=g10bSettings().gestures; g.enabled=!g.enabled;
    g10bPersist(); g10bOpen('gesti');
    g10bToast(g.enabled?'Scorciatoie gesti attive.':'Scorciatoie gesti spente.');
  }
  else if(act==='gestures-reset'){
    var gg=g10bSettings().gestures;
    Object.keys(G10B_DEFAULTS).forEach(function(k){ gg[k]=G10B_DEFAULTS[k]; });
    gg.enabled=true; g10bPersist(); g10bOpen('gesti');
  }
  else if(act==='gesture-test'){
    g10bRunAction(g10bSettings().gestures[arg]);
  }
  else if(act==='reminder-toggle'){
    var r=g10bSettings().endReminder; r.enabled=!r.enabled;
    if(!r.enabled) g10bCloseBanner();
    g10bPersist(); g10bOpen('fine');
  }
  else if(act==='backup-export'){
    /* L’export vero lo fa il gestore base [data-menu=export]:
       qui si segna solo la spunta e si riapre aggiornata. */
    setTimeout(function(){
      var g2=g10bChar();
      if(state.lastBackupAt&&g10bDay(state.lastBackupAt)===g10bDay())
        g2.endCheck.done.backup=true;
      save(); g10bOpen('fine');
    },350);
  }
  else if(act==='quick-note-save'){
    var ta=$('g10b-quick-note'), v=ta?ta.value.trim():'';
    if(!v){ g10bToast('Scrivi prima la nota rapida.'); return; }
    var c=C(), cur=String(c.sessionNotes||'');
    var next=(cur?cur.replace(/\n*$/,'\n'):'')
      +'— '+new Date().toLocaleString('it-IT')+' — '+v+'\n';
    if(next.length>30000){ g10bToast('Note quasi piene: nota non aggiunta.'); return; }
    g10bSafe(function(){ if(typeof pushUndoOnce==='function')
      pushUndoOnce('note di sessione'); });
    if(typeof update==='function')
      update(function(ch){ ch.sessionNotes=next; });
    else { c.sessionNotes=next; save(true); }
    g10bChar().endCheck.done.notes=true; save(true);
    g10bToast('Nota aggiunta alle note di sessione.');
    g10bOpen('fine');
  }
  else if(act==='open-pf'||act==='open-slot'){
    var c2=C(), id='pf';
    if(act==='open-slot'){
      var lv=(c2.slotsTotal||[]).findIndex(function(t){return t>0;});
      if(lv<0){ g10bToast('Nessuno slot impostato per questo personaggio.'); return; }
      id='slot-'+(lv+1);
    }
    closeDialog(false,{keepHistory:true,keepFocus:true,keepInert:true});
    if(typeof openSheet==='function') openSheet(id);
  }
  else if(act==='diary-to-notes'){
    if(g10bSaveDiaryToNotes()) g10bOpen(g10bSection);
  }
  else if(act==='diary-copy'){
    var ta2=$('g10b-diary-text');
    var text=ta2?ta2.value:g10bDiaryText();
    var done=function(){ g10bToast('Diario copiato.'); };
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done,function(){
        if(ta2){ ta2.focus(); ta2.select(); }
        g10bToast('Copia non riuscita: testo selezionato, copia a mano.');
      });
    else if(ta2){ ta2.focus(); ta2.select();
      g10bToast('Testo selezionato: copialo a mano.'); }
  }
  else if(act==='diary-reset'){
    if(!g10bResetArmed){ g10bResetArmed=true; g10bOpen('diario'); return; }
    g10bResetArmed=false;
    var g3=g10bChar();
    g3.rolls=[]; g3.hpEvents=[]; g3.sessionStartedAt=Date.now();
    g10bBase=g10bSnapshot(); save(true);
    g10bToast('Diario azzerato: registrazione ripartita da ora.');
    g10bOpen('diario');
  }
  else if(act==='end-complete'){
    var g4=g10bChar(), done4=g4.endCheck.done;
    var missing=['backup','notes','hp','slots']
      .filter(function(k){return !done4[k];});
    if(missing.length){
      var names={backup:'backup',notes:'note/diario',hp:'PF',slots:'slot'};
      g10bToast('Manca ancora: '+missing.map(function(k){
        return names[k];}).join(', ')+'. Spunta le voci fatte.');
      return;
    }
    g4.lastEndAt=Date.now(); save(true); g10bCloseBanner();
    closeDialog(false);
    g10bToast('Fine sessione completata. Buon riposo, '
      +(C().name||'avventuriero')+'!');
  }
  else if(act==='banner-open'){ g10bCloseBanner(); g10bOpen('fine'); }
  else if(act==='banner-snooze'){
    g10bSettings().endReminder.snoozedUntil=Date.now()+2*3600*1000;
    g10bSettings().endReminder.lastPromptDay='';
    save(); g10bCloseBanner();
    g10bToast('Promemoria rimandato di 2 ore.');
  }
  else if(act==='banner-close'){ g10bCloseBanner(); }
});
document.addEventListener('change',function(e){
  var t=e.target; if(!t||!t.dataset) return;
  if(t.dataset.g10bGesture){
    g10bSettings().gestures[t.dataset.g10bGesture]=t.value;
    g10bPersist(); g10bOpen('gesti');
    var label=G10B_ACTIONS.filter(function(a){return a[0]===t.value;})[0];
    g10bToast('Gesto assegnato: '+(label?label[1]:t.value)+'.');
  }else if(t.dataset.g10bCheck){
    g10bChar().endCheck.done[t.dataset.g10bCheck]=!!t.checked;
    save(); g10bOpen('fine');
  }else if(t.dataset.g10bSetting){
    var r=g10bSettings().endReminder;
    r[t.dataset.g10bSetting]=g10bNum(t.value,r[t.dataset.g10bSetting]);
    g10bPersist(); g10bOpen('fine');
  }
});

/* ---------- Ingressi nei dialoghi esistenti ---------- */
function g10bInject(){
  var dlg=$('dialog'); if(!dlg||dlg.hidden) return;
  if(dlg.querySelector('[data-g10b-inject]')) return;
  var h2=dlg.querySelector('h2'); if(!h2) return;
  var title=h2.textContent.trim();
  if(title!=='Strumenti e aggiunte'&&title!=='Personaggi') return;
  var sec=document.createElement('div');
  sec.dataset.g10bInject='1';
  sec.innerHTML='<h3>Gesti, fine sessione e diario</h3><div class="row">'
    +'<button type="button" class="ghost" data-g10b="open" data-arg="gesti">'
    +'Scorciatoie gesti</button>'
    +'<button type="button" class="ghost" data-g10b="open" data-arg="fine">'
    +'Fine sessione</button>'
    +'<button type="button" class="ghost" data-g10b="open" data-arg="diario">'
    +'Diario di sessione</button></div>';
  var closeRow=[].slice.call(dlg.querySelectorAll('.row')).filter(
    function(r){ return r.querySelector('[onclick*="closeDialog"]'); })[0];
  if(closeRow) dlg.insertBefore(sec,closeRow); else dlg.appendChild(sec);
}
function g10bInit(){
  g10bSettings(); g10bChar();
  g10bBase=g10bSnapshot();
  var g=g10bChar();
  if(g&&!g.sessionStartedAt){ g.sessionStartedAt=Date.now(); save(); }
  var dlg=$('dialog');
  if(dlg&&window.MutationObserver)
    new MutationObserver(function(){ g10bSafe(g10bInject); })
      .observe(dlg,{childList:true});
  /* Promemoria: controllo ritardato e poi ogni 30 minuti. */
  setTimeout(function(){ g10bSafe(g10bMaybeRemind); },9000);
  setInterval(function(){ g10bSafe(g10bMaybeRemind); },30*60*1000);
}
window.__g10b={open:g10bOpen,
  settings:function(){return g10bSettings();},
  diaryText:g10bDiaryText,stats:function(){return g10bDiaryStats(g10bChar());},
  endReasons:g10bEndReasons,observe:g10bObserve};
if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',function(){
    setTimeout(g10bInit,0); });
else setTimeout(g10bInit,0);
})();

/* Giro10 modulo c */
/* ============================================================
   Giro 10 · Modulo C — proposte 6, 7, 8, 9
   6 Oggetti magici (sintonia max 3, cariche, ricarica)
   7 Famiglio / compagnia (mini-scheda, danni e cure)
   8 Forma selvatica / evocazioni rapide (PF forma separati)
   9 Multiclase leggero (slot combinati, patto separato)

   Integrazione: incollare in fondo a web/app.js (dopo il giro15)
   e c.css in fondo a web/app.css. Nessuna modifica alla base.
   Globali usati (verificati sulla base giro15): state, C(),
   $ (getElementById), esc, save, showDialog, closeDialog,
   showToast; renderLabels/charVersion solo se presenti.
   Campi personaggio usati: name, clazz (NON class), level,
   armorClass, hpCurrent/hpMax/hpTemp, slotsTotal[9],
   slotsSpent[9], attunement (testo, 3 righe sulla scheda).
   Persistenza: character.vaiTuttoB.giro10 (incluso in backup
   e sync dal contenitore esistente; sanitizeCharacter lo
   conserva intero se <= 400 KB).
   ATTENZIONE integratore: vtBSanitizeCharExtras() scarta le
   chiavi sconosciute e vtBHydrate() (apertura pannello vtB)
   sostituisce vaiTuttoB: giro10 (come giro15) andrebbe perso.
   Qui sotto uno specchio localStorage di recupero; la cura
   vera e' far conservare giro10/giro15 a quel sanitize.
   Entrata: window.__g10c.open(sezione?) con sezione in
   'oggetti'|'famiglio'|'forme'|'multiclase' (default oggetti).
   __g10c.calc(rows) espone il calcolo slot (test/riuso).
   ============================================================ */
(function(){
'use strict';

/* ---------- utilita' ---------- */
const g10cClamp=(v,min,max,def)=>{
  v=Math.round(+v);
  return Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
};
const g10cStr=(v,cap)=>typeof v==='string'?v.slice(0,cap||300):'';
const g10cId=p=>p+'-'+Date.now().toString(36)
  +Math.random().toString(36).slice(2,7);
const g10cVal=id=>{ const el=$(id); return el?el.value:''; };
const g10cNum=id=>g10cClamp(g10cVal(id),0,9999,0);
function g10cRefreshSheet(){
  try{ if(typeof charVersion!=='undefined') charVersion++; }catch(e){}
  try{ if(typeof renderLabels==='function') renderLabels(); }catch(e){}
}

/* ---------- dati: character.vaiTuttoB.giro10 ---------- */
const G10C_MIRROR='scheda-g10c-mirror-v1';
let g10cSection='oggetti', g10cEditId=null, g10cConfirmId=null;
let g10cAmt=1, g10cWarn='';

function g10cBlank(){
  return {items:[],companions:[],forms:[],activeForm:null,classes:[]};
}
function g10cSanItem(r){
  if(!r||typeof r!=='object')return null;
  const max=g10cClamp(r.chargesMax,0,999,0);
  return {id:g10cStr(r.id,60)||g10cId('ogg'),
    name:g10cStr(r.name,120), attune:!!r.attune, attuned:!!r.attuned,
    chargesMax:max, charges:g10cClamp(r.charges,0,max,max),
    recharge:['alba','breve','lungo'].includes(r.recharge)
      ?r.recharge:'nessuna',
    rechargeAmt:g10cClamp(r.rechargeAmt,0,999,0),
    notes:g10cStr(r.notes,500)};
}
function g10cSanComp(r){
  if(!r||typeof r!=='object')return null;
  const max=g10cClamp(r.hpMax,1,9999,1);
  return {id:g10cStr(r.id,60)||g10cId('fam'),
    name:g10cStr(r.name,120), type:g10cStr(r.type,120),
    ac:g10cClamp(r.ac,0,40,10), hpMax:max,
    hp:g10cClamp(r.hp,0,max,max), speed:g10cStr(r.speed,60),
    attacks:g10cStr(r.attacks,500), notes:g10cStr(r.notes,500)};
}
function g10cSanForm(r){
  if(!r||typeof r!=='object')return null;
  return {id:g10cStr(r.id,60)||g10cId('frm'),
    name:g10cStr(r.name,120), hpMax:g10cClamp(r.hpMax,1,9999,1),
    ac:g10cClamp(r.ac,0,40,10), speed:g10cStr(r.speed,60),
    attacks:g10cStr(r.attacks,500), notes:g10cStr(r.notes,500)};
}
const G10C_TYPES=['full','half','halfup','third','pact','none'];
function g10cSanClass(r){
  if(!r||typeof r!=='object')return null;
  return {name:g10cStr(r.name,60),
    level:g10cClamp(r.level,1,20,1),
    type:G10C_TYPES.includes(r.type)?r.type:'none'};
}
function g10cSanitize(raw){
  const g=g10cBlank();
  if(!raw||typeof raw!=='object')return g;
  g.items=(Array.isArray(raw.items)?raw.items:[])
    .slice(0,60).map(g10cSanItem).filter(x=>x&&x.name);
  g.companions=(Array.isArray(raw.companions)?raw.companions:[])
    .slice(0,20).map(g10cSanComp).filter(x=>x&&x.name);
  g.forms=(Array.isArray(raw.forms)?raw.forms:[])
    .slice(0,40).map(g10cSanForm).filter(x=>x&&x.name);
  g.classes=(Array.isArray(raw.classes)?raw.classes:[])
    .slice(0,6).map(g10cSanClass).filter(Boolean);
  const af=raw.activeForm;
  if(af&&typeof af==='object'&&g.forms.some(f=>f.id===af.formId)){
    const form=g.forms.find(f=>f.id===af.formId);
    g.activeForm={formId:af.formId,
      hp:g10cClamp(af.hp,0,form.hpMax,form.hpMax),
      overflow:g10cClamp(af.overflow,0,9999,0)};
  }
  return g;
}
function g10cMirrorKey(c){
  return state.active+'|'+String(c.name||'').trim().toLowerCase();
}
function g10cMirrorRead(){
  try{ return JSON.parse(localStorage.getItem(G10C_MIRROR))||{}; }
  catch(e){ return {}; }
}
function g10cData(){
  const c=C();
  if(!c.vaiTuttoB||typeof c.vaiTuttoB!=='object')c.vaiTuttoB={};
  if(!c.vaiTuttoB.giro10||typeof c.vaiTuttoB.giro10!=='object'){
    /* Recupero specchio: vtBHydrate puo' aver scartato giro10.
       Ripristina solo se manca del tutto (mai sopra dati presenti:
       svuotare le liste lascia l'oggetto, niente resurrezioni). */
    const m=g10cMirrorRead()[g10cMirrorKey(c)];
    c.vaiTuttoB.giro10=g10cSanitize(m);
  }else{
    c.vaiTuttoB.giro10=g10cSanitize(c.vaiTuttoB.giro10);
  }
  return c.vaiTuttoB.giro10;
}
function g10cPersist(sheetChanged){
  const c=C(), g=c.vaiTuttoB.giro10;
  try{
    const all=g10cMirrorRead();
    all[g10cMirrorKey(c)]=g;
    localStorage.setItem(G10C_MIRROR,JSON.stringify(all));
  }catch(e){/* quota: resta il salvataggio principale */}
  save();
  if(sheetChanged)g10cRefreshSheet();
}

/* ---------- 9. Multiclase: calcolo slot (puro, testabile) ----
   Tabella incantatore combinato (livello incantatore 1-20,
   slot di livello 1-9). Tipi dichiarati per classe:
   full = intero (Mago, Chierico, Druido, Bardo, Stregone),
   half = meta' arrotondata giu' (Paladino, Ranger),
   halfup = meta' arrotondata su (Artefice),
   third = un terzo giu' (Cavaliere Mistico, Mistificatore),
   pact = Magia del Patto (Warlock), SEMPRE separata,
   none = non incantatore.
   Con una sola classe incantatrice vale la sua progressione
   (es. Paladino 5 da solo: 4+2, non il combinato 3).        */
const G10C_TABLE=[
  null,
  [2,0,0,0,0,0,0,0,0],[3,0,0,0,0,0,0,0,0],[4,2,0,0,0,0,0,0,0],
  [4,3,0,0,0,0,0,0,0],[4,3,2,0,0,0,0,0,0],[4,3,3,0,0,0,0,0,0],
  [4,3,3,1,0,0,0,0,0],[4,3,3,2,0,0,0,0,0],[4,3,3,3,1,0,0,0,0],
  [4,3,3,3,2,0,0,0,0],[4,3,3,3,2,1,0,0,0],[4,3,3,3,2,1,0,0,0],
  [4,3,3,3,2,1,1,0,0],[4,3,3,3,2,1,1,0,0],[4,3,3,3,2,1,1,1,0],
  [4,3,3,3,2,1,1,1,0],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],
  [4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
const G10C_CAPS=[4,3,3,3,3,2,2,1,1]; /* stessi tetti della base */
function g10cPactSlots(warlockLevel){
  const l=g10cClamp(warlockLevel,0,20,0);
  if(!l)return {count:0,level:0};
  const level=l>=9?5:l>=7?4:l>=5?3:l>=3?2:1;
  const count=l>=17?4:l>=11?3:l>=2?2:1;
  return {count,level};
}
function g10cCalc(rawRows){
  const rows=(Array.isArray(rawRows)?rawRows:[])
    .map(g10cSanClass).filter(Boolean);
  const total=rows.reduce((a,r)=>a+r.level,0);
  const casters=rows.filter(r=>['full','half','halfup','third']
    .includes(r.type));
  const pactLevel=rows.filter(r=>r.type==='pact')
    .reduce((a,r)=>a+r.level,0);
  let casterLevel=0, single=false;
  if(casters.length===1){
    single=true;
    const r=casters[0];
    casterLevel=r.type==='full'?r.level
      :r.type==='third'?(r.level<3?0:Math.ceil(r.level/3))
      :Math.ceil(r.level/2); /* half e halfup da soli: stessa tabella */
  }else{
    casterLevel=casters.reduce((a,r)=>a+(
      r.type==='full'?r.level
      :r.type==='half'?Math.floor(r.level/2)
      :r.type==='halfup'?Math.ceil(r.level/2)
      :Math.floor(r.level/3)),0);
  }
  const slots=casterLevel>0
    ?G10C_TABLE[Math.min(20,casterLevel)].slice()
    :Array(9).fill(0);
  return {rows,total,casterLevel,single,slots,
    pact:g10cPactSlots(pactLevel),pactLevel};
}

/* ---------- interfaccia: cornice e sezioni ---------- */
const G10C_TABS=[['oggetti','Oggetti magici'],['famiglio','Famiglio'],
  ['forme','Forme'],['multiclase','Multiclase']];
function g10cBtn(act,label,arg,cls){
  return '<button type="button" class="'+(cls||'ghost')
    +'" data-g10c="'+act+'"'
    +(arg!=null?' data-arg="'+esc(arg)+'"':'')+'>'+label+'</button>';
}
function g10cDelBtn(id){
  return g10cConfirmId===id
    ?g10cBtn('del-confirm','Confermi eliminazione?',id,'act')
    :g10cBtn('del','Elimina',id);
}
function g10cHpBar(hp,max){
  const pct=max>0?Math.round(100*hp/max):0;
  return '<div class="g10c-bar" role="img" aria-label="PF '+hp+' di '
    +max+'"><span style="width:'+pct+'%"></span></div>';
}
function g10cAmtRow(label){
  return '<div class="row g10c-amt"><label for="g10c-amt">'+label
    +'</label><input type="number" id="g10c-amt" inputmode="numeric"'
    +' min="0" max="9999" value="'+g10cAmt+'"></div>';
}
function g10cReadAmt(){
  g10cAmt=Math.max(0,g10cNum('g10c-amt'));
  return g10cAmt;
}
function g10cOpen(section){
  if(G10C_TABS.some(t=>t[0]===section))g10cSection=section;
  g10cEditId=null; g10cConfirmId=null; g10cWarn='';
  g10cRender();
}
function g10cRender(){
  const c=C(), g=g10cData();
  const body=g10cSection==='oggetti'?g10cItemsHtml(c,g)
    :g10cSection==='famiglio'?g10cCompHtml(c,g)
    :g10cSection==='forme'?g10cFormsHtml(c,g)
    :g10cMultiHtml(c,g);
  showDialog('<h2>Oggetti, compagni, forme e multiclase</h2>'
    +'<p class="small">'+esc(c.name||'Senza nome')+' · '
    +esc(c.clazz||'classe da definire')+' '+c.level+'° livello</p>'
    +'<div class="row g10c-tabs" role="tablist">'
    +G10C_TABS.map(t=>'<button type="button" role="tab"'
      +' aria-selected="'+(g10cSection===t[0])+'" class="ghost'
      +(g10cSection===t[0]?' g10c-on':'')+'" data-g10c="tab"'
      +' data-arg="'+t[0]+'">'+t[1]+'</button>').join('')
    +'</div>'
    +(g10cWarn?'<p class="g10c-warn" role="alert">'
      +esc(g10cWarn)+'</p>':'')
    +body
    +'<div class="row"><button type="button" class="act"'
    +' onclick="closeDialog(false)">Chiudi</button></div>');
}

/* ---------- 6. Oggetti magici ---------- */
const G10C_RECHARGE={alba:"all'alba",breve:'a riposo breve',
  lungo:'a riposo lungo',nessuna:'nessuna ricarica'};
function g10cAttuned(g){ return g.items.filter(i=>i.attuned); }
function g10cSyncAttunement(c,g){
  /* Le 3 righe Sintonia della scheda seguono gli oggetti in
     sintonia (oltre la terza la scheda non le mostra). */
  c.attunement=g10cAttuned(g).map(i=>i.name).join('\n');
}
function g10cItemsHtml(c,g){
  const att=g10cAttuned(g);
  const edit=g.items.find(i=>i.id===g10cEditId)||null;
  const list=g.items.length?g.items.map(i=>{
    const pips=i.chargesMax>0&&i.chargesMax<=20
      ?'<span class="g10c-pips" aria-hidden="true">'
        +'●'.repeat(i.charges)+'○'.repeat(i.chargesMax-i.charges)
        +'</span> ':'';
    return '<div class="g10c-card"><div class="row">'
      +'<strong class="grow">'+esc(i.name)+'</strong>'
      +(i.attuned?'<span class="g10c-badge">in sintonia ◆</span>'
        :i.attune?'<span class="g10c-badge g10c-dim">richiede sintonia</span>':'')
      +'</div>'
      +(i.chargesMax>0?'<p class="small">'+pips+'Cariche '
        +i.charges+'/'+i.chargesMax+' · ricarica '
        +G10C_RECHARGE[i.recharge]
        +(i.rechargeAmt?' (+'+i.rechargeAmt+')':' (tutte)')+'</p>':'')
      +(i.notes?'<p class="small">'+esc(i.notes)+'</p>':'')
      +'<div class="row">'
      +(i.attune?g10cBtn('attune',i.attuned
          ?'Interrompi sintonia':'Entra in sintonia',i.id):'')
      +(i.chargesMax>0?g10cBtn('charge-use','Usa 1 carica',i.id,
          i.charges>0?'act':'ghost')
        +g10cBtn('charge-plus','+1',i.id)
        +g10cBtn('charge-minus','−1',i.id):'')
      +g10cBtn('edit','Modifica',i.id)+g10cDelBtn(i.id)
      +'</div></div>';
  }).join(''):'<p role="status">Nessun oggetto magico salvato. '
    +'Aggiungilo qui sotto.</p>';
  const f=edit||{name:'',attune:false,chargesMax:0,recharge:'alba',
    rechargeAmt:0,notes:''};
  return '<h3>Oggetti magici</h3>'
    +'<p class="small">In sintonia: <strong>'+att.length+'/3</strong>'
    +(att.length>3?' — oltre il limite consueto (eccezione segnata).':'')
    +' I nomi in sintonia vengono scritti anche nelle righe '
    +'Sintonia della scheda.</p>'
    +list
    +'<div class="row"><span class="grow small">Recupera cariche:</span>'
    +g10cBtn('recharge','Alba','alba')
    +g10cBtn('recharge','Riposo breve','breve')
    +g10cBtn('recharge','Riposo lungo','lungo')+'</div>'
    +'<h3>'+(edit?'Modifica oggetto':'Nuovo oggetto')+'</h3>'
    +'<div class="g10c-form">'
    +'<label>Nome<input type="text" id="g10c-i-name" value="'
    +esc(f.name)+'" placeholder="Es. Bacchetta dei fulmini"></label>'
    +'<label class="g10c-check"><input type="checkbox"'
    +' id="g10c-i-attune"'+(f.attune?' checked':'')
    +'> Richiede sintonia</label>'
    +'<label>Cariche massime (0 = nessuna)'
    +'<input type="number" id="g10c-i-max" inputmode="numeric"'
    +' min="0" max="999" value="'+f.chargesMax+'"></label>'
    +'<label>Ricarica<select id="g10c-i-recharge">'
    +Object.keys(G10C_RECHARGE).map(k=>'<option value="'+k+'"'
      +(f.recharge===k?' selected':'')+'>'
      +G10C_RECHARGE[k]+'</option>').join('')+'</select></label>'
    +'<label>Cariche recuperate (0 = tutte)'
    +'<input type="number" id="g10c-i-amt" inputmode="numeric"'
    +' min="0" max="999" value="'+f.rechargeAmt+'"></label>'
    +'<label>Note<input type="text" id="g10c-i-notes" value="'
    +esc(f.notes)+'" placeholder="Effetto, CD, rarita…"></label>'
    +'</div><div class="row">'
    +g10cBtn('item-save',edit?'Salva modifiche':'Aggiungi oggetto',
      null,'act')
    +(edit?g10cBtn('edit-cancel','Annulla modifica'):'')
    +'</div>';
}

/* ---------- 7. Famiglio / compagnia ---------- */
function g10cCompHtml(c,g){
  const edit=g.companions.find(x=>x.id===g10cEditId)||null;
  const list=g.companions.length?g.companions.map(x=>
    '<div class="g10c-card"><div class="row">'
    +'<strong class="grow">'+esc(x.name)
    +(x.type?' <span class="g10c-dim">· '+esc(x.type)+'</span>':'')
    +'</strong>'
    +(x.hp<=0?'<span class="g10c-badge g10c-bad">a terra</span>':'')
    +'</div>'
    +'<p class="small">CA '+x.ac+' · PF <strong>'+x.hp+'/'+x.hpMax
    +'</strong>'+(x.speed?' · velocita '+esc(x.speed):'')+'</p>'
    +g10cHpBar(x.hp,x.hpMax)
    +(x.attacks?'<p class="small">Attacchi: '+esc(x.attacks)+'</p>':'')
    +(x.notes?'<p class="small">'+esc(x.notes)+'</p>':'')
    +'<div class="row">'
    +g10cBtn('comp-dmg','Danni',x.id,'act')
    +g10cBtn('comp-heal','Cura',x.id)
    +g10cBtn('comp-full','PF pieni',x.id)
    +g10cBtn('edit','Modifica',x.id)+g10cDelBtn(x.id)
    +'</div></div>').join('')
    :'<p role="status">Nessun famiglio o compagno salvato.</p>';
  const f=edit||{name:'',type:'',ac:10,hpMax:1,speed:'',
    attacks:'',notes:''};
  return '<h3>Famiglio e compagnia</h3>'
    +'<p class="small">Mini-scheda con PF propri, separati da '
    +'quelli del personaggio ('+c.hpCurrent+'/'+c.hpMax+').</p>'
    +g10cAmtRow('Danni / cure da applicare')
    +list
    +'<h3>'+(edit?'Modifica compagno':'Nuovo compagno')+'</h3>'
    +'<div class="g10c-form">'
    +'<label>Nome<input type="text" id="g10c-p-name" value="'
    +esc(f.name)+'" placeholder="Es. Gufo, Cavallo, Lupo"></label>'
    +'<label>Tipo<input type="text" id="g10c-p-type" value="'
    +esc(f.type)+'" placeholder="Famiglio, cavalcatura, evocato…"></label>'
    +'<label>CA<input type="number" id="g10c-p-ac"'
    +' inputmode="numeric" min="0" max="40" value="'+f.ac+'"></label>'
    +'<label>PF massimi<input type="number" id="g10c-p-hpmax"'
    +' inputmode="numeric" min="1" max="9999" value="'+f.hpMax+'"></label>'
    +'<label>Velocita<input type="text" id="g10c-p-speed" value="'
    +esc(f.speed)+'" placeholder="Es. 12 m, volo 18 m"></label>'
    +'<label>Attacchi<input type="text" id="g10c-p-attacks" value="'
    +esc(f.attacks)+'" placeholder="Es. Becco +3, 1d4+1"></label>'
    +'<label>Note<input type="text" id="g10c-p-notes" value="'
    +esc(f.notes)+'"></label>'
    +'</div><div class="row">'
    +g10cBtn('comp-save',edit?'Salva modifiche':'Aggiungi compagno',
      null,'act')
    +(edit?g10cBtn('edit-cancel','Annulla modifica'):'')
    +'</div>';
}

/* ---------- 8. Forma selvatica / evocazioni ---------- */
function g10cFormsHtml(c,g){
  const edit=g.forms.find(x=>x.id===g10cEditId)||null;
  const af=g.activeForm;
  const active=af?g.forms.find(x=>x.id===af.formId):null;
  let head='<h3>Forma selvatica ed evocazioni rapide</h3>'
    +'<p class="small">I PF della forma sono separati dai tuoi '
    +'('+c.hpCurrent+'/'+c.hpMax+'): i danni colpiscono prima la '
    +'forma; a 0 PF la forma termina e l\'eccesso puo passare a te.</p>';
  if(active){
    head+='<div class="g10c-card g10c-active"><div class="row">'
      +'<strong class="grow">Forma attiva: '+esc(active.name)
      +'</strong><span class="g10c-badge">CA '+active.ac+'</span></div>'
      +'<p class="small">PF forma <strong>'+af.hp+'/'+active.hpMax
      +'</strong>'+(active.speed?' · velocita '+esc(active.speed):'')
      +(active.attacks?' · '+esc(active.attacks):'')+'</p>'
      +g10cHpBar(af.hp,active.hpMax)
      +(af.overflow>0?'<p class="g10c-warn">Forma a 0 PF: eccesso '
        +af.overflow+' danni da applicare al personaggio.</p>'
        +'<div class="row">'
        +g10cBtn('form-overflow','Applica eccesso a me e termina',
          null,'act')
        +g10cBtn('form-end','Termina senza eccesso')+'</div>'
        :'<div class="row">'
        +g10cBtn('form-dmg','Danni alla forma',null,'act')
        +g10cBtn('form-heal','Cura forma')
        +g10cBtn('form-end','Termina forma')+'</div>')
      +'</div>'+g10cAmtRow('Danni / cure alla forma');
  }
  const list=g.forms.length?g.forms.map(x=>
    '<div class="g10c-card"><div class="row">'
    +'<strong class="grow">'+esc(x.name)+'</strong>'
    +'<span class="small">CA '+x.ac+' · PF '+x.hpMax
    +(x.speed?' · '+esc(x.speed):'')+'</span></div>'
    +(x.attacks?'<p class="small">Attacchi: '+esc(x.attacks)+'</p>':'')
    +(x.notes?'<p class="small">'+esc(x.notes)+'</p>':'')
    +'<div class="row">'
    +(af&&af.formId===x.id
      ?'<span class="g10c-badge">attiva ora</span>'
      :g10cBtn('form-start','Assumi forma',x.id,'act'))
    +g10cBtn('edit','Modifica',x.id)+g10cDelBtn(x.id)
    +'</div></div>').join('')
    :'<p role="status">Nessuna forma salvata. Aggiungila qui sotto '
      +'(orso, lupo, elemento evocato…).</p>';
  const f=edit||{name:'',ac:10,hpMax:1,speed:'',attacks:'',notes:''};
  return head+list
    +'<h3>'+(edit?'Modifica forma':'Nuova forma')+'</h3>'
    +'<div class="g10c-form">'
    +'<label>Nome<input type="text" id="g10c-f-name" value="'
    +esc(f.name)+'" placeholder="Es. Orso bruno"></label>'
    +'<label>CA<input type="number" id="g10c-f-ac"'
    +' inputmode="numeric" min="0" max="40" value="'+f.ac+'"></label>'
    +'<label>PF della forma<input type="number" id="g10c-f-hpmax"'
    +' inputmode="numeric" min="1" max="9999" value="'+f.hpMax+'"></label>'
    +'<label>Velocita<input type="text" id="g10c-f-speed" value="'
    +esc(f.speed)+'"></label>'
    +'<label>Attacchi<input type="text" id="g10c-f-attacks" value="'
    +esc(f.attacks)+'" placeholder="Es. Morso +5, 1d8+4"></label>'
    +'<label>Note<input type="text" id="g10c-f-notes" value="'
    +esc(f.notes)+'"></label>'
    +'</div><div class="row">'
    +g10cBtn('form-save',edit?'Salva modifiche':'Aggiungi forma',
      null,'act')
    +(edit?g10cBtn('edit-cancel','Annulla modifica'):'')
    +'</div>';
}

/* ---------- 9. Multiclase leggero ---------- */
const G10C_TYPE_LABEL={full:'Incantatore intero',
  half:"Meta (giu) · Paladino/Ranger",
  halfup:'Meta (su) · Artefice',
  third:'Un terzo · Cav. Mistico/Mistificatore',
  pact:'Patto · Warlock (separato)',none:'Non incantatore'};
function g10cSeedClasses(c,g){
  if(!g.classes.length)
    g.classes=[{name:g10cStr(c.clazz,60),level:c.level||1,
      type:'full'}];
  return g.classes;
}
function g10cCollectClasses(){
  const rows=[];
  document.querySelectorAll('[data-g10c-row]').forEach(el=>{
    const i=el.getAttribute('data-g10c-row');
    rows.push({name:g10cVal('g10c-m-name-'+i),
      level:g10cClamp(g10cVal('g10c-m-level-'+i),1,20,1),
      type:g10cVal('g10c-m-type-'+i)||'none'});
  });
  return rows.map(g10cSanClass).filter(Boolean);
}
function g10cSlotsText(slots){
  const parts=slots.map((n,i)=>n?n+' di '+ (i+1)+'°':'')
    .filter(Boolean);
  return parts.length?parts.join(' · '):'nessuno slot';
}
function g10cMultiHtml(c,g){
  const rows=g10cSeedClasses(c,g);
  const r=g10cCalc(rows);
  const pactOnly=r.pact.count>0&&r.casterLevel===0;
  return '<h3>Multiclase leggero</h3>'
    +'<p class="small">Classi e livelli: gli slot combinati '
    +'seguono la tabella dell\'incantatore multiclasse '
    +'(intero + meta Paladino/Ranger giu + meta Artefice su '
    +'+ un terzo Cavaliere Mistico/Mistificatore giu). '
    +'Gli slot del Patto (Warlock) restano <strong>separati</strong> '
    +'e non si sommano: ricaricano a riposo breve.</p>'
    +rows.map((row,i)=>
      '<div class="g10c-card" data-g10c-row="'+i+'"><div class="g10c-form">'
      +'<label>Classe<input type="text" id="g10c-m-name-'+i
      +'" value="'+esc(row.name)+'" placeholder="Es. Mago"></label>'
      +'<label>Livello<input type="number" id="g10c-m-level-'+i
      +'" inputmode="numeric" min="1" max="20" value="'
      +row.level+'"></label>'
      +'<label>Tipo di incantatore<select id="g10c-m-type-'+i+'">'
      +G10C_TYPES.map(t=>'<option value="'+t+'"'
        +(row.type===t?' selected':'')+'>'
        +G10C_TYPE_LABEL[t]+'</option>').join('')
      +'</select></label></div>'
      +(rows.length>1?'<div class="row">'
        +g10cBtn('multi-del','Togli classe',i)+'</div>':'')
      +'</div>').join('')
    +'<div class="row">'
    +(rows.length<6?g10cBtn('multi-add','+ Aggiungi classe'):'')
    +g10cBtn('multi-calc','Ricalcola',null,'act')+'</div>'
    +'<div class="g10c-card"><p class="small">Livello totale: '
    +'<strong>'+r.total+'</strong>'
    +(r.total>20?' <span class="g10c-bad">(oltre 20: controlla '
      +'i livelli)</span>':'')
    +' · livello incantatore: <strong>'+r.casterLevel+'</strong>'
    +(r.single&&r.casterLevel?' (una sola classe incantatrice: '
      +'vale la sua progressione)':'')
    +'</p><p class="small">Slot combinati: <strong>'
    +g10cSlotsText(r.slots)+'</strong></p>'
    +(r.pact.count?'<p class="small">Slot del Patto (separati): '
      +'<strong>'+r.pact.count+' di '+r.pact.level+'°</strong>'
      +' · riposo breve</p>':'')
    +'<p class="small">Sulla scheda ora: '
    +g10cSlotsText(c.slotsTotal||[])+'.</p>'
    +'<p class="small">Correggi pure i numeri prima di applicare: '
    +'quello che applichi resta modificabile dalla scheda.</p>'
    +'<div class="g10c-slots">'
    +r.slots.map((n,i)=>'<label>'+(i+1)+'°'
      +'<input type="number" id="g10c-m-slot-'+i
      +'" inputmode="numeric" min="0" max="'+G10C_CAPS[i]
      +'" value="'+n+'"></label>').join('')
    +'</div><div class="row">'
    +g10cBtn('multi-apply','Applica slot alla scheda',null,'act')
    +(pactOnly?g10cBtn('multi-apply-pact',
      'Applica slot del Patto (unico incantatore)'):'')
    +'</div><div class="row">'
    +g10cBtn('multi-apply-class',
      'Aggiorna anche classe e livello sulla scheda')
    +'</div></div>';
}

/* ---------- azioni ---------- */
function g10cAfter(msg,sheetChanged){
  g10cPersist(!!sheetChanged);
  if(msg)showToast(msg);
  g10cRender();
}
document.addEventListener('click',e=>{
  const btn=e.target.closest&&e.target.closest('[data-g10c]');
  if(!btn)return;
  const act=btn.getAttribute('data-g10c');
  const arg=btn.getAttribute('data-arg');
  const c=C(); if(!c)return;
  const g=g10cData();
  if(act!=='del')g10cConfirmId=null;
  if(act!=='attune-force')g10cWarn='';

  if(act==='tab'){ g10cSection=arg; g10cEditId=null; g10cRender(); }
  else if(act==='edit'){ g10cEditId=arg; g10cRender(); }
  else if(act==='edit-cancel'){ g10cEditId=null; g10cRender(); }
  else if(act==='del'){ g10cConfirmId=arg; g10cRender(); }
  else if(act==='del-confirm'){
    let sheet=false;
    g.items=g.items.filter(i=>i.id!==arg);
    g.companions=g.companions.filter(i=>i.id!==arg);
    g.forms=g.forms.filter(i=>i.id!==arg);
    if(g.activeForm&&g.activeForm.formId===arg)g.activeForm=null;
    g10cSyncAttunement(c,g); sheet=true;
    g10cEditId=null; g10cConfirmId=null;
    g10cAfter('Eliminato.',sheet);
  }

  /* 6 oggetti */
  else if(act==='item-save'){
    const name=g10cVal('g10c-i-name').trim();
    if(!name){ g10cWarn='Dai un nome all\'oggetto.'; g10cRender(); return; }
    const max=g10cClamp(g10cVal('g10c-i-max'),0,999,0);
    const old=g.items.find(i=>i.id===g10cEditId);
    const item=g10cSanItem({id:old?old.id:g10cId('ogg'),name,
      attune:$('g10c-i-attune')&&$('g10c-i-attune').checked,
      attuned:old?old.attuned:false,chargesMax:max,
      charges:old?Math.min(old.charges,max):max,
      recharge:g10cVal('g10c-i-recharge'),
      rechargeAmt:g10cClamp(g10cVal('g10c-i-amt'),0,999,0),
      notes:g10cVal('g10c-i-notes')});
    if(!item.attune)item.attuned=false;
    if(old)g.items[g.items.indexOf(old)]=item; else g.items.push(item);
    g10cSyncAttunement(c,g); g10cEditId=null;
    g10cAfter('Oggetto salvato: '+name+'.',true);
  }
  else if(act==='attune'||act==='attune-force'){
    const item=g.items.find(i=>i.id===(arg||g10cWarnId));
    if(!item)return;
    if(!item.attuned&&act==='attune'&&g10cAttuned(g).length>=3){
      g10cWarn='Sintonia piena (3/3): interrompi prima la sintonia '
        +'con un altro oggetto. Se hai un\'eccezione (talento, '
        +'oggetto speciale), tocca di nuovo per forzare.';
      g10cWarnId=item.id;
      showToast('Avviso: hai gia 3 oggetti in sintonia.');
      /* secondo tocco sullo stesso pulsante = forza */
      btn.setAttribute('data-g10c','attune-force');
      g10cRender();
      const b=document.querySelector(
        '[data-g10c="attune"][data-arg="'+item.id+'"]');
      if(b){ b.setAttribute('data-g10c','attune-force');
        b.textContent='Forza sintonia (eccezione)'; }
      return;
    }
    item.attuned=!item.attuned; g10cWarnId=null;
    g10cSyncAttunement(c,g);
    g10cAfter(item.attuned?'In sintonia con '+item.name
      +' ('+g10cAttuned(g).length+'/3).'
      :'Sintonia interrotta: '+item.name+'.',true);
  }
  else if(act==='charge-use'||act==='charge-plus'
          ||act==='charge-minus'){
    const item=g.items.find(i=>i.id===arg); if(!item)return;
    if(act==='charge-use'){
      if(item.charges<=0){
        showToast(item.name+': nessuna carica rimasta.'); return; }
      item.charges--;
      g10cAfter(item.name+': carica usata, ne restano '
        +item.charges+'/'+item.chargesMax+'.');
    }else{
      item.charges=g10cClamp(item.charges
        +(act==='charge-plus'?1:-1),0,item.chargesMax,item.charges);
      g10cAfter(item.name+': cariche '+item.charges
        +'/'+item.chargesMax+'.');
    }
  }
  else if(act==='recharge'){
    let n=0;
    g.items.forEach(i=>{
      if(i.recharge===arg&&i.charges<i.chargesMax){
        i.charges=i.rechargeAmt
          ?Math.min(i.chargesMax,i.charges+i.rechargeAmt)
          :i.chargesMax;
        n++;
      }
    });
    g10cAfter(n?'Cariche recuperate ('+G10C_RECHARGE[arg]+') su '
      +n+' oggett'+(n===1?'o':'i')+'.'
      :'Nessun oggetto da ricaricare '+G10C_RECHARGE[arg]+'.');
  }

  /* 7 famiglio */
  else if(act==='comp-save'){
    const name=g10cVal('g10c-p-name').trim();
    if(!name){ g10cWarn='Dai un nome al compagno.'; g10cRender(); return; }
    const max=g10cClamp(g10cVal('g10c-p-hpmax'),1,9999,1);
    const old=g.companions.find(x=>x.id===g10cEditId);
    const comp=g10cSanComp({id:old?old.id:g10cId('fam'),name,
      type:g10cVal('g10c-p-type'),
      ac:g10cClamp(g10cVal('g10c-p-ac'),0,40,10),hpMax:max,
      hp:old?Math.min(old.hp,max):max,
      speed:g10cVal('g10c-p-speed'),
      attacks:g10cVal('g10c-p-attacks'),
      notes:g10cVal('g10c-p-notes')});
    if(old)g.companions[g.companions.indexOf(old)]=comp;
    else g.companions.push(comp);
    g10cEditId=null;
    g10cAfter('Compagno salvato: '+name+'.');
  }
  else if(act==='comp-dmg'||act==='comp-heal'||act==='comp-full'){
    const x=g.companions.find(v=>v.id===arg); if(!x)return;
    const amt=g10cReadAmt();
    if(act==='comp-full')x.hp=x.hpMax;
    else if(act==='comp-dmg')x.hp=Math.max(0,x.hp-amt);
    else x.hp=Math.min(x.hpMax,x.hp+amt);
    g10cAfter(x.name+': PF '+x.hp+'/'+x.hpMax
      +(x.hp<=0?' — a terra!':'.'));
  }

  /* 8 forme */
  else if(act==='form-save'){
    const name=g10cVal('g10c-f-name').trim();
    if(!name){ g10cWarn='Dai un nome alla forma.'; g10cRender(); return; }
    const old=g.forms.find(x=>x.id===g10cEditId);
    const form=g10cSanForm({id:old?old.id:g10cId('frm'),name,
      ac:g10cClamp(g10cVal('g10c-f-ac'),0,40,10),
      hpMax:g10cClamp(g10cVal('g10c-f-hpmax'),1,9999,1),
      speed:g10cVal('g10c-f-speed'),
      attacks:g10cVal('g10c-f-attacks'),
      notes:g10cVal('g10c-f-notes')});
    if(old){
      g.forms[g.forms.indexOf(old)]=form;
      if(g.activeForm&&g.activeForm.formId===form.id)
        g.activeForm.hp=Math.min(g.activeForm.hp,form.hpMax);
    }else g.forms.push(form);
    g10cEditId=null;
    g10cAfter('Forma salvata: '+name+'.');
  }
  else if(act==='form-start'){
    const form=g.forms.find(x=>x.id===arg); if(!form)return;
    const prev=g.activeForm
      ?g.forms.find(x=>x.id===g.activeForm.formId):null;
    g.activeForm={formId:form.id,hp:form.hpMax,overflow:0};
    g10cAfter('Forma assunta: '+form.name+' (PF '+form.hpMax
      +', CA '+form.ac+')'
      +(prev&&prev.id!==form.id?'. La forma precedente ('
        +prev.name+') e terminata.':'.'));
  }
  else if(act==='form-dmg'||act==='form-heal'){
    const af=g.activeForm; if(!af)return;
    const form=g.forms.find(x=>x.id===af.formId); if(!form)return;
    const amt=g10cReadAmt();
    if(act==='form-heal'){
      af.hp=Math.min(form.hpMax,af.hp+amt); af.overflow=0;
      g10cAfter(form.name+': PF forma '+af.hp+'/'+form.hpMax+'.');
    }else if(amt>=af.hp){
      af.overflow=amt-af.hp; af.hp=0;
      g10cAfter(form.name+' a 0 PF: la forma termina'
        +(af.overflow?' con '+af.overflow+' danni in eccesso.':'.'));
    }else{
      af.hp-=amt;
      g10cAfter(form.name+': PF forma '+af.hp+'/'+form.hpMax
        +'. I tuoi PF restano '+c.hpCurrent+'/'+c.hpMax+'.');
    }
  }
  else if(act==='form-overflow'){
    const af=g.activeForm; if(!af)return;
    let dmg=af.overflow;
    const absorbed=Math.min(c.hpTemp||0,dmg);
    c.hpTemp=(c.hpTemp||0)-absorbed; dmg-=absorbed;
    c.hpCurrent=Math.max(0,c.hpCurrent-dmg);
    g.activeForm=null;
    g10cAfter('Eccesso applicato: i tuoi PF sono '
      +c.hpCurrent+'/'+c.hpMax+'. Forma terminata.',true);
  }
  else if(act==='form-end'){
    const form=g.activeForm
      ?g.forms.find(x=>x.id===g.activeForm.formId):null;
    g.activeForm=null;
    g10cAfter('Forma terminata'+(form?': '+form.name:'')
      +'. Torni ai tuoi PF '+c.hpCurrent+'/'+c.hpMax+'.');
  }

  /* 9 multiclase */
  else if(act==='multi-add'||act==='multi-del'
          ||act==='multi-calc'){
    g.classes=g10cCollectClasses();
    if(act==='multi-add'&&g.classes.length<6)
      g.classes.push({name:'',level:1,type:'none'});
    if(act==='multi-del')
      g.classes.splice(g10cClamp(arg,0,5,0),1);
    if(!g.classes.length)g.classes=[{name:'',level:1,type:'full'}];
    g10cPersist(false); g10cRender();
  }
  else if(act==='multi-apply'||act==='multi-apply-pact'){
    g.classes=g10cCollectClasses();
    const r=g10cCalc(g.classes);
    let slots;
    if(act==='multi-apply-pact'){
      slots=Array(9).fill(0);
      if(r.pact.count)slots[r.pact.level-1]=r.pact.count;
    }else{
      slots=r.slots.map((n,i)=>g10cClamp(
        g10cVal('g10c-m-slot-'+i),0,G10C_CAPS[i],n));
    }
    c.slotsTotal=slots;
    c.slotsSpent=(c.slotsSpent||Array(9).fill(0))
      .map((v,i)=>Math.min(v||0,slots[i]));
    g10cAfter('Slot applicati alla scheda: '
      +g10cSlotsText(slots)
      +(r.pact.count&&act!=='multi-apply-pact'
        ?'. Slot del Patto separati: '+r.pact.count+' di '
          +r.pact.level+'° (non sommati).':'.'),true);
  }
  else if(act==='multi-apply-class'){
    g.classes=g10cCollectClasses();
    const r=g10cCalc(g.classes);
    c.level=g10cClamp(r.total,1,20,c.level);
    const label=g.classes.filter(x=>x.name)
      .map(x=>x.name+' '+x.level).join(' / ');
    if(label)c.clazz=label;
    g10cAfter('Scheda aggiornata: '+c.clazz+', livello '
      +c.level+'.',true);
  }
});
let g10cWarnId=null;

window.__g10c={open:g10cOpen,calc:g10cCalc};
})();

/* === giro-next modA.js === */

/* ============================================================
   Giro Next · Modulo A — proposte 1, 2, 3, 4.
   Snippet da incollare in FONDO a web/app.js (dopo g10c),
   CSS compagno in fondo a web/app.css. Nessuna modifica base.
   1) Checklist prova tablet (penna, gesti, sync, offline/PWA,
      dadi, schermo intero) con spunte, note e rilevamenti auto.
   2) Pulizia Strumenti: hub unico cercabile che indicizza le
      voci del dialogo Strumenti + scorciatoie dei moduli noti;
      duplicati evidenti nascosti SOLO nell'hub.
   3) Colpo d'occhio: pillola fissa PF bassi / slot finiti /
      condizioni / concentrazione, toccabile, disattivabile,
      zero layout shift (position:fixed, solo transform/opacity).
   4) Tiri rapidi pinnabili (abilita', salvezze, iniziativa,
      percezione) con vantaggio/svantaggio, registro e toast.
   Persistenza: state.extrasVaiTuttoB.giroNextA (globale:
   checklist, pillola, barra) + C().vaiTuttoB.giroNextA (per
   personaggio: pin). VERIFICA base 310966f: sanitizeCharacter
   e sanitizeExtras conservano i contenitori interi (backup e
   sync li includono), MA vtBSanitizeExtras/vtBSanitizeCharExtras
   hanno whitelist giro15/giro10 e vtBHydrate() scarta
   giroNextA: come g10a/g10c teniamo specchio localStorage e
   riagganciamo l'oggetto a ogni accesso. Cura vera (2 righe,
   a carico integratore): ammettere giroNextA in quei sanitize.
   Globali usati (verificati): state, C(), $, esc, save,
   showDialog, closeDialog, showToast, announce, D, SKILLS,
   ABILITIES, rollD20, logRoll, signed; con guardie: showTools,
   openSheet, openDice, openCompendio, toggleHud,
   toggleFullscreen, showSync, showMaster, vtAOpen/B/C,
   window.g15/__g10a/__g10b/__g10c.
   Ingresso: voce in "Strumenti e aggiunte" (data-gna) +
   window.__gna.open(sezione?).
   ============================================================ */
(function(){
'use strict';

/* ---------- utilita' pure (testabili fuori dal browser) ---------- */
var escA = (typeof esc === 'function') ? esc : function(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(ch){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]; }); };
function gnaNorm(s){
  return String(s || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
function gnaSigned(v){ return (v >= 0 ? '+' : '') + v; }
function gnaIsObj(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }

/* ---------- 4 · catalogo tiri pinnabili ---------- */
var GNA_ABILITIES = ['Forza','Destrezza','Costituzione',
  'Intelligenza','Saggezza','Carisma'];
var GNA_SKILLS = (typeof SKILLS !== 'undefined' && Array.isArray(SKILLS))
  ? SKILLS : [['Atletica',0],['Acrobazia',1],['Furtività',1],
    ['Rapidità di mano',1],['Arcano',3],['Indagare',3],['Natura',3],
    ['Religione',3],['Storia',3],['Addestrare animali',4],
    ['Intuizione',4],['Medicina',4],['Percezione',4],
    ['Sopravvivenza',4],['Inganno',5],['Intimidire',5],
    ['Intrattenere',5],['Persuasione',5]];
/* id stabili: ini, skill:<nome>, save:<indice> */
function gnaCatalog(){
  var out = [{id:'ini', label:'Iniziativa', group:'Rapidi'}];
  GNA_SKILLS.forEach(function(s){
    out.push({id:'skill:' + s[0], label:s[0],
      group:'Abilità · ' + GNA_ABILITIES[s[1]]}); });
  GNA_ABILITIES.forEach(function(a, i){
    out.push({id:'save:' + i, label:'TS ' + a, group:'Tiri salvezza'}); });
  return out;
}
var GNA_CATALOG = gnaCatalog();
var GNA_BY_ID = {};
GNA_CATALOG.forEach(function(x){ GNA_BY_ID[x.id] = x; });
var GNA_DEFAULT_PINS = ['ini', 'skill:Percezione', 'skill:Furtività'];

/* Bonus totale del tiro, esaurimento incluso come nella base
   (D.exhPenalty: -2 per livello, gia' applicato ai tiri scheda). */
function gnaBonus(c, id){
  if(!c || !GNA_BY_ID[id]) return 0;
  var scores = Array.isArray(c.scores) ? c.scores : [10,10,10,10,10,10];
  var prof = +c.profBonus || 0;
  var m = function(i){ return Math.floor(((+scores[i] || 10) - 10) / 2); };
  var base;
  if(id === 'ini')
    base = (c.initiativeOverride != null) ? +c.initiativeOverride : m(1);
  else if(id.indexOf('save:') === 0){
    var i = +id.slice(5);
    base = m(i) + ((c.saveProf || []).indexOf(i) >= 0 ? prof : 0);
  }else{
    var name = id.slice(6);
    var row = GNA_SKILLS.filter(function(s){ return s[0] === name; })[0];
    base = m(row ? row[1] : 4)
      + ((c.skillExpertise || []).indexOf(name) >= 0 ? prof * 2
        : (c.skillProf || []).indexOf(name) >= 0 ? prof : 0);
  }
  return base - 2 * Math.max(0, Math.min(6, +c.exhaustion || 0));
}
/* Calcolo puro del tiro: rolls = dadi gia' estratti (1 o 2). */
function gnaRollCalc(label, bonus, adv, rolls){
  var kept = adv > 0 ? Math.max.apply(null, rolls)
    : adv < 0 ? Math.min.apply(null, rolls) : rolls[0];
  var detail = rolls.length > 1
    ? 'd20 ' + (adv > 0 ? 'vantaggio' : 'svantaggio') + ' ['
      + rolls.join(', ') + '] → ' + kept + ' ' + gnaSigned(bonus)
    : 'd20 ' + kept + ' ' + gnaSigned(bonus);
  return {label:label, detail:detail, total:kept + bonus, raw:kept};
}

/* ---------- 3 · colpo d'occhio: logica pura ---------- */
/* Ritorna [{kind, text, level:'rosso'|'ambra'|'info'}].
   PF: 0 = rosso, <=25% dei massimi = ambra (come la scheda).
   Slot: solo se esistono slot e sono TUTTI spesi. */
function gnaAlerts(c){
  var out = [];
  if(!c) return out;
  var hp = +c.hpCurrent || 0, max = Math.max(1, +c.hpMax || 1);
  if(hp <= 0) out.push({kind:'pf', level:'rosso',
    text:'PF 0/' + max + ' · tiri contro morte'});
  else if(hp <= max / 4) out.push({kind:'pf', level:'ambra',
    text:'PF ' + hp + '/' + max});
  var tot = Array.isArray(c.slotsTotal) ? c.slotsTotal : [];
  var spent = Array.isArray(c.slotsSpent) ? c.slotsSpent : [];
  var has = tot.some(function(t){ return (+t || 0) > 0; });
  var free = tot.reduce(function(n, t, i){
    return n + Math.max(0, (+t || 0) - (+spent[i] || 0)); }, 0);
  if(has && free === 0)
    out.push({kind:'slot', level:'ambra', text:'Slot finiti'});
  var conds = Array.isArray(c.conditions) ? c.conditions : [];
  if(conds.length) out.push({kind:'cond', level:'info',
    text:conds.join(', ')});
  if(c.concentration) out.push({kind:'conc', level:'info',
    text:'Concentrazione: ' + c.concentration});
  if((+c.exhaustion || 0) > 0) out.push({kind:'exh', level:'ambra',
    text:'Esaurimento ' + c.exhaustion});
  return out;
}

/* ---------- 2 · hub: dedupe e ricerca puri ---------- */
/* Chiave duplicato: etichetta normalizzata senza simboli di
   stato (◆◇●), conteggi finali e punteggiatura. */
function gnaDupKey(label){
  return gnaNorm(label).replace(/[◆◇●○]/g, '')
    .replace(/\(\d+\)\s*$/, '').replace(/[….\s]+$/, '').trim(); }
function gnaDedupe(items){
  var seen = {}, out = [];
  (items || []).forEach(function(it){
    if(!it || !it.label) return;
    var k = gnaDupKey(it.label);
    if(!k || seen[k]) return;
    seen[k] = 1; out.push(it); });
  return out;
}
function gnaFilter(items, query){
  var q = gnaNorm(query);
  if(!q) return (items || []).slice();
  return (items || []).filter(function(it){
    return gnaNorm(it.label + ' ' + (it.keywords || '') + ' '
      + (it.group || '')).indexOf(q) >= 0; });
}

/* ---------- 1 · checklist: voci ---------- */
var GNA_CHECKS = [
  ['pen-write', 'Penna: scrittura immediata sulla pagina',
    'Scrivi su una casella: inchiostro fermo finché la penna è poggiata, non pixellato.', 'pen'],
  ['pen-insert', 'Penna: testo nel punto iniziale',
    'Il riconosciuto entra dove hai iniziato a scrivere, non in fondo alla parola rimasta.', null],
  ['pen-erase', 'Gomma: cancella le singole lettere',
    'Slider su Gomma (o tasto S Pen se attivo): via solo le lettere toccate.', null],
  ['slider', 'Slider Mano / Penna / Gomma',
    'Pulsanti fluttuanti: cambio strumento senza fasce alto/basso che coprono la scheda.', null],
  ['gestures', 'Gesti: pinch, pagina, finestrella',
    'Zoom a due dita, cambio pagina, casella che si stacca e torna al suo posto.', null],
  ['fullscreen', 'Schermo intero',
    'Entra ed esci dallo schermo intero: controlli raggiungibili, niente barre bloccanti.', 'fullscreen'],
  ['dice', 'Dadi 3D sulla scheda',
    'Tira 10d20: cadono casualmente sulla scheda, facce giuste, interfaccia minimale.', null],
  ['compendio', 'Compendio: 1.156 voci',
    'Apri il Compendio, cerca un incantesimo, descrizione completa leggibile.', null],
  ['sync', 'Sync telefono ↔ tablet',
    'Collega i due dispositivi e modifica un PF: l’altro si aggiorna.', null],
  ['offline', 'Offline: riapertura senza rete',
    'Modalità aereo, chiudi e riapri: scheda, penna e compendio funzionano.', 'sw'],
  ['pwa', 'PWA installata',
    'Installa da menu browser / Aggiungi a schermata Home e aprila dall’icona.', 'standalone'],
  ['backup', 'Backup esportato',
    'Esporta un backup dal menu Personaggi e conservalo fuori dal tablet.', null]
];
var GNA_CHECK_IDS = {};
GNA_CHECKS.forEach(function(r){ GNA_CHECK_IDS[r[0]] = 1; });

/* ---------- persistenza (specchio + riaggancio) ---------- */
var GNA_MIRROR_KEY = 'scheda-giro-next-a-v1';
var gnaMem = null; /* {global:{...}, chars:{key:{pins,adv}}} */
function gnaGlobalDefaults(){
  return {v:1, glanceOn:true, barOn:true,
    checklist:{done:{}, notes:{}, auto:{}}}; }
function gnaSanitizeGlobal(raw){
  var g = gnaGlobalDefaults();
  if(!gnaIsObj(raw)) return g;
  g.glanceOn = raw.glanceOn !== false;
  g.barOn = raw.barOn !== false;
  var cl = gnaIsObj(raw.checklist) ? raw.checklist : {};
  var done = gnaIsObj(cl.done) ? cl.done : {};
  var notes = gnaIsObj(cl.notes) ? cl.notes : {};
  Object.keys(done).forEach(function(k){
    if(GNA_CHECK_IDS[k] && done[k]) g.checklist.done[k] = +done[k] || 1; });
  Object.keys(notes).forEach(function(k){
    if(GNA_CHECK_IDS[k] && typeof notes[k] === 'string' && notes[k].trim())
      g.checklist.notes[k] = notes[k].slice(0, 300); });
  if(gnaIsObj(cl.auto))
    Object.keys(cl.auto).slice(0, 20).forEach(function(k){
      if(cl.auto[k]) g.checklist.auto[k.slice(0, 40)] = 1; });
  return g;
}
function gnaSanitizeChar(raw){
  var out = {v:1, pins:null, adv:{}};
  if(!gnaIsObj(raw)) return out;
  if(Array.isArray(raw.pins)){
    var seen = {};
    out.pins = raw.pins.filter(function(id){
      if(!GNA_BY_ID[id] || seen[id]) return false;
      seen[id] = 1; return true; }).slice(0, 12);
  }
  if(gnaIsObj(raw.adv))
    Object.keys(raw.adv).forEach(function(id){
      var v = +raw.adv[id];
      if(GNA_BY_ID[id] && (v === 1 || v === -1)) out.adv[id] = v; });
  return out;
}
function gnaCharKey(ch){
  var i = -1;
  try{ if(typeof state !== 'undefined' && state && state.characters)
    i = state.characters.indexOf(ch); }catch(e){}
  return i + '|' + gnaNorm(ch && ch.name);
}
function gnaLoad(){
  if(gnaMem) return gnaMem;
  var mem = {global:null, chars:{}};
  try{
    var raw = localStorage.getItem(GNA_MIRROR_KEY);
    var m = raw ? JSON.parse(raw) : null;
    if(gnaIsObj(m)){
      mem.global = gnaSanitizeGlobal(m.global);
      if(gnaIsObj(m.chars)) Object.keys(m.chars).forEach(function(k){
        mem.chars[k] = gnaSanitizeChar(m.chars[k]); });
    }
  }catch(e){ /* specchio assente o illeggibile */ }
  try{ /* state vince sullo specchio, se non e' stato ripulito */
    var g = state.extrasVaiTuttoB && state.extrasVaiTuttoB.giroNextA;
    if(gnaIsObj(g)) mem.global = gnaSanitizeGlobal(g);
    (state.characters || []).forEach(function(ch){
      var cg = ch && ch.vaiTuttoB && ch.vaiTuttoB.giroNextA;
      if(gnaIsObj(cg)) mem.chars[gnaCharKey(ch)] = gnaSanitizeChar(cg);
    });
  }catch(e){ /* state non pronto: vale lo specchio */ }
  if(!mem.global) mem.global = gnaGlobalDefaults();
  gnaMem = mem;
  return mem;
}
/* Riaggancia giroNextA nei contenitori esistenti (backup/sync
   li includono gia') e restituisce le impostazioni globali. */
function gnaSettings(){
  var mem = gnaLoad();
  try{
    if(!gnaIsObj(state.extrasVaiTuttoB)) state.extrasVaiTuttoB = {};
    state.extrasVaiTuttoB.giroNextA = mem.global;
  }catch(e){}
  return mem.global;
}
function gnaChar(ch){
  var c = ch || ((typeof C === 'function') ? C() : null);
  var mem = gnaLoad();
  var key = gnaCharKey(c);
  if(!mem.chars[key]) mem.chars[key] = gnaSanitizeChar(null);
  var data = mem.chars[key];
  if(data.pins === null) data.pins = GNA_DEFAULT_PINS.slice();
  try{
    if(c){
      if(!gnaIsObj(c.vaiTuttoB)) c.vaiTuttoB = {};
      c.vaiTuttoB.giroNextA = data;
    }
  }catch(e){}
  return data;
}
function gnaPersist(){
  gnaSettings(); gnaChar();
  try{ localStorage.setItem(GNA_MIRROR_KEY, JSON.stringify(gnaMem)); }
  catch(e){ /* quota: resta la persistenza in state */ }
  if(typeof save === 'function'){ try{ save(true); }catch(e){} }
}
function gnaToast(msg){
  if(typeof showToast === 'function') showToast(msg);
  else if(typeof announce === 'function') announce(msg);
}

/* ============================================================
   Da qui in poi serve il DOM: in Node restano solo le pure.
   ============================================================ */
var api = {catalog:gnaCatalog, bonus:gnaBonus, rollCalc:gnaRollCalc,
  alerts:gnaAlerts, dedupe:gnaDedupe, filter:gnaFilter,
  dupKey:gnaDupKey, sanitizeGlobal:gnaSanitizeGlobal,
  sanitizeChar:gnaSanitizeChar, checks:GNA_CHECKS};
if(typeof module !== 'undefined' && module.exports) module.exports = api;
if(typeof document === 'undefined') return;

/* ---------- 1 · rilevamenti automatici ---------- */
function gnaAutoStatus(){
  var auto = gnaSettings().checklist.auto;
  var sw = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  var standalone = false;
  try{ standalone = window.matchMedia('(display-mode: standalone)').matches
    || navigator.standalone === true; }catch(e){}
  return {
    online: navigator.onLine !== false,
    sw: sw,
    swSupported: 'serviceWorker' in navigator,
    pen: !!auto.pen,
    fullscreen: !!(document.fullscreenElement
      || document.webkitFullscreenElement),
    fullscreenSupported: !!(document.documentElement
      && (document.documentElement.requestFullscreen
        || document.documentElement.webkitRequestFullscreen)),
    standalone: standalone
  };
}
function gnaAutoChip(kind){
  var s = gnaAutoStatus();
  if(kind === 'pen') return s.pen ? 'Penna rilevata ✓'
    : 'Penna non ancora vista in questa app';
  if(kind === 'fullscreen') return s.fullscreen ? 'Ora a schermo intero ✓'
    : (s.fullscreenSupported ? 'Schermo intero disponibile'
      : 'Schermo intero non supportato qui');
  if(kind === 'sw') return s.sw ? 'Service worker attivo: offline pronto ✓'
    : (s.swSupported ? 'Service worker non ancora attivo: apri online una volta'
      : 'Service worker non supportato qui');
  if(kind === 'standalone') return s.standalone
    ? 'Aperta come app installata ✓' : 'Aperta dal browser (non installata)';
  return '';
}
function gnaRefreshAutoChips(){
  document.querySelectorAll('[data-gna-auto]').forEach(function(el){
    el.textContent = gnaAutoChip(el.dataset.gnaAuto); });
  var net = document.getElementById('gna-net');
  if(net) net.textContent = gnaAutoStatus().online
    ? 'Rete: online' : 'Rete: offline (ora puoi provare la riapertura)';
}

/* ---------- 1 · checklist ---------- */
var gnaResetArmed = false;
function gnaShowChecklist(){
  var g = gnaSettings(), cl = g.checklist;
  var doneCount = GNA_CHECKS.filter(function(r){
    return cl.done[r[0]]; }).length;
  var html = '<h2>Checklist prova tablet</h2>'
    + '<p class="small">Prova sul Tab S9 FE e spunta: le spunte e le '
    + 'note restano salvate. I rilevamenti automatici aiutano, ma la '
    + 'spunta la metti tu dopo la prova vera.</p>'
    + '<div class="gna-progress" role="progressbar" aria-valuemin="0" '
    + 'aria-valuemax="' + GNA_CHECKS.length + '" aria-valuenow="'
    + doneCount + '" aria-label="Prove completate">'
    + '<span style="width:' + Math.round(100 * doneCount / GNA_CHECKS.length)
    + '%"></span></div>'
    + '<p class="small"><strong>' + doneCount + ' / ' + GNA_CHECKS.length
    + '</strong> · <span id="gna-net"></span></p>';
  GNA_CHECKS.forEach(function(r){
    var id = r[0], done = !!cl.done[id];
    html += '<div class="gna-check' + (done ? ' gna-done' : '') + '">'
      + '<label class="gna-check-main">'
      + '<input type="checkbox" data-gna-check="' + id + '"'
      + (done ? ' checked' : '') + '>'
      + '<span><strong>' + escA(r[1]) + '</strong>'
      + '<small>' + escA(r[2]) + '</small>'
      + (r[3] ? '<small class="gna-auto" data-gna-auto="' + r[3]
          + '"></small>' : '')
      + '</span></label>'
      + '<input type="text" class="gna-note" data-gna-note="' + id
      + '" maxlength="300" placeholder="Nota (facoltativa)…" '
      + 'aria-label="Nota: ' + escA(r[1]) + '" value="'
      + escA(cl.notes[id] || '') + '"></div>';
  });
  html += '<div class="row">'
    + '<button type="button" class="ghost" data-gna="check-reset">'
    + (gnaResetArmed ? 'Tocca ancora per azzerare tutto'
      : 'Azzera checklist') + '</button>'
    + '<button type="button" class="ghost" data-gna="hub">← Novità</button>'
    + '<button type="button" class="act" data-gna="close">Chiudi</button>'
    + '</div>';
  showDialog(html);
  gnaRefreshAutoChips();
  /* Stato SW asincrono: aggiorna solo le chip, mai il dialogo
     (niente perdita di focus mentre scrive una nota). */
  if(navigator.serviceWorker && navigator.serviceWorker.getRegistration)
    navigator.serviceWorker.getRegistration()
      .then(function(){ gnaRefreshAutoChips(); }).catch(function(){});
}

/* ---------- 2 · hub unico cercabile ---------- */
var gnaScraped = []; /* voci catturate dal dialogo Strumenti */
var GNA_SKIP_TOOLS = {'hb-del':1, 'snapshot-restore':1};
function gnaScrapeTools(dlg){
  var items = [];
  dlg.querySelectorAll('button').forEach(function(b){
    if(b.closest('[data-gna-inject]') || b.disabled) return;
    var label = (b.textContent || '').replace(/\s+/g, ' ').trim();
    if(!label || label === 'Chiudi') return;
    var attrs = {};
    ['data-tools','data-g15','data-g10a','data-g10b','data-g10c',
     'data-menu','data-action'].forEach(function(a){
      if(b.hasAttribute(a)) attrs[a] = b.getAttribute(a); });
    if(!Object.keys(attrs).length) return;
    if(attrs['data-tools'] && GNA_SKIP_TOOLS[attrs['data-tools']]) return;
    items.push({label:label, group:'Dagli Strumenti',
      keywords:'strumenti aggiunte', replay:{attrs:attrs,
        arg:b.getAttribute('data-arg') || ''}});
  });
  if(items.length) gnaScraped = items;
}
function gnaKnownShortcuts(){
  var out = [];
  function add(label, group, keywords, fn){
    out.push({label:label, group:group, keywords:keywords,
      run:(typeof fn === 'function') ? fn : null}); }
  add('Checklist prova tablet', 'Novità · Modulo A',
    'penna gomma gesti sync offline pwa dadi schermo intero prova',
    gnaShowChecklist);
  add('Colpo d’occhio: PF, slot, condizioni', 'Novità · Modulo A',
    'pillola avvisi pf bassi slot finiti concentrazione', gnaShowGlance);
  add('Tiri rapidi pinnabili', 'Novità · Modulo A',
    'pin barra iniziativa percezione abilità salvezze vantaggio',
    gnaShowPins);
  add('Dadi', 'Al tavolo', 'dadi tiro 3d', window.openDice);
  add('Compendio', 'Al tavolo', 'incantesimi voci ricerca',
    window.openCompendio);
  add('Modalità combattimento', 'Al tavolo', 'hud combattimento iniziativa',
    function(){ if(typeof toggleHud === 'function'){
      closeDialog(); toggleHud(true); } });
  add('Schermo intero', 'Al tavolo', 'fullscreen tablet',
    window.toggleFullscreen);
  add('Sync telefono ↔ tablet', 'Al tavolo', 'sincronizzazione dispositivi',
    window.showSync);
  add('Vista master', 'Al tavolo', 'master gruppo', window.showMaster);
  add('Strumenti e aggiunte (dialogo originale)', 'Al tavolo',
    'ritratto pdf note homebrew snapshot backup impostazioni',
    window.showTools);
  if(window.g15){
    add('Ricerca globale', 'Moduli', 'cerca voce incantesimo homebrew',
      window.g15.search);
    add('Riposo guidato', 'Moduli', 'riposo breve lungo dadi vita',
      window.g15.rest);
    add('Salita di livello', 'Moduli', 'livello pe competenza',
      window.g15.level);
    add('Armatura e CA', 'Moduli', 'armatura scudo classe armatura',
      window.g15.armor);
    add('Timer del turno', 'Moduli', 'timer turno', window.g15.timer);
    add('Immagini di sessione', 'Moduli', 'immagini mappa foto',
      window.g15.images);
    add('Dimensione del testo', 'Moduli', 'testo grande accessibilità',
      window.g15.text);
    add('Cache e avvio offline', 'Moduli', 'cache offline pwa',
      window.g15.cache);
  }
  if(window.__g10a) add('Ricerca, addestramento e tema', 'Moduli',
    'tema pergamena notte addestramento leggibile', window.__g10a.open);
  if(window.__g10b) add('Gesti, fine sessione e diario', 'Moduli',
    'gesti scorciatoie diario fine sessione', window.__g10b.open);
  if(window.__g10c) add('Oggetti, famiglio, forme, multiclase', 'Moduli',
    'oggetti magici sintonia famiglio forme selvatiche multiclase',
    window.__g10c.open);
  add('Tavolo e interfaccia', 'Moduli', 'interfaccia tavolo',
    window.vtAOpen);
  add('Penna, dadi e compendio (impostazioni)', 'Moduli',
    'penna corsivo dadi set compendio filtri', window.vtBOpen);
  add('Cloud, Drive, QR e storico', 'Moduli', 'cloud drive qr storico',
    window.vtCOpen);
  return out.filter(function(it){ return !!it.run; });
}
var gnaHubItems = [];
function gnaHubListHtml(items){
  if(!items.length)
    return '<p class="small" role="status">Nessuno strumento trovato.</p>';
  var html = '', lastGroup = null;
  items.forEach(function(it){
    if(it.group !== lastGroup){
      lastGroup = it.group;
      html += '<h3 class="gna-hub-group">' + escA(lastGroup) + '</h3>'; }
    html += '<button type="button" class="ghost gna-hub-btn" '
      + 'data-gna-hub="' + gnaHubItems.indexOf(it) + '">'
      + escA(it.label) + '</button>';
  });
  return html;
}
function gnaShowToolsHub(){
  /* Scorciatoie note prima: nel dedupe vincono loro, le voci
     scrape con la stessa etichetta spariscono solo qui. */
  gnaHubItems = gnaDedupe(gnaKnownShortcuts().concat(gnaScraped));
  showDialog('<h2>Strumenti: cerca tutto</h2>'
    + '<p class="small">Un solo elenco cercabile: novità, moduli e voci '
    + 'del dialogo Strumenti, senza doppioni. Il dialogo originale '
    + 'resta com’è.</p>'
    + '<input type="search" id="gna-hub-search" inputmode="search" '
    + 'autocomplete="off" placeholder="Cerca…" '
    + 'aria-label="Cerca negli strumenti">'
    + '<div id="gna-hub-list" class="gna-hub-list">'
    + gnaHubListHtml(gnaHubItems) + '</div>'
    + '<div class="row"><button type="button" class="act" '
    + 'data-gna="close">Chiudi</button></div>');
  var input = document.getElementById('gna-hub-search');
  if(input) input.oninput = function(){
    var list = document.getElementById('gna-hub-list');
    if(list) list.innerHTML = gnaHubListHtml(
      gnaFilter(gnaHubItems, input.value));
  };
}
function gnaReplay(item){
  if(typeof showTools !== 'function'){
    gnaToast('Voce non raggiungibile in questa versione.'); return; }
  showTools();
  var dlg = document.getElementById('dialog');
  if(!dlg) return;
  var found = null;
  dlg.querySelectorAll('button').forEach(function(b){
    if(found) return;
    var ok = Object.keys(item.replay.attrs).every(function(a){
      return b.getAttribute(a) === item.replay.attrs[a]; });
    if(ok && (b.getAttribute('data-arg') || '') === item.replay.arg
       && gnaDupKey(b.textContent) === gnaDupKey(item.label)) found = b;
  });
  if(found) found.click();
  else gnaToast('Voce non più presente negli Strumenti: '
    + 'resta nel dialogo originale.');
}

/* ---------- 3 · colpo d'occhio ---------- */
var gnaPill = null, gnaPillSig = null;
function gnaEnsurePill(){
  if(gnaPill && document.contains(gnaPill)) return gnaPill;
  gnaPill = document.createElement('button');
  gnaPill.type = 'button';
  gnaPill.id = 'gna-glance';
  gnaPill.dataset.gna = 'glance-open';
  gnaPill.hidden = true;
  document.body.appendChild(gnaPill);
  return gnaPill;
}
function gnaRenderGlance(){
  if(!document.body) return;
  var pill = gnaEnsurePill();
  var c = (typeof C === 'function') ? C() : null;
  var alerts = gnaSettings().glanceOn ? gnaAlerts(c) : [];
  var sig = alerts.map(function(a){
    return a.kind + ':' + a.level + ':' + a.text; }).join('|');
  if(sig === gnaPillSig) return;
  gnaPillSig = sig;
  if(!alerts.length){ pill.hidden = true; pill.innerHTML = ''; return; }
  var worst = alerts.some(function(a){ return a.level === 'rosso'; })
    ? 'rosso' : alerts.some(function(a){ return a.level === 'ambra'; })
    ? 'ambra' : 'info';
  pill.className = 'gna-glance gna-glance-' + worst;
  pill.setAttribute('aria-label', 'Colpo d’occhio: '
    + alerts.map(function(a){ return a.text; }).join('. ')
    + '. Tocca per il dettaglio.');
  pill.innerHTML = alerts.map(function(a){
    return '<span class="gna-chip gna-chip-' + a.level + '">'
      + escA(a.text) + '</span>'; }).join('');
  pill.hidden = false;
}
function gnaShowGlance(){
  var c = (typeof C === 'function') ? C() : null;
  var g = gnaSettings();
  var alerts = gnaAlerts(c);
  var slots = '';
  if(c && Array.isArray(c.slotsTotal))
    slots = c.slotsTotal.map(function(t, i){
      return (+t || 0) ? (i + 1) + '°: '
        + Math.max(0, t - (+c.slotsSpent[i] || 0)) + '/' + t : '';
    }).filter(Boolean).join(' · ');
  showDialog('<h2>Colpo d’occhio</h2>'
    + '<p class="small">' + escA((c && c.name) || 'Personaggio')
    + ' · PF ' + (c ? c.hpCurrent + '/' + c.hpMax : '—')
    + (c && c.hpTemp ? ' (+' + c.hpTemp + ' temporanei)' : '')
    + (slots ? ' · Slot liberi ' + escA(slots) : '') + '</p>'
    + (alerts.length
      ? alerts.map(function(a){
          return '<p class="gna-alert gna-alert-' + a.level + '">'
            + escA(a.text) + '</p>'; }).join('')
      : '<p class="small" role="status">Niente da segnalare: PF sopra '
        + 'il 25%, slot disponibili, nessuna condizione o concentrazione.</p>')
    + '<p class="small">La pillola compare da sola sopra la scheda '
    + 'quando serve (PF a 0 o sotto il 25%, slot tutti spesi, '
    + 'condizioni, concentrazione, esaurimento) e sparisce quando '
    + 'rientra tutto. Non sposta mai la scheda.</p>'
    + '<div class="row">'
    + '<button type="button" class="ghost" data-gna="glance-toggle" '
    + 'aria-pressed="' + g.glanceOn + '">Pillola: '
    + (g.glanceOn ? 'attiva ◆' : 'spenta ◇') + '</button>'
    + '<button type="button" class="ghost" data-gna="glance-pf">'
    + 'Apri PF e condizioni</button></div>'
    + '<div class="row"><button type="button" class="ghost" '
    + 'data-gna="hub">← Novità</button>'
    + '<button type="button" class="act" data-gna="close">Chiudi</button>'
    + '</div>');
}

/* ---------- 4 · tiri rapidi pinnabili ---------- */
var gnaBar = null, gnaBarSig = null;
function gnaEnsureBar(){
  if(gnaBar && document.contains(gnaBar)) return gnaBar;
  gnaBar = document.createElement('div');
  gnaBar.id = 'gna-pinbar';
  gnaBar.setAttribute('role', 'group');
  gnaBar.setAttribute('aria-label', 'Tiri rapidi pinnati');
  document.body.appendChild(gnaBar);
  return gnaBar;
}
function gnaRenderBar(){
  if(!document.body) return;
  var bar = gnaEnsureBar();
  var g = gnaSettings(), data = gnaChar();
  var c = (typeof C === 'function') ? C() : null;
  var pins = g.barOn ? data.pins : [];
  var sig = pins.map(function(id){
    return id + ':' + gnaBonus(c, id) + ':' + (data.adv[id] || 0);
  }).join('|') + '#' + (c && c.name);
  if(sig === gnaBarSig) return;
  gnaBarSig = sig;
  if(!pins.length){ bar.hidden = true; bar.innerHTML = ''; return; }
  bar.innerHTML = pins.map(function(id){
    var adv = data.adv[id] || 0;
    var bonus = gnaBonus(c, id);
    return '<button type="button" class="gna-pin" data-gna-pin="'
      + escA(id) + '" aria-label="Tira ' + escA(GNA_BY_ID[id].label)
      + ' ' + gnaSigned(bonus)
      + (adv > 0 ? ' con vantaggio' : adv < 0 ? ' con svantaggio' : '')
      + '">' + escA(GNA_BY_ID[id].label)
      + ' <strong>' + gnaSigned(bonus) + '</strong>'
      + (adv > 0 ? ' <span aria-hidden="true">▲</span>'
        : adv < 0 ? ' <span aria-hidden="true">▼</span>' : '')
      + '</button>';
  }).join('')
    + '<button type="button" class="gna-pin gna-pin-gear" '
    + 'data-gna="pins" aria-label="Gestisci tiri pinnati">⚙</button>';
  bar.hidden = false;
}
function gnaRollPin(id){
  var c = (typeof C === 'function') ? C() : null;
  if(!c || !GNA_BY_ID[id]) return;
  var data = gnaChar(c);
  var adv = data.adv[id] || 0;
  var bonus = gnaBonus(c, id);
  var label = GNA_BY_ID[id].label;
  var r;
  if(typeof rollD20 === 'function') r = rollD20(label, bonus, adv);
  else{
    var rolls = [1 + Math.floor(Math.random() * 20)];
    if(adv) rolls.push(1 + Math.floor(Math.random() * 20));
    r = gnaRollCalc(label, bonus, adv, rolls);
  }
  if(typeof logRoll === 'function') logRoll(r);
  else{
    try{ state.rollLog = [{label:r.label, detail:r.detail,
      total:r.total}].concat(state.rollLog || []).slice(0, 60); }catch(e){}
    if(typeof save === 'function') save();
    if(typeof announce === 'function')
      announce(r.label + ': ' + r.total + '. ' + r.detail);
  }
  gnaToast(r.label + ': ' + r.total + ' (' + r.detail + ')'
    + (r.raw === 20 ? ' · 20 naturale!' : r.raw === 1 ? ' · 1 naturale' : ''));
}
function gnaShowPins(){
  var g = gnaSettings(), data = gnaChar();
  var c = (typeof C === 'function') ? C() : null;
  var html = '<h2>Tiri rapidi pinnabili</h2>'
    + '<p class="small">Barra compatta sopra la scheda per '
    + escA((c && c.name) || 'questo personaggio')
    + ': tocca un pin per tirare d20 + bonus (esaurimento già '
    + 'sottratto). I pin sono per personaggio, massimo 12.</p>'
    + '<div class="row"><button type="button" class="ghost" '
    + 'data-gna="bar-toggle" aria-pressed="' + g.barOn + '">Barra: '
    + (g.barOn ? 'visibile ◆' : 'nascosta ◇') + '</button></div>'
    + '<h3>Pinnati (in ordine)</h3>';
  if(!data.pins.length)
    html += '<p class="small">Nessun pin: aggiungine qui sotto.</p>';
  data.pins.forEach(function(id, i){
    var adv = data.adv[id] || 0;
    html += '<div class="gna-pin-row"><span class="grow"><strong>'
      + escA(GNA_BY_ID[id].label) + '</strong> '
      + gnaSigned(gnaBonus(c, id)) + '</span>'
      + '<button type="button" class="ghost gna-mini" data-gna-adv="'
      + escA(id) + '" aria-label="Vantaggio o svantaggio per '
      + escA(GNA_BY_ID[id].label) + '">'
      + (adv > 0 ? 'Vantaggio ▲' : adv < 0 ? 'Svantaggio ▼' : 'Normale')
      + '</button>'
      + '<button type="button" class="ghost gna-mini" data-gna-move="'
      + i + ':-1" aria-label="Sposta su"'
      + (i === 0 ? ' disabled' : '') + '>↑</button>'
      + '<button type="button" class="ghost gna-mini" data-gna-move="'
      + i + ':1" aria-label="Sposta giù"'
      + (i === data.pins.length - 1 ? ' disabled' : '') + '>↓</button>'
      + '<button type="button" class="ghost gna-mini" data-gna-unpin="'
      + escA(id) + '" aria-label="Rimuovi '
      + escA(GNA_BY_ID[id].label) + '">✕</button></div>';
  });
  html += '<h3>Aggiungi</h3>';
  var lastGroup = null;
  GNA_CATALOG.forEach(function(x){
    if(data.pins.indexOf(x.id) >= 0) return;
    if(x.group !== lastGroup){
      lastGroup = x.group;
      html += '<p class="small gna-group">' + escA(lastGroup) + '</p>'; }
    html += '<button type="button" class="ghost gna-add" data-gna-add="'
      + escA(x.id) + '"' + (data.pins.length >= 12 ? ' disabled' : '')
      + '>+ ' + escA(x.label) + ' ' + gnaSigned(gnaBonus(c, x.id))
      + '</button> ';
  });
  if(c) html += '<p class="small">Percezione passiva: <strong>'
    + (10 + gnaBonus(c, 'skill:Percezione')
       + 2 * Math.max(0, Math.min(6, +c.exhaustion || 0)))
    + '</strong> (senza penalità da esaurimento, come da regole).</p>';
  html += '<div class="row"><button type="button" class="ghost" '
    + 'data-gna="hub">← Novità</button>'
    + '<button type="button" class="act" data-gna="close">Chiudi</button>'
    + '</div>';
  showDialog(html);
}

/* ---------- hub del modulo (home) ---------- */
function gnaShowHome(){
  var g = gnaSettings();
  var cl = g.checklist;
  var doneCount = GNA_CHECKS.filter(function(r){
    return cl.done[r[0]]; }).length;
  showDialog('<h2>Novità · Modulo A</h2>'
    + '<p class="small">Checklist tablet, strumenti cercabili, colpo '
    + 'd’occhio e tiri pinnabili.</p>'
    + '<div class="gna-home">'
    + '<button type="button" class="ghost" data-gna="checklist">'
    + '1 · Checklist prova tablet (' + doneCount + '/'
    + GNA_CHECKS.length + ')</button>'
    + '<button type="button" class="ghost" data-gna="tools-hub">'
    + '2 · Strumenti: cerca tutto</button>'
    + '<button type="button" class="ghost" data-gna="glance">'
    + '3 · Colpo d’occhio (pillola '
    + (g.glanceOn ? 'attiva' : 'spenta') + ')</button>'
    + '<button type="button" class="ghost" data-gna="pins">'
    + '4 · Tiri rapidi pinnabili (barra '
    + (g.barOn ? 'visibile' : 'nascosta') + ')</button>'
    + '</div>'
    + '<div class="row"><button type="button" class="act" '
    + 'data-gna="close">Chiudi</button></div>');
}
function gnaOpen(section){
  if(section === 'checklist') gnaShowChecklist();
  else if(section === 'strumenti' || section === 'tools')
    gnaShowToolsHub();
  else if(section === 'occhio' || section === 'glance') gnaShowGlance();
  else if(section === 'tiri' || section === 'pins') gnaShowPins();
  else gnaShowHome();
}

/* ---------- iniezione negli Strumenti ---------- */
var gnaApplying = false, gnaQueued = false;
function gnaInject(){
  if(gnaApplying) return;
  var dlg = document.getElementById('dialog');
  if(!dlg || dlg.hidden) return;
  var h2 = dlg.querySelector('h2');
  if(!h2 || h2.textContent.trim() !== 'Strumenti e aggiunte') return;
  gnaScrapeTools(dlg);
  if(dlg.querySelector('[data-gna-inject]')) return;
  gnaApplying = true;
  try{
    var sec = document.createElement('div');
    sec.dataset.gnaInject = '1';
    sec.innerHTML = '<h3>Novità · Modulo A</h3>'
      + '<div class="row">'
      + '<button type="button" class="ghost" data-gna="tools-hub">'
      + 'Strumenti: cerca tutto</button>'
      + '<button type="button" class="ghost" data-gna="checklist">'
      + 'Checklist prova tablet</button></div>'
      + '<div class="row">'
      + '<button type="button" class="ghost" data-gna="glance">'
      + 'Colpo d’occhio</button>'
      + '<button type="button" class="ghost" data-gna="pins">'
      + 'Tiri rapidi pinnabili</button></div>';
    var closeRow = null;
    dlg.querySelectorAll('.row').forEach(function(r){
      if(!closeRow && r.querySelector('[onclick*="closeDialog"]'))
        closeRow = r; });
    if(closeRow) dlg.insertBefore(sec, closeRow);
    else dlg.appendChild(sec);
  }catch(e){ /* mai rompere il dialogo per un ingresso */ }
  gnaApplying = false;
}
function gnaQueueInject(){
  if(gnaQueued) return;
  gnaQueued = true;
  var run = function(){ gnaQueued = false; gnaInject(); };
  if(typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
  else setTimeout(run, 0);
}

/* ---------- eventi ---------- */
document.addEventListener('click', function(e){
  var pin = e.target.closest && e.target.closest('[data-gna-pin]');
  if(pin){ gnaRollPin(pin.dataset.gnaPin); return; }
  var hubBtn = e.target.closest && e.target.closest('[data-gna-hub]');
  if(hubBtn){
    var item = gnaHubItems[+hubBtn.dataset.gnaHub];
    if(!item) return;
    if(item.run) item.run();
    else if(item.replay) gnaReplay(item);
    return;
  }
  var add = e.target.closest && e.target.closest('[data-gna-add]');
  if(add && !add.disabled){
    var d1 = gnaChar();
    if(d1.pins.length < 12 && d1.pins.indexOf(add.dataset.gnaAdd) < 0)
      d1.pins.push(add.dataset.gnaAdd);
    gnaPersist(); gnaBarSig = null; gnaRenderBar(); gnaShowPins();
    return;
  }
  var unpin = e.target.closest && e.target.closest('[data-gna-unpin]');
  if(unpin){
    var d2 = gnaChar();
    d2.pins = d2.pins.filter(function(id){
      return id !== unpin.dataset.gnaUnpin; });
    gnaPersist(); gnaBarSig = null; gnaRenderBar(); gnaShowPins();
    return;
  }
  var advBtn = e.target.closest && e.target.closest('[data-gna-adv]');
  if(advBtn){
    var d3 = gnaChar(), id = advBtn.dataset.gnaAdv;
    var cur = d3.adv[id] || 0;
    var next = cur === 0 ? 1 : cur === 1 ? -1 : 0;
    if(next) d3.adv[id] = next; else delete d3.adv[id];
    gnaPersist(); gnaBarSig = null; gnaRenderBar(); gnaShowPins();
    return;
  }
  var move = e.target.closest && e.target.closest('[data-gna-move]');
  if(move && !move.disabled){
    var parts = move.dataset.gnaMove.split(':');
    var i = +parts[0], j = i + (+parts[1]);
    var d4 = gnaChar();
    if(d4.pins[i] && d4.pins[j]){
      var tmp = d4.pins[i]; d4.pins[i] = d4.pins[j]; d4.pins[j] = tmp;
      gnaPersist(); gnaBarSig = null; gnaRenderBar(); gnaShowPins();
    }
    return;
  }
  var b = e.target.closest && e.target.closest('[data-gna]');
  if(!b || b.disabled) return;
  var act = b.dataset.gna;
  if(act === 'hub') gnaShowHome();
  else if(act === 'checklist'){ gnaResetArmed = false; gnaShowChecklist(); }
  else if(act === 'tools-hub') gnaShowToolsHub();
  else if(act === 'glance' || act === 'glance-open') gnaShowGlance();
  else if(act === 'pins') gnaShowPins();
  else if(act === 'close') closeDialog(false);
  else if(act === 'glance-toggle'){
    var g1 = gnaSettings(); g1.glanceOn = !g1.glanceOn;
    gnaPersist(); gnaPillSig = null; gnaRenderGlance(); gnaShowGlance();
    gnaToast(g1.glanceOn ? 'Pillola colpo d’occhio attiva.'
      : 'Pillola colpo d’occhio spenta.');
  }
  else if(act === 'bar-toggle'){
    var g2 = gnaSettings(); g2.barOn = !g2.barOn;
    gnaPersist(); gnaBarSig = null; gnaRenderBar(); gnaShowPins();
  }
  else if(act === 'glance-pf'){
    closeDialog(false);
    if(typeof openSheet === 'function'){
      try{ openSheet('pf'); }catch(e){}
    }else gnaToast('Tocca i Punti Ferita sulla scheda.');
  }
  else if(act === 'check-reset'){
    if(!gnaResetArmed){ gnaResetArmed = true; gnaShowChecklist(); return; }
    gnaResetArmed = false;
    gnaSettings().checklist = {done:{}, notes:{},
      auto:gnaSettings().checklist.auto};
    gnaPersist(); gnaShowChecklist();
    gnaToast('Checklist azzerata (rilevamenti automatici conservati).');
  }
});
document.addEventListener('change', function(e){
  var box = e.target.closest && e.target.closest('[data-gna-check]');
  if(box){
    var cl = gnaSettings().checklist;
    if(box.checked) cl.done[box.dataset.gnaCheck] = Date.now();
    else delete cl.done[box.dataset.gnaCheck];
    gnaPersist();
    var row = box.closest('.gna-check');
    if(row) row.classList.toggle('gna-done', box.checked);
    return;
  }
  var note = e.target.closest && e.target.closest('[data-gna-note]');
  if(note){
    var cl2 = gnaSettings().checklist;
    var v = note.value.trim().slice(0, 300);
    if(v) cl2.notes[note.dataset.gnaNote] = v;
    else delete cl2.notes[note.dataset.gnaNote];
    gnaPersist();
  }
});
/* Penna vista: rilevamento per la checklist, una volta sola. */
document.addEventListener('pointerdown', function(e){
  if(e.pointerType !== 'pen') return;
  var auto = gnaSettings().checklist.auto;
  if(!auto.pen){ auto.pen = 1; gnaPersist(); gnaRefreshAutoChips(); }
}, {capture:true, passive:true});
window.addEventListener('online', gnaRefreshAutoChips);
window.addEventListener('offline', gnaRefreshAutoChips);
document.addEventListener('fullscreenchange', gnaRefreshAutoChips);
document.addEventListener('webkitfullscreenchange', gnaRefreshAutoChips);
document.addEventListener('visibilitychange', function(){
  if(document.visibilityState === 'visible'){
    gnaPillSig = null; gnaBarSig = null;
    gnaRenderGlance(); gnaRenderBar();
  }
});

/* ---------- avvio ---------- */
function gnaInit(){
  gnaSettings(); gnaChar();
  gnaInject(); gnaRenderGlance(); gnaRenderBar();
  /* Aggiornamento periodico leggero: confronto di firma,
     DOM toccato solo quando cambia qualcosa (PF, slot,
     condizioni, concentrazione, personaggio, bonus). */
  setInterval(function(){ gnaRenderGlance(); gnaRenderBar(); }, 1500);
}
var gnaDlg = document.getElementById('dialog');
if(gnaDlg && typeof MutationObserver === 'function')
  new MutationObserver(gnaQueueInject)
    .observe(gnaDlg, {childList:true, subtree:true});
if(document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded',
    function(){ setTimeout(gnaInit, 0); });
else setTimeout(gnaInit, 0);

api.open = gnaOpen;
api.openHub = gnaShowHome;
api.checklist = gnaShowChecklist;
api.toolsHub = gnaShowToolsHub;
api.glance = gnaShowGlance;
api.pins = gnaShowPins;
api.refresh = function(){
  gnaPillSig = null; gnaBarSig = null; gnaRenderGlance(); gnaRenderBar(); };
window.__gna = api;
})();

/* === giro-next modB.js === */
/* ============================================================
   Modulo B — Giro Next, proposte 5-8 (appendibile in fondo ad app.js)
   5 Preparati consigliati · 6 Negozio · 7 Viaggio · 8 Meteo/luce
   Usa solo le globali esistenti: state, C(), $, esc, showDialog,
   closeDialog, save, showToast, renderLabels (+ SPELLS/loadSpells
   se presenti, sempre con typeof: SPELLS e' un `let` dello stesso
   script, quindi visibile qui ma NON su window).
   Persistenza: state.extrasVaiTuttoB.giroNextB[nomePersonaggio]
   (chiave = nome normalizzato; rinominare il personaggio crea una
   nuova scheda modulo, i vecchi dati restano sotto il vecchio nome).
   Prezzi, pesi, suggerimenti e meteo sono generici e dichiarati
   non ufficiali: correggibili in app, il master ha l'ultima parola.
   ============================================================ */
(() => {
'use strict';
if (typeof state === 'undefined' || typeof C !== 'function') return;

/* ---------- utilita' ---------- */
const clamp = (v, lo, hi, dflt) => {
  v = Math.round(+v);
  return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : dflt;
};
const num = (v, lo, hi, dflt) => {
  v = +v;
  return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : dflt;
};
const norm = s => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').trim();
const fmt = (v, dec) => (+v).toLocaleString('it-IT',
  { minimumFractionDigits: dec || 0, maximumFractionDigits: dec == null ? 2 : dec });
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const modOf = score => Math.floor(((+score || 10) - 10) / 2);

/* ---------- persistenza per personaggio ---------- */
function blankChar() {
  return {
    prep: { clazz: '', level: 0, count: 0, mode: 'empty', undo: null },
    shop: { cart: [], sellCart: [], owned: [], priceFix: {}, custom: [],
            sellPct: 50, undo: null },
    travel: { pace: 'normale', hours: 8, party: 4, distanceKm: 0, days: 1,
              rations: 0, waterL: 0, rationPer: 1, waterPer: 3.8,
              diary: [], undo: null },
    meteo: { current: null, season: 'primavera', climate: 'temperato',
             light: null, darkvisionM: -1 }
  };
}
function store() {
  if (!state.extrasVaiTuttoB || typeof state.extrasVaiTuttoB !== 'object')
    state.extrasVaiTuttoB = {};
  const b = state.extrasVaiTuttoB;
  if (!b.giroNextB || typeof b.giroNextB !== 'object' || Array.isArray(b.giroNextB))
    b.giroNextB = {};
  return b.giroNextB;
}
function charKey() {
  const c = C() || {};
  return norm(c.name) || ('__senza_nome_' + (state.active || 0));
}
function data() {
  const all = store(), k = charKey();
  if (!all[k] || typeof all[k] !== 'object') all[k] = blankChar();
  const d = all[k], blank = blankChar();
  for (const sec of Object.keys(blank))
    if (!d[sec] || typeof d[sec] !== 'object') d[sec] = blank[sec];
  return d;
}
const persist = () => { try { save(); } catch (e) {} };
const refreshSheet = () => { try { renderLabels(); } catch (e) {} };

/* ---------- hub: iniezione in "Strumenti e aggiunte" ---------- */
const TOOLS = [
  ['prep', 'Preparati consigliati'],
  ['shop', 'Negozio: compra e vendi'],
  ['travel', 'Viaggio e scorte'],
  ['meteo', 'Meteo e luce']
];
function injectHub() {
  const dlg = typeof $ === 'function' ? $('dialog') : null;
  if (!dlg || !dlg.querySelector) return;
  const h2 = dlg.querySelector('h2');
  if (!h2 || h2.textContent.trim() !== 'Strumenti e aggiunte') return;
  if (dlg.querySelector('[data-gnb-inject]')) return;
  const sec = document.createElement('div');
  sec.dataset.gnbInject = '1';
  sec.innerHTML = '<h3>Preparazione e viaggio</h3><div class="gnb-grid">'
    + TOOLS.map(([k, label]) =>
        '<button type="button" class="ghost" data-gnb="' + k + '">'
        + esc(label) + '</button>').join('')
    + '</div>';
  const closeRow = [...dlg.querySelectorAll('.row')]
    .find(r => r.querySelector('[onclick*="closeDialog"]'));
  if (closeRow) dlg.insertBefore(sec, closeRow); else dlg.appendChild(sec);
}
function showHub() {
  const c = C() || {};
  showDialog('<h2>Preparazione e viaggio</h2>'
    + '<p class="small">Per ' + esc(c.name || 'personaggio senza nome')
    + '. Suggerimenti, prezzi e meteo sono generici e non ufficiali: '
    + 'correggili pure, decide il master.</p>'
    + '<div class="gnb-grid">'
    + TOOLS.map(([k, label]) =>
        '<button type="button" class="ghost" data-gnb="' + k + '">'
        + esc(label) + '</button>').join('')
    + '</div>'
    + '<div class="row"><button type="button" class="act" data-gnb="close">Chiudi</button></div>');
}
const backRow = '<div class="row">'
  + '<button type="button" class="ghost" data-gnb="hub">← Preparazione e viaggio</button>'
  + '<button type="button" class="act" data-gnb="close">Chiudi</button></div>';

/* ============================================================
   5. PREPARATI CONSIGLIATI
   ============================================================ */
const SPELL_CLASSES = ['Bardo', 'Chierico', 'Druido', 'Mago', 'Paladino',
  'Ranger', 'Stregone', 'Warlock'];
/* Priorita' generiche per classe (nomi cercati nel compendio SPELLS:
   quelli non trovati vengono semplicemente saltati, mai inventati). */
const PREP_PICKS = {
  Mago: ['Prestidigitazione', 'Mano Magica', 'Dardo di Fuoco', 'Luce',
    'Scudo', 'Armatura Magica', 'Dardo Incantato', 'Sonno',
    'Individuazione del Magico', 'Identificare', 'Passo Velato',
    'Passo Mistico', 'Invisibilità', 'Ragnatela', 'Palla di Fuoco',
    'Fulmine', 'Contromagia', 'Dissolvi Magie', 'Volare', 'Blocca Persone'],
  Chierico: ['Guida', 'Fiamma Sacra', 'Taumaturgia', 'Luce', 'Cura Ferite',
    'Parola Guaritrice', 'Benedizione', 'Scudo della Fede',
    'Individuazione del Magico', 'Arma Spirituale', 'Preghiera di Guarigione',
    'Blocca Persone', 'Spiriti Guardiani', 'Rianimare Morti',
    'Dissolvi Magie', 'Ristorare Superiore'],
  Druido: ['Guida', 'Artigianato Druidico', 'Vampa', 'Cura Ferite',
    'Parola Guaritrice', 'Intralciare', 'Parlare con gli Animali',
    'Lame di Fuoco', 'Passo Velato', 'Passo Mistico', 'Crescita di Spine',
    'Evoca Animali', 'Fulmine', 'Muro di Vento'],
  Bardo: ['Prestidigitazione', 'Beffa Crudele', 'Luce', 'Cura Ferite',
    'Parola Guaritrice', 'Charme su Persone', 'Sonno', 'Invisibilità',
    'Suggestione', 'Dissolvi Magie', 'Blocca Persone', 'Polimorfismo'],
  Stregone: ['Prestidigitazione', 'Dardo di Fuoco', 'Tocco Gelido', 'Luce',
    'Scudo', 'Armatura Magica', 'Dardo Incantato', 'Passo Velato',
    'Passo Mistico', 'Invisibilità', 'Palla di Fuoco', 'Contromagia',
    'Volare', 'Blocca Persone'],
  Warlock: ['Deflagrazione Occulta', 'Prestidigitazione', 'Mano Magica',
    'Marchio del Cacciatore', 'Charme su Persone', 'Passo Velato',
    'Passo Mistico', 'Invisibilità', 'Oscurità', 'Contromagia',
    'Dissolvi Magie', 'Blocca Persone'],
  Paladino: ['Cura Ferite', 'Benedizione', 'Scudo della Fede',
    'Individuazione del Bene e del Male', 'Punizione Divina',
    'Aiuto', 'Arma Magica', 'Ristorare Inferiore'],
  Ranger: ['Guida', 'Marchio del Cacciatore', 'Cura Ferite',
    'Parlare con gli Animali', 'Passo Velato', 'Passo Mistico',
    'Passare senza Tracce', 'Crescita di Spine']
};
function spellsList() {
  try {
    if (typeof SPELLS !== 'undefined' && Array.isArray(SPELLS)) return SPELLS;
  } catch (e) {}
  return [];
}
function maxSpellLevel(c, level) {
  const slots = Array.isArray(c.slotsTotal) ? c.slotsTotal : [];
  for (let i = 8; i >= 0; i--) if (+slots[i] > 0) return i + 1;
  /* Nessuno slot sulla scheda: stima dichiarata dal livello. */
  return Math.max(0, Math.min(9, Math.ceil((level || 1) / 2)));
}
function prepEstimate(c, clazz, level) {
  const ability = (c.scores || [])[clamp(c.spellAbility, 0, 5, 4)];
  const m = modOf(ability);
  if (['Chierico', 'Druido', 'Mago'].includes(clazz))
    return Math.max(1, level + m);
  if (['Paladino', 'Ranger'].includes(clazz))
    return Math.max(1, Math.floor(level / 2) + m);
  return Math.max(2, Math.min(15, level + 1)); /* noti: stima larga */
}
function prepSuggestions(c, clazz, level) {
  const all = spellsList();
  const maxLv = maxSpellLevel(c, level);
  const byName = new Map(all.map(s => [norm(s.name), s]));
  const out = [], seen = new Set();
  const push = (sp, why) => {
    if (!sp || seen.has(sp.id || norm(sp.name))) return;
    if (+sp.level > maxLv) return;
    seen.add(sp.id || norm(sp.name));
    out.push({ id: sp.id || '', name: sp.name, level: +sp.level || 0, why });
  };
  for (const name of (PREP_PICKS[clazz] || []))
    push(byName.get(norm(name)), 'consiglio generico');
  /* Ripiego dal compendio: incantesimi della classe entro il livello. */
  if (out.length < 6 && clazz)
    all.filter(s => (s.classes || []).includes(clazz))
      .sort((a, b) => (+a.level - +b.level) || String(a.name).localeCompare(b.name))
      .forEach(s => { if (out.length < 14) push(s, 'dal compendio'); });
  return { list: out, maxLv, compendium: all.length };
}
let prepSel = null; /* selezione corrente {ids:Set, clazz, level} */
function showPrep() {
  const c = C() || {}, d = data(), p = d.prep;
  const clazz = p.clazz || SPELL_CLASSES.find(k => norm(c.clazz).includes(norm(k))) || '';
  const level = p.level || clamp(c.level, 1, 20, 1);
  const rows = Array.isArray(c.spellRows) ? c.spellRows : [];
  const free = rows.filter(r => !String(r.name || '').trim()).length;
  const known = new Set(rows.map(r => norm(r.name)).filter(Boolean));
  const { list, maxLv, compendium } = prepSuggestions(c, clazz, level);
  const estimate = p.count || prepEstimate(c, clazz, level);
  if (!prepSel || prepSel.clazz !== clazz || prepSel.level !== level) {
    prepSel = { clazz, level, ids: new Set() };
    let n = 0;
    for (const s of list) {
      if (known.has(norm(s.name))) continue;
      if (n >= Math.min(estimate, Math.max(free, estimate))) break;
      prepSel.ids.add(s.id || norm(s.name)); n++;
    }
  }
  const classOpts = [''].concat(SPELL_CLASSES).map(k =>
    '<option value="' + esc(k) + '"' + (k === clazz ? ' selected' : '') + '>'
    + esc(k || '— scegli la classe —') + '</option>').join('');
  let body;
  if (!compendium) {
    body = '<p class="gnb-warn">Compendio incantesimi non ancora caricato: '
      + 'riprova tra qualche secondo, oppure apri prima la sezione Incantesimi.</p>'
      + '<div class="row"><button type="button" class="ghost" data-gnb="prep-retry">'
      + 'Ricarica incantesimi</button></div>';
  } else if (!clazz) {
    body = '<p class="small">La classe sulla scheda («' + esc(c.clazz || 'vuota')
      + '») non e\' tra quelle con lista nel compendio: sceglila qui sopra.</p>';
  } else if (!list.length) {
    body = '<p class="small">Nessun suggerimento trovato nel compendio per '
      + esc(clazz) + ' entro il ' + maxLv + '° livello.</p>';
  } else {
    body = '<p class="small">Suggerimenti generici, <strong>non ufficiali</strong>: '
      + 'spunta quelli che vuoi. Livello massimo stimato dai tuoi slot: '
      + maxLv + '°. Righe libere sulla scheda: ' + free + ' di ' + rows.length
      + '. Gia\' preparati: ' + known.size + '.</p>'
      + list.map(s => {
          const key = s.id || norm(s.name), already = known.has(norm(s.name));
          return '<label class="gnb-check"><input type="checkbox" data-gnb-prep="'
            + esc(key) + '"' + (prepSel.ids.has(key) ? ' checked' : '')
            + (already ? ' disabled' : '') + '> <span><strong>' + esc(s.name)
            + '</strong> <small>' + (s.level === 0 ? 'trucchetto' : s.level + '°')
            + ' · ' + esc(s.why) + (already ? ' · gia\' sulla scheda' : '')
            + '</small></span></label>';
        }).join('')
      + '<h3>Come applicare</h3>'
      + '<label class="gnb-check"><input type="radio" name="gnb-prep-mode" value="empty"'
      + (p.mode !== 'replace' ? ' checked' : '')
      + '> <span>Solo righe vuote <small>(non sovrascrive mai)</small></span></label>'
      + '<label class="gnb-check"><input type="radio" name="gnb-prep-mode" value="replace"'
      + (p.mode === 'replace' ? ' checked' : '')
      + '> <span>Sostituisci tutti i preparati <small>(chiede conferma e mostra cosa rimuove)</small></span></label>'
      + '<div class="row"><button type="button" class="act" data-gnb="prep-apply">'
      + 'Applica selezionati</button>'
      + (p.undo ? '<button type="button" class="ghost" data-gnb="prep-undo">'
          + 'Annulla ultima applicazione</button>' : '')
      + '</div>';
  }
  showDialog('<h2>Preparati consigliati</h2>'
    + '<div class="gnb-form">'
    + '<label>Classe<select id="gnb-prep-class">' + classOpts + '</select></label>'
    + '<label>Livello<input type="number" id="gnb-prep-level" min="1" max="20" value="'
    + level + '"></label>'
    + '<label>Quanti preparare (stima)<input type="number" id="gnb-prep-count" min="1" max="30" value="'
    + estimate + '"></label>'
    + '<button type="button" class="ghost" data-gnb="prep-refresh">Aggiorna suggerimenti</button>'
    + '</div>' + body + backRow);
}
function prepReadForm() {
  const d = data(), p = d.prep;
  const cl = $('gnb-prep-class'), lv = $('gnb-prep-level'), ct = $('gnb-prep-count');
  if (cl) p.clazz = cl.value;
  if (lv) p.level = clamp(lv.value, 1, 20, 1);
  if (ct) p.count = clamp(ct.value, 1, 30, 1);
  const mode = document.querySelector('input[name="gnb-prep-mode"]:checked');
  if (mode) p.mode = mode.value === 'replace' ? 'replace' : 'empty';
  persist();
}
function prepApply(forceReplace) {
  prepReadForm();
  const c = C() || {}, d = data(), p = d.prep;
  const clazz = p.clazz, level = p.level || clamp(c.level, 1, 20, 1);
  const { list } = prepSuggestions(c, clazz, level);
  const chosen = list.filter(s => prepSel && prepSel.ids.has(s.id || norm(s.name)));
  if (!chosen.length) { showToast('Nessun incantesimo selezionato.'); return; }
  const rows = c.spellRows;
  if (!Array.isArray(rows) || !rows.length) {
    showToast('La scheda non ha righe incantesimo.'); return;
  }
  const known = new Set(rows.map(r => norm(r.name)).filter(Boolean));
  const fresh = chosen.filter(s => !known.has(norm(s.name)));
  if (p.mode === 'replace' && !forceReplace) {
    const removed = rows.filter(r => String(r.name || '').trim())
      .map(r => r.name);
    showDialog('<h2>Confermi la sostituzione?</h2>'
      + '<p class="small">Verranno rimossi dalle righe: <strong>'
      + esc(removed.join(', ') || 'nessuno') + '</strong>.<br>'
      + 'Entreranno: <strong>' + esc(chosen.map(s => s.name).join(', '))
      + '</strong>. Potrai annullare subito dopo.</p>'
      + '<div class="row"><button type="button" class="act" data-gnb="prep-apply-force">'
      + 'Si\', sostituisci</button>'
      + '<button type="button" class="ghost" data-gnb="prep">No, torna indietro</button></div>');
    return;
  }
  p.undo = JSON.parse(JSON.stringify(rows));
  let placed = 0, skipped = 0;
  if (p.mode === 'replace') {
    rows.forEach((r, i) => {
      const s = chosen[i];
      rows[i] = s ? { level: s.level, name: s.name, spellId: s.id, notes: '' }
                  : { level: 0, name: '', spellId: '', notes: '' };
      if (s) placed++;
    });
    skipped = Math.max(0, chosen.length - rows.length);
  } else {
    const freeIdx = rows.map((r, i) => String(r.name || '').trim() ? -1 : i)
      .filter(i => i >= 0);
    fresh.forEach((s, j) => {
      if (j >= freeIdx.length) { skipped++; return; }
      rows[freeIdx[j]] = { level: s.level, name: s.name, spellId: s.id, notes: '' };
      placed++;
    });
  }
  persist(); refreshSheet();
  showToast('Preparati aggiornati: ' + placed + ' inseriti'
    + (skipped ? ', ' + skipped + ' senza riga libera' : '') + '.');
  showPrep();
}
function prepUndo() {
  const c = C() || {}, p = data().prep;
  if (!p.undo) return;
  c.spellRows = p.undo; p.undo = null;
  persist(); refreshSheet(); showToast('Preparati ripristinati.');
  showPrep();
}

/* ============================================================
   6. NEGOZIO COMPRA / VENDI
   Monete c.coins = [rame, argento, electrum, oro, platino]
   valori in monete di rame: 1, 10, 50, 100, 1000.
   ============================================================ */
const COIN_VAL = [1, 10, 50, 100, 1000];
const COIN_NAME = ['mr', 'ma', 'me', 'mo', 'mp'];
/* Catalogo generico (prezzi in mo, peso kg approssimato): correggibile. */
const CATALOG = [
  ['Torcia', 0.01, 0.5, 'Luce'], ['Candela', 0.01, 0, 'Luce'],
  ['Lanterna a olio', 0.5, 0.5, 'Luce'], ['Lanterna schermata', 5, 1, 'Luce'],
  ['Olio (fiasca)', 0.1, 0.5, 'Luce'],
  ['Razioni (1 giorno)', 0.5, 1, 'Scorte'], ['Borraccia piena', 0.2, 2.5, 'Scorte'],
  ['Corda di canapa (15 m)', 1, 5, 'Scorte'], ['Zaino', 2, 2.5, 'Scorte'],
  ['Sacco a pelo', 1, 3.5, 'Scorte'], ['Tenda (2 persone)', 2, 10, 'Scorte'],
  ['Acciarino', 0.5, 0.5, 'Scorte'], ['Rampino', 2, 2, 'Scorte'],
  ['Pozione di guarigione', 50, 0.25, 'Consumabili'],
  ['Antidoto', 50, 0, 'Consumabili'], ['Acqua santa (fiasca)', 25, 0.5, 'Consumabili'],
  ['Frecce (20)', 1, 0.5, 'Armi'], ['Quadrelli (20)', 1, 0.75, 'Armi'],
  ['Daga', 2, 0.5, 'Armi'], ['Spada corta', 10, 1, 'Armi'],
  ['Spada lunga', 15, 1.5, 'Armi'], ['Arco corto', 25, 1, 'Armi'],
  ['Arco lungo', 50, 1, 'Armi'], ['Balestra leggera', 25, 2.5, 'Armi'],
  ['Scudo', 10, 3, 'Armature'], ['Armatura di cuoio', 10, 5, 'Armature'],
  ['Cuoio borchiato', 45, 6.5, 'Armature'], ['Cotta di maglia', 75, 27.5, 'Armature'],
  ['Attrezzi da scasso', 25, 0.5, 'Strumenti'],
  ['Kit da erborista', 5, 1.5, 'Strumenti'],
  ['Simbolo sacro', 5, 0.5, 'Strumenti'], ['Libro degli incantesimi', 50, 1.5, 'Strumenti']
].map(([name, gp, kg, cat]) => ({ id: 'cat:' + norm(name), name, gp, kg, cat }));
function catalog() {
  const sh = data().shop;
  const base = CATALOG.map(it => {
    const fix = sh.priceFix[it.id];
    return fix == null ? it : Object.assign({}, it, { gp: fix });
  });
  return base.concat(sh.custom || []);
}
const coinsTotalCp = coins =>
  (coins || []).reduce((t, n, i) => t + (Math.max(0, +n || 0) * COIN_VAL[i]), 0);
function cpToCoins(cp) { /* resto canonico, senza electrum */
  const out = [0, 0, 0, 0, 0];
  for (const i of [4, 3, 1, 0]) {
    out[i] = Math.floor(cp / COIN_VAL[i]); cp -= out[i] * COIN_VAL[i];
  }
  return out;
}
const coinsText = coins => coins.map((n, i) => n ? n + ' ' + COIN_NAME[i] : '')
  .filter(Boolean).join(', ') || '0 mo';
/* Pagamento automatico con resto: prima monete esatte dall'alto,
   poi la piu' piccola moneta che copre il residuo. */
function payCalc(coins, needCp) {
  const have = (coins || []).map(n => Math.max(0, Math.floor(+n || 0)));
  if (coinsTotalCp(have) < needCp) return null;
  const pay = [0, 0, 0, 0, 0];
  let left = needCp;
  for (let i = 4; i >= 0; i--) {
    pay[i] = Math.min(have[i], Math.floor(left / COIN_VAL[i]));
    left -= pay[i] * COIN_VAL[i];
  }
  if (left > 0) {
    for (let i = 0; i < 5; i++) {
      if (have[i] - pay[i] > 0 && COIN_VAL[i] >= left) {
        pay[i]++; left -= COIN_VAL[i]; break;
      }
    }
  }
  const changeCp = -left;
  const after = have.map((n, i) => n - pay[i]);
  const change = cpToCoins(changeCp);
  change.forEach((n, i) => { after[i] += n; });
  return { pay, change, changeCp, after };
}
function cartTotals(cart) {
  return cart.reduce((t, it) => ({
    cp: t.cp + Math.round(it.gp * 100) * it.qty,
    kg: t.kg + (it.kg || 0) * it.qty,
    n: t.n + it.qty
  }), { cp: 0, kg: 0, n: 0 });
}
function carryInfo(c, extraKg) {
  const str = (c.scores || [])[0] || 10;
  const cap = Math.round(str * 6.8 * 10) / 10; /* ~15 libbre per Forza */
  const ownedKg = data().shop.owned.reduce((t, it) => t + (it.kg || 0) * it.qty, 0);
  const total = ownedKg + (extraKg || 0);
  return { cap, ownedKg, total,
    warn: total > cap ? 'oltre la capacita\' di trasporto stimata'
      : total > cap / 2 ? 'oltre meta\' capacita\' (ingombro, se usate la regola opzionale)'
      : '' };
}
let shopCat = 'Tutte';
function showShop() {
  const c = C() || {}, sh = data().shop;
  const cats = ['Tutte'].concat([...new Set(catalog().map(i => i.cat))]);
  const items = catalog().filter(i => shopCat === 'Tutte' || i.cat === shopCat);
  const buy = cartTotals(sh.cart);
  const sellCp = Math.round(cartTotals(sh.sellCart).cp * sh.sellPct / 100);
  const pay = buy.cp ? payCalc(c.coins, buy.cp) : null;
  const carry = carryInfo(c, buy.kg);
  const cartRows = (cart, kind) => cart.length ? cart.map((it, i) =>
    '<div class="gnb-line"><span class="grow"><strong>' + esc(it.name) + '</strong> ×'
    + it.qty + ' <small>' + fmt(it.gp) + ' mo cad. · ' + fmt(it.kg * it.qty, 1)
    + ' kg</small></span>'
    + '<button type="button" class="ghost gnb-mini" data-gnb="' + kind + '-dec" data-arg="'
    + i + '" aria-label="Togli uno">−</button>'
    + '<button type="button" class="ghost gnb-mini" data-gnb="' + kind + '-inc" data-arg="'
    + i + '" aria-label="Aggiungi uno">+</button>'
    + '<button type="button" class="link" data-gnb="' + kind + '-del" data-arg="'
    + i + '">Togli</button></div>').join('')
    : '<p class="small">Vuoto.</p>';
  showDialog('<h2>Negozio</h2>'
    + '<p class="small">Prezzi e pesi generici stile PHB, <strong>non ufficiali</strong> '
    + 'e correggibili (✎). Borsa: <strong>' + esc(coinsText(c.coins || []))
    + '</strong> (' + fmt(coinsTotalCp(c.coins) / 100) + ' mo). '
    + 'Trasporto stimato: ' + fmt(carry.total, 1) + ' / ' + fmt(carry.cap, 1) + ' kg'
    + (carry.warn ? ' — <strong>' + esc(carry.warn) + '</strong>' : '') + '.</p>'
    + '<div class="row">' + cats.map(k =>
        '<button type="button" class="ghost gnb-mini' + (k === shopCat ? ' gnb-on' : '')
        + '" data-gnb="shop-cat" data-arg="' + esc(k) + '">' + esc(k) + '</button>').join('')
    + '</div>'
    + items.map(it =>
        '<div class="gnb-line"><span class="grow"><strong>' + esc(it.name)
        + '</strong> <small>' + fmt(it.gp) + ' mo · ' + fmt(it.kg, 1) + ' kg</small></span>'
        + '<button type="button" class="ghost gnb-mini" data-gnb="shop-price" data-arg="'
        + esc(it.id) + '" aria-label="Correggi prezzo">✎</button>'
        + '<button type="button" class="ghost gnb-mini" data-gnb="shop-buy-add" data-arg="'
        + esc(it.id) + '">Compra</button>'
        + '<button type="button" class="ghost gnb-mini" data-gnb="shop-sell-add" data-arg="'
        + esc(it.id) + '">Vendi</button></div>').join('')
    + '<h3>Oggetto personalizzato</h3><div class="gnb-form">'
    + '<label>Nome<input type="text" id="gnb-shop-name" maxlength="60"></label>'
    + '<label>Prezzo (mo)<input type="number" id="gnb-shop-gp" min="0" step="0.01" value="1"></label>'
    + '<label>Peso (kg)<input type="number" id="gnb-shop-kg" min="0" step="0.1" value="0.5"></label>'
    + '<button type="button" class="ghost" data-gnb="shop-custom">Aggiungi al catalogo</button></div>'
    + '<h3>Carrello acquisti</h3>' + cartRows(sh.cart, 'buy')
    + (buy.cp ? '<p class="small">Totale <strong>' + fmt(buy.cp / 100) + ' mo</strong> · '
        + fmt(buy.kg, 1) + ' kg. '
        + (pay ? 'Paghi ' + esc(coinsText(pay.pay)) + ', resto '
            + esc(coinsText(pay.change)) + '.'
          : '<strong>Monete insufficienti.</strong>') + '</p>' : '')
    + '<h3>Da vendere</h3>'
    + '<label class="gnb-inline">Valore di vendita '
    + '<input type="number" id="gnb-shop-pct" min="0" max="200" value="' + sh.sellPct
    + '"> % del prezzo</label>'
    + cartRows(sh.sellCart, 'sell')
    + (sh.sellCart.length ? '<p class="small">Incassi <strong>'
        + fmt(sellCp / 100) + ' mo</strong> (' + esc(coinsText(cpToCoins(sellCp))) + ').</p>' : '')
    + '<div class="row">'
    + '<button type="button" class="act" data-gnb="shop-confirm">Conferma transazione</button>'
    + '<button type="button" class="ghost" data-gnb="shop-clear">Svuota carrelli</button>'
    + (sh.undo ? '<button type="button" class="ghost" data-gnb="shop-undo">'
        + 'Annulla ultima transazione</button>' : '')
    + '</div>'
    + (sh.owned.length ? '<h3>Comprati qui (peso tracciato)</h3>'
        + sh.owned.map((it, i) => '<div class="gnb-line"><span class="grow">'
            + esc(it.name) + ' ×' + it.qty + ' <small>' + fmt(it.kg * it.qty, 1)
            + ' kg</small></span><button type="button" class="link" data-gnb="shop-owned-del" data-arg="'
            + i + '">Non ce l\'ho piu\'</button></div>').join('') : '')
    + backRow);
}
function shopAdd(kind, id) {
  const sh = data().shop;
  const it = catalog().find(x => x.id === id);
  if (!it) return;
  const cart = kind === 'buy' ? sh.cart : sh.sellCart;
  const row = cart.find(x => x.id === id);
  if (row) row.qty = clamp(row.qty + 1, 1, 999, 1);
  else cart.push({ id: it.id, name: it.name, gp: it.gp, kg: it.kg, qty: 1 });
  persist(); showShop();
}
function shopConfirm() {
  const c = C() || {}, sh = data().shop;
  const pctEl = $('gnb-shop-pct');
  if (pctEl) sh.sellPct = clamp(pctEl.value, 0, 200, 50);
  if (!sh.cart.length && !sh.sellCart.length) {
    showToast('Carrelli vuoti.'); return;
  }
  const buy = cartTotals(sh.cart);
  const sellCp = Math.round(cartTotals(sh.sellCart).cp * sh.sellPct / 100);
  /* Vendita prima: l'incasso puo' coprire l'acquisto. */
  let coins = (c.coins || [0, 0, 0, 0, 0]).slice();
  cpToCoins(sellCp).forEach((n, i) => { coins[i] += n; });
  const pay = buy.cp ? payCalc(coins, buy.cp) : null;
  if (buy.cp && !pay) {
    showToast('Monete insufficienti anche con la vendita.'); persist(); showShop(); return;
  }
  sh.undo = { coins: (c.coins || []).slice(), equipment: c.equipment || '',
    owned: JSON.parse(JSON.stringify(sh.owned)) };
  c.coins = pay ? pay.after : coins;
  let equip = String(c.equipment || '');
  for (const it of sh.cart) {
    equip += (equip && !equip.endsWith('\n') ? '\n' : '')
      + it.name + (it.qty > 1 ? ' ×' + it.qty : '');
    const own = sh.owned.find(x => x.id === it.id);
    if (own) own.qty += it.qty;
    else sh.owned.push({ id: it.id, name: it.name, kg: it.kg, qty: it.qty });
  }
  for (const it of sh.sellCart) {
    const own = sh.owned.find(x => x.id === it.id);
    if (own) { own.qty -= it.qty; if (own.qty <= 0) sh.owned.splice(sh.owned.indexOf(own), 1); }
    /* Toglie la riga esatta dall'equipaggiamento, se c'e'. */
    equip = equip.split('\n').filter(line => {
      const m = line.trim().match(/^(.*?)(?:\s*×\s*\d+)?$/);
      return !(m && norm(m[1]) === norm(it.name));
    }).join('\n');
  }
  c.equipment = equip;
  const msg = 'Fatto: ' + (buy.cp ? 'spesi ' + fmt(buy.cp / 100) + ' mo' : '')
    + (buy.cp && sellCp ? ', ' : '') + (sellCp ? 'incassati ' + fmt(sellCp / 100) + ' mo' : '')
    + '. Borsa: ' + coinsText(c.coins) + '.';
  sh.cart = []; sh.sellCart = [];
  persist(); refreshSheet(); showToast(msg); showShop();
}
function shopUndo() {
  const c = C() || {}, sh = data().shop;
  if (!sh.undo) return;
  c.coins = sh.undo.coins; c.equipment = sh.undo.equipment;
  sh.owned = sh.undo.owned; sh.undo = null;
  persist(); refreshSheet(); showToast('Transazione annullata.'); showShop();
}

/* ============================================================
   7. VIAGGIO
   Marcia (8 ore): lenta 29 km, normale 38 km, rapida 48 km.
   ============================================================ */
const PACE = {
  lenta: { km8: 29, note: 'potete muovervi furtivamente' },
  normale: { km8: 38, note: 'ritmo standard' },
  rapida: { km8: 48, note: '−5 a Percezione passiva (regola generica)' }
};
function travelCalc(t) {
  const kmDay = PACE[t.pace].km8 * (t.hours / 8);
  const daysForDistance = t.distanceKm > 0 ? Math.ceil(t.distanceKm / kmDay) : 0;
  const days = t.distanceKm > 0 ? daysForDistance : t.days;
  const needRations = days * t.party * t.rationPer;
  const needWater = days * t.party * t.waterPer;
  const coverR = t.party * t.rationPer > 0
    ? Math.floor(t.rations / (t.party * t.rationPer)) : 0;
  const coverW = t.party * t.waterPer > 0
    ? Math.floor(t.waterL / (t.party * t.waterPer)) : 0;
  return { kmDay, days, needRations, needWater, coverR, coverW,
    cover: Math.min(coverR, coverW) };
}
function showTravel() {
  const t = data().travel, calc = travelCalc(t);
  const warn = [];
  if (calc.cover < calc.days)
    warn.push('Scorte per ' + calc.cover + ' giorni su ' + calc.days
      + ' pianificati: mancano ' + fmt(Math.max(0, calc.needRations - t.rations), 1)
      + ' razioni e ' + fmt(Math.max(0, calc.needWater - t.waterL), 1) + ' L d\'acqua.');
  if (t.hours > 8) warn.push('Oltre 8 ore di marcia: rischi di affaticamento, decide il master.');
  showDialog('<h2>Viaggio e scorte</h2>'
    + '<div class="gnb-form">'
    + '<label>Marcia<select id="gnb-tr-pace">'
    + Object.keys(PACE).map(k => '<option value="' + k + '"'
        + (k === t.pace ? ' selected' : '') + '>' + k + ' (' + PACE[k].km8
        + ' km/8h)</option>').join('') + '</select></label>'
    + '<label>Ore di marcia/giorno<input type="number" id="gnb-tr-hours" min="1" max="16" step="0.5" value="' + t.hours + '"></label>'
    + '<label>Persone<input type="number" id="gnb-tr-party" min="1" max="50" value="' + t.party + '"></label>'
    + '<label>Distanza totale (km, 0 = usa i giorni)<input type="number" id="gnb-tr-dist" min="0" step="1" value="' + t.distanceKm + '"></label>'
    + '<label>Giorni pianificati<input type="number" id="gnb-tr-days" min="1" max="365" value="' + t.days + '"></label>'
    + '<label>Razioni in scorta<input type="number" id="gnb-tr-rations" min="0" step="1" value="' + t.rations + '"></label>'
    + '<label>Acqua in scorta (L)<input type="number" id="gnb-tr-water" min="0" step="0.5" value="' + t.waterL + '"></label>'
    + '<label>Razioni/persona/giorno<input type="number" id="gnb-tr-rationper" min="0" step="0.5" value="' + t.rationPer + '"></label>'
    + '<label>Acqua L/persona/giorno<input type="number" id="gnb-tr-waterper" min="0" step="0.1" value="' + t.waterPer + '"></label>'
    + '<button type="button" class="ghost" data-gnb="travel-save">Aggiorna calcoli</button>'
    + '</div>'
    + '<p class="small">Marcia ' + esc(t.pace) + ': <strong>' + fmt(calc.kmDay, 1)
    + ' km/giorno</strong> (' + esc(PACE[t.pace].note) + '). '
    + 'Viaggio: <strong>' + calc.days + ' giorni</strong>, servono '
    + fmt(calc.needRations, 1) + ' razioni e ' + fmt(calc.needWater, 1)
    + ' L d\'acqua. Scorte attuali coprono ' + calc.cover + ' giorni.</p>'
    + warn.map(w => '<p class="gnb-warn">' + esc(w) + '</p>').join('')
    + '<div class="row">'
    + '<button type="button" class="act" data-gnb="travel-consume" data-arg="1">Consuma 1 giorno</button>'
    + '<button type="button" class="ghost" data-gnb="travel-consume" data-arg="all">Consuma tutto il viaggio</button>'
    + (t.undo ? '<button type="button" class="ghost" data-gnb="travel-undo">Annulla consumo</button>' : '')
    + '</div>'
    + '<h3>Riposi in viaggio</h3><div class="row">'
    + '<button type="button" class="ghost" data-gnb="travel-rest" data-arg="breve">Riposo breve (1 ora)</button>'
    + '<button type="button" class="ghost" data-gnb="travel-rest" data-arg="lungo">Riposo lungo (8 ore)</button></div>'
    + '<p class="small">Qui si segna solo nel diario: PF, Dadi Vita e slot si '
    + 'gestiscono con gli strumenti di riposo della scheda.</p>'
    + '<h3>Diario di viaggio</h3>'
    + '<div class="gnb-form"><label>Nota<input type="text" id="gnb-tr-note" maxlength="200" '
    + 'placeholder="Guado del fiume, tracce di lupi…"></label>'
    + '<button type="button" class="ghost" data-gnb="travel-note">Aggiungi al diario</button></div>'
    + (t.diary.length ? t.diary.slice().reverse().map((e, ri) => {
        const i = t.diary.length - 1 - ri;
        return '<div class="gnb-line"><span class="grow"><small>'
          + esc(new Date(e.at).toLocaleDateString('it-IT')) + '</small> '
          + esc(e.text) + '</span>'
          + '<button type="button" class="link" data-gnb="travel-diary-del" data-arg="'
          + i + '">Elimina</button></div>';
      }).join('') : '<p class="small">Diario vuoto.</p>')
    + backRow);
}
function travelReadForm() {
  const t = data().travel, g = id => $(id);
  if (!g('gnb-tr-pace')) return;
  t.pace = PACE[g('gnb-tr-pace').value] ? g('gnb-tr-pace').value : 'normale';
  t.hours = num(g('gnb-tr-hours').value, 1, 16, 8);
  t.party = clamp(g('gnb-tr-party').value, 1, 50, 4);
  t.distanceKm = num(g('gnb-tr-dist').value, 0, 100000, 0);
  t.days = clamp(g('gnb-tr-days').value, 1, 365, 1);
  t.rations = num(g('gnb-tr-rations').value, 0, 100000, 0);
  t.waterL = num(g('gnb-tr-water').value, 0, 100000, 0);
  t.rationPer = num(g('gnb-tr-rationper').value, 0, 20, 1);
  t.waterPer = num(g('gnb-tr-waterper').value, 0, 50, 3.8);
  persist();
}
function diaryAdd(text) {
  const t = data().travel;
  t.diary.push({ at: Date.now(), text: String(text).slice(0, 300) });
  if (t.diary.length > 100) t.diary = t.diary.slice(-100);
}
function travelConsume(all) {
  travelReadForm();
  const t = data().travel, calc = travelCalc(t);
  const days = all ? calc.days : 1;
  const r = days * t.party * t.rationPer, w = days * t.party * t.waterPer;
  if (t.rations < r || t.waterL < w) {
    showToast('Scorte insufficienti: servono ' + fmt(r, 1) + ' razioni e '
      + fmt(w, 1) + ' L, avete ' + fmt(t.rations, 1) + ' e ' + fmt(t.waterL, 1) + '.');
    showTravel(); return;
  }
  t.undo = { rations: t.rations, waterL: t.waterL, diaryLen: t.diary.length };
  t.rations = Math.round((t.rations - r) * 10) / 10;
  t.waterL = Math.round((t.waterL - w) * 10) / 10;
  diaryAdd('Marcia ' + t.pace + ', ' + days + (days === 1 ? ' giorno' : ' giorni')
    + ' (' + fmt(calc.kmDay * days, 0) + ' km): consumate ' + fmt(r, 1)
    + ' razioni e ' + fmt(w, 1) + ' L. Restano ' + fmt(t.rations, 1)
    + ' razioni, ' + fmt(t.waterL, 1) + ' L.');
  persist(); showToast('Consumo registrato.'); showTravel();
}

/* ============================================================
   8. METEO E LUCE
   ============================================================ */
const LIGHTS = [
  { id: 'torcia', name: 'Torcia', minutes: 60, bright: 6, dim: 6 },
  { id: 'lanterna-olio', name: 'Lanterna a olio', minutes: 360, bright: 9, dim: 9 },
  { id: 'lanterna-schermata', name: 'Lanterna schermata', minutes: 360, bright: 9, dim: 18 },
  { id: 'candela', name: 'Candela', minutes: 60, bright: 1.5, dim: 1.5 },
  { id: 'luce-magica', name: 'Luce (incantesimo)', minutes: 60, bright: 6, dim: 6 },
  { id: 'buio', name: 'Buio / nessuna luce', minutes: 0, bright: 0, dim: 0 }
];
function weatherRoll(season, climate, rnd) {
  const r = typeof rnd === 'function' ? rnd : Math.random;
  const d20 = 1 + Math.floor(r() * 20);
  const base = { inverno: -2, primavera: 12, estate: 26, autunno: 11 }[season] ?? 14;
  const clim = { freddo: -8, temperato: 0, caldo: 7, arido: 10, umido: 2 }[climate] ?? 0;
  const temp = base + clim + Math.round((r() - 0.5) * 10);
  const wet = climate === 'arido' ? 0.35 : climate === 'umido' ? 1.5 : 1;
  const precipRoll = d20 * wet;
  const precip = temp <= 1
    ? (precipRoll >= 19 ? 'neve fitta' : precipRoll >= 15 ? 'neve leggera' : 'asciutto')
    : (precipRoll >= 19 ? 'temporale' : precipRoll >= 16 ? 'pioggia forte'
      : precipRoll >= 13 ? 'pioggia leggera' : 'asciutto');
  const wind = d20 >= 19 ? 'vento forte' : d20 >= 15 ? 'vento moderato'
    : d20 >= 8 ? 'brezza' : 'calma';
  const sky = precip === 'asciutto'
    ? (d20 >= 14 ? 'coperto' : d20 >= 7 ? 'poco nuvoloso' : 'sereno')
    : 'coperto';
  const vis = precip.includes('fitta') || precip === 'temporale'
    ? 'visibilita\' molto ridotta: prove di Percezione (vista) svantaggiate, decide il master'
    : precip.includes('forte') || wind === 'vento forte'
      ? 'visibilita\' ridotta e fiamme a rischio'
      : 'visibilita\' normale';
  return { d20, temp, precip, wind, sky, vis, season, climate, at: Date.now() };
}
function darkvisionM(c) {
  const d = data().meteo;
  if (d.darkvisionM >= 0) return d.darkvisionM;
  const text = [c.speciesTraits, c.classFeatures, c.feats, c.equipment].join(' ');
  const m = norm(text).match(/scurovisione[^0-9]{0,20}(\d+)\s*m/);
  return m ? clamp(m[1], 0, 120, 0) : 0;
}
function lightRemaining(light) {
  if (!light || !light.endAt) return 0;
  return Math.max(0, Math.round((light.endAt - Date.now()) / 60000));
}
function showMeteo() {
  const c = C() || {}, m = data().meteo;
  const cur = m.current;
  const dv = darkvisionM(c);
  const light = m.light ? LIGHTS.find(l => l.id === m.light.id) : null;
  const remain = lightRemaining(m.light);
  const lightOn = light && light.minutes > 0 && remain > 0;
  const visNotes = [];
  if (cur) visNotes.push('Meteo: ' + cur.vis + '.');
  if (lightOn) visNotes.push(light.name + ': luce intensa ' + light.bright
    + ' m, fioca altri ' + light.dim + ' m; restano ~' + remain + ' minuti.');
  else if (light && light.id !== 'buio') visNotes.push(light.name + ' spenta o esaurita.');
  if (dv > 0) visNotes.push('Scurovisione ' + dv + ' m: nel buio vedi come luce fioca '
    + 'entro ' + dv + ' m (solo toni di grigio, dettagli fini penalizzati).');
  else if (!lightOn) visNotes.push('Senza luce e senza scurovisione: nel buio sei '
    + 'come accecato per cio\' che richiede la vista.');
  showDialog('<h2>Meteo e luce</h2>'
    + '<p class="small">Meteo generico e non ufficiale: il master puo\' sempre cambiarlo.</p>'
    + '<div class="gnb-form">'
    + '<label>Stagione<select id="gnb-me-season">'
    + ['inverno', 'primavera', 'estate', 'autunno'].map(s =>
        '<option' + (s === m.season ? ' selected' : '') + '>' + s + '</option>').join('')
    + '</select></label>'
    + '<label>Clima<select id="gnb-me-climate">'
    + ['freddo', 'temperato', 'caldo', 'arido', 'umido'].map(s =>
        '<option' + (s === m.climate ? ' selected' : '') + '>' + s + '</option>').join('')
    + '</select></label>'
    + '<button type="button" class="act" data-gnb="meteo-roll">Tira meteo casuale (d20)</button>'
    + '</div>'
    + (cur ? '<p class="gnb-card"><strong>' + esc(cur.sky) + ', ' + esc(cur.precip)
        + ', ' + esc(cur.wind) + '</strong> · ' + cur.temp + ' °C'
        + (cur.d20 ? ' · d20: ' + cur.d20 : ' · impostato a mano')
        + '<br><small>' + esc(cur.vis) + '</small></p>'
      : '<p class="small">Nessun meteo impostato.</p>')
    + '<h3>Meteo manuale</h3><div class="gnb-form">'
    + '<label>Cielo<input type="text" id="gnb-me-sky" maxlength="40" value="'
    + esc(cur ? cur.sky : '') + '"></label>'
    + '<label>Precipitazioni<input type="text" id="gnb-me-precip" maxlength="40" value="'
    + esc(cur ? cur.precip : '') + '"></label>'
    + '<label>Vento<input type="text" id="gnb-me-wind" maxlength="40" value="'
    + esc(cur ? cur.wind : '') + '"></label>'
    + '<label>Temperatura °C<input type="number" id="gnb-me-temp" value="'
    + (cur ? cur.temp : 15) + '"></label>'
    + '<button type="button" class="ghost" data-gnb="meteo-manual">Imposta a mano</button></div>'
    + '<h3>Fonte di luce</h3>'
    + LIGHTS.map(l => '<div class="gnb-line"><span class="grow"><strong>'
        + esc(l.name) + '</strong> <small>'
        + (l.minutes ? 'intensa ' + l.bright + ' m, fioca +' + l.dim + ' m, dura '
            + (l.minutes >= 60 ? (l.minutes / 60) + ' h' : l.minutes + ' min')
          : 'nessuna luce')
        + (light && light.id === l.id && l.minutes
            ? ' · <strong>' + (remain > 0 ? 'accesa, ~' + remain + ' min rimasti' : 'esaurita') + '</strong>' : '')
        + '</small></span>'
        + (l.minutes ? '<button type="button" class="ghost gnb-mini" data-gnb="light-start" data-arg="'
            + l.id + '">Accendi</button>' : '')
        + '</div>').join('')
    + (lightOn ? '<div class="row">'
        + '<button type="button" class="ghost" data-gnb="light-minus">Segna −10 minuti</button>'
        + '<button type="button" class="ghost" data-gnb="light-off">Spegni</button></div>' : '')
    + '<h3>Scurovisione</h3>'
    + '<p class="small">' + (dv > 0
        ? 'Rilevata/impostata: <strong>' + dv + ' m</strong>.'
        : 'Non rilevata sulla scheda (tratti/specie).')
    + ' Correggila qui (0 = nessuna, vuoto = automatico):</p>'
    + '<div class="gnb-form"><label>Metri<input type="number" id="gnb-me-dv" min="0" max="120" value="'
    + (m.darkvisionM >= 0 ? m.darkvisionM : '') + '" placeholder="auto"></label>'
    + '<button type="button" class="ghost" data-gnb="meteo-dv">Salva scurovisione</button></div>'
    + '<h3>Promemoria visibilita\'</h3>'
    + visNotes.map(n => '<p class="small">• ' + esc(n) + '</p>').join('')
    + backRow);
}

/* ---------- eventi ---------- */
function onClick(e) {
  const b = e.target && e.target.closest && e.target.closest('[data-gnb]');
  if (!b) return;
  const act = b.dataset.gnb, arg = b.dataset.arg;
  const d = data();
  switch (act) {
    case 'hub': showHub(); break;
    case 'close': closeDialog(); break;
    case 'prep': showPrep(); break;
    case 'shop': showShop(); break;
    case 'travel': showTravel(); break;
    case 'meteo': showMeteo(); break;
    case 'prep-refresh': prepReadForm(); prepSel = null; showPrep(); break;
    case 'prep-retry':
      if (typeof loadSpells === 'function')
        loadSpells().then(() => showPrep()).catch(() => showPrep());
      else showPrep();
      break;
    case 'prep-apply': prepApply(false); break;
    case 'prep-apply-force': prepApply(true); break;
    case 'prep-undo': prepUndo(); break;
    case 'shop-cat': shopCat = arg; showShop(); break;
    case 'shop-buy-add': shopAdd('buy', arg); break;
    case 'shop-sell-add': shopAdd('sell', arg); break;
    case 'buy-inc': case 'sell-inc': {
      const cart = act.startsWith('buy') ? d.shop.cart : d.shop.sellCart;
      if (cart[+arg]) cart[+arg].qty = clamp(cart[+arg].qty + 1, 1, 999, 1);
      persist(); showShop(); break;
    }
    case 'buy-dec': case 'sell-dec': {
      const cart = act.startsWith('buy') ? d.shop.cart : d.shop.sellCart;
      if (cart[+arg]) { cart[+arg].qty--; if (cart[+arg].qty <= 0) cart.splice(+arg, 1); }
      persist(); showShop(); break;
    }
    case 'buy-del': case 'sell-del': {
      const cart = act.startsWith('buy') ? d.shop.cart : d.shop.sellCart;
      cart.splice(+arg, 1); persist(); showShop(); break;
    }
    case 'shop-price': {
      const it = catalog().find(x => x.id === arg);
      if (!it) break;
      const v = window.prompt('Prezzo in mo per ' + it.name + ':', it.gp);
      if (v == null) break;
      const gp = num(String(v).replace(',', '.'), 0, 1000000, it.gp);
      if (it.id.startsWith('cat:')) d.shop.priceFix[it.id] = gp;
      else { const cu = d.shop.custom.find(x => x.id === it.id); if (cu) cu.gp = gp; }
      persist(); showShop(); break;
    }
    case 'shop-custom': {
      const name = ($('gnb-shop-name') || {}).value || '';
      if (!name.trim()) { showToast('Dai un nome all\'oggetto.'); break; }
      d.shop.custom.push({ id: uid('custom:'), name: name.trim().slice(0, 60),
        gp: num(($('gnb-shop-gp') || {}).value, 0, 1000000, 1),
        kg: num(($('gnb-shop-kg') || {}).value, 0, 500, 0), cat: 'Personalizzati' });
      shopCat = 'Personalizzati'; persist(); showShop(); break;
    }
    case 'shop-confirm': shopConfirm(); break;
    case 'shop-clear': d.shop.cart = []; d.shop.sellCart = []; persist(); showShop(); break;
    case 'shop-undo': shopUndo(); break;
    case 'shop-owned-del': d.shop.owned.splice(+arg, 1); persist(); showShop(); break;
    case 'travel-save': travelReadForm(); showTravel(); break;
    case 'travel-consume': travelConsume(arg === 'all'); break;
    case 'travel-undo':
      if (d.travel.undo) {
        d.travel.rations = d.travel.undo.rations;
        d.travel.waterL = d.travel.undo.waterL;
        d.travel.diary = d.travel.diary.slice(0, d.travel.undo.diaryLen);
        d.travel.undo = null; persist(); showToast('Consumo annullato.');
      }
      showTravel(); break;
    case 'travel-rest':
      travelReadForm();
      diaryAdd(arg === 'lungo' ? 'Riposo lungo (8 ore).' : 'Riposo breve (1 ora).');
      persist(); showToast('Riposo segnato nel diario.'); showTravel(); break;
    case 'travel-note': {
      travelReadForm();
      const note = (($('gnb-tr-note') || {}).value || '').trim();
      if (!note) { showToast('Scrivi prima la nota.'); break; }
      diaryAdd(note); persist(); showTravel(); break;
    }
    case 'travel-diary-del':
      d.travel.diary.splice(+arg, 1); persist(); showTravel(); break;
    case 'meteo-roll': {
      d.meteo.season = ($('gnb-me-season') || {}).value || d.meteo.season;
      d.meteo.climate = ($('gnb-me-climate') || {}).value || d.meteo.climate;
      d.meteo.current = weatherRoll(d.meteo.season, d.meteo.climate);
      persist(); showMeteo(); break;
    }
    case 'meteo-manual':
      d.meteo.current = {
        sky: (($('gnb-me-sky') || {}).value || '—').slice(0, 40),
        precip: (($('gnb-me-precip') || {}).value || 'asciutto').slice(0, 40),
        wind: (($('gnb-me-wind') || {}).value || 'calma').slice(0, 40),
        temp: clamp(($('gnb-me-temp') || {}).value, -60, 60, 15),
        vis: 'impostato a mano: visibilita\' a giudizio del master',
        d20: 0, at: Date.now()
      };
      persist(); showMeteo(); break;
    case 'light-start': {
      const l = LIGHTS.find(x => x.id === arg);
      if (l) d.meteo.light = { id: l.id, endAt: Date.now() + l.minutes * 60000 };
      persist(); showToast(l ? l.name + ' accesa.' : ''); showMeteo(); break;
    }
    case 'light-minus':
      if (d.meteo.light) d.meteo.light.endAt -= 10 * 60000;
      persist(); showMeteo(); break;
    case 'light-off': d.meteo.light = null; persist(); showMeteo(); break;
    case 'meteo-dv': {
      const v = ($('gnb-me-dv') || {}).value;
      d.meteo.darkvisionM = v === '' || v == null ? -1 : clamp(v, 0, 120, 0);
      persist(); showMeteo(); break;
    }
  }
}
function onChange(e) {
  const cb = e.target && e.target.closest && e.target.closest('[data-gnb-prep]');
  if (!cb || !prepSel) return;
  if (cb.checked) prepSel.ids.add(cb.dataset.gnbPrep);
  else prepSel.ids.delete(cb.dataset.gnbPrep);
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  const start = () => {
    const dlg = typeof $ === 'function' ? $('dialog') : null;
    if (dlg && typeof MutationObserver !== 'undefined')
      new MutationObserver(() => { try { injectHub(); } catch (e) {} })
        .observe(dlg, { childList: true });
    injectHub();
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
  else setTimeout(start, 0);
}
/* Esposto per test e integrazione. */
if (typeof window !== 'undefined')
  window.gnb = { hub: showHub, prep: showPrep, shop: showShop,
    travel: showTravel, meteo: showMeteo,
    _test: { payCalc, cpToCoins, coinsTotalCp, cartTotals, travelCalc,
      weatherRoll, prepSuggestions, maxSpellLevel, prepEstimate,
      darkvisionM, data, charKey, CATALOG, LIGHTS, PACE } };
})();

/* === giro-next modC.js === */

/* ===== Giro next · Modulo C (proposte 9, 10) =====
   9) PNG e relazioni   10) Statistiche del personaggio nel tempo
   Snippet APPENDIBILE in fondo ad app.js (stesso scope globale).
   Usa SOLO: state, C(), $, esc, showDialog, closeDialog, save,
   showToast, renderLabels, state.rollLog (tutti con guardie).
   In piu' legge, se presenti, gli eventi del diario giro10
   (C().vaiTuttoB.giro10.hpEvents / .rolls): sola lettura.
   Persistenza: state.extrasVaiTuttoB.giroNextC (globale, con
   sotto-chiave per personaggio indice|nome-normalizzato).
   AUDIT INTEGRAZIONE: vtBSanitizeExtras() della base conserva
   solo giro15/giro10 e SCARTA giroNextC a ogni vtBHydrate()
   (avvio vtB e apertura pannello vtB); anche vtBMirrorWrite()
   lo perde. Finche' il sanitize non ammette giroNextC, qui
   teniamo uno specchio in localStorage ('scheda-giro-next-c-v1')
   e riagganciamo l'oggetto in state a ogni accesso (stesso
   schema del modulo g10a). Fix consigliato in integrazione:
   in vtBSanitizeExtras aggiungere
     if(raw.giroNextC&&typeof raw.giroNextC==='object')
       x.giroNextC=raw.giroNextC;
   poi lo specchio resta solo come rete di sicurezza.
   Ingresso: voce iniettata in «Strumenti e aggiunte»
   (data-gnc) + window.__gnc.open('npc'|'stats').
   Dati storici: snapshot e PNG esistono SOLO da quando questo
   modulo viene aperto la prima volta (startedAt dichiarato in
   interfaccia). Nessun passato viene ricostruito o inventato:
   il registro tiri base non ha orari, il diario giro10 ha
   eventi solo da quando e' attivo su quel personaggio.
   Nessuna rete, nessun costo. */
(function(){
'use strict';
if(typeof window!=='undefined'&&window.__gnc) return;

var GNC_MIRROR='scheda-giro-next-c-v1';
var GNC_ATT=['Alleato','Amichevole','Neutrale','Sospettoso','Ostile','Sconosciuto'];
var GNC_COIN_NAMES=['MR','MA','ME','MO','MP'];
var GNC_MAX_NPC=200, GNC_MAX_SNAP=400, GNC_NOTES_CAP=30000;
var gncMem=null;              /* copia canonica sanitizzata */
var gncView='npc';            /* 'npc' | 'stats' */
var gncQuery='', gncAttFilter='', gncEditId=null, gncDelArm=null;
var gncCmpA=null, gncCmpB=null; /* timestamp snapshot confronto */

/* ---------- utilita' ---------- */
function gncIsObj(v){ return !!v&&typeof v==='object'&&!Array.isArray(v); }
function gncStr(v,max){ return typeof v==='string'?v.slice(0,max||200):''; }
function gncNum(v,fb){ v=+v; return Number.isFinite(v)?v:(fb||0); }
function gncClamp(v,lo,hi,fb){ return Math.max(lo,Math.min(hi,gncNum(v,fb))); }
function gncNorm(s){ return String(s||'').toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim(); }
function gncEsc(s){ return typeof esc==='function'?esc(s)
  :String(s==null?'':s).replace(/[&<>"']/g,function(ch){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]; }); }
function gncEl(id){ return typeof $==='function'?$(id)
  :(typeof document!=='undefined'?document.getElementById(id):null); }
function gncToast(msg){ if(typeof showToast==='function'){
  try{ showToast(msg); }catch(e){} } }
function gncChar(){ try{ return typeof C==='function'?C():null; }
  catch(e){ return null; } }
function gncDay(at){ var d=new Date(at||Date.now());
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')
    +'-'+String(d.getDate()).padStart(2,'0'); }
function gncWhen(at){ if(!at) return 'mai'; var d=new Date(at);
  return d.toLocaleDateString('it-IT')+' '
    +d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}); }
function gncDate(at){ return at?new Date(at).toLocaleDateString('it-IT'):'—'; }
function gncId(){ return 'npc-'+Date.now().toString(36)+'-'
  +Math.random().toString(36).slice(2,8); }
/* Monete base: coins=[MR,MA,ME,MO,MP], 1 MO = 100 MR
   (stessa formula della base: MR+MA*10+ME*50+MO*100+MP*1000). */
function gncCoinsMO(coins){
  var c=Array.isArray(coins)?coins:[];
  var mr=gncNum(c[0])+gncNum(c[1])*10+gncNum(c[2])*50
        +gncNum(c[3])*100+gncNum(c[4])*1000;
  return mr/100;
}
function gncFmtMO(v){ return (+v||0).toLocaleString('it-IT',
  {maximumFractionDigits:2})+' MO'; }

/* ---------- sanitize ---------- */
function gncSanNpc(raw){
  if(!gncIsObj(raw)) return null;
  var name=gncStr(raw.name,120).trim();
  if(!name) return null;
  return { id:gncStr(raw.id,60)||gncId(), name:name,
    role:gncStr(raw.role,120), place:gncStr(raw.place,120),
    attitude:GNC_ATT.indexOf(raw.attitude)>=0?raw.attitude:'Sconosciuto',
    notes:gncStr(raw.notes,4000),
    lastMet:/^\d{4}-\d{2}-\d{2}$/.test(raw.lastMet||'')?raw.lastMet:'',
    createdAt:gncNum(raw.createdAt,0), updatedAt:gncNum(raw.updatedAt,0) };
}
function gncSanSnap(raw){
  if(!gncIsObj(raw)||!gncNum(raw.at,0)) return null;
  var coins=Array.isArray(raw.coins)?raw.coins:[];
  return { at:gncNum(raw.at), manual:!!raw.manual,
    level:Math.round(gncClamp(raw.level,1,20,1)),
    xp:Math.round(gncClamp(raw.xp,0,999999,0)),
    hpCur:Math.round(gncClamp(raw.hpCur,-999,9999,0)),
    hpMax:Math.round(gncClamp(raw.hpMax,0,9999,0)),
    hpTemp:Math.round(gncClamp(raw.hpTemp,0,9999,0)),
    coins:[0,1,2,3,4].map(function(i){
      return Math.round(gncClamp(coins[i],0,999999999,0)); }) };
}
function gncSanChar(raw){
  var x={npcs:[],snaps:[],autoSnap:true};
  if(!gncIsObj(raw)) return x;
  if(Array.isArray(raw.npcs))
    x.npcs=raw.npcs.map(gncSanNpc).filter(Boolean).slice(0,GNC_MAX_NPC);
  if(Array.isArray(raw.snaps)){
    var seen={};
    x.snaps=raw.snaps.map(gncSanSnap).filter(Boolean)
      .sort(function(a,b){ return a.at-b.at; })
      .filter(function(s){ if(seen[s.at]) return false;
        seen[s.at]=1; return true; })
      .slice(-GNC_MAX_SNAP);
  }
  x.autoSnap=raw.autoSnap!==false;
  return x;
}
function gncSanStore(raw){
  var x={v:1,startedAt:0,updatedAt:0,chars:{}};
  if(!gncIsObj(raw)) return x;
  x.startedAt=gncNum(raw.startedAt,0);
  x.updatedAt=gncNum(raw.updatedAt,0);
  if(gncIsObj(raw.chars))
    Object.keys(raw.chars).slice(0,120).forEach(function(k){
      x.chars[String(k).slice(0,160)]=gncSanChar(raw.chars[k]); });
  return x;
}

/* ---------- persistenza: state + specchio ---------- */
function gncReadMirror(){
  try{ var raw=localStorage.getItem(GNC_MIRROR);
    return raw?gncSanStore(JSON.parse(raw)):null;
  }catch(e){ return null; }
}
function gncWriteMirror(){
  try{ localStorage.setItem(GNC_MIRROR,JSON.stringify(gncMem)); }
  catch(e){ /* quota: resta state finche' la base lo conserva */ }
}
function gncAttach(){
  /* Riaggancia la copia canonica in state: vtBHydrate puo'
     aver sostituito extrasVaiTuttoB scartando giroNextC. */
  if(typeof state==='undefined'||!state) return;
  if(!gncIsObj(state.extrasVaiTuttoB)) state.extrasVaiTuttoB={};
  if(state.extrasVaiTuttoB.giroNextC!==gncMem)
    state.extrasVaiTuttoB.giroNextC=gncMem;
}
function gncStore(){
  if(gncMem){
    /* Import/sync sostituiscono l'intero oggetto state: se il
       nuovo state porta un giroNextC piu' recente (backup),
       adottarlo invece di sovrascriverlo con lo specchio. */
    try{ var inc=typeof state!=='undefined'&&state
        &&gncIsObj(state.extrasVaiTuttoB)
        ?state.extrasVaiTuttoB.giroNextC:null;
      if(gncIsObj(inc)&&inc!==gncMem
         &&gncNum(inc.updatedAt,0)>gncMem.updatedAt){
        gncMem=gncSanStore(inc); gncWriteMirror(); }
    }catch(e){}
  }
  if(!gncMem){
    var fromState=null;
    try{ if(typeof state!=='undefined'&&state
        &&gncIsObj(state.extrasVaiTuttoB)
        &&gncIsObj(state.extrasVaiTuttoB.giroNextC))
      fromState=gncSanStore(state.extrasVaiTuttoB.giroNextC);
    }catch(e){}
    var mirror=gncReadMirror();
    /* Vince la copia piu' recente (updatedAt); a pari, state. */
    gncMem=(mirror&&(!fromState
      ||mirror.updatedAt>fromState.updatedAt))?mirror
      :(fromState||gncSanStore(null));
    if(!gncMem.startedAt) gncMem.startedAt=Date.now();
  }
  gncAttach();
  return gncMem;
}
function gncPersist(immediate){
  var s=gncStore(); s.updatedAt=Date.now(); gncAttach(); gncWriteMirror();
  if(typeof save==='function'){ try{ save(!!immediate); }catch(e){} }
}
function gncCharKey(ch){
  var i=(typeof state!=='undefined'&&state
    &&Array.isArray(state.characters))?state.characters.indexOf(ch):-1;
  return i+'|'+gncNorm(ch&&ch.name);
}
function gncCharData(ch){
  var c=ch||gncChar(); if(!c) return gncSanChar(null);
  var s=gncStore(), key=gncCharKey(c);
  if(!s.chars[key]){
    /* Rinominato: adotta la voce con lo stesso indice il cui
       vecchio nome non e' piu' tra i personaggi (mai rubare
       i dati di un personaggio ancora presente). */
    var idx=key.split('|')[0]+'|';
    var names=(state.characters||[]).map(function(x){
      return gncNorm(x&&x.name); });
    var orphan=Object.keys(s.chars).filter(function(k){
      return k.indexOf(idx)===0
        &&names.indexOf(k.slice(idx.length))<0; });
    if(orphan.length===1){
      s.chars[key]=s.chars[orphan[0]]; delete s.chars[orphan[0]];
    }else s.chars[key]=gncSanChar(null);
  }
  return s.chars[key];
}

/* ---------- 10) snapshot periodici ---------- */
function gncSnapOf(c,manual,at){
  return gncSanSnap({at:at||Date.now(),manual:!!manual,
    level:c.level,xp:c.xp,hpCur:c.hpCurrent,hpMax:c.hpMax,
    hpTemp:c.hpTemp,coins:c.coins});
}
function gncSameCore(a,b){
  return a&&b&&a.level===b.level&&a.xp===b.xp&&a.hpMax===b.hpMax
    &&gncCoinsMO(a.coins)===gncCoinsMO(b.coins);
}
/* Regola: al massimo uno snapshot automatico al giorno (prima
   apertura del giorno), piu' uno immediato se il livello e'
   cambiato dall'ultimo. Manuale sempre possibile. Ritorna lo
   snapshot aggiunto o null. */
function gncMaybeSnap(force){
  var c=gncChar(); if(!c) return null;
  var d=gncCharData(c), now=Date.now();
  var last=d.snaps[d.snaps.length-1]||null;
  if(!force){
    if(!d.autoSnap) return null;
    var levelChanged=last&&last.level!==Math.round(gncClamp(c.level,1,20,1));
    if(last&&gncDay(last.at)===gncDay(now)&&!levelChanged) return null;
    if(last&&gncSameCore(last,gncSnapOf(c,false,now))
       &&gncDay(last.at)===gncDay(now)) return null;
  }
  var snap=gncSnapOf(c,!!force,now);
  if(last&&last.at===snap.at) snap.at=last.at+1;
  d.snaps.push(snap);
  d.snaps=d.snaps.slice(-GNC_MAX_SNAP);
  gncPersist(false);
  return snap;
}

/* ---------- 10) diario giro10 + registro (sola lettura) ---------- */
function gncDiary(c){
  var g=c&&gncIsObj(c.vaiTuttoB)&&gncIsObj(c.vaiTuttoB.giro10)
    ?c.vaiTuttoB.giro10:null;
  var hp=g&&Array.isArray(g.hpEvents)?g.hpEvents.filter(gncIsObj):[];
  var rolls=g&&Array.isArray(g.rolls)?g.rolls.filter(gncIsObj):[];
  return {present:!!g,hpEvents:hp,rolls:rolls,
    startedAt:g?gncNum(g.sessionStartedAt,0):0};
}
function gncDiaryAgg(diary){
  var byDay={}, dmg=0, heal=0;
  diary.hpEvents.forEach(function(e){
    var day=gncDay(gncNum(e.at)); if(!gncNum(e.at)) return;
    byDay[day]=byDay[day]||{day:day,dmg:0,heal:0,rolls:0};
    if(e.kind==='danno'){ byDay[day].dmg+=Math.abs(gncNum(e.amount));
      dmg+=Math.abs(gncNum(e.amount)); }
    if(e.kind==='cura'){ byDay[day].heal+=Math.abs(gncNum(e.amount));
      heal+=Math.abs(gncNum(e.amount)); }
  });
  diary.rolls.forEach(function(r){
    if(!gncNum(r.at)) return;
    var day=gncDay(r.at);
    byDay[day]=byDay[day]||{day:day,dmg:0,heal:0,rolls:0};
    byDay[day].rolls++;
  });
  var days=Object.keys(byDay).sort().map(function(k){ return byDay[k]; });
  var totals=diary.rolls.map(function(r){ return gncNum(r.total); });
  return {days:days.slice(-14),dmg:dmg,heal:heal,
    rolls:diary.rolls.length,
    rollAvg:totals.length?totals.reduce(function(a,v){return a+v;},0)
      /totals.length:null,
    nat20:diary.rolls.filter(function(r){return r.raw===20;}).length,
    nat1:diary.rolls.filter(function(r){return r.raw===1;}).length};
}
function gncRollLogAgg(){
  var log=(typeof state!=='undefined'&&state
    &&Array.isArray(state.rollLog))?state.rollLog:[];
  var totals=log.filter(function(r){ return r
      &&typeof r.total==='number'&&Number.isFinite(r.total); })
    .map(function(r){ return r.total; });
  return {count:totals.length,
    avg:totals.length?totals.reduce(function(a,v){return a+v;},0)
      /totals.length:null};
}

/* ---------- 10) grafici SVG/barre (funzioni pure) ---------- */
function gncLineChart(points,label,fmt){
  /* points: [{at,v}] ordinati. SVG semplice, nessun asse inventato:
     min/max reali etichettati, date prima/ultima. */
  var W=320,H=110,P=8;
  if(!points.length) return '<p class="small">Nessun dato per '
    +gncEsc(label)+'.</p>';
  var vs=points.map(function(p){ return p.v; });
  var min=Math.min.apply(null,vs), max=Math.max.apply(null,vs);
  if(min===max){ min-=1; max+=1; }
  var t0=points[0].at, t1=points[points.length-1].at;
  var x=function(at){ return t1===t0?W/2
    :P+(W-2*P)*(at-t0)/(t1-t0); };
  var y=function(v){ return H-22-(H-40)*(v-min)/(max-min); };
  var pts=points.map(function(p){
    return x(p.at).toFixed(1)+','+y(p.v).toFixed(1); }).join(' ');
  var dots=points.map(function(p){
    return '<circle cx="'+x(p.at).toFixed(1)+'" cy="'+y(p.v).toFixed(1)
      +'" r="3"><title>'+gncEsc(gncDate(p.at)+': '+fmt(p.v))
      +'</title></circle>'; }).join('');
  return '<figure class="gnc-chart"><figcaption>'+gncEsc(label)
    +' · min '+gncEsc(fmt(Math.min.apply(null,vs)))
    +' · max '+gncEsc(fmt(Math.max.apply(null,vs)))+'</figcaption>'
    +'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'
    +gncEsc(label)+': da '+gncEsc(fmt(points[0].v))+' a '
    +gncEsc(fmt(points[points.length-1].v))+'">'
    +(points.length>1?'<polyline points="'+pts+'"/>':'')+dots
    +'<text x="'+P+'" y="'+(H-6)+'">'+gncEsc(gncDate(t0))+'</text>'
    +'<text x="'+(W-P)+'" y="'+(H-6)+'" text-anchor="end">'
    +gncEsc(gncDate(t1))+'</text></svg></figure>';
}
function gncBars(days){
  if(!days.length) return '';
  var max=1;
  days.forEach(function(d){ max=Math.max(max,d.dmg,d.heal,d.rolls); });
  var bar=function(v,cls,label){
    return '<span class="gnc-bar '+cls+'" title="'+gncEsc(label)
      +'" style="height:'+Math.max(2,Math.round(56*v/max))+'px"></span>'; };
  return '<div class="gnc-bars" role="img" aria-label="Danni, cure '
    +'e tiri per giorno (ultimi '+days.length+' giorni con dati)">'
    +days.map(function(d){
      return '<div class="gnc-bargroup"><div class="gnc-barset">'
        +bar(d.dmg,'dmg','Danni '+d.dmg)+bar(d.heal,'heal','Cure '+d.heal)
        +bar(d.rolls,'rolls','Tiri '+d.rolls)+'</div>'
        +'<span class="gnc-barday">'+gncEsc(d.day.slice(5))+'</span>'
        +'<span class="gnc-barvals">'+d.dmg+'/'+d.heal+'/'+d.rolls
        +'</span></div>'; }).join('')
    +'</div><p class="small">Barre per giorno: '
    +'<span class="gnc-key dmg"></span>danni subiti · '
    +'<span class="gnc-key heal"></span>cure ricevute · '
    +'<span class="gnc-key rolls"></span>tiri (valori danni/cure/tiri '
    +'sotto ogni giorno).</p>';
}
function gncDelta(a,b){
  if(!a||!b) return null;
  return {level:b.level-a.level,xp:b.xp-a.xp,
    hpMax:b.hpMax-a.hpMax,hpCur:b.hpCur-a.hpCur,
    mo:Math.round((gncCoinsMO(b.coins)-gncCoinsMO(a.coins))*100)/100};
}
function gncSigned(v){ return (v>0?'+':'')+v; }

/* ---------- 9) PNG: ricerca, export, note ---------- */
function gncNpcFilter(npcs,query,att){
  var q=gncNorm(query);
  return npcs.filter(function(n){
    if(att&&n.attitude!==att) return false;
    if(!q) return true;
    return gncNorm([n.name,n.role,n.place,n.attitude,n.notes]
      .join(' ')).indexOf(q)>=0;
  }).slice().sort(function(a,b){
    return String(b.lastMet||'').localeCompare(String(a.lastMet||''))
      ||a.name.localeCompare(b.name,'it'); });
}
function gncNpcText(npcs,charName){
  var lines=['PNG e relazioni'+(charName?' · '+charName:'')
    +' · esportato il '+new Date().toLocaleDateString('it-IT'),''];
  if(!npcs.length) lines.push('Nessun PNG registrato.');
  npcs.forEach(function(n){
    lines.push('— '+n.name
      +(n.role?' · '+n.role:'')+(n.place?' · '+n.place:''));
    lines.push('  Atteggiamento: '+n.attitude
      +(n.lastMet?' · Ultimo incontro: '
        +new Date(n.lastMet+'T12:00:00').toLocaleDateString('it-IT'):''));
    if(n.notes) n.notes.split('\n').forEach(function(l){
      lines.push('  '+l); });
    lines.push('');
  });
  return lines.join('\n').trim()+'\n';
}
function gncNotesExcerpt(notes,name){
  var text=String(notes||''), q=gncNorm(name);
  if(!q||!text) return '';
  var lines=text.split('\n');
  for(var i=0;i<lines.length;i++)
    if(gncNorm(lines[i]).indexOf(q)>=0)
      return lines.slice(Math.max(0,i-1),i+2).join('\n').slice(0,400);
  return '';
}
function gncAppendToNotes(c,n){
  var cur=String(c.sessionNotes||'');
  var stamp=new Date().toLocaleDateString('it-IT');
  var block='— PNG: '+n.name+(n.role?' ('+n.role+')':'')
    +(n.place?' · '+n.place:'')+' · '+n.attitude+' · '+stamp+' —'
    +(n.notes?'\n'+n.notes:'');
  var next=(cur?cur.replace(/\n*$/,'\n\n'):'')+block+'\n';
  if(next.length>GNC_NOTES_CAP) return false;
  c.sessionNotes=next;
  gncPersist(true);
  if(typeof renderLabels==='function'){
    try{ renderLabels(); }catch(e){} }
  return true;
}

/* ---------- interfaccia ---------- */
function gncHead(title){
  var c=gncChar();
  return '<h2>'+gncEsc(title)+'</h2>'
    +'<p class="small">'+gncEsc((c&&c.name)||'Senza nome')
    +' · dati registrati da ora: storico dal '
    +gncEsc(gncDate(gncStore().startedAt))
    +' (prima apertura di queste sezioni). Il passato non '
    +'viene ricostruito.</p>'
    +'<div class="row" role="tablist" aria-label="Sezioni modulo C">'
    +'<button type="button" class="ghost" data-gnc="tab" data-arg="npc"'
    +' aria-pressed="'+(gncView==='npc')+'">PNG e relazioni</button>'
    +'<button type="button" class="ghost" data-gnc="tab" data-arg="stats"'
    +' aria-pressed="'+(gncView==='stats')+'">Statistiche nel tempo</button>'
    +'</div>';
}
function gncFoot(){
  return '<div class="row"><button type="button" class="act" '
    +'data-gnc="close">Chiudi</button></div>';
}
function gncNpcHtml(){
  var c=gncChar(), d=gncCharData(c);
  var list=gncNpcFilter(d.npcs,gncQuery,gncAttFilter);
  var html=gncHead('PNG e relazioni');
  html+='<div class="row"><input type="search" id="gnc-q" '
    +'placeholder="Cerca nome, ruolo, luogo, note…" aria-label="Cerca PNG" '
    +'value="'+gncEsc(gncQuery)+'" style="flex:1">'
    +'<select id="gnc-att" class="cast-slot" aria-label="Filtra atteggiamento" '
    +'style="width:auto"><option value="">Tutti gli atteggiamenti</option>'
    +GNC_ATT.map(function(a){ return '<option'+(a===gncAttFilter?' selected':'')
      +'>'+gncEsc(a)+'</option>'; }).join('')+'</select></div>';
  html+='<div class="row"><input type="text" id="gnc-quick" '
    +'placeholder="Nome del nuovo PNG" aria-label="Nome del nuovo PNG" '
    +'style="flex:1"><button type="button" class="act" data-gnc="npc-add">'
    +'Aggiungi</button></div>';
  if(!d.npcs.length)
    html+='<p role="status">Nessun PNG ancora. Aggiungi la prima '
      +'scheda qui sopra: nome basta, il resto si compila dopo.</p>';
  else if(!list.length)
    html+='<p role="status">Nessun PNG corrisponde alla ricerca '
      +'('+d.npcs.length+' in totale).</p>';
  list.forEach(function(n){
    var excerpt=gncNotesExcerpt(c&&c.sessionNotes,n.name);
    html+='<article class="gnc-card"><div class="row" style="justify-content:flex-start">'
      +'<strong class="grow">'+gncEsc(n.name)+'</strong>'
      +'<span class="gnc-chip att-'+gncNorm(n.attitude)+'">'
      +gncEsc(n.attitude)+'</span></div>'
      +'<p class="small">'+gncEsc([n.role,n.place].filter(Boolean)
        .join(' · ')||'Ruolo e luogo da definire')
      +(n.lastMet?' · Ultimo incontro: '+gncEsc(gncDate(
        new Date(n.lastMet+'T12:00:00').getTime())):'')+'</p>'
      +(n.notes?'<p class="gnc-notes">'+gncEsc(n.notes)+'</p>':'')
      +(excerpt?'<p class="small">Nelle note di sessione: «'
        +gncEsc(excerpt)+'»</p>'
        :'<p class="small">Non compare ancora nelle note di sessione.</p>')
      +'<div class="row" style="justify-content:flex-start">'
      +'<button type="button" class="ghost" data-gnc="npc-edit" data-arg="'
      +gncEsc(n.id)+'">Modifica</button>'
      +'<button type="button" class="ghost" data-gnc="npc-met" data-arg="'
      +gncEsc(n.id)+'">Incontrato oggi</button>'
      +'<button type="button" class="ghost" data-gnc="npc-notes" data-arg="'
      +gncEsc(n.id)+'">Aggiungi alle note di sessione</button>'
      +'<button type="button" class="ghost" data-gnc="npc-del" data-arg="'
      +gncEsc(n.id)+'">'+(gncDelArm===n.id
        ?'Confermi eliminazione?':'Elimina')+'</button>'
      +'</div></article>';
  });
  if(d.npcs.length)
    html+='<h3>Esporta in testo</h3>'
      +'<textarea id="gnc-export" rows="6" readonly aria-label="PNG in testo">'
      +gncEsc(gncNpcText(gncNpcFilter(d.npcs,'',''),c&&c.name))+'</textarea>'
      +'<div class="row"><button type="button" class="ghost" '
      +'data-gnc="npc-copy">Copia testo</button>'
      +'<button type="button" class="ghost" data-gnc="npc-download">'
      +'Scarica .txt</button></div>';
  return html+gncFoot();
}
function gncNpcFormHtml(n){
  var isNew=!n;
  n=n||{name:'',role:'',place:'',attitude:'Sconosciuto',notes:'',
    lastMet:gncDay()};
  var field=function(id,label,val,type){
    return '<label class="gnc-field" for="'+id+'">'+label+'</label>'
      +'<input type="'+(type||'text')+'" id="'+id+'" value="'
      +gncEsc(val)+'">'; };
  return gncHead(isNew?'Nuovo PNG':'Modifica PNG')
    +field('gnc-f-name','Nome',n.name)
    +field('gnc-f-role','Ruolo (es. locandiere, capitano delle guardie)',n.role)
    +field('gnc-f-place','Luogo (dove si trova di solito)',n.place)
    +'<label class="gnc-field" for="gnc-f-att">Atteggiamento</label>'
    +'<select id="gnc-f-att" class="cast-slot">'
    +GNC_ATT.map(function(a){ return '<option'+(a===n.attitude?' selected':'')
      +'>'+gncEsc(a)+'</option>'; }).join('')+'</select>'
    +field('gnc-f-met','Ultimo incontro',n.lastMet,'date')
    +'<label class="gnc-field" for="gnc-f-notes">Note (promesse, debiti, '
    +'segreti, cosa vuole)</label>'
    +'<textarea id="gnc-f-notes" rows="4">'+gncEsc(n.notes)+'</textarea>'
    +'<div class="row"><button type="button" class="act" data-gnc="npc-save">'
    +'Salva scheda</button>'
    +'<button type="button" class="ghost" data-gnc="tab" data-arg="npc">'
    +'Annulla</button></div>'+gncFoot();
}
function gncStatsHtml(){
  var c=gncChar(), d=gncCharData(c);
  var snaps=d.snaps;
  var html=gncHead('Statistiche nel tempo');
  var cur=c?gncSnapOf(c,false,Date.now()):null;
  if(cur) html+='<p><strong>Ora:</strong> livello '+cur.level
    +' · PF '+cur.hpCur+'/'+cur.hpMax
    +(cur.hpTemp?' (+'+cur.hpTemp+' temp.)':'')
    +' · '+cur.xp.toLocaleString('it-IT')+' PE · '
    +gncFmtMO(gncCoinsMO(cur.coins))+' ('
    +cur.coins.map(function(v,i){ return v+' '+GNC_COIN_NAMES[i]; })
      .join(' · ')+')</p>';
  html+='<div class="row"><button type="button" class="ghost" '
    +'data-gnc="snap-now">Snapshot ora</button>'
    +'<button type="button" class="ghost" data-gnc="snap-auto" '
    +'aria-pressed="'+d.autoSnap+'">Snapshot giornaliero automatico: '
    +(d.autoSnap?'attivo ◆':'spento ◇')+'</button></div>'
    +'<p class="small">Uno snapshot automatico al giorno alla prima '
    +'apertura (piu\' uno se cambia il livello): livello, PF, PE e '
    +'monete. Snapshot conservati: '+snaps.length
    +(snaps.length?' · dal '+gncEsc(gncDate(snaps[0].at))
      +' al '+gncEsc(gncDate(snaps[snaps.length-1].at)):'')
    +'.</p>';
  if(snaps.length<2)
    html+='<p role="status">Servono almeno due snapshot per grafici '
      +'e confronti: il primo e\' stato preso ora, gli altri arrivano '
      +'nei prossimi giorni (o con «Snapshot ora»).</p>';
  else{
    var series=function(get){ return snaps.map(function(s){
      return {at:s.at,v:get(s)}; }); };
    html+=gncLineChart(series(function(s){ return s.xp; }),
        'Punti esperienza',function(v){
          return v.toLocaleString('it-IT')+' PE'; })
      +gncLineChart(series(function(s){ return gncCoinsMO(s.coins); }),
        'Monete (valore in MO)',gncFmtMO)
      +gncLineChart(series(function(s){ return s.hpMax; }),
        'PF massimi',function(v){ return v+' PF'; })
      +gncLineChart(series(function(s){ return s.level; }),
        'Livello',function(v){ return v+'°'; });
    /* Confronto tra due date scelte. */
    var a=snaps.filter(function(s){ return s.at===gncCmpA; })[0]
      ||snaps[0];
    var b=snaps.filter(function(s){ return s.at===gncCmpB; })[0]
      ||snaps[snaps.length-1];
    if(a.at>b.at){ var tmp=a; a=b; b=tmp; }
    var opt=function(sel){ return snaps.map(function(s){
      return '<option value="'+s.at+'"'+(s.at===sel?' selected':'')+'>'
        +gncEsc(gncWhen(s.at))+' · liv. '+s.level+'</option>'; }).join(''); };
    var dl=gncDelta(a,b);
    html+='<h3>Confronto tra date</h3><div class="row">'
      +'<select id="gnc-cmp-a" class="cast-slot" aria-label="Data iniziale" '
      +'style="flex:1">'+opt(a.at)+'</select>'
      +'<select id="gnc-cmp-b" class="cast-slot" aria-label="Data finale" '
      +'style="flex:1">'+opt(b.at)+'</select></div>'
      +'<table class="gnc-table"><thead><tr><th></th><th>'
      +gncEsc(gncDate(a.at))+'</th><th>'+gncEsc(gncDate(b.at))
      +'</th><th>Variazione</th></tr></thead><tbody>'
      +[['Livello',a.level+'°',b.level+'°',gncSigned(dl.level)],
        ['PE',a.xp.toLocaleString('it-IT'),b.xp.toLocaleString('it-IT'),
          gncSigned(dl.xp)],
        ['PF massimi',a.hpMax,b.hpMax,gncSigned(dl.hpMax)],
        ['PF al momento',a.hpCur,b.hpCur,gncSigned(dl.hpCur)],
        ['Monete',gncFmtMO(gncCoinsMO(a.coins)),
          gncFmtMO(gncCoinsMO(b.coins)),
          (dl.mo>0?'+':'')+gncFmtMO(dl.mo)]]
        .map(function(r){ return '<tr><th>'+gncEsc(r[0])+'</th><td>'
          +gncEsc(r[1])+'</td><td>'+gncEsc(r[2])+'</td><td>'
          +gncEsc(r[3])+'</td></tr>'; }).join('')
      +'</tbody></table>';
  }
  /* Tiri / danni / cure: diario giro10 se c'e', altrimenti
     solo il registro tiri attuale (senza orari, dichiarato). */
  var diary=gncDiary(c), agg=gncDiaryAgg(diary);
  html+='<h3>Tiri, danni e cure</h3>';
  if(diary.present&&(agg.rolls||agg.dmg||agg.heal)){
    html+='<p class="small">Dal diario di sessione'
      +(diary.startedAt?' (registrazione dal '
        +gncEsc(gncDate(diary.startedAt))+')':'')
      +': solo eventi registrati da quando il diario e\' attivo '
      +'su questo personaggio.</p>'
      +'<p>Tiri registrati: '+agg.rolls
      +(agg.rollAvg!=null?' · media totali '+agg.rollAvg.toFixed(1):'')
      +' · 20 naturali '+agg.nat20+' · 1 naturali '+agg.nat1
      +'<br>Danni subiti: '+agg.dmg+' · Cure ricevute: '+agg.heal+'</p>'
      +gncBars(agg.days);
  }else{
    var rl=gncRollLogAgg();
    html+='<p class="small">Diario di sessione senza eventi per '
      +'questo personaggio: danni e cure non sono disponibili '
      +'(si registrano da quando il diario e\' attivo). '
      +'Registro dei tiri attuale: '+rl.count+' tiri'
      +(rl.avg!=null?', media totali '+rl.avg.toFixed(1):'')
      +' — il registro non ha orari, quindi niente andamento '
      +'nel tempo per questi.</p>';
  }
  return html+gncFoot();
}
function gncRender(){
  if(typeof showDialog!=='function') return;
  showDialog(gncView==='stats'?gncStatsHtml():gncNpcHtml());
  var q=gncEl('gnc-q');
  if(q){ q.oninput=function(){ gncQuery=q.value;
      var pos=q.selectionStart; gncRender();
      var q2=gncEl('gnc-q'); if(q2){ q2.focus();
        try{ q2.setSelectionRange(pos,pos); }catch(e){} } }; }
  var att=gncEl('gnc-att');
  if(att) att.onchange=function(){ gncAttFilter=att.value; gncRender(); };
  var ca=gncEl('gnc-cmp-a'), cb=gncEl('gnc-cmp-b');
  if(ca) ca.onchange=function(){ gncCmpA=+ca.value; gncRender(); };
  if(cb) cb.onchange=function(){ gncCmpB=+cb.value; gncRender(); };
}
function gncOpen(view){
  gncView=view==='stats'?'stats':'npc';
  gncEditId=null; gncDelArm=null;
  gncMaybeSnap(false);
  gncRender();
}

/* ---------- azioni ---------- */
function gncFindNpc(id){
  var d=gncCharData();
  return d.npcs.filter(function(n){ return n.id===id; })[0]||null;
}
function gncHandle(act,arg){
  var c=gncChar(), d=gncCharData(c);
  if(act==='close'){ if(typeof closeDialog==='function') closeDialog(false); }
  else if(act==='tab'){ gncView=arg==='stats'?'stats':'npc';
    gncEditId=null; gncDelArm=null; gncRender(); }
  else if(act==='open-npc') gncOpen('npc');
  else if(act==='open-stats') gncOpen('stats');
  else if(act==='npc-add'){
    var input=gncEl('gnc-quick');
    var name=input?input.value.trim():'';
    if(!name){ gncToast('Scrivi prima il nome del PNG.'); return; }
    if(d.npcs.length>=GNC_MAX_NPC){
      gncToast('Massimo '+GNC_MAX_NPC+' PNG per personaggio.'); return; }
    var now=Date.now();
    var npc=gncSanNpc({id:gncId(),name:name,attitude:'Sconosciuto',
      lastMet:gncDay(now),createdAt:now,updatedAt:now});
    d.npcs.push(npc); gncPersist(true);
    gncEditId=npc.id;
    showDialog(gncNpcFormHtml(npc));
    gncToast('Scheda creata: completa ruolo, luogo e note.');
  }
  else if(act==='npc-edit'){
    var n=gncFindNpc(arg); if(!n) return;
    gncEditId=n.id; showDialog(gncNpcFormHtml(n));
  }
  else if(act==='npc-save'){
    var val=function(id){ var el=gncEl(id); return el?el.value:''; };
    var name2=val('gnc-f-name').trim();
    if(!name2){ gncToast('Il nome e\' obbligatorio.'); return; }
    var target=gncEditId?gncFindNpc(gncEditId):null;
    var data={id:target?target.id:gncId(),name:name2,
      role:val('gnc-f-role'),place:val('gnc-f-place'),
      attitude:val('gnc-f-att'),lastMet:val('gnc-f-met'),
      notes:val('gnc-f-notes'),
      createdAt:target?target.createdAt:Date.now(),
      updatedAt:Date.now()};
    var clean=gncSanNpc(data); if(!clean) return;
    if(target) d.npcs[d.npcs.indexOf(target)]=clean;
    else d.npcs.push(clean);
    gncEditId=null; gncPersist(true); gncRender();
    gncToast('Scheda di '+clean.name+' salvata.');
  }
  else if(act==='npc-met'){
    var n2=gncFindNpc(arg); if(!n2) return;
    n2.lastMet=gncDay(); n2.updatedAt=Date.now();
    gncPersist(true); gncRender();
    gncToast('Ultimo incontro con '+n2.name+': oggi.');
  }
  else if(act==='npc-notes'){
    var n3=gncFindNpc(arg); if(!n3||!c) return;
    if(gncAppendToNotes(c,n3))
      gncToast(n3.name+' aggiunto alle note di sessione.');
    else gncToast('Note di sessione quasi piene (30.000 caratteri): '
      +'accorciale prima.');
    gncRender();
  }
  else if(act==='npc-del'){
    if(gncDelArm!==arg){ gncDelArm=arg; gncRender(); return; }
    var n4=gncFindNpc(arg);
    d.npcs=d.npcs.filter(function(x){ return x.id!==arg; });
    gncDelArm=null; gncPersist(true); gncRender();
    gncToast('Scheda di '+((n4&&n4.name)||'PNG')+' eliminata.');
  }
  else if(act==='npc-copy'){
    var ta=gncEl('gnc-export'); if(!ta) return;
    var done=function(){ gncToast('Testo PNG copiato.'); };
    if(typeof navigator!=='undefined'&&navigator.clipboard
       &&navigator.clipboard.writeText)
      navigator.clipboard.writeText(ta.value).then(done,function(){
        ta.focus(); ta.select();
        gncToast('Copia automatica non riuscita: testo selezionato, '
          +'copialo a mano.'); });
    else{ ta.focus(); ta.select();
      gncToast('Testo selezionato: copialo a mano.'); }
  }
  else if(act==='npc-download'){
    var ta2=gncEl('gnc-export'); if(!ta2) return;
    try{
      var blob=new Blob([ta2.value],{type:'text/plain;charset=utf-8'});
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a');
      a.href=url; a.download='png-relazioni.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); },4000);
      gncToast('File png-relazioni.txt scaricato.');
    }catch(e){ gncToast('Download non riuscito: usa Copia testo.'); }
  }
  else if(act==='snap-now'){
    var snap=gncMaybeSnap(true);
    gncRender();
    gncToast(snap?'Snapshot salvato: livello '+snap.level+', '
      +snap.xp.toLocaleString('it-IT')+' PE, '
      +gncFmtMO(gncCoinsMO(snap.coins))+'.':'Snapshot non riuscito.');
  }
  else if(act==='snap-auto'){
    d.autoSnap=!d.autoSnap; gncPersist(true); gncRender();
    gncToast('Snapshot giornaliero automatico '
      +(d.autoSnap?'attivo.':'spento.'));
  }
}

/* ---------- hub: voce in «Strumenti e aggiunte» ---------- */
function gncInject(){
  var dlg=gncEl('dialog'); if(!dlg||!dlg.querySelector) return;
  var h2=dlg.querySelector('h2'); if(!h2) return;
  if(h2.textContent.trim()!=='Strumenti e aggiunte') return;
  if(dlg.querySelector('[data-gnc-inject]')) return;
  var sec=document.createElement('div');
  sec.setAttribute('data-gnc-inject','1');
  sec.innerHTML='<h3>Relazioni e andamento</h3><div class="row">'
    +'<button type="button" class="ghost" data-gnc="open-npc">'
    +'PNG e relazioni</button>'
    +'<button type="button" class="ghost" data-gnc="open-stats">'
    +'Statistiche nel tempo</button></div>';
  var rows=dlg.querySelectorAll('.row'), closeRow=null;
  for(var i=0;i<rows.length;i++)
    if(rows[i].querySelector('[onclick*="closeDialog"]')
       ||rows[i].querySelector('[data-gnc="close"]'))
      closeRow=rows[i];
  if(closeRow) dlg.insertBefore(sec,closeRow); else dlg.appendChild(sec);
}
function gncInit(){
  gncStore(); gncCharData(); gncMaybeSnap(false);
  if(typeof document==='undefined') return;
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('[data-gnc]'):null;
    if(!b) return;
    gncHandle(b.getAttribute('data-gnc'),b.getAttribute('data-arg'));
  });
  var dlg=gncEl('dialog');
  if(dlg&&typeof MutationObserver!=='undefined')
    new MutationObserver(function(){
      try{ gncInject(); }catch(e){} }).observe(dlg,{childList:true});
  /* Snapshot periodico anche senza aprire la sezione:
     controllo ogni minuto, regola giornaliera in gncMaybeSnap. */
  setInterval(function(){ try{ gncMaybeSnap(false); }catch(e){} },60000);
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='hidden'){
      try{ gncMaybeSnap(false); gncPersist(false); }catch(e){} }
  });
}
if(typeof document!=='undefined'){
  if(document.readyState==='loading')
    document.addEventListener('DOMContentLoaded',
      function(){ setTimeout(gncInit,0); });
  else setTimeout(gncInit,0);
}
if(typeof window!=='undefined') window.__gnc={
  open:gncOpen, store:gncStore, charData:gncCharData,
  maybeSnap:gncMaybeSnap,
  _test:{sanStore:gncSanStore,sanNpc:gncSanNpc,sanSnap:gncSanSnap,
    coinsMO:gncCoinsMO,npcFilter:gncNpcFilter,npcText:gncNpcText,
    notesExcerpt:gncNotesExcerpt,lineChart:gncLineChart,bars:gncBars,
    delta:gncDelta,diaryAgg:gncDiaryAgg,day:gncDay,
    appendToNotes:gncAppendToNotes}
};
})();

/* ============================================================
   Giocatore facile 1-15 — scheda del personaggio, niente master.
   Persistenza: extrasVaiTuttoB.giocatore + character.vaiTuttoB.giocatore
   (backup/sync esistenti) + specchio localStorage di sicurezza.
   ============================================================ */
(function(){
'use strict';
var MIRROR='scheda-giocatore-v1';
function obj(x){return x&&typeof x==='object'&&!Array.isArray(x);}
function arr(x){return Array.isArray(x)?x:[];}
function str(x,n){return typeof x==='string'?x.slice(0,n||300):'';}
function num(x,d,min,max){var v=Number(x);if(!isFinite(v))v=d;return Math.max(min,Math.min(max,v));}
function id(p){return p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
function ch(){try{return C();}catch(e){return state.characters[state.active||0];}}
function escH(x){return typeof esc==='function'?esc(x):String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function toast(m){if(typeof showToast==='function')showToast(m);}
function persist(){try{localStorage.setItem(MIRROR,JSON.stringify({g:state.extrasVaiTuttoB&&state.extrasVaiTuttoB.giocatore,chars:state.characters.map(function(c){return c.vaiTuttoB&&c.vaiTuttoB.giocatore;})}));}catch(e){}
 if(typeof save==='function')save(); renderQuick(); renderSimple();}
function defaultsG(){return{v:1,simple:false,reminders:true,ambVol:.45,amb:'off',quickOpen:false};}
function defaultsC(){return{v:1,ammo:{},containers:[{id:'addosso',name:'Addosso',capacity:0,items:[]},{id:'zaino',name:'Zaino',capacity:0,items:[]}],recipes:[],missions:[],places:[],known:[],calendar:[],diary:[],compare:null,lastSnap:null};}
function sanG(raw){var x=defaultsG();if(!obj(raw))return x;x.simple=!!raw.simple;x.reminders=raw.reminders!==false;x.ambVol=num(raw.ambVol,.45,0,1);x.amb=str(raw.amb,30)||'off';x.quickOpen=!!raw.quickOpen;return x;}
function sanItems(a){return arr(a).slice(0,200).filter(obj).map(function(i){return{name:str(i.name,160),qty:num(i.qty,1,0,9999),kg:num(i.kg,0,0,999)};}).filter(function(i){return i.name;});}
function sanC(raw){var x=defaultsC();if(!obj(raw))return x;
 if(obj(raw.ammo))Object.keys(raw.ammo).slice(0,30).forEach(function(k){x.ammo[str(k,80)]=num(raw.ammo[k],0,0,9999);});
 if(Array.isArray(raw.containers)&&raw.containers.length)x.containers=raw.containers.slice(0,20).filter(obj).map(function(c){return{id:str(c.id,60)||id('cont'),name:str(c.name,80)||'Contenitore',capacity:num(c.capacity,0,0,9999),items:sanItems(c.items)};});
 x.recipes=arr(raw.recipes).slice(0,100).filter(obj).map(function(r){return{id:str(r.id,60)||id('ric'),name:str(r.name,120),materials:str(r.materials,500),time:str(r.time,80),check:str(r.check,120),done:num(r.done,0,0,9999)};});
 x.missions=arr(raw.missions).slice(0,100).filter(obj).map(function(r){return{id:str(r.id,60)||id('mis'),title:str(r.title,160),reward:str(r.reward,200),due:str(r.due,80),done:!!r.done,notes:str(r.notes,800)};});
 x.places=arr(raw.places).slice(0,100).filter(obj).map(function(r){return{id:str(r.id,60)||id('luo'),name:str(r.name,140),notes:str(r.notes,1200)};});
 x.known=arr(raw.known).slice(0,150).filter(obj).map(function(r){return{id:str(r.id,60)||id('png'),name:str(r.name,140),notes:str(r.notes,1200)};});
 x.calendar=arr(raw.calendar).slice(0,200).filter(obj).map(function(r){return{id:str(r.id,60)||id('cal'),when:str(r.when,80),title:str(r.title,200),notes:str(r.notes,500)};});
 x.diary=arr(raw.diary).slice(0,500).filter(obj).map(function(r){return{at:num(r.at,0,0,9999999999999),text:str(r.text,600)};});
 x.compare=obj(raw.compare)?raw.compare:null;x.lastSnap=obj(raw.lastSnap)?raw.lastSnap:null;return x;}
function hydrate(){
 if(!state.extrasVaiTuttoB||!obj(state.extrasVaiTuttoB))state.extrasVaiTuttoB={};
 var mirror=null;try{mirror=JSON.parse(localStorage.getItem(MIRROR)||'null');}catch(e){}
 if(!state.extrasVaiTuttoB.giocatore&&mirror&&mirror.g)state.extrasVaiTuttoB.giocatore=mirror.g;
 state.extrasVaiTuttoB.giocatore=sanG(state.extrasVaiTuttoB.giocatore);
 state.characters.forEach(function(c,i){if(!c.vaiTuttoB||!obj(c.vaiTuttoB))c.vaiTuttoB={};
  if(!c.vaiTuttoB.giocatore&&mirror&&mirror.chars&&mirror.chars[i])c.vaiTuttoB.giocatore=mirror.chars[i];
  c.vaiTuttoB.giocatore=sanC(c.vaiTuttoB.giocatore);});
}
function G(){hydrate();return state.extrasVaiTuttoB.giocatore;}
function P(){hydrate();return ch().vaiTuttoB.giocatore;}
function diary(text){var p=P();p.diary.unshift({at:Date.now(),text:String(text).slice(0,600)});p.diary=p.diary.slice(0,500);}
function refresh(){if(typeof renderLabels==='function')renderLabels();if(typeof currentSheet!=='undefined'&&currentSheet&&typeof renderSheet==='function')renderSheet(currentSheet,true);renderQuick();renderSimple();}
function commit(text){if(text)diary(text);persist();refresh();}
function bonusOf(w){var m=String(w&&w.bonus||'').match(/[+-]?\d+/);return m?parseInt(m[0],10):null;}
function isAmmoWeapon(w){return /arco|balestra|fionda|pistola|fucile|dardo/i.test((w.name||'')+' '+(w.notes||''))||/gittata/i.test(w.notes||'');}
function ammoFor(w){var p=P();if(p.ammo[w.name]==null){var m=String(ch().equipment||'').match(/(\d+)\s+(frecce|dardi|proiettili|munizioni)/i);p.ammo[w.name]=m?+m[1]:0;}return p.ammo[w.name];}
function attack(i,adv){
 var c=ch(),w=c.weapons[i];if(!w||!w.name)return;var b=bonusOf(w);if(b==null||/^\s*CD/i.test(w.bonus)){toast('Questa riga non è un attacco: controlla bonus/CD.');return;}
 if(isAmmoWeapon(w)){var a=ammoFor(w);if(a<=0){toast('Munizioni finite per '+w.name+'. Aggiungile in Giocatore facile → Attacchi.');return;}P().ammo[w.name]=a-1;}
 if(typeof pushUndo==='function')pushUndo('attacco '+w.name);
 var atk=rollD20('Attacco '+w.name,b,adv||0);logRoll(atk);var msg='Attacco '+w.name+': '+atk.total+(atk.raw===20?' critico!':atk.raw===1?' 1 naturale':'');
 if(atk.raw!==1){var dmg=rollExpression(w.damage,'Danni '+w.name,atk.raw===20);if(dmg){logRoll(dmg);msg+=', danni '+dmg.total;}}
 diary(msg+(isAmmoWeapon(w)?' · munizioni rimaste '+P().ammo[w.name]:''));toast(msg);persist();refresh();return msg;
}
function castSpell(rowIdx,slotLv){
 var c=ch(),row=c.spellRows[rowIdx];if(!row||!row.name)return;
 var sp=(typeof SPELLS_BY_ID!=='undefined'&&row.spellId)?SPELLS_BY_ID[row.spellId]:null;
 var lv=row.level||0,use=lv;
 if(lv>0){use=slotLv||0;if(!use){for(var l=lv;l<=9;l++)if(c.slotsTotal[l-1]-c.slotsSpent[l-1]>0){use=l;break;}}
  if(!use||c.slotsTotal[use-1]-c.slotsSpent[use-1]<=0){toast('Nessuno slot disponibile per '+row.name+'.');return;}}
 if(typeof pushUndo==='function')pushUndo('lancio '+row.name);
 if(use>0)c.slotsSpent[use-1]++;
 var conc=(sp&&sp.concentration)||/concentrazione/i.test(row.notes||'');
 if(conc)c.concentration=row.name;
 var msg='Lanciato '+row.name+(use?' con slot '+use+'°':' (trucchetto)')+(conc?' · concentrazione attiva':'');
 try{if(sp&&typeof spellDiceFor==='function'){var d=spellDiceFor(c,sp,use||lv);var expr=d&&(d.damage||d.healing||d.expr||d.dice);if(expr){var r=rollExpression(expr,row.name);if(r){logRoll(r);msg+=' · '+r.total;}}}}catch(e){}
 diary(msg);toast(msg);commit();openCards();return msg;
}
function hpDelta(d,label){var c=ch();if(typeof pushUndo==='function')pushUndo(label||(d<0?'danni':'cura'));
 if(d<0){var rem=-d;var t=Math.min(c.hpTemp,rem);c.hpTemp-=t;rem-=t;c.hpCurrent=Math.max(0,c.hpCurrent-rem);}
 else c.hpCurrent=Math.min(c.hpMax,c.hpCurrent+d);
 commit((label||(d<0?'Danni':'Cura'))+': PF '+c.hpCurrent+'/'+c.hpMax);toast('PF '+c.hpCurrent+'/'+c.hpMax);}
function rollSkill(name){var c=ch();var b=D.skill(c,name)-D.exhPenalty(c);var r=rollD20(name,b,0);logRoll(r);diary(name+': '+r.total);toast(name+': '+r.total);persist();}
function topSkills(){return SKILLS.map(function(s){return s[0];}).sort(function(a,b){return D.skill(ch(),b)-D.skill(ch(),a);}).slice(0,6);}
function dialog(html){showDialog(html+'<div class="row"><button type="button" class="act" data-pg="hub">← Giocatore facile</button><button type="button" class="ghost" onclick="closeDialog(false)">Chiudi</button></div>');}
function openHub(){
 var c=ch(),g=G();
 showDialog('<h2>Giocatore facile</h2><p class="small">Tutto del tuo personaggio, a un tocco. Niente roba da master.</p>'
 +'<div class="pg-grid">'
 +[['quick','⚡ Tutto a un tocco'],['cards','🃏 Carte incantesimo'],['attacks','⚔️ Attacchi e munizioni'],['containers','🎒 Contenitori'],['craft','🛠️ Crafting'],['missions','🎯 Missioni personali'],['known','📍 Luoghi e PNG'],['calendar','📅 Calendario'],['ambient','🌧️ Rumori ambiente'],['voice','🎙️ Dadi vocali'],['photo','📷 Foto scheda'],['compare','⚖️ Confronta equipaggiamento'],['diary','📖 Diario automatico']]
 .map(function(x){return '<button type="button" class="ghost pg-card" data-pg="'+x[0]+'">'+x[1]+'</button>';}).join('')
 +'</div><div class="row"><button type="button" class="act" data-pg="simple">'+(g.simple?'Esci da modalità semplicissima':'Modalità semplicissima')+'</button>'
 +'<button type="button" class="ghost" data-pg="reminders">Promemoria: '+(g.reminders?'attivi':'spenti')+'</button></div>'
 +'<p class="small">'+escH(c.name||'Personaggio')+' · PF '+c.hpCurrent+'/'+c.hpMax+' · CA '+(c.armorClass+(c.shield?2:0))+'</p>'
 +'<div class="row"><button type="button" class="ghost" onclick="closeDialog(false)">Chiudi</button></div>');
}
function openQuick(){
 var c=ch();
 dialog('<h2>Tutto a un tocco</h2><div class="pg-quick">'
 +'<button data-pg="hp" data-arg="-5">PF −5</button><button data-pg="hp" data-arg="-1">PF −1</button><button data-pg="hp" data-arg="1">PF +1</button><button data-pg="hp" data-arg="5">PF +5</button>'
 +'<button data-pg="init">Iniziativa '+signed(D.initiative(c))+'</button><button data-pg="cards">Incantesimi</button>'
 +c.weapons.map(function(w,i){return w.name&&bonusOf(w)!=null&&!/^\s*CD/i.test(w.bonus)?'<button data-pg="attack" data-arg="'+i+'">⚔️ '+escH(w.name)+'</button>':'';}).join('')
 +topSkills().map(function(s){return '<button data-pg="skill" data-arg="'+escH(s)+'">'+escH(s)+' '+signed(D.skill(c,s))+'</button>';}).join('')
 +'</div><p class="small">CA '+(c.armorClass+(c.shield?2:0))+' · Percezione passiva '+D.passive(c)+' · Velocità '+escH(c.speed)+'</p>');
}
function openCards(){
 var c=ch();var rows=c.spellRows.map(function(r,i){return{r:r,i:i};}).filter(function(x){return x.r.name;});
 dialog('<h2>Carte incantesimo</h2>'+(rows.length?'<div class="pg-cards">'+rows.map(function(x){
  var sp=x.r.spellId&&typeof SPELLS_BY_ID!=='undefined'?SPELLS_BY_ID[x.r.spellId]:null;
  var slots=x.r.level===0?'Trucchetto':'Slot '+x.r.level+'°: '+(c.slotsTotal[x.r.level-1]-c.slotsSpent[x.r.level-1])+' liberi';
  return '<article class="pg-spell"><strong>'+escH(x.r.name)+'</strong><small>'+slots+(sp&&sp.concentration?' · concentrazione':'')+'</small>'
   +(sp?'<p>'+escH(String(sp.description||'').slice(0,220))+'…</p>':'')
   +'<button type="button" class="act" data-pg="cast" data-arg="'+x.i+'">Lancia</button></article>';}).join('')+'</div>'
  :'<p>Nessun incantesimo sulla scheda. Aggiungili da Pagina 2 o dal Compendio.</p>'));
 /* SPELLS è un let globale, NON window.SPELLS: controllare
    window.SPELLS dava sempre vero e openCards si richiamava in
    un loop infinito di microtask (pagina congelata). Riapri
    solo se gli incantesimi mancavano e ora sono arrivati. */
 if(typeof loadSpells==='function'&&typeof SPELLS!=='undefined'&&!SPELLS.length)
  loadSpells().then(function(){var d=document.getElementById('dialog');
   if(SPELLS.length&&d&&d.querySelector('.pg-cards'))openCards();}).catch(function(){});
}
function openAttacks(){
 var c=ch();
 dialog('<h2>Attacchi e munizioni</h2>'+c.weapons.map(function(w,i){
  if(!w.name)return '';var ammo=isAmmoWeapon(w);
  return '<div class="pg-row"><div class="grow"><strong>'+escH(w.name)+'</strong><div class="small">'+escH(w.bonus)+' · '+escH(w.damage)+(ammo?' · munizioni '+ammoFor(w):'')+'</div></div>'
  +(ammo?'<button class="ghost" data-pg="ammo" data-arg="'+i+':-1">−</button><button class="ghost" data-pg="ammo" data-arg="'+i+':1">+</button><button class="ghost" data-pg="ammo" data-arg="'+i+':20">+20</button>':'')
  +'<button class="ghost" data-pg="attack-adv" data-arg="'+i+'">Vant.</button><button class="act" data-pg="attack" data-arg="'+i+'">Attacca</button></div>';}).join(''));
}
function containerWeight(cn){return cn.items.reduce(function(a,i){return a+i.qty*i.kg;},0);}
function openContainers(){
 var p=P();
 dialog('<h2>Contenitori</h2>'+p.containers.map(function(cn,ci){
  var w=containerWeight(cn);
  return '<h3>'+escH(cn.name)+' · '+w.toFixed(1)+' kg'+(cn.capacity?' / '+cn.capacity+' kg':'')+(cn.capacity&&w>cn.capacity?' ⚠️ oltre capacità':'')+'</h3>'
  +cn.items.map(function(it,ii){return '<div class="pg-row"><span class="grow">'+escH(it.name)+' ×'+it.qty+' · '+(it.qty*it.kg).toFixed(1)+' kg</span><button class="link" data-pg="cont-del" data-arg="'+ci+':'+ii+'">Togli</button></div>';}).join('')
  +'<div class="row"><input id="pg-cont-name-'+ci+'" placeholder="Oggetto"><input id="pg-cont-qty-'+ci+'" type="number" value="1" min="1" style="max-width:70px"><input id="pg-cont-kg-'+ci+'" type="number" step="0.1" value="0" min="0" style="max-width:90px" aria-label="kg"><button class="ghost" data-pg="cont-add" data-arg="'+ci+'">Aggiungi</button></div>';}).join('')
 +'<div class="row"><input id="pg-new-cont" placeholder="Nuovo contenitore (borsa, cavallo, casa…)"><input id="pg-new-cap" type="number" placeholder="kg max" style="max-width:100px"><button class="act" data-pg="cont-new">Crea</button></div>');
}
function listSection(kind,title,fields,render){
 var p=P(),items=p[kind];
 dialog('<h2>'+title+'</h2>'+(items.length?items.map(render).join(''):'<p>Ancora niente qui.</p>')
 +fields+'<div class="row"><button class="act" data-pg="add" data-arg="'+kind+'">Aggiungi</button></div>');
}
function openCraft(){listSection('recipes','Crafting personale',
 '<input id="pg-f1" placeholder="Ricetta / oggetto"><input id="pg-f2" placeholder="Materiali"><div class="row"><input id="pg-f3" placeholder="Tempo"><input id="pg-f4" placeholder="Prova richiesta"></div>',
 function(r){return '<div class="pg-row"><div class="grow"><strong>'+escH(r.name)+'</strong><div class="small">'+escH(r.materials)+' · '+escH(r.time)+' · '+escH(r.check)+' · creati '+r.done+'</div></div><button class="ghost" data-pg="craft-done" data-arg="'+r.id+'">Creato</button><button class="link" data-pg="del" data-arg="recipes:'+r.id+'">Elimina</button></div>';});}
function openMissions(){listSection('missions','Missioni personali',
 '<input id="pg-f1" placeholder="Obiettivo"><input id="pg-f2" placeholder="Ricompensa"><input id="pg-f3" placeholder="Scadenza"><textarea id="pg-f4" placeholder="Note"></textarea>',
 function(r){return '<div class="pg-row"><div class="grow"><strong>'+(r.done?'✓ ':'')+escH(r.title)+'</strong><div class="small">'+escH(r.reward)+' · '+escH(r.due)+'</div><div class="small">'+escH(r.notes)+'</div></div><button class="ghost" data-pg="mission-done" data-arg="'+r.id+'">'+(r.done?'Riapri':'Fatta')+'</button><button class="link" data-pg="del" data-arg="missions:'+r.id+'">Elimina</button></div>';});}
function openKnown(){
 var p=P();
 dialog('<h2>Luoghi e PNG che conosci</h2><h3>Luoghi</h3>'
 +p.places.map(function(r){return '<div class="pg-row"><div class="grow"><strong>'+escH(r.name)+'</strong><div class="small">'+escH(r.notes)+'</div></div><button class="link" data-pg="del" data-arg="places:'+r.id+'">Elimina</button></div>';}).join('')
 +'<div class="row"><input id="pg-place" placeholder="Luogo"><input id="pg-place-notes" placeholder="Cosa sai"><button class="ghost" data-pg="place-add">Aggiungi</button></div>'
 +'<h3>PNG</h3>'+p.known.map(function(r){return '<div class="pg-row"><div class="grow"><strong>'+escH(r.name)+'</strong><div class="small">'+escH(r.notes)+'</div></div><button class="link" data-pg="del" data-arg="known:'+r.id+'">Elimina</button></div>';}).join('')
 +'<div class="row"><input id="pg-npc" placeholder="PNG"><input id="pg-npc-notes" placeholder="Chi è per te"><button class="ghost" data-pg="npc-add">Aggiungi</button></div>');
}
function openCalendar(){listSection('calendar','Calendario personale',
 '<input id="pg-f1" placeholder="Quando (data in-game)"><input id="pg-f2" placeholder="Cosa"><textarea id="pg-f4" placeholder="Note"></textarea>',
 function(r){return '<div class="pg-row"><div class="grow"><strong>'+escH(r.when)+' · '+escH(r.title)+'</strong><div class="small">'+escH(r.notes)+'</div></div><button class="link" data-pg="del" data-arg="calendar:'+r.id+'">Elimina</button></div>';});}
var ambCtx=null,ambNodes=null;
function stopAmbient(){if(ambNodes){ambNodes.forEach(function(n){try{n.stop();}catch(e){}try{n.disconnect();}catch(e){}});ambNodes=null;}G().amb='off';persist();}
function startAmbient(kind){
 stopAmbient();var AC=window.AudioContext||window.webkitAudioContext;if(!AC){toast('Audio non supportato da questo browser.');return;}
 ambCtx=ambCtx||new AC();if(ambCtx.resume)ambCtx.resume();
 var len=ambCtx.sampleRate*2,buf=ambCtx.createBuffer(1,len,ambCtx.sampleRate),d=buf.getChannelData(0),last=0;
 for(var i=0;i<len;i++){var w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=kind==='pioggia'?w*.35:last*3;}
 var src=ambCtx.createBufferSource();src.buffer=buf;src.loop=true;
 var f=ambCtx.createBiquadFilter();f.type=kind==='dungeon'?'lowpass':kind==='foresta'?'bandpass':'lowpass';
 f.frequency.value=kind==='pioggia'?1800:kind==='foresta'?900:kind==='taverna'?500:220;
 var g=ambCtx.createGain();g.gain.value=G().ambVol*.35;
 var lfo=ambCtx.createOscillator(),lg=ambCtx.createGain();lfo.frequency.value=kind==='foresta'?.13:.07;lg.gain.value=G().ambVol*.12;
 lfo.connect(lg);lg.connect(g.gain);src.connect(f);f.connect(g);g.connect(ambCtx.destination);src.start();lfo.start();
 ambNodes=[src,lfo];G().amb=kind;persist();toast('Ambiente: '+kind);
}
function openAmbient(){
 dialog('<h2>Rumori d’ambiente</h2><p class="small">Generati sul dispositivo, niente file e niente rete.</p><div class="pg-grid">'
 +['pioggia','foresta','taverna','dungeon'].map(function(k){return '<button class="ghost pg-card" data-pg="amb" data-arg="'+k+'">'+k+'</button>';}).join('')
 +'</div><label class="field">Volume <input id="pg-amb-vol" type="range" min="0" max="1" step="0.05" value="'+G().ambVol+'"></label>'
 +'<div class="row"><button class="act" data-pg="amb-stop">Stop</button></div>');
 var v=document.getElementById('pg-amb-vol');if(v)v.oninput=function(){G().ambVol=+v.value;persist();if(G().amb!=='off')startAmbient(G().amb);};
}
function voiceCommand(text){
 var t=norm(text);diary('Comando vocale: '+text);
 var skill=SKILLS.map(function(s){return s[0];}).find(function(s){return t.includes(norm(s));});
 if(skill){rollSkill(skill);return skill;}
 var wi=ch().weapons.findIndex(function(w){return w.name&&t.includes(norm(w.name));});
 if(wi>=0||/attacco|attacca/.test(t)){attack(wi>=0?wi:0,0);return 'attacco';}
 var ri=ch().spellRows.findIndex(function(r){return r.name&&t.includes(norm(r.name));});
 if(ri>=0){castSpell(ri);return 'incantesimo';}
 var m=t.match(/(\d+)\s*d\s*(\d+)/);if(m){var r=rollExpression(m[1]+'d'+m[2],'Dadi vocali');logRoll(r);toast(r.label+': '+r.total);persist();return 'dadi';}
 if(/iniziativa/.test(t)){var r2=rollD20('Iniziativa',D.initiative(ch()),0);logRoll(r2);toast('Iniziativa: '+r2.total);persist();return 'iniziativa';}
 toast('Non ho capito: prova “tira Furtività”, “attacco arco” o “2d6”.');return null;
}
function openVoice(){
 var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 dialog('<h2>Dadi vocali</h2>'+(SR?'<p>Premi e parla in italiano: “tira Furtività”, “attacco arco lungo”, “lancia Cura Ferite”, “2d6”.</p><div class="row"><button class="act" data-pg="voice-start">🎙️ Ascolta</button></div><p id="pg-voice-out" class="small"></p>'
 :'<p>Questo browser non offre riconoscimento vocale. Nessuna finzione: usa i pulsanti qui sotto.</p><div class="pg-quick">'
  +topSkills().map(function(s){return '<button data-pg="skill" data-arg="'+escH(s)+'">'+escH(s)+'</button>';}).join('')+'</div>'));
}
function parsePhotoText(text){
 var out={},t=String(text||'');
 function grab(re,key){var m=t.match(re);if(m)out[key]=m[1].trim();}
 grab(/(?:nome|personaggio)\s*[:\-]?\s*([A-Za-zÀ-ÿ' ]{2,40})/i,'name');
 grab(/(?:classe)\s*[:\-]?\s*([A-Za-zÀ-ÿ' ]{2,30})/i,'clazz');
 grab(/(?:specie|razza)\s*[:\-]?\s*([A-Za-zÀ-ÿ' ]{2,30})/i,'species');
 grab(/(?:livello)\s*[:\-]?\s*(\d{1,2})/i,'level');
 grab(/(?:CA|classe armatura)\s*[:\-]?\s*(\d{1,2})/i,'armorClass');
 grab(/(?:PF|punti ferita)\s*[:\-]?\s*(\d{1,3})\s*\/\s*(\d{1,3})/i,'hp');
 var hp=t.match(/(?:PF|punti ferita)\s*[:\-]?\s*(\d{1,3})\s*\/\s*(\d{1,3})/i);if(hp){out.hpCurrent=hp[1];out.hpMax=hp[2];delete out.hp;}
 ABILITIES.forEach(function(a,i){var m=t.match(new RegExp(a+'\\s*[:\\-]?\\s*(\\d{1,2})','i'));if(m)out['score'+i]=m[1];});
 return out;
}
async function ocrPhoto(file){
 if(typeof loadOcrEngine!=='function')throw new Error('OCR non disponibile');
 var engine=await loadOcrEngine();
 var bmp=await createImageBitmap(file);
 var strips=24,lines=[];
 for(var s=0;s<strips;s++){
  var y0=Math.floor(bmp.height*s/strips),h=Math.ceil(bmp.height/strips);
  var W=Math.max(96,Math.min(1600,Math.round(48*bmp.width/Math.max(1,h))));
  var cv=document.createElement('canvas');cv.width=W;cv.height=48;var ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,48);ctx.drawImage(bmp,0,y0,bmp.width,h,0,0,W,48);
  var img=ctx.getImageData(0,0,W,48).data,data=new Float32Array(3*48*W);
  for(var i=0;i<48*W;i++){var lum=(img[i*4]+img[i*4+1]+img[i*4+2])/765;var v=((lum<.62?0:1)-.5)/.5;data[i]=v;data[48*W+i]=v;data[2*48*W+i]=v;}
  var out=await engine.session.run({[engine.inputName]:new engine.ort.Tensor('float32',data,[1,3,48,W])});
  var ten=out[Object.keys(out)[0]];var r=ctcDecode(ten.data,ten.dims[1],ten.dims[2],engine.dict);
  if(r.text)lines.push(r.text);
 }
 return lines.join('\n');
}
var photoParsed=null;
function openPhoto(){
 dialog('<h2>Foto scheda cartacea</h2><p class="small">Riconoscimento sul dispositivo con lo stesso motore della penna. Controlla sempre: applichi solo i campi spuntati.</p>'
 +'<input id="pg-photo" type="file" accept="image/*" capture="environment"><p id="pg-photo-status" class="small"></p><div id="pg-photo-result"></div>');
 var inp=document.getElementById('pg-photo');
 inp.onchange=async function(){var f=inp.files&&inp.files[0];if(!f)return;var st=document.getElementById('pg-photo-status');st.textContent='Leggo la foto sul dispositivo…';
  try{var text=await ocrPhoto(f);photoParsed=parsePhotoText(text);
   var labels={name:'Nome',clazz:'Classe',species:'Specie',level:'Livello',armorClass:'CA',hpCurrent:'PF attuali',hpMax:'PF massimi'};
   ABILITIES.forEach(function(a,i){labels['score'+i]=a;});
   var keys=Object.keys(photoParsed);
   document.getElementById('pg-photo-result').innerHTML='<textarea id="pg-photo-text" rows="6">'+escH(text)+'</textarea>'
    +(keys.length?keys.map(function(k){return '<label class="pg-check"><input type="checkbox" data-photo-key="'+k+'" checked> '+labels[k]+': <input data-photo-val="'+k+'" value="'+escH(photoParsed[k])+'"></label>';}).join('')
     +'<div class="row"><button class="act" data-pg="photo-apply">Applica campi spuntati</button></div>'
     :'<p>Nessun campo riconosciuto con sicurezza. Correggi il testo qui sopra o inserisci i valori a mano sulla scheda.</p>');
   st.textContent='Fatto. Controlla prima di applicare.';
  }catch(e){st.textContent='Lettura non riuscita su questo dispositivo: puoi comunque inserire i valori a mano.';}};
}
function equipSnapshot(){var c=ch(),p=P();var weight=p.containers.reduce(function(a,cn){return a+containerWeight(cn);},0);
 return{ca:c.armorClass+(c.shield?2:0),shield:c.shield,speed:c.speed,weight:Math.round(weight*10)/10,
  weapons:c.weapons.filter(function(w){return w.name;}).map(function(w){return w.name+' '+w.bonus+' '+w.damage;}).join('; ')};}
function openCompare(){
 var p=P(),now=equipSnapshot(),base=p.compare;
 dialog('<h2>Confronta equipaggiamento</h2>'
 +(base?'<div class="pg-compare"><div><h3>Prima</h3><p>CA '+base.ca+'<br>Velocità '+escH(base.speed)+'<br>Peso contenitori '+base.weight+' kg<br>'+escH(base.weapons)+'</p></div>'
  +'<div><h3>Ora</h3><p>CA '+now.ca+' ('+(now.ca-base.ca>=0?'+':'')+(now.ca-base.ca)+')<br>Velocità '+escH(now.speed)+'<br>Peso contenitori '+now.weight+' kg ('+(now.weight-base.weight>=0?'+':'')+(Math.round((now.weight-base.weight)*10)/10)+')<br>'+escH(now.weapons)+'</p></div></div>'
  :'<p>Segna lo stato attuale, cambia equipaggiamento, poi torna qui per vedere prima/dopo.</p>')
 +'<div class="row"><button class="act" data-pg="compare-mark">Segna come “prima”</button>'+(base?'<button class="ghost" data-pg="compare-clear">Azzera confronto</button>':'')+'</div>');
}
function openDiary(){
 var p=P();
 dialog('<h2>Diario automatico</h2><p class="small">Tiri, attacchi, incantesimi, PF e comandi vocali registrati da ora in poi.</p>'
 +(p.diary.length?p.diary.slice(0,100).map(function(e){return '<div class="pg-row"><span class="small">'+new Date(e.at).toLocaleString('it-IT')+'</span><span class="grow">'+escH(e.text)+'</span></div>';}).join(''):'<p>Ancora vuoto: gioca un po’ e si riempie da solo.</p>')
 +'<div class="row"><input id="pg-diary-note" placeholder="Aggiungi una nota"><button class="ghost" data-pg="diary-add">Aggiungi</button><button class="ghost" data-pg="diary-notes">Copia nelle note sessione</button></div>');
}
function remindersCheck(){
 if(!G().reminders)return;var c=ch(),msgs=[];
 if(c.concentration&&c.hpCurrent<=Math.max(1,c.hpMax*.35))msgs.push('Concentrazione su '+c.concentration+' con PF bassi: ricordati il TS se subisci danni.');
 if(c.hpCurrent===0)msgs.push('Sei a 0 PF: tiro contro morte a inizio turno.');
 if(c.economy&&!c.economy.reaction&&c.concentration)msgs.push('Reazione ancora disponibile.');
 if(c.conditions&&c.conditions.length)msgs.push('Condizioni attive: '+c.conditions.join(', ')+'.');
 if(msgs.length)toast(msgs[0]);
}
function renderQuick(){
 var el=document.getElementById('pg-quickbar');if(!el)return;
 var c=ch();var sig=c.hpCurrent+'/'+c.hpMax+'|'+!!G().simple;
 if(el._sig===sig&&el.children.length){el.hidden=G().simple;return;}
 el._sig=sig;el.innerHTML='<button type="button" data-pg="hub" aria-label="Giocatore facile">⚡</button>'
  +'<button type="button" data-pg="hp" data-arg="-1">PF−</button><span>'+c.hpCurrent+'/'+c.hpMax+'</span><button type="button" data-pg="hp" data-arg="1">PF+</button>'
  +'<button type="button" data-pg="cards" aria-label="Carte incantesimo">🃏</button>'
  +'<button type="button" data-pg2="now" title="Cosa posso fare ora?" aria-label="Cosa posso fare ora?">❓</button>'
  +'<button type="button" data-pg="simple" aria-pressed="'+(!!G().simple)+'">Semplice</button>';
 el.hidden=G().simple;
}
function renderSimple(){
 var el=document.getElementById('pg-simple');if(!el)return;var c=ch(),g=G();
 el.hidden=!g.simple;el.style.display=g.simple?'grid':'none';el.setAttribute('aria-hidden',g.simple?'false':'true');document.body.classList.toggle('pg-simple-on',!!g.simple);
 if(!g.simple)return;
 el.innerHTML='<div class="pg-simple-card"><h2>'+escH(c.name||'Personaggio')+'</h2>'
 +'<div class="pg-big">PF '+c.hpCurrent+'/'+c.hpMax+' · CA '+(c.armorClass+(c.shield?2:0))+'</div>'
 +'<div class="pg-quick"><button data-pg="hp" data-arg="-5">−5</button><button data-pg="hp" data-arg="-1">−1</button><button data-pg="hp" data-arg="1">+1</button><button data-pg="hp" data-arg="5">+5</button>'
 +'<button data-pg="init">Iniziativa</button><button data-pg="cards">Incantesimi</button>'
 +c.weapons.map(function(w,i){return w.name&&bonusOf(w)!=null&&!/^\s*CD/i.test(w.bonus)?'<button data-pg="attack" data-arg="'+i+'">⚔️ '+escH(w.name)+'</button>':'';}).join('')
 +topSkills().slice(0,4).map(function(s){return '<button data-pg="skill" data-arg="'+escH(s)+'">'+escH(s)+'</button>';}).join('')
 +'<button data-pg="hub">Altro</button><button data-pg="simple">Esci</button></div></div>';
}
function inject(){
 var dlg=document.getElementById('dialog');if(!dlg)return;
 var h2=dlg.querySelector('h2');if(!h2||h2.textContent.trim()!=='Strumenti e aggiunte')return;
 if(dlg.querySelector('[data-pg-inject]'))return;
 var sec=document.createElement('div');sec.setAttribute('data-pg-inject','1');
 sec.innerHTML='<h3>Giocatore facile</h3><div class="row"><button type="button" class="act" data-pg="hub">⚡ Tutto del personaggio a un tocco</button></div>';
 var rows=dlg.querySelectorAll('.row'),closeRow=null;
 for(var i=0;i<rows.length;i++)if(rows[i].querySelector('[onclick*="closeDialog"]'))closeRow=rows[i];
 if(closeRow)dlg.insertBefore(sec,closeRow);else dlg.appendChild(sec);
}
function handle(act,arg){
 var p=P(),c=ch();
 if(act==='hub')openHub();
 else if(act==='quick')openQuick();
 else if(act==='cards')openCards();
 else if(act==='attacks')openAttacks();
 else if(act==='containers')openContainers();
 else if(act==='craft')openCraft();
 else if(act==='missions')openMissions();
 else if(act==='known')openKnown();
 else if(act==='calendar')openCalendar();
 else if(act==='ambient')openAmbient();
 else if(act==='voice')openVoice();
 else if(act==='photo')openPhoto();
 else if(act==='compare')openCompare();
 else if(act==='diary')openDiary();
 else if(act==='simple'){
   var now=Date.now();
   if(handle._simpleAt&&now-handle._simpleAt<450)return;
   handle._simpleAt=now;
   var g=G(); g.simple=!g.simple;
   var el=document.getElementById('pg-simple');
   if(!el){el=document.createElement('div');el.id='pg-simple';el.className='pg-simple';document.body.appendChild(el);}
   if(g.simple&&typeof closeDialog==='function')closeDialog();
   persist(); refresh(); renderSimple();
   el=document.getElementById('pg-simple');
   if(el){el.hidden=!g.simple; el.style.display=g.simple?'grid':'none'; el.setAttribute('aria-hidden',g.simple?'false':'true');}
   document.body.classList.toggle('pg-simple-on',!!g.simple);
   var qb=document.querySelector('#pg-quickbar [data-pg="simple"]');
   if(qb)qb.setAttribute('aria-pressed',g.simple?'true':'false');
   toast(g.simple?'Modalità semplicissima attiva':'Modalità semplicissima chiusa');
   if(g.simple){var ex=document.querySelector('#pg-simple [data-pg="simple"]');if(ex)ex.focus({preventScroll:true});}
 }
 else if(act==='reminders'){G().reminders=!G().reminders;persist();openHub();if(G().reminders)remindersCheck();}
 else if(act==='hp')hpDelta(+arg);
 else if(act==='init'){var r=rollD20('Iniziativa',D.initiative(c),0);logRoll(r);diary('Iniziativa: '+r.total);toast('Iniziativa: '+r.total);persist();}
 else if(act==='skill')rollSkill(arg);
 else if(act==='attack'){attack(+arg,0);var d=document.getElementById('dialog');if(d&&!document.getElementById('dialog-backdrop').hidden&&d.querySelector('h2')&&/Attacchi/.test(d.querySelector('h2').textContent))openAttacks();}
 else if(act==='attack-adv'){attack(+arg,1);openAttacks();}
 else if(act==='cast')castSpell(+arg);
 else if(act==='ammo'){var x=arg.split(':');var w=c.weapons[+x[0]];p.ammo[w.name]=Math.max(0,ammoFor(w)+(+x[1]));commit('Munizioni '+w.name+': '+p.ammo[w.name]);openAttacks();}
 else if(act==='cont-add'){var ci=+arg;var n=document.getElementById('pg-cont-name-'+ci).value.trim();if(n){p.containers[ci].items.push({name:n,qty:num(document.getElementById('pg-cont-qty-'+ci).value,1,1,9999),kg:num(document.getElementById('pg-cont-kg-'+ci).value,0,0,999)});commit('Aggiunto '+n+' in '+p.containers[ci].name);}openContainers();}
 else if(act==='cont-del'){var y=arg.split(':');var it=p.containers[+y[0]].items.splice(+y[1],1)[0];commit('Tolti '+(it?it.name:'oggetto'));openContainers();}
 else if(act==='cont-new'){var nn=document.getElementById('pg-new-cont').value.trim();if(nn){p.containers.push({id:id('cont'),name:nn,capacity:num(document.getElementById('pg-new-cap').value,0,0,9999),items:[]});commit('Contenitore '+nn);}openContainers();}
 else if(act==='add'){
   var f1=(document.getElementById('pg-f1')||{}).value||'',f2=(document.getElementById('pg-f2')||{}).value||'',f3=(document.getElementById('pg-f3')||{}).value||'',f4=(document.getElementById('pg-f4')||{}).value||'';
   if(!f1.trim()){toast('Scrivi almeno la prima voce.');return;}
   if(arg==='recipes'){p.recipes.unshift({id:id('ric'),name:f1,materials:f2,time:f3,check:f4,done:0});commit('Ricetta '+f1);openCraft();}
   else if(arg==='missions'){p.missions.unshift({id:id('mis'),title:f1,reward:f2,due:f3,done:false,notes:f4});commit('Missione '+f1);openMissions();}
   else if(arg==='calendar'){p.calendar.unshift({id:id('cal'),when:f1,title:f2,notes:f4});commit('Calendario: '+f2);openCalendar();}
 }
 else if(act==='del'){var z=arg.split(':');p[z[0]]=p[z[0]].filter(function(r){return r.id!==z[1];});commit();
   if(z[0]==='recipes')openCraft();else if(z[0]==='missions')openMissions();else if(z[0]==='calendar')openCalendar();else openKnown();}
 else if(act==='craft-done'){var r=p.recipes.find(function(x){return x.id===arg;});if(r){r.done++;commit('Creato: '+r.name);}openCraft();}
 else if(act==='mission-done'){var m=p.missions.find(function(x){return x.id===arg;});if(m){m.done=!m.done;commit((m.done?'Missione fatta: ':'Missione riaperta: ')+m.title);}openMissions();}
 else if(act==='place-add'){var pn=document.getElementById('pg-place').value.trim();if(pn){p.places.unshift({id:id('luo'),name:pn,notes:document.getElementById('pg-place-notes').value});commit('Luogo conosciuto: '+pn);}openKnown();}
 else if(act==='npc-add'){var nn2=document.getElementById('pg-npc').value.trim();if(nn2){p.known.unshift({id:id('png'),name:nn2,notes:document.getElementById('pg-npc-notes').value});commit('PNG conosciuto: '+nn2);}openKnown();}
 else if(act==='amb')startAmbient(arg);
 else if(act==='amb-stop'){stopAmbient();toast('Ambiente fermato.');}
 else if(act==='voice-start'){
   var SR=window.SpeechRecognition||window.webkitSpeechRecognition;var rec=new SR();rec.lang='it-IT';rec.interimResults=false;
   var out=document.getElementById('pg-voice-out');if(out)out.textContent='Ascolto…';
   rec.onresult=function(e){var t=e.results[0][0].transcript;if(out)out.textContent='“'+t+'”';voiceCommand(t);};
   rec.onerror=function(){if(out)out.textContent='Non ho sentito bene: riprova o usa i pulsanti.';};
   try{rec.start();}catch(e){if(out)out.textContent='Microfono non disponibile.';}
 }
 else if(act==='photo-apply'){
   if(typeof pushUndo==='function')pushUndo('import da foto');
   document.querySelectorAll('[data-photo-key]:checked').forEach(function(cb){
     var k=cb.getAttribute('data-photo-key'),v=document.querySelector('[data-photo-val="'+k+'"]').value;
     if(k.indexOf('score')===0)c.scores[+k.slice(5)]=num(v,c.scores[+k.slice(5)],1,30);
     else if(['level','armorClass','hpCurrent','hpMax'].includes(k))c[k]=num(v,c[k],k==='hpCurrent'?0:1,k==='level'?20:999);
     else c[k]=String(v).slice(0,500);
   });
   commit('Valori importati da foto scheda (controllati a mano)');toast('Foto applicata ai campi spuntati.');openHub();
 }
 else if(act==='compare-mark'){p.compare=equipSnapshot();commit('Confronto equipaggiamento segnato');openCompare();}
 else if(act==='compare-clear'){p.compare=null;commit();openCompare();}
 else if(act==='diary-add'){var dn=document.getElementById('pg-diary-note').value.trim();if(dn)commit(dn);openDiary();}
 else if(act==='diary-notes'){c.sessionNotes=(c.sessionNotes?c.sessionNotes+'\n':'')+p.diary.slice(0,50).map(function(e){return new Date(e.at).toLocaleString('it-IT')+' — '+e.text;}).join('\n');commit('Diario copiato nelle note sessione');toast('Diario copiato nelle note.');}
}
function snapshotWatch(){
 var c=ch(),p=P();var snap={hp:c.hpCurrent,temp:c.hpTemp,slots:c.slotsSpent.join(','),coins:c.coins.join(','),rolls:state.rollLog.length,first:state.rollLog[0]?state.rollLog[0].label+state.rollLog[0].total:''};
 if(p.lastSnap){
  if(snap.hp!==p.lastSnap.hp)diary('PF '+p.lastSnap.hp+' → '+snap.hp);
  if(snap.slots!==p.lastSnap.slots)diary('Slot aggiornati: spesi '+snap.slots);
  if(snap.coins!==p.lastSnap.coins)diary('Monete aggiornate');
  if(snap.rolls>p.lastSnap.rolls||snap.first!==p.lastSnap.first){var r=state.rollLog[0];if(r)diary('Tiro: '+r.label+' = '+r.total);}
 }
 p.lastSnap=snap;
}
function init(){
 if(window.__pgInit)return; window.__pgInit=true;
 hydrate();
 document.querySelectorAll('#pg-quickbar,#pg-simple').forEach(function(x){x.remove();});
 var bar=document.createElement('div');bar.id='pg-quickbar';bar.className='pg-quickbar';document.body.appendChild(bar);
 var simple=document.createElement('div');simple.id='pg-simple';simple.className='pg-simple';simple.hidden=true;simple.style.display='none';document.body.appendChild(simple);
 document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-pg]');if(b)handle(b.getAttribute('data-pg'),b.getAttribute('data-arg'));});
 var dlg=document.getElementById('dialog');
 if(dlg&&window.MutationObserver)new MutationObserver(function(){try{inject();}catch(e){}}).observe(dlg,{childList:true});
 renderQuick();renderSimple();snapshotWatch();
 setInterval(function(){try{snapshotWatch();renderQuick();if(G().simple)renderSimple();}catch(e){}},2500);
 setTimeout(remindersCheck,4000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(init,0);});else setTimeout(init,0);
window.__giocatore={open:openHub,cards:openCards,attack:attack,cast:castSpell,voice:voiceCommand,parsePhoto:parsePhotoText,containers:function(){return P().containers;},weight:containerWeight,diary:function(){return P().diary;},_test:{sanG:sanG,sanC:sanC,parsePhoto:parsePhotoText,weight:containerWeight,voice:voiceCommand}};
})();

/* ============================================================
   Giocatore facile 2 (1-12) — scheda facilissima, niente master.
   Persistenza: extrasVaiTuttoB.giocatore2 + character.vaiTuttoB.giocatore2
   ============================================================ */
(function(){
'use strict';
var MIRROR='scheda-giocatore2-v1';
function obj(x){return x&&typeof x==='object'&&!Array.isArray(x);}
function arr(x){return Array.isArray(x)?x:[];}
function str(x,n){return typeof x==='string'?x.slice(0,n||300):'';}
function num(x,d,min,max){var v=Number(x);if(!isFinite(v))v=d;return Math.max(min,Math.min(max,v));}
function id(p){return p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
function ch(){try{return C();}catch(e){return state.characters[state.active||0];}}
function escH(x){return typeof esc==='function'?esc(x):String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function toast(m){if(typeof showToast==='function')showToast(m);}
function sgn(n){return (n>=0?'+':'')+n;}
var DMG=['Tagliente','Perforante','Contundente','Fuoco','Freddo','Fulmine','Tuono','Acido','Veleno','Necrotico','Radiante','Psichico','Forza'];
function defG(){return{v:1,oneHand:'off'};}
function defC(){return{v:1,round:1,moveUsed:0,resist:{},consumables:[],features:[],talentNotes:'',goal:'',inspNote:''};}
function sanG(r){var x=defG();if(!obj(r))return x;if(['off','left','right'].includes(r.oneHand))x.oneHand=r.oneHand;return x;}
function sanC(r){var x=defC();if(!obj(r))return x;
 x.round=num(r.round,1,1,999);x.moveUsed=num(r.moveUsed,0,0,999);
 if(obj(r.resist))DMG.forEach(function(t){if(['res','vul','imm'].includes(r.resist[t]))x.resist[t]=r.resist[t];});
 x.consumables=arr(r.consumables).slice(0,100).filter(obj).map(function(i){return{id:str(i.id,60)||id('cons'),name:str(i.name,120),qty:num(i.qty,1,0,9999),effect:str(i.effect,300),heal:num(i.heal,0,0,999)};}).filter(function(i){return i.name;});
 x.features=arr(r.features).slice(0,100).filter(obj).map(function(i){return{id:str(i.id,60)||id('priv'),name:str(i.name,140),uses:num(i.uses,0,0,99),max:num(i.max,0,0,99),recovery:['breve','lungo','turno','manuale'].includes(i.recovery)?i.recovery:'lungo',notes:str(i.notes,600)};}).filter(function(i){return i.name;});
 x.talentNotes=str(r.talentNotes,2000);x.goal=str(r.goal,1000);x.inspNote=str(r.inspNote,1000);return x;}
function hydrate(){
 if(!obj(state.extrasVaiTuttoB))state.extrasVaiTuttoB={};
 var m=null;try{m=JSON.parse(localStorage.getItem(MIRROR)||'null');}catch(e){}
 if(!state.extrasVaiTuttoB.giocatore2&&m&&m.g)state.extrasVaiTuttoB.giocatore2=m.g;
 state.extrasVaiTuttoB.giocatore2=sanG(state.extrasVaiTuttoB.giocatore2);
 state.characters.forEach(function(c,i){if(!obj(c.vaiTuttoB))c.vaiTuttoB={};
  if(!c.vaiTuttoB.giocatore2&&m&&m.chars&&m.chars[i])c.vaiTuttoB.giocatore2=m.chars[i];
  c.vaiTuttoB.giocatore2=sanC(c.vaiTuttoB.giocatore2);});
}
function G(){hydrate();return state.extrasVaiTuttoB.giocatore2;}
function P(){hydrate();return ch().vaiTuttoB.giocatore2;}
function persist(){try{localStorage.setItem(MIRROR,JSON.stringify({g:state.extrasVaiTuttoB.giocatore2,chars:state.characters.map(function(c){return c.vaiTuttoB&&c.vaiTuttoB.giocatore2;})}));}catch(e){}
 if(typeof save==='function')save();applyOneHand();}
function refresh(){if(typeof renderLabels==='function')renderLabels();if(typeof currentSheet!=='undefined'&&currentSheet&&typeof renderSheet==='function')renderSheet(currentSheet,true);}
function commit(){persist();refresh();}
function dialog(html){showDialog(html+'<div class="row"><button type="button" class="act" data-pg2="hub">← Giocatore facile 2</button><button type="button" class="ghost" onclick="closeDialog(false)">Chiudi</button></div>');}
function speedM(c){var m=String(c.speed||'').match(/[\d.,]+/);return m?parseFloat(m[0].replace(',','.')):9;}
function eco(c){if(!obj(c.economy))c.economy={action:false,bonus:false,reaction:false,move:false};return c.economy;}
function slotsFree(c){var a=[];for(var l=1;l<=9;l++)a.push(c.slotsTotal[l-1]-c.slotsSpent[l-1]);return a;}
function healSpells(c){return c.spellRows.map(function(r,i){return{r:r,i:i};}).filter(function(x){return x.r.name&&/cura|guarig|ristor|parola guaritrice/i.test(x.r.name);});}
function openHub(){
 var c=ch();
 showDialog('<h2>Giocatore facile 2</h2><p class="small">Il tuo turno e il tuo personaggio, senza pensare. Niente roba da master.</p><div class="pg-grid">'
 +[['turn','🧭 Turno guidato'],['now','❓ Cosa posso fare ora?'],['heal','💚 Guarigione intelligente'],['slots','✨ Slot consigliati'],['resist','🛡️ Resistenze e danni'],['cons','🧪 Consumabili rapidi'],['features','⭐ Privilegi pronti'],['talents','🎖️ Talenti attivi'],['langs','🗣️ Lingue e strumenti'],['story','📜 Aspetto e storia'],['goal','🎯 Obiettivo e livello'],['onehand','👍 Una mano']]
 .map(function(x){return '<button type="button" class="ghost pg-card" data-pg2="'+x[0]+'">'+x[1]+'</button>';}).join('')
 +'</div><p class="small">'+escH(c.name||'Personaggio')+' · PF '+c.hpCurrent+'/'+c.hpMax+' · CA '+(c.armorClass+(c.shield?2:0))+' · Round '+P().round+'</p>'
 +'<div class="row"><button type="button" class="ghost" onclick="closeDialog(false)">Chiudi</button></div>');
}
/* 1 Turno guidato */
function openTurn(){
 var c=ch(),e=eco(c),p=P(),sp=speedM(c);
 var step=function(k,label,extra){return '<div class="pg-row"><span class="grow"><strong>'+(e[k]?'✓ ':'○ ')+label+'</strong>'+(extra?' <span class="small">'+extra+'</span>':'')+'</span><button class="ghost" data-pg2="eco" data-arg="'+k+'">'+(e[k]?'Fatto ✓':'Segna fatto')+'</button></div>';};
 dialog('<h2>Turno guidato · Round '+p.round+'</h2>'
 +step('action','Azione','attacco, incantesimo, Scatto, Disimpegno…')
 +step('bonus','Azione bonus','solo se qualcosa te la concede')
 +step('reaction','Reazione','una per round, anche fuori dal tuo turno')
 +'<div class="pg-row"><span class="grow"><strong>'+(p.moveUsed>=sp?'✓ ':'○ ')+'Movimento</strong> <span class="small">'+p.moveUsed+' / '+sp+' m</span></span>'
 +'<button class="ghost" data-pg2="move" data-arg="1.5">+1,5 m</button><button class="ghost" data-pg2="move" data-arg="3">+3 m</button><button class="ghost" data-pg2="move" data-arg="-1.5">−1,5</button></div>'
 +(c.concentration?'<p class="small">Concentrazione attiva: <strong>'+escH(c.concentration)+'</strong></p>':'')
 +(c.conditions&&c.conditions.length?'<p class="small">Condizioni: '+escH(c.conditions.join(', '))+'</p>':'')
 +'<div class="row"><button class="act" data-pg2="next-turn">Fine turno → prossimo round</button><button class="ghost" data-pg2="reset-turn">Azzera turno</button></div>');
}
/* 2 Cosa posso fare ora */
function possibleNow(){
 var c=ch(),e=eco(c),out=[];
 if(c.hpCurrent<=0)out.push({t:'Sei a 0 PF: tiro salvezza contro morte (o aspetta cure).',go:'heal'});
 if(!e.action){
  c.weapons.forEach(function(w,i){if(w.name&&/[+-]?\d/.test(w.bonus||'')&&!/^\s*CD/i.test(w.bonus))out.push({t:'Attaccare con '+w.name+' ('+w.bonus+', '+w.damage+')',go:'attack:'+i});});
  c.spellRows.forEach(function(r,i){if(r.name&&(r.level===0||slotsFree(c).slice(r.level-1).some(function(n){return n>0;})))out.push({t:'Lanciare '+r.name+(r.level?' ('+r.level+'°)':' (trucchetto)'),go:'cast:'+i});});
  out.push({t:'Scatto, Disimpegno, Schivata, Aiuto, Nascondersi, Cercare, Prepararsi, Usare un oggetto'});
 } else out.push({t:'Azione già usata questo turno.'});
 if(!e.bonus)out.push({t:'Azione bonus: controlla privilegi/incantesimi che la concedono.',go:'features'});
 if(!e.reaction)out.push({t:'Reazione disponibile (attacco di opportunità, incantesimi di reazione…).'});
 if(P().moveUsed<speedM(c))out.push({t:'Muoviti ancora di '+(speedM(c)-P().moveUsed)+' m.'});
 P().features.filter(function(f){return f.max===0||f.uses<f.max;}).forEach(function(f){out.push({t:'Privilegio pronto: '+f.name+(f.max?' ('+(f.max-f.uses)+' usi)':''),go:'features'});});
 P().consumables.filter(function(i){return i.qty>0;}).forEach(function(i){out.push({t:'Usare '+i.name+' ×'+i.qty,go:'cons'});});
 if(c.hpCurrent<c.hpMax)out.push({t:'Curarti: PF '+c.hpCurrent+'/'+c.hpMax,go:'heal'});
 if(c.inspiration)out.push({t:'Hai Ispirazione eroica: ritira un d20 quando vuoi.',go:'goal'});
 return out;
}
function openNow(){
 dialog('<h2>Cosa posso fare ora?</h2>'+possibleNow().map(function(x){
  return '<div class="pg-row"><span class="grow">'+escH(x.t)+'</span>'+(x.go?'<button class="ghost" data-pg2="go" data-arg="'+x.go+'">Vai</button>':'')+'</div>';}).join(''));
}
/* 3 Guarigione intelligente */
function healAdvice(){
 var c=ch(),missing=c.hpMax-c.hpCurrent,out=[];
 if(missing<=0)return['PF pieni: nessuna cura serve.'];
 if(c.hpCurrent<=0)out.push('A 0 PF: serve una cura da un alleato, una pozione somministrata o stabilizzazione; poi tiri contro morte.');
 var pot=P().consumables.filter(function(i){return i.qty>0&&i.heal>0;});
 pot.forEach(function(i){out.push('Pozione/consumabile: '+i.name+' ×'+i.qty+' cura circa '+i.heal+' PF'+(i.heal>=missing?' (ti rimette pieno)':'')+'.');});
 healSpells(c).forEach(function(x){out.push('Incantesimo di cura pronto: '+x.r.name+(x.r.level?' (slot '+x.r.level+'°+)':'')+'.');});
 var diceLeft=c.hitDiceMax-c.hitDiceSpent;
 if(diceLeft>0)out.push('Riposo breve: hai '+diceLeft+' Dadi Vita (d'+c.hitDie+') da spendere.');
 out.push('Riposo lungo: PF pieni, Dadi Vita recuperati (metà), slot e risorse ripristinate.');
 if(missing<=Math.max(4,c.hpMax*.25))out.push('Mancano pochi PF ('+missing+'): una cura piccola basta, non sprecare slot alti.');
 else if(c.hpCurrent<=c.hpMax*.35)out.push('PF bassi ('+c.hpCurrent+'/'+c.hpMax+'): cura forte o ritirata consigliata.');
 return out;
}
function openHeal(){
 var c=ch();
 dialog('<h2>Guarigione intelligente</h2><p>PF <strong>'+c.hpCurrent+'/'+c.hpMax+'</strong>'+(c.hpTemp?' +'+c.hpTemp+' temporanei':'')+'</p>'
 +healAdvice().map(function(t){return '<div class="pg-row"><span class="grow">'+escH(t)+'</span></div>';}).join('')
 +'<div class="pg-quick"><button data-pg2="hp" data-arg="1">+1</button><button data-pg2="hp" data-arg="5">+5</button><button data-pg2="hp" data-arg="10">+10</button><button data-pg2="cons">Consumabili</button><button data-pg2="slots">Slot cura</button></div>');
}
/* 4 Slot consigliati */
function slotAdvice(r,c){
 if(r.level===0)return'Trucchetto: gratis, sempre.';
 var free=slotsFree(c),opts=[];
 for(var l=r.level;l<=9;l++)if(free[l-1]>0)opts.push(l);
 if(!opts.length)return'Nessuno slot libero per questo livello.';
 var sp=r.spellId&&typeof SPELLS_BY_ID!=='undefined'?SPELLS_BY_ID[r.spellId]:null;
 var hl=sp&&sp.higherLevels?String(sp.higherLevels):'';
 var rec=opts[0];
 var why=hl?'slot più basso libero ('+rec+'°); potenziando: '+hl.slice(0,160):'slot più basso libero ('+rec+'°): nessun effetto potenziato dichiarato, non sprecare slot alti.';
 if(/cura|guarig/i.test(r.name)&&c.hpCurrent<=c.hpMax*.35&&opts.length>1)why='PF bassi: valuta uno slot più alto ('+opts[opts.length-1]+'°) per curare di più. '+why;
 return'Consiglio: '+why+' Liberi: '+opts.map(function(l){return l+'°×'+free[l-1];}).join(', ')+'.';
}
function openSlots(){
 var c=ch(),rows=c.spellRows.map(function(r,i){return{r:r,i:i};}).filter(function(x){return x.r.name;});
 dialog('<h2>Slot consigliati</h2><p class="small">Slot liberi: '+slotsFree(c).map(function(n,i){return (i+1)+'°:'+n;}).join(' · ')+'</p>'
 +(rows.length?rows.map(function(x){
   var btns=x.r.level===0?'<button class="act" data-pg2="cast" data-arg="'+x.i+'">Lancia</button>'
    :slotsFree(c).map(function(n,l){return n>0&&l+1>=x.r.level?'<button class="ghost" data-pg2="cast-slot" data-arg="'+x.i+':'+(l+1)+'">Slot '+(l+1)+'°</button>':'';}).join('');
   return '<div class="pg-row"><div class="grow"><strong>'+escH(x.r.name)+'</strong><div class="small">'+escH(slotAdvice(x.r,c))+'</div></div>'+btns+'</div>';}).join('')
  :'<p>Nessun incantesimo sulla scheda.</p>'));
 if(typeof loadSpells==='function'&&typeof SPELLS!=='undefined'&&!SPELLS.length)
  loadSpells().then(function(){var d=document.getElementById('dialog');
   if(SPELLS.length&&d&&/Slot consigliati/.test(d.textContent))openSlots();}).catch(function(){});
}
/* 5 Resistenze */
function dmgAfter(amount,type){
 var mode=P().resist[type];
 if(mode==='imm')return 0;if(mode==='res')return Math.floor(amount/2);if(mode==='vul')return amount*2;return amount;
}
function openResist(){
 var p=P();
 dialog('<h2>Resistenze e danni</h2><p class="small">Segna resistenze, vulnerabilità e immunità del personaggio: i danni vengono calcolati da soli.</p>'
 +DMG.map(function(t){
   var m=p.resist[t]||'';
   return '<div class="pg-row"><span class="grow"><strong>'+t+'</strong> <span class="small">'+({res:'resistenza (metà)',vul:'vulnerabilità (doppio)',imm:'immunità (0)'}[m]||'normale')+'</span></span>'
   +['res','vul','imm',''].map(function(v){return '<button class="'+(m===v?'act':'ghost')+'" data-pg2="resist" data-arg="'+t+':'+v+'">'+({res:'Res',vul:'Vul',imm:'Imm','':'—'}[v])+'</button>';}).join('')+'</div>';}).join('')
 +'<h3>Subisci danni</h3><div class="row"><input id="pg2-dmg" type="number" min="0" value="10" style="max-width:100px"><select id="pg2-dmg-type">'+DMG.map(function(t){return '<option>'+t+'</option>';}).join('')+'</select><button class="act" data-pg2="take-dmg">Applica</button></div>'
 +'<p class="small" id="pg2-dmg-preview"></p>');
 var upd=function(){var a=+document.getElementById('pg2-dmg').value||0,t=document.getElementById('pg2-dmg-type').value;
  document.getElementById('pg2-dmg-preview').textContent=a+' danni '+t.toLowerCase()+' → subisci '+dmgAfter(a,t)+' PF.';};
 document.getElementById('pg2-dmg').oninput=upd;document.getElementById('pg2-dmg-type').onchange=upd;upd();
}
/* 6 Consumabili */
function openCons(){
 var p=P();
 dialog('<h2>Consumabili rapidi</h2>'
 +(p.consumables.length?p.consumables.map(function(i){
   return '<div class="pg-row"><div class="grow"><strong>'+escH(i.name)+'</strong> ×'+i.qty+'<div class="small">'+escH(i.effect)+(i.heal?' · cura ~'+i.heal+' PF':'')+'</div></div>'
   +'<button class="ghost" data-pg2="cons-add" data-arg="'+i.id+'">+1</button><button class="act" data-pg2="cons-use" data-arg="'+i.id+'"'+(i.qty<=0?' disabled':'')+'>Usa</button><button class="link" data-pg2="cons-del" data-arg="'+i.id+'">Elimina</button></div>';}).join('')
  :'<p>Ancora niente: aggiungi pozioni, pergamene, torce…</p>')
 +'<input id="pg2-cons-name" placeholder="Nome (Pozione di guarigione…)"><input id="pg2-cons-effect" placeholder="Effetto"><div class="row"><input id="pg2-cons-qty" type="number" value="1" min="0" style="max-width:90px" aria-label="Quantità"><input id="pg2-cons-heal" type="number" value="0" min="0" style="max-width:110px" aria-label="PF curati"><button class="act" data-pg2="cons-new">Aggiungi</button></div>'
 +'<p class="small">Il secondo numero è quanti PF cura (0 se non cura): usandolo, i PF salgono da soli.</p>');
}
/* 7 Privilegi */
function openFeatures(){
 var c=ch(),p=P();
 dialog('<h2>Privilegi sempre pronti</h2>'
 +(p.features.length?p.features.map(function(f){
   var left=f.max?f.max-f.uses:null;
   return '<div class="pg-row"><div class="grow"><strong>'+escH(f.name)+'</strong><div class="small">'
   +(f.max?'Usi rimasti '+left+'/'+f.max:'Sempre attivo')+' · recupero '+f.recovery+(f.notes?' · '+escH(f.notes):'')+'</div></div>'
   +(f.max?'<button class="act" data-pg2="feat-use" data-arg="'+f.id+'"'+(left<=0?' disabled':'')+'>Usa</button><button class="ghost" data-pg2="feat-back" data-arg="'+f.id+'">+1</button>':'')
   +'<button class="link" data-pg2="feat-del" data-arg="'+f.id+'">Elimina</button></div>';}).join('')
  :'<p>Nessuna carta privilegio: aggiungi quelli con usi limitati.</p>')
 +'<input id="pg2-feat-name" placeholder="Privilegio (Furia, Ispirazione bardica…)"><div class="row"><input id="pg2-feat-max" type="number" value="1" min="0" style="max-width:90px" aria-label="Usi massimi"><select id="pg2-feat-rec"><option value="breve">Riposo breve</option><option value="lungo" selected>Riposo lungo</option><option value="turno">Ogni turno</option><option value="manuale">Manuale</option></select><button class="act" data-pg2="feat-new">Aggiungi</button></div>'
 +'<div class="row"><button class="ghost" data-pg2="feat-rest" data-arg="breve">Riposo breve: recupera</button><button class="ghost" data-pg2="feat-rest" data-arg="lungo">Riposo lungo: recupera tutto</button></div>'
 +((c.classFeatures||c.speciesTraits)?'<h3>Dalla scheda</h3><p class="small">'+escH([c.classFeatures,c.speciesTraits].filter(Boolean).join('\n')).slice(0,1200)+'</p>':''));
}
/* 8 Talenti */
function talentTriggers(){
 var c=ch(),txt=String(c.feats||''),out=[];
 var rules=[[/allerta/i,'Allerta: +competenza a iniziativa, non puoi essere sorpreso finché cosciente.'],
  [/fortunat/i,'Fortunato: punti fortuna per ritirare d20.'],
  [/robusto/i,'Robusto: PF massimi aumentati a ogni livello.'],
  [/iniziato alla magia/i,'Iniziato alla magia: incantesimo di 1° una volta al giorno senza slot.'],
  [/attaccante selvaggio|selvaggio/i,'Attaccante selvaggio: una volta per turno ritira i dadi danno di un’arma.'],
  [/cecchino|tiratore/i,'Tiratore scelto: niente svantaggio a lunga gittata, ignori copertura parziale.'],
  [/incantatore da guerra|concentrazione/i,'Concentrazione: vantaggio ai TS per mantenerla se hai il talento.'],
  [/abile|esperto/i,'Abilità extra: ricordati le competenze aggiuntive.'],
  [/resistente|corazza/i,'Difesa: controlla bonus CA/resistenze del talento.']];
 rules.forEach(function(r){if(r[0].test(txt))out.push(r[1]);});
 if(!txt)out.push('Nessun talento scritto sulla scheda (Pagina 1, Talenti).');
 else if(!out.length)out.push('Talenti sulla scheda: rileggili qui sotto e segna quando scattano.');
 return out;
}
function openTalents(){
 var c=ch(),p=P();
 dialog('<h2>Talenti attivi</h2>'
 +talentTriggers().map(function(t){return '<div class="pg-row"><span class="grow">🎖️ '+escH(t)+'</span></div>';}).join('')
 +(c.feats?'<h3>Testo dalla scheda</h3><p class="small">'+escH(c.feats)+'</p>':'')
 +'<label class="field">Promemoria tuoi<textarea id="pg2-talent-notes" placeholder="Quando scatta, cosa dimentichi sempre…">'+escH(p.talentNotes)+'</textarea></label>'
 +'<div class="row"><button class="act" data-pg2="talent-save">Salva promemoria</button></div>');
}
/* 9 Lingue e strumenti */
function openLangs(){
 var c=ch();
 var tools=String(c.training||'').split(/\n|;/).filter(function(l){return /strument/i.test(l);});
 var langs=String(c.languages||'').split(/[,;\n]/).map(function(s){return s.trim();}).filter(Boolean);
 var toolBonus=D.skill?null:null;
 dialog('<h2>Lingue e strumenti</h2><h3>Lingue</h3>'
 +(langs.length?langs.map(function(l){return '<div class="pg-row"><span class="grow">🗣️ '+escH(l)+'</span></div>';}).join(''):'<p>Nessuna lingua scritta (Pagina 2).</p>')
 +'<h3>Strumenti</h3>'
 +(tools.length?tools.map(function(t){return '<div class="pg-row"><span class="grow">🧰 '+escH(t)+'</span></div>';}).join('')
  :'<p>Nessuno strumento in Addestramento (Pagina 1). Scrivi lì gli strumenti in cui sei competente.</p>')
 +'<p class="small">Prova con strumento: d20 + caratteristica adatta + competenza ('+sgn(c.profBonus)+') se sei competente; con competenza anche nell’abilità, vantaggio secondo le regole 2024. Tira rapido:</p>'
 +'<div class="pg-quick">'+['Intelligenza','Saggezza','Destrezza','Carisma'].map(function(a,i){
    var idx=[3,4,1,5][i];var b=(typeof mod==='function'?mod(c.scores[idx]):0)+c.profBonus;
    return '<button data-pg2="tool-roll" data-arg="'+idx+'">Strumento · '+a+' '+sgn(b)+'</button>';}).join('')+'</div>'
 +'<label class="field">Lingue (modifica)<input id="pg2-langs" value="'+escH(c.languages||'')+'"></label>'
 +'<div class="row"><button class="act" data-pg2="langs-save">Salva lingue</button></div>');
}
/* 10 Aspetto e storia */
function openStory(){
 var c=ch();
 dialog('<h2>Aspetto e storia vivi</h2>'
 +'<p><strong>'+escH(c.name||'Personaggio')+'</strong> · '+escH([c.species,c.clazz,c.subclass].filter(Boolean).join(' · '))+' · Livello '+c.level+'</p>'
 +'<p class="small">'+escH([c.background,c.alignment].filter(Boolean).join(' · '))+'</p>'
 +'<label class="field">Aspetto<textarea id="pg2-appearance">'+escH(c.appearance||'')+'</textarea></label>'
 +'<label class="field">Storia, tratti, legami, difetti<textarea id="pg2-story" rows="6">'+escH(c.story||'')+'</textarea></label>'
 +'<div class="row"><button class="act" data-pg2="story-save">Salva sulla scheda</button></div>'
 +'<p class="small">Si salva nei campi veri della Pagina 2: ritratto e scheda restano sincronizzati.</p>');
}
/* 11 Obiettivo e livello */
function xpInfo(c){
 var th=typeof XP_THRESHOLDS!=='undefined'?XP_THRESHOLDS:[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
 if(c.level>=20)return{next:null,missing:0,pct:100};
 var cur=th[c.level-1],next=th[c.level];
 return{next:next,missing:Math.max(0,next-c.xp),pct:Math.max(0,Math.min(100,Math.round((c.xp-cur)/(next-cur)*100)))};
}
function openGoal(){
 var c=ch(),p=P(),x=xpInfo(c);
 dialog('<h2>Obiettivo e prossimo livello</h2>'
 +'<p>Livello <strong>'+c.level+'</strong> · PE '+c.xp+(x.next?' / '+x.next+' per il livello '+(c.level+1)+' · mancano <strong>'+x.missing+' PE</strong> ('+x.pct+'%)':' · livello massimo')+'</p>'
 +'<div class="pg2-bar"><span style="width:'+x.pct+'%"></span></div>'
 +'<div class="pg-row"><span class="grow"><strong>'+(c.inspiration?'★ Ispirazione eroica disponibile':'☆ Niente ispirazione')+'</strong><div class="small">Ritira un d20 quando conta davvero.</div></span>'
 +'<button class="ghost" data-pg2="insp">'+(c.inspiration?'Usata':'Guadagnata')+'</button></div>'
 +'<label class="field">Obiettivo personale<textarea id="pg2-goal" placeholder="Cosa vuole ottenere il tuo personaggio?">'+escH(p.goal)+'</textarea></label>'
 +'<label class="field">Come guadagni ispirazione<textarea id="pg2-insp-note" placeholder="Tratti, legami, difetti da interpretare…">'+escH(p.inspNote)+'</textarea></label>'
 +'<div class="row"><button class="act" data-pg2="goal-save">Salva</button></div>');
}
/* 12 Una mano */
function applyOneHand(){
 var m='off';try{m=G().oneHand;}catch(e){}
 document.body.classList.toggle('pg2-left',m==='left');
 document.body.classList.toggle('pg2-right',m==='right');
}
function openOneHand(){
 var m=G().oneHand;
 dialog('<h2>Una mano</h2><p class="small">Barra rapida e controlli principali spostati dal lato del pollice.</p><div class="pg-grid">'
 +[['off','✋ Normale (centro)'],['left','👈 Pollice sinistro'],['right','👉 Pollice destro']]
 .map(function(x){return '<button class="'+(m===x[0]?'act':'ghost')+' pg-card" data-pg2="onehand-set" data-arg="'+x[0]+'">'+x[1]+'</button>';}).join('')
 +'</div>');
}
function hpDelta(d,label){
 var c=ch();if(typeof pushUndo==='function')pushUndo(label||'PF');
 if(d<0){var rem=-d,t=Math.min(c.hpTemp,rem);c.hpTemp-=t;rem-=t;c.hpCurrent=Math.max(0,c.hpCurrent-rem);}
 else c.hpCurrent=Math.min(c.hpMax,c.hpCurrent+d);
 commit();toast('PF '+c.hpCurrent+'/'+c.hpMax);
}
function handle(act,arg){
 var c=ch(),p=P();
 if(act==='hub')openHub();
 else if(act==='turn')openTurn();
 else if(act==='now')openNow();
 else if(act==='heal')openHeal();
 else if(act==='slots')openSlots();
 else if(act==='resist')openResist();
 else if(act==='cons')openCons();
 else if(act==='features')openFeatures();
 else if(act==='talents')openTalents();
 else if(act==='langs')openLangs();
 else if(act==='story')openStory();
 else if(act==='goal')openGoal();
 else if(act==='onehand')openOneHand();
 else if(act==='eco'){eco(c)[arg]=!eco(c)[arg];commit();openTurn();}
 else if(act==='move'){p.moveUsed=Math.max(0,Math.min(speedM(c),+(p.moveUsed+parseFloat(arg)).toFixed(1)));if(p.moveUsed>=speedM(c))eco(c).move=true;commit();openTurn();}
 else if(act==='next-turn'){p.round++;p.moveUsed=0;c.economy={action:false,bonus:false,reaction:false,move:false};
   p.features.forEach(function(f){if(f.recovery==='turno')f.uses=0;});commit();toast('Round '+p.round);openTurn();}
 else if(act==='reset-turn'){p.moveUsed=0;c.economy={action:false,bonus:false,reaction:false,move:false};commit();openTurn();}
 else if(act==='go'){
   if(arg.indexOf('attack:')===0){if(window.__giocatore)__giocatore.attack(+arg.slice(7),0);eco(c).action=true;commit();}
   else if(arg.indexOf('cast:')===0){if(window.__giocatore)__giocatore.cast(+arg.slice(5));eco(c).action=true;commit();}
   else handle(arg);
 }
 else if(act==='hp'){hpDelta(+arg,'Cura');openHeal();}
 else if(act==='cast'){if(window.__giocatore)__giocatore.cast(+arg);openSlots();}
 else if(act==='cast-slot'){var q=arg.split(':');if(window.__giocatore)__giocatore.cast(+q[0],+q[1]);openSlots();}
 else if(act==='resist'){var q2=arg.split(':');if(q2[1])p.resist[q2[0]]=q2[1];else delete p.resist[q2[0]];commit();openResist();}
 else if(act==='take-dmg'){var a=+document.getElementById('pg2-dmg').value||0,t=document.getElementById('pg2-dmg-type').value;
   var real=dmgAfter(a,t);hpDelta(-real,'Danni '+t);toast(a+' '+t.toLowerCase()+' → '+real+' PF');openResist();}
 else if(act==='cons-new'){var n=document.getElementById('pg2-cons-name').value.trim();if(!n){toast('Scrivi il nome.');return;}
   p.consumables.push({id:id('cons'),name:n,qty:num(document.getElementById('pg2-cons-qty').value,1,0,9999),effect:document.getElementById('pg2-cons-effect').value.trim(),heal:num(document.getElementById('pg2-cons-heal').value,0,0,999)});commit();openCons();}
 else if(act==='cons-use'){var it=p.consumables.find(function(i){return i.id===arg;});if(it&&it.qty>0){it.qty--;if(it.heal)hpDelta(it.heal,it.name);else toast('Usato '+it.name);commit();}openCons();}
 else if(act==='cons-add'){var it2=p.consumables.find(function(i){return i.id===arg;});if(it2)it2.qty++;commit();openCons();}
 else if(act==='cons-del'){p.consumables=p.consumables.filter(function(i){return i.id!==arg;});commit();openCons();}
 else if(act==='feat-new'){var fn=document.getElementById('pg2-feat-name').value.trim();if(!fn){toast('Scrivi il privilegio.');return;}
   p.features.push({id:id('priv'),name:fn,uses:0,max:num(document.getElementById('pg2-feat-max').value,1,0,99),recovery:document.getElementById('pg2-feat-rec').value,notes:''});commit();openFeatures();}
 else if(act==='feat-use'){var f=p.features.find(function(i){return i.id===arg;});if(f&&f.uses<f.max){f.uses++;toast(f.name+': rimasti '+(f.max-f.uses));}commit();openFeatures();}
 else if(act==='feat-back'){var f2=p.features.find(function(i){return i.id===arg;});if(f2)f2.uses=Math.max(0,f2.uses-1);commit();openFeatures();}
 else if(act==='feat-del'){p.features=p.features.filter(function(i){return i.id!==arg;});commit();openFeatures();}
 else if(act==='feat-rest'){p.features.forEach(function(f){if(arg==='lungo'||f.recovery==='breve'||f.recovery==='turno')f.uses=0;});commit();toast('Privilegi recuperati.');openFeatures();}
 else if(act==='talent-save'){p.talentNotes=document.getElementById('pg2-talent-notes').value;commit();toast('Promemoria salvati.');openTalents();}
 else if(act==='tool-roll'){var idx=+arg,b=(typeof mod==='function'?mod(c.scores[idx]):0)+c.profBonus-D.exhPenalty(c);
   var r=rollD20('Prova con strumento',b,0);logRoll(r);toast('Strumento: '+r.total);persist();}
 else if(act==='langs-save'){c.languages=document.getElementById('pg2-langs').value.trim();commit();toast('Lingue salvate.');openLangs();}
 else if(act==='story-save'){c.appearance=document.getElementById('pg2-appearance').value;c.story=document.getElementById('pg2-story').value;commit();toast('Aspetto e storia salvati.');openStory();}
 else if(act==='insp'){c.inspiration=!c.inspiration;commit();openGoal();}
 else if(act==='goal-save'){p.goal=document.getElementById('pg2-goal').value;p.inspNote=document.getElementById('pg2-insp-note').value;commit();toast('Obiettivo salvato.');openGoal();}
 else if(act==='onehand-set'){G().oneHand=arg;persist();applyOneHand();toast('Una mano: '+({off:'normale',left:'sinistra',right:'destra'}[arg]));openOneHand();}
}
function inject(){
 var dlg=document.getElementById('dialog');if(!dlg)return;
 if(/Giocatore facile/.test(dlg.textContent)&&!dlg.querySelector('[data-pg2="hub"]')){
  var grid=dlg.querySelector('.pg-grid');
  if(grid){var b=document.createElement('button');b.type='button';b.className='ghost pg-card';b.setAttribute('data-pg2','hub');b.textContent='🧭 Turno e personaggio facile';grid.appendChild(b);}
 }
 var bar=document.getElementById('pg-quickbar');
 if(bar){var qs=bar.querySelectorAll('[data-pg2="now"]');
  for(var i=1;i<qs.length;i++)qs[i].remove();
  var simpleBtn=bar.querySelector('[data-pg="simple"]');
  if(qs[0]&&simpleBtn&&qs[0].nextElementSibling!==simpleBtn)bar.insertBefore(qs[0],simpleBtn);
 }
}
function init(){
 hydrate();applyOneHand();
 document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-pg2]');if(b)handle(b.getAttribute('data-pg2'),b.getAttribute('data-arg'));});
 var dlg=document.getElementById('dialog');
 if(dlg&&window.MutationObserver)new MutationObserver(function(){try{inject();}catch(e){}}).observe(dlg,{childList:true,subtree:true});
 setInterval(function(){try{inject();}catch(e){}},3000);inject();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(init,0);});else setTimeout(init,0);
window.__giocatore2={open:openHub,turn:openTurn,now:possibleNow,healAdvice:healAdvice,slotAdvice:slotAdvice,dmgAfter:dmgAfter,xpInfo:xpInfo,_test:{sanG:sanG,sanC:sanC,dmgAfter:dmgAfter,xpInfo:xpInfo,possibleNow:possibleNow,healAdvice:healAdvice}};
})();
