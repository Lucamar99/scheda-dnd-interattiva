#!/usr/bin/env python3
"""Rigenera scheda-interattiva.html (file unico autosufficiente).

Ciclo 6 (2026-12-21): il file unico era 1.143.676 byte, sopra la
soglia di 1,1 MB del test ux. Riduzione senza tagliare funzioni o
qualita': JS/CSS minificati SOLO nel file unico (i sorgenti web/
restano leggibili e commentati), hotspot JSON compatti, deflate
degli incantesimi con memLevel massimo. Immagini WebP intatte
byte per byte (scheda esatta approvata: niente ricompressione),
incantesimi identici, nessun riferimento esterno (preload della
versione cartella rimosso), gzip deterministico con mtime=0.

Il minificatore JS e' conservativo: tokenizza stringhe, template
literal annidati, regex e commenti; rimuove commenti e spazi
superflui ma conserva i newline dove l'ASI potrebbe contare
(dopo return/throw/break/continue e tra statement). Il risultato
viene verificato dai test: lo script estratto dal file unico
viene avviato davvero (tests/ciclo6-finale.test.mjs).
"""
import base64, binascii, json, pathlib, re, struct, zlib

root = pathlib.Path(__file__).parent

# ---------------- minificatore JS conservativo ----------------
REGEX_AFTER_WORD = {
    'return', 'typeof', 'case', 'delete', 'void', 'in', 'of',
    'instanceof', 'new', 'do', 'else', 'yield', 'await', 'throw',
}
PUNCT = sorted(
    ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '&&=', '||=',
     '??=', '>>>', '=>', '==', '!=', '<=', '>=', '&&', '||', '??',
     '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '**', '<<',
     '>>', '&=', '|=', '^='],
    key=len, reverse=True)


def _scan_string(src, i):
    q = src[i]; i += 1
    while i < len(src):
        if src[i] == '\\':
            i += 2; continue
        if src[i] == q:
            return i + 1
        i += 1
    return i


def _scan_template(src, i):
    # i punta sul backtick iniziale; gestisce ${...} annidati.
    i += 1
    while i < len(src):
        c = src[i]
        if c == '\\':
            i += 2; continue
        if c == '`':
            return i + 1
        if c == '$' and src[i + 1:i + 2] == '{':
            i = _scan_braced(src, i + 2)
            continue
        i += 1
    return i


def _scan_braced(src, i):
    depth = 1
    while i < len(src) and depth:
        c = src[i]
        if c in '\'"':
            i = _scan_string(src, i); continue
        if c == '`':
            i = _scan_template(src, i); continue
        if c == '/' and src[i + 1:i + 2] == '/':
            j = src.find('\n', i)
            i = len(src) if j < 0 else j
            continue
        if c == '/' and src[i + 1:i + 2] == '*':
            j = src.find('*/', i + 2)
            i = len(src) if j < 0 else j + 2
            continue
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
        i += 1
    return i


def _scan_regex(src, i):
    i += 1; in_class = False
    while i < len(src):
        c = src[i]
        if c == '\\':
            i += 2; continue
        if c == '[':
            in_class = True
        elif c == ']':
            in_class = False
        elif c == '/' and not in_class:
            i += 1
            while i < len(src) and src[i].isalpha():
                i += 1
            return i
        elif c == '\n':
            break
        i += 1
    return i


