# Raumformat (`room.json`)

Ein Raum besteht nur aus Daten: **`rooms/<raum-id>/room.json`** und den Bildern in **`rooms/<raum-id>/assets/`**.
Am Programm (`engine/`) muss für einen neuen Raum nichts geändert werden.

## Arbeitsablauf

1. Man schreibt eine **Arbeitsdatei `room.source.json`** mit den Lösungen im Klartext.
   Sie bleibt privat und kommt **nicht** ins öffentliche Repository (z. B. in `Lehrerinfos/<raum-id>/`).
2. `tools/build-room.html` im Browser öffnen, die Arbeitsdatei hineinziehen und die fertige **`room.json`** herunterladen.
   Dabei werden alle Lösungen gehasht und Hinweise, Hörtexte und Code-Buchstaben verschleiert. Fehler werden auf Deutsch angezeigt,
   z. B. „Lücke {3} hat keine Lösung“.
3. `room.json` nach `rooms/<raum-id>/` legen. Aufruf: `index.html?room=<raum-id>`.

Die Engine startet nur mit einer gebauten Datei (Feld `"built"`).

## Grundregeln

- **Zwei Niveaus:** Jeder Text oder Wert kann entweder für beide Niveaus gelten (`"text": "Hello"`)
  oder getrennt angegeben werden (`"text": { "explorer": "Hello", "expert": "Good evening" }`).
  Ein Rätsel oder eine Szene nur für ein Niveau: `"levels": ["expert"]`.
- **Textauszeichnung:** `**fett**`, `*kursiv*`, Zeilenumbruch mit `\n`, Absatz mit `\n\n`.
  `[diamond]` macht ein Wort antippbar; die Erklärung steht im `glossary` (Schlüssel klein geschrieben).
  `[Diamanten-Text|diamond]` zeigt einen anderen Text als den Schlüssel.
- **Antworten werden tolerant verglichen:** Groß-/Kleinschreibung, Leerzeichen am Rand, mehrfache Leerzeichen,
  typografische Apostrophe und ein Punkt/Ausrufezeichen am Ende spielen keine Rolle. Mehrere richtige Varianten: Liste.
- **Bilder** werden nur mit Dateinamen angegeben (`"bg-start.webp"`), die Engine sucht sie in `assets/`.

## Kommentiertes Minimalbeispiel (`room.source.json`)

Kommentare (`//`) sind nur zur Erklärung hier – in der echten Datei dürfen keine Kommentare stehen.

```jsonc
{
  "format": 1,
  "id": "demo",                        // = Ordnername in rooms/ und ?room=demo
  "theme": "fairytale",                // Ordner in themes/
  "lang": "en-GB",
  "title": "The Demo Room",
  "subtitle": "A tiny example",
  "hintPenaltySeconds": 60,            // Strafzeit pro Hinweis
  "hintSender": "ruby",                // wer die Hinweise schickt (Chat)

  "characters": {
    "ruby": { "name": "Ruby", "image": "char-ruby.webp", "role": "chat" },  // "chat" = schreibt Handy-Nachrichten
    "ty":   { "name": "Ty",   "image": "char-ty.webp" },                     // erscheint als Figur in der Szene
    "ghost": { "name": "The ghost", "emoji": "👻" }                           // ohne Bild: Emoji
  },
  "glossary": { "lantern": { "emoji": "🏮", "en": "a light that you can carry" } },
  "backgroundFocus": { "bg-finish.webp": "72% 50%" },   // optional: welcher Bildteil auf schmalen Bildschirmen sichtbar bleibt

  "start": { "background": "bg-start.webp", "howToPlay": ["Solve the puzzles.", "Every hint costs **one minute**."] },
  "intro": { "background": "bg-start.webp", "lines": [
    { "who": "narrator", "text": "It's a dark night …" },
    { "who": "ty", "text": "Where are we?", "sfx": "gate" }         // sfx: click right wrong unlock whoosh ping item map gate boo win
  ] },
  "map": { "image": "map.webp", "title": "Map", "alt": "Map of the castle" },

  "locations": [
    {
      "id": "gate",
      "name": "The Gate",
      "mapPos": { "x": 50, "y": 80 },   // Position der Markierung auf der Karte in Prozent
      "background": "bg-gate.webp",
      "steps": [                         // werden der Reihe nach gespielt
        { "scene": [ { "who": "ruby", "text": "Find the [lantern]!" } ] },
        { "puzzle": {
          "id": "gate-a",                // im ganzen Raum eindeutig
          "type": "gap-fill",
          "title": "Where is it?",
          "promptBy": "ty",              // optional: wer die Aufgabe stellt
          "prompt": "Fill in the gaps.",
          "wordBox": { "explorer": ["on", "in", "under"] },   // Wortkasten nur für Explorer
          "text": "The lantern is {1} the wall. The key is {2} the box.",
          "gaps": { "1": ["on"], "2": ["in", "inside"] },
          "hints": ["Look at the picture.", "1 on, 2 in."]   // genau so viele Hinweise wie gewünscht (meist 2)
        } },
        { "reward": { "item": "item-1.webp", "name": "an old key", "codePart": "K",
                      "text": "There's a letter on it!", "detail": "Optional: Text, der im Inventar erscheint." } }
      ]
    }
  ],

  "finale": {
    "gate": "bg-gate.webp",             // optional: Tor-Animation mit diesem Bild
    "background": "bg-finish.webp",
    "lines": [ { "who": "ty", "text": "We did it!" } ]
  }
}
```

