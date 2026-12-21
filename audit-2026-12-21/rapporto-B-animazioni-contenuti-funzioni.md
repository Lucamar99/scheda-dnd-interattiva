# Revisione B — Animazioni, contenuti, funzioni
Scheda D&D interattiva (web app separata; Compagno 5.5 non toccato) · 2026-12-21
Ambito: `web/app.js` (1062 righe, letto tutto), `web/app.css` (163), `web/index.html`, `spells.json`, `hotspots.json`. Nessuna modifica ad app/Space/Drive: solo questa cartella di audit.

## Verdetto in una riga
La struttura è sana (109/109 voci con pannello dedicato, 391 incantesimi, calcoli demo corretti), ma l'esperienza percepita è rovinata da tre cose: **ritardo fisso di 260 ms prima che succeda qualsiasi cosa**, **FLIP che schiaccia il pannello in modo non uniforme** (testo/maniglia/X distorti, contenuto invisibile per il primo 35%), e **contenuti duplicati/OCR negli incantesimi** (151/151 «livelli superiori» mostrati due volte). In più: race reali in chiusura/riapertura e nel tasto Indietro, un bug d'attacco «CD 12 → d20+12», pannelli-testo senza alcun contenuto approfondito.

---

## 1. Mappa del sistema (com'è fatto)

### Apertura pannello FLIP — `app.js:409-493`, `app.css:74-86`
- `hotspotRect(h)` (415-419): rettangolo schermo della casella da `sheet.getBoundingClientRect()` + coordinate normalizzate 0-1000. Corretto anche con zoom/pan (il rect include la transform).
- `flipTransform(from,to)` (424-427): `translate(from.left-to.left, from.top-to.top) scale(from.w/to.w, from.h/to.h)`, `transform-origin:0 0` (css:83). Matematicamente giusto per l'angolo alto-sinistra.
- Apertura (446-458): 3 keyframe, **460 ms**, `cubic-bezier(.22,.9,.26,1)`; keyframe intermedio a offset .38 («lift»: 35% del percorso verso il centro pannello, casella ×1.18, `rotate(-0.7deg)`, ombra 0 22px 48px); contenuto `#sheet-content` separato: opacità 0 fino a offset .35, poi fade+`translateY(14px)→0`, stessa durata 460 ms.
- Chiusura (479-488): inversa, **420 ms**, `cubic-bezier(.4,.05,.3,1)`, contenuto fade-out 180 ms; `sheetAnim.onfinish=finish` + fallback `setTimeout 520`.
- Backdrop (css:69-74): opacità .38s + `backdrop-filter: blur(2px) saturate(.85)` a tutto schermo.
- Pannello: `position:fixed; bottom:12px; width:min(680px,100vw-16px); max-height:84dvh; overflow-y:auto` — **ancorato in basso, non al centro** (vedi D6).
- Reduced motion (438-441, 474): apertura fade 140 ms; **chiusura istantanea senza fade**; backdrop .12s senza blur (css:146-148).
- Se già aperto (`alreadyOpen`, 429/435) o senza rect sorgente: **nessuna animazione**, swap istantaneo del contenuto.
- History: `pushState` all'apertura (436), `history.back()` alla chiusura (468-471), `popstate` chiude (492). Escape chiude (493). X (490) e tocco backdrop (491) chiudono. Maniglia `.grab` solo decorativa.

### Zoom/pan/doppio tocco — `app.js:258-407`
- Pointer Events su `#stage`, mappa `pointers`; pinch (343-350) con `zoomAt` sul punto medio, pan solo se `scale>1.01` e movimento cumulato >6 (353), rotella ±15% (377-380), scala clamp 1–4.5 (384), `clampPan` con +60px di slack (392-397).
- Tap: `moved<8` (Manhattan) e durata <400 ms (361). **Doppio tocco** se secondo tap entro **320 ms** e 40px: zoom a 2.4 o reset (363-367). **Singolo tocco su voce: apertura ritardata di 260 ms** con `setTimeout` + guardia `lastTap===now` (371).
- Nessuna transizione su `#sheet`: zoom da doppio tocco, reset e rotella sono **snap istantanei** (css:36-40, nessun `transition`).

