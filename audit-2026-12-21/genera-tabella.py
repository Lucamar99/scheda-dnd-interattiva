#!/usr/bin/env python3
"""Tabella audit: ancora attuale vs centro misurato (unita' 0-1000).
dx/dy = attuale - misurato. Raccomandata = misurato + compensazione
inchiostro misurata negli screenshot (dx +0.5, dy +0.06*size circa;
rombi/pallini dy +1.0). Per i blocchi: cx/cy/h del riquadro utile."""
import csv

rows=[]
def add(pg,voce,cx,cy,w,h,size,cls,mx,my,nota='',mw=None,mh=None):
    if 'block' in cls:
        rcx,rcy,rw,rh=mx,my,(mw or w),(mh or h)
    elif 'mark' in cls or '◆' in voce or 'rombo' in voce:
        rcx,rcy,rw,rh=mx+0.6,my+1.0,w,h
    elif 'skill' in cls:
        rcx,rcy,rw,rh=mx+0.5,my+0.8,w,h  # richiede rimozione translateY(0.35em)
    else:
        rcx,rcy,rw,rh=mx+0.5,my+round(0.06*size,1),w,h
    rows.append(dict(pagina=pg,voce=voce,cx=cx,cy=cy,w=w,h=h,size=size,cls=cls,
        mis_cx=round(mx,1),mis_cy=round(my,1),dx=round(cx-mx,1),dy=round(cy-my,1),
        dx_pct=round((cx-mx)/10,2),dy_pct=round((cy-my)/10,2),
        rec_cx=round(rcx,1),rec_cy=round(rcy,1),rec_w=round(rw,1),rec_h=round(rh,1),nota=nota))

# --- Pagina 1 testata (banda sopra la riga, etichetta sotto la riga)
add(1,'Nome',295,28,190,24,17,'bold',300.5,26.8,'etichetta 42-191, cerchio da 410')
add(1,'Background',188,56,110,22,12.5,'',185,56.3)
add(1,'Classe',348,56,95,22,13,'',350.5,56.3)
add(1,'Specie',165,84,145,22,13,'',164.5,84.2)
add(1,'Sottoclasse',360,84,110,22,13,'',370,84.2,'etichetta fino a 330, cerchio 410')
add(1,'Livello',450,38,80,34,25,'bold',458,38.3,'centro cerchio x408-507')
add(1,'PE',450,80,64,16,11,'',458,77.9)
add(1,'CA',562,64,72,34,26,'bold',562.5,64.5)
add(1,'Scudo rombo',562,103,26,18,13,'red',562.4,97.5,'rombo stampato 90.5-104.4')
add(1,'PF correnti',663,63,100,44,28,'bold',667.5,60.9,'cella 619-716')
add(1,'PF temporanei',759,52,76,24,15,'',761.5,46.9,'banda titolo-riga63.8')
add(1,'PF massimi',759,85,76,20,13,'',761.5,81.9)
add(1,'Dadi Vita spesi',842,52,76,24,15,'',847.5,46.9,'cella 807-888')
add(1,'Dadi Vita massimi',842,85,76,20,11.5,'',847.5,81.9)
for i,x in enumerate([906,928,950]):
    mx=[904.8,923.0,941.2][i]
    add(1,f'Morte successi rombo {i+1}',x,60,22,20,15,'red',mx,61.3,'passo misurato 18.2, codice 22')
    add(1,f'Morte fallimenti rombo {i+1}',x,88,22,20,15,'red',mx,89.0)
add(1,'Bonus competenza',100,190,140,44,30,'bold',95,193,'scudo interno, riquadro 15-175')
add(1,'Iniziativa',427,190,128,40,23,'bold',434.5,180.5,'banda 163.8-197.3')
add(1,'Velocita',582,190,128,40,21,'bold',591.5,180.5)
add(1,'Taglia',737,190,128,40,18,'bold',748,180.5)
add(1,'Percezione passiva',887,190,133,40,23,'bold',906,180.5,'titolo 840-972')