def tokenize_js(src):
    toks = []  # (tipo, testo, newline_prima)
    i, n = 0, len(src)
    newline = False
    prev = None
    while i < n:
        c = src[i]
        if c in ' \t\r\n\f\v':
            if c == '\n':
                newline = True
            i += 1; continue
        if c == '/' and src[i + 1:i + 2] == '/':
            j = src.find('\n', i)
            i = n if j < 0 else j
            continue
        if c == '/' and src[i + 1:i + 2] == '*':
            j = src.find('*/', i + 2)
            seg = src[i:n if j < 0 else j + 2]
            if '\n' in seg:
                newline = True
            i = n if j < 0 else j + 2
            continue
        if c in '\'"':
            j = _scan_string(src, i); tok = ('str', src[i:j])
        elif c == '`':
            j = _scan_template(src, i); tok = ('tpl', src[i:j])
        elif c.isalpha() or c in '_$':
            j = i + 1
            while j < n and (src[j].isalnum() or src[j] in '_$'):
                j += 1
            tok = ('word', src[i:j])
        elif c.isdigit() or (c == '.' and src[i + 1:i + 2].isdigit()):
            m = re.match(r'0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+'
                         r'|(?:\d[\d_]*)?(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?'
                         r'|\d[\d_]*(?:\.(?!\d))?(?:[eE][+-]?\d+)?',
                         src[i:])
            j = i + m.end(); tok = ('num', src[i:j])
        elif c == '/' and _regex_allowed(prev):
            j = _scan_regex(src, i); tok = ('regex', src[i:j])
        else:
            j = i + 1; tok = ('punct', c)
            for p in PUNCT:
                if src.startswith(p, i):
                    if p == '?.' and src[i + 2:i + 3].isdigit():
                        continue  # ternario con .5, non optional chaining
                    j = i + len(p); tok = ('punct', p)
                    break
        toks.append((tok[0], tok[1], newline))
        prev = tok
        newline = False
        i = j
    return toks


def _regex_allowed(prev):
    if prev is None:
        return True
    kind, text = prev
    if kind == 'word':
        return text in REGEX_AFTER_WORD
    if kind in ('num', 'str', 'tpl', 'regex'):
        return False
    return text not in (')', ']', '}', '++', '--')


def minify_js(src):
    toks = tokenize_js(src)
    out = []
    prev = None
    for idx, (kind, text, had_nl) in enumerate(toks):
        # true/false compatti solo come valori (mai proprieta'/chiavi):
        # equivalenza verificata dai test sul file unico.
        if kind == 'word' and text in ('true', 'false'):
            nxt = toks[idx + 1][1] if idx + 1 < len(toks) else ''
            if (prev is None or prev[1] != '.') and nxt != ':':
                kind, text = 'punct', '!0' if text == 'true' else '!1'
        if prev is not None:
            pk, pt = prev
            sep = ''
            if had_nl:
                # Newline conservato dove l'ASI potrebbe contare.
                if pt in ('return', 'throw', 'break', 'continue') \
                        and text not in (';', '}'):
                    sep = '\n'
                elif pt in (';', '{', ',', '(', '['):
                    sep = ''
                elif pk == 'punct' and pt not in (')', ']', '}', '++', '--'):
                    sep = ''  # operatore: la frase continua
                elif text in (')', ']', ';', ',', '.', '}'):
                    sep = ''
                elif kind == 'punct' and text in (
                        '+', '-', '*', '/', '%', '<', '>', '<=', '>=',
                        '==', '===', '!=', '!==', '&&', '||', '??', '?',
                        ':', '&', '|', '^', '(', '['):
                    # Operatore/membro/chiamata a inizio riga: nel
                    # sorgente la frase gia' continuava (niente ASI),
                    # unire non cambia il significato.
                    sep = ''
                else:
                    sep = '\n'
            if not sep:
                if pk in ('word', 'num') and kind in ('word', 'num'):
                    sep = ' '
                elif pk == 'regex' and kind == 'word':
                    sep = ' '  # le flag assorbirebbero la parola
                elif pt.endswith('+') and text.startswith('+'):
                    sep = ' '
                elif pt.endswith('-') and text.startswith('-'):
                    sep = ' '
                elif pt.endswith('/') and text[:1] in ('/', '*'):
                    sep = ' '
                elif pk == 'num' and text.startswith('.'):
                    sep = ' '
            out.append(sep)
        out.append(text)
        prev = (kind, text)
    return ''.join(out)


