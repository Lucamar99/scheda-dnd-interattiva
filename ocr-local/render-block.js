function openPen(field,btn){
  if(penState||penOpening||!field) return;
  // Apertura immediata nel gesto (niente click fantasma tra
  // pulsante e overlay): il motore si prepara in sottofondo
  // mentre l'utente scrive già nella casella.
  prewarmPenEngine();
  renderPen(field,btn);
}
function renderPen(field,btn){
  const kind=penKindFor(field),label=penLabelFor(field);
  const existing=String(field.value||'');
  const multiline=kind==='multiline';
  const session=createPenSession();
  penState={field,btn,kind,label,existing,session,
    engine:'local',transcriptDirty:false,
    predictToken:0,predictTimer:null,resizeHandler:null};
  const kindHint=kind==='number'?'numero':kind==='search'?'ricerca'
    :multiline?'testo lungo (una riga alla volta)':'testo breve';
  const confirmButtons=!existing.trim()
    ? '<button class="act" data-pen-confirm="replace">Inserisci nel campo</button>'
    : kind==='number'
    ? '<button class="act" data-pen-confirm="replace">Sostituisci il numero</button>'
    : '<button class="act" data-pen-confirm="add">Aggiungi al campo</button>'
      +'<button class="ghost" data-pen-confirm="replace">Sostituisci il campo</button>';
  const transcriptAttrs=' id="pen-transcript" data-pen-skip="1" lang="it" '
    +'autocomplete="off" enterkeyhint="done" '
    +(kind==='number'?'autocapitalize="off" spellcheck="false"'
      :multiline?'autocapitalize="sentences" spellcheck="true"'
      :'autocapitalize="words" spellcheck="true"');
  const transcript=multiline
    ? '<textarea'+transcriptAttrs+' rows="3" '
      +'placeholder="Il testo riconosciuto comparirà qui"></textarea>'
    : '<input type="text"'+transcriptAttrs
      +' placeholder="Il testo riconosciuto comparirà qui">';
  $('pen-dialog').innerHTML=
    '<button id="pen-close" aria-label="Chiudi modalità penna">✕</button>'
    +'<h2 id="pen-title">✎ Scrivi a mano</h2>'
    +'<p class="pen-field">Campo: <strong>'+esc(label)+'</strong> · '
    +kindHint+'</p>'
    +(existing.trim()?'<p class="pen-existing">Nel campo ora: «'
      +esc(existing.trim().slice(0,160))+(existing.trim().length>160?'…':'')
      +'» — nulla viene sovrascritto senza la tua scelta qui sotto.</p>':'')
    +'<p id="pen-engine" role="status">'
    +(ocrEngine
      ? 'Scrivi direttamente nella casella: il testo viene riconosciuto '
        +'qui sul dispositivo, senza rete.'
      : 'Preparo il riconoscimento sul dispositivo… '
        +'puoi già scrivere nella casella.')
    +'</p>'
    +'<p class="pen-guide" id="pen-guide">Scrivi grande dentro la casella, '
    +'in stampatello o corsivo, con penna o dito. Dopo una breve pausa il '
    +'testo viene riconosciuto e sistemato in fondo alla casella: '
    +'correggilo se serve, poi conferma. La penna ha priorità: dopo il '
    +'primo tratto, palmo e dito vengono ignorati.</p>'
    +'<div class="pen-box">'
    +'<div class="row pen-tools" role="group" '
    +'aria-label="Strumenti di scrittura">'
    +'<button class="ghost" id="pen-tool-pen" aria-pressed="true">✎ Penna</button>'
    +'<button class="ghost" id="pen-tool-erase" aria-pressed="false">Gomma tratto</button>'
    +'<button class="ghost" id="pen-undo">Annulla tratto</button>'
    +'<button class="ghost" id="pen-clear">Cancella tutto</button>'
    +'<button class="ghost" id="pen-recognize">Riconosci ora</button>'
    +'</div>'
    +'<canvas id="pen-canvas" tabindex="0" role="img" '
    +'aria-label="Casella di scrittura a mano" '
    +'aria-describedby="pen-guide"></canvas>'
    +'<div class="pen-result">'
    +'<label class="field pen-result-label" for="pen-transcript">'
    +'Testo riconosciuto (modificabile)</label>'
    +transcript
    +'</div></div>'
    +'<div id="pen-alternatives" class="row" '
    +'aria-label="Alternative di riconoscimento"></div>'
    +'<p id="pen-msg" role="alert"></p>'
    +'<div class="row pen-confirm">'+confirmButtons
    +'<button class="ghost" id="pen-cancel">Annulla</button></div>'
    +'<details class="pen-samsung" id="pen-samsung-details">'
    +'<summary>Se il riconoscimento non parte</summary>'
    +'<p>Il riconoscimento gira dentro la scheda, su qualsiasi tablet e '
    +'browser moderno, anche senza rete: la prima apertura prepara il '
    +'motore sul dispositivo (qualche secondo), poi è immediato. Se '
    +'qualcosa va storto puoi sempre scrivere o correggere il testo '
    +'direttamente nel riquadro «Testo riconosciuto», oppure usare la '
    +'scrittura del sistema nel campo originale.</p>'
    +'<div class="row"><button class="ghost" id="pen-samsung-btn">'
    +'Scrivi invece nel campo originale</button></div></details>';
  $('pen-backdrop').hidden=false;
  markBackdropOpened('pen-backdrop');
  penSetInert(true);
  try{ history.pushState({schedaPen:true},''); }catch(e){}
  wirePenCanvas();
  bindClick('pen-close',()=>closePen(),'Penna');
  bindClick('pen-cancel',()=>closePen(),'Penna');
  bindClick('pen-samsung-btn',useSamsungPen,'Penna');
  bindClick('pen-tool-pen',()=>setPenMode('pen'),'Penna');
  bindClick('pen-tool-erase',()=>setPenMode('erase'),'Penna');
  bindClick('pen-undo',()=>{ if(penUndo(session)){drawPen();schedulePenPrediction();}
    else penMsg('Nessun tratto da annullare.'); },'Penna');
  bindClick('pen-clear',()=>{ if(penClear(session)){drawPen();
      const pa=$('pen-alternatives'); if(pa) pa.innerHTML='';
      penMsg('Inchiostro cancellato: Annulla tratto lo ripristina.');}
    else penMsg('Non c’è inchiostro da cancellare.'); },'Penna');
  bindClick('pen-recognize',()=>runPenPrediction(true),'Penna');
  const penTranscript=$('pen-transcript');
  if(penTranscript) penTranscript.addEventListener('input',()=>{
    if(penState) penState.transcriptDirty=true; });
  const penDialog=$('pen-dialog');
  [...(penDialog?penDialog.querySelectorAll('[data-pen-confirm]'):[])].forEach(b=>{
    b.onclick=()=>confirmPen(b.dataset.penConfirm); });
  const canvas=$('pen-canvas');
  requestAnimationFrame(()=>{ sizePenCanvas(); drawPen();
    if(canvas&&canvas.focus) canvas.focus({preventScroll:true}); });
  penState.resizeHandler=()=>{ sizePenCanvas(); drawPen(); };
  window.addEventListener('resize',penState.resizeHandler);
  announce('Modalità scrittura a mano per il campo '+label
    +': scrivi nella casella, il testo viene riconosciuto sul dispositivo.');
}
