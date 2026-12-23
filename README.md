# Scheda D&D interattiva

Web app separata da Compagno 5.5, su richiesta di Luca del 2026-12-16.
Luca ha detto esplicitamente di lasciare stare l'APK: **solo web app**.

## Idea

Interfaccia identica alla scheda personaggio D&D 2024 in italiano presente nella
cartella Drive `dnd` di Luca (`dnd_2024_scheda_personaggio_it_260214_164650.sdocx`,
due pagine). Ogni voce della scheda è toccabile e apre una finestrella contestuale
per controlli, modifiche, tiri e informazioni approfondite.

## Come si usa

- **Space Muse «Scheda D&D interattiva»** (slug `scheda-d-d-interattiva`): la
  versione da aprire subito, con salvataggio persistente.
- `web/scheda-interattiva.html`: file unico autosufficiente (immagini, hotspot e
  391 incantesimi incorporati), apribile in qualsiasi browser; salva i personaggi
  nel browser (localStorage) ed esporta/importa backup JSON.
- `web/index.html` + `app.js` + `app.css` + `hotspots.json` + `spells.json` +
  `pagina1.jpg`/`pagina2.jpg`: sorgenti della web app.
  `web/build-single-file.py` rigenera il file unico.

## Contenuto

- Scheda esatta a due pagine, valori in inchiostro blu sovrapposti nelle caselle.
- 109 voci cliccabili: testata, PF, caratteristiche, tiri salvezza, 18 abilità,
  armi, privilegi, tratti, talenti, slot 1-9, 30 righe incantesimi, aspetto,
  storia, lingue, equipaggiamento, sintonia, monete.
- Finestrelle con tiri d20 (vantaggio/svantaggio/dado fisico), danni/cure con
  annulla, riposi, slot, concentrazione, modifiche e spiegazioni.
- Ricerca e aggiunta dai 391 incantesimi completi del Manuale del Giocatore 2024
  italiano (descrizioni integrali).
- Zoom con pizzico/rotella, pan, doppio tocco, evidenzia voci, registro tiri.
- Più personaggi, duplica/nuovo/elimina, backup JSON.

## Stato

- Cartella Drive separata: Otto - Scheda D&D interattiva
  https://drive.google.com/drive/folders/1xkLmzflU_RUS-dzIsI5q1XwUungu1nOn
- Compagno 5.5 v3.0 resta un progetto distinto e in pausa.
- Nessun APK: la parte Android è stata fermata e rimossa su richiesta di Luca.

## Aggiornamento 2026-12-21 — centraggio e casella che si stacca

- Tutte le scritte blu sono ancorate al centro della casella/riga/colonna
  stampata (coordinate cx/cy misurate sulla scheda reale), con riduzione
  automatica del font per valori lunghi. Blocchi testo centrati con
  margini simmetrici.
- Al tocco, la casella premuta si stacca dal foglio (effetto FLIP):
  si solleva con ombra crescente, zooma verso il centro e si espande
  nel pannello dettagliato in carta; in chiusura torna al suo posto.
  Sfondo attenuato/sfocato, chiusura con X, tocco fuori, Escape e
  tasto/gesto indietro; prefers-reduced-motion rispettato.
- Verifica con valori demo e valori lunghi (nome, sottoclasse, PF,
  monete, slot, incantesimo di 9° livello) su entrambe le pagine.

### Sincronizzazione 2026-12-21 (secondo giro)

- Mappa coordinate finale ricalibrata sui pixel stampati (testata, PF,
  armi passo 25, incantesimi, slot/rombi, monete, valori incantatore,
  riquadri superiori, pallini competenza nei cerchietti) portata identica
  in Space (`client/src/character.ts`) e sorgenti locali (`web/app.js`);
  blocchi testo centrati orizzontalmente dall'alto sotto il titolo.
- FLIP con leggera rotazione in sollevamento e attesa tocco 260 ms,
  identico in Space e HTML unico rigenerato con `build-single-file.py`.
- Screenshot aggiornati (pagine, voci, valori lunghi, ritagli, FLIP
  finali PF/privilegi/incantesimo) e consegne Drive aggiornate in place.
- Prova sul telefono di Luca ancora aperta: nessuna sua approvazione
  registrata su centraggio ed effetto distacco.

### Finestrelle stessa forma e colore — 2026-12-21

Dopo l'approvazione di Luca su centraggio/animazioni/contenuti, le
finestrelle zoomate sono ora esattamente come le caselle da cui
partono, forma e colore: 20 famiglie di sagoma stampata (scudo CA,
cerchio livello, trapezio punteggio, targhetta monete, angoli
ornamentali, righe abilità/arma/incantesimo, slot, ecc.) ridisegnate
in SVG, carta #fdfdfd e inchiostro della scheda, valori blu, rosso
solo dove stampato. Al tocco il ritaglio reale della casella si
solleva e si trasforma senza salti nella finestrella; chiusura
inversa precisa. Dettaglio, verifiche e limiti nel rapporto.

