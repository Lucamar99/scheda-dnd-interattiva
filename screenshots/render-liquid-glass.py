#!/usr/bin/env python3
"""Render dichiarati liquid glass 2026-12-22 (Chromium locale bloccato
dalla policy WebGL): riproducono layout/colori/stati reali del CSS,
non sono catture browser. La scheda è l'immagine reale pagina1."""
import pathlib, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ROOT=pathlib.Path(__file__).parent
OUT=ROOT/'liquid-glass-2026-12-22'; OUT.mkdir(exist_ok=True)
SANS='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
SANSB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(size,bold=False): return ImageFont.truetype(SANSB if bold else SANS,size)
def bg(w,h):
    img=Image.new('RGB',(w,h),(221,211,189)); px=img.load()
    blobs=[(.08,-.06,.30,(96,140,255)),(.96,.02,.22,(255,128,112)),(.5,1.12,.34,(255,214,150))]
    for y in range(h):
        for x in range(w):
            r,g,b=238-(y/h)*28,231-(y/h)*28,215-(y/h)*34
            for bx,by,a,c in blobs:
                d=math.hypot((x/w-bx)*1.4,(y/h-by)*1.4)
                k=max(0,1-d/.75)**2*a
                r=r*(1-k)+c[0]*k; g=g*(1-k)+c[1]*k; b=b*(1-k)+c[2]*k
            px[x,y]=(int(r),int(g),int(b))
    return img
def sheet(img,box):
    x,y,w,h=box; src=Image.open(ROOT.parent/'web'/'pagina1.jpg').convert('RGB')
    src.thumbnail((w,h)); sx=x+(w-src.width)//2; sy=y+(h-src.height)//2
    sh=Image.new('RGBA',img.size,(0,0,0,0)); d=ImageDraw.Draw(sh)
    d.rounded_rectangle([sx+4,sy+10,sx+src.width+4,sy+src.height+10],8,fill=(43,38,32,90))
    img.paste(Image.alpha_composite(img.convert('RGBA'),sh.filter(ImageFilter.GaussianBlur(10))).convert('RGB'),(0,0))
    img.paste(src,(sx,sy)); return sx,sy,src.width,src.height