### Salvataggio/personaggi/backup/registro — `app.js:101-122, 934-1026`
- `localStorage` chiave `scheda-interattiva-v1`, salvataggio sincrono a ogni `update()` (118-121), errori ingoiati in silenzio. (La sincronizzazione Space è un altro codebase, fuori ambito.)
- Menu personaggi: apri/duplica/nuovo vuoto/nuova demo/elimina attivo (senza conferma)/export/import JSON. Registro tiri: ultimi 60, senza orario, **non incluso nel backup**.

### Pannelli e azioni — `app.js:495-932`
109 hotspot (56 pag.1 + 53 pag.2), tutti con ramo dedicato in `renderSheet` (522-693); fallback generico `Voce della scheda.` (687) irraggiungibile. Azioni via delega `data-action` (780-932): stepper con limiti (775-779), tiri d20 vantaggio/svantaggio/dado fisico (508-520), PF danni/cura/temporanei+annulla (837-863), Dadi Vita (864-874), morte (875-886), slot (887-891), armi (695-717, 892-901), incantesimi ricerca/lancio/dadi/concentrazione (719-772, 902-930), riposo lungo in due posti (859-863, 891/873).

---

## 2. Difetti per gravità (causa radice + correzione precisa)

### P0 — si sentono a ogni tocco / dati sbagliati

**D1. Ritardo percepito: 260 ms di nulla, poi 460 ms di animazione.**
`app.js:371` — ogni singolo tocco su voce aspetta 260 ms (per distinguere il doppio tocco) senza **alcun feedback** (niente evidenziazione della casella premuta); il contenuto poi resta invisibile fino a ~161 ms dentro l'animazione (454-458). Totale tocco→contenuto leggibile ≈ 420-720 ms. È il difetto «animazioni non perfette» principale.
*Correzione:* aprire **subito** al `pointerup` quando il tap colpisce una voce; riservare il doppio-tocco-zoom ai tocchi che **non** colpiscono voci (e a pizzico/pulsante ⤢). Se si vuole mantenere il doppio tocco sulle voci: feedback immediato entro 1 frame (clone/highlight della casella, scala 1.03, ombra, 90 ms) e ritardo massimo 180 ms. Mai 260 ms muti.

**D2. Doppio tocco «lento» apre e richiude.**
Finestra doppio tocco 320 ms (363) > ritardo apertura 260 ms (371): secondo tocco a 261-320 ms trova il pannello già in apertura e il backdrop (z-40, copre lo stage) riceve il tocco → `closeSheet` (491). L'utente voleva zoomare, ottiene apri-chiudi.
*Correzione:* con D1 il problema sparisce; in alternativa finestra doppio tocco ≤ ritardo (es. entrambi 220 ms) e backdrop non cliccabile per i primi 350 ms dall'apertura.

**D3. FLIP non uniforme: pannello schiacciato, maniglia e X distorti.**
`flipTransform` scala X e Y in modo indipendente. Misurato a 390px (foglio 390×500, pannello ~374×300): `incantesimo-0` sx=0.69 sy=0.04 (rapporto 16.9), `nome` 7.6, `slot-1` 4.3, `abilita-*` 4.0, `monete-*` 0.34. Il contenuto è nascosto, ma **`.grab` e `#sheet-close` non sono dentro `#sheet-content`** (index.html:29-31): si vedono schiacciati/stirati per tutta la prima metà, insieme a bordo e ombra deformati. Il `rotate(-0.7deg)` aggiunge «gimmick» su testo già distorto.
*Correzione (consigliata):* **clone-ghost della casella** — un elemento separato con lo stesso aspetto della casella (sfondo pergamena, valore centrato) che si solleva (120 ms, scala 1.06, ombra crescente), poi morph verso il rettangolo pannello (260 ms) mentre il pannello vero fa crossfade negli ultimi 120 ms; chiusura inversa. In alternativa minima: maniglia+X dentro il contenitore che fa fade, niente rotate, e scala uniforme `s=min(sx,sy)` con `clip-path: inset()` animato per la parte eccedente.