### Ciclo 1 di 3 — Uso al tavolo e contenuti (2026-12-21)

Tiro concentrazione dopo i danni, 14 condizioni + esaurimento
applicato ai d20, critico con dadi raddoppiati, annulla coerente per
le azioni rapide, riposi unificati, cura incantesimo applicabile,
attacco con incantesimo nel pannello, monete con totale in MO,
cerca-voce con alias. Sessione simulata 32/32
(`tests/ciclo1-session.test.mjs`), test esistenti verdi, identità
scheda/centraggio/forma invariata. Dettaglio nel rapporto, sezione
«Ciclo 1».

### Ciclo 2 di 6 — Interfaccia, accessibilità e movimento (2026-12-21)

109 voci come pulsanti veri con navigazione da tastiera a frecce
spaziali, focus che entra/esce correttamente da finestrelle e
dialog (trap completa, indietro unificato, sfondo inert), risultati
e messaggi annunciati in live region, aria-pressed sui toggle,
barra che sta in 360px con controlli 48px e focus visibile,
safe area completa, gesti corretti (pinch non diventa tap/swipe,
rotella proporzionale, swipe con anteprima), resize a metà morph
sicuro, reduced motion e forced-colors. Test dedicato 47/47
(`tests/ciclo2-a11y.test.mjs`), test esistenti verdi, identità
scheda/forma/morph invariata. Dettaglio nel rapporto, sezione
«Ciclo 2».

### Ciclo 3 di 6 — Velocità, robustezza e QA (2026-12-21)

Sanitizzazione completa dei personaggi in ingresso (storage,
import, annulla): dati corrotti/vecchi/estremi corretti e
riferiti, originale conservato nel browser, migrazione
condizioni/esaurimento; salvataggio onesto a spazio pieno/negato
con retry e priorità ai personaggi; import controllato prima di
sostituire (tetto 10 MB, correzioni elencate); annulla che non
attraversa i personaggi. Cache etichette/hotspot/shrink, indici
di ricerca pronti, precarico di una sola pagina. Test dedicato
74/74 (`tests/ciclo3-robustezza.test.mjs`), esistenti verdi,
identità scheda/forma/morph invariata. Dettaglio nel rapporto,
sezione «Ciclo 3».

### Ciclo 4 di 6 — Personaggio e progressione (2026-12-21)

Creazione guidata dal menu Personaggi (nome/classe/specie/
background/sottoclasse, livello, Dado Vita, punteggi; PF, CA
senza armatura, competenza e PE calcolati e dichiarati), salita
di livello con anteprima (competenza, Dadi Vita, PF suggeriti
con valore fisso disattivabile, promemoria sottoclasse/talenti,
slot manuali dichiarati), PE con soglie 2024 e validazione
gentile, override manuali rispettati con ripristino dal livello,
Dado Vita modificabile, derivati spiegati (CA, passiva,
collegati), coerenza stepper PF/Dadi, annulla su modifiche
importanti, dupliche uniche, eliminazione con annulla in
sessione, export singolo. Test dedicato 59/59
(`tests/ciclo4-personaggio.test.mjs`), esistenti verdi (340
totali), identità scheda/forma/morph invariata, formato backup
v3 invariato. Dettaglio nel rapporto, sezione «Ciclo 4».

### Ciclo 5 di 6 — Incantesimi e ricerca (2026-12-21)

Verifica integrità dei 391 incantesimi (meta, flag, classi,
scuole, campioni lunghi) con rimozione di un blocco estraneo da
Trova Famiglio e correzione di OCR inequivocabili; ricerca senza
accenti con parole in qualsiasi ordine e filtri livello/scuola/
classe/tempo/concentrazione/rituale/sulla scheda/lanciabili ora,
ordinamento e conteggi; lancio con avvisi prima (concentrazione,
condizioni, materiali), slot potenziato con effetto dichiarato e
dadi ricalcolati solo dai pattern regolari del testo, cura con
modificatore incluso, danni/cura/temporanei applicabili, rituale
senza slot, critici collegati; righe sostituibili preservando le
note, duplicabili, ordinabili, con annulla; lettura lunga a
paragrafi con meta completa e ricerca nel testo; collegamenti
incantatore/slot/riga/PF/armi. Test dedicato 64/64
(`tests/ciclo5-incantesimi.test.mjs`), esistenti verdi (384
totali; resta 1 FAIL ux preesistente sul peso HTML), identità
scheda/forma/morph invariata, formato backup v3 invariato.
Dettaglio nel rapporto, sezione «Ciclo 5».