def glass(img,box,radius=999):
    x,y,w,h=box; radius=min(radius,h//2,w//2)
    layer=Image.new('RGBA',img.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    d.rounded_rectangle([x+2,y+8,x+w+2,y+h+8],radius,fill=(35,42,64,72))
    img.paste(Image.alpha_composite(img.convert('RGBA'),layer.filter(ImageFilter.GaussianBlur(9))).convert('RGB'),(0,0))
    layer=Image.new('RGBA',img.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    d.rounded_rectangle([x,y,x+w,y+h],radius,fill=(255,255,255,150),outline=(255,255,255,205),width=2)
    d.rounded_rectangle([x+3,y+3,x+w-3,y+h//2],radius,fill=(255,255,255,72))
    img.paste(Image.alpha_composite(img.convert('RGBA'),layer).convert('RGB'),(0,0))
    return ImageDraw.Draw(img,'RGBA')
def text_c(d,cx,cy,s,size,fill,bold=False):
    f=F(size,bold); tw=d.textlength(s,font=f); d.text((cx-tw/2,cy-size/2-1),s,font=f,fill=fill)
def icon(d,kind,cx,cy,s,color,width=3):
    r=s/2
    if kind=='menu':
        for dy in (-.28,0,.28): d.line([cx-r,cy+dy*s,cx+r,cy+dy*s],fill=color,width=width)
    elif kind=='pen':
        d.line([cx-r*.7,cy+r*.7,cx+r*.55,cy-r*.55],fill=color,width=width)
        d.line([cx+r*.25,cy-r*.85,cx+r*.85,cy-r*.25],fill=color,width=width)
        d.polygon([(cx-r*.85,cy+r*.85),(cx-r*.35,cy+r*.75),(cx-r*.75,cy+r*.35)],outline=color,width=width)
    elif kind=='eraser':
        d.rounded_rectangle([cx-r*.85,cy-r*.45,cx+r*.65,cy+r*.55],7,outline=color,width=width)
        d.line([cx-r*.2,cy+r*.85,cx+r*.9,cy+r*.85],fill=color,width=width)
    elif kind=='search':
        d.ellipse([cx-r*.75,cy-r*.75,cx+r*.35,cy+r*.35],outline=color,width=width)
        d.line([cx+r*.3,cy+r*.3,cx+r*.85,cy+r*.85],fill=color,width=width)
    elif kind=='eye':
        d.arc([cx-r,cy-r*.65,cx+r,cy+r*.65],180,360,fill=color,width=width)
        d.arc([cx-r,cy-r*.65,cx+r,cy+r*.65],0,180,fill=color,width=width)
        d.ellipse([cx-r*.28,cy-r*.28,cx+r*.28,cy+r*.28],outline=color,width=width)
    elif kind=='dice':
        d.rounded_rectangle([cx-r*.85,cy-r*.85,cx+r*.85,cy+r*.85],9,outline=color,width=width)
        for dx,dy in [(-.38,-.38),(.38,-.38),(0,0),(-.38,.38),(.38,.38)]:
            d.ellipse([cx+dx*s-3,cy+dy*s-3,cx+dx*s+3,cy+dy*s+3],fill=color)
    elif kind in ('reset','fullscreen'):
        for sx,sy in [(-1,-1),(1,-1),(-1,1),(1,1)]:
            d.line([cx+sx*r*.85,cy+sy*r*.35,cx+sx*r*.85,cy+sy*r*.85,cx+sx*r*.35,cy+sy*r*.85],fill=color,width=width)
        if kind=='reset': d.ellipse([cx-4,cy-4,cx+4,cy+4],outline=color,width=width)
def pill(d,box,fill):
    d.rounded_rectangle(box,(box[3]-box[1])//2,fill=fill)
def after(w,h,name,tablet=False):
    img=bg(w,h); top=18; dock_h=64
    reserve_b=0 if tablet else 86; reserve_r=88 if tablet else 0
    sx,sy,sw,sh=sheet(img,(8,86,w-16-reserve_r,h-96-reserve_b))
    # valore blu + cursore inserimento (stato reale Penna attiva)
    d=ImageDraw.Draw(img,'RGBA')
    name_y=sy+sh*.035; text_c(d,sx+sw*.31,name_y,'Mira Valombra',max(17,int(sw*.026)),(30,58,138),True)
    cx=sx+sw*.205; d.line([cx,name_y-15,cx,name_y+15],fill=(30,58,138),width=3)
    # capsule superiori
    left_w=300 if tablet else 168; right_w=330 if tablet else 168
    d=glass(img,(12,top,left_w,60)); d=glass(img,(w-12-right_w-reserve_r,top,right_w,60))
    ink=(23,32,51); icon(d,'menu',42,top+30,28,ink)
    if tablet:
        pill(d,(70,top+7,178,top+53),(23,32,51)); text_c(d,124,top+30,'Pagina 1',20,(255,255,255),True)
        text_c(d,238,top+30,'Pagina 2',20,ink,True)
        rx=w-12-right_w-reserve_r
        pill(d,(rx+8,top+7,rx+132,top+53),(30,58,138)); icon(d,'pen',rx+38,top+30,27,(255,255,255)); text_c(d,rx+88,top+30,'Penna',21,(255,255,255),True)
        icon(d,'eraser',rx+162,top+30,27,ink); text_c(d,rx+216,top+30,'Gomma',21,ink,True)
        icon(d,'fullscreen',rx+292,top+30,27,ink)
    else:
        pill(d,(76,top+7,124,top+53),(23,32,51)); text_c(d,100,top+30,'1',22,(255,255,255),True)
        text_c(d,150,top+30,'2',22,ink,True)
        rx=w-12-right_w
        pill(d,(rx+7,top+7,rx+61,top+53),(30,58,138)); icon(d,'pen',rx+34,top+30,28,(255,255,255))
        icon(d,'eraser',rx+88,top+30,28,ink); icon(d,'fullscreen',rx+140,top+30,28,ink)
    # dock
    if tablet:
        d=glass(img,(w-76,h//2-132,64,264),32)
        for i,k in enumerate(['search','eye','dice','reset']): icon(d,k,w-44,h//2-96+i*64,30,ink)
    else:
        d=glass(img,((w-216)//2,h-76,216,60))
        for i,k in enumerate(['search','eye','dice','reset']): icon(d,k,(w-216)//2+34+i*52,h-46,30,ink)
    # stato
    swid=min(w-28,560); sx0=12 if tablet else (w-swid)//2; d=glass(img,(sx0,h-reserve_b-58,swid,42))
    text_c(d,sx0+swid//2,h-reserve_b-37,'Penna attiva: il testo va dove inizi a scrivere',17 if not tablet else 19,(30,58,138),True)
    img.save(OUT/name); print(name,img.size)
def before(w,h,name,tablet=False):
    img=Image.new('RGB',(w,h),(207,198,174)); d=ImageDraw.Draw(img)
    d.rectangle([0,0,w,64 if tablet else 118],fill=(43,38,32))
    labels=['☰','Pagina 1','Pagina 2','✎ Penna','⌫ Gomma','⌕','Voci','🎲','⤢'] if tablet else ['☰','1','2','✎ Penna','⌫ Gomma','⌕','Voci','🎲','⤢']
    x=10;y=10
    for lab in labels:
        tw=int(d.textlength(lab,font=F(20,lab=='⌫ Gomma')))+28
        if x+tw>w-8: x=10;y+=54
        fill=(253,253,253) if lab=='⌫ Gomma' else (69,59,48)
        col=(30,58,138) if lab=='⌫ Gomma' else (232,226,212)
        if lab=='Pagina 1': fill=(155,34,38);col=(255,255,255)
        d.rounded_rectangle([x,y,x+tw,y+46],23,fill=fill,outline=(110,100,88),width=1)
        text_c(d,x+tw/2,y+23,lab,20,col,lab=='⌫ Gomma'); x+=tw+7
    sheet(img,(8,132 if not tablet else 76,w-16,h-(142 if not tablet else 86)))
    img.save(OUT/name); print(name,img.size)
before(780,1400,'prima-telefono.png')
after(780,1400,'dopo-telefono.png')
before(1280,800,'prima-tablet-landscape.png',True)
after(1280,800,'dopo-tablet-landscape.png',True)
# contact sheet
imgs=[Image.open(OUT/n) for n in ['prima-telefono.png','dopo-telefono.png','prima-tablet-landscape.png','dopo-tablet-landscape.png']]
imgs[0].thumbnail((390,700));imgs[1].thumbnail((390,700));imgs[2].thumbnail((760,475));imgs[3].thumbnail((760,475))
sheet_img=Image.new('RGB',(1580,1280),(245,242,235)); d=ImageDraw.Draw(sheet_img)
for i,(im,label) in enumerate(zip(imgs,['PRIMA telefono','DOPO telefono','PRIMA tablet landscape','DOPO tablet landscape'])):
    x=20+(i%2)*790; y=20+(i//2)*630
    d.text((x,y),label,font=F(24,True),fill=(23,32,51)); sheet_img.paste(im,(x,y+36))
sheet_img.save(OUT/'contact-sheet-prima-dopo.png'); print('contact',sheet_img.size)
