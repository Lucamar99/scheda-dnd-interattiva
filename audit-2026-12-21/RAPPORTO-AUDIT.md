# Audit misura visiva — Scheda D&D interattiva (2026-12-21, revisore A)

Solo audit: nessun file dell'app modificato. Metodo: linee/componenti stampate
misurate su `web/pagina1.jpg`/`pagina2.jpg` (1843×2365, PIL/numpy/scipy,
soglie 150–235), ancore estratte eseguendo `labelsFor()` in Node
(`estrai-etichette.js` → `etichette.json`: demo 78+25, screenshot 84+29,
pieno 85+135 etichette), inchiostro blu/rosso misurato negli screenshot
`anteprima-pagina{1,2}.png` (`inchiostro-screenshot.py` → `inchiostro.txt`),
ritagli con griglia 10 unità (`ritagli/`). Chromium non disponibile in locale
(nessun binario, nessun playwright): niente rendering headless nuovo; gli
screenshot esistenti sono 667×856 = rapporto pagina esatto, scheda a tutto
frame, quindi l'inchiostro è misurabile in unità 0–1000 senza fattori ignoti.
Riferimento PNG (922×1183) vs JPG: stesso ritaglio/aspect, shift ottimo 0 px,
corr 0.85/0.88 (differenza = compressione): **non** è un problema di crop.

Definizione centro misurato: centro ottico dello spazio utile escludendo
l'etichetta stampata. Attenzione alla convenzione della scheda: in testata,
PF/Dadi Vita, incantatore, allineamento e sintonia l'etichetta sta **sotto**
la riga e il valore va nella banda **sopra** la riga; in armi/incantesimi il
valore va nella banda tra due righe. dx/dy = ancora attuale − centro misurato
(unità 0–1000; % pagina = unità/10).

## Risultato: Luca ha ragione, con numeri

402 voci misurate (tabella completa `tabella-audit.csv`), **198 (49%) fuori
dalla tolleranza di 3 unità** in almeno un asse. Mediana |dx| 2.0, |dy| 1.7:
la metà è quasi giusta, l'altra metà è visibilmente fuori. Peggiori:

| Voce | dx | dy | Ancora → raccomandata |
|---|---|---|---|
| Punteggio Forza/Destrezza/Costituzione (trapezio) | **+24** | −3..0 | 150 → **126.5** (cy 294/447/635) |
| Percezione passiva | **−19** | **+9.5** | 887,190 → **906.5,181.9** |
| Caratteristica da incantatore | **+14** | −0.7 | 135,28 → **121.5,29.6** |
| Slot livello 4–6 rombo 4 (e deriva rombi) | **+14** | −2..+2 | passo 19 → **15.5**, basi sotto |
| Punteggio Int/Sag/Car (trapezio) | **+13** | −2..+3 | 315 → **302.5** |
| Sintonia 3 righe | −10.5 | **+8.6..+11.3** | 837,788+25i → **848, 780/802/828** (ora a cavallo della riga stampata) |
| Taglia / Velocità / Iniziativa | −11/−9.5/−7.5 | **+9.5** tutti | cy 190 → **181.5**; cx 748.5/592/435 |
| Armi colonna Note (6 righe) | **−11** | ~0 | 857 → **868.5** |
| Modificatore Forza/Dest/Cost (cerchio) | **+9.6..+10** | 0..+4 | 82 → **72.9** |
| Modificatore Intelligenza | −1 | **+9** | 247,198 → **248.7,190.3** |
| Livello e PE (x) | **−8** | 0/+2 | 450 → **458.5** |
| Bonus abilità colonna sinistra (24 righe) | **+8.3** | inchiostro +2.2 | 68 → **60.2**; destra 241 → **237** |
| Livello incantesimo (30 righe) | **+9.5** | +1..−3.4 deriva | 50 → **41**; cy 237+25i → **236.8+25.15i** |
| PF temporanei / Dadi spesi | −2.5/−5.5 | **+5.1** | cy 52 → **47.8** |
| Blocchi destri p2 + privilegi/tratti/talenti (cx) | −7.5..−9 | — | 822 → **829.5**, privilegi 667 → **676** |
| Nome / Sottoclasse | −5.5/−10 | ~0 | 295→**301**, 360→**370.5** |
| Scudo rombo / Ispirazione / Bonus competenza | 0/+5/+5 | +5.5/−1.5/−3 | 562,103→**563,98.5**; 100,763→**95.7,765.5**; 100,190→**95.5,194.8** |
| Rombi morte | +1/+5/+9 | −1 | 906/928/950 → **905.4/923.6/941.8**, cy 62.3/90 |
| Mod/CD/Attacco incantatore | +3 | −3.3/−4/−5.2 | 50 → **47.5**; cy 72/107/142 → **76.3/112/148.2** |

