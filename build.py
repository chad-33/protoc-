#!/usr/bin/env python3
"""Protoc' by Interalgo — build: markdown + fragments HTML -> partiels + index de recherche."""
import json, re, html, pathlib, unicodedata

ROOT = pathlib.Path(__file__).parent
CONTENT = ROOT / "content"
FIGS = CONTENT / "figures"

DOCS = [
    dict(slug="tens", source="tens.raw.html", title="La TENS en pratique",
         sub="Mécanismes, modes, placement des électrodes, mode vagal, niveau de preuve et NNT, cadre de prise en charge en France.",
         tags=["Neuromodulation", "Non médicamenteux"], icon="zap", updated="2026-12-01"),
    dict(slug="protocole", source="_protocole.md", title="Protocole médicamenteux",
         sub="Douleur chronique, transitionnelle et neuropathique : algorithme, fiches molécules, associations et réglementation.",
         tags=["Prescription", "SFETD 2020", "NeuPSIG 2025"], icon="pill", updated="2026-11-23"),
    dict(slug="opioides", source="opioides.md", title="Récepteurs opioïdes",
         sub="Pharmacodynamie et applications périopératoires : récepteurs, signalisation, tolérance, hyperalgésie, patients sous traitement opioïde.",
         tags=["Pharmacologie", "Périopératoire"], icon="atom", updated="2026-11-30"),
    dict(slug="neurophysio", source="neurophysio.md", title="Neurophysiologie de la douleur",
         sub="Du nocicepteur à la chronicisation : transduction, corne dorsale, sensibilisation centrale, contrôles descendants, cibles thérapeutiques.",
         tags=["Fondamentaux", "Cours"], icon="brain", updated="2026-11-03"),
    dict(slug="lombalgie", source="lombalgie.raw.html", title="Lombalgie chronique de l’adulte",
         sub="Évaluation, drapeaux rouges et jaunes, traitements de première et deuxième ligne, gestes interventionnels et chirurgie : la revue AFP 2024 confrontée aux recommandations jusqu’en 2026.",
         tags=["Rachis", "Recommandations", "Cours"], icon="book", updated="2026-12-14"),
    dict(slug="rachis", source="rachis.raw.html", title="Rachis interventionnel",
         sub="Facettes, nerf basivertébral, gestes intradiscaux et sacro-iliaque : sémiologie, imagerie, sélection, technique et niveau de preuve.",
         tags=["Interventionnel", "Rachis", "Cours"], icon="spine", updated="2026-12-14"),
    dict(slug="epaule", source="epaule.raw.html", title="Examen de l’épaule appliqué à l’interventionnel",
         sub="Interrogatoire, mobilité active et passive, tests de la coiffe, de la capsule, de l’acromio-claviculaire et du long biceps, pièges cervicaux et neurologiques, innervation et cibles des blocs.",
         tags=["Interventionnel", "Épaule", "Cours"], icon="shoulder", updated="2026-12-15"),
    dict(slug="semiologie", source="semiologie.raw.html", title="Examen sémiologique du rachis",
         sub="De la plainte au geste : anatomie fonctionnelle et planches de Gray, interrogatoire, examen neurologique, tests facettaires, sacro-iliaques et cervicaux, imitateurs, choix du bloc diagnostique et du geste.",
         tags=["Sémiologie", "Rachis", "Anatomie", "Cours"], icon="stethoscope", updated="2026-12-15"),
    # kind="orga" : page d'organisation, présentée à part des documents sur l'accueil
    dict(slug="semaine", source="semaine.raw.html", title="Semaine type d’Interalgo", kind="orga",
         sub="Hôpital de jour, consultations, bloc et temps institutionnel : l’organisation habituelle de la semaine, par demi-journée.",
         tags=["Organisation", "Planning"], icon="calendar", updated="2026-12-09"),
]

# ---------------------------------------------------------------- inline
def esc(s): return html.escape(s, quote=False)

def striptags(h): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', h)).strip()

def inline(s):
    s = esc(s)
    s = re.sub(r'`([^`]+)`', lambda m: f'<code>{m.group(1)}</code>', s)
    s = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)',
               lambda m: f'<a href="{m.group(2)}" target="_blank" rel="noopener">{m.group(1)}</a>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![\w*])\*([^*\n]+)\*(?![\w*])', r'<em>\1</em>', s)
    return s