## Die acht Rätseltypen

Alle Rätsel haben `id`, `type`, `title`, optional `prompt`, `promptBy`, `levels`, `hints`, `background`.

| type | Felder in der Arbeitsdatei | Bedienung |
|---|---|---|
| `multiple-choice` | `text` (optional), `questions: [{ "text", "options": [..], "answer": 0 }]` – `answer` = Nummer (ab 0) oder Text der richtigen Option | Antippen, dann „Check“ |
| `gap-fill` | `text` **oder** `lines: [..]` (nummerierte Liste) mit `{1}`, `{2}` …; `gaps: { "1": ["a", "b"] }`; optional `wordBox`, `widths: { "1": 12 }` (Breite in Buchstaben) | Tippen oder Wort im Kasten antippen |
| `matching` | `pairs: [["word", "meaning"], ..]`, optional `leftTitle`, `rightTitle`, `help` | links antippen, dann rechts (oder ziehen) |
| `ordering` | `order: [..]` in richtiger Reihenfolge (wird gemischt), optional `labels: ["first", "last"]`, `help`, `layout: "words"` (Satzbausteine nebeneinander) | Karten der Reihe nach antippen |
| `reading` | `article: { "title", "text", "image" }`, `questions` wie oben; Kurzantwort statt Optionen: `{ "text", "answers": ["2868", "2,868"] }` | lesen, beantworten |
| `listening` | `script` (wird vorgelesen, ist unsichtbar), `lang`, `intro`, `questions`; optional `revealOnHint` (Standard: der letzte Hinweis zeigt den Text) | Play / Again / Slower |
| `code-lock` | `kind: "digits"` oder `"letters"`, `length`, `answer`, optional `note` (Text über dem Schloss), `slotImages: [..]` (Bilder über den Rädchen) | Pfeile oder tippen |
| `hotspot` | `image`, `note`, `targets: [{ "id", "label", "x", "y", "w", "h", "feedback" }]` (Prozent des Bildes), `answer` = id des richtigen Ziels | ins Bild tippen |

Tipp für Hotspots: Bild öffnen, Position in Pixeln ablesen und durch Breite bzw. Höhe teilen (× 100).

## Szenen

Eine Zeile: `{ "who": "<figur-id>" | "narrator", "text": "…" }`, optional `"sfx"`, `"background"` (Bildwechsel),
`"image"` (Bild in der Mitte einblenden, z. B. ein gefundener Gegenstand), `"levels"`.

## Texte der Oberfläche ändern

Alle Button- und Meldungstexte haben englische Standardwerte (siehe `T` in `engine/ui.js`).
Ein Raum kann einzelne davon überschreiben, z. B. für einen deutschsprachigen Raum:

```json
"ui": { "check": "Prüfen", "next": "Weiter", "wrong": ["Leider falsch.", "Versuch es noch einmal!"] }
```

## Neues Theme

Ein Theme ist ein Ordner `themes/<name>/` mit `theme.css` (Farben, Schriften, Rahmen), `icons.svg` (gleiche Symbol-ids
wie in `fairytale`) und `fonts/`. Im Raum: `"theme": "<name>"`. Vorgesehen ist z. B. `dossier` für die Oberstufe.