# ---------------- minificatore CSS conservativo ----------------
def minify_css(src):
    # Via i commenti (fuori dalle stringhe), spazi collassati,
    # niente spazi attorno a {}:;,> ma spazio prima di ':' conservato
    # (selettori discendenti con pseudo-classe) e spazi in calc()
    # intatti (niente rimozione attorno a + e -).
    out = []
    i, n = 0, len(src)
    while i < n:
        c = src[i]
        if c in '\'"':
            j = _scan_string(src, i)
            out.append(src[i:j]); i = j; continue
        if c == '/' and src[i + 1:i + 2] == '*':
            j = src.find('*/', i + 2)
            i = n if j < 0 else j + 2
            out.append(' ')
            continue
        out.append(c); i += 1
    css = re.sub(r'\s+', ' ', ''.join(out))
    css = re.sub(r'\s*([{};,>])\s*', r'\1', css)
    css = re.sub(r':\s+', ':', css)
    css = re.sub(r'\(\s+', '(', css)
    css = re.sub(r'\s+\)', ')', css)
    css = css.replace(';}', '}')
    # Spazio prima di ':' via solo dentro i blocchi dichiarazione
    # (nei selettori '.a :hover' lo spazio e' significativo).
    parts, depth, buf = [], 0, ''
    for ch in css:
        if ch == '{':
            parts.append(buf); buf = ''; depth += 1; parts.append(ch)
        elif ch == '}':
            parts.append(re.sub(r'\s+:', ':', buf) if depth >= 1 else buf)
            buf = ''; depth -= 1; parts.append(ch)
        else:
            buf += ch
    parts.append(buf)
    css = ''.join(parts)
    css = re.sub(r'(?<![\d.])0\.(\d)', r'.\1', css)
    return dedupe_css(css.strip())


def dedupe_css(css):
    """Rimuove dichiarazioni CSS gia' sostituite da una successiva
    con selettore identico e stessa proprieta' (stessa specificita',
    vince l'ultima; !important rispettato). Solo nel file unico:
    i sorgenti restano leggibili con la loro storia di override.
    Shorthand/longhand non vengono toccati."""
    def parse(text):
        rules, i, n = [], 0, len(text)
        while i < n:
            j = text.find('{', i)
            if j < 0:
                if text[i:].strip():
                    rules.append([text[i:], None])
                break
            sel = text[i:j]
            depth, k = 1, j + 1
            while k < n and depth:
                if text[k] == '{':
                    depth += 1
                elif text[k] == '}':
                    depth -= 1
                k += 1
            body = text[j + 1:k - 1]
            rules.append([sel, parse(body) if '{' in body else body])
            i = k
        return rules

    def process(rules):
        drop, seen, order = set(), {}, 0
        for ri, (sel, body) in enumerate(rules):
            if isinstance(body, list):
                process(body)
                continue
            if not isinstance(body, str):
                continue
            decls = []
            for decl in body.split(';'):
                if not decl:
                    continue
                prop = decl.split(':', 1)[0]
                important = decl.rstrip().endswith('!important')
                key = (sel, prop)
                if key in seen:
                    prev_idx, prev_imp = seen[key]
                    if important or not prev_imp:
                        drop.add(prev_idx)
                seen[key] = (order, important)
                decls.append((decl, order))
                order += 1
            rules[ri] = [sel, decls]
        for ri, (sel, body) in enumerate(rules):
            if isinstance(body, list) and body and isinstance(body[0], tuple):
                rules[ri] = [sel, ';'.join(d for d, idx in body
                                            if idx not in drop)]

    tree = parse(css)
    process(tree)

    def emit(rules):
        out = []
        for sel, body in rules:
            if body is None:
                out.append(sel)
            elif isinstance(body, list):
                inner = emit(body)
                if inner:
                    out.append(sel + '{' + inner + '}')
            elif body:
                out.append(sel + '{' + body + '}')
        return ''.join(out)

    return emit(tree)


def gzip_deterministic(data: bytes) -> bytes:
    # gzip con mtime=0 (deterministico) e deflate memLevel massimo:
    # stesso formato letto da DecompressionStream('gzip').
    comp = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    body = comp.compress(data) + comp.flush()
    header = b'\x1f\x8b\x08\x00\x00\x00\x00\x00\x00\x03'  # mtime=0
    trailer = struct.pack('<II', binascii.crc32(data) & 0xffffffff,
                          len(data) & 0xffffffff)
    return header + body + trailer


