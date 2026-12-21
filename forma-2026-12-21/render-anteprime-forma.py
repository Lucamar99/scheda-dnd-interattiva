# Anteprime renderizzate localmente (nessun browser disponibile in VM):
# stessa geometria/colore del CSS/SVG, NON screenshot del browser reale.
from PIL import Image, ImageDraw, ImageFont
import json, math, os
BASE='/home/hatch/workspace/scheda-dnd-interattiva/'
OUT=BASE+'forma-2026-12-21/screenshot/'
os.makedirs(OUT,exist_ok=True)
INK=(28,28,28); GRAY=(85,85,85); LGRAY=(154,154,154); BLUE=(30,58,138); RED=(155,34,38); PAPER=(253,253,253)
def font(sz,bold=False):
    p='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
    return ImageFont.truetype(p,int(sz))
def bez(p0,p1,p2,n=24):
    return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
def silhouette(fam,w,h,i=2):
    x0,y0,x1,y1,cx=i,i,w-i,h-i,w/2
    if fam=='scudo':
        pts=bez((x0+7,y0+3),(cx,y0+12),(x1-7,y0+3))+[(x1-2,h*.36)]+bez((x1-2,h*.36),(x1-5,h*.74),(cx,y1))+bez((cx,y1),(x0+5,h*.74),(x0+2,h*.36))
        return pts
    if fam=='livello':
        r=w/2-i; pts=[]
        for a in range(180,361,6): pts.append((cx+r*math.cos(math.radians(a)),y0+r+r*math.sin(math.radians(a))))
        for a in range(0,181,6): pts.append((cx+r*math.cos(math.radians(a)),y1-r+r*math.sin(math.radians(a))))
        return pts
    if fam=='moneta':
        return [(x0+3,y0+15),(cx-10,y0+15),(cx,y0+4),(cx+10,y0+15),(x1-3,y0+15),(x1-3,y1-36),(cx,y1),(x0+3,y1-36)]
    if fam in('stat','bonus'):
        return bez((x0+18,y0+2),(cx,y0+2),(x1-18,y0+2))+bez((x1-18,y0+2),(x1-2,y0+2),(x1-2,y0+18))+bez((x1-2,y0+18),(x1-16,h/2),(x1-2,y1-18))+bez((x1-2,y1-18),(x1-2,y1-2),(x1-18,y1-2))+bez((x1-18,y1-2),(cx,y1-2),(x0+18,y1-2))+bez((x0+18,y1-2),(x0+2,y1-2),(x0+2,y1-18))+bez((x0+2,y1-18),(x0+16,h/2),(x0+2,y0+18))+bez((x0+2,y0+18),(x0+2,y0+2),(x0+18,y0+2))
    if fam=='ispirazione':
        return [(x0+18,y0+2),(x1-18,y0+2),(x1-2,y0+18),(x1-2,y1-30)]+bez((x1-2,y1-30),(cx,y1+6),(x0+2,y1-30))+[(x0+2,y0+18)]
    r=16
    pts=[]
    for (ccx,ccy,a0) in [(x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)]:
        for a in range(a0,a0+91,10): pts.append((ccx+r*math.cos(math.radians(a)),ccy+r*math.sin(math.radians(a))))
    return pts
def frame(d,fam,w,h,ox=0,oy=0):
    for inset,col,wd in [(2,(77,77,77),3),(7,LGRAY,1)]:
        pts=[(x+ox,y+oy) for x,y in silhouette(fam,w,h,inset)]
        d.polygon(pts,fill=PAPER if inset==2 else None,outline=col,width=wd)
    if fam in('riquadro','riquadro-doppio','testata','pf','caratteristica','sintonia','addestramento','morte','dadi-vita'):
        for x,y in [(13,13),(w-13,13),(13,h-13),(w-13,h-13)]:
            d.ellipse([ox+x-3,oy+y-3,ox+x+3,oy+y+3],fill=PAPER,outline=GRAY,width=1)
def center(d,cx,y,text,f,fill=INK):
    d.text((cx,y),text,font=f,fill=fill,anchor='ma'); return y+f.size*1.25
def button(d,x,y,w,text,primary=True):
    d.rectangle([x,y,x+w,y+42],fill=BLUE if primary else PAPER,outline=BLUE if primary else (138,138,138),width=2)
    d.text((x+w/2,y+21),text,font=font(17,True),fill=(255,255,255) if primary else INK,anchor='mm')
def panel(fam,w,h,draw_content):
    img=Image.new('RGB',(w+40,h+40),(207,198,174)); d=ImageDraw.Draw(img)
    frame(d,fam,w,h,20,20); draw_content(d,20,20,w,h)
    # pulsante chiusura
    d.ellipse([20+w-52,32,20+w-12,72],fill=PAPER,outline=(138,138,138),width=2)
    d.text((20+w-32,52),'×',font=font(22),fill=INK,anchor='mm')
    return img