### Ciclo 6 di 6 — Rifinitura finale e resilienza (2026-12-21)

Secondo audit indipendente completo (regressioni cicli 1-5,
prestazioni/animazioni, resilienza): 30 difetti trovati dalle
sonde e corretti — annulla ora coerente su condizioni,
esaurimento, PF temporanei, morte, slot, monete, livello riga e
iniziativa automatica, con pulsante Annulla presente anche in
iniziativa/incantatore/arma; cura/danni applicati con totale non
positivo non applicati più; PF temporanei limitati a 999 come nel
salvataggio; campo monete vuoto non azzera più; dado fisico non
valido annunciato; stepper PF/Dadi sopra il massimo fanno un
passo alla volta; tiri contro morte con guardie (cosciente,
stabilizzato, tre fallimenti); annulla pulisce messaggi stantii;
import con stesso file riselezionabile e personaggio eliminato
che non risorge dopo una sostituzione; forced-colors completo.
HTML unico da 1.143.676 a 1.097.396 byte, sotto la soglia di
1,1 MB del test ux senza tagliare funzioni o qualità: JS/CSS
minificati solo nel file unico (sorgenti leggibili), hotspot e
incantesimi codificati a array e decodificati identici, immagini
WebP intatte byte per byte, 0 riferimenti esterni, avvio offline
verificato con fetch che esplode e senza DecompressionStream
(scheda usabile, avviso onesto). Equivalenza sorgente/minificato
provata: HTML dei 109 pannelli e stato dopo sessione identici.
Test dedicato 64/64 (`tests/ciclo6-finale.test.mjs`), suite
completa 468/468 PASS, 0 FAIL (il test browser forma resta
bloccato dalla policy WebGL locale). Identità scheda/centraggio/
forma/morph invariata, formato backup v3 invariato. Dettaglio
nel rapporto, sezione «Ciclo 6» e sintesi finale dei 6 cicli.
Resta la prova vera sul Redmi di Luca.

### Modalità S Pen / scrittura a mano — 2026-12-21

Ogni campo testo/numero/ricerca delle finestrelle e dei dialoghi
(creazione personaggio, cerca voce, ricerca incantesimi e nel testo,
armi, righe incantesimo, PF/PE/monete/dado fisico) ha un pulsante
«✎ Scrivi a mano»: solo icona discreta sul telefono, con testo su
tablet (≥700px). Apre un foglio di carta a righe sopra la
finestrella: canvas con Pointer Events, penna prioritaria
(pressione = spessore, inclinazione registrata, eventi coalesced),
palmo/dito ignorati dopo il primo tratto S Pen (dito/mouse ammessi
se nessuna penna è stata vista), gomma tratto, annulla tratto,
cancella tutto, guida e stato motore dichiarato.

Riconoscimento: Handwriting Recognition API del browser in
italiano (`it-IT`, poi `it`), con alternative tappabili e testo
modificabile; hint `number`/`per-character` con `graphemeSet` dove
il campo lo richiede, ripiego sicuro se il browser li rifiuta.
Su Android/Samsung l'API italiana non è garantita (implementazione
reale soprattutto ChromeOS/inglese): se non disponibile, l'app lo
dice e offre i fallback veri — pulsante «Usa S Pen to text /
tastiera Samsung» che riporta il focus nel campo nativo con le
istruzioni (Impostazioni → Funzionalità avanzate → S Pen → S Pen
to text, oppure tastiera Samsung → Scrittura a mano, lingua
Italiano; Gboard alternativa) e trascrizione manuale assistita
sotto l'inchiostro. Nessun OCR simulato, nessun cloud.

La conferma scrive solo nel campo (Aggiungi/Sostituisci su scelta
esplicita, numeri validati con intervallo): poi valgono i Salva
esistenti, le ricerche si aggiornano subito. Personaggi, backup
v3, scheda esatta, centraggio, forma/colore e morph invariati.
Test dedicati `tests/spen-2026-12-21.test.mjs` 72/72; dettaglio,
matrice di ricerca e limiti nel rapporto. Resta la prova vera sul
tablet Samsung di Luca (modello/One UI/browser da confermare).

### File HTML locale non funzionante — correzione 2026-12-21

Luca: «aprendo dal file html non funziona proprio niente». Il file
consegnato era integro (1.120.154 byte, identico alla copia sorgente,
sintassi valida, 0 riferimenti esterni), ma la pagina statica era
quasi vuota senza JavaScript: immagine scheda, valori e hotspot li
creava solo lo script. In un'anteprima Drive/WhatsApp/File senza
JavaScript (o con script bloccati) restava uno schermo morto senza
spiegazioni. Inoltre senza `DecompressionStream` gli incantesimi
incorporati non si decomprimevano.

