# Die große Bierprobe

Web-App für Bier-Tastings mit Freunden: ein Link, jeder bewertet auf dem eigenen Handy, alles läuft live. Kein Konto, keine App.

**Live:** https://marsond.github.io/bierprobe/ (GitHub Pages, Branch `main`, Ordner `/`)

## Ablauf

1. Link öffnen → die App erzeugt eine eigene Runde (`#bp-…` im Link) mit QR-Code.
2. Die anderen scannen den QR-Code, tippen unter **Runde** auf ihren Namen (oder tragen sich ein).
3. Biere per Name anlegen, Foto optional (Kamera-Symbol am Bier).
4. **Bewerten:** Kronkorken je Kategorie, optional „Senf“. Im gemeinsamen Modus geht es erst weiter, wenn alle fertig sind.
5. **Ranking:** Siegerehrung (läuft auf allen Handys gleichzeitig), danach Statistiken und Export für die Gruppe.

## Aufbau

Statische Seite ohne Build-Schritt. Abhängigkeiten nur Google Fonts und `qrcode-generator` (cdnjs).

```
index.html      nur Markup (Kopf, Tabs, Bearbeiten-Fenster, Overlays)
css/app.css     ein Stylesheet
js/*.js         Logik, nach Zuständigkeit aufgeteilt
tests/          Playwright-Tests mit nachgebautem ntfy-Server
```

Die Scripts sind klassische `<script>`-Dateien (keine Module) und teilen sich einen globalen Namensraum. **Die Reihenfolge in `index.html` ist wichtig** – spätere Dateien nutzen Namen aus früheren:

| Datei | Inhalt |
|---|---|
| `config.js` | Grundwerte, Helfer, Runde aus dem Link, Geräte-ID, Sync-Server `NT` |
| `state.js` | abgeleiteter Zustand: Tester, Biere, Kategorien, Skala, Wertungen, Punkte |
| `sync.js` | ntfy: gebündelt senden, empfangen, Verbindung selbst heilen |
| `morph.js` | DOM angleichen statt neu aufbauen (kein Fokus-/Scroll-Verlust) |
| `ui.js` | Bausteine: Kronkorken, Glas, Bilder, Hinweise, Teilen/Kopieren |
| `render.js` | Kopfzeile, Neuzeichnen |
| `round.js` | gemeinsamer Modus, Reihenfolge, Sperren |
| `view-setup.js` | Tab „Runde“ |
| `view-rate.js` | Tab „Bewerten“ |
| `view-rank.js` | Tab „Ranking“, Export für die Gruppe |
| `stats.js` | Typen, Ausreißer, Seelenverwandte, Diagramme, Heatmaps |
| `edit.js` | Bearbeiten: Biere, Fotos, Tester, Kategorien |
| `show.js` | Siegerehrung mit Ton und Konfetti |
| `superprost.js` | Superprost |
| `main.js` | zentraler Klick-Handler über `data-act`, Start |

**Cache:** GitHub Pages cached Dateien ~10 Minuten. Nach Änderungen an CSS/JS die `?v=`-Nummer der geänderten Datei in `index.html` hochzählen, sonst laden Handys teils alte und neue Dateien gemischt.

**Formatierung:** `npx prettier --write index.html css js` (Einstellungen in `.prettierrc`).

## Datenmodell (Sync)

Jede Änderung ist ein Schlüssel mit Wert; bei Konflikten gewinnt der neueste Zeitstempel. Mehrere Änderungen gehen gebündelt in einer Nachricht (`{b:[…]}`, max. ~3,9 KB).

| Schlüssel | Wert |
|---|---|
| `p:<id>` | Tester `{name, c, t, hid?}` |
| `b:<id>` | Bier `{name, t, o?, hid?}` – `o` = Reihenfolge |
| `i:<id>` | Foto zu Bier `{img}` (kleines JPEG als data-URL) |
| `r:<spieler>` | alle Wertungen eines Spielers `{at, m:{bier:{kategorie:wert, _:skala}}, n:{bier:senf}, x:{bier:1}}` |
| `s:<id>` | Superprost `{p, at, seed}` |
| `m:settings` | `{flow, edit, reveal, live, scale}` |
| `m:cats` | Kategorien `{l:[{id,n,h,x?}], w:{id:gewicht}}` |
| `m:sp` | Superprost-Kontingent `{base, d:{spieler:±}}` |
| `m:round` | gemeinsamer Modus `{b, seen, at}` |
| `m:show` | Siegerehrung gestartet `{id, at}` |

Nichts wird gelöscht – „Aus der Runde nehmen“ setzt `hid`.

## Sync-Server

Standard ist der öffentliche Dienst `ntfy.sh` – ohne Konto **250 Nachrichten pro Tag und IP**, Nachrichten bleiben **12 Stunden** abrufbar. Im selben WLAN teilen sich alle Handys eine IP; bei „Sync-Tageslimit erreicht“ hilft mobiles Internet.

Eigener Server: ntfy selbst hosten und in `js/config.js` die Konstante `NT` ändern. In der ntfy-Konfiguration die Besucher-Limits hochsetzen bzw. abschalten und CORS erlauben (ntfy tut das standardmäßig).

## Tests

Playwright-Tests gegen einen nachgebauten ntfy-Server (`tests/fake_ntfy.py`):

```bash
pip install playwright pillow && playwright install chromium
python3 tests/live.py index.html                 # 5 Handys, ganzer Abend, mit Prüfungen
python3 tests/visual.py index.html out/vorher    # Screenshots fester Zustände
python3 tests/visual.py index.html out/nachher
python3 tests/visual.py --diff out/vorher out/nachher
```

`visual.py` vor und nach einer Änderung laufen lassen – so fallen unbeabsichtigte Layout-Änderungen sofort auf. Die Tests lesen die Server-Adresse aus `js/config.js`.
