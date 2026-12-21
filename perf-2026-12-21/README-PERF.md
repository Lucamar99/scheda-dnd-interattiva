# Profilazione animazioni — Scheda D&D interattiva (2026-12-21)

Obiettivo: misurare prima/dopo la fluidità di apertura/chiusura delle
finestrelle (morph casella → pannello) in modo riproducibile, senza
inventare numeri. Tre livelli, da non confondere:

| livello | cosa dice | stato |
|---|---|---|
| **Misurato (browser reale)** | frame times veri | ❌ non ancora: Chromium locale non parte (sotto), da fare su Redmi/DevTools |
| **Statico (sorgente)** | scritture layout/paint per frame, query, proprietà animate | ✅ `analisi-statica.md` |
| **Derivato** | aritmetica sullo statico (scritture × frame) | ✅ segnalato come tale |

## File in questa cartella

- `app.js`, `app.css`, `index.html` — backup pre-perf (non toccare).
- `profila-frame.mjs` — harness Node: analisi statica prima (backup) vs
  dopo (`../web/`); con `--browser` profila anche in un Chromium reale
  via CDP (viewport 390×844, CPU throttling 1x/4x/6x, entrambe le varianti
  servite con gli stessi asset).
- `profila-in-browser.js` — strumentazione da incollare nella Console
  DevTools della pagina della scheda (desktop o remote debugging Redmi):
  rAF + PerformanceObserver `longtask`/`long-animation-frame`, campione
  fisso di 9 voci, tabella e JSON scaricabile.
- `analisi-statica.md/.json` — output statico rigenerabile.
- `risultati-browser.md/.json` — creati solo se `--browser` trova un
  Chromium funzionante.

Campione fisso (id da `hotspots.json`): `ca`, `livello`,
`caratteristica-1` (Destrezza), `abilita-Furtività`, `pf`, `privilegi`,
`slot-1`, `incantesimo-1`, `monete-3` — apertura e chiusura, 1 warmup +
3 ripetizioni (configurabile), pagina e zoom azzerati a ogni voce.

## Come misurare

### A. Sul Redmi (verità di riferimento)
1. Apri la scheda nello Space (o copia locale servita in LAN), stesso
   personaggio per prima e dopo, zoom azzerato, altre app chiuse.
   Annota: refresh rate impostato (60/120 Hz adattivo cambia il budget
   frame: 16,7 ms vs 8,3 ms), batteria, luminosità.
2. Collega il telefono al PC: Chrome desktop → `chrome://inspect` →
   remote debugging della scheda aperta sul Redmi (debug USB o wireless).
3. Nella Console della pagina incolla tutto `profila-in-browser.js`, poi:
   ```js
   await __profila.run({label:'prima', repeats:5})
   ```
4. Aggiorna l'app alla versione nuova, ricarica, reincolla lo script:
   ```js
   await __profila.run({label:'dopo', repeats:5})
   __profila.compare()
   ```
   I risultati restano in `localStorage` della stessa origin e vengono
   scaricati come JSON. Se prima/dopo sono origin diverse (Space vs
   locale), confronta i due JSON scaricati, non `compare()`.
5. Ripeti l'intera run una seconda volta e tieni la seconda: la prima
   paga decode immagini e JIT.

### B. Desktop DevTools con throttling (approssimazione)
1. Servi la cartella: `npx serve ~/workspace/scheda-dnd-interattiva`
   (o qualsiasi static server), apri `web/index.html`.
2. DevTools → device toolbar: viewport **390×844**, DPR 2–3, touch on.
3. DevTools → Performance → CPU: **4× slowdown**, poi ripeti a **6×**.
   Il throttling resta attivo anche per la Console: incolla
   `profila-in-browser.js` e lancia `__profila.run({label:'prima-4x'})`
   ecc. Etichetta sempre il fattore: numeri a throttling diversi non si
   confrontano tra loro.
4. In alternativa, se hai un Chromium che parte:
   `CHROME_BIN=/percorso/chrome node profila-frame.mjs --browser --cpu=1,4,6`
   (fa tutto lui: prima/dopo, throttling CDP, tabelle).

### C. Solo statico (dopo la ristrutturazione)
```sh
node profila-frame.mjs   # rigenera analisi-statica.md/.json
```

## Come leggere i numeri

- **p95 frame time** è il numero chiave: confrontarlo col budget
  (16,7 ms a 60 Hz, 8,3 ms a 120 Hz). La media nasconde gli scatti.
- **frame >32 ms** = almeno un frame perso visibile; **>50 ms** = scatto
  netto. **longtask** = main thread bloccato >50 ms (conta e max).
- Il delta rAF ha un pavimento pari al vsync: media ~16,7 ms a 60 Hz
  non significa "lavoro da 16,7 ms", significa "nessun frame perso".
