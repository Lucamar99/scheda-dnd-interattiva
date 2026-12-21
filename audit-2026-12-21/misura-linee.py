#!/usr/bin/env python3
"""Rileva linee stampate lunghe (orizzontali/verticali) sulle pagine scheda.
Coordinate in unita' normalizzate 0-1000 (x: /W, y: /H)."""
import numpy as np
from PIL import Image
import sys

BASE = '/home/hatch/workspace/scheda-dnd-interattiva'

def dark(path, thr=int(__import__('os').environ.get('THR','170'))):
    im = Image.open(path).convert('L')
    return np.asarray(im) < thr, im.size

def runs(mask_line, minlen):
    out, start = [], None
    for i, v in enumerate(mask_line):
        if v and start is None: start = i
        if start is not None and (not v or i == len(mask_line)-1):
            end = i-1 if not v else i
            if end-start+1 >= minlen: out.append((start, end))
            start = None
    return out

def segments(path, minlen=90):
    m, (W, H) = dark(path)
    horiz, vert = [], []
    for y in range(H):
        for a, b in runs(m[y], minlen):
            horiz.append((y, a, b))
    for x in range(W):
        for a, b in runs(m[:, x], minlen):
            vert.append((x, a, b))
    # raggruppa righe adiacenti con segmenti simili (spessore linea)
    def group(segs, horiz=True):
        segs = sorted(segs)
        groups = []
        for s in segs:
            placed = False
            for g in groups[-8:]:
                if abs(s[0]-g['last']) <= 3 and abs(s[1]-g['a']) < 25 and abs(s[2]-g['b']) < 25:
                    g['last'] = s[0]; g['ys'].append(s[0])
                    g['a'] = min(g['a'], s[1]); g['b'] = max(g['b'], s[2])
                    placed = True; break
            if not placed:
                groups.append(dict(first=s[0], last=s[0], ys=[s[0]], a=s[1], b=s[2]))
        return groups
    print(f"== {path} {W}x{H}")
    print("-- ORIZZONTALI (y_c, x_da, x_a) normalizzate")
    for g in group(horiz):
        yc = np.mean(g['ys'])/H*1000
        print(f"y={yc:7.1f}  x {g['a']/W*1000:7.1f}..{g['b']/W*1000:7.1f}  len={(g['b']-g['a'])/W*1000:.0f}")
    print("-- VERTICALI (x_c, y_da, y_a) normalizzate")
    for g in group(vert):
        xc = np.mean(g['ys'])/W*1000
        print(f"x={xc:7.1f}  y {g['a']/H*1000:7.1f}..{g['b']/H*1000:7.1f}  len={(g['b']-g['a'])/H*1000:.0f}")

if __name__ == '__main__':
    for p in sys.argv[1:]:
        segments(p, minlen=int(__import__('os').environ.get('MINLEN', '90')))