NUMRE = re.compile(r'^[\s]*[−–—-]?[\d  ,.%/<>≥≤–—-]+[\s]*$')

def is_num(cell):
    c = cell.strip()
    return bool(c) and bool(re.match(r'^[−–-]?[\d]', c)) and bool(NUMRE.match(c))

def nested(items):
    o, deep = ['<ul>'], False
    for lvl, txt in items:
        if lvl and not deep:
            o.append('<ul>'); deep = True
        elif not lvl and deep:
            o.append('</ul></li>'); deep = False
        if lvl:
            o.append(f'<li>{inline(txt)}</li>')
        else:
            o.append(f'<li>{inline(txt)}')
            o.append('</li>')
    if deep:
        o.append('</ul></li>')
    o.append('</ul>')
    h = ''.join(o)
    return re.sub(r'</li>(<ul>)', r'\1', h)


def table(rows):
    head = [c.strip() for c in rows[0]]
    body = rows[2:] if len(rows) > 1 and set(''.join(rows[1]).replace('|', '')) <= set('-: ') else rows[1:]
    ncol = len(head)
    numcol = []
    for i in range(ncol):
        vals = [r[i].strip() for r in body if i < len(r) and r[i].strip() not in ('', '—', '-')]
        numcol.append(i > 0 and bool(vals) and all(is_num(v) for v in vals))
    out = ['<div class="tbl stack"><div class="tbl-scroll"><table><thead><tr>']
    out += [f'<th{" class=\"num\"" if numcol[i] else ""}>{inline(h)}</th>' for i, h in enumerate(head)]
    out.append('</tr></thead><tbody>')
    for r in body:
        out.append('<tr>')
        for i, c in enumerate(r):
            c = c.strip()
            lab = esc(head[i]) if i < len(head) else ''
            cls = ' class="num"' if i < ncol and numcol[i] else ''
            out.append(f'<td data-l="{lab}"{cls}>{inline(c)}</td>')
        out.append('</tr>')
    out.append('</tbody></table></div></div>')
    return ''.join(out)

ICONS = {
    "info": '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/></svg>',
    "warn": '<svg viewBox="0 0 24 24"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
    "ok": '<svg viewBox="0 0 24 24"><path d="M21.8 10.1V11a9 9 0 1 1-5.3-8.2"/><path d="m9 11 3 3L22 4"/></svg>',
    "key": '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"/></svg>',
    "danger": '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
}
KIND_LABEL = {"info": "À retenir", "warn": "Attention", "ok": "Point clé", "key": "Repère", "danger": "Danger"}

def figure(name, caption):
    f = FIGS / f"{name}.svg"
    svg = f.read_text() if f.exists() else '<svg viewBox="0 0 10 10"></svg>'
    cap = f'<figcaption>{inline(caption)}</figcaption>' if caption else ''
    return f'<figure class="fig"><div class="figwrap">{svg}</div>{cap}</figure>'

