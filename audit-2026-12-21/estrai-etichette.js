// Estrae labelsFor() da app.js senza modificarlo: taglia il sorgente
// prima del rendering DOM e valuta solo definizioni + demo.
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../web/app.js', 'utf8');
const cut = src.indexOf('/* Rendering scheda');
const head = src.slice(0, cut).replace('SPELLS_BY_ID = {}', 'SPELLS_BY_ID = globalThis.__SPELLS_BY_ID')
  .replace(/try \{[\s\S]*?\} catch\(e\) \{[^}]*\}/, ''); // niente localStorage
const spells = JSON.parse(fs.readFileSync(__dirname + '/../web/spells.json', 'utf8'));
globalThis.__SPELLS_BY_ID = {}; const SPELLS_BY_ID = globalThis.__SPELLS_BY_ID;
for (const s of (spells.spells || spells)) SPELLS_BY_ID[s.id] = s;
// personaggio visibile negli screenshot anteprima (fixture di test)
const shot = `
const sc = demoCharacter();
Object.assign(sc, {level:7, xp:18, armorClass:14, hpCurrent:13, hpMax:12,
  hitDiceSpent:0, hitDiceMax:7, deathSuccess:3, deathFail:3});
sc.spellRows[3] = {level:0, name:'Deflagrazione Occulta', spellId:'deflagrazione-occulta', notes:''};
`;
const code = head + shot + `
const demo = demoCharacter();
const full = demoCharacter();
Object.assign(full, {shield:true, hpTemp:5, deathSuccess:3, deathFail:3,
  slotsTotal:[4,3,3,3,2,1,1,1,1], slotsSpent:[4,3,3,3,2,1,1,1,1],
  attunement:'Anello di protezione\\nMantello elfico\\nSpada +1',
  coins:[11,22,33,44,55]});
full.spellRows = full.spellRows.map((r,i)=>({level:i%10, name:'Incantesimo '+(i+1), spellId:'', notes:'nota '+(i+1)}));
console.log(JSON.stringify({
  demo1: labelsFor(demo,1), demo2: labelsFor(demo,2),
  shot1: labelsFor(sc,1), shot2: labelsFor(sc,2),
  full1: labelsFor(full,1), full2: labelsFor(full,2),
  demo, shotChar: sc
}, null, 1));`;
eval(code);
