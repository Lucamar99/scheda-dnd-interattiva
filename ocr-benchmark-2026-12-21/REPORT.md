# Benchmark riconoscimento scrittura locale — 2026-12-21

Obiettivo: scrivere nella casella su qualsiasi tablet, riconoscimento locale veloce,
niente Samsung/browser API/APK/costi/account. Tratti locali noti → **niente detector**:
si ritaglia la bbox dell'inchiostro per riga (cluster Y dei tratti) e si passa solo il
recognizer. Questo è il punto chiave che dimezza i pesi Paddle.

Campione reale: `~/workspace/user/files/1000059795_2_mc7k.jpg` (2048×1280,
sha256 e694e5fb…ea26), testo `OTTO "SVENTOLA" ZAPPATERRA`, aperto da
`content://media/external/downloads/…` su tablet Samsung.
Tempi = CPU locale VM (AMD EPYC, cgroup 1.5 CPU), **non tablet**. 1 thread salvo nota.

## Risultati verificati (script: benchmark_paddle.py, dati: results/paddle_results.json)

Preprocessing PP-OCR rec: input `x` float32 `[N,3,48,W]` dinamico, BGR (RGB quasi
identico), resize altezza 48 mantenendo aspect, normalizzazione `(px/255-0.5)/0.5`.
Output `[1,T,V]` già softmax (righe sommano a 1). CTC greedy: blank=0,
classe i→dict[i-1], spazio implicito finale (V=dict+2). Confidenza = media prob. emesse.

| Modello | Campione tight (957×107→W430) | Campione pulito (tratti su bianco) | Sintetici 36 (18 testi × italic/sans) | ms 1-thread campione / corto |
|---|---|---|---|---|
| latin_PP-OCRv5_mobile_rec | **exact**, conf 0.947 | **exact** 0.965–0.975 | **36/36 exact** | 30.9 / 12.1 |
| PP-OCRv6_tiny_rec | `OTTO SVENTOLA" ZAPPATERRA` 0.958 | `OTTO 'SVENTOLA" ZAPPATERRA` | 32/36 (errori: virgolette/spazi/’) | 7.2 / 3.0 |

- Crop largo con righe del quaderno / intero canvas: crollo (`TO SUTOMO`).
  → Renderizzare i tratti su fondo bianco senza righe, bbox stretta + pad ~12px.
  Pad 40px: v5 perde una virgoletta. Bbox dai tratti = condizione necessaria.
- Larghezza fissa 320 con pad bianco: v5 sintetici 29/36, campione perde virgoletta.
  Larghezza dinamica proporzionale è obbligatoria (W≈430 per la riga campione).
- Sintetici includono accenti (Perché, città, José Ñoño), numeri (42/55, 1.250, +3, 3°),
  nomi/termini D&D: v5 tutti exact. Sono font stampati italic/sans, **non** corsivo vero:
  prova di charset/preprocessing, non di handwriting generale. Unico handwriting reale = campione.
- v6 tiny è 4× più veloce e metà modello, ma sul campione reale sbaglia le virgolette
  e sui sintetici è peggio: non raccomandato come primario. v6 small rec = 21.16MB, scartato a priori (HEAD).
- Quantizzazione: dynamic int8 v5 = 8.11MB (nessun guadagno, Conv non quantizzate);
  v6tiny int8 = 1.22MB ma `ConvInteger` non implementato in ORT CPU (e da verificare WASM) → inutilizzabile così.
  fp16: v6tiny 2.25MB, stessi errori, più lento su CPU; v5 fp16 conversione rotta (errore runtime).
  Static int8 QLinearConv con calibrazione = possibile lavoro futuro, non verificato.
- Detector PP-OCRv5_mobile_det (4,826,518 B) **non serve** con tratti noti. Idem orientation.

## Asset, dimensioni, hash, licenze

