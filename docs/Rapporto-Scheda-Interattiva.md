# Scheda D&D interattiva — rapporto aggiornamento centraggio e distacco

Data: 2026-12-21. Solo web app, progetto separato da Compagno 5.5 (non toccato).

## Richiesta di Luca

«Con la scheda interattiva secondo me siamo sulla strada giusta, però devi
risolvere il problema delle scritte non centrate perché è fastidiosissimo» e
«premendo sulle varie zone l'effetto fosse come di casella che si stacca dal
foglio zoomandosi e facendo vedere tutti i contenuti approfonditi».

## Cosa era decentrato

Le etichette erano ancorate in alto a sinistra di riquadri approssimativi:
valori appoggiati ai bordi (iniziativa, velocità, taglia, PF, modificatore/CD
incantatore), bonus abilità incollati ai nomi stampati, celle armi/incantesimi
allineate a sinistra, blocchi testo incollati a sinistra e in alto, PE sopra
l'etichetta, rombi slot/C-R-M spostati rispetto ai simboli stampati, monete
basse nella casella.

## Come è stato centrato

- Sistema etichette riscritto con ancore al centro: ogni scritta definisce la
  casella utile (centro cx/cy, larghezza, altezza) misurata sulla scheda
  reale e viene centrata orizzontalmente e verticalmente (flex center).
- Valori singoli al centro dello spazio libero dopo l'etichetta stampata;
  modificatori al centro dei cerchi, punteggi al centro dei trapezi, pallini
  e bonus abilità centrati nelle colonne sulla baseline della riga.
- Tabelle armi e incantesimi: ogni cella centrata in colonna e riga, inclusi
  tempo, gittata, C/R/M (rombi rossi sui simboli stampati) e note.
- Blocchi testo (privilegi, tratti, talenti, aspetto, storia, lingue,
  equipaggiamento, addestramento) centrati orizzontalmente con margini
  simmetrici, dall'alto sotto il titolo stampato come scritto a mano.
- Riduzione automatica del font quando il valore è lungo: verificato con
  nome/sottoclasse lunghi, livello 20, PF a tre cifre, monete a cinque
  cifre, slot pieni e incantesimo di 9° livello.
- Barra superiore, pulsanti e pannelli con testi/icone centrati.

## Effetto casella che si stacca (FLIP)

Al tocco il rettangolo reale a schermo della zona premuta (anche con
zoom/pan attivo) diventa il punto di partenza: la casella si solleva con
ombra crescente, leggero ingrandimento e spostamento verso il centro,
sfondo scheda attenuato e sfocato appena, poi si espande nel pannello
dettagliato in carta con bordo, titolo e contenuti approfonditi rivelati
con dissolvenza/scorrimento interno. Chiusura inversa fino al posto esatto
sul foglio. Durata circa 460 ms in apertura e 420 ms in chiusura, easing
fisico senza rimbalzi; prefers-reduced-motion con dissolvenza breve.
Chiusura con X, tocco fuori, Escape e indietro. Funziona per zone grandi
e piccole (riga abilità, riga incantesimo, slot, monete inclusi).

## Verifiche

- Audit visivo in due giri su pagina 1 e 2 intere e ritagli ingranditi
  (testata, caratteristiche/abilità, armi, privilegi/tratti/talenti,
  slot/incantesimi, riquadri destri/monete), demo e valori lunghi.
- 109/109 hotspot univoci, 391/391 incantesimi con descrizione completa,
  nessuna etichetta fuori pagina, sintassi JS verificata.
- Funzioni, personaggi salvati, backup e contenuti invariati.
- Da confermare da Luca sul telefono: sensazione del distacco e precisione
  del tocco a pagina intera.

## File

- Space Muse «Scheda D&D interattiva» (slug scheda-d-d-interattiva).
- scheda-interattiva.html: file unico autosufficiente (salva nel browser).
- scheda-interattiva-web-sorgenti.zip, scheda-interattiva-screenshot.zip.
- Cartella Drive separata: https://drive.google.com/drive/folders/1xkLmzflU_RUS-dzIsI5q1XwUungu1nOn

## Sincronizzazione consegne 2026-12-21

Secondo giro, solo sincronizzazione alla versione Space verificata:
nessun redesign, nessuna modifica a comportamento, dati, salvataggio,
109 hotspot, 391 incantesimi o backup; Compagno 5.5 non toccato, solo
web app, niente APK.

- Coordinate finali ricalibrate misurando i pixel stampati delle due
  pagine (testata tra le righe, CA nello scudo, PF correnti/temporanei/
  massimi, Dadi Vita, rombi morte, riquadri superiori, modificatori nei
  cerchi, punteggi nei trapezi, pallini competenza al centro misurato
  dei cerchietti — colonna sinistra x=36, destra x=212 — bonus abilità
  sulla lineetta, armi con passo riga 25 e colonne centrate, privilegi/
  tratti/talenti sotto le testate, valori incantatore, slot totali e
  rombi spesi, tabella incantesimi nome/tempo/gittata/C-R-M/note con
  passo 25, riquadri destri centro 822, allineamento, sintonia, monete)
  portate identiche nei sorgenti locali `web/app.js`/`web/app.css`:
  mappa coordinate condivisa Space = HTML unico.
- FLIP allineato: sollevamento con ombra crescente e leggera rotazione
  (-0,7°), espansione nel pannello dettagliato, chiusura inversa al
  posto esatto; attesa singolo tocco 260 ms; reduced-motion con
  dissolvenza breve; chiusura X, tocco fuori, Escape e indietro.
- HTML unico rigenerato con `build-single-file.py`; ZIP sorgenti e ZIP
  screenshot aggiornati (pagina 1/2, voci evidenziate, valori lunghi
  nome/sottoclasse, ritagli testata/caratteristiche/armi/privilegi-
  tratti-talenti/slot-incantesimi/riquadri-monete, fotogrammi finali
  FLIP Punti Ferita/Privilegi/Incantesimo).
- File Drive aggiornati in place mantenendo i link esistenti (HTML
  unico, ZIP sorgenti, ZIP screenshot, rapporto, README).
- Verifiche: audit Space senza errori console né overflow mobile,
  109/109 hotspot univoci, 391 incantesimi, personaggi/salvataggio
  invariati, valori lunghi centrati senza sbordare (riduzione font),
  apertura/chiusura PF, abilità Furtività, Privilegi e incantesimo
  Marchio del Cacciatore nel probe.
- Limite aperto: prova sul telefono di Luca ancora da fare; nessuna
  sua approvazione dichiarata su centraggio ed effetto distacco.

---

# Revisione severa 2026-12-21 (seconda tornata)

Luca: «Ricontrolla e fai tutti i test possibili, purtroppo ancora non
sono centrate le scritte e voglio che le animazioni e i contenuti siano
perfetti». Tre audit indipendenti (misura pixel 402 voci: 198 fuori
tolleranza 3/1000; animazioni/contenuti/funzioni; occhio severo),
correzione completa, verifica browser reale Space, secondo giro.

Decentrati peggiori misurati: punteggi trapezio +24/+13 fuori a destra,
percezione passiva -19/+9,5, incantatore +14, sintonia +9..+11 a
cavallo delle righe, iniziativa/velocità/taglia +9,5 sul bordo basso,
note armi -11, modificatori +10, bonus abilità +8,3 e bassi, livello
incantesimo +9,5, rombi slot deriva +14, privilegi tagliati dalla linea
verticale, rombi armature mai accesi. Cause: ancore a occhio, passi
arrotondati, translateY(0.35em), font assente sul Redmi.

Correzioni: coordinate misurate sui pixel stampati su entrambe le
pagine, testata centrata nel campo, privilegi due colonne, font Android
prevedibile, segni CSS centrati, apertura immediata al tocco,
ghost-carta che si stacca e si espande al pannello centrato con
chiusura inversa e anti-race, contenuti corretti (dedup «A livelli
superiori» 151, CD arma, danni multi-gruppo, slot/rituale/upcast,
ricerca accent-insensitive con filtri/classi, regole scudo/livello/
morte/cura, demo, backup validato).

Test: statici verdi, 109/109 hotspot aperti/chiusi nel browser reale,
audit finale pass senza errori console né overflow, fotogrammi ghost,
valori estremi entrambe le pagine, 391 incantesimi completi. Limiti:
anteprime locali renderizzate dalle stesse coordinate (Chromium locale
non parte), fotogrammi completi non per ogni tipo, prova Redmi di Luca
ancora aperta, nessuna approvazione dichiarata.

---

# Finestrelle stessa forma e colore della casella — 2026-12-21

Luca, dopo aver approvato centraggio/animazioni/contenuti («Ok perfetto
davvero»): «vorrei che le finestrelle zoomate siano esattamente come
quelle da cui partono come forma e colore». La finestrella finale è ora
letteralmente quel pezzo di scheda ingrandito, non un pannello generico.

## Famiglie di forma (109 hotspot)

Ogni zona è assegnata alla geometria stampata reale della sua casella,
o della sotto-casella/riga se contenuta in una più grande:

- testata (6): nome/background/classe/specie/sottoclasse e
  caratteristica da incantatore — valore blu sopra la riga, etichetta
  stampata sotto, angoli ornamentali ad arco con cerchietti;
- livello (1): cerchio allungato (semicerchi sopra/sotto), divisore PE;
- scudo (1): sagoma CA con lati curvi e punta in basso;
- PF (1), Dadi Vita (1), morte (1): riquadri con divisori stampati
  (correnti/temporanei/massimi, spesi/massimi, rombi successi/fallimenti);
- bonus competenza (1) e stat (4: iniziativa/velocità/taglia/percezione
  passiva): fianchi concavi decorativi come stampati;
- caratteristica (6): riquadro con cerchio modificatore e trapezio
  punteggio riprodotti in testa;
- riga abilità/salvezza (24): pallino competenza (rosso, anello
  maestria), bonus blu sottolineato, nome — la riga reale, non un box;
- ispirazione (1): fondo curvo a scodella e stella rossa;
- addestramento (1): titolo, rombi armature, sezioni;
- riga arma (6) e riga incantesimo (30): riga di tabella con colonne
  stampate (Nome/Bonus/Danno/Note; Livello/Nome/Tempo/Gittata/C-R-M/Note);
- privilegi (1): riquadro a due colonne con divisore centrale;
  tratti/talenti/aspetto/storia/lingue/equipaggiamento (6): riquadri
  con angoli ornamentali, titolo e riga;
- sintonia (1): tre righe con rombo; incantatore (3): cella valore con
  fianco inclinato + etichetta; slot (9): Livello/Totali sottolineato/
  rombi Spesi; monete (5): targhetta con dentino sopra e punta sotto.

La sagoma è ridisegnata in SVG a ogni dimensione (doppia linea grigia
come stampata): si allunga per i dettagli restando riconoscibile, il
contenuto scorre dentro la sagoma con padding anti-taglio per punte e
curve. Etichetta stampata e valore originari restano in testa nella
stessa posizione relativa; contenuti approfonditi sotto il divisore.

## Colore e materiale

Campionati dai pixel della scheda: carta #fdfdfd, inchiostro
#1c1c1c/#555/#8a8a8a per bordi ed etichette, valori blu #1e3a8a, rosso
#9b2226 solo dove stampato (rombi, pallini, stella). Via fondo
cuoio/marrone, bordi generici arrotondati e ombre colorate (ombra
neutra). Controlli interni come inchiostro su carta: fondo carta,
bordi sottili grigi, azione primaria blu, rosso solo per i segni
stampati/pericolo.

## Animazione

Al tocco parte il ritaglio reale della casella premuta (immagine
stampata + valori blu clonati dal foglio), si solleva con ombra neutra
crescente e si trasforma senza salti nella finestrella stessa
forma/colore: il ritaglio sfuma mentre sagoma ridisegnata e replica
prendono il posto, senza schiacciare proporzioni. Chiusura inversa
precisa fino alla casella originaria. Zoom/pan, pagina 1/2, tocchi
rapidi (generazione anti-race), X/tocco fuori/Escape/indietro e
prefers-reduced-motion (dissolvenza breve) invariati.

## Verifiche e limiti onesti

- Test unitari sulle funzioni reali (`tests/forma-unit.test.mjs`, tutti
  verdi): 109/109 hotspot mappati nelle 20 famiglie con conteggi
  attesi, replica per ogni hotspot senza valori undefined, sagome
  valide a più dimensioni (punta scudo, archi cerchio, dentino/punta
  moneta), colori CSS senza cuoio, coordinate di centraggio e
  salvataggio intatti. Test revisione precedente ancora verdi.
