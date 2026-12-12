# Bilder des Raums „Locked in the Tower“

Alle Bilder liegen in `rooms/tower/assets/`: die verkleinerten **WebP-Dateien** für das Spiel, die unveränderten
Canva-PNGs in `assets/original/` (dort zusätzlich die freigestellten Fassungen `*-cutout.png`).
Fehlt eine Datei, zeigt das Spiel einen gut erkennbaren Platzhalter mit dem Dateinamen; der Raum bleibt spielbar.

## Hintergründe und Karte

16:9, nicht transparent, Mindestgröße 1600 × 900 px, im Spiel max. 1920 px breit (WebP, Qualität 80).

| Datei | Inhalt | Verwendung |
|---|---|---|
| `map-tower` | Tower aus der Vogelperspektive, Abendstimmung | Karte mit den sechs Orten |
| `bg-start` | Tower von außen, Weg zum geschlossenen Tor, Raben am Himmel | Startbildschirm, Intro |
| `bg-traitors-gate` | Wassertor mit Gitter, Laterne, Nebel auf dem Wasser | Ort 1, Hotspot „Find the key“ |
| `bg-white-tower` | großer heller Turm mit vier Ecktürmchen, Holztreppe, Rabe auf Mauer | Ort 2 |
| `bg-jewel-house` | Innenraum mit Vitrinen, Krone, Zepter, roten Absperrkordeln | Ort 3 |
| `bg-bloody-tower` | Turmzimmer mit Bett, Holztür, Wendeltreppe, Truhe, Geist | Ort 4, Hotspot „Something red“ |
| `bg-ravens` | Wiese mit mehreren Raben vor dem Turm | Ort 5 |
| `bg-main-gate` | geschlossenes Holztor mit Vorhängeschloss, zwei Laternen | Ort 6, Tor-Animation am Ende |
| `bg-finish` | Tower Bridge bei Nacht, Vollmond, offenes Tor mit Licht | Schlussszene, Urkunde |

Auf schmalen Bildschirmen wird der Bildausschnitt mittig gewählt; für `bg-finish` und `bg-ravens` ist in der
Raumdatei ein anderer Bildmittelpunkt eingetragen (`backgroundFocus`). **Achtung:** Wer die beiden Hotspot-Bilder
austauscht, muss die Zielflächen (`targets`) in der Raumdatei neu einmessen.

## Figuren

3:4, **transparent** (freigestellt), Mindesthöhe 1200 px, im Spiel max. 800 px hoch (WebP).

| Datei | Aussehen | Verwendung |
|---|---|---|
| `char-ty` | Schwarzer Junge, kurze dunkle Naturlocken, senfgelber Hoodie, dunkelgrüne Hose, braune Stiefel, kleiner oranger Rucksack, Laterne | Szenen, Rundbild bei Aufgaben |
| `char-karam` | Junge mit pakistanischen Wurzeln, tiefbrauner Hautton, kurze schwarze Haare, blaue Steppjacke, rot-weiß gestreifter Schal, aufgerollte Burgkarte | Szenen, Aufgaben |
| `char-ruby` | kastanienbraune Wellenhaare in langem seitlichem Zopf, korallenrote Regenjacke, Jeans, Handy | Chat-Nachrichten, alle Hinweise |
| `char-lily` | ostasiatische Gesichtszüge, lange schwarze Haare mit grünem Haarreif, runde Brille, lila Mantel, Tablet und Notizbuch | Chat-Nachrichten mit Fakten |
| `char-ryan` | lockige hellbraune Haare, **keine Mütze**, orangefarbener Hoodie, Jeans (die rote Mütze ist nur Gegenstand `item-4`) | Main Gate, Schluss |

## Gegenstände (Inventar)

1:1, **transparent**, Mindestgröße 512 × 512 px, im Spiel 256 × 256 px (WebP).

| Datei | Gegenstand | Ort |
|---|---|---|
| `item-1` | alter Schlüssel | Traitors' Gate |
| `item-2` | Laterne | White Tower |
| `item-3` | Kronen-Anhänger | Jewel House |
| `item-4` | Ryans rote Mütze | Bloody Tower |
| `item-5` | Rabenfeder | Ravens' Lodgings |
| `item-6` | Pergament mit Abschlusscode | Main Gate |