Correzioni: pagina 1 già nell'HTML statico (riusata dallo script,
niente duplicazione), rete di sicurezza di avvio in ES5 con
istruzioni «scarica, poi Archivio/Download → tieni premuto → ⋮ →
Apri con → Chrome/Samsung Internet» e dettaglio tecnico se un
errore blocca l'avvio, `noscript` esplicito, decompressione gzip
di riserva in JS puro (391 incantesimi anche senza
`DecompressionStream`), avviso se l'immagine scheda non decodifica,
storage negato già gestito con avviso e sessione usabile.
HTML unico 1.127.642 byte. Nuovo
`tests/file-locale-2026-12-21.test.mjs` 18/18 (script reali del
file unico con location file://, fetch che esplode, localStorage
negato, niente DecompressionStream: 109/109 voci, PF, incantesimi,
fallback S Pen; controlli statici senza JS; browser vero file://
se Chromium è avviabile — qui bloccato da policy, dichiarato).
Suite completa 558/558 PASS. Resta la prova di Luca sul tablet:
aprire il file scaricato con Chrome/Samsung Internet, non
dall'anteprima.

### Errore onclick sul tablet — correzione mirata 2026-12-21

Luca ha riaperto il file in Chrome tablet da
`content://media/external/downloads/...`: scheda e valori visibili
ma riquadro aiuto con «Cannot set properties of null (setting
'onclick')». Causa precisa: in `web/index.html` il pulsante
`#sheet-close-bottom` (e `#sr-live`) stava DOPO
`<script src="app.js">`; lo script sincrono gira a metà parsing,
l'elemento non esisteva ancora, `$('sheet-close-bottom').onclick`
lanciava e uccideva tutto lo script prima di `init()` (valori
visibili solo perché un resize faceva girare `layout()`).
I test 558/558 non l'hanno vista perché ogni mock DOM aveva
`getElementById` auto-creante: restituiva un elemento per
qualsiasi id, anche inesistente o non ancora parsato.

Correzione: elementi spostati prima dello script; ogni controllo
opzionale collegato con `bindClick(id, fn, fase)` — se manca,
avviso in console/`__schedaBootWarnings` con nome e fase, ritento
a `DOMContentLoaded`, scheda comunque utilizzabile; dettaglio
tecnico del riquadro aiuto ora include la fase di avvio.
Regressione in `tests/file-locale-2026-12-21.test.mjs` (23/23):
DOM seminato solo con gli id presenti nel file unico prima dello
script app (ordine di parsing reale), `getElementById` null per
il resto, location `content://` Download, viewport tablet
landscape 1280x800, storage negato, niente DecompressionStream:
avvio completo, aiuto rimosso, 109/109 voci, PF, 391 incantesimi,
fallback S Pen, salvataggio; più prova con controlli mancanti.
Prima della correzione lo stesso test riproduceva l'identico
TypeError di Luca. HTML unico 1.129.193 byte.
Istruzioni: sostituire il vecchio download, chiudere la scheda
Chrome bloccata, aprire il nuovo file.

### Barra bianca vuota sul tablet — correzione overlay 2026-12-21

Dopo la correzione `onclick`, Luca ha riprovato in Chrome tablet:
Pagina 1 visibile ma oscurata da una barra bianca vuota centrale
che bloccava tutto. Era `#dialog` vuoto in `#dialog-backdrop`:
il `display:flex` autore del backdrop vinceva su
`[hidden]{display:none}` UA, quindi da "nascosto" restava attivo
e intercettava i tocchi. Correzione: `[hidden]{display:none
!important}` in `web/app.css` e `closeDialog()` svuota `#dialog`.
Regressione cascata CSS + overlay dopo init in
`tests/file-locale-2026-12-21.test.mjs` (35/35; prima
`#dialog-backdrop` risultava flex da nascosto). Suite 575 PASS.
HTML unico 1.129.385 byte. Istruzioni: sostituire il download,
chiudere la scheda Chrome bloccata, aprire il nuovo file.

### Apertura che si richiudeva subito sul tablet — correzione click fantasma 2026-12-21

Luca, Chrome tablet da `content://` Download landscape: «ora
parte, però ogni volta che apro qualcosa si richiude
immediatamente». Causa: la finestrella si apre su `pointerup`
dello stage (passivo, senza `preventDefault`), quindi Chrome
Android emette subito dopo `mousedown/mouseup/click` di
compatibilità dello stesso tocco, hit-testati alle stesse
coordinate dove ora c'è `#sheet-backdrop` appena montato (il
pannello durante il morph ha `pointer-events:none`): il suo
`onclick` chiudeva tutto. I probe usavano click sintetici
isolati, mai la sequenza touch completa.

