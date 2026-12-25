'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../tisch.js');

const GERAETE = { 'iPad hoch': [820, 1180], 'iPad quer': [1180, 820], 'iPad quer mit Browserleiste': [1180, 720], 'kleines Tablet': [600, 960], 'großes Tablet': [1024, 1366], 'Handy': [390, 780] };

for (const [name, [b, h]] of Object.entries(GERAETE)) test(`Tafel auf ${name}`, () => {
  for (let n = 2; n <= 10; n++) {
    const t = T.tafel(n, b, h), kp = t.schild * t.k;
    assert.equal(t.plaetze.length, n);
    // Schilder als Rechtecke in Bildpunkten
    const r = t.plaetze.map(p => {
      const quer = p.w % 180 === 0, hb = (quer ? 88 : 25) * kp, hh = (quer ? 25 : 88) * kp;
      return { l: p.x * t.k - hb, r: p.x * t.k + hb, o: p.y * t.k - hh, u: p.y * t.k + hh };
    });
    const stoesst = (a, c) => a.l < c.r && c.l < a.r && a.o < c.u && c.o < a.u;
    r.forEach((a, i) => {
      assert.ok(a.l >= 0 && a.o >= 0 && a.r <= b && a.u <= h, `n=${n}: Schild ${i} liegt im Bild`);
      const abstand = Math.min(a.l, a.o, b - a.r, h - a.u);
      assert.ok(Math.abs(abstand - 16) < 1, `n=${n}: Schild ${i} liegt an der Kante`);
      for (let j = 0; j < i; j++) assert.ok(!stoesst(a, r[j]), `n=${n}: Schild ${i} und ${j} überlappen`);
      for (const f of [t.schale, t.text]) assert.ok(!stoesst(a, { l: f.x, r: f.x + f.b, o: f.y, u: f.y + f.h }), `n=${n}: Schild ${i} verdeckt Schale oder Text`);
    });
    // Mäusekreis samt Becher in Wartestellung passt neben Schale und Text.
    const m = { x: t.mitte.x * t.k, y: t.mitte.y * t.k, r: 172 * t.k };
    assert.ok(m.x - m.r >= 0 && m.y - m.r >= 0 && m.x + m.r <= b && m.y + m.r <= h);
    assert.ok(h >= b ? m.y - m.r >= t.text.y + t.text.h - 1 : m.x - m.r >= t.schale.x + t.schale.b - 1);
  }
});

test('Sitzverteilung ist ausgewogen', () => {
  assert.deepEqual(T.verteilen(4, 820, 1180), [1, 1, 1, 1]);
  assert.deepEqual(T.verteilen(4, 1180, 820), [1, 1, 1, 1]);
  for (let n = 2; n <= 10; n++) {
    const z = T.verteilen(n, 1180, 820);
    assert.ok(Math.abs(z[0] - z[2]) <= 1 && Math.abs(z[1] - z[3]) <= 1);
  }
});

test('Runder Tisch: Mensch sitzt unten', () => {
  const t = T.rund(5);
  assert.deepEqual([t.plaetze[0].x, t.plaetze[0].y], [220, 444]);
});
