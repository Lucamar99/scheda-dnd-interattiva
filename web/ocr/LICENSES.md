# Motore di riconoscimento scrittura locale

La scheda riconosce la scrittura a mano **sul dispositivo**, senza inviare
tratti a servizi esterni e senza dipendere da Samsung S Pen to text,
tastiere o API del browser.

Componenti inclusi in questa cartella (caricati solo alla prima apertura
della modalità penna, mai all'avvio della scheda):

- `latin-rec.onnx` + `dict.json` + `latin-rec.yml` — modello di
  riconoscimento riga **PP-OCRv5 latin** (PaddleOCR, PaddlePaddle),
  licenza **Apache-2.0**. Copre italiano e altre lingue ad alfabeto
  latino, accenti e punteggiatura inclusi. Solo riconoscimento: la
  segmentazione in righe la fa la scheda dai tratti.
- `ort.min.js`, `ort-wasm-simd.wasm`, `ort-wasm.wasm` — **ONNX Runtime
  Web 1.16.3** (Microsoft), licenza **MIT**. Viene usata la variante
  SIMD quando il browser la supporta, altrimenti quella base: niente
  thread (niente SharedArrayBuffer), niente worker, niente WebGPU,
  così funziona anche dal file HTML unico aperto da `content://`
  senza rete.