def rep_ca(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+34,'CLASSE',font(19,True)); y=center(d,ox+w/2,y,'ARMATURA',font(19,True))
    y=center(d,ox+w/2,y+6,'14',font(64,True),BLUE); y=center(d,ox+w/2,y,'SCUDO ◇',font(14,True))
    d.line([ox+50,y+14,ox+w-50,y+14],fill=GRAY,width=2)
    y=center(d,ox+w/2,y+28,'Un attacco colpisce se il totale',font(17)); y=center(d,ox+w/2,y,'è pari o superiore alla CA.',font(17))
    button(d,ox+70,y+26,w-140,'Classe Armatura  −  14  +',False)
def rep_livello(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+52,'7°',font(64,True),BLUE); y=center(d,ox+w/2,y,'LIVELLO',font(14,True))
    d.line([ox+60,y+8,ox+w-60,y+8],fill=INK,width=2)
    y=center(d,ox+w/2,y+18,'18',font(38,True),BLUE); y=center(d,ox+w/2,y,'PE',font(14,True))
    d.line([ox+60,y+12,ox+w-60,y+12],fill=GRAY,width=2)
    button(d,ox+70,y+30,w-140,'Livello  −  7  +',False); button(d,ox+70,y+86,w-140,'Salva PE')
def rep_car(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+32,'DESTREZZA',font(20,True))
    cx,cy=ox+w/2-72,y+78
    d.ellipse([cx-52,cy-52,cx+52,cy+52],outline=GRAY,width=3); d.ellipse([cx-57,cy-57,cx+57,cy+57],outline=LGRAY,width=1)
    d.text((cx,cy),'+3',font=font(44,True),fill=BLUE,anchor='mm')
    tx=ox+w/2+72; d.polygon([(tx-33,cy-31),(tx+33,cy-31),(tx+46,cy+31),(tx-46,cy+31)],outline=GRAY,width=3)
    d.text((tx,cy),'16',font=font(36,True),fill=BLUE,anchor='mm')
    center(d,cx,cy+62,'MODIFICATORE',font(12,True)); center(d,tx,cy+62,'PUNTEGGIO',font(12,True))
    d.line([ox+40,cy+92,ox+w-40,cy+92],fill=GRAY,width=2)
    button(d,ox+60,cy+112,w-120,'Tira d20 +3')
    button(d,ox+60,cy+166,w-120,'Vantaggio',False)
def rep_abilita(d,ox,oy,w,h):
    cx,cy=ox+58,oy+58
    d.ellipse([cx-13,cy-13,cx+13,cy+13],outline=INK,width=3)
    d.ellipse([cx-7,cy-7,cx+7,cy+7],fill=RED); d.ellipse([cx-11,cy-11,cx+11,cy+11],outline=RED,width=2)
    d.text((ox+118,cy),'+7',font=font(30,True),fill=BLUE,anchor='mm')
    d.line([ox+88,cy+20,ox+148,cy+20],fill=GRAY,width=2)
    d.text((ox+168,cy),'Furtività',font=font(26),fill=INK,anchor='lm')
    center(d,ox+w/2,oy+92,'DESTREZZA',font(12,True))
    d.line([ox+40,oy+122,ox+w-40,oy+122],fill=GRAY,width=2)
    button(d,ox+60,oy+146,w-120,'Tira d20 +7'); button(d,ox+60,oy+200,w-120,'Competente ●',False)