### Paddle (Apache-2.0, repo ufficiali Hugging Face PaddlePaddle)
- `latin_PP-OCRv5_mobile_rec_onnx` @89d3a50e: inference.onnx **8,042,023 B**,
  sha256 `7888113072263cb471b93f66dd5e2ad70548dc526fa1ace760d0d973dd121498`, gzip9 7,322,672.
  inference.yml 6,817 B sha256 `0bbe9845…5c84`; dict 836 char (2,615 B UTF-8, include àèéìòù ’ " + ° —), V=838.
  URL: https://huggingface.co/PaddlePaddle/latin_PP-OCRv5_mobile_rec_onnx/resolve/89d3a50e2c27e2e7cceeab0e944c25c807d5db4f/inference.onnx
- `PP-OCRv6_tiny_rec_onnx` @2612ab37: **4,462,639 B**, sha256 `9ef676d6…63e6`, gzip9 4,107,374; dict 6,904 char, V=6906.
- Correzione al prior report: rec latin v5 da solo è 8.04MB, non 22.94MB
  (quella cifra includeva presumibilmente detector+runtime o runtime più nuovo).

### ONNX Runtime Web (MIT) — il vero peso
- 1.23.2: `ort.wasm.min.js` 49,926 + `ort-wasm-simd-threaded.mjs` 20,321 +
  `ort-wasm-simd-threaded.wasm` **11,905,541 B** (gzip9 3,072,815; sha256 `45eaee27…a15`).
- 1.31.1 (latest): wasm 14,848,852 B → peggio; pinnare 1.23.2 (o valutare custom build ridotta ORT, non verificata).
- Totale v5 Space: raw ≈20.02MB, wire gzip ≈10.47MB (brotli meno, ~9MB stimati).
  Totale v6tiny: raw ≈16.44MB, wire gzip ≈7.21MB.
- `env.wasm.numThreads=1` obbligatorio senza cross-origin isolation (COOP/COEP):
  su Space/https senza header e su content:// niente SharedArrayBuffer → single thread SIMD.
  `wasmPaths` deve puntare a file same-origin o blob; default CDN jsdelivr = vietato dai vincoli (offline/no account non è il problema, è la dipendenza rete).

### Tesseract.js 7.0.0 (Apache-2.0; data Apache-2.0, packaging @tesseract.js-data MIT)
- `tesseract.min.js` 62,961 (sha256 `000c27d9…c7`) + `worker.min.js` 111,307 (`576b7df7…6c`)
  + core `tesseract-core-simd-lstm.wasm.js` **3,899,472** (gzip9 1,461,519; `c58b46a4…47`)
  + fallback non-SIMD `tesseract-core-lstm.wasm.js` 3,896,484 (da spedire, scaricato solo se serve)
  + `ita.traineddata.gz` best_int **1,660,998** (raw 3,126,172; sha256 `f702fcfad…d3`).
  Correzione prior: ita best_int raw è 3.13MB, non 5.79MB.
- Download effettivo (un core): raw ≈5.74MB, wire gzip ≈3.18MB. **~3.3× più leggero di Paddle v5.**
- URL: https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js ·
  https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/tesseract-core-simd-lstm.wasm.js ·
  https://cdn.jsdelivr.net/npm/@tesseract.js-data/ita@1.0.0/4.0.0_best_int/ita.traineddata.gz
- ⚠️ Benchmark Tesseract **non rieseguito**: l'installazione npm di prova in /tmp ha
  attivato un blocco di sicurezza sull'esecuzione di quel contenuto; non è stato eseguito.
  Resta il prior report (quasi exact sul campione) **non riverificato**. Da rifare in
  ambiente approvato (browser Space o installazione autorizzata) prima di sceglierlo.
- Vincoli worker: tesseract.js crea Web Worker (`workerBlobURL:true` default: scarica
  workerPath e lo rilancia da Blob). corePath = cartella con le varianti core; langPath
  fetch traineddata.gz; cache IndexedDB. Su content:// (origine opaca): fetch di file
  fratelli impossibile, IndexedDB/localStorage inaffidabili/bloccati, worker da file
  fratello impossibile → tutto inline: worker+core come stringhe Blob, traineddata
  come ArrayBuffer/base64 passato via opzioni/cacheMethod none. Fattibile ma da provare sul tablet.
  PSM consigliato da provare: 7 (riga singola) / 6; whitelist per campi numerici.

## Alternative valutate e scartate
- MyScript iink (vero digital ink): qualità top ma licenza commerciale per dispositivo, account/certificato → viola vincoli.
- TrOCR-small handwritten: ~64MB q8 browser, inglese IAM → troppo pesante.
- EasyOCR latin_g2 CRNN: ~15MB modello + ORT → peggio di Paddle v5.
- AccuScan CRNN int8 4.8MB (repo personale, GNHK inglese, CER ~20%): charset/licenza/qualità non adatti a italiano D&D.
- PP-OCRv6 small/medium: 21/73MB rec. Detector/orientation: inutili con tratti.
- ncnn WASM custom per PP-OCRv5: runtime potenzialmente ~1-2MB, ma build/conversione
  pnnx da fare e mantenere; opzione futura se il peso ORT è inaccettabile, non verificata.

## Raccomandazione integrazione

### Space (https) — primario: Paddle v5 latin rec + ORT Web 1.23.2
Asset same-origin lazy-load al primo uso penna (non bloccare avvio scheda):
`ort.wasm.min.js`, `ort-wasm-simd-threaded.mjs/.wasm`, `latin_rec.onnx`, dict inline (2.6KB).
Wire gzip ~10.5MB una tantum, poi cache HTTP/IndexedDB. Inference in Web Worker
proprio (Blob o file same-origin), numThreads=1, SIMD. Atteso su tablet: da misurare;
CPU VM 1-thread 31ms/riga lunga → anche 5-10× più lento resta <0.5s. Cold load/compile
WASM 12MB = costo vero (secondi), va precaricato in background dopo apertura casella.
Pipeline: tratti → cluster righe → render nero su bianco bbox+pad12 → resize h48 W dinamico
(cap ~1600, oltre spezzare) → CTC greedy → post: trim, virgolette tipografiche→", spazi.
Sempre campo modificabile + conferma (come ora). Fallback se load fallisce: trascrizione manuale.

### HTML unico offline (content://) — due strade
1. **Tesseract inline (~6.3MB HTML)**: core wasm.js come testo JS inline (3.90MB),
   worker da Blob stringa, ita.gz base64 (2.21MB) decompresso via DecompressionStream
   o passato gz a tesseract.js. HTML totale ~6.3MB+app. Più leggero, ma accuratezza
   handwriting da riverificare (prior: quasi exact) e integrazione worker/content:// da provare.
2. **Paddle inline (~13.9MB HTML con gzip+base64, ~26.7MB base64 grezzo)**:
   wasm gzip9 3.07MB→b64 4.10MB, modello gzip9 7.32MB→b64 9.77MB, DecompressionStream('gzip')
   → Blob URL per wasmPaths, modello come Uint8Array a InferenceSession.create.
   Accuratezza migliore verificata, file più pesante da trasferire/aprire sul tablet.
   DecompressionStream e Blob worker su content:// Chrome Android: da provare sul device reale.

Consiglio: Space = Paddle v5 subito. HTML unico = prima prova Tesseract inline sul
tablet di Luca (peso 1/2); se accuratezza/worker non reggono, Paddle gzip-inline.
In entrambi i casi niente detector, niente CDN, niente account, tratti mai fuori dal device.

## File in questa cartella
- benchmark_paddle.py (riproducibile: venv + onnxruntime==1.23.2 pillow numpy pyyaml)
- crops/ (campione tight/pad/clean/canvas + 36 sintetici + synth_meta.json)
- results/paddle_results.json (tutte le righe: modello/modo/pred/conf/ms)
- assets/ (modelli, yml, ORT 1.23.2, Tesseract 7.0.0 core/worker, ita.gz; ~35MB, non spedire così com'è)
