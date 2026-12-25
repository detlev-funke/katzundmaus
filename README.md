# Katz und Maus

Digitale Fassung des Becher-und-Mäuse-Reaktionsspiels. Dieser Prototyp läuft im Browser, gegen Computergegner oder zusammen an einem Tablet.

**Starten:** `index.html` im Browser öffnen, es gibt keinen Build-Schritt.
**Testen:** `node --test`

## Spielarten

- **Gegen Computer:** ein Mensch, der Rest sind Computergegner.
- **Zusammen am Tablet:** Das Gerät liegt in der Mitte, alle sitzen drumherum und halten ihr eigenes Schild. Die Katze wechselt reihum. Der ganze Bildschirm ist der Tisch, die Schilder liegen an den Kanten. Plätze tauscht man im Sitzplan durch Ziehen.

In beiden Spielarten sind 2 bis 10 Mitspieler einstellbar.

## Regeln

- Eine Person ist die Katze mit dem Becher, alle anderen haben eine Maus am Seil in der Tischmitte.
- Vorab wird ein Auslöser gewählt, z. B. „Gerade Summe“ oder „Summe genau 21“.
- Das Namensschild ist zugleich der Griff. Festhalten startet das Spiel, einen Startknopf gibt es nicht.
- Gewürfelt wird erst, wenn alle ihren Griff halten. Auch die nächste Runde beginnt so, ohne Knopf. Wechselt die eigene Rolle, muss man neu zugreifen. Wer vor dem Ergebnis loslässt, bricht den Wurf ohne Strafe ab.
- Die Würfel fallen nach echter Physik und rollen verschieden lang aus. Es zählt, sobald auch der letzte flach liegt.
- Mäuse ziehen nach hinten, die Katze schiebt nach vorne. Bewegungen in die andere Richtung zählen nicht.
- Gilt der Auslöser, ziehen die Mäuse weg und die Katze schlägt zu: +1 pro geretteter Maus für die Maus, +1 pro gefangener Maus für die Katze.
- Zieht eine Maus ohne Auslöser: −1.
- Die Katze darf nicht antäuschen. Jedes Zucken ohne Auslöser: −1 für die Katze, der Wurf ist beendet.
- Alles vor dem Liegenbleiben der Würfel und in den ersten 120 ms danach zählt als geraten: −1.

## Aufbau

- `regeln.js`: Regeln, Abrechnung und Reaktionszeiten der Gegner, ohne Oberfläche
- `wurf.js`: berechnet jeden Würfelwurf als Starrkörperphysik voraus
- `bibliothek/cannon.min.js`: Physikbibliothek cannon.js 0.6.2 (MIT-Lizenz)
- `schriften/`: Cinzel und Nunito (SIL Open Font License), lokal eingebunden
- `tisch.js`: Sitzordnung und Aufteilung des Bildschirms
- `spiel.js`: Ablauf, Zeichnung, Eingabe
- `stil.css`, `index.html`: Darstellung
- `test/`: Tests für `regeln.js`, `wurf.js` und `tisch.js`