- Confronta solo run a parità di: dispositivo, viewport, throttling,
  personaggio, refresh rate. L'harness registra ambiente e Hz stimati
  in ogni JSON: controllali prima di fidarti del confronto.

## Cosa dice lo statico oggi (prima = dopo, hash identici)

Al momento dell'analisi i sorgenti in `web/` erano **identici al backup**
(app.js sha `cf20291a5d03`, app.css sha `939a512afeb5`): la
ristrutturazione su transform/opacity non era ancora atterrata.
Rilanciare `node profila-frame.mjs` dopo per la colonna "dopo".

Per-frame del morph (`placeGhost` + `drawFrame` + `frameSVGInner` +
`silhouette`×3), apertura 440 ms (~27 frame a 60 Hz, ~53 a 120 Hz),
chiusura 380 ms dopo 120 ms di dissolvenza dettagli:

- **20 scritture style/frame**: 9 layout (`left/top/width/height` del
  ghost, `width/height` label, `width/left/top` replica), 4 paint
  (`clipPath: path(...)`, `filter: drop-shadow(...)` con blur 8→34 px,
  `backgroundSize`, `backgroundPosition` del ritaglio), 6 composite
  (transform/opacity), 1 `transformOrigin`.
  Derivato: ~540 scritture in apertura, ~460 in chiusura (a 60 Hz).
- **5 `querySelector`/frame** (clip, frame, crop, labels, replica: nessun
  riferimento cachato), **1 `innerHTML`** che ricostruisce la stringa SVG
  della sagoma + 1 `setAttribute('viewBox')` a ogni frame; `silhouette()`
  ricalcolata 3 volte/frame.
- Il ritaglio è la JPG intera della scheda (1843×2365) riscalata via
  `backgroundSize/Position` a ogni frame: raster a ogni frame mentre il
  ghost cresce fino alla larghezza pannello (~374 px a viewport 390).
- `will-change: left, top, width, height` sul ghost: proprietà di layout,
  nessun beneficio compositor.
- Bene: nessun `getBoundingClientRect` per-frame nel morph (niente
  layout sincrono forzato da letture); backdrop senza `backdrop-filter`
  effettivo (override finale `none`, transizione opacity .24 s).

Percorso tocco → apertura (una tantum, ma sul primo frame):
- `hitAt`: 1 `getBoundingClientRect` (stage) + filtro/sort hotspot;
  `hotspotRect`: 1 lettura. Economico.
- `openSheet`: `renderSheet` (innerHTML pannello completo + replica +
  `drawPanelFrame`: lettura rect, SVG innerHTML, clip-path) **prima** del
  morph, poi lettura rect pannello, poi `makeGhost`: 2 `querySelectorAll`,
  lettura rect scheda + **`getBoundingClientRect` per ogni label della
  pagina** (il numero esatto lo riporta l'harness come `labelInPagina`),
  clone delle label nella casella, innerHTML ghost, `replicaFor` di nuovo.
  Replica e cornice pannello vengono costruite due volte per apertura.
- Chiusura: stesso `makeGhost` (scan label incluso) dopo 120 ms.

Criteri di verifica per la versione ristrutturata (da controllare in
`analisi-statica.md` colonna "dopo" + run browser): per-frame solo
transform/opacity (layout 0, paint 0), 0 querySelector/frame, SVG e
clip-path costruiti una volta e scalati via transform, ombra non
ri-rasterizzata a ogni frame, `will-change: transform`.

## Limiti onesti

- **Chromium locale non disponibile** in questo ambiente: verificato il
  2026-12-21, `/opt/meta-chromium/chrome` esce subito con
  `Hatch WebGL domain policy is required for browser startup` (anche via
  Playwright e con `--disable-webgl`). Nessun numero browser è stato
  prodotto qui; `profila-frame.mjs --browser` lo segnala ed esce con
  codice 2 invece di inventare.
- L'harness in-browser chiama `__scheda.openSheet/closeSheet` (stessa
  strada del tocco dopo `hitAt`): non include latenza di input touch né
  compositor del Redmi. Per quella serve il tocco vero + Performance
  panel in remote debugging.
- Headless/desktop con throttling ≠ Redmi: GPU, raster e refresh diversi.
  Valido solo come confronto prima/dopo a parità di ambiente.
- `longtask` non esiste su Safari; `long-animation-frame` è solo Chrome.
  L'harness segnala "non supportato" invece di zero.
- Lo smoke test dell'harness è stato fatto con DOM finto in Node (flusso
  e statistiche), non è una misura di performance.

## Tabella risultati (da compilare con le run reali)

| run | ambiente | fase | frame | media ms | p95 ms | max ms | >32 | >50 | longtask |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| prima | Redmi / DevTools 4× / 6× | apertura | | | | | | | |
| prima | | chiusura | | | | | | | |
| dopo | | apertura | | | | | | | |
| dopo | | chiusura | | | | | | | |
