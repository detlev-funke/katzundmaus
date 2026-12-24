'use strict';
// Echter Würfelwurf: wird komplett vorausberechnet (Starrkörperphysik mit cannon.js) und dann
// abgespielt. Die Augenzahl steht vorher fest: Nach der Rechnung wird jeder Würfel so
// beschriftet, dass die gewünschte Zahl oben liegt. Am Ablauf ändert das nichts.
// Einheit ist eine Würfelkante. x nach rechts, y zum Betrachter, z nach oben. Zeiten in ms.
{
  const C = typeof module !== 'undefined' ? require('./bibliothek/cannon.min.js') : globalThis.CANNON;
  const SCHWERE = 22, HZ = 120, BILDER = 60, LAENGSTENS = 4.2;

  // Seiten im Würfel: 0 +x, 1 −x, 2 +y, 3 −y, 4 +z, 5 −z
  const drehmatrix = (x, y, z, w) => [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
  const hoehen = m => [m[6], -m[6], m[7], -m[7], m[8], -m[8]]; // z-Anteil der sechs Seitennormalen
  const oben = m => { const h = hoehen(m); return h.indexOf(Math.max(...h)); };

  function beschriften(seite, augen, rnd) {
    const a = Array(6), gegen = i => i ^ 1;
    a[seite] = augen; a[gegen(seite)] = 7 - augen;
    let paare = [1, 2, 3].filter(p => p !== augen && 7 - p !== augen);
    if (rnd() < 0.5) paare.reverse();
    for (const i of [0, 2, 4]) if (a[i] === undefined) {
      const p = paare.pop(), um = rnd() < 0.5;
      a[i] = um ? p : 7 - p; a[i + 1] = 7 - a[i];
    }
    return a;
  }

  function rechnen(n, breite, tiefe, rnd) {
    const zufall = (a, b) => a + rnd() * (b - a);
    const welt = new C.World();
    welt.gravity.set(0, 0, -SCHWERE);
    welt.solver.iterations = 20;
    const holz = new C.Material('holz'), rand = new C.Material('rand'), bein = new C.Material('bein');
    const kontakt = (a, b, friction, restitution) => welt.addContactMaterial(new C.ContactMaterial(a, b, {
      friction, restitution, contactEquationStiffness: 1e7, contactEquationRelaxation: 4, frictionEquationStiffness: 1e7 }));
    kontakt(holz, bein, 0.3, 0.5);
    kontakt(rand, bein, 0, 0.55); // glatt, damit kein Würfel schräg an der Wand lehnen bleibt
    kontakt(bein, bein, 0.08, 0.4);
    const ebene = (x, y, achse, grad, gruppe = 1) => {
      const b = new C.Body({ mass: 0, material: achse ? rand : holz, collisionFilterGroup: gruppe });
      b.addShape(new C.Plane());
      if (achse) b.quaternion.setFromAxisAngle(achse, grad * Math.PI / 180);
      b.position.set(x, y, 0);
      welt.addBody(b);
    };
    const X = new C.Vec3(1, 0, 0), Y = new C.Vec3(0, 1, 0);
    ebene(0, 0);
    ebene(0, -tiefe / 2, X, -90);
    ebene(0, tiefe / 2, X, 90);
    const seite = rnd() < 0.5 ? 1 : -1; // geworfen wird von links (1) oder rechts (−1)
    ebene(seite * breite / 2, 0, Y, -90 * seite);
    ebene(-seite * breite / 2, 0, Y, 90 * seite, 2); // Wurfseite: gilt für jeden Würfel erst, wenn er drin ist

    const schwung = zufall(13, 18), quer = zufall(-5, 5);
    const w = Array.from({ length: n }, (_, i) => {
      const b = new C.Body({ mass: 1, material: bein, linearDamping: 0.04, angularDamping: 0.06, collisionFilterMask: 1 });
      b.addShape(new C.Box(new C.Vec3(0.5, 0.5, 0.5)));
      // Aus der hohlen Hand: dicht beieinander, leicht versetzt, mit eigenem Drall.
      const reihe = Math.floor(i / 2), spur = n === 1 ? 0 : (i % 2 ? 0.75 : -0.75);
      b.position.set(-seite * (breite / 2 + 1 + reihe * 1.5), spur + zufall(-0.1, 0.1), 1.6 + reihe * 0.5 + zufall(0, 0.5));
      b.quaternion.setFromEuler(zufall(0, 6.28), zufall(0, 6.28), zufall(0, 6.28));
      b.velocity.set(seite * (schwung + zufall(-1.5, 1.5)), quer + zufall(-1.5, 1.5), zufall(-3, 2));
      b.angularVelocity.set(zufall(-9, 9), seite * zufall(6, 20), zufall(-9, 9));
      return b;
    });
    const stoesse = [];
    let schritt = 0;
    w.forEach(b => {
      let zuletzt = -1e9;
      b.addEventListener('collide', e => {
        const kraft = Math.abs(e.contact.getImpactVelocityAlongNormal()), t = schritt / HZ * 1000;
        if (kraft > 1.2 && t - zuletzt > 45) { zuletzt = t; stoesse.push({ t, kraft: Math.min(1, kraft / 14) }); }
      });
      welt.addBody(b);
    });

    const bilder = [];
    let still = 0;
    for (; schritt < LAENGSTENS * HZ; schritt++) {
      if (schritt % (HZ / BILDER) === 0) bilder.push(w.map(b => [b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]));
      welt.step(1 / HZ);
      for (const b of w) if (seite * b.position.x > -breite / 2 + 0.9) b.collisionFilterMask = 3;
      still = w.every(b => b.velocity.norm() < 0.12 && b.angularVelocity.norm() < 0.15) ? still + 1 : 0;
      if (still > HZ * 0.12) break;
    }
    return { bilder, stoesse, ruhig: still > 0 && w.every(b => b.collisionFilterMask === 3) };
  }

  // Ab wann steht das Ergebnis fest? Letztes Bild, in dem noch ein Würfel kippt oder weit rutscht.
  function liegezeit(bilder) {
    const ende = bilder.at(-1);
    for (let i = bilder.length - 1; i >= 0; i--) for (let j = 0; j < ende.length; j++) {
      const p = bilder[i][j], h = Math.max(...hoehen(drehmatrix(...p.slice(3))));
      if (h < 0.993 || Math.hypot(p[0] - ende[j][0], p[1] - ende[j][1]) > 0.2) return (i + 1) / BILDER * 1000;
    }
    return 0;
  }

  const gut = (e, breite, tiefe) => e.ruhig && e.bilder.at(-1).every(p =>
    Math.max(...hoehen(drehmatrix(...p.slice(3)))) > 0.998 && Math.abs(p[2] - 0.5) < 0.06
    && Math.abs(p[0]) < breite / 2 && Math.abs(p[1]) < tiefe / 2);

  // Liefert { bilder, stoesse, dauer, seiten, versuche }. Verkantet oder gestapelt? Neuer Versuch.
  function werfen(augen, breite, tiefe, rnd = Math.random) {
    let e, dauer, versuche = 0;
    do {
      e = rechnen(augen.length, breite, tiefe, rnd);
      dauer = liegezeit(e.bilder);
      versuche++;
    } while (versuche < 12 && !(gut(e, breite, tiefe) && dauer > 1200 && dauer < 3300));
    const seiten = e.bilder.at(-1).map((p, i) => beschriften(oben(drehmatrix(...p.slice(3))), augen[i], rnd));
    return { bilder: e.bilder, stoesse: e.stoesse.sort((a, b) => a.t - b.t), dauer, seiten, versuche, sauber: gut(e, breite, tiefe) };
  }

  const Wurf = { werfen, drehmatrix, oben, hoehen, BILDER };
  globalThis.Wurf = Wurf;
  if (typeof module !== 'undefined') module.exports = Wurf;
}
