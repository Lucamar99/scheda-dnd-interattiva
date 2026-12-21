// Test unitari forma/colore: estrae le funzioni reali da app.js.
import fs from 'node:fs';
const js=fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../web/app.css',import.meta.url),'utf8');
const hotspots=JSON.parse(fs.readFileSync(new URL('../web/hotspots.json',import.meta.url),'utf8'));
const spells=JSON.parse(fs.readFileSync(new URL('../web/spells.json',import.meta.url),'utf8'));
let fail=0; const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+' '+x); if(!c)fail++;};
// dipendenze minime + funzioni estratte dal sorgente reale
function extract(name){
  const start=js.indexOf('function '+name+'(');
  if(start<0) throw new Error('manca '+name);
  let depth=0,i=js.indexOf('{',start);
  for(let j=i;j<js.length;j++){ if(js[j]==='{')depth++; if(js[j]==='}'){depth--; if(!depth)return js.slice(start,j+1);} }
  throw new Error('non chiusa '+name);
}
const sandbox={};
const prelude=`
const ABILITIES=['Forza','Destrezza','Costituzione','Intelligenza','Saggezza','Carisma'];
const SKILLS=[['Atletica',0],['Acrobazia',1],['Furtività',1],['Rapidità di mano',1],
 ['Arcano',3],['Indagare',3],['Natura',3],['Religione',3],['Storia',3],
 ['Addestrare animali',4],['Intuizione',4],['Medicina',4],['Percezione',4],['Sopravvivenza',4],
 ['Inganno',5],['Intimidire',5],['Intrattenere',5],['Persuasione',5]];
const mod=s=>Math.floor((s-10)/2); const signed=v=>(v>=0?'+':'')+v;
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const SPELLS_BY_ID=Object.fromEntries(${JSON.stringify(spells)}.map(s=>[s.id,s]));
let character={name:'Mira Valombra',background:'Guida',clazz:'Ranger',species:'Elfo',subclass:'',
 level:7,xp:23000,armorClass:15,shield:true,hpCurrent:13,hpMax:45,hpTemp:5,hitDiceSpent:2,hitDiceMax:7,hitDie:10,
 deathSuccess:2,deathFail:1,profBonus:3,initiativeOverride:null,speed:'9 m',size:'Media',
 scores:[10,16,14,11,14,12],saveProf:[0,1],skillProf:['Furtività','Percezione'],skillExpertise:['Furtività'],
 inspiration:true,training:'Armature leggere e medie, scudi.\\nArmi semplici.\\nStrumenti da cartografo.',
 weapons:[{name:'Arco lungo',bonus:'+7',damage:'1d8+3 perforanti',notes:'Gittata 45/180 m'},
  ...Array.from({length:5},()=>({name:'',bonus:'',damage:'',notes:''}))],
 classFeatures:'Nemico prescelto.\\nEsploratore esperto.',speciesTraits:'Scurovisione 18 m.',feats:'Iniziato alla magia.',
 spellAbility:4,slotsTotal:[4,3,2,0,0,0,0,0,0],slotsSpent:[2,1,0,0,0,0,0,0,0],
 spellRows:[{level:0,name:'Guida',spellId:'guida',notes:''},
  {level:1,name:'Marchio del Cacciatore',spellId:'marchio-del-cacciatore',notes:'nota'},
  ...Array.from({length:28},()=>({level:0,name:'',spellId:'',notes:''}))],
 appearance:'Mantello verde.',story:'Guida delle Marche.',alignment:'Neutrale buono',
 languages:'Comune, Elfico',equipment:'Arco lungo, frecce.',attunement:'Anello di protezione\\nMantello elfico',
 coins:[10,20,0,12345,3],concentration:''};
const C=()=>character;
const D={mod:(c,i)=>mod(c.scores[i]),
 save:(c,i)=>mod(c.scores[i])+(c.saveProf.includes(i)?c.profBonus:0),
 skill:(c,n)=>{const a=SKILLS.find(s=>s[0]===n)[1];
   return mod(c.scores[a])+(c.skillExpertise.includes(n)?c.profBonus*2:c.skillProf.includes(n)?c.profBonus:0);},
 initiative:c=>mod(c.scores[1]),passive:c=>10+D.skill(c,'Percezione'),
 spellMod:c=>mod(c.scores[c.spellAbility]),spellDc:c=>8+c.profBonus+D.spellMod(c),
 spellAttack:c=>c.profBonus+D.spellMod(c)};
const ORNAMENT_FAMILIES=['riquadro','riquadro-doppio','testata','pf','dadi-vita','morte','caratteristica','addestramento','sintonia'];
`;
const code=prelude+['shapeFor','silhouette','frameSVGInner','replicaFor'].map(extract).join('\n')
 +'\n;({shapeFor,silhouette,frameSVGInner,replicaFor,setChar:c=>{character=c;},getChar:()=>character});';
const api=eval(code);

