import pathlib, re
root = pathlib.Path('/home/hatch/workspace/scheda-dnd-interattiva')
p = root/'web/app.js'
src = p.read_text()

# 1. header comment
src = re.sub(r"/\* =+\n   Modalità S Pen.*?={10,} \*/",
"""/* ============================================================
   Scrittura a mano dentro la casella (2026-12-21).
   Ogni campo testo/numero/ricerca ha un pulsante discreto
   «✎ Scrivi a mano». Si scrive direttamente nella casella
   ingrandita con penna o dito (palmo ignorato); dopo una breve
   pausa il testo viene riconosciuto e sistemato come testo
   digitato nella stessa casella. Motore locale universale
   (PP-OCRv5 latin + ONNX Runtime Web WASM): uguale su tutti i
   tablet/browser moderni, offline, tratti mai inviati fuori
   dal dispositivo, nessuna dipendenza da Samsung/tastiere/API
   del browser. Il campo originale e i personaggi non vengono
   toccati finché l'utente non conferma con Aggiungi/Sostituisci.
   ============================================================ */""", src, flags=re.S)

# 2. no prewarm on enhance
src = src.replace("  if(added) prewarmPenEngine();\n", "")

# 3. remove old prewarmPenEngine
src = re.sub(r"function prewarmPenEngine\(\)\{.*?\n\}\n", "", src, count=1, flags=re.S)

# 4. insert OCR block before overlay section
ocr = (root/'ocr-local/ocr-block.js').read_text()
assert '/* --- Overlay carta --- */' in src
src = src.replace('/* --- Overlay carta --- */', ocr + '/* --- Overlay carta --- */', 1)

# 5. replace openPen+renderPen (up to function penMsg)
render = (root/'ocr-local/render-block.js').read_text()
src = re.sub(r"function openPen\(field,btn\)\{.*?\n(?=function penMsg)",
             render, src, count=1, flags=re.S)

# 6. replace schedule+run prediction (up to function confirmPen)
predict = (root/'ocr-local/predict-block.js').read_text()
src = re.sub(r"function schedulePenPrediction\(\)\{.*?\n(?=function confirmPen)",
             predict, src, count=1, flags=re.S)

# 7. exports
src = src.replace(
 "penAcceptsPointer,confirmPen,runPenPrediction,setPenMode,useSamsungPen,state:()=>penState,",
 "penAcceptsPointer,confirmPen,runPenPrediction,setPenMode,useSamsungPen,state:()=>penState,\n    ocr:{ctcDecode,segmentPenLines,correctOcrText,cleanOcrNumber,editDistance,\n      ocrSimdSupported,penRecognizeStrokes,loadOcrEngine,engine:()=>ocrEngine},")

p.write_text(src)
print('ok', len(src))
