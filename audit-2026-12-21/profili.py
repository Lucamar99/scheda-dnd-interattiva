#!/usr/bin/env python3
"""Profili: estremi inchiostro lungo righe/colonne campione."""
import numpy as np
from PIL import Image
BASE='/home/hatch/workspace/scheda-dnd-interattiva'
def load(pg,thr=200):
    im=Image.open(f'{BASE}/web/pagina{pg}.jpg').convert('L')
    return np.asarray(im)<thr, im.size
def row_runs(pg,y,x0,x1,thr=200):
    m,(W,H)=load(pg,thr); r=m[int(y/1000*H), int(x0/1000*W):int(x1/1000*W)]
    out=[];s=None
    for i,v in enumerate(r):
        if v and s is None:s=i
        if s is not None and (not v or i==len(r)-1):
            e=i-1 if not v else i
            out.append((round((x0/1000*W+s)/W*1000,1),round((x0/1000*W+e)/W*1000,1)))
            s=None
    print(f'p{pg} riga y={y} x{x0}-{x1}: {out}')
def col_runs(pg,x,y0,y1,thr=200):
    m,(W,H)=load(pg,thr); c=m[int(y0/1000*H):int(y1/1000*H), int(x/1000*W)]
    out=[];s=None
    for i,v in enumerate(c):
        if v and s is None:s=i
        if s is not None and (not v or i==len(c)-1):
            e=i-1 if not v else i
            out.append((round((y0/1000*H+s)/H*1000,1),round((y0/1000*H+e)/H*1000,1)))
            s=None
    print(f'p{pg} col x={x} y{y0}-{y1}: {out}')

print('--- rombi morte (y centri ~61/89)')
row_runs(1,61,885,990); row_runs(1,89,885,990)
print('--- rombi slot righe y~117/135/153')
for y in (117,135,153): row_runs(2,y,240,660)
print('--- cerchi caratteristiche: riga per centro presunto, colonna')
for name,y,x in [('Forza',289,92),('Destrezza',446,92),('Costituzione',634,92),
                 ('Intelligenza',189,255),('Saggezza',410,255),('Carisma',630,255)]:
    print(name); row_runs(1,y,10,360); col_runs(1,x,y-45,y+45)
print('--- trapezi punteggio riga')
for name,y in [('Forza',288),('Destrezza',445),('Costituzione',633),
               ('Intelligenza',190),('Saggezza',411),('Carisma',631)]:
    print(name); row_runs(1,y,100,360)
print('--- lineette bonus abilita (sotto il bonus)')
for y in (347,372): row_runs(1,y,20,180,215)
for y in (247,272): row_runs(1,y,195,360,215)
print('--- etichette testata: righe testo')
for y in (33,61,89): row_runs(1,y,20,430,170)
print('--- livello cerchio')
row_runs(1,61,400,520); col_runs(1,458,5,115)
print('--- ispirazione stella')
row_runs(1,764,60,130,170); col_runs(1,95,745,785,170)
print('--- totali slot lineette')
for y in (121,139,157): row_runs(2,y,240,660,215)
