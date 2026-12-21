#!/usr/bin/env python3
"""Overlay pagina intera: croci rosse = ancore attuali, verdi = centri
misurati raccomandati (da tabella-audit.csv, voci principali)."""
import csv
from PIL import Image, ImageDraw
BASE='/home/hatch/workspace/scheda-dnd-interattiva'
rows=list(csv.DictReader(open(f'{BASE}/audit-2026-12-21/tabella-audit.csv')))
for pg in (1,2):
    im=Image.open(f'{BASE}/web/pagina{pg}.jpg').convert('RGB')
    W,H=im.size; d=ImageDraw.Draw(im)
    for r in rows:
        if int(r['pagina'])!=pg: continue
        cx,cy=float(r['cx'])/1000*W,float(r['cy'])/1000*H
        mx,my=float(r['rec_cx'])/1000*W,float(r['rec_cy'])/1000*H
        d.line([(cx-9,cy),(cx+9,cy)],fill=(255,0,0),width=3)
        d.line([(cx,cy-9),(cx,cy+9)],fill=(255,0,0),width=3)
        d.ellipse([mx-7,my-7,mx+7,my+7],outline=(0,160,0),width=3)
        if abs(float(r['dx']))>3 or abs(float(r['dy']))>3:
            d.line([(cx,cy),(mx,my)],fill=(255,140,0),width=2)
    im.save(f'{BASE}/audit-2026-12-21/ritagli/00-overlay-pagina{pg}-prima-dopo.png')
    print(pg,im.size)