// 1) Famiglie: copertura 109 e conteggi attesi
const counts={}; const unmapped=[];
for(const h of hotspots){const f=api.shapeFor(h.id); counts[f]=(counts[f]||0)+1;
  if(!f) unmapped.push(h.id);}
console.log('FAMILIES',JSON.stringify(counts));
ok('109 hotspot mappati', hotspots.length===109 && unmapped.length===0);
const expected={testata:6,livello:1,scudo:1,pf:1,'dadi-vita':1,morte:1,bonus:1,stat:4,
 caratteristica:6,'riga-abilita':24,ispirazione:1,addestramento:1,'riga-arma':6,
 'riquadro-doppio':1,riquadro:6,sintonia:1,'incantatore-riga':3,slot:9,
 'riga-incantesimo':30,moneta:5};
ok('conteggi famiglie', Object.keys(expected).every(k=>counts[k]===expected[k])&&Object.keys(counts).length===Object.keys(expected).length,
   JSON.stringify({counts,expected}));

// 2) Replica per ogni hotspot: presente, con etichetta/valore, niente undefined
let bad=[];
for(const h of hotspots){const r=api.replicaFor(h.id);
  if(!r.includes('replica')||r.includes('undefined')||r.includes('NaN')) bad.push(h.id);}
ok('replica 109 senza undefined', bad.length===0, bad.join(','));
ok('replica CA scudo+valore', api.replicaFor('ca').includes('Armatura')&&api.replicaFor('ca').includes('15'));
ok('replica livello cerchio/PE', api.replicaFor('livello').includes('7°')&&api.replicaFor('livello').includes('23000'));
ok('replica caratteristica cerchio+trapezio',
   api.replicaFor('caratteristica-1').includes('rep-circle')&&api.replicaFor('caratteristica-1').includes('rep-trap'));
ok('replica abilità pallino maestria', api.replicaFor('abilita-Furtività').includes('rep-dot on exp'));
ok('replica PF celle divise', (api.replicaFor('pf').match(/class="rep-cell"/g)||[]).length===2);
ok('replica slot rombi', api.replicaFor('slot-1').includes('rep-diamonds'));
ok('replica incantesimo colonne CRM', api.replicaFor('incantesimo-1').includes('crm'));
ok('replica moneta targhetta', api.replicaFor('monete-3').includes('MO')&&api.replicaFor('monete-3').includes('12345'));
ok('replica ispirazione stella rossa', api.replicaFor('ispirazione').includes('rep-star'));

// 3) Sagome: path validi a più dimensioni, forme distintive
for(const fam of Object.keys(expected)){
  for(const [w,h] of [[340,520],[390,300],[620,760],[120,90]]){
    const d=api.silhouette(fam,w,h,1.5);
    if(!d.startsWith('M')||!d.endsWith('Z')||/NaN|undefined/.test(d)){ok('silhouette '+fam,false,d);break;}
  }
}
ok('sagome tutte valide', true);
ok('scudo punta centro basso', api.silhouette('scudo',340,520,1.5).includes('170 518.5'));
ok('livello archi cerchio', (api.silhouette('livello',340,520,1.5).match(/A /g)||[]).length===2);
ok('moneta dentino+punta', api.silhouette('moneta',340,520,1.5).includes('170 5.5'));
const frame=api.frameSVGInner('scudo',340,520);
ok('frame carta bianca+doppia linea', frame.includes('#fdfdfd')&&frame.includes('#4d4d4d')&&frame.includes('#9a9a9a'));

// 4) Colori CSS: niente cuoio/pannello generico nella finestrella
const panelCss=css.slice(css.indexOf('Finestrella = pezzo di scheda'));
ok('CSS carta scheda', panelCss.includes('#fdfdfd'));
ok('CSS valori blu', panelCss.includes('#1e3a8a'));
ok('CSS niente cuoio/marrone', !/#8a7a63|#f4ecd8|#eee2c8|#2b2620/.test(panelCss));
ok('primaria blu non rossa', /button\.act \{[^}]*background: #1e3a8a/.test(panelCss));
ok('ghost ritaglio+replica', js.includes('flip-crop')&&js.includes('ghost-replica')&&js.includes('SHEET_IMAGES'));
ok('morph rAF continuo', js.includes('requestAnimationFrame(step)')&&js.includes('cropT'));
ok('chiusura inversa', js.includes("morphGhost(ghost, to, from, false"));
ok('reduced motion', js.includes('reducedMotion()'));
ok('Escape/indietro/fuori', js.includes("e.key === 'Escape'")&&js.includes('popstate')&&js.includes("bindBackdropClose('sheet-backdrop'"));
ok('coordinate centraggio intatte', js.includes('229.7,28.8')&&js.includes('906.5,181.9')&&js.includes('236.8+25.15'));
ok('salvataggio intatto', js.includes("STORE_KEY = 'scheda-interattiva-v1'"));
console.log(fail?`\n${fail} FAIL`:'\nALL PASS');
process.exit(fail?1:0);