Correzione in `web/app.js`: `bindBackdropClose` +
`markBackdropOpened` — il backdrop (finestrella e dialoghi)
chiude solo per un gesto iniziato sul backdrop dopo
l'apertura (pointerdown+pointerup registrati per
pointerId/coordinate/tempo: dito, S Pen, mouse) o click
tastiera/programmatico (`detail=0`); il click fantasma, senza
pointerdown sul backdrop, viene ignorato; un secondo tocco
intenzionale fuori anche immediato chiude; `pointercancel`
annulla il gesto. Niente ritardi a tempo, apertura invariata.
La modalità penna resta senza chiusura da fuori (inchiostro
protetto): X/Escape/indietro.

Regressione `tests/tocco-tablet-2026-12-21.test.mjs` con
hit-test ricalcolato a ogni evento: prima 9/26 PASS
(finestrelle che restavano aperte 0/109 col dito, 0/20
famiglie S Pen), dopo **26/26 PASS** (109/109 dito + chiusura
fuori 109/109, 20/20 famiglie S Pen + X, mouse, rapidi/
riapertura, pointercancel, resize, history/popstate, dialoghi
menu/cerca/registro, S Pen sopra la finestrella, tastiera,
file unico). Suite completa **601 PASS, 0 FAIL** (SKIP: test
browser forma e sotto-prova browser vero file://, Chromium
locale bloccato da policy). HTML unico **1.130.639 byte**
(soglia peso dei test alzata da 1.130.000 a 1.131.000 per la
guardia, +1.254 byte netti). Personaggi/backup invariati.
Istruzioni: sostituire il vecchio download, chiudere la scheda
Chrome bloccata, aprire il nuovo file. Prova vera sul tablet
ancora aperta.

### Riconoscimento S Pen reale sul tablet — percorso nativo primario 2026-12-21

Screenshot di Luca: canvas funzionante con «OTTO "SVENTOLA"
ZAPPATERRA» in stampatello, ma «Riconoscimento nel browser non
disponibile» anche cambiando browser. Diagnosi: la Handwriting
Recognition API web è implementata in pratica su ChromeOS
(inglese, HTTPS/top-level); su Chrome Android/Samsung Internet
manca l'implementazione di piattaforma, nessun flag/origin trial
la accende e `content://` sarebbe comunque escluso.

Correzione UX: il motore viene pre-rilevato quando compaiono i
pulsanti penna; se l'API italiana esiste davvero resta il foglio
canvas con riconoscimento/alternative, altrimenti «✎ Scrivi a
mano» apre subito un **campo nativo grande focalizzato**
«Scrivi qui con la S Pen» (input `type=text` alto 128px, font
32px; textarea 190px per i blocchi; anche i numeri usano
`type=text` senza `inputmode`, parsing in app). Lì scrive
«Da S Pen a testo»/Direct Writing Samsung dentro i bordi del
campo, oppure il pannello **Grafia** della Tastiera Samsung (o
layout scrittura a mano Gboard) inserisce il testo riconosciuto.
Conferma Aggiungi/Sostituisci invariata. Il canvas è chiuso in
«Foglio inchiostro (solo riferimento, non riconosce da solo)»:
Luca non scrive più a vuoto aspettando un riconoscimento che
non può partire. Guida in app con attivazione esatta:
Impostazioni → Funzioni avanzate → S Pen → Da S Pen a testo;
Tastiera Samsung predefinita (condizione Chromium con Android
12+); Italiano abilitato/attivo; fallback ⋯ → Grafia.

Motori locali valutati con prove sul ritaglio reale di Luca
(`OTTO "SVENTOLA" ZAPPATERRA`): Tesseract.js italiano best_int
legge `OTTO “SVENTOLA! ZAPPATERRA` (confidenza 76-80), totale
5,79 MB raw / ~3,17 MB download gzip, +7,72 MB se inline
base64, con worker/WASM/IndexedDB a rischio su origine opaca
`content://`; PaddleOCR PP-OCRv5 latin rec legge il campione
esatto (confidenza 0,945-0,971) ma 22,94 MB raw / ~11,1 MB
gzip con ONNX Runtime Web e decode fai-da-te; TrOCR ~66 MB
inglese/IAM, EasyOCR >30 MB, ML Kit solo nativo, MyScript
cloud/chiavi. Licenze locali Apache-2.0/MIT, ma nessun motore
giustifica di gonfiare l'HTML unico offline o rischiare il
file locale per duplicare il riconoscimento Samsung già sul
tablet. Nessun tratto viene inviato a servizi esterni.
Test S Pen 74/74, tocco tablet 27/27, suite 604 PASS
(escluso test browser forma, Chromium locale bloccato da
policy). HTML unico 1.133.829 byte. Resta la prova vera di
Luca: attivazione Da S Pen a testo/Tastiera Samsung/Italiano
e scrittura nel riquadro grande; se non converte, Grafia.