def main():
    html = (root / 'index.html').read_text()
    # File unico autosufficiente: niente riferimenti esterni
    # (preload pagina della versione cartella rimosso).
    html = html.replace(
        '<link rel="preload" as="image" href="pagina1.webp" '
        'fetchpriority="high">\n', '')
    # Shell compatta (solo spazi tra tag, testi intatti).
    html = re.sub(r'>\s+<', '><', html)
    css = minify_css((root / 'app.css').read_text())
    js = minify_js((root / 'app.js').read_text())
    # Codifica a array solo nel file unico (decodifica identica,
    # verificata dai test): hotspot espansi nello script dati,
    # incantesimi espansi da loadSpells in app.js.
    hs = json.loads((root / 'hotspots.json').read_text())
    hotspots = json.dumps(
        [[h['id'], h['page'], h['x'], h['y'], h['w'], h['h'], h['label']]
         for h in hs], separators=(',', ':'), ensure_ascii=False)
    sp = json.loads((root / 'spells.json').read_text())
    keys = list(sp[0].keys())
    spells = json.dumps([keys] + [[s[k] for k in keys] for s in sp],
                        separators=(',', ':'),
                        ensure_ascii=False).encode()

    def b64(p):
        return ('data:image/webp;base64,'
                + base64.b64encode((root / p).read_bytes()).decode())

    # Pagina 1 sta gia' nell'<img> statico: anche senza JavaScript
    # (anteprima Drive/WhatsApp) si vedono scheda e istruzioni di
    # avvio, non uno schermo vuoto. Lo script la riusa dal DOM,
    # niente duplicazione dei ~440 KB base64.
    html = html.replace('src="pagina1.webp"',
                        f'src="{b64("pagina1.webp")}"', 1)
    # Motore scrittura locale incorporato (2026-12-21): PP-OCRv5
    # latin + ONNX Runtime Web (SIMD e base), gzip+base64,
    # decodificati solo alla prima apertura della penna. Il file
    # unico resta autosufficiente e offline anche da content://,
    # al prezzo di ~17 MB in piu': scelta esplicita di Luca
    # (riconoscimento dentro la casella su tutti i tablet).
    def ocr_b64(name):
        data = (root / 'ocr' / name).read_bytes()
        return base64.b64encode(gzip_deterministic(data)).decode()
    ocr_dict = json.loads((root / 'ocr' / 'dict.json').read_text())
    embedded_ocr = json.dumps({
        'js': ocr_b64('ort.min.js'),
        'wasmSimd': ocr_b64('ort-wasm-simd.wasm'),
        'wasm': ocr_b64('ort-wasm.wasm'),
        'model': ocr_b64('latin-rec.onnx'),
        'dict': ocr_dict,
    }, separators=(',', ':'), ensure_ascii=False)
    embedded = (
        f"window.EMBEDDED_HOTSPOTS={hotspots}.map(a=>({{id:a[0],page:a[1],"
        f"x:a[2],y:a[3],w:a[4],h:a[5],label:a[6]}}));\n"
        f"window.EMBEDDED_SPELLS_GZIP="
        f"{json.dumps(base64.b64encode(gzip_deterministic(spells)).decode())};\n"
        f"window.EMBEDDED_OCR={embedded_ocr};\n"
        f"window.SHEET_IMAGES={{1:document.getElementById('sheet-img').src,"
        f"2:{json.dumps(b64('pagina2.webp'))}}};\n"
    )
    html = html.replace('<link rel="stylesheet" href="app.css">',
                        f'<style>{css}</style>')
    html = html.replace('<script src="app.js"></script>',
                        f'<script>{embedded}</script>\n'
                        f'<script>{js}</script>')
    out = root / 'scheda-interattiva.html'
    out.write_text(html)
    print(out, out.stat().st_size)


if __name__ == '__main__':
    main()
