function schedulePenPrediction(){
  if(!penState) return;
  clearTimeout(penState.predictTimer);
  penState.predictTimer=setTimeout(()=>runPenPrediction(false),550);
}
async function runPenPrediction(force){
  if(!penState) return;
  if(!penState.session.strokes.length){
    if(force) penMsg('Scrivi prima qualcosa nella casella.');
    return;
  }
  const token=++penState.predictToken;
  const strokeCount=penState.session.strokes.length;
  penMsg(ocrEngine?'Riconosco…':'Preparo il riconoscimento…');
  try{
    const result=await penRecognizeStrokes(
      penState.session.strokes.slice(),penState.kind);
    if(!penState||token!==penState.predictToken) return;
    // Ha continuato a scrivere durante il riconoscimento:
    // il risultato è già vecchio, si riparte con i nuovi tratti.
    if(penState.session.strokes.length!==strokeCount){
      schedulePenPrediction(); return;
    }
    const box=$('pen-alternatives'); box.innerHTML='';
    result.alternatives.slice(0,4).forEach(text=>{
      const b=document.createElement('button');
      b.type='button'; b.className='ghost pen-alt'; b.textContent=text;
      b.setAttribute('aria-label','Usa alternativa: '+text);
      b.onclick=()=>{ $('pen-transcript').value=text;
        penState.transcriptDirty=false;
        penMsg('Alternativa scelta: controllala e conferma.'); };
      box.appendChild(b);
    });
    if(result.text&&(force||!penState.transcriptDirty)){
      $('pen-transcript').value=result.text;
      penState.transcriptDirty=false;
      penMsg('Riconosciuto: «'+result.text
        +'». Correggi se serve, poi conferma.');
    } else if(result.text){
      penMsg('Nuovo riconoscimento pronto: il testo che hai corretto '
        +'non è stato toccato.');
    } else {
      penMsg('Nessun testo riconosciuto: scrivi più grande e staccato, '
        +'oppure trascrivi nel riquadro.');
    }
  }catch(e){
    if(penState&&token===penState.predictToken)
      penMsg('Riconoscimento non riuscito su questo dispositivo: '
        +'scrivi o correggi il testo nel riquadro «Testo riconosciuto» '
        +'(la scheda e i personaggi sono intatti).');
  }
}
