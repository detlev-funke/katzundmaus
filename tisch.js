'use strict';
// Sitzordnung und Aufteilung des Tisches, ohne Oberfläche: läuft im Browser und in Node (Tests).
// Winkel in Grad: 0 = unten, 90 = rechts, 180 = oben, 270 = links.
{
  // Allein: runder Tisch in festen Zeichenmaßen (440 breit), der Mensch sitzt unten.
  function rund(n) {
    const halb = Math.tan(Math.PI / Math.max(3, n)), groesse = Math.min(1, 0.96 * 196 * halb / (88 + 25 * halb));
    const mitte = { x: 220, y: 220 };
    const plaetze = Array.from({ length: n }, (_, i) => {
      const w = 360 * i / n, b = w * Math.PI / 180, weit = i === 0 ? 224 : 196;
      return { w, d: w, weit, x: 220 + Math.sin(b) * weit, y: 220 + Math.cos(b) * weit };
    });
    return { mitte, plaetze, schild: groesse, maus: groesse, zug: 12, schub: i => plaetze[i].weit - 112 };
  }

  // Wie viele sitzen an welcher Bildschirmkante? [unten, rechts, oben, links]
  function verteilen(n, breite, hoehe) {
    const rand = Math.min(170, 0.4 * Math.min(breite, hoehe)), seiten = [breite - rand, hoehe - rand, breite - rand, hoehe - rand], zahl = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      let beste = 0;
      for (const j of [2, 1, 3]) if (seiten[j] / (zahl[j] + 1) > seiten[beste] / (zahl[beste] + 1) + 0.01) beste = j;
      zahl[beste]++;
    }
    return zahl;
  }

  // Am Tablet: Der ganze Bildschirm ist der Tisch. Schilder liegen an den Kanten, Würfelschale,
  // Text und Mäuse teilen sich die Mitte. Rechnet in Bildpunkten, Zeichenmaße sind px / k.
  const LUFT = 16; // Platz zwischen Schild und Bildschirmkante, damit man nach hinten ziehen kann
  function tafel(n, breite, hoehe) {
    const zahl = verteilen(n, breite, hoehe), laengen = [breite, hoehe, breite, hoehe];
    let kp = 1.4;
    const tiefe = () => LUFT + 50 * kp;
    while (kp > 0.35 && (Math.min(breite, hoehe) < 7 * tiefe() || zahl.some((z, s) => z && (laengen[s] - 2 * tiefe() - 12) / z < 176 * kp + 12))) kp -= 0.02;
    const t = tiefe(), innen = t + 10, ib = breite - 2 * innen, ih = hoehe - 2 * innen;

    let schale, text, feld;
    if (hoehe >= breite) {
      const h = Math.min(240, Math.max(130, ih * 0.25)), b = Math.min(ib, 520);
      schale = { x: (breite - b) / 2, y: innen, b, h };
      text = { x: (breite - ib) / 2, y: innen + h + 8, b: ib, h: 58, quer: true };
      feld = { x: innen, y: text.y + text.h + 4, b: ib, h: ih - h - 70 };
    } else {
      const b = Math.min(360, Math.max(190, ib * 0.36)), texth = Math.min(150, ih * 0.42), h = Math.min(280, ih - texth - 10), y = (hoehe - h - texth - 10) / 2;
      schale = { x: innen, y, b, h };
      text = { x: innen, y: y + h + 10, b, h: texth, quer: false };
      feld = { x: innen + b + 14, y: innen, b: ib - b - 14, h: ih };
    }
    const k = Math.min(1.9, Math.min(feld.b, feld.h) / 350);
    const mitte = { x: (feld.x + feld.b / 2) / k, y: (feld.y + feld.h / 2) / k };

    const plaetze = [], kante = LUFT + 25 * kp;
    zahl.forEach((z, s) => {
      for (let j = 0; j < z; j++) {
        const a = t + 6 + (laengen[s] - 2 * t - 12) * (j + 0.5) / z; // gegen den Uhrzeigersinn, von unten links an
        const [x, y] = s === 0 ? [a, hoehe - kante] : s === 1 ? [breite - kante, hoehe - a] : s === 2 ? [breite - a, kante] : [kante, a];
        const dx = x / k - mitte.x, dy = y / k - mitte.y;
        plaetze.push({ w: s * 90, d: (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360, weit: Math.hypot(dx, dy), x: x / k, y: y / k });
      }
    });
    const enge = Math.min(1, 7.2 / n); // viele Mäuse in der Mitte: etwas kleiner
    return { mitte, plaetze, schild: kp / k, maus: enge, zug: 14 / k, schub: () => 22 / k, k, kante: kante / k, zahl, schale, text, breite, hoehe };
  }

  const Tisch = { rund, tafel, verteilen };
  globalThis.Tisch = Tisch;
  if (typeof module !== 'undefined') module.exports = Tisch;
}