Già corretti (≤3): testata Background/Classe/Specie (y esatta), CA, PF
correnti/massimi, pallini competenza (x 35.6/211.7 vs 36/212, y ≤0.7 su
tutte le 24 righe), nomi armi/bonus/danno, nome/tempo/gittata incantesimi,
totali slot, rombi C/R/M (dx −2, dy −2), monete (≤1), tratti/talenti (y).

## Cause radice sistematiche

1. **Ancore stimate a occhio con origini sbagliate, non misurate.** Il codice
   usa un'origine di blocco inventata (`x=25/190`, offset `+57/+125/+11/+43`)
   ma i riquadri stampati sono a x=15–175 e 191–351 e la geometria interna
   delle due colonne **non è identica** (cerchio modificatore cx misurato
   72.4 sinistra, 248.4 destra; trapezio 126 vs 302). Un solo offset per
   entrambe garantisce ~10–24 unità di errore su una colonna. Stesso schema:
   percezione/taglia/velocità/iniziativa con cx a scaletta regolare
   (427/582/737/887, passo ~155) mentre i riquadri veri hanno centri
   434.5/591.5/748/906; blocchi destri cx 822 per riquadro 675–984 (829.5).
2. **Passo righe/rombi arrotondato**: incantesimi passo vero 25.15 (codice
   25 → deriva −3.4 alla riga 30), rombi slot passo vero ~15.5 (codice 19 →
   +14 al quarto rombo), rombi morte 18.2 (codice 22 → +9), slot cy passo
   vero 18.1 (codice 20). Armi 25.12 vs 25 è innocuo (≤0.6).
3. **Banda utile sbagliata in alcuni gruppi**: iniziativa/velocità/taglia/
   percezione ancorate a cy190 = quasi il bordo inferiore (197.3), banda
   vera 163.8–197.3 centro 180.5; sintonia ancorata **sulla** riga stampata
   invece che nella banda sopra; PF temporanei/dadi spesi troppo bassi
   nella banda; privilegi blocco top a 478 con titolo a 448 (vuoto di 30
   unità sopra il testo, visibile); lingue/equipaggiamento top **sopra**
   la linea del titolo (437 vs 438.3; 525 vs 526.2).
4. **Font non controllato**: `font-family:'Segoe Print','Bradley Hand',
   'Comic Sans MS',cursive` — nessuno dei tre esiste sul Redmi (Android):
   cade sul generico `cursive` di MIUI, metriche ignote e diverse dagli
   screenshot di verifica (dove il fallback è un serif). Inchiostro misurato
   negli screenshot: centro glifo a dx≈−0.5, dy≈−0.06·size rispetto
   all'ancora (flex + line-height 1.2): già 1–2.5 unità sulle scritte
   grandi prima ancora dell'errore di ancora; sul telefono può spostarsi
   di altre ±2–3. Senza font incorporato (o stack Android noto) la
   tolleranza di 3 unità non è garantibile sul dispositivo di Luca.
5. **Hack `.label.skill{transform:translateY(0.35em)}`**: spinge il bonus
   abilità in basso di 0.35em; inchiostro misurato a dy **+2.2** dal centro
   riga (nome stampato e pallino a dy≈0): il bonus risulta basso rispetto
   a nome/pallino. Senza hack sarebbe dy≈−1.1. Serve ~0.08em, non 0.35em.
6. **Fit-font**: riduzione a passi ×0.92 (fino a −8% oltre il necessario,
   resta centrato: non è causa di decentramento, ma di dimensioni
   incoerenti tra celle vicine); `fits()` usa il rect del Range (include
   ascent/descent) contro `clientHeight` in px di pagina: per i blocchi
   multilinea può ridurre il corpo anche quando il testo visibile ci sta.
   `padding:0.6% 2%` dei blocchi: il % verticale è riferito alla
   **larghezza** del contenitore (4.7 unità y), non all'altezza del blocco.
7. **Hotspot disallineati dalle stesse ancore** (`hotspots.json`): centro
   hotspot nome 205 vs valore 300, percezione 887.5, iniziativa 420:
   l'animazione FLIP parte da un rettangolo diverso dalla casella stampata
   e dalla scritta — contribuisce alla percezione "non centrato" al tocco.