# caratteristiche: cerchio modificatore, trapezio punteggio, righe
abilities=[
 ('Forza',82,288,150,290,[342,368],[342.7,368.1],72.4,288.6,126,293.3,36,68),
 ('Destrezza',82,445,150,446,[495,520,538,556],[494.9,520.3,538.5,556.4],71.9,440.9,126,445.9,36,68),
 ('Costituzione',82,633,150,633,[683],[683.5],72.4,629.3,126,634.1,36,68),
 ('Intelligenza',247,198,315,193,[243,268,286,304,322,340],[242.9,268.3,286.3,304.4,322.4,340.6],248.2,189.0,302,193.6,212,241),
 ('Saggezza',247,419,315,421,[467,493,511,529,547,565],[467.4,492.8,511.0,529.2,547.1,565.3],248.4,413.7,302,418.0,212,241),
 ('Carisma',247,639,315,641,[692,718,736,754,772],[692.4,717.5,735.5,753.7,771.9],248.7,638.0,302,642.9,212,241),
]
skill_names={'Forza':['TS','Atletica'],'Destrezza':['TS','Acrobazia','Furtivita','Rapidita di mano'],
 'Costituzione':['TS'],'Intelligenza':['TS','Arcano','Indagare','Natura','Religione','Storia'],
 'Saggezza':['TS','Addestrare animali','Intuizione','Medicina','Percezione','Sopravvivenza'],
 'Carisma':['TS','Inganno','Intimidire','Intrattenere','Persuasione']}
for name,mcx,mcy,scx,scy,rowc,rowm,cmx,cmy,tmx,tmy,dotx,bonx in abilities:
    add(1,f'{name} modificatore (cerchio)',mcx,mcy,64,36,22,'bold',cmx,cmy)
    add(1,f'{name} punteggio (trapezio)',scx,scy,48,22,15,'',tmx,tmy)
    m_dot=35.6 if dotx<100 else 211.7
    m_bon=59.7 if bonx<100 else 236.5
    for nm,cy,my in zip(skill_names[name],rowc,rowm):
        add(1,f'{name} {nm} pallino',dotx,cy,16,16,10,'red mark',m_dot,my)
        add(1,f'{name} {nm} bonus',bonx,cy,30,18,12,'skill',m_bon,my,'lineetta stampata; inchiostro attuale +2.2y per translateY')
add(1,'Ispirazione',100,763,60,36,27,'red',95.2,764.5,'stella stampata')
add(1,'Addestramento (blocco)',186,891,316,56,10,'block',183,897,'area ARMI 866-928; mancano rombi armature 104/161/234/296 @837.8 e area STRUMENTI 928-984',mw=316,mh=50)
# armi
wcols=[('Nome',460,180,12.5,464),('Bonus/CD',595,74,13,594),('Danno',697,120,11.5,698),('Note',857,190,10.5,868)]
for i in range(6):
    cy=262.5+i*25
    my=264.3 if i==0 else 274.6+(i-1)*25.12+12.56
    for nm,cx,w,size,mx in wcols:
        add(1,f'Arma {i+1} {nm}',cx,cy,w,22,size,'',mx,my,'righe 274.6+25.12i' if i==0 else '')
add(1,'Privilegi (blocco)',667,595,580,234,11.5,'block',676,584.5,'riquadro 368-984, titolo 448, fondo 721; attuale top 478 = vuoto 30',mw=580,mh=261)
add(1,'Tratti specie (blocco)',510,875,270,210,11,'block',513,872,'riquadro 368-658',mw=270,mh=212)
add(1,'Talenti (blocco)',825,875,270,210,11,'block',829.5,872,'riquadro 675-984',mw=270,mh=212)

