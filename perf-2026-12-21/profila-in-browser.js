/* ============================================================
   Profilazione frame — Scheda D&D interattiva (2026-12-21)
   Strumentazione rAF + PerformanceObserver (longtask / LoAF).
   NON modifica l'app: osserva soltanto, chiama le stesse API
   che usa il tocco (window.__scheda.openSheet/closeSheet).

   Uso nel browser reale (DevTools, anche remote debugging Redmi):
     1. Apri la scheda (Space o copia locale), aspetta che carichi.
     2. Incolla TUTTO questo file nella Console e premi Invio.
     3. await __profila.run({label:'prima'})   // prima della modifica
        ... ricarica con la versione nuova ...
        await __profila.run({label:'dopo'})
        __profila.compare()                    // tabella prima/dopo
   I risultati restano in localStorage (chiave profila-scheda-v1)
   e vengono anche scaricati come JSON.
   Opzioni: {label, repeats:3, warmup:1, settleMs:350, download:true}
   ============================================================ */
(function () {
  'use strict';
  if (window.__profila) { console.info('[profila] già caricato: usa __profila.run({label:"prima"})'); return; }

  /* Campione fisso: stesse voci prima e dopo, entrambe le pagine.
     id verificati su hotspots.json (109 voci). */
  var SAMPLE = [
    { id: 'ca',               page: 1, nome: 'CA (scudo)' },
    { id: 'livello',          page: 1, nome: 'Livello (cerchio)' },
    { id: 'caratteristica-1', page: 1, nome: 'Destrezza' },
    { id: 'abilita-Furtività', page: 1, nome: 'Furtività (riga)' },
    { id: 'pf',               page: 1, nome: 'PF' },
    { id: 'privilegi',        page: 1, nome: 'Privilegi (riquadro grande)' },
    { id: 'slot-1',           page: 2, nome: 'Slot livello 1 (riga)' },
    { id: 'incantesimo-1',    page: 2, nome: 'Incantesimo riga 2' },
    { id: 'monete-3',         page: 2, nome: 'Monete MO (targhetta)' }
  ];
  var STORE = 'profila-scheda-v1';
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var round = function (x, d) { var p = Math.pow(10, d || 1); return Math.round(x * p) / p; };

  function pct(sorted, q) {
    if (!sorted.length) return null;
    var i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q / 100 * sorted.length) - 1));
    return sorted[i];
  }
  function stats(dts) {
    var s = dts.slice().sort(function (a, b) { return a - b; });
    var sum = dts.reduce(function (a, b) { return a + b; }, 0);
    return {
      frame: dts.length,
      mediaMs: dts.length ? round(sum / dts.length, 2) : null,
      p50Ms: dts.length ? round(pct(s, 50), 2) : null,
      p95Ms: dts.length ? round(pct(s, 95), 2) : null,
      maxMs: dts.length ? round(s[s.length - 1], 2) : null,
      oltre32: dts.filter(function (d) { return d > 32; }).length,
      oltre50: dts.filter(function (d) { return d > 50; }).length
    };
  }

  /* --- Collettore: rAF continuo + longtask + long-animation-frame --- */
  function Collector() {
    this.frames = [];        // timestamp rAF
    this.longtasks = [];     // {start,dur}
    this.loaf = [];          // {start,dur,blocking}
    this.support = { longtask: false, loaf: false };
    this._raf = null; this._obs = [];
  }
  Collector.prototype.start = function () {
    var self = this;
    this.t0 = performance.now();
    var loop = function (t) { self.frames.push(t); self._raf = requestAnimationFrame(loop); };
    this._raf = requestAnimationFrame(loop);
    [['longtask', 'longtasks'], ['long-animation-frame', 'loaf']].forEach(function (pair) {
      try {
        var obs = new PerformanceObserver(function (list) {
          list.getEntries().forEach(function (e) {
            if (e.startTime < self.t0 - 1) return;
            var rec = { start: round(e.startTime - self.t0), dur: round(e.duration) };
            if (e.blockingDuration != null) rec.blocking = round(e.blockingDuration);
            self[pair[1]].push(rec);
          });
        });
        obs.observe({ type: pair[0], buffered: true });
        self._obs.push(obs);
        self.support[pair[0] === 'longtask' ? 'longtask' : 'loaf'] = true;
      } catch (e) { /* tipo non supportato (es. Safari): resta false */ }
    });
  };
  Collector.prototype.stop = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._obs.forEach(function (o) { try { o.disconnect(); } catch (e) {} });
    var dts = [];
    for (var i = 1; i < this.frames.length; i++) dts.push(this.frames[i] - this.frames[i - 1]);
    var lt = this.longtasks, lf = this.loaf;
    return {
      durataMs: round(performance.now() - this.t0),
      primoFrameMs: this.frames.length ? round(this.frames[0] - this.t0, 2) : null,
      frameTimes: stats(dts),
      dtsMs: dts.map(function (d) { return round(d, 2); }),
      longtask: this.support.longtask ? {
        n: lt.length,
        totaleMs: round(lt.reduce(function (a, e) { return a + e.dur; }, 0)),
        maxMs: lt.length ? Math.max.apply(null, lt.map(function (e) { return e.dur; })) : 0,
        voci: lt
      } : 'non supportato',
      loaf: this.support.loaf ? {
        n: lf.length,
        maxMs: lf.length ? Math.max.apply(null, lf.map(function (e) { return e.dur; })) : 0,
        blockingTotaleMs: round(lf.reduce(function (a, e) { return a + (e.blocking || 0); }, 0))
      } : 'non supportato'
    };
  };

  function panel() { return document.getElementById('bottom-sheet'); }
  function ghost() { return document.querySelector('.flip-ghost'); }
  /* Fine animazione: apertura = ghost sparito e pannello opaco;
     chiusura = pannello hidden e ghost sparito. Timeout di sicurezza. */
  async function waitPhase(kind, timeoutMs) {
    var t0 = performance.now();
    while (performance.now() - t0 < (timeoutMs || 2500)) {
      var box = panel();
      if (kind === 'apertura') {
        if (box && !box.hidden && !ghost() && getComputedStyle(box).opacity === '1') break;
      } else {
        if (box && box.hidden && !ghost()) break;
      }
      await sleep(16);
    }
    await sleep(50); // lascia chiudere longtask/LoAF dell'ultimo frame
    return round(performance.now() - t0);
  }

  async function measurePhase(kind, action) {
    var col = new Collector();
    col.start();
    await sleep(34); // 2 frame di base prima dell'azione
    var tAction = performance.now();
    action();
    var attesa = await waitPhase(kind);
    var out = col.stop();
    out.azioneDopoMs = round(tAction - col.t0);
    out.attesaFineMs = attesa;
    return out;
  }

  function ambiente() {
    return {
      ua: navigator.userAgent,
      viewport: innerWidth + 'x' + innerHeight,
      dpr: window.devicePixelRatio,
      hardwareConcurrency: navigator.hardwareConcurrency || null,
      deviceMemoryGB: navigator.deviceMemory || null,
      labelInPagina: document.querySelectorAll('#labels .label').length,
      hotspotInPagina: document.querySelectorAll('.hotspot').length,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      quando: new Date().toISOString()
    };
  }
  /* Frequenza di refresh stimata a riposo (60 vs 120 Hz cambia il budget). */
  async function refreshStimato() {
    var ts = [];
    await new Promise(function (res) {
      var loop = function (t) { ts.push(t); if (ts.length < 32) requestAnimationFrame(loop); else res(); };
      requestAnimationFrame(loop);
    });
    var dts = [];
    for (var i = 1; i < ts.length; i++) dts.push(ts[i] - ts[i - 1]);
    dts.sort(function (a, b) { return a - b; });
    var med = dts[Math.floor(dts.length / 2)];
    return { intervalloMedianoMs: round(med, 2), hzStimati: med ? Math.round(1000 / med) : null };
  }

  async function run(opts) {
    opts = opts || {};
    var label = opts.label || 'run-' + new Date().toISOString().slice(0, 19);
    var repeats = opts.repeats != null ? opts.repeats : 3;
    var warmup = opts.warmup != null ? opts.warmup : 1;
    var settle = opts.settleMs != null ? opts.settleMs : 350;
    if (!window.__scheda) throw new Error('__scheda non trovato: sei sulla pagina della scheda? Aspetta il caricamento.');
    var api = window.__scheda;
    var result = { label: label, ambiente: ambiente(), refresh: await refreshStimato(), voci: [] };
    console.info('[profila] "' + label + '" — ' + result.ambiente.viewport +
      ' dpr ' + result.ambiente.dpr + ' refresh ~' + result.refresh.hzStimati + 'Hz, ' +
      SAMPLE.length + ' voci x ' + repeats + ' ripetizioni (+' + warmup + ' warmup)');
    for (var s = 0; s < SAMPLE.length; s++) {
      var item = SAMPLE[s];
      api.setPage(item.page);
      await sleep(settle);
      var voce = { id: item.id, nome: item.nome, pagina: item.page,
                   labelInPagina: document.querySelectorAll('#labels .label').length,
                   aperture: [], chiusure: [] };
      for (var r = 0; r < warmup + repeats; r++) {
        var ap = await measurePhase('apertura', function () { api.openSheet(item.id); });
        var box = panel(), rect = box ? box.getBoundingClientRect() : null;
        if (r === warmup) voce.pannelloPx = rect ? Math.round(rect.width) + 'x' + Math.round(rect.height) : null;
        await sleep(settle);
        var ch = await measurePhase('chiusura', function () { api.closeSheet(); });
        await sleep(settle);
        if (r >= warmup) { voce.aperture.push(ap); voce.chiusure.push(ch); }
      }
      voce.riepilogo = { apertura: aggregate(voce.aperture), chiusura: aggregate(voce.chiusure) };
      result.voci.push(voce);
      console.info('[profila] ' + item.nome + ': apertura p95 ' + voce.riepilogo.apertura.p95Ms +
        'ms max ' + voce.riepilogo.apertura.maxMs + 'ms >32ms:' + voce.riepilogo.apertura.oltre32 +
        ' | chiusura p95 ' + voce.riepilogo.chiusura.p95Ms + 'ms max ' + voce.riepilogo.chiusura.maxMs + 'ms');
    }
    result.riepilogo = {
      apertura: aggregate(result.voci.reduce(function (a, v) { return a.concat(v.aperture); }, [])),
      chiusura: aggregate(result.voci.reduce(function (a, v) { return a.concat(v.chiusure); }, []))
    };
    save(label, result);
    table([result]);
    if (opts.download !== false) download(label, result);
    console.info('[profila] fatto. Confronto: __profila.compare()');
    return result;
  }

  /* Aggrega più fasi: frame times uniti, longtask sommati. */
  function aggregate(phases) {
    var dts = phases.reduce(function (a, p) { return a.concat(p.dtsMs || []); }, []);
    var st = stats(dts);
    var lt = phases.filter(function (p) { return p.longtask && p.longtask.n != null; });
    st.fasi = phases.length;
    st.durataMediaMs = phases.length ? round(phases.reduce(function (a, p) { return a + p.attesaFineMs; }, 0) / phases.length) : null;
    st.longtaskN = lt.length ? lt.reduce(function (a, p) { return a + p.longtask.n; }, 0) : 'n/d';
    st.longtaskMaxMs = lt.length ? Math.max.apply(null, lt.map(function (p) { return p.longtask.maxMs; }).concat([0])) : 'n/d';
    return st;
  }

  function loadAll() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; }
  }
  function save(label, result) {
    try {
      var all = loadAll(); all[label] = result;
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch (e) { console.warn('[profila] localStorage non disponibile:', e.message); }
  }
  function download(label, result) {
    try {
      var blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'profila-' + label.replace(/[^\w-]+/g, '_') + '.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    } catch (e) { /* download bloccato: i dati restano in localStorage/console */ }
  }

  function row(voceNome, fase, agg) {
    return { voce: voceNome, fase: fase, fasi: agg.fasi, frame: agg.frame,
      'media ms': agg.mediaMs, 'p95 ms': agg.p95Ms, 'max ms': agg.maxMs,
      '>32ms': agg.oltre32, '>50ms': agg.oltre50,
      longtask: agg.longtaskN, 'lt max ms': agg.longtaskMaxMs, 'durata ms': agg.durataMediaMs };
  }
  function table(results) {
    var rows = [];
    results.forEach(function (res) {
      res.voci.forEach(function (v) {
        rows.push(Object.assign({ run: res.label }, row(v.nome, 'apertura', v.riepilogo.apertura)));
        rows.push(Object.assign({ run: res.label }, row(v.nome, 'chiusura', v.riepilogo.chiusura)));
      });
      rows.push(Object.assign({ run: res.label }, row('TOTALE', 'apertura', res.riepilogo.apertura)));
      rows.push(Object.assign({ run: res.label }, row('TOTALE', 'chiusura', res.riepilogo.chiusura)));
    });
    if (console.table) console.table(rows); else console.log(rows);
    return rows;
  }
  function compare(a, b) {
    var all = loadAll();
    var labels = Object.keys(all);
    a = a || (labels.includes('prima') ? 'prima' : labels[0]);
    b = b || (labels.includes('dopo') ? 'dopo' : labels[labels.length - 1]);
    if (!all[a] || !all[b] || a === b) {
      console.warn('[profila] servono due run salvate (es. "prima" e "dopo"). Salvate:', labels);
      return null;
    }
    console.info('[profila] confronto "' + a + '" vs "' + b + '" (' +
      all[a].ambiente.viewport + ' vs ' + all[b].ambiente.viewport + ')');
    return table([all[a], all[b]]);
  }

  window.__profila = { run: run, compare: compare, SAMPLE: SAMPLE,
                       risultati: loadAll, _Collector: Collector };
  console.info('[profila] pronto. Esegui: await __profila.run({label:"prima"})');
})();
