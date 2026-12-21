#!/usr/bin/env python3
"""Anteprime render dichiarate della modalita' S Pen (2026-12-21).
Chromium locale e' bloccato dalla policy WebGL Hatch, quindi queste
non sono catture browser: riproducono layout/colori/testi reali del
CSS/JS per la verifica visiva, come le anteprime dei cicli 1-6."""
import pathlib, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).parent
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANSB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SERIFI = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"
INK, BLUE, RED, GREY = "#222222", "#1e3a8a", "#9b2226", "#555555"
PAPER, BORDER = "#fdfdfd", "#6f6f6f"

def font(path, size): return ImageFont.truetype(path, size)
def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if draw.textlength(trial, font=f) <= width: cur = trial
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines
def para(draw, x, y, text, f, width, fill=INK, lh=None, center=False):
    lh = lh or int(f.size * 1.45)
    for line in wrap(draw, text, f, width):
        tx = x + (width - draw.textlength(line, font=f)) / 2 if center else x
        draw.text((tx, y), line, font=f, fill=fill); y += lh
    return y
def button(draw, x, y, w, h, text, primary=False, size=21):
    draw.rounded_rectangle([x, y, x+w, y+h], 6,
        fill=BLUE if primary else PAPER, outline=BLUE if primary else "#8a8a8a", width=2)
    f = font(SANS, size)
    tw = draw.textlength(text, font=f)
    draw.text((x+(w-tw)/2, y+(h-size)/2-2), text, font=f,
              fill="#ffffff" if primary else INK)
def canvas(draw, x, y, w, h, handwriting):
    draw.rectangle([x, y, x+w, y+h], fill=PAPER, outline="#8a8a8a", width=2)
    line_h = 64
    yy = y + line_h
    while yy < y + h:
        draw.line([x, yy, x+w, yy], fill="#c9c9c9", width=1)
        draw.line([x, yy-line_h*0.62, x+w, yy-line_h*0.62], fill="#e3e3e3", width=1)
        yy += line_h
    draw.line([x+28, y, x+28, y+h], fill="#c98a8d", width=2)
    f = font(SERIFI, 74)
    draw.text((x+70, y+line_h-66), handwriting, font=f, fill=BLUE)
    # tratto di sottolineatura a pressione variabile (segmenti)
    import math
    for i in range(90):
        px = x+76+i*5.2; py = y+line_h+16+math.sin(i/9)*3
        draw.ellipse([px, py, px+3+i%4, py+3+i%4], fill=BLUE)

