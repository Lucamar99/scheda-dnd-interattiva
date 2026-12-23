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
    economy:{action:false,bonus:false,reaction:false,move:false}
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
  lastBackupAt:0,savedAt:0,combatRound:0};}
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
      if(Date.now()-saveFailToastAt > 15000){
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
function showToast(msg){ const h=$('hint'); announce(msg); if(!h) return;
  toastUntil=Date.now()+4200;
  h.textContent=msg; h.classList.add('toast'); h.style.display=''; h.style.opacity='1';
  clearTimeout(showToast.t); showToast.t=setTimeout(()=>{h.style.opacity='0';h.classList.remove('toast');},4200); }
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
      // Colonne misurate sui divisori stampati (581/673/819):
      // centri reali + margine interno, mai a cavallo dei divisori.
      add(478,cy,190,22,w.name,12.5,'weapon-cell','weapon:'+i+':name');
      add(627,cy,78,22,w.bonus,13,'weapon-cell','weapon:'+i+':bonus');
      add(746,cy,132,22,w.damage,11.5,'weapon-cell','weapon:'+i+':damage');
      add(897,cy,142,22,w.notes,10.5,'weapon-cell','weapon:'+i+':notes');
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
  enhancePenButtons($('dialog'));
  const heading=$('dialog').querySelector?$('dialog').querySelector('h2'):null;
  if(heading) heading.id='dialog-title';
  $('dialog-backdrop').hidden = false;
  markBackdropOpened('dialog-backdrop');
  const first=$('dialog').querySelector
    ? $('dialog').querySelector('input,button:not([disabled])') : null;
  (first||$('dialog')).focus({preventScroll:true});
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
         combatRound:state.combatRound}, null, 2)],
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
  return base.filter(i=>
    (compCat==='Tutte'||compCat==='Preferiti'||compCat==='Recenti'||i.cat===compCat)
    &&(!compSub||i.sub===compSub||i.sub.startsWith(compSub+' ·'))&&
    words.every(w=>i._hay.includes(w)||norm(i.desc).includes(w)));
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
      :diceState.material==='perla'?diceHslRgb(d.type.hue,0.35,0.78)
      :diceState.material==='oro'?diceHslRgb(44,0.85,0.42)
      :diceHslRgb(d.type.hue,0.82,0.36));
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
        :diceState.material==='perla'?`hsl(${d.type.hue} 35% ${62+shade*24}%)`
        :diceState.material==='oro'?`hsl(44 85% ${30+shade*26}%)`
        :`hsl(${d.type.hue} 58% ${20+shade*28}%)`;ctx.fill();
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
    characters:JSON.parse(JSON.stringify(state.characters))};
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
        active:msg.active,rollLog:[]},[]);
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
       <p class="small">Apri Strumenti → Sync, incolla il codice qui sotto e tocca «Rispondi»: '
       +'ti darà un codice di risposta da incollare sul primo dispositivo.</p>
       <textarea id="sync-code-in" rows="3" placeholder="Incolla qui il codice ricevuto" aria-label="Codice ricevuto"></textarea>
       <div class="row">
         <button class="ghost" data-tools="sync-answer">Rispondi a un codice</button>
         <button class="ghost" data-tools="sync-complete">Completa con la risposta</button>
       </div>
       <div id="sync-msg" role="alert"></div>`)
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