**D4. «A livelli superiori» duplicato in 151/151 incantesimi.**
Verificato sui dati: per tutti i 151 incantesimi con `higherLevels`, lo stesso testo è già in coda a `description`; il pannello stampa entrambi (`app.js:758-760`). L'utente legge due volte lo stesso paragrafo, con in mezzo il titolo «A livelli superiori».
*Correzione:* in `spells.json` rimuovere il paragrafo da `description` (o in render non stampare `higherLevels` se già contenuto); rigenerare file unico e Space dalla stessa fonte.

**D5. Arma con bonus «CD 12» tira attacco d20+12.**
`weaponSheet` (697-702) estrae il primo numero da `w.bonus`: la riga demo «Marchio del Cacciatore / CD 12» (52) offre «Tira d20 +12». Stesso per qualsiasi riga CD scritta a mano.
*Correzione:* se `bonus` contiene «CD», mostrare «CD 12: il bersaglio tira…» senza pulsante attacco (o con tiro salvezza del bersaglio); attacco solo per pattern `^[+-]\d+$`.

**D6. Il pannello non va «verso il centro»: è ancorato in basso.**
`app.css:77` `bottom:12px`: un pannello corto (es. CD incantesimo) finisce nel terzo inferiore; il FLIP converge lì, non al centro richiesto da Luca. Su schermi alti il salto casella→basso è evidente.
*Correzione:* centrare verticalmente (`inset:0; margin:auto; height:fit-content; max-height:min(84dvh, …)`) mantenendo margine basso per tastiera; oppure `bottom` calcolato per centrare i pannelli corti. Verificare con tastiera aperta (vedi D14).

**D7. Race chiusura→riapertura: il pannello riaperto si richiude da solo.**
`closeSheet` assegna `sheetAnim.onfinish=finish` (487) senza guardia: se durante i 420 ms di chiusura si riapre (tocco su voce dopo chiusura rapida, o `open` da link), la vecchia animazione finisce e `finish()` nasconde box e backdrop **mentre `currentSheet` è aperto**. Il fallback 520 ms è guardato (`!currentSheet`, 488), `onfinish` no.
*Correzione:* token di generazione: `const gen=++sheetGen; sheetAnim.onfinish=()=>{if(gen===sheetGen&&!currentSheet)finish()}` e `sheetAnim?.cancel()` prima di ogni nuova animazione (apertura e chiusura).

**D8. Race tasto Indietro: `popstate` può chiudere il pannello sbagliato.**
Chiusura via X chiama `history.back()` (470); il `popstate` arriva asincrono: se nel frattempo l'utente ha già riaperto un'altra voce, il handler (492) chiude **quella**. Simmetrico: apertura durante chiusura non ripusha history in modo coerente (`sheetHistoryPushed` resettato subito, 469).
*Correzione:* marcare lo stato history con id+generazione e ignorare `popstate` che non corrisponde alla chiusura in corso; o non chiamare `history.back()` alla chiusura manuale e gestire `pushState` a ogni apertura con controllo in `popstate` (chiudi solo se lo stato corrente non è una voce).

### P1 — bug funzionali e contenuti

