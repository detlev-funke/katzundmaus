'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../wurf.js');

// Fester Zufall, damit die Tests immer dieselben Würfe sehen.
const saat = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

for (const [n, breite] of [[2, 7.5], [3, 7.5], [5, 8.5]]) test(`Wurf mit ${n} Würfeln`, () => {
  const rnd = saat(n), dauern = [];
  for (let i = 0; i < 12; i++) {
    const augen = Array.from({ length: n }, (_, j) => 1 + (i + j) % 6);
    const w = W.werfen(augen, breite, 3.2, rnd), ende = w.bilder.at(-1);
    assert.ok(w.sauber && w.dauer > 1200 && w.dauer < 3300, 'kommt rechtzeitig flach zu liegen');
    dauern.push(w.dauer);
    ende.forEach((p, j) => {
      const m = W.drehmatrix(...p.slice(3));
      assert.equal(w.seiten[j][W.oben(m)], augen[j], 'gewürfelte Zahl liegt oben');
      assert.deepEqual([...w.seiten[j]].sort(), [1, 2, 3, 4, 5, 6]);
      for (const s of [0, 2, 4]) assert.equal(w.seiten[j][s] + w.seiten[j][s + 1], 7, 'Gegenseiten ergeben 7');
      assert.ok(Math.abs(p[0]) <= breite / 2 - 0.45 && Math.abs(p[1]) <= 1.6 - 0.45, 'liegt in der Schale');
      for (let k = 0; k < j; k++) assert.ok(Math.hypot(p[0] - ende[k][0], p[1] - ende[k][1]) > 0.95, 'stecken nicht ineinander');
    });
    // Ab der gemeldeten Liegezeit ändert sich keine Zahl mehr.
    for (const b of w.bilder.slice(Math.ceil(w.dauer / 1000 * W.BILDER))) b.forEach((p, j) =>
      assert.equal(w.seiten[j][W.oben(W.drehmatrix(...p.slice(3)))], augen[j]));
  }
  assert.ok(new Set(dauern).size > 8, 'Dauer ist nicht vorhersehbar');
});
