#!/usr/bin/env python3
import json, re, collections, pathlib, math
W=pathlib.Path.home()/"workspace/scheda-dnd-interattiva/web"
hot=json.loads((W/"hotspots.json").read_text())
spells=json.loads((W/"spells.json").read_text())
app=(W/"app.js").read_text()
print(f"hotspots={len(hot)} pages={collections.Counter(h['page'] for h in hot)}")
ids=[h['id'] for h in hot]
print("unique ids",len(set(ids)),"dup",[k for k,v in collections.Counter(ids).items() if v>1])
# Note same id on diff page? check id+page
print("unique id+page",len(set((h['id'],h['page']) for h in hot)))
for h in hot:
    assert 0<=h['x']<1000 and 0<=h['y']<1000 and h['x']+h['w']<=1001 and h['y']+h['h']<=1001, h
print("bounds ok; min w/h",min(h['w'] for h in hot),min(h['h'] for h in hot))
small=sorted(hot,key=lambda h:h['w']*h['h'])[:15]
print("smallest:",[(h['id'],h['page'],h['w'],h['h']) for h in small])
# hit test centres using app logic: smallest area containing point wins
def hit(page,x,y):
    hits=[h for h in hot if h['page']==page and h['x']<=x<=h['x']+h['w'] and h['y']<=y<=h['y']+h['h']]
    hits.sort(key=lambda h:h['w']*h['h']); return hits[0]['id'] if hits else None
bad=[]
for h in hot:
    got=hit(h['page'],h['x']+h['w']/2,h['y']+h['h']/2)
    if got!=h['id']: bad.append((h['id'],h['page'],got))
print("centre hit-test fails",len(bad),bad[:20])
# overlaps
ov=[]
for i,a in enumerate(hot):
 for b in hot[i+1:]:
  if a['page']!=b['page']: continue
  if a['x']<b['x']+b['w'] and b['x']<a['x']+a['w'] and a['y']<b['y']+b['h'] and b['y']<a['y']+a['h']:
    ov.append((a['id'],b['id']))
print("overlapping pairs",len(ov),ov[:30])
# touch target at phone 390px wide sheet ~390 (stage h?) sheetW=min(390, ~760*0.779)=390 ; 1 unit=0.39px
for vw in (320,360,390,430):
    tiny=[h['id'] for h in hot if h['w']*vw/1000<24 or h['h']*vw*2365/1843/1000<24]
    print(f"viewport {vw}: hotspots with a side <24px: {len(tiny)}/109 e.g. {tiny[:8]}")
print("\nSPELLS",len(spells),"levels",sorted(collections.Counter(s['level'] for s in spells).items()))
print("keys union",collections.Counter(tuple(sorted(s.keys())) for s in spells))
for f in ['id','name','level','school','castingTime','range','components','duration','description','page']:
    print(f,"missing/empty",sum(1 for s in spells if not s.get(f) and s.get(f)!=0))
print("dup ids",[k for k,v in collections.Counter(s['id'] for s in spells).items() if v>1])
print("dup names",[k for k,v in collections.Counter(s['name'].lower() for s in spells).items() if v>1])
lens=sorted(spells,key=lambda s:len(s.get('description','')))
print("shortest desc",[(s['name'],s['level'],len(s['description']),s['description'][:120]) for s in lens[:5]])
print("longest desc",[(s['name'],s['level'],len(s['description'])) for s in lens[-5:]])
print("desc <80 chars",sum(1 for s in spells if len(s['description'])<80))
print("higherLevels present",sum(1 for s in spells if s.get('higherLevels')))
print("damageDice present",sum(1 for s in spells if s.get('damageDice')),"healing",sum(1 for s in spells if s.get('healingDice')))
print("savingThrow",sum(1 for s in spells if s.get('savingThrow')),collections.Counter(s.get('savingThrow') for s in spells if s.get('savingThrow')))
print("concentration",sum(1 for s in spells if s.get('concentration')),"ritual",sum(1 for s in spells if s.get('ritual')),"area",sum(1 for s in spells if s.get('area')))
# components M but no material text field?
print("components values",collections.Counter(s['components'] for s in spells).most_common(10))
print("with M",sum(1 for s in spells if 'M' in s['components']),"sample M",[(s['name'],s['components']) for s in spells if 'M' in s['components']][:5])
# English residue heuristics
eng=re.compile(r'\b(the|you|your|creature|spell|damage|target|within|must|action|bonus action|saving throw)\b',re.I)
hits=[(s['name'],eng.findall(s['description'])[:4]) for s in spells if eng.search(s['description'])]
print("desc with english keywords",len(hits),hits[:10])
for field in ['castingTime','range','duration','school']:
    print(field,collections.Counter(s[field] for s in spells).most_common(12))
# dice expressions validity vs rollExpression regex
dice=[]
for s in spells:
  for d in (s.get('damageDice') or [])+(s.get('healingDice') or []): dice.append((s['name'],d))
print("dice entries",len(dice),"unique",sorted(set(d for _,d in dice))[:40])
bad_dice=[x for x in dice if not re.search(r'(\d+)\s*d\s*(\d+)\s*([+-]\s*\d+)?',x[1],re.I)]
print("dice not matching rollExpression",bad_dice[:20])
# description mentions dice but no damageDice?
mention=[s['name'] for s in spells if re.search(r'\d+d\d+',s['description']) and not s.get('damageDice') and not s.get('healingDice')]
print("desc mentions NdN but no dice buttons",len(mention),mention[:20])
# demo calcs
def mod(s): return math.floor((s-10)/2)
scores=[10,16,14,11,14,12]; prof=2
print("\ndemo mods",[mod(s) for s in scores],"init",mod(16),"passive Percezione",10+mod(14)+prof,"spell DC (Sag)",8+prof+mod(14),"spell atk",prof+mod(14))
print("weapon arco +5 = prof2+Dex3 ok; spada corta +5 ok; Marchio CD12 = 8+2+2 ok")
# app.js static checks
for pat in [r'260',r'320',r'460',r'420',r'backdrop-filter',r'prefers-reduced-motion',r'Escape',r'popstate',r'aria-',r'role=',r'tabindex',r'focus\(\)',r'inert',r'visualViewport',r'orientation',r'100dvh',r'overflow']:
    print(pat, len(re.findall(pat,app)))
print("inline onclick/oninput in app.js",app.count('onclick='),app.count('oninput='))
print("alert(",app.count('alert('))
# renderSheet branches vs hotspot ids
branch_ids=set(re.findall(r"id === '([^']+)'",app))|set(re.findall(r"id\.startsWith\('([^']+)'\)",app))
print("branch literals",sorted(branch_ids))
unhandled=[]
for h in hot:
    i=h['id']
    if i in branch_ids: continue
    if any(i.startswith(p) for p in branch_ids if p.endswith('-')): continue
    if re.match(r'caratteristica-\d+$',i): continue
    unhandled.append(i)
print("hotspot ids falling to generic fallback:",unhandled)