**D9. Lancio incantesimo senza slot: lancia lo stesso, in silenzio.**
`spell-cast` (910-918): se gli slot del livello sono esauriti (o totali=0) non consuma nulla ma imposta comunque la concentrazione e non avvisa. Nessuna scelta di slot superiore (upcast), nessun lancio rituale, dadi sempre base anche con slot superiore, trucchetti non scalano col livello personaggio.
*Correzione:* se nessuno slot disponibile ≥ livello: messaggio inline «Nessuno slot di livello N disponibile» e niente concentrazione; selettore slot (livello incantesimo…9) con dadi/CD aggiornati; pulsante «Lancia come rituale» se `ritual`.

**D10. Danni arma multi-gruppo ignorati.**
`rollExpression` (79-87) prende solo il primo `NdN±M`: «1d8+5 taglienti +2d6 fuoco» tira solo 1d8+5 (verificato eseguendo la funzione reale). Pulsante danni presente anche se il testo non contiene dadi → click muto (704-705, 894-895).
*Correzione:* sommare tutti i gruppi `NdN` con dettaglio per tipo; nascondere/disabilitare il pulsante se nessun dado.

**D11. Pannelli-testo senza contenuto approfondito (contrario alla richiesta).**
Solo campo di modifica, zero spiegazione/valore/regola: `nome, background, classe, specie, sottoclasse, velocita, taglia` (530-536), `addestramento, privilegi, tratti-specie, talenti, aspetto, storia, lingue, equipaggiamento` (636-641, 672-676). `mod-incantatore`/`cd-incantesimo` (648-655) solo info, nessuna azione. Luca ha chiesto «espandersi con tutti i contenuti approfonditi»: oggi metà delle voci è un form nudo.
*Correzione:* per ogni tipo aggiungere almeno: valore attuale in evidenza, 2-4 righe di regola 2024 pertinente, collegamenti (es. specie→tratti, classe→privilegi/slot, velocità→movimento/Scatto), e solo sotto la modifica. Tabella completa in §3.

**D12. Residui OCR in spells.json.**
12 descrizioni con coda spazzatura: Anti-individuazione («N uwz!;;»), Benedizione e Guida (numero di pagina «47»/«79» in coda), Bocca Magica, Cerchio di Teletrasporto, Cordone di Frecce, Giara Magica, Intralciare, Lentezza, Protezione dall'Energia («..---», «p--», «r------»), Controllare Tempo Atmosferico (tabella appiattita «…34 Fresco 45…»), Ristorare Superiore (elenco senza separatori, troncato). Gittata «i ncantatore» in 4 incantesimi (Interdizione alle Lame, Localizza Animali o Vegetali, Manto del Crociato, Ritirata Rapida) — si vede anche come etichetta sulla scheda. «·» spurio in Dardo Incantato/Proiezione Astrale.
*Correzione:* pulizia mirata dei 12+4+2, poi controllo automatico in build (coda descrizione deve finire con punteggiatura; niente `\n\n\d+$`).

**D13. Ricerca incantesimi debole e con flicker.**
Solo sottostringa sul nome, **sensibile agli accenti** («invisibilita» non trova «Invisibilità»), max 30 risultati senza conteggio né filtri; campo `classes` presente nei dati ma **mai usato** (0 riferimenti in app.js) né mostrato nel pannello; meta risultato solo livello+scuola. Ogni tasto ri-renderizza tutto il pannello e rifocalizza con hack inline `oninput` (725-728): flicker, scroll che salta, cursore forzato in fondo.
*Correzione:* normalizzare accenti (`normalize('NFD')`), filtri livello/classe/concentrazione/rituale, mostrare classi nel pannello, aggiornare solo la lista risultati (non tutto `innerHTML`), debounce 80 ms.