# ---------------------------------------------------------------- block parser
def render(md):
    lines = md.split('\n')
    out, i = [], 0
    plain = []           # texte nu, un bloc par chapitre
    cur = []             # tampon du chapitre courant
    sections = []        # (id, titre)
    open_sec = False
    secn = 0
    h3n = 0
    sid_now = ['s0']

    def close():
        nonlocal open_sec
        if open_sec:
            out.append('</section>')
            open_sec = False

    def add(*t):
        cur.extend(x for x in t if x)

    while i < len(lines):
        ln = lines[i]
        s = ln.strip()

        if not s:
            i += 1; continue

        if s.startswith('# '):
            i += 1; continue

        if s.startswith('## '):
            close()
            if sections:
                plain.append(' '.join(cur))
            cur = []
            secn += 1
            title = re.sub(r'^\d+[.)]\s*', '', s[3:].strip())
            sid = f"s{secn}"
            sid_now[0] = sid
            h3n = 0
            sections.append((sid, title))
            cur.append(title)
            out.append(f'<section id="{sid}"><h2><span class="num">{secn:02d}</span>{inline(title)}</h2>')
            open_sec = True
            i += 1; continue

        if s.startswith('### '):
            h3n += 1
            out.append(f'<h3 id="{sid_now[0]}-h{h3n}">{inline(s[4:].strip())}</h3>')
            cur.append(s[4:]); i += 1; continue
        if s.startswith('#### '):
            out.append(f'<h4>{inline(s[5:].strip())}</h4>'); cur.append(s[5:]); i += 1; continue

        if s.startswith('::: figure'):
            rest = s[len('::: figure'):].strip()
            name, _, cap = rest.partition('|')
            out.append(figure(name.strip(), cap.strip()))
            i += 1; continue

        if s.startswith(':::'):
            m = re.match(r':::\s*(\w+)\s*(.*)', s)
            kind = m.group(1) if m else 'info'
            title = (m.group(2) if m else '').strip() or KIND_LABEL.get(kind, 'À retenir')
            i += 1
            buf = []
            while i < len(lines) and lines[i].strip() != ':::':
                buf.append(lines[i]); i += 1
            i += 1
            inner, _, ip, _ = render_inner('\n'.join(buf))
            plain.append(title); cur += ip
            out.append(f'<div class="note n-{kind}"><span class="k">{ICONS.get(kind,"")}'
                       f'{inline(title)}</span>{inner}</div>')
            continue

        if s.startswith('```'):
            lang = s[3:].strip()
            i += 1
            buf = []
            while i < len(lines) and not lines[i].strip().startswith('```'):
                buf.append(lines[i]); i += 1
            i += 1
            out.append(f'<pre><code>{esc(chr(10).join(buf))}</code></pre>')
            continue

        if s.startswith('>'):
            buf = []
            while i < len(lines) and lines[i].strip().startswith('>'):
                buf.append(lines[i].strip()[1:].strip()); i += 1
            inner, _, _, _ = render_inner('\n'.join(buf))
            cur.append(striptags(inner))
            out.append(f'<blockquote>{inner}</blockquote>')
            continue

        if s.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                r = lines[i].strip()
                rows.append([c for c in r.strip('|').split('|')])
                plain.append(r.replace('|', ' '))
                i += 1
            out.append(table(rows))
            continue

        if re.match(r'^[-*] ', s):
            items = []   # [(niveau, texte)]
            while i < len(lines) and re.match(r'^\s*[-*] ', lines[i]):
                ind = len(lines[i]) - len(lines[i].lstrip())
                items.append((1 if ind >= 2 else 0, re.sub(r'^\s*[-*] ', '', lines[i]).strip()))
                cur.append(items[-1][1]); i += 1
            out.append(nested(items))
            continue

        if re.match(r'^\d+[.)] ', s):
            items, start = [], int(re.match(r'^(\d+)', s).group(1))
            while i < len(lines) and re.match(r'^\s*\d+[.)] ', lines[i]):
                items.append(re.sub(r'^\s*\d+[.)] ', '', lines[i]).strip()); cur.append(items[-1]); i += 1
            cls = ' class="refs"' if start == 1 and len(items) > 8 else ''
            st = f' start="{start}"' if start != 1 else ''
            out.append(f'<ol{cls}{st}>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ol>')
            continue

        buf = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#{2,4} |[-*] |\d+[.)] |\||>|```|:::)', lines[i].strip()):
            buf.append(lines[i].strip()); i += 1
        txt = ' '.join(buf)
        plain.append(txt)
        out.append(f'<p>{inline(txt)}</p>')

    close()
    if sections:
        plain.append(' '.join(cur))
    return ''.join(out), sections, plain, secn

def render_inner(md):
    """rendu sans ouverture de section (pour l'intérieur des encarts)"""
    body, secs, plain, n = render('\n' + md.replace('\n## ', '\n#### '))
    return body, secs, plain, n