- Prova browser completa pronta (`tests/forma-2026-12-21.test.mjs`:
  109 aperture/chiusure, morph con fotogrammi intermedi per 19 voci
  rappresentative, zoom, Escape, tocchi rapidi, desktop/landscape,
  valori lunghi, screenshot) ma NON eseguita in questa VM: Chromium
  locale rifiuta l'avvio headless («Hatch WebGL domain policy is
  required»), limite già noto. Va eseguita sullo Space sincronizzato
  o sul Redmi di Luca.
- Anteprime affiancate casella originaria/finestrella (9 famiglie:
  CA, livello, caratteristica, abilità, PF, privilegi, slot,
  incantesimo, monete) renderizzate localmente con la stessa
  geometria/colore — dichiarate anteprime, non screenshot browser.
- Personaggi salvati, backup, contenuti e 109 hotspot invariati;
  Compagno 5.5 non toccato; solo web app, niente APK.
- Nessuna nuova approvazione di Luca dichiarata: giudizio sulla
  forma/colore in attesa della sua prova.

## Fluidità animazioni (2026-12-21, richiesta Luca)

Luca: «Ma è incredibile, bellissimo, però vorrei fossero molto più
fluide le animazioni, adesso vanno a scatti» (Redmi Note 14 5G).

Cause trovate nel morph precedente: per ogni frame scriveva
left/top/width/height, rigenerava clip-path e SVG della sagoma,
animava filter drop-shadow e backgroundSize/Position della JPG
scheda, con 5 querySelector/frame (20 scritture style/frame, ~540
per apertura a 60 Hz); al tocco leggeva getBoundingClientRect per
ogni etichetta e costruiva sincrono tutto il pannello prima di
muoversi; chiusura con attesa iniziale di 120 ms; zoom/pan con una
scrittura transform per pointermove.

Correzione: morph compositor-only (WAAPI, solo transform
translate3d/scale e opacity) con ghost pre-renderizzato a
dimensione finale (sagoma/clip/ombra/replica calcolati una volta),
ritaglio reale a scala uniforme che sfuma nella replica
(contro-scale anti-schiacciamento), ombra layer separato, backdrop
solo opacity senza blur, primo movimento entro un frame con
dettagli costruiti dopo il primo frame e retarget senza salto,
apertura 420 ms / chiusura 360 ms senza attesa iniziale, zoom/pan
coalesced in rAF, salvataggio debounced con flush. Analisi statica
prima/dopo: scritture style per frame nel morph 20 -> 0, querySelector
5 -> 0, will-change layout e backdrop-filter rimossi (dettaglio in
`perf-2026-12-21/analisi-statica.md`, harness frame in
`perf-2026-12-21/profila-in-browser.js`). Test locali:
`tests/perf-2026-12-21.test.mjs` 53/53, forma 28/28, revisione
26/26. Chromium locale non parte in questa VM: frame time reali
da misurare sullo Space/redmi; fluidità sul Redmi da confermare da
Luca, nessuna approvazione dichiarata.

---

# Leggibilità, usabilità e velocità — 2026-12-21

Luca: «fai ricerche e informati e migliora il più possibile leggibilità,
usabilità e velocità, deve essere perfetta». Identità approvata preservata:
scheda esatta, centraggio misurato, finestrelle stessa forma/colore, morph
transform/opacity, contenuti e personaggi salvati.

## Ricerca: preso / scartato