def tablet(engine_text, handwriting, transcript, alternatives, samsung, out):
    W, H = 1280, 960
    img = Image.new("RGB", (W, H), "#8f8878"); d = ImageDraw.Draw(img)
    # foglio scheda attenuato sullo sfondo
    sheet = Image.open(ROOT.parent/"web"/"pagina2.jpg").convert("RGB")
    sheet.thumbnail((760, 980)); img.paste(sheet, (260, -60))
    d = ImageDraw.Draw(img, "RGBA"); d.rectangle([0,0,W,H], fill=(38,38,38,115))
    x, y, w, h = 90, 26, 1100, 908
    d.rounded_rectangle([x,y,x+w,y+h], 8, fill=PAPER, outline=BORDER, width=3)
    d.ellipse([x+w-66, y+14, x+w-18, y+62], outline="#8a8a8a", width=2)
    d.text((x+w-52, y+24), "✕", font=font(SANS,24), fill="#333333")
    title = "✎ Scrivi a mano"; f = font(SANSB, 32)
    d.text((x+(w-d.textlength(title,font=f))/2, y+18), title, font=f, fill=INK)
    yy = y+64
    yy = para(d, x+30, yy, "Campo: Cerca incantesimo · ricerca", font(SANS,21), w-60, center=True)
    yy = para(d, x+30, yy+4, engine_text, font(SANSB,20), w-60, fill=BLUE, center=True)
    yy = para(d, x+30, yy+2,
        "Scrivi grande sulle righe, come sulla scheda. La penna ha priorità: dopo il primo "
        "tratto S Pen, palmo e dito vengono ignorati; senza penna puoi scrivere col dito o col mouse.",
        font(SANS,19), w-60)
    yy += 8
    tools = [("✎ Penna",True),("Gomma tratto",False),("Annulla tratto",False),
             ("Cancella tutto",False),("Riconosci ora",False)]
    tx = x+30; tw = (w-60-32)//5
    for label, primary in tools:
        button(d, tx, yy, tw, 52, label, primary, 20); tx += tw+8
    yy += 64
    canvas(d, x+30, yy, w-60, 250, handwriting); yy += 262
    d.text((x+30, yy), "TESTO RICONOSCIUTO / TRASCRIZIONE (MODIFICABILE)",
           font=font(SANSB,16), fill="#333333"); yy += 26
    d.rounded_rectangle([x+30,yy,x+w-30,yy+54],6,fill=PAPER,outline="#8a8a8a",width=2)
    d.text((x+46, yy+12), transcript, font=font(SANS,24), fill=INK); yy += 66
    if alternatives:
        tx = x+30
        for alt in alternatives:
            bw = int(d.textlength(alt, font=font(SANS,20)))+44
            button(d, tx, yy, bw, 50, alt, False, 20); tx += bw+10
        yy += 62
    bw = 330
    button(d, x+(w-bw*2-16)//2, yy, bw, 56, "Inserisci nel campo", True, 22)
    button(d, x+(w-bw*2-16)//2+bw+16, yy, bw, 56, "Annulla", False, 22)
    yy += 70
    if samsung:
        d.line([x+30,yy,x+w-30,yy], fill=BORDER, width=2); yy += 8
        yy = para(d, x+30, yy, "Tablet Samsung con S Pen", font(SANSB,22), w-60, center=True)
        yy = para(d, x+30, yy,
            "Impostazioni → Funzionalità avanzate → S Pen → S Pen to text, oppure tastiera "
            "Samsung → Scrittura a mano; lingua Italiano. Poi scrivi nel campo originale.",
            font(SANS,19), w-60)
        button(d, x+(w-560)//2, yy+4, 560, 54,
               "Usa S Pen to text / tastiera Samsung", False, 21)
    img.save(ROOT/out); print(out, img.size)

tablet("Riconoscimento nel browser disponibile (italiano it-IT, sul dispositivo): "
       "scrivi e controlla il testo prima di confermare.",
       "Cura Ferite", "Cura Ferite", ["Cura ferite", "Cura Ferita"], False,
       "spen-tablet-modalita.png")
tablet("Riconoscimento nel browser non disponibile su questo browser: usa S Pen to text / "
       "tastiera Samsung, oppure trascrivi qui sotto. Nessun OCR viene simulato.",
       "Furtività", "Furtività  (trascrizione manuale)", [], True,
       "spen-fallback-samsung.png")

# Telefono 360px (render x2): pulsante solo icona, layout invariato
W,H = 720, 1100
img = Image.new("RGB",(W,H),"#cfc6ae"); d = ImageDraw.Draw(img)
d.rectangle([0,0,W,96], fill="#2b2620")
d.text((28,28),"☰   1   2",font=font(SANS,34),fill="#e8e2d4")
d.text((470,28),"⌕  Voci  🎲",font=font(SANS,30),fill="#e8e2d4")
x,y,w,h = 24,150,672,760
d.rounded_rectangle([x,y,x+w,y+h],8,fill=PAPER,outline=BORDER,width=3)
yy = para(d,x+30,y+28,"NOME DEL PERSONAGGIO",font(SANSB,26),w-60,center=True)
yy = para(d,x+30,yy+6,"Mira Valombra",font(SANSB,44),w-60,fill=BLUE,center=True)
d.line([x+30,yy+8,x+w-30,yy+8],fill=BORDER,width=2); yy+=34
yy = para(d,x+30,yy,"Il nome con cui il personaggio è conosciuto al tavolo e nel mondo di gioco.",
          font(SANS,26),w-60)
d.text((x+30,yy+10),"NOME DEL PERSONAGGIO",font=font(SANSB,20),fill="#333333"); yy+=48
d.rounded_rectangle([x+30,yy,x+w-30,yy+76],6,fill=PAPER,outline="#8a8a8a",width=2)
d.text((x+48,yy+20),"Mira Valombra",font=font(SANS,30),fill=INK); yy+=92
# pulsante penna solo icona, allineato a destra
button(d,x+w-126,yy,96,76,"✎",False,36); yy+=96
button(d,x+170,yy,332,76,"Salva sulla scheda",True,28)
yy = para(d,x+30,yy+110,"Sul telefono il pulsante è solo ✎ (48px): "
          "la finestrella e il centraggio restano invariati.",
          font(SANS,24),w-60,fill=GREY,center=True)
img.save(ROOT/"spen-telefono-pulsante.png"); print("spen-telefono-pulsante.png",img.size)

# Nuovo percorso primario tablet (2026-12-21, dopo screenshot Luca):
# campo nativo grande focalizzato, canvas solo secondario chiuso.
def native_tablet(out):
    W,H=1280,800
    img=Image.new("RGB",(W,H),"#8f8878"); d=ImageDraw.Draw(img)
    sheet=Image.open(ROOT.parent/"web"/"pagina1.jpg").convert("RGB")
    sheet.thumbnail((760,980)); img.paste(sheet,(260,-60))
    d=ImageDraw.Draw(img,"RGBA"); d.rectangle([0,0,W,H],fill=(38,38,38,115))
    x,y,w,h=90,26,1100,748
    d.rounded_rectangle([x,y,x+w,y+h],8,fill=PAPER,outline=BORDER,width=3)
    d.ellipse([x+w-66,y+14,x+w-18,y+62],outline="#8a8a8a",width=2)
    d.text((x+w-52,y+24),"✕",font=font(SANS,24),fill="#333333")
    title="✎ Scrivi a mano"; f=font(SANSB,32)
    d.text((x+(w-d.textlength(title,font=f))/2,y+18),title,font=f,fill=INK)
    yy=y+64
    yy=para(d,x+30,yy,"Campo: Nome del personaggio · testo breve",font(SANS,21),w-60,center=True)
    yy=para(d,x+30,yy+4,"Scrivi direttamente nel riquadro grande con la S Pen: "
            "Samsung converte la grafia in testo leggibile.",font(SANSB,21),w-60,fill=BLUE,center=True)
    yy=para(d,x+30,yy+4,"1. Scrivi dentro i bordi del riquadro. 2. Controlla il testo. "
            "3. Conferma. Se compare la tastiera, puoi usare il pannello Grafia. "
            "Non scrivere sul foglio inchiostro in basso: non riconosce da solo.",
            font(SANS,19),w-60)
    yy+=10
    yy=para(d,x+30,yy,"Scrivi qui con la S Pen",font(SANSB,24),w-60,fill=BLUE,center=True)
    yy+=6
    d.rounded_rectangle([x+30,yy,x+w-30,yy+150],8,fill=PAPER,outline=BLUE,width=4)
    d.text((x+58,yy+48),'Otto “Sventola” Zappaterra',font=font(SANS,42),fill=BLUE)
    yy+=170
    bw=330
    button(d,x+(w-bw*3-32)//2,yy,bw,58,"Aggiungi al campo",True,22)
    button(d,x+(w-bw*3-32)//2+bw+16,yy,bw,58,"Sostituisci il campo",False,22)
    button(d,x+(w-bw*3-32)//2+2*(bw+16),yy,bw,58,"Annulla",False,22)
    yy+=82
    d.line([x+30,yy,x+w-30,yy],fill=BORDER,width=2); yy+=12
    d.text((x+30,yy),"›  Se non si converte: attivazione Samsung (una volta sola)",
           font=font(SANSB,21),fill=BLUE); yy+=48
    d.line([x+30,yy,x+w-30,yy],fill=BORDER,width=2); yy+=12
    d.text((x+30,yy),"›  Foglio inchiostro (solo riferimento, non riconosce da solo)",
           font=font(SANSB,21),fill=BLUE)
    img.save(ROOT/out); print(out,img.size)

native_tablet("spen-tablet-nativo.png")