def rep_pf(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+30,'PUNTI FERITA',font(20,True))
    d.line([ox+w/2,oy+72,ox+w/2,oy+190],fill=GRAY,width=2)
    center(d,ox+w/4,oy+84,'13',font(56,True),BLUE); center(d,ox+w/4,oy+156,'CORRENTI',font(13,True))
    center(d,ox+3*w/4,oy+76,'—',font(32,True),BLUE); center(d,ox+3*w/4,oy+118,'TEMPORANEI',font(13,True))
    d.line([ox+w/2+24,oy+142,ox+w-24,oy+142],fill=INK,width=1)
    center(d,ox+3*w/4,oy+148,'12',font(30,True),BLUE); center(d,ox+3*w/4,oy+188,'MASSIMI',font(13,True))
    d.line([ox+40,oy+222,ox+w-40,oy+222],fill=GRAY,width=2)
    button(d,ox+50,oy+246,(w-116)//2,'Danni'); button(d,ox+66+(w-116)//2,oy+246,(w-116)//2,'Cura',False)
def rep_priv(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+30,'PRIVILEGI DI CLASSE',font(20,True))
    d.line([ox+36,y+8,ox+w-36,y+8],fill=INK,width=2)
    d.line([ox+w/2,y+16,ox+w/2,oy+210],fill=GRAY,width=2)
    for i,t in enumerate(['Nemico prescelto: Marchio','del Cacciatore sempre','preparato.','Esploratore esperto:']):
        center(d,ox+w/4,y+24+i*24,t,font(16),BLUE)
    for i,t in enumerate(['Maestria nelle armi:','Rallentamento (arco lungo),','Vessazione (spada corta).']):
        center(d,ox+3*w/4,y+24+i*24,t,font(16),BLUE)
    d.line([ox+40,oy+226,ox+w-40,oy+226],fill=GRAY,width=2)
    button(d,ox+80,oy+250,w-160,'Salva sulla scheda')
def rep_slot(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+28,'SLOT INCANTESIMO',font(19,True))
    d.text((ox+44,oy+104),'Livello 1',font=font(22),fill=INK,anchor='lm')
    center(d,ox+w/2-10,oy+70,'TOTALI',font(12,True)); center(d,ox+w/2-10,oy+90,'2',font(34,True),BLUE)
    d.line([ox+w/2-40,oy+132,ox+w/2+20,oy+132],fill=GRAY,width=2)
    center(d,ox+w-92,oy+70,'SPESI',font(12,True))
    for i in range(4):
        cx=ox+w-140+i*32; cy=oy+108
        d.polygon([(cx,cy-11),(cx+11,cy),(cx,cy+11),(cx-11,cy)],fill=RED if i<1 else PAPER,outline=INK,width=2)
    d.line([ox+40,oy+146,ox+w-40,oy+146],fill=GRAY,width=2)
    button(d,ox+60,oy+170,w-120,'Usa uno slot')
def rep_inc(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+28,'TRUCCHETTI & INCANTESIMI PREPARATI',font(17,True))
    cols=[('Livello',.09),('Nome',.30),('Tempo',.13),('Gittata',.13),('C R M',.16),('Note',.19)]
    x=ox+30; vals=['1','Marchio del Cacciatore','az. bonus','27 m','◆C ◆R ◆M','—']
    for (t,fr),v in zip(cols,vals):
        cw=(w-60)*fr; d.text((x+4,y+14),t,font=font(12),fill=GRAY)
        d.line([x,y+36,x+cw,y+36],fill=LGRAY,width=1)
        d.text((x+cw/2,y+58),v,font=font(15 if len(v)>14 else 17,True),fill=BLUE,anchor='mm')
        d.line([x,y+82,x+cw,y+82],fill=GRAY,width=2); x+=cw
    button(d,ox+60,y+112,190,'Lancia con slot'); button(d,ox+266,y+112,170,'Sostituisci',False)
    center(d,ox+w/2,y+176,'Concentrazione, 1 ora. +1d6 danni',font(16))
    center(d,ox+w/2,y+200,'a ogni colpo sul bersaglio marchiato.',font(16))
def rep_monete(d,ox,oy,w,h):
    y=center(d,ox+w/2,oy+42,'MONETE',font(13,True)); y=center(d,ox+w/2,y,'MO',font(20,True))
    y=center(d,ox+w/2,y+4,'14',font(64,True),BLUE)
    d.line([ox+56,y+16,ox+w-56,y+16],fill=GRAY,width=2)
    button(d,ox+70,y+36,w-140,'MO  −  15  +',False)
    center(d,ox+w/2,y+100,'1 MO = 10 MA = 100 MR',font(16))

REPS=[('ca','scudo',400,470,rep_ca,1),('livello','livello',400,520,rep_livello,1),
 ('caratteristica-1','caratteristica',460,470,rep_car,1),('abilita-Furtività','riga-abilita',460,360,rep_abilita,1),
 ('pf','pf',560,400,rep_pf,1),('privilegi','riquadro-doppio',620,420,rep_priv,1),
 ('slot-1','slot',460,340,rep_slot,2),('incantesimo-1','riga-incantesimo',620,420,rep_inc,2),
 ('monete-3','moneta',400,470,rep_monete,2)]
hot={h['id']:h for h in json.load(open(BASE+'web/hotspots.json'))}
panels={}
for hid,fam,w,h,fn,pg in REPS:
    img=panel(fam,w,h,fn); img.save(OUT+'anteprima-finestrella-'+hid.replace('à','a')+'.png')
    panels[hid]=img
# contact sheet: casella originaria (ritaglio reale con valori blu) | finestrella
rows=[]
for hid,fam,w,h,fn,pg in REPS:
    src=Image.open(BASE+f'screenshots/anteprima-pagina{pg}.jpg').convert('RGB')
    W,H=src.size; hb=hot[hid]; pad=14
    box=(max(0,(hb['x']-pad)/1000*W),max(0,(hb['y']-pad)/1000*H),
         min(W,(hb['x']+hb['w']+pad)/1000*W),min(H,(hb['y']+hb['h']+pad)/1000*H))
    crop=src.crop([int(v) for v in box])
    crop.thumbnail((430,430))
    fin=panels[hid].copy(); fin.thumbnail((430,430))
    row=Image.new('RGB',(920,470),(240,240,240)); d=ImageDraw.Draw(row)
    d.text((16,10),hid+' — casella originaria',font=font(17,True),fill=INK)
    d.text((476,10),'finestrella zoomata (anteprima locale)',font=font(17,True),fill=INK)
    row.paste(crop,(16,44)); row.paste(fin,(476,44)); rows.append(row)
sheet=Image.new('RGB',(920,470*len(rows)),(255,255,255))
for i,r in enumerate(rows): sheet.paste(r,(0,i*470))
sheet.save(OUT+'contact-sheet-casella-finestrella.png')
sheet.resize((667,int(667*sheet.height/sheet.width))).save(OUT+'contact-sheet-casella-finestrella-667.jpg',quality=88)
print('contact sheet',sheet.size,'panels',len(panels))
