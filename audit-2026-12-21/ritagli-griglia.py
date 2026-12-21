#!/usr/bin/env python3
"""Ritagli ingranditi con griglia 10 unita', ancore attuali (croce rossa +
box) e screenshot a confronto. Output in ritagli/."""
import json
from PIL import Image, ImageDraw, ImageFont

BASE='/home/hatch/workspace/scheda-dnd-interattiva'
OUT=f'{BASE}/audit-2026-12-21/ritagli'
labels=json.load(open(f'{BASE}/audit-2026-12-21/etichette.json'))
try: font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
except: font=ImageFont.load_default()
try: fonts=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
except: fonts=font

CROPS=[
 ('01-testata-p1',1,0,0,1000,120),
 ('02-bonus-iniziativa-p1',1,0,130,1000,240),
 ('03-forza-intelligenza-p1',1,0,130,365,395),
 ('04-destrezza-saggezza-p1',1,0,390,365,590),
 ('05-costituzione-carisma-ispirazione-p1',1,0,580,365,800),
 ('06-armi-p1',1,360,205,1000,420),
 ('07-addestramento-p1',1,0,795,365,1000),
 ('08-privilegi-tratti-talenti-p1',1,360,420,1000,1000),
 ('09-incantatore-slot-p2',2,0,0,670,180),
 ('10-aspettostoria-p2',2,665,0,1000,500),
 ('11-incantesimi-testa-p2',2,0,175,670,430),
 ('12-lingue-equipaggiamento-p2',2,665,405,1000,860),
 ('13-sintonia-monete-p2',2,665,740,1000,985),
 ('14-incantesimi-coda-p2',2,0,820,670,1000),
]
for name,pg,x0,y0,x1,y1 in CROPS:
    src=Image.open(f'{BASE}/web/pagina{pg}.jpg').convert('RGB')
    W,H=src.size
    box=(int(x0/1000*W),int(y0/1000*H),int(x1/1000*W),int(y1/1000*H))
    crop=src.crop(box)
    scale=max(1,round(1500/crop.width))
    if crop.width*scale>2200: scale=1
    img=crop.resize((crop.width*scale,crop.height*scale),Image.LANCZOS)
    d=ImageDraw.Draw(img,'RGBA')
    def X(v): return (v-x0)/1000*W*scale
    def Y(v): return (v-y0)/1000*H*scale
    for gx in range(int(x0//10*10),int(x1)+1,10):
        major=gx%50==0
        d.line([(X(gx),0),(X(gx),img.height)],fill=(0,120,255,110 if major else 45),width=2 if major else 1)
        if major: d.text((X(gx)+3,3),str(gx),fill=(0,60,200),font=fonts)
    for gy in range(int(y0//10*10),int(y1)+1,10):
        major=gy%50==0
        d.line([(0,Y(gy)),(img.width,Y(gy))],fill=(0,120,255,110 if major else 45),width=2 if major else 1)
        if major: d.text((3,Y(gy)+3),str(gy),fill=(0,60,200),font=fonts)
    for l in labels[f'shot{pg}']+labels[f'full{pg}']:
        if not (x0-20<=l['cx']<=x1+20 and y0-20<=l['cy']<=y1+20): continue
        if 'block' in l['cls']:
            d.rectangle([X(l['cx']-l['w']/2),Y(l['cy']-l['h']/2),X(l['cx']+l['w']/2),Y(l['cy']+l['h']/2)],
                        outline=(255,0,0,200),width=3)
            d.text((X(l['cx']-l['w']/2)+4,Y(l['cy']-l['h']/2)+4),'BLOCK '+l['text'][:18],fill=(200,0,0),font=fonts)
        else:
            cx,cy=X(l['cx']),Y(l['cy'])
            d.rectangle([X(l['cx']-l['w']/2),Y(l['cy']-l['h']/2),X(l['cx']+l['w']/2),Y(l['cy']+l['h']/2)],
                        outline=(255,0,0,130),width=2)
            d.line([(cx-14,cy),(cx+14,cy)],fill=(255,0,0),width=3)
            d.line([(cx,cy-14),(cx,cy+14)],fill=(255,0,0),width=3)
    img.save(f'{OUT}/{name}.png')
    print(name,img.size,'scale',scale)