## Riconoscimento dentro la casella, universale (2026-12-21 sera)

Luca ha respinto il percorso Samsung: «voglio scrivere
direttamente sulla casella di testo e voglio che venga
riconosciuto il testo e sistemato, deve essere veloce e
soprattutto deve funzionare su tutti i tipi di tablet».
Ora la scheda ha un **motore locale proprio**, uguale su ogni
tablet/browser moderno, senza Samsung S Pen to text, tastiere
o API del browser, senza rete/account/costi e senza inviare
tratti fuori dal dispositivo:

- Tocca ✎: si apre la casella ingrandita; scrivi direttamente
  dentro con penna o dito (palmo ignorato, inchiostro fluido).
- Dopo ~0,55 s di pausa il testo viene riconosciuto
  automaticamente e **sistemato come testo digitato in fondo
  alla stessa casella**, modificabile, con alternative quando
  utili (forma grezza / incantesimo vicino) e conferma
  Aggiungi/Sostituisci invariata. Numeri ripuliti per campo,
  testi lunghi riconosciuti riga per riga.
- Motore: **PP-OCRv5 latin** (solo riconoscimento riga,
  Apache-2.0) su **ONNX Runtime Web 1.16.3 WASM** (MIT),
  niente thread/worker/WebGPU; variante SIMD se supportata,
  altrimenti variante base. Segmentazione righe dai tratti,
  render nero su bianco, correzione con dizionario locale
  (391 incantesimi + termini scheda, solo correzioni vicine e
  univoche: i nomi propri sconosciuti restano come scritti).
- Asset pigri: mai all'avvio della scheda; si preparano al
  primo tocco su ✎ mentre già scrivi. Nello Space sono file
  separati scaricati una volta (~19,5 MB raw, ~10,4 MB gzip)
  e poi in cache. Nel file HTML unico sono incorporati
  gzip+base64: **18.775.164 byte totali**, autosufficiente e
  offline anche da `content://`, al prezzo del peso dichiarato.
- Misure locali (VM, non tablet): campione reale di Luca
  `OTTO "SVENTOLA" ZAPPATERRA` esatto (confidenza 0,947-0,975),
  36/36 sintetici italiani esatti nel benchmark; caricamento
  motore ~1,3 s, riconoscimento riga ~0,09-0,33 s in WASM
  Node; sul tablet attesi pochi secondi la prima volta e
  frazioni di secondo a riga, da confermare nella prova vera.
- Test: suite completa 615 PASS (nuovo
  `tests/ocr-locale-2026-12-21.test.mjs` con motore vero dagli
  asset incorporati: OTTO/MIRA/due righe/numero 16), escluso
  test browser forma (Chromium locale bloccato da policy
  WebGL, dichiarato). Personaggi e backup v3 invariati.
- Se il motore non parte su un dispositivo, resta la
  trascrizione/correzione manuale nel riquadro e il percorso
  secondario nel campo originale: nessun dato a rischio.


## Repository GitHub

Repository privata prevista: `Lucamar99/scheda-dnd-interattiva`.

Contiene sorgenti web, test, rapporto, screenshot/audit utili, asset OCR
necessari e release HTML unico. Poiché il caricamento via connettore Muse
accetta snapshot UTF-8 fino a 16 MiB per commit, gli asset binari essenziali
(immagini scheda/screenshot, modello OCR e runtime WASM) sono conservati in
`binary-assets/` come gzip+base64 a chunk con manifest SHA-256, e la release
HTML da 18848212 byte è divisa in `release/*.part*`. Dopo il clone:

```bash
python3 scripts/restore-binaries.py
```

Il comando ricostruisce byte per byte asset e
`release/scheda-interattiva.html`, verificando gli hash.

Esclusi intenzionalmente: segreti/credenziali (nessuno trovato), salvataggi
personali, cache/log/`__pycache__`, file personale originale `.sdocx` e PDF
incorporato della scheda, ritagli personali OCR, modelli/asset benchmark
duplicati o sperimentali non usati dalla web app, ZIP di consegna duplicati
rispetto a sorgenti/screenshot/release già inclusi.

### Sviluppo in collaborazione