**D14. Tastiera e resize non gestiti.**
Nessun `visualViewport`, nessuno `scrollIntoView`: con tastiera aperta il pannello (84dvh, bottom 12px) può finire coperto e il pulsante «Salva» sotto la tastiera; `resize` (398) rilancia `layout()` senza debounce → `renderLabels()` con fit-font sincrono a ogni evento (vedi D18) proprio mentre la tastiera si anima. Rotazione con pannello aperto: `lastSourceRect` stantio (la chiusura ricalcola da `sourceRectFor`, bene, ma se la pagina è cambiata ricade sul rect vecchio, 473).
*Correzione:* `interactive-widget=resizes-content` nel meta viewport o listener `visualViewport` che sposta il pannello sopra la tastiera; debounce resize 120 ms; alla rotazione chiudere o ri-ancorare il pannello.

**D15. `update()` distrugge focus e input non salvati.**
Ogni azione riscrive `innerHTML` del pannello (121, 689): focus perso (tastiera/AT), campi arma/note non salvati persi se si tira prima di salvare, quantità PF salvata solo dopo l'azione. Il pannello cambia altezza di scatto quando appare il risultato (ancorato in basso: cresce verso l'alto, pulsanti che saltano sotto il dito).
*Correzione:* aggiornare solo le parti cambiate o ripristinare focus/valori; animare l'altezza (FLIP 180 ms) o riservare spazio al risultato.

**D16. Regole 2024 non applicate dove il pannello le promette.**
- Scudo: toggle (806) non cambia CA ±2 (548).
- Livello: `hitDiceMax=level` (797) schiaccia multiclasse; bonus competenza non si aggiorna; PE stepper ±1 (540) inutilizzabile; nessuna soglia PE.
- Morte: 3 successi non stabilizza (si può continuare a tirare), 3 fallimenti nessun esito, cura da 0 PF non azzera i tiri, danno a 0 PF non aggiunge fallimento, danno massiccio ignorato (875-886, 847-848).
- Riposo lungo non chiude concentrazione; riposo breve non esiste come azione (solo Dado Vita singolo); concentrazione: nessun TS quando si subiscono danni.
- Slot: spesi possono superare i totali (803), totali ridotti sotto gli spesi; etichette mostrano max 4 rombi anche con totale >4 (221: `Math.min(total,4)`) mentre lo stepper arriva a 9.
- Ispirazione: nessun ritiro integrato nei tiri (631-635).
- Monete: stepper ±1, nessuna conversione/totali (680-686).
*Correzione:* applicare le regole o dichiarare «valore libero» nel pannello; priorità scudo→CA, slot spesi≤totali, morte stabilizzazione/esito, cura da 0 azzera tiri.

