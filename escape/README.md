# Escape Rooms für den Englischunterricht

Ein wiederverwendbares Gerüst für digitale Escape Rooms (reines HTML, CSS und JavaScript, ohne Framework,
ohne Build-Schritt, ohne Internetquellen zur Laufzeit). Erster Raum: **„Locked in the Tower“**
(Klasse 6, Green Line 2, Unit 2).

- **Schüler-Link:** `https://stgey.github.io/englisch/escape/index.html?room=tower`
- Ein Gerät pro Gruppe, kein Login, kein Speichern. Läuft auf Tablets, Handys und PCs (Touch und Maus).

## Aufbau

| Ordner | Inhalt |
|---|---|
| `index.html` | lädt den Raum aus `?room=<raum-id>` |
| `engine/` | Spielablauf, Oberfläche, Rätseltypen (`engine/puzzles/`), Sound, Sprachausgabe – für alle Räume gleich |
| `themes/` | Aussehen (`fairytale`; später z. B. `dossier`) |
| `rooms/<raum-id>/` | `room.json` + `assets/` (Bilder; Originale in `assets/original/`) |
| `tools/build-room.html` | baut aus der privaten Arbeitsdatei die `room.json` (Lösungen werden gehasht) |
| `docs/` | `ROOM-FORMAT.md` (Raumformat mit Beispiel), `BILDER.md` (Bildliste des Tower-Raums) |

Die Lösungen im Klartext stehen **nur** in der privaten Arbeitsdatei (`Lehrerinfos/<raum-id>/room.source.json`),
nie in diesem Repository.

## Einen neuen Raum anlegen

1. Ordner `rooms/<neue-id>/assets/` anlegen und die Bilder hineinlegen (am besten WebP; Hintergründe 16:9, max. 1920 px breit).
2. Eine Arbeitsdatei `room.source.json` schreiben (Vorlage: `docs/ROOM-FORMAT.md` oder die Tower-Datei kopieren).
   Die Datei **nicht** in dieses Repository legen.
3. `tools/build-room.html` im Browser öffnen (über den lokalen Server, siehe unten), Arbeitsdatei hineinziehen,
   `room.json` herunterladen und nach `rooms/<neue-id>/` legen.
4. Testen: `http://localhost:8765/index.html?room=<neue-id>`.

Am Code in `engine/` muss dafür nichts geändert werden.

## Lokal testen

Die Seite lädt `room.json` nach und braucht deshalb einen kleinen Webserver (Doppelklick auf `index.html` reicht nicht).
Im Terminal im Ordner `englisch/escape`:

```bash
python3 -m http.server 8765
```

Dann im Browser `http://localhost:8765/index.html?room=tower` öffnen. Beenden mit Strg+C.

**Lehrermodus:** Im Spiel die Uhr oben 3 Sekunden gedrückt halten (oder Strg+Shift+T) → Sprung zu jedem Ort,
z. B. zum Vorführen.

## Veröffentlichen (GitHub Pages)

Der Ordner `englisch` ist mit dem öffentlichen Repository `stgey/englisch` verbunden; GitHub Pages ist dort schon eingerichtet.
Nach einer Änderung:

```bash
cd "Escape Rooms/englisch"
git add escape
git commit -m "Escape room: …"
git push
```

Nach etwa einer Minute ist die neue Version unter dem Schüler-Link online.

## Automatischer Test

Im (nicht veröffentlichten) Ordner `Escape Rooms/escape-tests/` liegt ein Playwright-Test, der beide Niveaus in
Handy-, Tablet- und Laptop-Größe durchspielt und Screenshots ablegt (`python run_tests.py`).
