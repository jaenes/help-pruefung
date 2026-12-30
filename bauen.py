"""Baut je Bildungsgang index.html und version.json aus Pruefungstool.html und der jeweiligen neuigkeiten.json.
Vor jedem Commit ausführen: python3 bauen.py"""
import hashlib, json, os
b = os.path.dirname(os.path.abspath(__file__))
lies = lambda n: open(os.path.join(b, n), encoding='utf-8').read()
def tausche(s, alt, neu):
    assert s.count(alt) == 1, alt
    return s.replace(alt, neu)
quelle = lies('Pruefungstool.html')
for ordner, kuerzel, name in [('', 'w', 'Wirtschaft'), ('sozialassistenz', 's', 'Sozialassistenz')]:
    neu = json.loads(lies(os.path.join(ordner, 'neuigkeiten.json')))
    seite = tausche(quelle, '<html lang="de">', f'<html lang="de" data-bg="{kuerzel}">')
    seite = tausche(seite, '<h1>Prüfungstool HBF Wirtschaft</h1>', f'<h1>Prüfungstool HBF {name}</h1>')
    seite = tausche(seite, '<title>Prüfungstool HBF Wirtschaft</title>', f'<title>Prüfungstool HBF {name}</title>')
    v = hashlib.sha256((seite + json.dumps(neu)).encode()).hexdigest()[:12]
    t = f'<title>Prüfungstool HBF {name}</title>'
    seite = seite.replace(t, f'{t}\n<meta name="version" content="{v}"><meta name="neuigkeiten" content="{len(neu)}">')
    open(os.path.join(b, ordner, 'index.html'), 'w', encoding='utf-8').write(seite)
    open(os.path.join(b, ordner, 'version.json'), 'w', encoding='utf-8').write(json.dumps({'version': v, 'neu': neu}, ensure_ascii=False, indent=1) + '\n')
    print(name, v)
