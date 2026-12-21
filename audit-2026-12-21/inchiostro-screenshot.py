#!/usr/bin/env python3
"""Misura bbox inchiostro blu/rosso negli screenshot anteprima e lo
confronta con l'ancora (cx,cy) di labelsFor per il personaggio screenshot.
Screenshot 667x856 = rapporto pagina: la scheda occupa tutto il frame."""
import json, numpy as np
from PIL import Image
from scipy import ndimage

BASE='/home/hatch/workspace/scheda-dnd-interattiva'
labels=json.load(open(f'{BASE}/audit-2026-12-21/etichette.json'))

for pg,key in [(1,'shot1'),(2,'shot2')]:
    im=np.asarray(Image.open(f'{BASE}/screenshots/anteprima-pagina{pg}.png').convert('RGB')).astype(int)
    H,W,_=im.shape
    R,G,B=im[:,:,0],im[:,:,1],im[:,:,2]
    blue=(B>90)&(B-R>45)&(B-G>25)
    red=(R>90)&(R-G>45)&(R-B>35)
    print(f"\n=== PAGINA {pg} {W}x{H} blue={blue.sum()} red={red.sum()}")
    print(f"{'testo':34s} {'ancora':>13s} {'ink_cx':>7s} {'ink_cy':>7s} {'dx':>6s} {'dy':>6s} {'ink_w':>6s} {'ink_h':>6s} size cls")
    for l in labels[key]:
        # finestra attorno all'ancora: meta' w/h + margine, min 22x16 unita'
        hw=max(l['w']/2,22); hh=max(l['h']/2,14)
        x0=int((l['cx']-hw)/1000*W); x1=int((l['cx']+hw)/1000*W)
        y0=int((l['cy']-hh)/1000*H); y1=int((l['cy']+hh)/1000*H)
        x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W),min(y1,H)
        mask=(red if ('red' in l['cls'] or 'mark' in l['cls']) else blue)[y0:y1,x0:x1]
        # tieni solo la componente piu' vicina all'ancora (evita vicini)
        lab,n=ndimage.label(mask,structure=np.ones((3,3)))
        if n==0:
            print(f"{l['text'][:34]:34s} {l['cx']:6.1f},{l['cy']:6.1f}  NESSUN INCHIOSTRO")
            continue
        ax,ay=l['cx']/1000*W-x0, l['cy']/1000*H-y0
        best=None
        for i,sl in enumerate(ndimage.find_objects(lab),1):
            ys,xs=sl; area=int((lab[sl]==i).sum())
            if area<2: continue
            cx=(xs.start+xs.stop-1)/2; cy=(ys.start+ys.stop-1)/2
            d=((cx-ax)/max(hw,1))**2+((cy-ay)/max(hh,1))**2
            # bonus punti per area (testo multi-lettera = piu' componenti):
            score=d-0.02*np.log(area)
            if best is None or score<best[0]: best=(score,i,sl)
        # unisci componenti il cui centro e' vicino alla migliore (stessa riga)
        _,bi,bsl=best
        bys,bxs=bsl; bcx=(bxs.start+bxs.stop-1)/2; bcy=(bys.start+bys.stop-1)/2
        pts=[]
        for i,sl in enumerate(ndimage.find_objects(lab),1):
            ys,xs=sl
            if int((lab[sl]==i).sum())<2: continue
            cx=(xs.start+xs.stop-1)/2; cy=(ys.start+ys.stop-1)/2
            if abs(cy-bcy)<0.6*hh/1000*H+6 and abs(cx-bcx)<hw/1000*W:
                yy,xx=np.where(lab[sl]==i)
                pts.append(np.column_stack([xx+xs.start,yy+ys.start]))
        if not pts: continue
        p=np.vstack(pts)
        ix0,ix1=p[:,0].min()+x0,p[:,0].max()+x0
        iy0,iy1=p[:,1].min()+y0,p[:,1].max()+y0
        icx=(ix0+ix1)/2/W*1000; icy=(iy0+iy1)/2/H*1000
        iw=(ix1-ix0)/W*1000; ih=(iy1-iy0)/H*1000
        print(f"{l['text'][:34]:34s} {l['cx']:6.1f},{l['cy']:6.1f} {icx:7.1f} {icy:7.1f} "
              f"{icx-l['cx']:+6.1f} {icy-l['cy']:+6.1f} {iw:6.1f} {ih:6.1f} {l['size']} {l['cls']}")
