// Estrae ed esegue le funzioni pure reali da app.js (niente reimplementazione)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const src=fs.readFileSync(path.join(os.homedir(),'workspace/scheda-dnd-interattiva/web/app.js'),'utf8');
const cut=src.indexOf('/* Stato + salvataggio');
const pure=src.slice(0,cut);
const ctx={}; new Function(pure+';Object.assign(this,{ABILITIES,SKILLS,mod,signed,esc,blankCharacter,demoCharacter,D,rollDie,rollExpression,rollD20,labelsFor:typeof labelsFor!=="undefined"?labelsFor:null});').call(ctx);
const {D,demoCharacter,blankCharacter,rollExpression,rollD20,esc}=ctx;
let pass=0,fail=0; const eq=(name,got,want)=>{const ok=JSON.stringify(got)===JSON.stringify(want);console.log(ok?'PASS':'FAIL',name,got,ok?'':'want '+want);ok?pass++:fail++};
const c=demoCharacter();
eq('demo mods',[0,1,2,3,4,5].map(i=>D.mod(c,i)),[0,3,2,0,2,1]);
eq('demo TS For/Des/Sag',[D.save(c,0),D.save(c,1),D.save(c,4)],[2,5,2]);
eq('demo Furtività/Percezione/Atletica',[D.skill(c,'Furtività'),D.skill(c,'Percezione'),D.skill(c,'Atletica')],[5,4,0]);
eq('demo iniziativa/passiva/CD/attacco inc',[D.initiative(c),D.passive(c),D.spellDc(c),D.spellAttack(c)],[3,14,12,4]);
const b=blankCharacter(); eq('blank passive/CD',[D.passive(b),D.spellDc(b)],[10,10]);
// expertise
c.skillExpertise=['Percezione']; eq('maestria Percezione + passiva',[D.skill(c,'Percezione'),D.passive(c)],[6,16]); c.skillExpertise=[];
// rollExpression: weapon demo strings
for(const expr of ['1d8+3 perforanti','1d6+3 perforanti','+1d6 a ogni colpo','1d8+5 taglienti +2d6 fuoco','CD 12','8d6','2d8','10d6+40']){
  const r=rollExpression(expr,'x'); console.log('rollExpr',JSON.stringify(expr),'->',r?r.detail+' = '+r.total:null);}
eq('rollExpr CD 12 null',rollExpression('CD 12','x'),null);
// BUG check: multi-dice weapon only first group
const multi=rollExpression('1d8+5 taglienti +2d6 fuoco','x'); console.log('multi-dice detail (2d6 ignored?):',multi.detail);
// hit die negative CON: signed(-1)='-1' -> '1d8-1' ok; CON mod 0 -> '1d8+0'
console.log('hitdie expr CON-1',rollExpression('1d8-1','x').detail,'CON+0',rollExpression('1d8+0','x').detail);
// death roll uses total incl bonus 0 ok; physical clamp
eq('physical clamp 25->20+bonus',rollD20('x',2,0,25).total,22);
eq('esc',esc('<a "x">'), '&lt;a &quot;x&quot;&gt;');
// backup roundtrip logico (stessa forma export/import app.js:1017-1025, 984-986)
const exported=JSON.stringify({app:'scheda-interattiva',version:1,characters:[demoCharacter(),blankCharacter()]});
const parsed=JSON.parse(exported); const list=parsed.characters||parsed;
const restored=list.map(ch=>Object.assign(blankCharacter(),ch));
eq('backup roundtrip nomi',restored.map(x=>x.name),['Mira Valombra','']);
eq('backup roundtrip armi/slot',[restored[0].weapons[0].name,restored[0].slotsTotal[0],restored[0].spellRows[1].spellId],['Arco lungo',2,'marchio-del-cacciatore']);
console.log('backup NON include: rollLog, active (import forza active=0) — vedi app.js:986,1018');
// shallow merge hazard: imported nested arrays shorter / wrong types not validated
const evil=Object.assign(blankCharacter(),JSON.parse('{"name":"X","weapons":[],"spellRows":[],"scores":[99],"coins":[],"slotsTotal":[]}'));
console.log('import malformato: weapons len',evil.weapons.length,'scores',evil.scores,'-> labelsFor/renderSheet deref weapons[i]/spellRows[i]/scores[i] senza guardie');
// PF logic simulate exact code paths
function hp(ch,arg,amt){ if(arg==='damage'){let rest=amt;const ft=Math.min(ch.hpTemp,rest);ch.hpTemp-=ft;rest-=ft;ch.hpCurrent=Math.max(0,ch.hpCurrent-rest);}
 else if(arg==='heal')ch.hpCurrent=Math.min(ch.hpMax,ch.hpCurrent+amt); else ch.hpTemp=Math.max(ch.hpTemp,amt); return ch;}
eq('PF danno assorbe temp',hp({hpCurrent:9,hpMax:12,hpTemp:5},'damage',7),{hpCurrent:7,hpMax:12,hpTemp:0});
eq('PF cura cap',hp({hpCurrent:11,hpMax:12,hpTemp:0},'heal',5).hpCurrent,12);
eq('PF temp non si somma (regola ok)',hp({hpCurrent:9,hpMax:12,hpTemp:5},'temp',3).hpTemp,5);
console.log(`\n${pass} pass, ${fail} fail`);
