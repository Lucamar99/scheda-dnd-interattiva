from PIL import Image, ImageDraw, ImageFont
W,H=1280,900
img=Image.new('RGB',(W,H),(70,66,60)); d=ImageDraw.Draw(img)
def F(p,s): return ImageFont.truetype(p,s)
sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
ital='/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf'
d.rounded_rectangle([90,60,1190,840],10,fill=(253,253,253),outline=(111,111,111),width=3)
d.text((640,92),'✎ Scrivi a mano',font=F(bold,34),fill=(34,34,34),anchor='ma')
d.text((640,142),'Campo: Nome del personaggio · testo breve',font=F(sans,22),fill=(34,34,34),anchor='ma')
d.text((640,178),'Scrivi direttamente nella casella: il testo viene riconosciuto qui sul dispositivo, senza rete.',
       font=F(bold,20),fill=(30,58,138),anchor='ma')
# casella unica
d.rounded_rectangle([140,225,1140,690],8,outline=(30,58,138),width=4,fill=(253,253,253))
tools=['✎ Penna','Gomma tratto','Annulla tratto','Cancella tutto','Riconosci ora']
x=160
for i,t in enumerate(tools):
    w=180 if i<4 else 170
    d.rounded_rectangle([x,242,x+w,292],6,fill=(30,58,138) if i==0 else (253,253,253),
                        outline=(138,138,138),width=2)
    d.text((x+w/2,254),t,font=F(sans,19),fill=(255,255,255) if i==0 else (34,34,34),anchor='ma')
    x+=w+12
d.rounded_rectangle([160,308,1120,545],5,outline=(138,138,138),width=2,fill=(253,253,253))
for y in range(368,545,59):
    d.line([160,y,1120,y],fill=(201,201,201),width=1)
d.line([196,308,196,545],fill=(155,34,38),width=2)
d.text((250,392),'Otto “Sventola” Zappaterra',font=F(ital,64),fill=(30,58,138))
d.text((640,558),'TESTO RICONOSCIUTO (MODIFICABILE)',font=F(bold,18),fill=(30,58,138),anchor='ma')
d.rounded_rectangle([160,588,1120,668],5,outline=(138,138,138),width=2,fill=(253,253,253))
d.text((640,606),'Otto “Sventola” Zappaterra',font=F(sans,36),fill=(30,58,138),anchor='ma')
for (x0,label,primary) in [(330,'Aggiungi al campo',True),(610,'Sostituisci il campo',False),(905,'Annulla',False)]:
    w=260 if primary else (280 if 'Sostituisci' in label else 150)
    d.rounded_rectangle([x0,715,x0+w,772],6,fill=(30,58,138) if primary else (253,253,253),
                        outline=(138,138,138),width=2)
    d.text((x0+w/2,730),label,font=F(bold,21),fill=(255,255,255) if primary else (34,34,34),anchor='ma')
img.save('/home/hatch/workspace/goals/scheda-d-d-interattiva/files/penna-casella-locale.png')
print('saved')