# ---------------------------------------------------------------- TENS (fragment HTML)
def build_tens(raw):
    secs, parts, plain, n = [], [], [], 0
    for m in re.finditer(r'<section id="([^"]+)"[^>]*>(.*?)</section>', raw, re.S):
        body = m.group(2)
        n += 1
        sid = f"s{n}"
        eb = re.search(r'<div class="eyebrow">(.*?)</div>', body, re.S)
        h2 = re.search(r'<h2>(.*?)</h2>', body, re.S)
        label = re.sub(r'^\s*\d+\s*·\s*', '', re.sub(r'<[^>]+>', '', eb.group(1)).strip()) if eb else f"Partie {n}"
        title = re.sub(r'<[^>]+>', '', h2.group(1)).strip() if h2 else label
        secs.append((sid, label))
        body = re.sub(r'<div class="eyebrow">.*?</div>', '', body, count=1, flags=re.S)
        body = re.sub(r'<h2>(.*?)</h2>',
                      lambda mm: f'<h2><span class="num">{n:02d} · {esc(label)}</span>{mm.group(1)}</h2>',
                      body, count=1, flags=re.S)
        body = body.replace('<div class="wrap">', '').rstrip()
        if body.endswith('</div>'):
            body = body[:-6]
        k = [0]
        def h3id(mm):
            k[0] += 1
            return f'<h3 id="{sid}-h{k[0]}">{mm.group(1)}</h3>'
        body = re.sub(r'<h3>(.*?)</h3>', h3id, body, flags=re.S)
        parts.append(f'<section id="{sid}">{body}</section>')
        plain.append(title + ' ' + re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', body)))
    # tableaux : empilement mobile + data-l
    out = ''.join(parts)
    out = out.replace('<div class="tbl stack">', '<div class="tbl stack">')
    out = re.sub(r'<div class="tbl( stack)?">\s*<table>', '<div class="tbl stack"><div class="tbl-scroll"><table>', out)
    out = out.replace('</table></div>', '</table></div></div>')
    out = add_data_l(out)
    return out, secs, plain

def add_data_l(h):
    def fix(m):
        t = m.group(0)
        heads = re.findall(r'<th[^>]*>(.*?)</th>', t, re.S)
        heads = [re.sub(r'<[^>]+>', '', x).strip() for x in heads]
        if not heads:
            return t
        def row(rm):
            cells = re.findall(r'<td([^>]*)>(.*?)</td>', rm.group(1), re.S)
            o = []
            for idx, (attrs, c) in enumerate(cells):
                lab = esc(heads[idx]) if idx < len(heads) else ''
                if 'data-l' not in attrs:
                    attrs = f' data-l="{lab}"' + attrs
                o.append(f'<td{attrs}>{c}</td>')
            return '<tr>' + ''.join(o) + '</tr>'
        body = re.search(r'<tbody>(.*?)</tbody>', t, re.S)
        if body:
            nb = re.sub(r'<tr>(.*?)</tr>', row, body.group(1), flags=re.S)
            t = t.replace(body.group(1), nb)
        else:
            trs = t.split('<tr>')
            t = trs[0] + ''.join('<tr>' + x for x in [re.sub(r'^(.*?)</tr>', lambda mm: row(mm)[4:], y, flags=re.S) for y in trs[1:]])
        return t
    return re.sub(r'<table>.*?</table>', fix, h, flags=re.S)

# ---------------------------------------------------------------- run
def slugword(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

index = []
for d in DOCS:
    src = (CONTENT / d["source"]) if (CONTENT / d["source"]).exists() else (ROOT / d["source"])
    raw = src.read_text()
    if d["source"].endswith(".md"):
        body, secs, _, _ = render(raw)
    else:
        body, secs, _ = build_tens(raw)
    plain = [striptags(m.group(1)) for m in
             re.finditer(r'<section id="[^"]+">(.*?)</section>', body, re.S)]
    (CONTENT / f'{d["slug"]}.html').write_text(body)
    entries = []
    for (sid, title), raw_sec in zip(secs, [m.group(1) for m in
            re.finditer(r'<section id="[^"]+">(.*?)</section>', body, re.S)]):
        chunks = re.split(r'(<h3 id="[^"]+">.*?</h3>)', raw_sec, flags=re.S)
        entries.append({"id": sid, "t": title, "p": "", "x": striptags(chunks[0])[:2400]})
        for j in range(1, len(chunks), 2):
            hid = re.search(r'id="([^"]+)"', chunks[j]).group(1)
            ht = striptags(chunks[j])
            entries.append({"id": hid, "t": ht, "p": title,
                            "x": striptags(chunks[j + 1] if j + 1 < len(chunks) else '')[:2400]})
    index.append({**{k: d[k] for k in ("slug", "title", "sub", "tags", "icon", "updated")},
                  "kind": d.get("kind", "doc"),
                  "toc": [{"id": s, "t": t} for s, t in secs],
                  "sections": entries})
    print(f'{d["slug"]:12} {len(secs):2} sections  {len(body)//1024:4} Ko')

(ROOT / "assets" / "index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')))
print("index.json", (ROOT / "assets" / "index.json").stat().st_size // 1024, "Ko")