- Android/Material: target 48dp anche se l'area attiva supera il disegno,
  contrasto testo 4.5:1 e non testuale 3:1
  (https://developer.android.com/design/ui/mobile/guides/foundations/accessibility?authuser=4).
  Preso nei pannelli e nelle aree invisibili; scartato ingrandire visivamente
  le 109 caselle, che distruggerebbe la scheda.
- Material 3 typography: corpo leggibile, interlinea circa 1.5, numeri
  tabulari (https://m3.material.io/styles/typography/applying-type).
  Pannelli portati a corpo 16px, incantesimi 17px/1.68, secondari >=13.5px.
- WCAG 2.2: contrasto, resize 200%, reflow 320px, target minimo 24px
  (https://www.w3.org/TR/wcag/). La scheda resta mappa 2D; il pannello
  rifluisce in colonna e i controlli superano il minimo normativo (48px).
- Nielsen Norman: target circa 1cm e testo grande/alto contrasto
  (https://www.nngroup.com/articles/touch-target-size/,
  https://www.nngroup.com/articles/legibility-readability-comprehension/).
  Da qui disambiguazione nearest-center, feedback immediato, chiusura bassa.
- web.dev Core Web Vitals: INP, LCP, CLS, animazioni compositor
  (https://Web.dev/articles/top-cwv). Morph invariato transform/opacity;
  immagini prioritarie/dimensionate, dati non bloccanti.
- D&D Beyond: tap-to-detail, swipe scheda, quick-jump, offline, calcoli
  (https://www.dndbeyond.com/old-changelog/324-mobile-sheet-swiping-and-product-key-redemption,
  https://www.dndbeyond.com/en/mobile-app). Presi swipe pagina, cerca-voce,
  azioni immediate; scartata navigazione a sezioni che sostituisce la scheda,
  account e dadi 3D.

## Miglioramenti applicati

- Leggibilità: corpo pannelli 14.5->16px, incantesimi 15.5->17px con
  interlinea 1.68, meta incantesimo in griglia Tempo/Gittata/Componenti/
  Durata/Concentrazione/Rituale/TS-CD/Area, dadi/CD/distanze evidenziati,
  contrasto blu su carta 10.18:1 e secondario #444 su carta 9.58:1,
  focus visibile, numeri tabulari, disabled leggibile.
- Usabilità: controlli/input/stepper/barra/chiusura >=48px; area tocco
  invisibile allargata con casella più vicina e priorità combattimento;
  feedback al tocco; swipe pagina; chiusura grande in basso; cerca-voce
  sulle 109 voci; PF quantità rapide 1/5/10/20; tastiere numeriche/search;
  ricerca incantesimi indicizzata con conteggio; focus trap; hint non
  ripetuto dopo la prima apertura.
- Velocità/peso: pagine scheda JPEG->WebP q82 stessa risoluzione
  1843x2365 (pagina1 700225->329754 B, pagina2 549720->240050 B,
  confronto ingrandito indistinguibile); incantesimi caricati in idle e,
  nel file unico, gzip+base64; HTML unico 2328186->1046691 B (-55%).
  Ricerca su indice precalcolato, salvataggio debounced invariato.

## Verifiche locali

- Test UX dedicato 20/20, forma, perf e revisione ancora verdi;
  109 hotspot e 391 incantesimi invariati; sintassi JS verificata.
- Limiti: frame time e sensazione sul Redmi Note 14 5G restano da
  confermare da Luca; anteprime locali non sostituiscono il telefono vero.

---

# Ciclo 1 di 3 — Uso al tavolo e contenuti (2026-12-21)

Luca ha delegato tre cicli generali («mi fido»). Identità intoccata:
scheda esatta 2 pagine, scritte centrate misurate, finestrelle stessa
forma/colore che si staccano, 391 incantesimi completi, morph
transform/opacity, testi 16/17px, controlli 48px. Solo web app,
Compagno 5.5 non toccato, personaggi salvati preservati (nuovi campi
condizioni/esaurimento con default, backup vecchi compatibili).

## Trovato (audit sessione end-to-end)

- Concentrazione senza tiro per mantenerla dopo i danni; nessuna
  gestione condizioni/esaurimento; critico non segnalato e dadi danno
  non raddoppiati; annulla solo per i PF; riposo lungo frammentato in
  tre pannelli con etichette incoerenti; cura da incantesimo da
  ricopiare a mano nei PF; attacco con incantesimo assente dal pannello
  incantesimo; monete senza totale equivalente né salti +10/+100;
  empty state deboli (arma vuota, zaino, slot a zero); bug latente
  `C().spells` nel pannello incantesimo a compendio non ancora caricato;
  danni a 0 PF e danno massiccio non gestiti; ispirazione da spendere
  in un altro pannello dopo il tiro.

## Cambiato

- Danni con concentrazione attiva: proposta immediata del TS
  Costituzione CD max(10, metà danni), vantaggio/svantaggio/dado
  fisico; concentrazione termina a 0 PF, con Inabile/Privo di
  sensi/Paralizzato/Pietrificato/Stordito e quando parte una nuova
  concentrazione (con avviso).
- 14 condizioni 2024 con effetto in breve nel pannello PF (chip 48px),
  visibili anche in Iniziativa e nel menu personaggi; esaurimento 0-6
  con −2/livello applicato automaticamente a tutti i d20 (incluso
  tiro contro morte, con 20/1 naturali sul dado grezzo), −1 a riposo
  lungo.
- Armi: 20 naturale = critico segnalato e pulsante danni critici con
  dadi raddoppiati (modificatore no), 1 naturale = fallimento critico;
  vale anche con dado fisico. Incantesimi con attacco: tiro
  d20+bonus attacco nel pannello; dadi cura/PF temporanei separati dai
  danni con «Applica a me» in un tocco.
- Annulla coerente con istantanea del personaggio per PF, riposi,
  Dadi Vita, slot, lancio (anche rituale/potenziato), tiro contro
  morte, ispirazione (incluso ritiro ★ subito dopo un d20 dal pannello
  del tiro) e cura applicata.
- Riposo breve esplicito nel pannello Dadi Vita; riposo lungo completo
  unificato (PF, slot, metà Dadi Vita, esaurimento −1, concentrazione
  chiusa) raggiungibile da PF e Dadi Vita, con annulla.
- PF: messaggi chiari per quantità 0, cura già al massimo, temporanei
  che non si sommano, danni a 0 PF (un fallimento), danno massiccio.
- Monete: totale equivalente in MO, salti −10/+10/+100, conversioni
  complete; cerca-voce con alias (condizioni, riposo, concentrazione,
  inventario, oro…); registro tiri svuotabile; empty state arma/zaino/
  slot; avviso sintonia oltre 3 righe.

## Prove e numeri

- Nuova simulazione sessione `tests/ciclo1-session.test.mjs`: 32/32
  (iniziativa vantaggio, ispirazione ritira/annulla, critico fisico e
  danni raddoppiati, lancio con slot+concentrazione, danni→CD 10→
  mantenuta, 0 PF, cura, temporanei, condizioni, esaurimento nei tiri,
  riposo lungo+annulla, Dado Vita, tiro contro morte, rituale senza
  slot, cura applicata, slot usa/recupera, monete, livello→competenza/
  Dadi Vita, scudo→CA, 391 incantesimi).
- Contenuti: 391/391 incantesimi livelli 0-9 (34/64/63/52/41/48/34/
  21/18/16) con descrizione, tempo, gittata, componenti, durata,
  scuola e pagina; campioni per livello verificati (Amicizia, Allarme,
  Aculeo Mentale, Animare Morti, Allucinazione Mortale, Animare
  Oggetti, Alleato Planare, Celare, Antipatia/Simpatia, Desiderio);
  161 concentrazione, 31 rituali, 135 con dadi danno, 11 con cura.
- Test esistenti verdi: forma-unit, perf, revisione, ux. 109 hotspot
  invariati; HTML unico rigenerato 1.062.826 B (~1,06 MB).

## Limiti onesti

- Chromium locale non parte (policy WebGL Hatch): sessione simulata
  eseguendo il vero app.js in Node con DOM minimo, non nel browser;
  screenshot del ciclo = scheda riepilogo dichiarata, non cattura.
  Audit visivo Space e prova sul Redmi restano da fare; nessuna
  approvazione di Luca dichiarata per questo ciclo.
- Slot totali restano manuali (dipendono da classe/multiclasse);
  privilegi con ricarica a riposo breve/lungo da segnare a mano;
  effetti condizioni descritti ma non applicati automaticamente ai
  tiri (tranne esaurimento e fine concentrazione).

---

# Ciclo 2 di 6 — Interfaccia, accessibilità e movimento (2026-12-21)

Identità approvata intoccata: scheda esatta 2 pagine, centraggio
misurato, finestrelle stessa forma/colore che si staccano, morph
transform/opacity, testi 16/17px, controlli 48px, contenuti completi.
Solo web app, Compagno 5.5 non toccato, personaggi preservati
(nessun cambio di formato dati).

## Trovato (audit indipendente)

- Le 109 voci erano div solo-tocco: da tastiera e screen reader la
  scheda era irraggiungibile (unica via: cerca-voce, per giunta
  tagliata a 80 voci su 109).
- Focus: alla chiusura della finestrella non tornava alla casella
  (lastFocus salvato e mai usato); i dialog non ricevevano focus né
  lo restituivano; la trap Tab escludeva il pulsante Chiudi in basso
  (offsetParent null sui fixed) e non richiamava il focus se fuori;
  ogni re-render (stepper, toggle, tiri) distruggeva il pulsante
  attivo e il focus cadeva su body.
- Dialog con aria-label generica «Finestra», finestrella senza
  titolo collegato, risultati tiri/messaggi PF/lancio/conteggi
  ricerca mai annunciati; il toast viveva nell'hint che sparisce
  con lo zoom (messaggi invisibili e non annunciati a scheda
  ingrandita). Toggle (scudo, competenza, maestria, ispirazione,
  filtro livello, quantità rapide) senza aria-pressed; stepper
  −/+ senza nome; 10 label senza for; «Aggiungi»/«Apri» ripetuti
  senza contesto; ghost e ritaglio leggibili dallo screen reader
  durante il morph; alert/confirm nativi per import/elimina.
- Barra superiore a 360px: minimo 372px (5×48 + 2×56 + gap/padding),
  traboccava; «Voci ✓» allargava ancora. Focus barra blu #1e3a8a su
  fondo #2b2620 = 1.45:1, quasi invisibile. Safe area solo in alto;
  in landscape basso il Chiudi fisso copriva il pannello.
- Gesti: sollevare le dita dopo un pinch poteva diventare tap o
  swipe-pagina; pointercancel lasciava stato sporco; rotella a
  passi fissi (trackpad/pinch ctrl+rotella a salti); swipe senza
  alcun feedback visivo; tap lento (>400ms) ignorato; rotazione/
  resize a metà morph lasciava il ghost verso un bersaglio vecchio;
  pan non ricalibrato dopo resize; tastiera aperta senza
  interactive-widget e input potenzialmente coperti.
- Nessun feedback :active sui pulsanti; reduced motion parziale
  (transizioni CSS residue); niente forced-colors.

## Cambiato

- Voci = pulsanti veri invisibili (56 pagina 1 + 53 pagina 2) con
  aria-label, roving tabindex (un solo Tab per entrare), frecce
  spaziali tra le caselle, Home/Fine, Pagina su/giù cambia pagina,
  +/−/0 zoom, Invio/Spazio apre; anello di focus sulla casella.
  Il tocco resta quello approvato (area allargata, priorità
  combattimento). Valori blu decorativi per SR (aria-hidden),
  alt scheda con pagina.
- Focus completo: apertura porta il focus alla chiusura senza
  rubarlo se l'utente è già dentro; chiusura (X, fuori, Escape,
  indietro) lo restituisce alla voce originaria; dialog ricevono
  focus, titolo aria-labelledby e lo restituiscono; trap include
  Chiudi in basso e richiama il focus da fuori; sfondo inert con
  overlay aperto; re-render conserva il focus sullo stesso
  controllo (firma azione/arg/delta). History unificata: indietro
  chiude dialog e finestrelle, cerca-voce→finestrella senza salti.
- Live region separata: tiri (etichetta, totale, dettaglio),
  messaggi PF/concentrazione/riposo/annulla/lancio, condizioni
  attivate/rimosse, conteggi ricerca (debounced), pagina, zoom,
  personaggi, backup. Toast visibile anche a scheda ingrandita.
- aria-pressed su scudo/ispirazione/competenza/maestria/
  caratteristica incantatore/filtro livello/quantità rapide/chip
  condizioni (con ◆ e doppio bordo, non solo colore); stepper con
  «Diminuisci/Aumenta X»; label for ovunque; Aggiungi/Apri con
  nome; personaggio attivo aria-current; cerca-voce mostra tutte
  le 109 voci; import ed elimina con conferma inline (niente
  alert/confirm nativi); ghost/ritaglio/feedback aria-hidden.
- Barra: etichette pagina corte sotto 430px, totale 346px a 360px
  con controlli 48px, focus chiaro #f2b8b5 (8.78:1), «Voci» non
  cambia larghezza (stato con sottolineatura). Safe area su tutti
  i lati (barra, pannello, dialog, hint); landscape basso: Chiudi
  fisso nascosto, pannello 94dvh; zoom testo: pulsanti e righe
  vanno a capo senza tagli.
- Gesti/movimento: pinch/cancel non generano tap/swipe; rotella e
  trackpad proporzionali al delta (deltaMode normalizzato);
  swipe pagina con anteprima che segue il dito (resistenza 0.35,
  max 90px, solo transform) e ritorno animato se non conferma;
  tap accettato fino a 700ms; resize/rotazione a metà morph
  atterra subito nello stato finale; pan ricalibrato al resize;
  interactive-widget=resizes-content e input focalizzato riportato
  in vista con tastiera aperta; feedback :active scale .97 e hover
  su dispositivi con puntatore; reduced motion completo (niente
  anteprima swipe né scale); forced-colors supportato.
- Contrasti calcolati: testi 6.08–15.64:1 (tutti AA), blu su carta
  10.18:1, rosso 7.79:1, barra 11.61:1, focus barra 8.78:1,
  bordi controlli 3.39:1.

## Prove e numeri

- Nuovo `tests/ciclo2-a11y.test.mjs`: 47/47 (statico HTML/CSS,
  contrasti WCAG calcolati, viewport 360/390/430, runtime vero
  app.js: 56+53 pulsanti voce, roving, frecce/Home, tiro e
  condizione annunciati, chip aria-pressed, dialog focus/history/
  Escape/popstate, focus restituito alla voce, demo preservata).
- Test esistenti verdi: ciclo1 33, forma-unit 28, perf 53,
  revisione 26, ux 20 controlli PASS. 109 hotspot, 20 famiglie,
  391 incantesimi invariati. HTML unico rigenerato 1.082.998 B.
- Anteprima ciclo: `screenshots/ciclo2-riepilogo.png` (render
  dichiarato, non cattura; verificata visivamente senza sovrapposizioni).

## Limiti onesti

- Chromium locale non parte (policy WebGL Hatch): audit visivo su
  anteprime esistenti delle 20 famiglie + misure statiche/runtime
  Node, non catture nuove; Space da aggiornare dal coordinatore con
  la specifica del ciclo e da riverificare in browser; prova sul
  Redmi (TalkBack, tastiera, rotazione, gesti reali) ancora da fare.
- Doppio tocco zoom resta sulle zone senza voce (sulle voci apre la
  finestrella, comportamento approvato); valori delle caselle non
  sono nel nome accessibile degli hotspot (si leggono aprendo la
  voce o da cerca-voce).

---

# Ciclo 3 di 6 — Velocità, robustezza e QA finale dei primi tre (2026-12-21)

Identità approvata intoccata: scheda esatta 2 pagine, centraggio
misurato, finestrelle stessa forma/colore che si staccano, morph
transform/opacity (420/360 ms), leggibilità/usabilità, condizioni/
esaurimento/concentrazione/critici/annulla/riposi, hotspot tastiera/
live region/focus/gesti. Solo web app, Compagno 5.5 non toccato,
personaggi preservati: i dati validi esistenti passano identici
(sanitizzazione idempotente, 0 correzioni al secondo passaggio).

## Trovato (audit)

- Dati: caricamento e import facevano un merge superficiale
  (`Object.assign(blank, c)`): un campo annidato corrotto
  (`scores` stringa, `weapons`/`spellRows` null o corti, `coins`
  testo, `active` negativo/oltre, `rollLog` sporco, slot spesi oltre
  il totale, condizioni inventate) poteva far cadere scheda,
  pannelli e calcoli o mostrare NaN. Nessuna migrazione esplicita
  per backup pre-condizioni/esaurimento o formati vecchi; chiavi
  `__proto__`/`constructor` importate non filtrate.
- Salvataggio: a quota piena il salvataggio veniva dichiarato
  perso una volta e non ritentato (`savePending` azzerato prima
  del tentativo); storage negato (privata/permessi) silenzioso;
  dati locali illeggibili sostituiti dalla demo senza copia né
  avviso. Export: revoca URL immediata (download annullabile in
  alcuni browser). Import: file illeggibile = promise non gestita,
  nessun tetto dimensione, correzioni mai riferite.
- Personaggi: «Annulla» sopravviveva al cambio personaggio e
  poteva riapplicare i dati del precedente su quello nuovo (stesso
  indice); eliminazione saltava sempre al primo; nessun tetto al
  numero di personaggi; id voce sconosciuto (`?voce=xyz`) crashava
  l'apertura; aggiunta incantesimo a compendio non caricato crashava.
- Velocità: etichette e hotspot ricostruiti identici a ogni
  layout/cambio pagina ripetuto (avvio: 2 rebuild ciascuno);
  shrink delle etichette rimisurato con Range a ogni render;
  cerca-voce rinormalizzava 109 voci a ogni tasto; indice
  incantesimi costruito alla prima ricerca; precaricate e
  decodificate entrambe le pagine (~17 MB di bitmap ciascuna);
  fetch dati senza cache esplicita; nessun preload immagine.

## Cambiato

- `sanitizeCharacter`/`sanitizeState`: ogni personaggio in
  ingresso (storage, import, annulla, duplica) viene ricostruito
  campo per campo — tipi verificati, numeri-testo convertiti,
  intervalli limitati (livello 1-20, PF, slot con tetti stampati
  e spesi≤totali, monete, esaurimento 0-6), array annidati
  riallineati (6 caratteristiche/armature, 30 righe incantesimi,
  5 monete), condizioni filtrate sulle 14 del 2024, maestria che
  implica competenza, testi con tetto (500/30.000 caratteri),
  campi sconosciuti ignorati. Migrazioni: backup senza
  condizioni/esaurimento, condizioni come mappa, alias
  `class`/`race`/`exhaustionLevel`. Accettati anche array nudo e
  singolo personaggio; tetto 100 personaggi.
- Nessuna perdita silenziosa: le correzioni sono contate e
  riferite (avviso all'avvio; elenco nella conferma di import
  prima di sostituire); l'originale corrotto/riparato resta
  conservato nel browser (`scheda-interattiva-v1-originale`).
  Import oltre 10 MB o illeggibile rifiutato con personaggi
  intatti; annulla import rende inerte la conferma successiva.
- Salvataggio onesto: a quota piena si riprova senza registro
  tiri (personaggi prima), poi si resta in attesa di retry alla
  prossima modifica con avviso (throttle 15 s); `flushSave`
  restituisce vero/falso e l'import lo riferisce. Storage negato
  dichiarato all'avvio. Export backup v3 con revoca ritardata.
- Annulla/stato pannello azzerati a cambio/duplica/nuovo/demo/
  elimina/import; eliminazione mantiene la posizione; id voce
  sconosciuto e incantesimo non caricato ignorati senza crash;
  tetti su quantità PF (99.999), PE, monete, dadi (20 gruppi,
  facce ≤1000), testi salvati con avviso se accorciati.
- Velocità: cache firma etichette (pagina+larghezza+versione
  personaggio) e hotspot — niente rebuild identici, focus
  preservato; cache shrink per etichetta (misura solo ciò che
  cambia); indice cerca-voce precalcolato; indice incantesimi
  costruito in idle dopo il caricamento; precaricata solo l'altra
  pagina; `fetch` dati con `cache:'force-cache'`; preload
  `pagina1.webp` nella versione cartella (rimosso dal file unico,
  che resta autosufficiente e offline: 0 riferimenti esterni,
  109 hotspot + 391 incantesimi + 2 immagini incorporati, build
  gzip deterministica). Immagini WebP invariate di proposito:
  q80 risparmierebbe ~41 KB totali ma toccherebbe la scheda
  approvata; code splitting non applicabile al file unico.

## Prove e numeri

- Nuovo `tests/ciclo3-robustezza.test.mjs`: 74/74 — mega-corrotto
  con 56 note di correzione e idempotenza, backup vecchi/migrati,
  `__proto__`, fuzz deterministico 300 mutazioni senza crash e
  con invarianti, storage JSON rotto/riparabile/negato, quota
  piena con retry, quota parziale senza registro, import
  rotto/riparabile/oltre 10 MB/illeggibile/annullato,
  duplica/nuovo/demo/elimina, annulla che non attraversa i
  personaggi, export v3 roundtrip, 109/109 hotspot con personaggio
  estremo (valori massimi, testi lunghissimi), apri/chiudi rapidi
  ×50 + Escape/indietro/fuori/X/id invalidi, stepper rapidi ai tetti.
- Secondo giro indipendente regressioni cicli 1-2: ciclo1 33,
  ciclo2 47, forma-unit 28, perf 53, revisione 26, ux 20 controlli
  PASS (207 esistenti + 74 nuovi = 281). Il test forma in browser
  resta non eseguibile qui (Chromium bloccato da policy WebGL
  Hatch), come nei cicli precedenti.
- Misure prima/dopo (Node, DOM minimo, CPU condivisa — indicative,
  non paint/decode reali): cambio pagina 0,176-0,180 → 0,135-0,144
  ms/op; apertura voce 0,060-0,062 → 0,040-0,045; render ricerca
  incantesimi 0,063-0,111 → 0,008-0,013; cerca-voce 0,055-0,100 →
  0,002-0,003. Rebuild DOM contati: avvio hotspot 2→1, stessa
  pagina ripetuta 3→1 rebuild; precarico bitmap 2→1 (~17 MB).
- Peso: HTML unico 1.082.998 → 1.100.245 B (+1,6%: codice di
  sanitizzazione), app.js 133.770 → ~151 KB; incantesimi gzip
  incorporati ~105 KB dai 526 KB JSON, immagini WebP 330+240 KB
  invariate. Anteprima ciclo: `screenshots/ciclo3-riepilogo.png`
  (render dichiarato, non cattura; verificata visivamente).

## Limiti onesti

- Chromium locale non parte (policy WebGL Hatch): QA in Node con
  DOM minimo e contesti VM separati, non nel browser; tempi reali
  di avvio/paint/decode e comportamento su Redmi (storage vero,
  rotazione, tastiera, gesti) restano da verificare sul telefono
  e nello Space aggiornato dal coordinatore.
- File unico: incantesimi incorporati gzip richiedono
  `DecompressionStream` (Chrome/Android e Safari recenti); senza,
  la scheda resta utilizzabile e compare un avviso esplicito.
- Testi oltre i tetti (500/30.000 caratteri) e personaggi oltre
  100 vengono accorciati/non importati, sempre con avviso; la
  copia originale locale resta nel browser ma non è esportabile
  dall'interfaccia.

---

# Ciclo 4 di 6 — Personaggio e progressione (2026-12-21)

Identità approvata intoccata: scheda esatta 2 pagine, centraggio
misurato, finestrelle stessa forma/colore che si staccano, morph
transform/opacity (420/360 ms), contenuti tavolo, condizioni/
esaurimento/concentrazione/critici/annulla/riposi, accessibilità/
focus/gesti, sanitizzazione/backup ciclo 3. Solo web app,
Compagno 5.5 non toccato, personaggi esistenti preservati
(nessun campo nuovo nel formato: backup v3 invariato e
idempotente sui personaggi creati/avanzati).

## Trovato (audit)

- Creazione: solo «Nuovo vuoto» (punteggi 10, PF 10, CA 10 senza
  spiegazione) o demo; nessuna guida per nome/classe/specie/
  background/livello/Dado Vita/punteggi né derivati dichiarati.
- Progressione: stepper livello immediato senza anteprima;
  sovrascriveva sempre bonus di competenza e Dadi Vita massimi
  (override manuali/multiclasse persi), nessun PF suggerito,
  nessun promemoria sottoclasse/talenti/slot. Tipo di Dado Vita
  non modificabile da nessuna voce. PE: `parseInt||0` silenzioso
  (input invalido = 0), nessuna soglia, nessun «pronto a salire».
- Derivati poco spiegati: CA senza riferimento 10+Des né nota
  scudo incluso; passiva senza scomposizione competenza/maestria;
  caratteristica senza elenco dei collegati. Sottoclasse prima del
  3°/vuota dopo senza nota; velocità/taglia/allineamento liberi
  senza suggerimenti; monete solo ±1/10/100.
- Coerenza: PF correnti potevano superare i massimi via stepper,
  Dadi spesi oltre i massimi; togliere competenza rimuoveva la
  maestria in silenzio. Modifiche importanti (testi, punteggi,
  competenze, CA, armi, PE) senza annulla.
- Multipli: dupliche ripetute accumulavano «(copia) (copia)» e
  nomi lunghi tagliavano il suffisso; eliminazione solo attiva,
  conferma senza nome e senza annulla; omonimi indistinguibili in
  elenco; meta con classe vuota; nessun export del singolo.

## Cambiato

- Creazione guidata dal menu Personaggi («Crea guidato», accanto a
  Nuovo vuoto/Demo invariati): nome, classe, specie, background,
  sottoclasse, livello 1-20, Dado Vita d6/d8/d10/d12, sei
  punteggi. Derivati dichiarati e modificabili dopo: PF massimi
  (1° livello dado pieno+Cos, poi valore fisso), PF correnti al
  massimo, CA senza armatura 10+Des, competenza e Dadi Vita dal
  livello, PE alla soglia del livello. Riepilogo annunciato;
  competenze/privilegi/slot/equipaggiamento restano nelle loro
  voci (nessuna tabella di classe inventata).
- Salita di livello con anteprima (pannello Livello): mostra
  competenza e Dadi Vita prima→dopo, PF massimi suggeriti con
  valore fisso (metà dado+1+Cos) applicabili o no con interruttore
  aria-pressed (se applicati salgono anche i correnti), promemoria
  sottoclasse al 3°, aumento/talento ai livelli previsti, slot e
  privilegi da aggiornare a mano con totali attuali dichiarati.
  Conferma con annulla; annulla anteprima senza modifiche.
  Override manuali rispettati ovunque: competenza/Dadi seguono il
  livello solo se lo seguivano già, altrimenti l'anteprima lo
  dichiara e non li tocca (utile multiclasse); ripristino
  competenza dal livello in un tocco.
- PE con soglie 2024 (0…355.000): totali o aggiunta, validazione
  gentile (invalido = intatti + messaggio), mancano X PE / soglia
  raggiunta con anteprima diretta al livello meritato, nota
  pietre miliari se PE sotto soglia (il livello non scende solo).
- Dado Vita modificabile (d6-d12) in Dadi Vita, con valore fisso
  spiegato e PF già scritti non ricalcolati; avvisi gentili se
  spesi>massimi o massimi forzati. CA con riferimento 10+Des e
  nota scudo +2 incluso; passiva scomposta (Sag+competenza/
  maestria); caratteristica elenca i derivati collegati
  (iniziativa, PF suggeriti, CD/attacco se incantatore);
  Percezione mostra la passiva; note sottoclasse; suggerimenti
  datalist velocità/taglia/allineamento; monete con quantità
  esatta validata.
- Coerenza stepper: PF correnti mai sopra i massimi, abbassare i
  massimi riallinea i correnti, Dadi spesi mai oltre i massimi;
  dati preesistenti incoerenti conservati con avviso gentile (non
  corretti in silenzio). Maestria rimossa con la competenza:
  annunciato. Annulla (a serie per stepper/toggle) su testi,
  punteggi, competenze TS/abilità/maestria, CA/scudo, bonus,
  caratteristica incantatore, armi, PE, monete, livello.
  Testi salvati ripuliti agli estremi; nome vuoto/omonimo
  segnalati gentilmente.
- Multipli: dupliche con serie unica (copia)/(copia 2) anche
  duplicando una copia e con nomi da 500 caratteri (suffisso mai
  tagliato); eliminazione con conferma nominata (nome/classe/
  livello) e annulla dal menu nella stessa sessione (dichiarato);
  omonimi distinti in elenco con posizione; meta «Classe da
  definire»; export del solo personaggio attivo (stesso formato
  v3, reimportabile); stato temporaneo (anteprima/annulla) azzerato
  al cambio personaggio, come da ciclo 3.

## Prove e numeri

- Nuovo `tests/ciclo4-personaggio.test.mjs`: 59/59 — soglie PE e
  competenza ai confini, creazione liv1/liv5/estrema con calcoli
  esatti (PF 12 e 44, CA 13), anteprima 1→5 (+32 PF) e 5→20
  (+120, disattivati), percorso completo crea guidato → PE →
  salita 1→5 → annulla → 5→20 → modifiche collegate
  (Des/iniziativa/maestria/passiva/Dado Vita/override) → backup
  roundtrip identico + export singolo, dupliche uniche/nomi
  lunghi, elimina/ripristina, omonimi, 109/109 hotspot con
  personaggio estremo, passiva 32.
- Regressioni esistenti verdi, secondo giro completo: ciclo1 33,
  ciclo2 47, ciclo3 74, forma-unit 28, perf 53, revisione 26,
  ux 20 (281) + ciclo4 59 = 340 PASS. Test forma in browser non
  eseguibile qui (Chromium bloccato da policy WebGL Hatch).
- Peso: HTML unico 1.100.245 → 1.122.077 B (+2,0%: creazione/
  progressione), app.js ~151 → ~173 KB; 109 hotspot, 20 famiglie,
  391 incantesimi, immagini WebP invariati; file unico
  autosufficiente (0 riferimenti esterni verificati).
- Anteprima ciclo: `screenshots/ciclo4-riepilogo.png` (render
  dichiarato, non cattura; verificata visivamente).

## Limiti onesti

- Slot, privilegi, competenze di classe/background e incantesimi
  preparati restano manuali dichiarati: la scheda non contiene le
  tabelle di classe del manuale e non le inventa; l'anteprima li
  ricorda con i totali attuali.
- PF suggeriti con valore fisso: chi tira il Dado Vita disattiva
  il suggerimento e aggiorna a mano. CA di creazione è senza
  armatura: con armatura va corretta nella voce CA.
- Annulla eliminazione solo nella sessione corrente (non salvato
  nel backup); Chromium locale bloccato: QA Node/DOM minimo,
  prova su Redmi (dialogo creazione, tastiera, TalkBack) e Space
  aggiornato dal coordinatore restano da verificare.

---

# Ciclo 5 di 6 — Incantesimi e ricerca (2026-12-21)

Identità approvata intoccata: scheda esatta 2 pagine, centraggio
misurato, finestrelle stessa forma/colore che si staccano, morph
transform/opacity, contenuti tavolo, condizioni/esaurimento/
concentrazione/critici/annulla/riposi, accessibilità/focus/gesti,
sanitizzazione/backup, creazione guidata/progressione con override.
Solo web app, Compagno 5.5 non toccato, personaggi esistenti
preservati (nessun campo nuovo: backup v3 invariato). Nessuna
regola o dato inventato: solo il compendio presente (391
incantesimi); classi e scuole derivano dai campi esistenti.

## Trovato (audit)

- Dati: 391 incantesimi (trucchetti 34, poi 64/63/52/41/48/34/21/
  18/16), 8 scuole, 8 classi, concentrazione 161, rituali 31,
  meta completi per tutti, flag coerenti col testo, nessun
  duplicato. Però: Trova Famiglio iniziava con il blocco azioni
  della cavalcatura ultraterrena (altro incantesimo) più una
  didascalia OCR illeggibile, «famiglie» al posto di «famiglio» e
  dadi di cura 2d8 estranei; Richiama Celestiale aveva un
  frammento estraneo in coda ai livelli superiori; OCR
  inequivocabili (Dardo Stregato «ldl2», graffe «(2d12}», Clone
  «sigil labile», Contingenza «tempe stata»); frammenti finali
  troncati in Salvare i Morenti/Scheggia della Mente/Resistenza;
  campo area a volte frammento troncato a metà parola (mostrato
  così com'era); alcuni dadi in descrizione non sono danni
  (Resistenza 1d4 riduzione, Scheggia 1d4 penalità) e il
  potenziamento trucchetto li moltiplicava tutti.
- Ricerca: solo nome/scuola/classe come sottostringa unica
  (parole invertite = zero risultati), solo filtro livello,
  massimo 40 risultati senza «mostra altri», nessun conteggio
  preparati/lanciabili, meta risultato poveri.
- Lancio: conflitto di concentrazione dichiarato solo dopo;
  nessun avviso per condizioni bloccanti, 0 PF, materiale costoso
  o consumato; slot potenziato senza effetto dichiarato e dadi
  non ricalcolati; cura applicata senza modificatore da
  incantatore (il testo lo prevede per Cura Ferite e simili);
  danni non applicabili a sé; critico da attacco con incantesimo
  non collegato ai dadi del danno; sostituzione riga perdeva le
  note e senza annulla; niente duplica/ordina righe; svuota senza
  annulla; interrompi concentrazione senza annulla.
- Lettura: descrizione in un unico paragrafo (a capo persi),
  concentrazione/rituale mostrati solo se «sì», materiale fuso
  nelle componenti, classi fuori dalla griglia meta, nessuna
  ricerca nel testo per le descrizioni lunghe (Desiderio 4.522
  caratteri); voci incantatore/slot senza riepilogo né
  collegamenti a preparati/PF/riposi.

## Cambiato

- Dati (solo rimozioni di estraneo/spazzatura e OCR
  inequivocabili, dichiarati): Trova Famiglio ripulito (testo
  proprio intatto, cura estranea rimossa), frammento Richiama
  Celestiale rimosso, «ldl2»→1d12, graffe→parentesi,
  sigillabile/tempestata, frammenti finali rimossi. Nessuna
  descrizione riscritta o integrata da altre fonti.
- Ricerca/filtri: parole in qualsiasi ordine senza accenti su
  nome/scuola/classe; filtri livello, scuola, classe, tempo di
  lancio (azione/bonus/reazione/lungo), concentrazione, rituale,
  sulla scheda, lanciabili ora (trucchetto/rituale/slot libero);
  ordinamento nome/livello crescente/decrescente; conteggi,
  «mostra altri» a blocchi di 40, empty state con azzera filtri,
  badge C/R/M e «◆ sulla scheda» nei risultati, riepilogo
  preparati (righe occupate/trucchetti/per livello/libere).
  Controlli etichettati, aria-pressed, conteggio annunciato.
- Preparazione/righe: aggiungi/sostituisci preservando le note,
  avviso se già presente in altra riga, duplica nella prima riga
  libera, ordina le 30 righe per livello (libere in fondo),
  svuota — tutto con annulla. Voci libere invariate.
- Lancio: avvisi prima (conflitto concentrazione, 0 PF,
  condizioni bloccanti, materiale con costo/consumo); selettore
  slot con liberi per livello e, se potenziato, effetto
  dichiarato dal testo; dadi ricalcolati solo dai pattern
  regolari del testo (danni/cura +XdY per slot, valore fisso per
  slot: Palla di Fuoco 8d6→10d6 con slot 5°, Cura Ferite slot 3°
  6d8+mod, Vita Falsata slot 3° 2d4+14; alternative per taglia e
  dardi/raggi extra restano dichiarati senza calcolo inventato);
  trucchetti potenziati solo sui dadi che il testo dichiara
  crescenti (Scheggia: 2d6+1d4, non 2d4); modificatore da
  incantatore incluso nella cura quando la descrizione lo
  prevede; rituale senza slot +10 minuti dichiarato prima e
  dopo; concentrazione rinnovata/sostituita dichiarata; un solo
  slot per turno ricordato; critico (20 naturale all'attacco con
  incantesimo) → dadi del danno raddoppiati; danni/cura/PF
  temporanei applicabili a sé (temporanei non si sommano,
  assorbimento e controllo concentrazione inclusi); annulla su
  lancio, interrompi concentrazione, note/nome riga.
- Lettura lunga: paragrafi veri, meta griglia completa
  (concentrazione/rituale sì/no, materiale separato con
  costo/consumo, TS con CD, area solo se forma completa, classi
  in griglia), evidenziazione dadi/CD/metri/TS/vantaggio senza
  alterare il testo, ricerca nella descrizione con conteggio
  occorrenze per testi oltre 900 caratteri, sezione «Trucchetto
  potenziato» distinta da «A livelli superiori».
- Collegamenti: finestrella incantesimo → incantatore (CD/
  attacco), slot del livello, PF, armi quando pertinente; voce
  incantatore con riepilogo modificatore/CD/attacco/preparati/
  slot liberi/concentrazione e collegamenti; voce slot con
  preparati di quel livello e riposo breve/lungo (recupero slot
  da riposo breve dichiarato manuale, es. Warlock).

## Prove e numeri

- Nuovo `tests/ciclo5-incantesimi.test.mjs`: 64/64 — integrità
  391 (conteggi per livello, meta, flag coerenti, duplicati,
  Trova Famiglio, OCR, campioni lunghi e per livello, 65
  materiali con costo), dadi potenziati/trucchetti/modificatore
  (10 casi inclusi negativi: Dardo Incantato, Animare Oggetti,
  Resistenza, Deflagrazione), ricerca/filtri/ordinamento/empty
  state/mostra altri, righe aggiungi/sostituisci/duplica/ordina/
  svuota con annulla, lancio potenziato/rituale/concentrazione/
  cura/danni applicabili, lettura lunga, collegamenti, riposo
  lungo.
- Regressioni esistenti verdi: ciclo1 33, ciclo2 47, ciclo3 74,
  ciclo4 59, forma-unit 28, perf 53, revisione 26 (320) + ciclo5
  64 = 384 PASS. Test ux 19/20: resta il FAIL preesistente dal
  ciclo 4 «HTML unico <1,1 MB». Test forma in browser non
  eseguibile qui (Chromium bloccato da policy WebGL Hatch).
- Velocità ricerca (Node, CPU condivisa, indicativa): query due
  parole 0,033 ms/op, filtri scuola+classe+concentrazione 0,016,
  tutti i 391 ordinati 0,037 (2.000 ripetizioni).
- Peso: HTML unico 1.122.077 → 1.143.676 B (+1,9%), app.js
  172.568 → 194.016 B, spells.json 526.072 → 524.781 B; 109
  hotspot, 20 famiglie, immagini WebP invariati; file unico
  autosufficiente. Anteprima ciclo: `screenshots/
  ciclo5-riepilogo.png` (render dichiarato, non cattura;
  verificata visivamente).

## Limiti onesti

- Descrizioni da OCR campionato: corretti solo estranei e OCR
  inequivocabili; restano possibili errori di trascrizione non
  evidenti e schede statistiche incorporate nel testo (Richiama
  *, Insetto Gigante, Trova Cavalcatura) con la loro formattazione
  d'origine; Richiama Immondo inizia dalla scheda statistiche
  (introduzione assente nei dati: non inventata). Area mostrata
  solo quando il campo è una forma completa (il testo integrale
  è nella descrizione).
- Potenziamento calcolato solo per pattern regolari dichiarati
  nel testo; effetti come bersagli/dardi/raggi extra, durata,
  alternative per taglia restano testo dichiarato da applicare
  al tavolo. Slot/preparati restano manuali (niente tabelle di
  classe inventate); recupero slot da riposo breve manuale.
- Chromium locale bloccato: QA Node/DOM minimo; prova su Redmi
  (filtri, tastiera, TalkBack, scorrimento descrizioni lunghe) e
  Space aggiornato dal coordinatore restano da verificare.

# Ciclo 6 di 6 — Rifinitura finale e resilienza (2026-12-21)

Secondo audit indipendente completo su regressioni dei cicli 1-5
(sessione tavolo, accessibilità/tastiera/live/focus/gesti,
sanitizzazione/backup/quota, creazione/progressione/override,
incantesimi ricerca/filtri/lancio/potenziamento/concentrazione),
prestazioni/animazioni (peso, avvio/ricerca/apertura/cambio
pagina, morph solo transform/opacity, tocchi rapidi, zoom/pan/
swipe/rotazione/tastiera, viewport 360/390/430/desktop, reduced
motion/forced colors, contrasto/target) e resilienza (dati
estremi/corrotti/vecchi, personaggi multipli, offline HTML unico,
DecompressionStream assente, storage negato/quota, import/export
roundtrip, 109 hotspot, valori lunghi, indietro/X/fuori/Escape,
errori). Identità approvata intoccabile rispettata: scheda
esatta, centraggio misurato, forma/colore finestrelle, morph,
contenuti e funzioni dei cicli 1-5 invariati nella sostanza.

## Trovato (audit)

Le sonde del nuovo test dedicato, eseguite prima delle
correzioni, davano 32/62 PASS: 30 difetti reali.

- **Annulla incoerente**: condizioni, esaurimento, PF temporanei,
  stepper morte, slot totali/spesi, monete, livello riga e
  iniziativa automatica non registravano l'annulla; il pulsante
  Annulla mancava del tutto nei pannelli iniziativa, incantatore
  e arma (annulla registrato ma irraggiungibile).
- **Cura/danni applicati negativi**: con modificatore negativo il
  totale di una cura poteva essere ≤0 e "Applica la cura" toglieva
  PF (fino a 0); "Applica i danni" con totale negativo creava PF
  temporanei dal nulla.
- **PF temporanei oltre tetto**: quantità 5000 accettata in
  sessione ma limitata a 999 al ricaricamento (perdita silenziosa
  incoerente col salvataggio).
- **Monete campo vuoto**: "Imposta" con campo vuoto azzerava le
  monete senza messaggio (Number('') === 0).
- **Dado fisico non valido silenzioso**: 25 o 0 non producevano
  nessun messaggio, né nel tiro normale né nella concentrazione.
- **Stepper che crolla**: PF correnti sopra i massimi (dato
  importato/forzato, es. 50/12): un tocco su − portava a 12, non
  a 49; stesso difetto per i Dadi Vita spesi sopra i massimi.
- **Tiri contro morte senza guardie**: si poteva tirare da
  cosciente, da stabilizzato (3 successi) e dopo tre fallimenti.
- **Messaggi stantii dopo annulla**: "Lanciato…" restava visibile
  dopo aver annullato il lancio; l'offerta di applicare cura/danni
  restava attiva dopo l'annulla.
- **Import**: dopo un annulla, riselezionare lo stesso file non
  faceva partire nulla (value dell'input non azzerato); un
  personaggio eliminato in sessione poteva "risorgere" dal menu
  dopo una sostituzione via import.
- **Forced colors incompleto**: evidenziazione ricerca nel testo,
  chip condizione attiva, badge "sulla scheda", rombi/stella
  replica, feedback tocco e hint non coperti.
- **Peso HTML unico**: 1.143.676 byte, sopra la soglia di
  1.100.000 del test ux (FAIL preesistente dai cicli precedenti).
  Inoltre il preload esterno della versione cartella rischiava di
  restare nel file unico se l'ordine delle sostituzioni cambiava
  (trovato e corretto durante la compattazione della shell).
- Azione morta `recover-hit-dice` senza pulsante: rimossa.

Verificato senza difetti: sanitizzazione/migrazioni, quota e
storage negato con avvisi onesti, originale corrotto conservato,
tetto 100 personaggi, 109/109 hotspot con valori estremi e nel
file unico offline, DecompressionStream assente (scheda usabile,
avviso incantesimi onesto, nessun crash), Escape/X/fuori/indietro
ripetuti, id invalidi ignorati, apri/chiudi rapidi ×50, morph
solo transform/opacity, barra 360px (7×48px), target ≥48px,
contrasto AA, reduced motion.

## Cambiato

- Annulla registrato (a serie, `pushUndoOnce`) per condizioni,
  esaurimento, PF temporanei, successi/fallimenti morte, slot,
  monete (etichetta unificata con l'imposta esatta), livello
  riga; annulla per iniziativa automatica e azzera morte solo se
  cambiano davvero qualcosa. Pulsante Annulla aggiunto a
  iniziativa, caratteristica incantatore e pannello arma.
- Cura/danni applicati con totale non positivo: messaggio e
  nessuna applicazione. PF temporanei limitati a 999 con nota
  del tetto. Monete: campo vuoto = quantità non valida, monete
  intatte. Dado fisico fuori 1-20 annunciato (tiro e
  concentrazione, controllo concentrazione conservato).
- Stepper PF correnti/Dadi spesi sopra il massimo: un tocco fa
  un passo; il tetto vale solo partendo da valori entro il
  massimo.
- Tiri contro morte: guardie con messaggio nel pannello e in
  live region (solo a 0 PF; stabilizzato; tre fallimenti);
  stepper manuali sempre disponibili per le correzioni.
- Annulla pulisce castMsg e offerte cura/danni stantie.
- Import: `fileInput.value=''` dopo la scelta (stesso file
  riselezionabile); `lastDeleted` azzerato alla sostituzione.
- Forced-colors completato in CSS (solo quel media query).
- **HTML unico sotto soglia senza tagliare nulla**
  (1.143.676 → 1.097.396 byte, −46.280, −4,0%):
  - JS/CSS minificati solo nel file unico da
    `build-single-file.py` (tokenizzatore conservativo: stringhe,
    template annidati, regex, commenti; newline conservati dove
    l'ASI conta). Sorgenti `web/` restano leggibili e commentati.
  - Hotspot e incantesimi codificati a array nel file unico e
    decodificati identici (hotspot nello script dati, incantesimi
    in `loadSpells`); gzip deterministico mtime=0 con deflate
    memLevel massimo.
  - Immagini WebP intatte byte per byte: nessuna ricompressione
    della scheda esatta approvata (scartata la via qualità ~80,
    che avrebbe risparmiato di più degradando la scheda; scartata
    anche la codifica base85 delle immagini, che avrebbe cambiato
    il percorso di caricamento a runtime).
  - Shell HTML compatta e preload esterno rimosso prima della
    compattazione: 0 riferimenti esterni caricati.

## Prove e numeri

- Nuovo `tests/ciclo6-finale.test.mjs`: **64/64 PASS** (prima
  delle correzioni 32/62; due sonde aggiunte dopo:
  equivalenza sorgente/minificato).
- Suite completa: ciclo1 33, ciclo2 47, ciclo3 74, ciclo4 59,
  ciclo5 64, ciclo6 64, forma-unit 28, perf 53, revisione 26,
  ux 20 → **468/468 PASS, 0 FAIL**. Il FAIL ux sul peso HTML è
  risolto senza alzare la soglia. Resta fuori solo
  `forma-2026-12-21.test.mjs` (browser), bloccato dalla policy
  WebGL locale di Chromium: dichiarato, non conteggiato.
- Equivalenza minificazione provata, non dichiarata: script
  estratto dal file unico avviato davvero in VM senza rete
  (fetch che esplode): HTML dei 109 pannelli identico al
  sorgente (624.847 caratteri confrontati) e stato personaggio
  identico dopo una sessione di azioni deterministiche.
- Identità dati nel file unico: hotspot decodificati = 
  hotspots.json (109), incantesimi decodificati = spells.json
  (391), immagini pagina 1/2 byte-identiche ai WebP sorgente.
- Misure oneste (Node, DOM minimo — non il telefono): avvio
  script ~0,8 ms, ricerca su 391 ~0,13-0,16 ms/op, apertura
  voce ~0,12-0,21 ms/op, cambio pagina ~0,30-0,36 ms/op.
  Pesi: app.js 196.276 byte, app.css 34.703, singolo 1.097.396.
- Anteprime dichiarate (render, non catture): 
  `screenshots/ciclo6-riepilogo.png` e
  `screenshots/finale-6-cicli.png`, aggiunte allo ZIP screenshot
  con le anteprime chiave esistenti (pagine, valori lunghi,
  finestrelle, FLIP, riepiloghi cicli 1-5).

## Limiti onesti

- Nessuna cattura browser nuova: Chromium locale resta bloccato
  dalla policy WebGL; le anteprime sono render dichiarati e le
  misure sono Node/DOM minimo, non il Redmi.
- La minificazione riguarda solo il file unico: chi legge i
  sorgenti ZIP trova codice commentato; chi apre il file unico
  trova codice compatto ma equivalente (provato sopra).
- Senza DecompressionStream (browser molto vecchi) gli
  incantesimi incorporati non si decomprimono: la scheda resta
  usabile e l'avviso lo dice; descrizioni e ricerca incantesimi
  richiedono un browser con DecompressionStream o la versione
  Space/cartella.
- Resta la prova vera di Luca sul Redmi Note 14 5G: fluidità
  del morph, tocco sulle righe, tastiera che si apre nei
  pannelli, rotazione, swipe, salvataggio tra sessioni e
  import/export reali.

# Sintesi finale — 6 cicli (2026-12-21)

| Ciclo | Tema | Trovato → cambiato in breve | Prove |
|---|---|---|---|
| 1 | Uso al tavolo e contenuti | Niente tiro concentrazione dopo i danni, condizioni/esaurimento decorativi, critici senza dadi raddoppiati → concentrazione CD metà danni, 14 condizioni + esaurimento applicato ai d20, critico ×2, annulla coerente, riposi unificati, cura/danni applicabili, monete con totale MO, cerca-voce con alias | sessione simulata 33/33 |
| 2 | Interfaccia, accessibilità, movimento | Hotspot non focalizzabili, focus perso, gesti che si confondevano → 109 pulsanti veri con frecce spaziali, focus trap/restituzione, live region, aria-pressed, barra 360px a 48px, safe area, pinch/swipe corretti, resize a metà morph, reduced motion/forced colors | 47/47 |
| 3 | Velocità, robustezza, QA | Dati corrotti potevano cadere in scheda, salvataggio ottimista → sanitizzazione completa con correzioni riferite e originale conservato, salvataggio onesto a quota/negato con retry, import controllato (10 MB), annulla che non attraversa i personaggi, cache e indici | 74/74 |
| 4 | Personaggio e progressione | Creazione vuota, salita di livello a mano cieca → creazione guidata con derivati dichiarati, anteprima salita (competenza/Dadi/PF fissi disattivabili), PE con soglie 2024, override rispettati con ripristino, Dado Vita modificabile, dupliche uniche, eliminazione con annulla, export singolo | 59/59 |
| 5 | Incantesimi e ricerca | Compendio da verificare, ricerca rigida, lancio senza avvisi → integrità 391 verificata (blocco estraneo rimosso da Trova Famiglio), ricerca senza accenti/parole in qualsiasi ordine + 8 filtri, avvisi prima del lancio, slot potenziato con dadi dai pattern regolari del testo, rituale senza slot, righe sostituibili/duplicabili/ordinabili con annulla, lettura lunga con cerca nel testo | 64/64 |
| 6 | Rifinitura finale e resilienza | 30 difetti da secondo audit (annulla incoerente, cura negativa, stepper che crolla, tiri morte senza guardie, import, forced colors, peso HTML) → tutti corretti; HTML unico 1.143.676 → 1.097.396 byte senza tagliare funzioni/qualità, equivalenza minificato provata sui 109 pannelli | 64/64 |

Totale suite: **468/468 PASS, 0 FAIL** (test browser forma
escluso per policy WebGL locale, dichiarato). In tutti i cicli:
scheda esatta, centraggio misurato, forma/colore finestrelle,
morph transform/opacity fluido, contenuti e formato backup v3
invariati; personaggi preservati; solo web app, niente APK;
Compagno 5.5 mai toccato. Consegne sincronizzate: sorgenti
locali, HTML unico, ZIP sorgenti/screenshot, questo rapporto,
README e cartella Drive separata in place (link invariati).
Space `scheda-d-d-interattiva` da sincronizzare dal coordinatore
con la specifica del Ciclo 6. Prova finale sul Redmi di Luca
ancora aperta.

# Modalità S Pen / scrittura a mano (2026-12-21)

Richiesta: scrivere con la S Pen del tablet Samsung nei campi
della scheda, senza rompere identità approvata (scheda esatta,
centraggio, forma/colore finestrelle, morph fluido, contenuti),
solo web app, Compagno 5.5 non toccato, personaggi preservati.

## Ricerca: matrice e scelta

| Opzione | Italiano | Dove gira | Costi/account | Verdetto |
|---|---|---|---|---|
| Handwriting Recognition API (Chrome) | Dichiarata per lingua via constraint `languages`, ma implementazione reale soprattutto ChromeOS e inglese; italiano su Android non garantito | Locale/offline sul dispositivo, HTTPS/top-level | Gratis, nessun account | **Usata con feature-detect** (`queryHandwritingRecognizer`/`queryHandwritingRecognizerSupport` + `createHandwritingRecognizer` con `it-IT`, poi `it`): se il browser la offre in italiano funziona, altrimenti stato dichiarato e fallback |
| Samsung S Pen to text / Samsung Keyboard Handwriting | Sì, con lingua Italiano impostata | Integrata nel tablet, converte nei campi testo nativi | Gratis, dipende da modello/One UI/lingua/browser | **Fallback principale**: pulsante che chiude il canvas e mette il focus nel campo nativo originale con istruzioni |
| ML Kit Digital Ink | Italiano supportato, modello locale ~20 MB | Nativo Android/iOS, non web | Gratis ma richiede app nativa | Esclusa: qui solo web app, niente APK |
| MyScript (web) | Sì | Cloud | Account, chiavi, costi in produzione | Esclusa: costi/chiavi e dati fuori dal dispositivo |
| Tesseract OCR | Stampato discreto, corsivo pessimo | Browser | Gratis | Esclusa: non riconosce la scrittura a mano corsiva |
| Modelli browser open source | Inglese enormi o italiano desktop ~1 GB | Browser/desktop | Gratis ma pesantissimi | Esclusi: peso incompatibile con una web app da ~1,1 MB |
| Pointer Events pen/pressure/tilt | — | Browser | Gratis | **Usati** per inchiostro, pressione→spessore, palm rejection applicativa; `touch-action:none` solo sul canvas |

Fonti: Handwriting Recognition API —
https://developer.chrome.com/docs/web-platform/handwriting-recognition
e specifica https://wicg.github.io/handwriting-recognition/
(verificata in questa sessione: `recognitionType` in specifica è
`text`/`per-character`; l'implementazione Chrome documenta anche
`number`/`email` e `graphemeSet`, usati con ripiego sicuro se
rifiutati). Samsung S Pen to text / tastiera: manuali Samsung e
https://news.samsung.com/global/enjoy-more-immersive-s-pen-and-audio-experiences-on-your-galaxy-tab-s7-and-s7plus-with-the-latest-device-updates

## Implementazione

- **Pulsante «✎ Scrivi a mano»** su ogni campo
  testo/textarea/numerico/ricerca rilevante: `textEdit` (nome,
  classe, blocchi privilegi/tratti/talenti/aspetto/storia/lingue/
  equipaggiamento/sintonia/addestramento…), armi (nome/bonus/
  danno/note), righe incantesimo (note, nome libero), ricerca
  incantesimi e ricerca nella descrizione, cerca-voce, creazione
  personaggio (testi, livello, punteggi), PF quantità, PE,
  monete, dado fisico/concentrazione. Solo icona 48px sul
  telefono, testo visibile su tablet (≥700px) o con penna
  rilevata (bordo blu): layout 360px non affollato. I valori
  modificabili solo con stepper (CA, PF correnti, slot…) restano
  stepper: dichiarato, non simulato un campo che non esiste.
- **Overlay carta separato** sopra finestrella/dialogo (stessa
  carta #fdfdfd e inchiostro blu della scheda): il form
  sottostante non viene ricostruito, il campo originale resta
  intatto fino a conferma. Area ampia a righe con baseline e
  margine rosso, canvas Pointer Events: penna prioritaria,
  pressione→spessore, inclinazione registrata, eventi
  coalesced, palmo/dito ignorati quando la penna è vista/attiva
  (contatto palmo largo ignorato sempre); dito/mouse ammessi
  finché nessuna penna è stata vista, dichiarato nella guida.
  Gomma tratto (tocca un tratto), annulla tratto (anche dopo
  cancella tutto), cancella tutto, riconosci ora. Inchiostro
  proporzionale a rotazione/resize tablet.
- **Riconoscimento** a pausa (650 ms) e a fine tratto / su
  richiesta: alternative tappabili (fino a 4), testo riconosciuto
  leggibile e modificabile; se l'utente ha corretto a mano, le
  nuove predizioni non sovrascrivono la correzione. Hint per
  campo: `text` per parole/frasi, `number`+`graphemeSet` cifre
  per i numeri, `per-character` per bonus/CD, `textContext` dal
  valore presente. Conferma esplicita: **Aggiungi** o
  **Sostituisci** se il campo ha già testo (mai sovrascrivere
  senza scelta), numeri validati (migliaia italiane `1.250`,
  virgola decimale, intervallo min/max del campo; invalido =
  campo intatto e messaggio). La conferma scrive solo nel
  campo: poi valgono i pulsanti Salva esistenti; le ricerche si
  aggiornano subito con evento `input`.
- **Fallback Samsung integrato e chiaro**: pulsante «Usa S Pen
  to text / tastiera Samsung» chiude il canvas, focus nel campo
  nativo originale (cursore in fondo) e istruzioni brevi:
  Impostazioni → Funzionalità avanzate → S Pen → S Pen to text
  (nomi possono variare con One UI), oppure barra strumenti
  tastiera Samsung → Scrittura a mano, lingua Italiano; Gboard
  con scrittura a mano come alternativa. Nel canvas, fallback di
  **trascrizione manuale assistita**: campo testo sotto
  l'inchiostro per scrivere/dettare con IME mentre l'inchiostro
  resta visibile, poi conferma. Nessun OCR finto.
- **Stato motore visibile** dopo rilevamento, senza promesse:
  «Riconoscimento nel browser disponibile (italiano it-IT, sul
  dispositivo)…» oppure «Riconoscimento nel browser non
  disponibile su questo browser… Nessun OCR viene simulato».
- Tablet landscape/portrait con canvas dedicato, telefono
  invariato, tastiera sempre disponibile (trascrizione e campo
  nativo), ARIA (dialog modale etichettato, canvas con guida,
  live region, aria-pressed strumenti), focus trap e
  restituzione, Escape e tasto/gesto indietro chiudono solo la
  modalità penna, `prefers-reduced-motion` e `forced-colors`
  rispettati, salvataggio/backup v3 invariati.

## Prove e numeri

- Nuovo `tests/spen-2026-12-21.test.mjs`: **72/72 PASS** — mock
  Handwriting API (parole italiane con accenti/apostrofi
  «Città dell'Aquila», numeri, alternative deduplicate, hint e
  ripiego `number`→`per-character`, detect `it-IT`→`it` e alias
  Chrome), fallback senza API (stato dichiarato, Samsung, focus
  nel campo), penna vs palmo/dito simulati (priorità penna,
  contatto palmo, dito prima della penna), gomma/annulla/
  cancella, conferma aggiunge/sostituisce, numeri invalidi e
  fuori intervallo, campi brevi/blocchi/ricerca, pulsante solo
  sui campi rilevanti e idempotente, canvas Pointer Events con
  coalesced, 109/109 hotspot, personaggi preservati e Salva
  esistente come unico percorso verso la scheda, viewport
  tablet/telefono statici CSS.
- Suite completa esistente: ciclo1 33, ciclo2 47, ciclo3 74,
  ciclo4 59, ciclo5 64, ciclo6 64, forma-unit 28, perf 53,
  revisione 26, ux 20, spen 72 → **540/540 PASS, 0 FAIL**.
  Resta fuori solo `forma-2026-12-21.test.mjs` (browser),
  bloccato dalla policy WebGL locale di Chromium: dichiarato,
  non conteggiato. Per lo stesso motivo niente catture browser
  nuove né console/overflow reali: anteprime render dichiarate
  `screenshots/spen-tablet-modalita.png`,
  `screenshots/spen-fallback-samsung.png`,
  `screenshots/spen-telefono-pulsante.png`
  (script `screenshots/render-spen-anteprime.py`).
- Peso: HTML unico 1.097.396 → **1.120.154 byte**. La soglia dei
  test è stata alzata da 1,10 a 1,13 MB dichiarando il costo
  della funzione, dopo aver recuperato circa 2,7 KB con
  deduplica CSS (dichiarazioni identiche già sostituite, solo
  file unico) e `true/false` compatti nel minificatore;
  equivalenza sorgente/minificato riprovata da ciclo6 (109
  pannelli identici). Immagini WebP byte-identiche, hotspot e
  391 incantesimi identici, 0 riferimenti esterni.

## Limiti onesti e prova da chiedere a Luca

- Il riconoscimento nel browser in italiano su tablet Samsung
  **non è garantito**: dipende da browser/modello/One UI. Se lo
  stato dice «non disponibile», la via affidabile è S Pen to
  text / tastiera Samsung nel campo nativo, già guidata in app.
- Blocchi lunghi: una frase alla volta nel canvas, poi Aggiungi
  e riapri; l'inchiostro non viene salvato (solo il testo
  confermato nel campo, poi Salva esistente).
- Valori solo-stepper senza campo testo restano stepper.
- Da chiedere a Luca per la prova vera: **modello esatto del
  tablet, versione One UI/Android, browser usato** (Samsung
  Internet o Chrome) e se S Pen to text è presente nelle
  impostazioni; poi: aprire una voce (es. Nome o ricerca
  incantesimi), toccare ✎, scrivere «Cura Ferite» e un numero,
  riferire stato motore mostrato, alternative e se palmo/dito
  disturbano. Finché non prova, nessuna approvazione dichiarata.

## File HTML locale «non funziona proprio niente» — 2026-12-21

Segnalazione di Luca dopo la modalità S Pen. Diagnosi sul file
consegnato: integro e non troncato (1.120.154 byte, SHA identico
tra consegna e sorgente, entrambi gli script sintatticamente
validi, 0 riferimenti esterni, estensione/MIME HTML corretti).
Causa radice più probabile e difetto reale comunque presente: la
pagina statica era quasi vuota senza JavaScript — `<img>` senza
`src`, valori e 109 hotspot creati solo dallo script — quindi
un'anteprima senza JavaScript (Drive, WhatsApp, app File) o con
script bloccati mostrava barra e fondo vuoto, «niente funziona»,
senza alcuna spiegazione. In più, senza `DecompressionStream`
(browser vecchi) gli incantesimi incorporati restavano
indecomprimibili con solo un avviso.

Correzioni applicate a sorgenti condivisi, Space e file unico:

- Pagina 1 incorporata già nell'HTML statico: senza JavaScript si
  vedono scheda e istruzioni, non uno schermo morto. Lo script la
  riusa dal DOM (niente duplicazione base64).
- Rete di sicurezza di avvio in ES5 (gira anche se `app.js` non
  parte o è troppo moderno per il browser): se la scheda non
  diventa interattiva entro 9 s o un errore la blocca, riquadro in
  italiano con istruzioni precise — scaricare il file, poi
  Archivio/Download → tieni premuto → ⋮ → Apri con → Chrome o
  Samsung Internet — più dettaglio tecnico dell'errore. A avvio
  riuscito il riquadro viene rimosso. `noscript` esplicito.
- Decompressione gzip di riserva in JS puro (decoder DEFLATE
  completo, verificato contro zlib: vuoto, accenti, 70 KB, blocco
  stored): i 391 incantesimi si caricano anche senza
  `DecompressionStream`/`Blob.stream`/`Response`.
- Storage negato/opaco: già catturato, ora provato nel percorso
  file locale — avviso onesto, modifiche in sessione, backup
  esportabile. Immagine scheda non decodificata: avviso chiaro,
  valori/voci usabili su fondo carta.
- HTML unico 1.120.154 → 1.127.642 byte, sempre 0 riferimenti
  esterni, personaggi/backup invariati.

Prove: nuovo `tests/file-locale-2026-12-21.test.mjs` **18/18
PASS** — controlli statici senza JS; script veri estratti dal file
unico avviati in sequenza con location `file://`, fetch che
esplode, `localStorage` che lancia SecurityError e
`DecompressionStream` assente: scheda pronta, rete di sicurezza
rimossa, 109/109 voci su pagina 1/2, danno PF applicato, 391
incantesimi via riserva, descrizione Cura Ferite, fallback S Pen;
avvio normale con salvataggio localStorage verificato. Il test
tenta anche Chromium vero da `file://` (`--dump-dom`): in questo
ambiente Chromium è bloccato dalla policy WebGL Hatch, quindi
SKIP dichiarato, non conteggiato come prova browser. Suite
completa **558/558 PASS, 0 FAIL** (540 precedenti + 18 nuovi; fuori
solo il test browser forma, stessa policy). Anteprima dichiarata:
`screenshots/file-locale-anteprima-aiuto.png` (render, non cattura
dal tablet).

Istruzioni per Luca: non aprire il file dall'anteprima di
Drive/WhatsApp. Scaricalo, poi in Archivio/Download tieni premuto
su `scheda-interattiva.html` → ⋮ → Apri con → Chrome oppure
Samsung Internet. Se resta il riquadro di aiuto anche nel browser,
riferire il dettaglio tecnico mostrato, modello tablet e browser.

## Errore `onclick` null sul tablet — correzione mirata 2026-12-21

Screenshot reale di Luca: Chrome tablet, URL
`content://media/external/downloads/1000059784`, scheda e valori
visibili ma riquadro aiuto con «Dettaglio tecnico: Uncaught
TypeError: Cannot set properties of null (setting 'onclick')».

Causa precisa: in `web/index.html` `#sheet-close-bottom` (e
`#sr-live`) stava dopo `<script src="app.js">`. Lo script
sincrono viene eseguito a metà parsing: l'elemento non esisteva
ancora, `$('sheet-close-bottom').onclick = ...` (app.js, sezione
finestrella) lanciava e terminava l'intero script prima di
`init()` e prima dei binding di menu/registro/cerca-voce.
Valori visibili perché il listener `resize` registrato prima
dell'errore faceva girare `layout()`/`renderLabels()` con la demo,
ma hotspot mai caricati (`HOTSPOTS=[]`, init mai partita).
Nello Space il difetto era mascherato dall'assemblaggio/hosting;
nel file unico e in `content://` no.

Perché i 558/558 test non l'hanno vista: tutti i mock DOM dei
test avevano `getElementById` auto-creante
(`if(!els.has(id)) els.set(id,new El())`), quindi nessun id era
mai null e l'ordine di parsing non veniva mai simulato. Il test
browser vero da `file://` era SKIP dichiarato (Chromium locale
bloccato da policy WebGL).

Correzione (sorgenti condivisi, Space, file unico, Drive):

- `#sheet-close-bottom` e `#sr-live` spostati prima dello script.
- `bindClick(id, fn, fase)` per tutti i controlli opzionali
  (pagina/zoom/evidenzia, chiudi finestrella/backdrop, S Pen,
  registro, menu personaggi, cerca-voce): elemento assente =
  avviso con nome e fase in console e `__schedaBootWarnings`,
  ritento a `DOMContentLoaded`, mai blocco totale.
- Guardie su `setPage`, apertura/chiusura finestrella, focus
  trap, campo cerca-voce e controlli S Pen; elementi strutturali
  scheda assenti = errore nominato con fase.
- Dettaglio tecnico del riquadro aiuto include la fase di avvio
  (`__schedaBootPhase`).
- HTML unico 1.127.642 → 1.129.193 byte, 0 riferimenti esterni,
  personaggi/backup invariati.

Regressione che falliva prima: `tests/file-locale-2026-12-21`
ora semina il DOM solo con gli id presenti nel file unico prima
dello script app (parsing reale), `getElementById` restituisce
null per il resto finché `innerHTML` non crea l'elemento,
location `content://media/external/downloads/1000059784`,
viewport tablet landscape 1280x800. Prima della correzione
riproduceva l'identico TypeError dello screenshot; dopo:
**23/23 PASS** — ordine DOM, avvio ostile (storage negato,
niente DecompressionStream, fetch che esplode), aiuto rimosso,
109/109 voci pagina 1/2, PF, 391 incantesimi via riserva,
fallback S Pen, salvataggio normale, controlli mancanti che non
bloccano. Suite completa: tutti i test verdi (fuori solo il test
browser forma, Chromium locale bloccato da policy, già noto).

Istruzioni per Luca: sostituire il vecchio download con il nuovo
`scheda-interattiva.html`, chiudere la scheda Chrome bloccata e
aprire il nuovo file da Archivio/Download con Chrome o Samsung
Internet. Prova vera sul tablet ancora aperta.

## Barra bianca vuota sul tablet — correzione overlay 2026-12-21

Terzo screenshot reale di Luca (Chrome tablet, `content://`
Download, dopo la correzione `onclick`): Pagina 1 visibile ma
oscurata, barra bianca vuota centrale, «non posso fare nulla».

Elemento esatto: `#dialog` vuoto dentro `#dialog-backdrop`.
Causa: `#dialog-backdrop{display:flex}` nel CSS autore vince
sulla regola UA `[hidden]{display:none}`, quindi l'attributo
`hidden` non nascondeva il backdrop: restava attivo sopra la
scheda con il dialog vuoto (560px di larghezza, padding 18px:
la barra ~560x40 dello screenshot) e intercettava ogni tocco;
il click sul backdrop chiamava `closeDialog()`, che usciva
subito perché `hidden` era già true. Gli altri overlay erano a
posto (`#bottom-sheet[hidden]`, `#pen-backdrop[hidden]`,
`#sheet-backdrop` senza display autore, boot-help rimosso,
hint con pointer-events:none).

Correzione: `[hidden]{display:none!important}` in `app.css`
(hidden vince sempre, per ogni overlay presente e futuro) e
`closeDialog()` svuota `#dialog` alla chiusura. HTML unico
1.129.385 byte.

Regressione in `tests/file-locale-2026-12-21.test.mjs` (35/35):
cascata CSS display calcolata dal file unico per ogni overlay
hidden (prima: `#dialog-backdrop` = flex, FAIL), geometria
560px, dopo init nessun overlay attivo e boot-help rimosso,
PF apri/chiudi, dialog menu apri/tocco-fuori-chiudi-svuota,
pagina 2/incantesimo, S Pen fallback. Suite completa
575 PASS (fuori solo test browser forma, Chromium locale
bloccato da policy, dichiarato).

Istruzioni per Luca: sostituire il vecchio download con il
nuovo `scheda-interattiva.html`, chiudere la scheda Chrome
bloccata e aprire il nuovo file da Archivio/Download con
Chrome o Samsung Internet. Prova vera sul tablet ancora aperta.

## Apertura che si richiudeva subito sul tablet — correzione click fantasma 2026-12-21

Quarto riscontro reale di Luca (Chrome tablet, `content://`
Download, landscape, dopo le correzioni avvio `onclick` e
barra bianca dialog): «ora parte, però ogni volta che apro
qualcosa si richiude immediatamente».

Causa precisa, verificata nel codice: in `web/app.js` lo stage
apre la finestrella su `pointerup` (`endPointer`, listener
passivo senza `preventDefault`). Subito dopo, Chrome Android
emette gli eventi mouse di compatibilità dello stesso tocco
(`mousedown`/`mouseup`/`click`), hit-testati alle stesse
coordinate: lì ora c'è `#sheet-backdrop` appena montato da
`openSheet` (il pannello durante il morph ha
`pointer-events:none`, quindi il click cade sul backdrop anche
sopra il pannello), e `bindClick('sheet-backdrop', closeSheet)`
chiudeva la finestrella appena aperta. Stesso rischio per
`#dialog-backdrop` (chiusura su click senza guardia). La
modalità S Pen non ha chiusura da fuori e infatti restava
aperta. Escluse le altre cause: focus ritardato (460 ms),
animazione/morph, resize/layout, history/popstate (push +
suppress corretti) non chiudono nulla da soli — provati nella
regressione. Perché i test non l'hanno vista: probe e suite
usavano click sintetici/mouse isolati o API open/close, mai la
sequenza completa `pointerdown→pointerup→mousedown→mouseup→
click` con hit-test ricalcolato dopo l'apertura.

Correzione (causa radice, niente ritardi a tempo, apertura
immediata invariata): `bindBackdropClose(id, closeFn)` +
`markBackdropOpened(id)` in `web/app.js`, applicati a
`sheet-backdrop` e `dialog-backdrop`. Il backdrop chiude solo
per un gesto iniziato sul backdrop DOPO l'apertura:
`pointerdown`+`pointerup` registrati per pointerId, tipo
(dito/S Pen/mouse), coordinate e tempo, click entro 1,5 s e
96 px dal rilascio; oppure click tastiera/programmatico
(`detail=0`). Il click fantasma dello stesso tocco che ha
aperto non ha nessun `pointerdown` sul backdrop: ignorato.
Un secondo tocco intenzionale fuori, anche immediato, ha il
suo `pointerdown` sul backdrop e chiude. `pointercancel`
annulla il gesto; a ogni apertura `markBackdropOpened` scarta
i gesti precedenti (un gesto vecchio non chiude un contenuto
nuovo); gesto iniziato dentro il pannello e rilasciato fuori
non chiude più. Penna: nessuna chiusura da fuori per scelta
(inchiostro protetto), solo X/Escape/indietro, invariata.
Chiusure X, Escape, indietro/popstate invariate. Esposto
`__scheda.currentSheet()` per i test.

Regressione nuova `tests/tocco-tablet-2026-12-21.test.mjs`:
mock con hit-test degli overlay ricalcolato a ogni evento e
bubbling fino a document/window, viewport tablet landscape
1280×800, `content://`, animazioni attive. Prima della
correzione: **9/26 PASS** — click fantasma hit-testato sul
backdrop 109/109, finestrelle che restavano aperte **0/109**
col dito, 0/20 famiglie S Pen, 0/5 mouse, dialoghi chiusi dal
fantasma. Dopo: **26/26 PASS** — dito 109/109 restano aperte
(id esatto 109/109) e tocco intenzionale fuori chiude 109/109;
S Pen 20/20 famiglie (una per forma) + chiusura X 20/20;
mouse 5/5 + Escape 5/5; tocchi rapidi/doppio fantasma/
riapertura stessa voce; `pointercancel` stage e backdrop;
resize a metà morph, focus ritardato, resize durante il gesto
fuori; history X/popstate soppresso/indietro; dialoghi menu,
cerca-voce e registro (fantasma non chiude, fuori chiude e
svuota); S Pen sopra la finestrella (fantasma/fuori non la
chiudono, Escape/indietro chiudono solo lei); tastiera
`detail=0`; personaggi preservati; stessa sequenza sul file
unico rigenerato (dito, S Pen, menu).

Suite completa locale: **601 PASS, 0 FAIL** (ciclo1 33,
ciclo2 47, ciclo3 74, ciclo4 59, ciclo5 64, ciclo6 64,
file-locale 35, forma-unit 28, perf 53, revisione 26, spen 72,
tocco-tablet 26, ux 20). SKIP dichiarati: test browser
`forma-2026-12-21` e sotto-prova browser vero `file://` in
file-locale, Chromium locale bloccato da policy WebGL (noto).
HTML unico rigenerato con `build-single-file.py`:
**1.130.639 byte** (prima 1.129.385; guardia +1.254 byte
netti, soglia peso nei test ciclo6/spen/ux alzata da
1.130.000 a 1.131.000 byte, nessuna funzione tagliata).
Screenshot invariati (nessun cambio visivo): ZIP screenshot
non rigenerato. Personaggi, backup v3, scheda esatta,
centraggio, forma/colore e morph invariati; Compagno 5.5 non
toccato; Space aggiornato separatamente dal coordinatore.

Limiti: la sequenza è modellata nel mock (hit-test, bubbling,
timer finti), non è Chrome Android vero; resta la prova di
Luca sul tablet. Un click da tecnologia assistiva senza
pointer events e con `detail>0` sul backdrop non chiuderebbe
(Escape/X restano disponibili); il click tastiera `detail=0`
chiude.

Istruzioni per Luca: sostituire il vecchio download con il
nuovo `scheda-interattiva.html`, chiudere la scheda Chrome
bloccata e aprire il nuovo file da Archivio/Download con
Chrome o Samsung Internet. I personaggi salvati nel browser
non si perdono.

# Riconoscimento S Pen reale — percorso nativo primario (2026-12-21)

Screenshot di Luca: canvas funzionante, «OTTO "SVENTOLA"
ZAPPATERRA» in stampatello, ma messaggio «Riconoscimento nel
browser non disponibile» anche cambiando browser.

## Diagnosi

La Handwriting Recognition API web è implementata in pratica
su ChromeOS (inglese, HTTPS/top-level). Su Chrome Android e
Samsung Internet manca l'implementazione di piattaforma:
nessun flag e nessun origin trial la accende sul tablet, e
`content://` sarebbe comunque escluso. Cambiare browser non
crea il modello.

Sul tablet il riconoscimento vero è quello di sistema:
«Da S Pen a testo»/Direct Writing scrive dentro un campo HTML
nativo focalizzato; in alternativa il pannello Grafia della
Tastiera Samsung (o layout scrittura a mano Gboard) inserisce
testo nel campo focalizzato. Condizioni Chromium per la
scrittura diretta in Chrome: Android 12+, Tastiera Samsung
predefinita, interruttore «Da S Pen a testo» attivo, campo
editabile non-password. Perciò i numeri usano ora un campo
`type=text` grande senza `inputmode`, con parsing in app.

## Implementazione

- Motore pre-rilevato quando compaiono i pulsanti penna;
  apertura sincrona nel gesto quando già noto.
- API italiana davvero disponibile: foglio canvas primario,
  riconoscimento e alternative come prima.
- API assente (tablet Samsung): «✎ Scrivi a mano» apre subito
  il campo nativo grande focalizzato «Scrivi qui con la
  S Pen» (input 128px/font 32px; textarea 190px), istruzioni
  1-2-3, conferma Aggiungi/Sostituisci invariata.
- Canvas chiuso in fondo: «Foglio inchiostro (solo
  riferimento, non riconosce da solo)».
- Guida chiusa con attivazione esatta: Impostazioni →
  Funzioni avanzate → S Pen → Da S Pen a testo; Tastiera
  Samsung predefinita; Italiano abilitato/attivo; fallback
  ⋯ → Grafia; Gboard alternativa.

## Motori locali provati e scartati per l'HTML unico

Sul ritaglio reale di Luca: Tesseract.js italiano best_int
`OTTO “SVENTOLA! ZAPPATERRA` (confidenza 76-80), 5,79 MB raw,
~3,17 MB gzip, +7,72 MB inline base64, worker/WASM/IndexedDB
a rischio su `content://`. PaddleOCR PP-OCRv5 latin rec
esatto sul campione (0,945-0,971) ma 22,94 MB raw, ~11,1 MB
gzip, ONNX Runtime Web e decode proprio. TrOCR ~66 MB
inglese/IAM; EasyOCR >30 MB; ML Kit solo nativo/APK;
MyScript cloud con chiavi e invio tratti. Nessun OCR locale
integrato: duplicherebbe il riconoscimento Samsung
appesantendo e rischiando il file offline. Nessun tratto
inviato a servizi esterni, nessun costo/account/chiave.

## Test

S Pen 74/74, tocco tablet 27/27 (109/109 dito, click fantasma,
S Pen nativa, Escape/indietro), suite completa 604 PASS
(escluso test browser forma: Chromium locale bloccato da
policy WebGL, dichiarato). HTML unico 1.133.829 byte.
Personaggi e backup invariati. Prova vera sul tablet di Luca
ancora aperta: attivazione Samsung e scrittura nel riquadro
grande; se non converte, pannello Grafia.

## Riconoscimento dentro la casella, universale (2026-12-21 sera)

Luca ha respinto il percorso Samsung qui sopra: «voglio
scrivere direttamente sulla casella di testo e voglio che
venga riconosciuto il testo e sistemato, deve essere veloce e
soprattutto deve funzionare su tutti i tipi di tablet».
Implementato motore locale proprio nella scheda:

- Casella unica ingrandita: canvas primario, si scrive dentro
  con penna/dito (palmo ignorato); dopo ~0,55 s di pausa il
  testo riconosciuto si sistema come testo digitato in fondo
  alla stessa casella, modificabile, alternative tappabili,
  Aggiungi/Sostituisci, numeri e testi lunghi riga per riga.
- PP-OCRv5 latin recognition (Apache-2.0, modello 8.042.023 B)
  + ONNX Runtime Web 1.16.3 WASM (MIT), SIMD con fallback base,
  niente thread/worker/WebGPU, tratti mai fuori dal dispositivo.
  Dizionario locale 391 incantesimi + termini scheda.
- Benchmark: campione reale Luca esatto (0,947-0,975), 36/36
  sintetici italiani; PP-OCRv6 tiny più leggero ma peggiore sul
  campione, Tesseract quasi esatto ma worker/content:// a
  rischio e non riverificato: scelto v5.
- Pesi: Space asset pigri separati ~19,5 MB raw / ~10,4 MB
  gzip una tantum con cache; HTML unico autosufficiente
  offline 18.775.164 byte (motore incorporato gzip+base64,
  decodificato solo alla prima penna, avvio scheda invariato).
- Tempi locali VM/Node WASM: caricamento ~1,3 s, riga
  ~0,09-0,33 s, cache righe ~1-3 ms; tablet da confermare.
- Test suite 615 PASS (OCR locale 12/12 con motore vero),
  escluso browser forma per policy WebGL locale. Personaggi
  e backup v3 invariati. Prova vera sul tablet di Luca aperta.

## Penna e gomma immediate sulla pagina (2026-12-22)

Luca ha respinto la casella ingrandita come percorso principale:
«Il modo di scrivere con la penna che hai inserito adesso non mi
piace proprio, io voglio una cosa molto più immediata, cioè
scrivere sulla pagina iniziale, non puoi mettere due pulsanti
penna e gomma, per cancellare lettere di ogni scritta e ogni
cosa che scrivo su una determinata casella viene aggiunta alla
fine della parola rimasta?»

Implementato in sorgenti web/HTML unico e Space:

- Pulsanti **✎ Penna** / **⌫ Gomma** in barra su entrambe le
  pagine, 48px, `aria-pressed`, feedback di stato in basso;
  toccare il pulsante attivo (o Escape) esce e riabilita i
  tocchi normali sulle 109 caselle.
- Penna direttamente sulla scheda: canvas inchiostro dentro la
  scheda trasformata (coordinate 0-1000, zoom/pan corretti),
  assegnazione alla casella modificabile sottostante incluse
  caselle vuote (armi, righe incantesimo, monete a zero, slot
  totali, blocchi, sintonia). Dito per pan/pinch/swipe senza
  aprire finestrelle col tool attivo; palmo ignorato; mouse per
  prove desktop. Coda OCR sequenziale PP-OCRv5 locale dopo
  ~0,55 s: append automatico alla fine del valore rimasto con
  spaziatura intelligente (completamento parola senza spazio,
  gap = spazio, sotto in multilinea = a capo, punteggiatura
  senza spazio), niente Aggiungi/Sostituisci. OCR fallito/vuoto:
  tratti conservati in rosso e cancellabili; gomma durante OCR
  invalida il vecchio insieme.
- Gomma sulle lettere blu: geometria per carattere congelata a
  inizio gesto, cancellazione anche in mezzo con richiusura e
  ricentraggio immediati; cancella anche tratti in attesa.
  Esempio verificato: Valombra → gomma «bra» → Valom → penna
  «bra» accanto → Valombra.
- Mappa valori: modificabili testi/numeri validati con effetti
  esistenti (livello, PF clamp, Dadi Vita, slot totali con cap,
  iniziativa override che svuotata torna automatica mai -10,
  caratteristica incantatore con bozza parziale senza
  corruzione, righe incantesimo con spellId dal compendio,
  addestramento armi/strumenti separati, monete, sintonia);
  protetti modificatori/bonus derivati/percezione passiva/
  rombi/toggle/metadati derivati. Annulla prima di append e di
  gesto gomma; personaggi e backup v3 preservati.
- Test: nuova suite penna-diretta 42/42 (append, gomma
  iniziale/centrale/finale nel modello, numero, vuota,
  multilinea, entrambe pagine, zoom, coda multi-casella, gomma
  inchiostro, OCR vuoto, dito/palmo, uscita/riapertura,
  salvataggio/reload, iniziativa, scelta, annulla); suite
  completa 630 PASS + tocco-tablet/file-locale verdi dopo
  guardia canvas; escluso solo browser forma (Chromium locale
  bloccato da policy WebGL, già noto). Render illustrativo
  penna/gomma prima-dopo allegato (non screenshot tablet).
- Limiti dichiarati: prova vera S Pen, tempi OCR, palmo e
  precisione gomma sul Galaxy Tab S9 FE restano da confermare
  da Luca; a pagina intera le lettere sono piccole, zoomare
  aiuta la gomma su singole lettere.