**D17. Demo Mira: maestrie armi invertite e testi incompleti.**
Arco lungo «Vessazione» e spada corta «Rallentamento» (42, 50-51): nelle regole 2024 è il contrario (arco lungo Rallentamento/Slow, spada corta Vessazione/Vex) — da confermare sul manuale di Luca, ma quasi certamente invertite. «Esploratore esperto: competenza in due abilità» non corrisponde al privilegio 2024 (maestria in un'abilità); talento «Iniziato alla magia: Guida e **un altro**» è un segnaposto; «Lignaggio elfico: incantesimo del lignaggio al livello 3» generico; Nemico prescelto senza lanci gratuiti = bonus competenza. Sottoclasse «—» stampata sulla scheda.
*Correzione:* verificare demo contro Manuale del Giocatore 2024 (fonte canonica di Luca) e completare i testi; la demo è la prima cosa che Luca vede.

### P2 — rifinitura, accessibilità, robustezza

**D18. Jank: blur a tutto schermo + fit-font sincrono.**
Backdrop `blur(2px)` animato in opacità (css:71) su Android = repaint costoso durante i 460 ms. `renderLabels` (283-301): per ogni etichetta (~80) crea un `Range` e chiama `getBoundingClientRect()` in loop con scritture `fontSize` interleave → layout thrash a ogni `update()`/resize; valori lunghi si riducono fino a `6.5*fs` (~2.5px su telefono) poi `overflow:hidden` taglia in silenzio; blocchi testo idem.
*Correzione:* niente blur (solo velo opaco .38) o blur statico senza transizione; fit-font con misura batch (prima tutte le letture, poi scritture) o canvas `measureText`; minimo leggibile con ellissi dichiarata invece di taglio muto.

**D19. Titolo pannello fuori centro di 19px.**
`#sheet-content h2{padding-right:38px}` (css:156) con `text-align:center`: il titolo è spostato a sinistra di metà padding. Per Luca, sensibilissimo al centraggio, è esattamente il tipo di difetto che nota. Idem verificare `.sub`.
*Correzione:* riservare spazio alla X con padding simmetrico `padding:0 38px` o X fuori dal flusso del titolo.

**D20. Accessibilità quasi assente.**
Voci scheda non focalizzabili (hit-test matematico, nessun elemento): tastiera e screen reader non possono aprire nulla; pulsanti icona barra (☰ 🎲 ⤢) solo `title`, niente `aria-label`; pannello senza `role=dialog`/`aria-modal`/etichetta, focus non spostato dentro né ripristinato, nessun trap; dialogo personaggi `role=dialog` senza `aria-modal`, Escape **non** lo chiude (493 chiude solo il pannello); `user-scalable=no, maximum-scale=1` (index.html:5) blocca lo zoom di sistema; target: X ~30px, barra 36px, 83/109 hotspot con un lato <24px a pagina intera su 390px (inevitabile sulla scheda esatta, ma va detto: serve zoom, e il doppio tocco è in conflitto con D1).
*Correzione:* lista voci accessibile alternativa (o hotspot come `<button>` trasparenti focalizzabili), aria-label, focus management, Escape chiude anche dialogo, rimuovere blocco zoom.

**D21. Zoom senza animazione né inerzia.**
Doppio tocco/reset/rotella snap (366, 277, 379); pan senza inerzia; pinch ok ma al sollevamento di un dito il pan singolo può saltare. Contrasto stridente col FLIP curato.
*Correzione:* animare scala/traslazione 260 ms `cubic-bezier(.32,.72,0,1)` per doppio tocco/reset (rAF, interrompibile da nuovo tocco), inerzia leggera sul pan.

**D22. Maniglia decorativa, niente swipe-to-close; scroll chaining.**
`.grab` promette trascinamento inesistente; scroll pannello senza `overscroll-behavior:contain` (css:82): a fine corsa il gesto passa sotto.
*Correzione:* swipe giù sulla maniglia/testata per chiudere (con FLIP inverso dalla posizione trascinata) o rimuovere la maniglia; `overscroll-behavior:contain`.

**D23. Salvataggio/backup fragili.**
`save()` ingoia errori (quota piena = perdita muta, 119); import senza validazione né conferma sovrascrive tutto (984-987), forma invalida = silenzio (alert solo su parse error, 988); oggetti annidati malformati (es. `weapons:[]`, `scores:[99]`) passano e rompono rendering successivo (nessuna guardia in `labelsFor`/`weaponSheet`); export senza `rollLog`/`active`, import forza `active=0`; elimina personaggio senza conferma (1012-1015); `init()` fetch senza catch → scheda vuota muta se json/immagini mancano (1029-1042).
*Correzione:* validazione+normalizzazione import con conferma e riepilogo, backup completo (personaggi+attivo+registro), avviso se salvataggio fallisce, conferma eliminazione, messaggio d'errore di caricamento con riprova.

**D24. Parametri debug in produzione.**
`?frame=mid` mette in pausa l'animazione (459-460); `?demo=lungo` sostituisce il personaggio attivo in memoria (1047-1058) e un successivo `update()` lo **salva sopra** i dati veri; `?voce=`/`?menu=1` utili per screenshot. Da rimuovere o proteggere nella versione consegnata.

**D25. Reduced motion incoerente.**
Apertura fade 140 ms, chiusura istantanea, zoom snap, backdrop .12s: tre comportamenti diversi. Uniformare: fade 120 ms in/out, niente rotate/scala, zoom istantaneo dichiarato.

**D26. Dettagli contenuti.**
- Pannello incantesimo: niente classi, niente «attacco con incantesimo +X» per incantesimi d'attacco, tipo di danno non strutturato, concentrazione/rituale ripetuti (durata + riga dedicata, 740-744); tempo di lancio lungo (reazioni) come etichetta scheda si riduce a microtesto (233: sostituzioni non coprono i testi lunghi).
- Dadi incantesimo: 17 incantesimi citano `NdN` in descrizione senza pulsanti dado (Guida 1d4, Benedizione 1d4, Anatema, Confusione, Fermare il Tempo…); Cura Ferite tira 2d8 senza aggiungere modificatore da incantatore nel pulsante.
- Etichetta maestria abilità: pallino identico per competenza e maestria sulla scheda (188).
- Inglese residuo UI: praticamente assente (bene); «Background» è il termine della scheda stampata. Fallback «Voce della scheda.» irraggiungibile ma generico.
- Registro tiri: niente orario/personaggio, non esportato.

---

## 3. Contenuti per tipo di pannello (stato)
| Tipo | Titolo/valore | Spiegazione 2024 | Calcolo mostrato | Azioni | Giudizio |
|---|---|---|---|---|---|
| PF, Dadi Vita, Morte, CA, Iniziativa, Percezione passiva, Bonus competenza, Ispirazione | sì | sì, breve | sì | sì | Buoni (ma vedi D16) |
| Caratteristica / TS / Abilità (6+6+18) | sì | formula | sì | tiro + toggle competenza/maestria | Buoni |
| Armi (6) | sì | attacco vs CA | bonus libero | attacco+danni+modifica | Bug CD (D5), multi-dado (D10) |
| Slot (9) | sì | **no** | totali/spesi | usa/recupera | Manca regola riposo/patti |
| Incantesimo (30) | sì | descrizione completa | CD se TS | lancia/dadi/concentrazione | Duplicati+OCR (D4,D12), no upcast (D9) |
| Caratt. incantatore / Mod / CD / Attacco inc. | sì | formula | sì | scelta/tiro | Adeguati |
| Sintonia | sì | 1 riga | — | modifica | Scarno |
| Nome/Background/Classe/Specie/Sottoclasse/Velocità/Taglia/Addestramento/Privilegi/Tratti/Talenti/Aspetto/Storia/Lingue/Equipaggiamento | solo campo | **no** | — | salva testo | **Non approfonditi (D11)** |
| Monete (5) | sì | conversioni | — | stepper ±1 | Scarno |
| Livello/PE | sì | promemoria | bonus competenza | stepper | PE inutilizzabile |

Calcoli verificati (demo Mira): modificatori [0,+3,+2,0,+2,+1], TS For +2/Des +5, Furtività +5, Percezione +4, passiva 14, iniziativa +3, CD incantesimo 12, attacco incantesimo +4, arco/spada +5 — **tutti corretti**. Formule `D.*` (62-75) corrette incl. maestria (doppia competenza) e passiva.

Spells.json: 391 (trucchetti 34; livelli 1-9: 64/63/52/41/48/34/21/18/16), nessun duplicato id/nome, nessun campo vuoto tra id/nome/livello/scuola/tempo/gittata/componenti/durata/descrizione/pagina; descrizioni 90-4915 caratteri, nessuna <80; componenti materiali complete in `components` (214 con M); TS in 155, concentrazione 161, rituale 31, area 102, dadi danno 135 incantesimi/175 espressioni tutte parsabili. Campioni per livello e più lunghi (Desiderio, Richiama Immondo, Muro Prismatico, Trova Famiglio) presenti e completi salvo D4/D12. Inglese nelle descrizioni: solo falsi positivi («creature» italiano).

---

## 4. Valori animazione consigliati (pronti da applicare)
- **Feedback tocco:** immediato, highlight casella 90 ms ease-out (scala 1.03 + ombra) o apertura diretta.
- **Apertura:** totale **380 ms** `cubic-bezier(.32,.72,0,1)`; lift 0-120 ms, morph 120-380 ms; contenuto fade+translateY(10px) da 90 ms, durata 220 ms (mai invisibile oltre 100 ms); backdrop opacità 240 ms, **niente blur**; niente rotate.
- **Chiusura:** **300 ms** `cubic-bezier(.4,0,.2,1)` (più rapida dell'apertura), contenuto fade 120 ms; destinazione ricalcolata al momento della chiusura.
- **Swap tra pannelli aperti:** crossfade contenuto 140 ms + FLIP altezza 200 ms, non swap istantaneo.
- **Doppio tocco/reset zoom:** 260 ms stessa curva apertura, interrompibile.
- **Altezza pannello su update:** FLIP 180 ms ease-out.
- **Reduced motion:** fade 120 ms in/out, nessuno spostamento/scala.
- Guardie: token generazione + `cancel()` animazione precedente; backdrop non cliccabile primi 150 ms; `will-change:transform` solo durante animazione.

## 5. Test eseguiti (evidenza)
File in questa cartella: `test_audit.py/.out`, `test_logic.mjs/.out`, `test_headless.mjs/.out`.
- **Statici/dati (Python):** hotspot 109, id univoci 109, pagine 56/53, bounds ok; **hit-test centro 109/109** con la stessa logica dell'app (area minore vince); 9 coppie sovrapposte (Percezione/Sopravvivenza, Sopravvivenza/Carisma, 7 coppie righe incantesimo adiacenti) — centri comunque corretti; target <24px: 83/109 a pagina intera (390px).
- **Spells:** conteggi/campi/duplicati/dadi/OCR come §3; duplicazione higherLevels 151/151; code spazzatura 12; «i ncantatore» 4.
- **Logica (Node, funzioni reali estratte da app.js, non reimplementate):** 14/14 pass (modificatori, TS, abilità, passiva, CD, maestria, esc, clamp dado fisico, PF temp/cura, backup roundtrip nomi/armi/slot). Dimostrati: multi-dado arma ignorato, «CD 12»→nessun dado ma bonus +12 nel pannello, backup senza registro/attivo.
- **Parsing:** `node --check app.js` OK. File unico `scheda-interattiva.html` contiene stessa logica (260/460 presenti, 391 incantesimi incorporati) — generato da `build-single-file.py` dalle stesse sorgenti.
- **Headless browser: NON eseguito — limite dichiarato.** Chromium locale `/opt/meta-chromium/chrome` rifiuta l'avvio headless: `Hatch WebGL domain policy is required for browser startup`; nessun altro browser/Playwright disponibile. Lo script CDP pronto (`test_headless.mjs`: apertura 109 pannelli, tap reale con fotogrammi, doppio tocco, tocchi rapidi, riapertura in chiusura, Escape, viewport 320/360/430/844×390, PF+annulla) va eseguito dove un browser è disponibile o sul Redmi di Luca; le race D7/D8 e il ritardo D1 sono dedotti dal codice e dai timer, non da fotogrammi misurati.
- Non verificabile da qui: sensazione su Redmi Note 14 5G, tastiera Android reale, Space sincronizzato (altro codebase).

## 6. Ordine di correzione consigliato
1. D1+D2 (apertura immediata) → 2. D7+D8 (guardie animazione/history) → 3. D3+D6+valori §4 (ghost centrato) → 4. D4+D12 (dati incantesimi) → 5. D5+D9+D10 (azioni sbagliate) → 6. D11+D17 (contenuti) → 7. D13-D16, D18-D26.
Ogni correzione con test che fallisce prima (timer/race simulabili in Node con fake timers; dati con script Python qui allegato rieseguibile).
