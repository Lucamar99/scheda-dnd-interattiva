# Analisi statica prima/dopo — Scheda D&D interattiva

Generata 2026-12-21T09:32:19.366Z da profila-frame.mjs (sola lettura).
- prima (backup): app.js 84954 B sha cf20291a5d03 · app.css 24128 B sha 939a512afeb5
- dopo (web/):    app.js 95649 B sha 39f1530e00d7 · app.css 24251 B sha 613a103db3ab
- Prima e dopo differiscono: tabella sotto.

Conteggi = occorrenze nel sorgente della funzione, NON esecuzioni:
i cicli moltiplicano (es. makeGhost legge getBoundingClientRect per OGNI label della pagina).

## Percorso per-frame del morph (placeGhost + drawFrame + frameSVGInner + silhouette×3)

| metrica/frame | prima | dopo |
|---|---:|---:|
| styleTotale | 20 | 0 |
| styleLayout | 9 | 0 |
| stylePaint | 4 | 0 |
| styleComposite | 6 | 0 |
| styleAltre | 1 | 0 |
| querySelector | 5 | 0 |
| querySelectorAll | 0 | 0 |
| getBoundingClientRect | 0 | 0 |
| innerHTML | 1 | 1 |
| setAttribute | 1 | 1 |
| proprietà style scritte | clipPath, opacity, filter, backgroundSize, backgroundPosition, width, height, transformOrigin, transform, left, top | — |

## Funzioni del percorso tocco → apertura/chiusura

| funzione | style (layout/paint/composite) prima | dopo | querySelector(All) prima | dopo | getBoundingClientRect prima | dopo | innerHTML prima | dopo |
|---|---|---|---|---|---|---|---|---|
| placeGhost | 20 (9/4/6) | assente | 5+0 | — | 0 | — | 0 | — |
| morphGhost | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 0 | 0 |
| makeGhost | 8 (8/0/0) | 2 (0/0/0) | 0+2 | 5+1 | 2 | 0 | 1 | 2 |
| openSheet | 7 (0/3/4) | 10 (0/4/4) | 0+0 | 1+0 | 1 | 2 | 0 | 1 |
| closeSheet | 4 (0/2/2) | 5 (0/2/1) | 0+1 | 1+0 | 1 | 1 | 0 | 0 |
| drawFrame | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 1 | 1 |
| frameSVGInner | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 0 | 0 |
| silhouette | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 0 | 0 |
| drawPanelFrame | 1 (0/1/0) | 1 (0/1/0) | 0+0 | 0+0 | 1 | 1 | 0 | 0 |
| renderSheet | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 1 | 1 |
| replicaFor | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 0 | 0 |
| renderLabels | 1 (1/0/0) | 2 (2/0/0) | 0+1 | 0+1 | 1 | 1 | 1 | 1 |
| hitAt | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 0 | 0 |
| toSheet | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 1 | 1 | 0 | 0 |
| hotspotRect | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 1 | 1 | 0 | 0 |
| sourceRectFor | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 0 | 0 |
| cancelMorph | 0 (0/0/0) | 1 (0/0/0) | 0+1 | 0+1 | 0 | 0 | 0 | 0 |
| shapeFor | 0 (0/0/0) | 0 (0/0/0) | 0+0 | 0+0 | 0 | 0 | 0 | 0 |

## Durate e CSS

- prima: morph apertura 440ms, chiusura 380ms; animate() [120, 130, 120]ms; transizioni CSS: opacity .38s ease · opacity .12s ease · opacity .6s ease · opacity .24s ease · opacity .12s ease · none · opacity .12s ease · none
  will-change: [transform · transform · left, top, width, height · left, top, width, height]; backdrop-filter x6; filter x1; box-shadow x5; drop-shadow in JS x1
- dopo: morph apertura nullms, chiusura nullms; animate() [120, 130, 130, 120, 90]ms; transizioni CSS: opacity .38s ease · opacity .12s ease · opacity .6s ease · opacity .24s ease · opacity .12s ease · none
  will-change: []; backdrop-filter x0; filter x2; box-shadow x5; drop-shadow in JS x0

## Derivato (aritmetica sullo statico, non misura browser)

- A 60Hz l'apertura dura ~27 frame, la chiusura ~23: ~540 scritture style in apertura, ~460 in chiusura, di cui layout 243/207 e paint 108/92.
- Ogni frame ricostruisce anche la stringa SVG della sagoma (innerHTML) e il clip-path path(): repaint dell'intero ghost.