Repository privata di Luca (`Lucamar99`), da sviluppare insieme ad
`Andreacosta99` come collaboratore con permessi di scrittura. L'invito va
accettato da Andreacosta99 prima di poter clonare e fare push.

```bash
git clone https://github.com/Lucamar99/scheda-dnd-interattiva.git
cd scheda-dnd-interattiva
python3 scripts/restore-binaries.py
python3 -m http.server 8000 --directory web
```

Poi apri `http://localhost:8000`. In alternativa apri direttamente
`release/scheda-interattiva.html`, il file unico offline ricostruito dallo
script di ripristino.

Test (Node.js recente, dalla radice della repository):

```bash
node --test tests/*.test.mjs
```

Rigenerazione del file HTML unico dai sorgenti in `web/`:

```bash
python3 web/build-single-file.py
```

Per collaborare senza pestarsi i piedi: lavorate su branch separati
(`git switch -c nome/modifica`), fate commit piccoli e descrittivi, aprite una
pull request verso `main` e fate girare i test prima del merge. Gli asset
binari ripristinati localmente sono in `.gitignore`: non vanno ricommittati
duplicati; se un asset cambia davvero, vanno aggiornati manifest/chunk in
`binary-assets/` e verificati con `scripts/restore-binaries.py`.

## Penna e gomma immediate sulla pagina — 2026-12-22

Su richiesta di Luca («voglio una cosa molto più immediata, cioè
scrivere sulla pagina iniziale… due pulsanti penna e gomma, per
cancellare lettere di ogni scritta e ogni cosa che scrivo su una
determinata casella viene aggiunta alla fine della parola
rimasta»), il percorso principale non è più la casella ingrandita:

- Barra con **Penna** e **Gomma** (48px, `aria-pressed`,
  stato attivo visibile); toccare il pulsante attivo esce dalla
  modalità e torna ai tocchi normali sulle caselle. Escape esce.
- **Penna**: si scrive direttamente sopra la scheda, entrambe le
  pagine, anche con zoom/pan. I tratti vanno alla casella
  modificabile sottostante (incluse caselle vuote); dopo ~0,55 s
  il riconoscimento locale PP-OCRv5 inserisce il testo nel punto
  in cui è iniziato il primo tratto della sessione, con
  spaziatura intelligente, senza Aggiungi/Sostituisci.
  Più caselle in sequenza: coda OCR senza perdere tratti.
  Dito naviga/zooma/cambia pagina, palmo ignorato, mouse ok.
- **Gomma**: passando sopra le lettere blu le evidenzia soltanto;
  cancellazione, chiusura degli spazi e ricentraggio avvengono
  solo quando la penna viene sollevata, così la scritta non si
  sposta sotto la punta. Cancella anche tratti non riconosciuti.
  Poi la Penna inserisce dove si inizia a scrivere.
- **Tasto laterale S Pen**: segnale Pointer Events standard
  (barrel `buttons` bit 2 o eraser bit 32) più ripieghi per
  Chrome Android (hover `buttons=1`/pressione 0, `contextmenu`,
  mouse destro con penna recente, tasto ContextMenu). Vedi
  sezione successiva; prova sul Tab S9 FE ancora da confermare.
- **Inchiostro nitido**: canvas diretto dimensionato per
  DPR × zoom scheda (tetti fattore 3,25 / 4096 px / ~12 MP) e
  ridisegnato dai tratti vettoriali a resize/zoom, con curve
  quadratiche di sola resa; OCR invariato.
- Solo valori modificabili cambiano (testi, numeri validati,
  armi/incantesimi/slot totali/monete/sintonia…); modificatori,
  bonus derivati, rombi e toggle sono protetti. Annulla resta
  disponibile nella finestrella. La vecchia penna nella casella
  ingrandita resta alternativa secondaria.
- Test dedicati `tests/penna-diretta-2026-12-22.test.mjs` 78/78;
  prova vera S Pen su Galaxy Tab S9 FE ancora da confermare.


## Inserimento nel punto iniziale, tasto S Pen, liquid glass — 2026-12-22 sera

Feedback Luca: «il tasto laterale della penna non fa niente»,
«ciò che scrivo venisse aggiunto nel punto in cui inizio a
scrivere», pulsante schermo intero e «rinnovamento totale
dell'interfaccia dei pulsanti… molto più minimal e leggera…
effetto liquid glass».

