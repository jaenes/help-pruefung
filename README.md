# Prüfungstool HBF Wirtschaft

Web-App für die praktische Prüfung: Durchgang, Themen, Prüflinge, Auslosung, Bearbeitungsphase, Rollen, Ausarbeitung, Fragen, Präsentation, Kolloquium, Urteil mit Prüfungsakte, Gesamtübersicht und Einstellungen (Gewichtung der Gesamtnote, Prüfpunkte je Fassung mit Einzelgewichten und Änderungsverlauf).

- **Live:** https://jaenes.github.io/help-pruefung/
- **Demo ohne Anmeldung:** https://jaenes.github.io/help-pruefung/?demo (erfundene Daten, nichts wird gespeichert)

Im Projekt liegt nur das Programm. Prüfungsdaten stehen ausschließlich in den SharePoint-Listen `PT4_…` und gehören nie in dieses Projekt.

## Anmeldung

Gleicher Schlüssel, gleiche App-Registrierung und gleiche Rückkehrseite wie HeLP Desk (`/help-editor/beta/anmelden.html`, weil die Live-Fassung noch keine Anmeldung hat). In Entra muss nichts ergänzt werden. Wer HeLP Desk im selben Browser schon verbunden hat, braucht den Schlüssel nicht noch einmal.

Zugriff auf die Daten hat nur, wer Mitglied der SharePoint-Seite der Prüfungen ist.

## Neue Version

1. `Pruefungstool.html` ändern (nicht `index.html`, die wird gebaut).
2. In `neuigkeiten.json` oben eine Zeile ergänzen, verständlich für Kolleg:innen.
3. `python3 bauen.py`, committen und auf `main` pushen. Nach ein bis zwei Minuten ist die Version online.

Das offene Tool sieht beim Start, beim Zurückkehren in den Tab und alle 15 Minuten nach. Gibt es eine neue Version, erscheint unten rechts eine Karte mit den Neuerungen. „Jetzt aktualisieren“ speichert erst alle Eingaben und lädt dann neu.