# --- Pagina 2
add(2,'Caratteristica incantatore',135,28,220,26,15,'bold',121,28.7,'riquadro 15-227')
add(2,'Mod incantatore',50,72,56,28,17,'bold',47,75.3,'cella 15-79, banda 57.3-93.2')
add(2,'CD incantesimo',50,107,56,28,17,'bold',47,111.0)
add(2,'Attacco incantesimo',50,142,56,28,17,'bold',47,147.2)
slot_total_x=[312,452,582]; slot_dia_x=[[344,360,376,391],[475,491,506,521],[606,621,636,651]]
slot_cur=[[338,478,605]]
for lv in range(1,10):
    col=(lv-1)//3; r=(lv-1)%3; cy=115+r*20; my=[116.7,134.7,152.9][r]
    add(2,f'Slot {lv} totale',slot_total_x[col],cy,26,18,11.5,'bold',slot_total_x[col],my)
    cur0=[338,478,605][col]
    for i in range([4,3,3,3,3,2,2,1,1][lv-1]):
        add(2,f'Slot {lv} rombo {i+1}',cur0+i*19,cy,18,18,11,'red',slot_dia_x[col][i],my,
            'passo misurato ~15.5, codice 19' if i else '')
scols=[('Livello',50,30,12,40.5),('Nome',159,180,13,159),('Tempo',280,52,8.5,280.5),
       ('Gittata',347,70,8.5,346.5),('Note',577,148,10,579)]
for i in range(30):
    cy=237+i*25; my=236.0+i*25.15
    for nm,cx,w,size,mx in scols:
        add(2,f'Incantesimo riga {i+1} {nm}',cx,cy,w,20,size,'',mx,my,
            'colonna 15-66' if nm=='Livello' and i==0 else ('passo misurato 25.15, codice 25' if i==29 and nm=='Nome' else ''))
    for nm,cx,mx in [('C',401,402.9),('R',437,439.2),('M',473,475.0)]:
        add(2,f'Incantesimo riga {i+1} rombo {nm}',cx,cy,18,18,11,'red',mx,239.1+i*25.15)
add(2,'Aspetto (blocco)',822,92,270,84,11,'block',829.5,88,'riquadro 675-984',mw=270,mh=86)
add(2,'Storia (blocco)',822,270,270,170,11,'block',829.5,269.5,'',mw=270,mh=175)
add(2,'Allineamento',875,376,160,22,12,'',867,380.8,'banda etichetta-riga390.5')
add(2,'Lingue (blocco)',822,461,270,48,11.5,'block',829.5,463,'top attuale 437 sopra linea titolo 438.3',mw=270,mh=38)
add(2,'Equipaggiamento (blocco)',822,642,270,234,11,'block',829.5,643,'top attuale 525 sopra linea titolo 526.2',mw=270,mh=222)
for i,(cy,my) in enumerate([(788,779.4),(813,801.7),(838,827.6)]):
    add(2,f'Sintonia riga {i+1}',837,cy,230,20,11,'',847.5,my,'testo attuale a cavallo della riga stampata')
for i,(cx,mx) in enumerate(zip([711,769,828,886,944],[710,769,828,886,945])):
    add(2,f'Monete casella {i+1}',cx,922,42,26,16,'bold',mx,922)

with open('tabella-audit.csv','w',newline='') as f:
    wtr=csv.DictWriter(f,fieldnames=list(rows[0].keys())); wtr.writeheader(); wtr.writerows(rows)
bad=[r for r in rows if abs(r['dx'])>3 or abs(r['dy'])>3]
print(f'righe {len(rows)} fuori tolleranza3: {len(bad)} ({len(bad)/len(rows)*100:.0f}%)')
for r in sorted(rows,key=lambda r:-max(abs(r['dx']),abs(r['dy'])))[:25]:
    print(f"p{r['pagina']} {r['voce']}: dx={r['dx']:+.1f} dy={r['dy']:+.1f} -> rec {r['rec_cx']},{r['rec_cy']}")
import statistics
print('mediana |dx|',statistics.median(abs(r['dx']) for r in rows),
      'mediana |dy|',statistics.median(abs(r['dy']) for r in rows))
