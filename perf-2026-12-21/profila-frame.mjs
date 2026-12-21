#!/usr/bin/env node
/* ============================================================
   Harness di profilazione — Scheda D&D interattiva (2026-12-21)
   Non modifica app.js/app.css/Space/Drive: legge e misura.

   Uso:
     node profila-frame.mjs                 analisi statica prima vs dopo
     node profila-frame.mjs --browser       + profilazione in Chromium reale
                                            (viewport 390x844, CPU 1x/4x/6x)
     node profila-frame.mjs --browser --cpu=4,6 --repeats=3
     CHROME_BIN=/percorso/chrome node profila-frame.mjs --browser

   "prima" = backup in questa cartella (perf-2026-12-21/app.js|css)
   "dopo"  = sorgenti correnti ../web/app.js|css
   Output: analisi-statica.{md,json} e, con --browser,
   risultati-browser.{md,json} in questa cartella.
   Se Chromium non parte, lo dice e lascia solo lo statico:
   nessun numero browser viene inventato.
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(HERE, '..', 'web');
const args = process.argv.slice(2);
const opt = (name, def) => {
  const a = args.find(x => x.startsWith('--' + name + '='));
  return a ? a.split('=').slice(1).join('=') : def;
};
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);

/* ---------------- Analisi statica ---------------- */
// Estrae il corpo di `function nome(...)` con conteggio graffe
// (salta stringhe/template/commenti in modo approssimato ma stabile).
function functionBody(src, name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\(');
  const m = re.exec(src);
  if (!m) return null;
  let i = src.indexOf('{', m.index), depth = 0, start = i;
  let mode = null; // ' " ` // /*
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1] || '';
    if (mode === '//') { if (c === '\n') mode = null; continue; }
    if (mode === '/*') { if (c === '*' && n === '/') { mode = null; i++; } continue; }
    if (mode) {
      if (c === '\\') { i++; continue; }
      if (c === mode) mode = null;
      continue;
    }
    if (c === '/' && n === '/') { mode = '//'; i++; continue; }
    if (c === '/' && n === '*') { mode = '/*'; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { mode = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  return null;
}
const LAYOUT = new Set(['left','top','width','height','right','bottom','fontSize','margin','padding']);
const COMPOSITE = new Set(['transform','opacity']);
function countIn(body) {
  if (!body) return null;
  const c = {
    querySelector: (body.match(/querySelector\(/g) || []).length,
    querySelectorAll: (body.match(/querySelectorAll\(/g) || []).length,
    getBoundingClientRect: (body.match(/getBoundingClientRect\(/g) || []).length,
    getComputedStyle: (body.match(/getComputedStyle\(/g) || []).length,
    lettureLayout: (body.match(/\.(clientWidth|clientHeight|offsetWidth|offsetHeight|offsetLeft|offsetTop|scrollWidth|scrollHeight)\b/g) || []).length,
    innerHTML: (body.match(/\.innerHTML\s*=/g) || []).length,
    setAttribute: (body.match(/setAttribute\(/g) || []).length,
    classList: (body.match(/classList\./g) || []).length,
    animate: (body.match(/\.animate\(/g) || []).length,
    cloneNode: (body.match(/cloneNode\(/g) || []).length,
    appendChild: (body.match(/appendChild\(/g) || []).length,
    styleLayout: 0, stylePaint: 0, styleComposite: 0, styleAltre: 0,
    proprietaStyle: {}
  };
  const addProp = p => {
    c.proprietaStyle[p] = (c.proprietaStyle[p] || 0) + 1;
    if (LAYOUT.has(p)) c.styleLayout++;
    else if (COMPOSITE.has(p)) c.styleComposite++;
    else if (['clipPath','filter','backgroundSize','backgroundPosition','background','backgroundImage','boxShadow','color','display','visibility','pointerEvents'].includes(p)) c.stylePaint++;
    else c.styleAltre++;
  };
  for (const m of body.matchAll(/\.style\.(\w+)\s*=/g)) addProp(m[1]);
  for (const m of body.matchAll(/Object\.assign\([^,]*\.style,\s*\{([^}]*)\}\)/g))
    for (const k of m[1].matchAll(/(\w+)\s*:/g)) addProp(k[1]);
  c.styleTotale = c.styleLayout + c.stylePaint + c.styleComposite + c.styleAltre;
  return c;
}
const FUNZIONI = ['placeGhost','morphGhost','makeGhost','openSheet','closeSheet',
  'drawFrame','frameSVGInner','silhouette','drawPanelFrame','renderSheet','replicaFor',
  'renderLabels','hitAt','toSheet','hotspotRect','sourceRectFor','cancelMorph','shapeFor'];
function analyse(label, jsPath, cssPath) {
  const js = fs.readFileSync(jsPath, 'utf8');
  const css = fs.readFileSync(cssPath, 'utf8');
  const funzioni = {};
  for (const f of FUNZIONI) funzioni[f] = countIn(functionBody(js, f));
  // Percorso per-frame del morph (chiamate note dal sorgente):
  // placeGhost + drawFrame + frameSVGInner + silhouette x3 (clip + 2 sagome SVG)
  const perFrame = {};
  const somma = (c, mult = 1) => {
    if (!c) return;
    for (const [k, v] of Object.entries(c)) {
      if (k === 'proprietaStyle') {
        perFrame.proprietaStyle ??= {};
        for (const [p, n] of Object.entries(v)) perFrame.proprietaStyle[p] = (perFrame.proprietaStyle[p] || 0) + n * mult;
      } else perFrame[k] = (perFrame[k] || 0) + v * mult;
    }
  };
  somma(funzioni.placeGhost); somma(funzioni.drawFrame);
  somma(funzioni.frameSVGInner); somma(funzioni.silhouette, 3);
  const durate = {
    morphAperturaMs: +(js.match(/morphGhost\(ghost, from, to, true, (\d+)/) || [])[1] || null,
    morphChiusuraMs: +(js.match(/morphGhost\(ghost, to, from, false, (\d+)/) || [])[1] || null,
    animateMs: [...js.matchAll(/\.animate\([^)]*duration:\s*(\d+)/g)].map(m => +m[1]),
    transizioniCss: [...css.matchAll(/transition:\s*([^;]+);/g)].map(m => m[1].trim()),
  };
  const cssCounts = {
    willChange: [...css.matchAll(/will-change:\s*([^;]+);/g)].map(m => m[1].trim()),
    backdropFilter: (css.match(/backdrop-filter:/g) || []).length,
    filter: (css.match(/(^|[^-])filter:/g) || []).length,
    boxShadow: (css.match(/box-shadow:/g) || []).length,
    clipPathCss: (css.match(/clip-path:/g) || []).length,
    dropShadowJs: (js.match(/drop-shadow\(/g) || []).length,
  };
  return {
    label, jsPath, cssPath,
    hashJs: sha(js), hashCss: sha(css),
    byteJs: Buffer.byteLength(js), byteCss: Buffer.byteLength(css),
    righeJs: js.split('\n').length, righeCss: css.split('\n').length,
    funzioni, perFrame, durate, css: cssCounts,
    totaliFile: {
      querySelectorAll: (js.match(/querySelectorAll\(/g) || []).length,
      getBoundingClientRect: (js.match(/getBoundingClientRect\(/g) || []).length,
      scrittureStyle: (js.match(/\.style\.\w+\s*=/g) || []).length,
      innerHTML: (js.match(/\.innerHTML\s*=/g) || []).length,
    }
  };
}
function staticReport(prima, dopo) {
  const uguali = prima.hashJs === dopo.hashJs && prima.hashCss === dopo.hashCss;
  const L = [];
  L.push('# Analisi statica prima/dopo — Scheda D&D interattiva');
  L.push('');
  L.push(`Generata ${new Date().toISOString()} da profila-frame.mjs (sola lettura).`);
  L.push(`- prima (backup): app.js ${prima.byteJs} B sha ${prima.hashJs} · app.css ${prima.byteCss} B sha ${prima.hashCss}`);
  L.push(`- dopo (web/):    app.js ${dopo.byteJs} B sha ${dopo.hashJs} · app.css ${dopo.byteCss} B sha ${dopo.hashCss}`);
  L.push(uguali
    ? '- **Prima e dopo sono identici** (hash uguali): la ristrutturazione non era ancora nei sorgenti al momento di questa analisi. Rilanciare `node profila-frame.mjs` dopo la modifica.'
    : '- Prima e dopo differiscono: tabella sotto.');
  L.push('');
  L.push('Conteggi = occorrenze nel sorgente della funzione, NON esecuzioni:');
  L.push('i cicli moltiplicano (es. makeGhost legge getBoundingClientRect per OGNI label della pagina).');
  L.push('');
  L.push('## Percorso per-frame del morph (placeGhost + drawFrame + frameSVGInner + silhouette×3)');
  L.push('');
  L.push('| metrica/frame | prima | dopo |');
  L.push('|---|---:|---:|');
  const keys = ['styleTotale','styleLayout','stylePaint','styleComposite','styleAltre',
    'querySelector','querySelectorAll','getBoundingClientRect','innerHTML','setAttribute'];
  for (const k of keys) L.push(`| ${k} | ${prima.perFrame[k] ?? '—'} | ${dopo.perFrame[k] ?? '—'} |`);
  L.push(`| proprietà style scritte | ${Object.keys(prima.perFrame.proprietaStyle || {}).join(', ') || '—'} | ${Object.keys(dopo.perFrame.proprietaStyle || {}).join(', ') || '—'} |`);
  L.push('');
  L.push('## Funzioni del percorso tocco → apertura/chiusura');
  L.push('');
  L.push('| funzione | style (layout/paint/composite) prima | dopo | querySelector(All) prima | dopo | getBoundingClientRect prima | dopo | innerHTML prima | dopo |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  for (const f of FUNZIONI) {
    const a = prima.funzioni[f], b = dopo.funzioni[f];
    const fmt = c => c ? `${c.styleTotale} (${c.styleLayout}/${c.stylePaint}/${c.styleComposite})` : 'assente';
    const qs = c => c ? `${c.querySelector}+${c.querySelectorAll}` : '—';
    L.push(`| ${f} | ${fmt(a)} | ${fmt(b)} | ${qs(a)} | ${qs(b)} | ${a?.getBoundingClientRect ?? '—'} | ${b?.getBoundingClientRect ?? '—'} | ${a?.innerHTML ?? '—'} | ${b?.innerHTML ?? '—'} |`);
  }
  L.push('');
  L.push('## Durate e CSS');
  L.push('');
  for (const r of [prima, dopo]) {
    L.push(`- ${r.label}: morph apertura ${r.durate.morphAperturaMs}ms, chiusura ${r.durate.morphChiusuraMs}ms; ` +
      `animate() [${r.durate.animateMs.join(', ')}]ms; transizioni CSS: ${r.durate.transizioniCss.join(' · ') || 'nessuna'}`);
    L.push(`  will-change: [${r.css.willChange.join(' · ')}]; backdrop-filter x${r.css.backdropFilter}; ` +
      `filter x${r.css.filter}; box-shadow x${r.css.boxShadow}; drop-shadow in JS x${r.css.dropShadowJs}`);
  }
  L.push('');
  const pf = prima.perFrame;
  if (pf.styleTotale) {
    const frameAp = Math.ceil((prima.durate.morphAperturaMs || 440) / 16.7);
    const frameCh = Math.ceil((prima.durate.morphChiusuraMs || 380) / 16.7);
    L.push('## Derivato (aritmetica sullo statico, non misura browser)');
    L.push('');
    L.push(`- A 60Hz l'apertura dura ~${frameAp} frame, la chiusura ~${frameCh}: ` +
      `~${pf.styleTotale * frameAp} scritture style in apertura, ~${pf.styleTotale * frameCh} in chiusura, ` +
      `di cui layout ${pf.styleLayout * frameAp}/${pf.styleLayout * frameCh} e paint ${pf.stylePaint * frameAp}/${pf.stylePaint * frameCh}.`);
    L.push('- Ogni frame ricostruisce anche la stringa SVG della sagoma (innerHTML) e il clip-path path(): repaint dell\'intero ghost.');
  }
  return L.join('\n') + '\n';
}

/* ---------------- Profilazione browser via CDP ---------------- */
function findChrome() {
  const candidates = [opt('chrome'), process.env.CHROME_BIN,
    '/opt/meta-chromium/chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].filter(Boolean);
  return candidates.find(p => fs.existsSync(p)) || null;
}
// Server overlay: /prima/ e /dopo/ condividono asset (json/jpg) da web/,
// ma app.js/app.css/index.html vengono dalla rispettiva cartella.
function serve() {
  const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                 '.json':'application/json', '.jpg':'image/jpeg' };
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const m = url.match(/^\/(prima|dopo)\/(.*)$/);
    if (!m) { res.writeHead(404); return res.end(); }
    const name = m[2] || 'index.html';
    const dir = (m[1] === 'prima' && ['app.js','app.css','index.html'].includes(name)) ? HERE : WEB;
    fs.readFile(path.join(dir, name), (e, d) => {
      if (e) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': mime[path.extname(name)] || 'application/octet-stream',
                           'Cache-Control': 'no-store' });
      res.end(d);
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}
async function browserProfile() {
  const chromeBin = findChrome();
  if (!chromeBin) throw new Error('nessun binario Chromium trovato (imposta CHROME_BIN)');
  const cpuRates = opt('cpu', '1,4,6').split(',').map(Number);
  const repeats = +opt('repeats', '3');
  const server = await serve();
  const port = server.address().port;
  const chrome = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu',
    '--remote-debugging-port=0', '--user-data-dir=/tmp/profila-chrome-' + Date.now(), 'about:blank'],
    { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  const wsUrl = await new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('Chromium non avviato entro 15s. stderr: ' + stderr.slice(0, 500))), 15000);
    chrome.stderr.on('data', d => {
      stderr += d;
      const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(to); res(m[1]); }
    });
    chrome.on('exit', code => { clearTimeout(to); rej(new Error(`Chromium uscito (code ${code}). stderr: ${stderr.slice(0, 500)}`)); });
  }).catch(e => { server.close(); throw e; });
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}, sessionId) => new Promise(r => {
    const i = ++id; pending.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });
  const targets = await send('Target.getTargets');
  const tid = targets.result.targetInfos.find(t => t.type === 'page').targetId;
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId: tid, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S('Page.enable'); await S('Runtime.enable');
  await S('Emulation.setDeviceMetricsOverride',
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const inject = fs.readFileSync(path.join(HERE, 'profila-in-browser.js'), 'utf8');
  const ev = async expr => {
    const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails)
      throw new Error('evaluate: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600));
    return r.result.result.value;
  };
  const out = { chrome: chromeBin, viewport: '390x844 dsf2', cpuRates, runs: [] };
  try {
    for (const variante of ['prima', 'dopo']) {
      for (const cpu of cpuRates) {
        await S('Emulation.setCPUThrottlingRate', { rate: cpu });
        await S('Page.navigate', { url: `http://127.0.0.1:${port}/${variante}/index.html` });
        await new Promise(r => setTimeout(r, 2500));
        await ev(inject);
        const label = `${variante}-cpu${cpu}x`;
        console.log(`[browser] ${label} …`);
        const result = await ev(`window.__profila.run({label:${JSON.stringify(label)},repeats:${repeats},download:false})`);
        out.runs.push({ variante, cpu, result });
      }
    }
  } finally {
    await S('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
    ws.close(); chrome.kill(); server.close();
  }
  return out;
}
function browserReport(data) {
  const L = ['# Risultati browser (Chromium headless, CDP)', '',
    `Chrome: ${data.chrome} · viewport ${data.viewport} · CPU throttling via Emulation.setCPUThrottlingRate.`,
    'Headless su questa macchina NON è il Redmi: GPU/compositor diversi. Valido per confronto prima/dopo a parità di ambiente.', '',
    '| run | fase | frame | media ms | p95 ms | max ms | >32ms | >50ms | longtask | lt max ms |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|'];
  for (const run of data.runs) {
    for (const fase of ['apertura', 'chiusura']) {
      const a = run.result.riepilogo[fase];
      L.push(`| ${run.variante} cpu${run.cpu}x | ${fase} | ${a.frame} | ${a.mediaMs} | ${a.p95Ms} | ${a.maxMs} | ${a.oltre32} | ${a.oltre50} | ${a.longtaskN} | ${a.longtaskMaxMs} |`);
    }
  }
  return L.join('\n') + '\n';
}

/* ---------------- Main ---------------- */
const prima = analyse('prima', path.join(HERE, 'app.js'), path.join(HERE, 'app.css'));
const dopo = analyse('dopo', path.join(WEB, 'app.js'), path.join(WEB, 'app.css'));
const md = staticReport(prima, dopo);
fs.writeFileSync(path.join(HERE, 'analisi-statica.md'), md);
fs.writeFileSync(path.join(HERE, 'analisi-statica.json'), JSON.stringify({ prima, dopo }, null, 2));
console.log(md);
console.log('[statico] scritti analisi-statica.md/.json');

if (args.includes('--browser')) {
  try {
    const data = await browserProfile();
    fs.writeFileSync(path.join(HERE, 'risultati-browser.json'), JSON.stringify(data, null, 2));
    fs.writeFileSync(path.join(HERE, 'risultati-browser.md'), browserReport(data));
    console.log(browserReport(data));
    console.log('[browser] scritti risultati-browser.md/.json');
  } catch (e) {
    console.error('[browser] NON DISPONIBILE:', e.message);
    console.error('[browser] Nessun numero browser prodotto. Usa profila-in-browser.js nel browser reale (vedi README-PERF.md).');
    process.exitCode = 2;
  }
}
