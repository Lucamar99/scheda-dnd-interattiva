import json, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont
base='/home/hatch/workspace/scheda-dnd-interattiva/'
data=json.loads(subprocess.check_output(['node',base+'audit-2026-12-21/estrai-etichette.js']))
# valori lunghi: modifica etichette demo con testi estremi via sostituzione mirata
def font(sz,bold=False):
    p='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
    return ImageFont.truetype(p,max(8,int(sz)))
def render(labels,page,out):
    img=Image.open(base+f'web/pagina{page}.jpg').convert('RGB')
    W,H=img.size; d=ImageDraw.Draw(img)
    for l in labels:
        cx,cy=l['cx']/1000*W,l['cy']/1000*H
        w,h=l['w']/1000*W,l['h']/1000*H
        size=l['size']/1000*W
        cls=l.get('cls','')
        color=(155,34,38) if 'red' in cls else (30,58,138)
        if 'diamond' in cls:
            r=size*0.32; d.polygon([(cx,cy-r),(cx+r,cy),(cx,cy+r),(cx-r,cy)],fill=color); continue
        if 'mark' in cls:
            r=size*0.34; d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=color)
            if 'expertise' in cls: d.ellipse([cx-r*1.7,cy-r*1.7,cx+r*1.7,cy+r*1.7],outline=color,width=3)
            continue
        if 'star' in cls:
            import math
            pts=[]
            for i in range(10):
                ang=-math.pi/2+i*math.pi/5; rad=size*0.55 if i%2==0 else size*0.24
                pts.append((cx+rad*math.cos(ang),cy+rad*math.sin(ang)))
            if 'star-empty' in cls: d.polygon(pts,outline=(138,122,99),width=3)
            else: d.polygon(pts,fill=color)
            continue
        bold='bold' in cls
        if 'block' in cls:
            f=font(size,bold)
            lines=[]
            for para in str(l['text']).split('\n'):
                # wrap by pixel width (cols: half)
                maxw=w*(0.44 if 'cols' in cls else 0.94)
                words=para.split(); cur=''
                for wd in words:
                    t=(cur+' '+wd).strip()
                    if d.textlength(t,font=f)<=maxw or not cur: cur=t
                    else: lines.append(cur); cur=wd
                if cur: lines.append(cur)
            lh=size*1.3
            if 'cols' in cls:
                half=(len(lines)+1)//2
                for ci,col in enumerate([lines[:half],lines[half:]]):
                    ccx=cx-w/4 if ci==0 else cx+w/4
                    y=cy-h/2+4
                    for ln in col:
                        d.text((ccx,y),ln,font=f,fill=color,anchor='ma'); y+=lh
            else:
                y=cy-h/2+4
                for ln in lines:
                    if y>cy+h/2-size: break
                    d.text((cx,y),ln,font=f,fill=color,anchor='ma'); y+=lh
            continue
        # single line fit
        txt=str(l['text'])
        while size>10:
            f=font(size,bold)
            if d.textlength(txt,font=f)<=w*0.98: break
            size*=0.95
        f=font(size,bold)
        d.text((cx,cy),txt,font=f,fill=color,anchor='mm')
    img.save(out,quality=92)
    img.resize((667,856)).save(out.replace('.jpg','-667.jpg'),quality=90)
    print(out,img.size)
render(data['shot1'],1,base+'screenshots/anteprima-pagina1.jpg')
render(data['shot2'],2,base+'screenshots/anteprima-pagina2.jpg')
# ritagli
for name,page,box in [('ritaglio-testata',1,(0,0,1000,230)),('ritaglio-caratteristiche',1,(0,120,380,830)),
                      ('ritaglio-armi',1,(330,200,1000,430)),('ritaglio-slot-incantesimi',2,(0,0,730,430)),
                      ('ritaglio-riquadri-monete',2,(660,0,1000,1000)),('ritaglio-privilegi-tratti-talenti',1,(330,410,1000,1000))]:
    img=Image.open(base+'screenshots/anteprima-pagina%d.jpg'%page)
    W,H=img.size
    crop=img.crop((box[0]/1000*W,box[1]/1000*H,box[2]/1000*W,box[3]/1000*H))
    crop.save(base+f'screenshots/{name}.jpg',quality=92); print(name,crop.size)
render(data['full1'],1,base+'screenshots/anteprima-valori-lunghi-pagina1.jpg')
render(data['full2'],2,base+'screenshots/anteprima-valori-lunghi-pagina2.jpg')
