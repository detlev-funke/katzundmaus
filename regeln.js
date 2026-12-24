'use strict';
// Spielregeln ohne Oberfläche: läuft im Browser (globalThis.Regeln) und in Node (Tests).
// Alle Zeiten sind Millisekunden ab dem Moment, in dem die Würfel liegen.
{
  const summe = a => a.reduce((x, y) => x + y, 0);

  // extra: wie viel länger oder kürzer man braucht, um den Auslöser zu erkennen.
  const ARTEN = {
    gerade: { name: () => 'Gerade Summe', trifft: a => summe(a) % 2 === 0, extra: 0 },
    ungerade: { name: () => 'Ungerade Summe', trifft: a => summe(a) % 2 === 1, extra: 0 },
    pasch: { name: () => 'Pasch', trifft: a => new Set(a).size < a.length, extra: -100 },
    sechs: { name: () => 'Mindestens eine 6', trifft: a => a.includes(6), extra: -150 },
    ueber: { name: x => `Summe über ${x}`, trifft: (a, x) => summe(a) > x, extra: 0, zahl: true },
    genau: { name: x => `Summe genau ${x}`, trifft: (a, x) => summe(a) === x, extra: 0, zahl: true },
  };

  // Wer schneller reagiert, hat geraten statt geschaut. Das zählt als Frühstart.
  const FRUEHSTART = 120;

  const TEMPO = {
    ruhig: { mittel: 1150, streuung: 210, patzer: 0.10 },
    flink: { mittel: 840, streuung: 150, patzer: 0.08 },
    blitz: { mittel: 620, streuung: 110, patzer: 0.06 },
  };

  const trifft = (regel, augen) => ARTEN[regel.art].trifft(augen, regel.x);
  const name = regel => ARTEN[regel.art].name(regel.x);

  // Erlaubte Zahlen für "über" und "genau", sodass die Regel nie unmöglich und nie sicher ist.
  const grenzen = (art, n) => art === 'ueber' ? [n, 6 * n - 1] : [n, 6 * n];

  function chance(regel, n) {
    let treffer = 0;
    const alle = 6 ** n;
    for (let i = 0; i < alle; i++) {
      const augen = [];
      for (let k = 0, r = i; k < n; k++, r = Math.floor(r / 6)) augen.push(r % 6 + 1);
      if (trifft(regel, augen)) treffer++;
    }
    return treffer / alle;
  }

  const wuerfeln = (n, rnd = Math.random) => Array.from({ length: n }, () => 1 + Math.floor(rnd() * 6));

  // Dauer jedes Umkippens eines Wurfs in ms: erst schnell und verschieden lang, dann immer
  // im gleichen Rhythmus langsamer. So ist das Ende zu ahnen, aber nicht vorab abzuzählen.
  const AUSROLLEN = [105, 131, 164, 205, 256, 320, 400];
  const rollplan = (rnd = Math.random) => [...Array(3 + Math.floor(rnd() * 11)).fill(90), ...AUSROLLEN];

  function zufallsregel(n, vorher, rnd = Math.random) {
    const alle = [];
    for (const art in ARTEN) {
      if (!ARTEN[art].zahl) alle.push({ art });
      else for (let x = grenzen(art, n)[0]; x <= grenzen(art, n)[1]; x++) alle.push({ art, x });
    }
    // Erst die Art losen, sonst kämen fast nur Summenregeln.
    const gut = alle.filter(r => r.art !== vorher?.art && chance(r, n) >= 0.13 && chance(r, n) <= 0.72);
    const arten = [...new Set(gut.map(r => r.art))];
    const art = arten[Math.floor(rnd() * arten.length)];
    const wahl = gut.filter(r => r.art === art);
    return wahl[Math.floor(rnd() * wahl.length)];
  }

  // Annähernd normalverteilte Reaktionszeit eines Computergegners.
  function reaktion(tempo, faktor, regel, n, rnd = Math.random) {
    const t = TEMPO[tempo];
    const glocke = (rnd() + rnd() + rnd() + rnd() - 2) * Math.sqrt(3);
    const ms = t.mittel * faktor + (n - 2) * 110 + ARTEN[regel.art].extra + glocke * t.streuung;
    return Math.max(260, Math.round(ms));
  }

  // Abrechnung eines Wurfs, bei dem der Auslöser gilt.
  // maeuse: [{ id, ms }], ms = null heißt: nicht gezogen. katzeMs = null heißt: kein Schlag.
  // Mäuse mit Frühstart sind nicht mehr im Spiel und werden gar nicht erst übergeben.
  function auswerten(katzeMs, maeuse) {
    const weg = m => m.ms !== null && (katzeMs === null || m.ms <= katzeMs);
    return {
      entkommen: maeuse.filter(weg).map(m => m.id),
      gefangen: katzeMs === null ? [] : maeuse.filter(m => !weg(m)).map(m => m.id),
    };
  }

  // Wer ist in welcher Runde die Katze? Spieler 0 ist der Mensch.
  const katzeIn = (rolle, runde, anzahl) =>
    rolle === 'katze' ? 0 : rolle === 'maus' ? 1 + runde % (anzahl - 1) : (runde + 1) % anzahl;

  const Regeln = { ARTEN, TEMPO, FRUEHSTART, summe, trifft, name, grenzen, chance, wuerfeln, rollplan, zufallsregel, reaktion, auswerten, katzeIn };
  globalThis.Regeln = Regeln;
  if (typeof module !== 'undefined') module.exports = Regeln;
}