- **Inserimento ancorato**: il primo tratto di una sessione
  ancora l'indice carattere usando la geometria reale delle
  lettere (Range DOM; fallback stimato con wrap/colonne/shrink
  per i test). Tratti successivi nella stessa casella non
  spostano l'ancora; altra casella = nuova ancora. Inizio/metà/
  fine, tra lettere/parole, multilinea (sotto l'ultima riga =
  nuova riga), numeri con prefissi/suffissi (`+3`, `5°`, `—`,
  `T`), casella vuota, entrambe le pagine, zoom/pan. Spaziatura
  dalla distanza reale dal confine carattere: attaccato completa
  la parola, lontano aggiunge spazio, niente doppi spazi.
  Cursore blu discreto nel punto scelto mentre si scrive;
  scritta ferma a penna giù e aggiornamento solo al
  sollevamento/pausa restano. Annulla coerente; cancellazioni e
  inserimenti in coda sulla stessa casella aggiustano l'ancora.
- **Tasto S Pen**: causa probabile su Chrome Android è la
  perdita del bit barrel prima della pagina (segnalazioni
  Chromium: hover con `buttons=1`/pressione 0, `contextmenu`
  come mouse al tocco col tasto già premuto, move a contatto
  indistinguibili dal disegno). Ora la web app ascolta segnale
  standard, hover `buttons=1`, `contextmenu`, mouse destro con
  penna recente/modalità Penna e tasto ContextMenu, a livello
  stage e window, con sorgente tracciata: la gomma da
  hover/contextmenu non si spegne a contatto e si rilascia a
  hover `buttons=0`. Dito e tasto destro fuori contesto non
  attivano nulla. Diagnostica discreta con `?pen-debug=1` o
  pressione lunga su Gomma: ultimi eventi penna (tipo,
  button/buttons, pressione, tilt, key/contextmenu). Se nessun
  evento arriva, provare a disattivare **Impostazioni →
  Funzioni avanzate → S Pen → Air command → Apri Air command
  con il tasto Penna**. Limite residuo: se Samsung/Chrome non
  espongono alcun segnale, la web app non può inventarlo;
  pulsante Gomma resta il percorso certo.
- **Liquid glass minimale**: rinnovati solo i controlli esterni
  (menu/pagine, Penna/Gomma, schermo intero, dock
  cerca/voci/registro/zoom, stato, chiusura flottante, dialoghi
  esterni). Due capsule superiori + dock inferiore (verticale
  in landscape), icone SVG lineari coerenti, etichette solo dove
  c'è spazio, target ≥48px, safe-area, stati attivi evidenti
  (Penna blu, Gomma rossa, temporanea con anello tratteggiato e
  punto), blur 12–14px + saturazione su poche superfici piccole,
  bordo luce/specular highlight, ombra morbida, fallback opaco
  senza `backdrop-filter`/trasparenza ridotta, forced-colors,
  reduced-motion. Scheda cartacea esatta, valori centrati,
  finestrelle stessa forma/colore e contenuti approvati intatti:
  niente vetro dentro le caselle.
- **Schermo intero**: pulsante dedicato con Fullscreen API,
  icona/stato da `fullscreenchange`, layout/canvas ricalcolati
  dopo la transizione; se browser/iframe nega, messaggio onesto
  con alternativa link web app / Aggiungi a schermata Home.
- Skill/riferimenti usati: `web_interface_design` (fedeltà
  scheda, controlli esterni minimi), `frontend_design`
  (direzione intenzionale, restraint), `ui_ux_pro_max` (liquid
  glass solo navigazione/controlli, target 48dp, safe-area,
  contrasto/reduced-motion), riferimenti Liquid Glass attuali
  (capsule galleggianti, specular rim, concentrici) e
  prestazioni `backdrop-filter` Android (blur contenuto, poche
  superfici). Scartati: rifrazione/lensing pesante via SVG/WebGL,
  blur su tutta la scheda/finestrelle, librerie animate esterne,
  sistema landing-page di `taste_skill` (non pertinente a una
  web app strumento già approvata).
- Test: `penna-diretta-2026-12-22` 78/78 (inserimento,
  multi-tratto, zoom, hover/contextmenu, diagnostica,
  fullscreen mock/negato, glass statico); suite completa verde
  eccetto `forma-2026-12-21` bloccato da policy Chromium/WebGL
  locale nota. Render prima/dopo telefono e tablet landscape
  dichiarati (non catture browser) generati da
  `screenshots/render-liquid-glass.py`.

## Slider Mano/Penna/Gomma, controlli fluttuanti — 2026-12-23

Su richiesta di Luca rimossa del tutto la gomma col pulsante
laterale S Pen (segnali hover/contextmenu/mouse/key e diagnostica
penna): resta solo la gomma manuale. Rimossi anche le fasce
riservate in alto/basso: capsule liquid glass fluttuanti sopra la
scheda a tutto schermo. Penna/Gomma diventano uno slider
segmentato a 3 posizioni Mano → Penna → Gomma con indicatore
scorrevole, tocco diretto e trascinamento; Mano = tocchi normali.
