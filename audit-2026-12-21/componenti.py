#!/usr/bin/env python3
"""Componenti connesse (inchiostro scuro) in una regione normalizzata.
Uso: componenti.py pagina.jpg x0 y0 x1 y1 [thr] [minarea] [maxarea]"""
import numpy as np, sys
from PIL import Image
from scipy import ndimage

path = sys.argv[1]; x0,y0,x1,y1 = map(float, sys.argv[2:6])
thr = int(sys.argv[6]) if len(sys.argv)>6 else 170
minarea = int(sys.argv[7]) if len(sys.argv)>7 else 30
maxarea = int(sys.argv[8]) if len(sys.argv)>8 else 10**9
im = Image.open(path).convert('L'); W,H = im.size
a = np.asarray(im)
px = lambda v: int(v/1000*W); py = lambda v: int(v/1000*H)
crop = a[py(y0):py(y1), px(x0):px(x1)] < thr
lab, n = ndimage.label(crop, structure=np.ones((3,3)))
objs = ndimage.find_objects(lab)
rows=[]
for i,sl in enumerate(objs,1):
    area = int((lab[sl]==i).sum())
    if not (minarea <= area <= maxarea): continue
    ys,xs = sl
    rows.append((area,
        (px(x0)+xs.start)/W*1000,(px(x0)+xs.stop-1)/W*1000,
        (py(y0)+ys.start)/H*1000,(py(y0)+ys.stop-1)/H*1000))
rows.sort(key=lambda r:(round(r[3]/8), r[1]))
for area,xa,xb,ya,yb in rows:
    print(f"area={area:6d} x {xa:6.1f}..{xb:6.1f} cx={(xa+xb)/2:6.1f} w={xb-xa:5.1f} | "
          f"y {ya:6.1f}..{yb:6.1f} cy={(ya+yb)/2:6.1f} h={yb-ya:5.1f}")
print(f"totale {len(rows)} componenti")
