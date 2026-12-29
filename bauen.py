"""Baut index.html und version.json aus Pruefungstool.html und neuigkeiten.json.
Vor jedem Commit ausführen: python3 bauen.py"""
import hashlib, json, os
b = os.path.dirname(os.path.abspath(__file__))
lies = lambda n: open(os.path.join(b, n), encoding='utf-8').read()
seite, neu = lies('Pruefungstool.html'), json.loads(lies('neuigkeiten.json'))
v = hashlib.sha256((seite + json.dumps(neu)).encode()).hexdigest()[:12]
t = '<title>Prüfungstool HBF Wirtschaft</title>'
assert seite.count(t) == 1
seite = seite.replace(t, f'{t}\n<meta name="version" content="{v}"><meta name="neuigkeiten" content="{len(neu)}">')
open(os.path.join(b, 'index.html'), 'w', encoding='utf-8').write(seite)
open(os.path.join(b, 'version.json'), 'w', encoding='utf-8').write(json.dumps({'version': v, 'neu': neu}, ensure_ascii=False, indent=1) + '\n')
print('Version', v)