8. **Contenuti mancanti** (non centraggio ma visibili): rombi competenza
   armature (Leggere/Medie/Pesanti/Scudi a cx 104/161/234/296, cy 837.8)
   mai renderizzati; area STRUMENTI (928–984) senza blocco proprio (il
   testo addestramento finisce nell'area ARMI); rombi slot renderizzati
   fino a 4 per livello ma stampati 4/3/3/3/3/2/2/1/1 (totale > stampati
   disegna rombi fuori casella); scudo/rombi usano il glifo ◆ del font di
   fallback, forma/dimensione non controllate.

## Correzioni esatte pronte da applicare

Tabella completa voce per voce in `tabella-audit.csv` (402 righe: ancora
attuale, centro misurato, dx/dy in unità e %, `rec_cx/rec_cy/rec_w/rec_h`).
Le `rec_*` includono la compensazione inchiostro misurata (+0.5 x,
+0.06·size y; rombi/pallini +1.0 y; bonus abilità presuppone rimozione
dell'hack translateY). Sintesi per `labelsFor`:

- Testata: nome (301,28.8), background (185.5,57), classe (351,57),
  specie (165,85), sottoclasse (370.5,85), livello (458.5,39.8),
  PE (458.5,78.6), CA (563,66), scudo (563,98.5), PF corr (668,62.6),
  PF temp (762,47.8), PF max (762,82.7), dadi spesi (848,47.8),
  dadi max (848,82.7), morte x 905.4/923.6/941.8 cy 62.3/90.
- Riquadri: bonus comp (95.5,194.8), iniziativa (435,181.9),
  velocità (592,181.8), taglia (748.5,181.6), percezione (906.5,181.9).
- Caratteristiche: modificatore cx **72.9** sinistra / **248.9** destra,
  cy Forza 289.9, Dest 442.2, Cost 630.6, Int 190.3, Sag 415, Car 639.3;
  punteggio cx **126.5 / 302.5**, cy 294.2/446.8/635/194.5/418.9/643.8;
  pallino cx 36.2/212.3 cy = righe misurate (già giuste); bonus cx
  **60.2 / 237**, cy = centro riga +0.8, **rimuovere translateY(0.35em)**
  (o ridurlo a 0.08em per tutte le label testuali come compensazione
  baseline, e allora non sommare +0.06·size alle rec_cy).
- Ispirazione (95.7,765.5). Armi: cx 464.5/594.5/698.5/**868.5**,
  cy prima riga 265.1 poi 288+25.12·(i−1) circa (vedi CSV).
- Blocchi p1: addestramento (183,897,w316,h50), privilegi
  (676,584.5,w580,h261), tratti (513,872,h212), talenti (829.5,872,h212).
- P2: incantatore (121.5,29.6), mod/CD/attacco (47.5, 76.3/112/148.2);
  slot totali cx 312.5/452.5/582.5 cy 117.7/135.7/153.9; rombi basi
  x 344.6/475.6/606.6 passo **15.5**, stessi cy, max per livello
  4/3/3/3/3/2/2/1/1.
- Incantesimi: cx livello **41**, nome 159.5, tempo 281, gittata 347,
  note 579.5; cy **236.8+25.15i**; rombi C/R/M cx 403.5/439.8/475.6,
  cy 240.1+25.15i.
- Blocchi p2 cx **829.5**: aspetto (88,h86), storia (269.5,h175),
  lingue (463,h38), equipaggiamento (643,h222); allineamento (867.5,381.5);
  sintonia (848, 780.1/802.4/828.3); monete invariate (710.5/769.5/828.5/
  886.5/945.5, 923).

Verifica consigliata dopo la correzione (test prima/dopo): overlay
`ritagli/00-overlay-pagina{1,2}-prima-dopo.png` (rosso attuale, verde
raccomandata, arancio = fuori tolleranza) + nuovo screenshot con inchiostro
misurato da `inchiostro-screenshot.py` adattato: obiettivo |dx|,|dy| ≤3
su tutte le voci, **con font incorporato** o stack presente su Android,
altrimenti la misura in screenshot non predice il Redmi.

## Priorità difetti visibili a occhio sul telefono

1. Punteggi caratteristica fuori dal trapezio a destra (+24/+13) — il più
   evidente, tocca il bordo del riquadro.
2. Percezione passiva in basso a sinistra nella sua casella (−19,+9.5);
   iniziativa/velocità/taglia schiacciate sul bordo inferiore (+9.5).
3. Sintonia scritta a cavallo delle righe stampate (+9..+11).
4. Modificatori sinistra spostati a destra nel cerchio (+10), Intelligenza
   in basso (+9); bonus abilità a destra sulla lineetta (+8.3) e bassi (+2.2).
5. Livello incantesimo fuori colonna (+9.5) su 30 righe; note armi a
   sinistra (−11); caratteristica incantatore a destra (+14).
6. Rombi slot che derivano fuori dai rombi stampati (fino a +14).
7. Vuoto sopra privilegi (30 unità) e blocchi destri spostati a sinistra.
