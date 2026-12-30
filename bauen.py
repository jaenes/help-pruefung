"""Baut je Bildungsgang index.html, version.json und app.webmanifest aus Pruefungstool.html und der jeweiligen neuigkeiten.json.
Vor jedem Commit ausführen: python3 bauen.py"""
import hashlib, json, os
b = os.path.dirname(os.path.abspath(__file__))
lies = lambda n: open(os.path.join(b, n), encoding='utf-8').read()
def tausche(s, alt, neu):
    assert s.count(alt) == 1, alt
    return s.replace(alt, neu)
quelle = lies('Pruefungstool.html')
for ordner, kuerzel, name, kurz in [('', 'w', 'Wirtschaft', 'HBF W'), ('sozialassistenz', 's', 'Sozialassistenz', 'HBF S')]:
    neu = json.loads(lies(os.path.join(ordner, 'neuigkeiten.json')))
    seite = tausche(quelle, '<html lang="de">', f'<html lang="de" data-bg="{kuerzel}">')
    seite = tausche(seite, '<h1>Prüfungstool HBF Wirtschaft</h1>', f'<h1>Prüfungstool HBF {name}</h1>')
    seite = tausche(seite, '<title>Prüfungstool HBF Wirtschaft</title>', f'<title>Prüfungstool HBF {name}</title>')
    v = hashlib.sha256((seite + json.dumps(neu)).encode()).hexdigest()[:12]
    t = f'<title>Prüfungstool HBF {name}</title>'
    seite = seite.replace(t, f'{t}\n<meta name="version" content="{v}"><meta name="neuigkeiten" content="{len(neu)}">')
    # Installierbar als App. Der Geltungsbereich ist nur index.html, sonst hielte Chrome die Sozialassistenz im Unterordner für einen Teil der Wirtschaft.
    seite = tausche(seite, '<meta name="robots" content="noindex">', '<meta name="robots" content="noindex">\n<link rel="manifest" href="app.webmanifest"><link rel="icon" href="app-192.png"><link rel="apple-touch-icon" href="app-180.png"><meta name="theme-color" content="#c90f62"><meta name="apple-mobile-web-app-title" content="Prüfung ' + kurz + '">')
    app = {'id': 'pruefungstool-' + kuerzel, 'name': f'Prüfungstool HBF {name}', 'short_name': 'Prüfung ' + kurz, 'lang': 'de', 'start_url': 'index.html', 'scope': 'index.html', 'display': 'standalone', 'theme_color': '#c90f62', 'background_color': '#ffffff',
           'icons': [{'src': 'app-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'app-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'app-512-voll.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
    open(os.path.join(b, ordner, 'app.webmanifest'), 'w', encoding='utf-8').write(json.dumps(app, ensure_ascii=False, indent=1) + '\n')
    open(os.path.join(b, ordner, 'index.html'), 'w', encoding='utf-8').write(seite)
    open(os.path.join(b, ordner, 'version.json'), 'w', encoding='utf-8').write(json.dumps({'version': v, 'neu': neu}, ensure_ascii=False, indent=1) + '\n')
    print(name, v)
