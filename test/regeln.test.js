'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../regeln.js');

test('Auslöser werden richtig erkannt', () => {
  assert.equal(R.trifft({ art: 'gerade' }, [3, 5]), true);
  assert.equal(R.trifft({ art: 'gerade' }, [3, 4]), false);
  assert.equal(R.trifft({ art: 'ungerade' }, [3, 4]), true);
  assert.equal(R.trifft({ art: 'pasch' }, [2, 5, 2]), true);
  assert.equal(R.trifft({ art: 'pasch' }, [2, 5, 1]), false);
  assert.equal(R.trifft({ art: 'sechs' }, [6, 1]), true);
  assert.equal(R.trifft({ art: 'sechs' }, [5, 1]), false);
  assert.equal(R.trifft({ art: 'ueber', x: 8 }, [4, 4]), false);
  assert.equal(R.trifft({ art: 'ueber', x: 8 }, [4, 5]), true);
  assert.equal(R.trifft({ art: 'genau', x: 21 }, [6, 6, 6, 3]), true);
});

test('Wahrscheinlichkeiten stimmen', () => {
  assert.equal(R.chance({ art: 'gerade' }, 2), 0.5);
  assert.equal(R.chance({ art: 'pasch' }, 2), 1 / 6);
  assert.equal(R.chance({ art: 'sechs' }, 2), 11 / 36);
  assert.equal(R.chance({ art: 'genau', x: 21 }, 4), 20 / 1296);
});

test('jede wählbare Regel ist möglich, aber nie sicher', () => {
  for (let n = 2; n <= 5; n++) for (const art in R.ARTEN) {
    const [von, bis] = R.ARTEN[art].zahl ? R.grenzen(art, n) : [0, 0];
    for (let x = von; x <= bis; x++) {
      const c = R.chance({ art, x }, n);
      assert.ok(c > 0 && c < 1, `${art} ${x} mit ${n} Würfeln: ${c}`);
    }
  }
});

test('Zufallsregeln wechseln die Art und bleiben spielbar', () => {
  for (let n = 2; n <= 5; n++) {
    let r;
    for (let i = 0; i < 60; i++) {
      const neu = R.zufallsregel(n, r);
      assert.notEqual(neu.art, r?.art);
      const c = R.chance(neu, n);
      assert.ok(c >= 0.13 && c <= 0.72);
      r = neu;
    }
  }
});

test('Abrechnung: schneller entkommt, langsamer oder gar nicht wird gefangen', () => {
  assert.deepEqual(
    R.auswerten(700, [{ id: 0, ms: 650 }, { id: 1, ms: 701 }, { id: 2, ms: null }, { id: 3, ms: 700 }]),
    { entkommen: [0, 3], gefangen: [1, 2] });
});

test('Abrechnung ohne Schlag der Katze fängt niemanden', () => {
  assert.deepEqual(R.auswerten(null, [{ id: 0, ms: 900 }, { id: 1, ms: null }]), { entkommen: [0], gefangen: [] });
});

test('Katzenrolle', () => {
  assert.deepEqual([0, 1, 2, 3].map(r => R.katzeIn('reihum', r, 4)), [1, 2, 3, 0]);
  assert.deepEqual([0, 1, 2, 3].map(r => R.katzeIn('maus', r, 4)), [1, 2, 3, 1]);
  assert.equal(R.katzeIn('katze', 5, 4), 0);
});

test('Computergegner reagieren nie unter der Frühstart-Grenze', () => {
  for (let i = 0; i < 5000; i++) assert.ok(R.reaktion('blitz', 0.85, { art: 'sechs' }, 2) > R.FRUEHSTART);
});

test('Würfel rollen verschieden lang und werden am Ende immer langsamer', () => {
  const kurz = R.rollplan(() => 0), lang = R.rollplan(() => 0.999);
  assert.ok(R.summe(kurz) >= 1700 && R.summe(lang) <= 3000 && R.summe(lang) - R.summe(kurz) >= 800);
  for (const p of [kurz, lang]) for (let i = 1; i < p.length; i++) assert.ok(p[i] >= p[i - 1]);
  assert.deepEqual(kurz.slice(-7), lang.slice(-7));
});
