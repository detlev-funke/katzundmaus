'use strict';
{
  const R = Regeln;
  const $ = id => document.getElementById(id);
  const ruhig = matchMedia('(prefers-reduced-motion:reduce)');

  // tempo: kleiner = schneller. patzer: Vielfaches der Patzerquote.
  const LEUTE = [
    { name: 'Du', fell: '#ffffff', ohr: '#f7a8b8' },
    { name: 'Flitzi', fell: '#8fa3b5', ohr: '#e7b7c0', tempo: 0.9, patzer: 1.8 },
    { name: 'Käthe', fell: '#9a5b34', ohr: '#e8a98c', tempo: 1.08, patzer: 0.4 },
    { name: 'Mampf', fell: '#5b5560', ohr: '#c99aa8', tempo: 1.12, patzer: 1.1 },
    { name: 'Socke', fell: '#f09aa9', ohr: '#fbd5db', tempo: 1, patzer: 1 },
    { name: 'Krümel', fell: '#d9b48a', ohr: '#f2c3b0', tempo: 0.96, patzer: 1.3 },
  ];

  // ---------- Einstellungen ----------
  const FELDER = [
    { id: 'rolle', titel: 'Deine Rolle', wahl: [['reihum', 'Reihum'], ['maus', 'Immer Maus'], ['katze', 'Immer Katze']] },
    { id: 'gegner', titel: 'Gegner', wahl: [1, 2, 3, 4, 5].map(n => [n, n]) },
    { id: 'tempo', titel: 'Tempo der Gegner', wahl: [['ruhig', 'Gemütlich'], ['flink', 'Flink'], ['blitz', 'Blitzschnell']] },
    { id: 'wuerfelzahl', titel: 'Würfel', wahl: [2, 3, 4, 5].map(n => [n, n]) },
    { id: 'laenge', titel: 'Runden', wahl: [1, 2, 3].map(n => [n, n]) },
  ];
  let cfg = { rolle: 'reihum', gegner: 3, tempo: 'ruhig', wuerfelzahl: 2, laenge: 2, art: 'gerade', x: 8, ton: true };
  try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem('katzundmaus') || '{}') }; } catch {}
  const merken = () => { try { localStorage.setItem('katzundmaus', JSON.stringify(cfg)); } catch {} };

  $('felder').innerHTML = FELDER.map(f => `<fieldset><legend>${f.titel}</legend><div class="knoepfe">${
    f.wahl.map(([w, t]) => `<label><input type="radio" name="${f.id}" id="${f.id}-${w}" value="${w}"><span>${t}</span></label>`).join('')
  }</div></fieldset>`).join('');

  const rundenzahl = () => cfg.laenge * (cfg.gegner + 1);

  function wahlZeigen() {
    const mitZahl = R.ARTEN[cfg.art]?.zahl;
    if (mitZahl) {
      const [von, bis] = R.grenzen(cfg.art, cfg.wuerfelzahl);
      cfg.x = Math.min(bis, Math.max(von, cfg.x));
      $('minus').disabled = cfg.x <= von;
      $('plus').disabled = cfg.x >= bis;
    }
    for (const f of FELDER) $(`${f.id}-${cfg[f.id]}`).checked = true;
    for (const n of [1, 2, 3]) $(`laenge-${n}`).nextSibling.textContent = n * (cfg.gegner + 1);
    $('art').value = cfg.art;
    $('zahlfeld').hidden = !mitZahl;
    $('zahl').textContent = cfg.x;
    if (cfg.art === 'zufall') $('chance').textContent = 'Vor jeder Runde wird ein neuer Auslöser gelost.';
    else {
      const p = R.chance(cfg, cfg.wuerfelzahl);
      const alle = Math.round(1 / p);
      $('chance').textContent = alle < 3 ? `Kommt bei ${Math.round(p * 100)} % der Würfe.`
        : `Kommt etwa bei jedem ${alle}. Wurf.${alle > 12 ? ' Da braucht ihr Geduld!' : ''}`;
    }
    $('ton').textContent = cfg.ton ? 'Ton an' : 'Ton aus';
    $('ton').setAttribute('aria-pressed', cfg.ton);
    merken();
  }

  $('wahl').addEventListener('change', e => {
    const { name, id, value } = e.target;
    if (id === 'art') cfg.art = value;
    else cfg[name] = isNaN(value) ? value : +value;
    wahlZeigen(); vorschau();
  });
  $('wahl').addEventListener('submit', e => e.preventDefault());
  $('minus').onclick = () => { cfg.x--; wahlZeigen(); vorschau(); };
  $('plus').onclick = () => { cfg.x++; wahlZeigen(); vorschau(); };
  $('ton').onclick = () => { cfg.ton = !cfg.ton; wahlZeigen(); };

  // ---------- Ton ----------
  let audio;
  function klang(art) {
    if (!cfg.ton || audio?.state !== 'running') return;
    const jetzt = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    const [typ, von, bis, dauer, laut] = {
      klack: ['square', 900 + Math.random() * 700, 300, 0.03, 0.05],
      wumms: ['sine', 170, 45, 0.22, 0.7],
      piep: ['triangle', 1300, 2100, 0.09, 0.14],
      patzer: ['sawtooth', 240, 110, 0.3, 0.1],
    }[art];
    o.type = typ;
    o.frequency.setValueAtTime(von, jetzt);
    o.frequency.exponentialRampToValueAtTime(bis, jetzt + dauer);
    g.gain.setValueAtTime(laut, jetzt);
    g.gain.exponentialRampToValueAtTime(0.001, jetzt + dauer);
    o.connect(g).connect(audio.destination);
    o.start(jetzt); o.stop(jetzt + dauer);
  }

  // ---------- Tisch zeichnen ----------
  const winkel = (i, n) => 360 * i / n; // 0 = unten, dort sitzt der Mensch
  const mausForm = p => `
    <ellipse cx="3" cy="5" rx="17" ry="25" fill="#000" opacity=".18"/>
    <g stroke="#2b1216" stroke-width="2.5">
      <path d="M0-27C9-20 17-5 17 8c0 10-8 16-17 16S-17 18-17 8C-17-5-9-20 0-27Z" fill="${p.fell}"/>
      <circle cx="-13" cy="-8" r="8" fill="${p.ohr}"/><circle cx="13" cy="-8" r="8" fill="${p.ohr}"/>
    </g>
    <path d="M8-13C14-3 15 8 11 17 20 10 16-4 8-13Z" fill="#000" opacity=".14"/>
    <g fill="#2b1216"><circle cx="-5" cy="-14" r="2.4"/><circle cx="5" cy="-14" r="2.4"/></g>
    <circle cy="-27" r="3.6" fill="#e8476a"/>`;
  // Der Arm des Menschen endet an seinem Schild, die Arme der anderen reichen bis zum Tischrand.
  const becherForm = mensch => `
    <path d="M0 40V${mensch ? 112 : 330}" stroke="#2b1216" stroke-width="47"/><path d="M0 40V${mensch ? 112 : 330}" stroke="#f08a35" stroke-width="42"/>
    ${mensch ? '' : '<path d="M-21 104h42M-21 124h42M-21 144h42" stroke="#c9621a" stroke-width="7"/>'}
    <circle class="schatten" cx="7" cy="9" r="66" fill="#000" opacity=".25"/>
    <circle r="66" fill="#0d3a63"/><circle r="61" fill="url(#blech)"/>
    <circle r="46" fill="none" stroke="#0d3a63" stroke-width="4"/>
    <path d="M-50-24A55 55 0 0 1-14-53" fill="none" stroke="#bfe2ff" stroke-width="6" stroke-linecap="round"/>
    <g fill="#f08a35" stroke="#2b1216" stroke-width="2.5"><ellipse cx="-21" cy="57" rx="11" ry="16"/><ellipse cx="21" cy="57" rx="11" ry="16"/><ellipse cx="0" cy="53" rx="12" ry="17"/></g>
    <g id="fangzahl"></g>`;

  let sitz = [];
  function tischDecken(anzahl, katze, punkte) {
    sitz = Array.from({ length: anzahl }, (_, i) => winkel(i, anzahl));
    const m = sitz.map((_, i) => i).filter(i => i !== katze);
    $('tisch').classList.add('sofort');
    $('seile').innerHTML = m.map(i => `<g class="seil" id="seil${i}"><path d="M0 22C14 60-14 100 0 135V330" fill="none" stroke="#7a3d12" stroke-width="6"/><path d="M0 22C14 60-14 100 0 135V330" fill="none" stroke="#fff3cf" stroke-width="3" stroke-dasharray="6 3"/></g>`).join('');
    $('maeuse').innerHTML = m.map(i => `<g class="maus" id="maus${i}">${mausForm(LEUTE[i])}</g>`).join('');
    $('becherlage').innerHTML = `<g class="becher" id="becher">${becherForm(katze === 0)}</g>`;
    griffZeichnen(katze === 0);
    m.forEach(i => mausStellen(i, 0));
    becherStellen(katze, false);
    schilder(katze, punkte);
    $('tisch').getBoundingClientRect(); // Startlage übernehmen, bevor Übergänge wieder gelten
    $('tisch').classList.remove('sofort');
  }
  function mausStellen(i, zug) {
    const t = `translate(220px,220px) rotate(${-sitz[i]}deg) translate(0px,${37 + zug}px)`;
    $(`maus${i}`).style.transform = $(`seil${i}`).style.transform = t;
    if (i === 0) $('griffteil').style.transform = `translate(220px,${GRIFF + Math.min(zug, 24)}px)`;
  }
  function becherStellen(katze, unten) {
    $('becher').style.transform = `translate(220px,220px) rotate(${-sitz[katze]}deg) translate(0px,${unten ? 0 : 126}px) scale(${unten ? 1.06 : 0.9})`;
    if (katze === 0) $('griffteil').style.transform = `translate(220px,${GRIFF - (unten ? 126 : 0)}px)`;
  }
  // Das Namensschild ist der Griff. Das eigene liegt groß vorne am Tisch, zeigt mit Pfeilen
  // die Richtung und bewegt sich beim Ziehen oder Schieben mit.
  const GRIFF = 444;
  function griffZeichnen(katze) {
    $('griff').innerHTML = `<g id="griffteil" class="${katze ? 'schubgriff' : 'zuggriff'}"></g>
      <rect x="110" y="${katze ? 290 : 404}" width="220" height="${katze ? 204 : 90}" fill="transparent"/>`;
  }
  // Pfoten am Schild: hält fest. Blass: hält noch nicht.
  function schild(i, katze, punkte) {
    const ich = i === 0, k = i === katze, fest = punkte && haelt(i);
    const b = ich ? 88 : 50, h = ich ? 25 : 16, stand = punkte ? String(punkte[i]).replace('-', '−') : '';
    const pfeil = x => `<path d="M${x - 9} -8 ${x} 1 ${x + 9} -8M${x - 9} 3 ${x} 12 ${x + 9} 3"/>`;
    return `${k ? `<g fill="#f08a35" stroke="#2b1216" stroke-width="2.5" stroke-linejoin="round"><path d="M${3 - b} ${12 - h}L${7 - b} ${-19 - h}L${34 - b} ${2 - h}Z"/><path d="M${b - 3} ${12 - h}L${b - 7} ${-19 - h}L${b - 34} ${2 - h}Z"/></g>` : ''}
      <use href="#holz${ich ? 'gross' : 'klein'}"/>
      ${ich ? `<g class="pfeile" fill="none" stroke="#6b3d17" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"${k ? ' transform="scale(1 -1)"' : ''}>${pfeil(-62)}${pfeil(62)}</g>` : ''}
      <g fill="#3d200c"${ich ? ' class="gross"' : ''}><text x="${!punkte ? 0 : ich ? -15 : -9}" y="${ich ? 7.5 : 5.5}">${LEUTE[i].name}</text><text x="${ich ? 23 : 33}" y="${ich ? 7.5 : 5.5}">${stand}</text></g>
      ${fest ? `<g fill="${k ? '#f08a35' : LEUTE[i].fell}" stroke="#2b1216" stroke-width="2.5">${[-1, 1].map(v => `<ellipse cx="${v * (b - (ich ? 26 : 16))}" cy="${h - 1}" rx="${ich ? 13 : 9}" ry="${ich ? 9 : 7}"/>`).join('')}</g>` : ''}`;
  }
  function schilder(katze, punkte) {
    const seil = katze ? '<path d="M0-52V-20" stroke="#7a3d12" stroke-width="6"/><path d="M0-52V-20" stroke="#fff3cf" stroke-width="3" stroke-dasharray="6 3"/>' : '';
    $('griffteil').innerHTML = seil + schild(0, katze, punkte);
    $('schilder').innerHTML = sitz.map((w, i) => {
      if (i === 0) return '';
      const r = w * Math.PI / 180;
      const x = Math.min(384, Math.max(56, 220 + Math.sin(r) * 197)), y = Math.max(36, 220 + Math.cos(r) * 197);
      return `<g transform="translate(${x} ${y})"${punkte && !haelt(i) ? ' opacity=".6"' : ''}>${schild(i, katze, punkte)}</g>`;
    }).join('');
  }

  const PUNKTE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  // Lage der sechs Seiten am Würfel und die Drehung, die eine Seite nach vorne holt.
  const SEITE = { 1: '', 2: 'rotateY(90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)', 5: 'rotateY(-90deg)', 6: 'rotateY(180deg)' };
  const NACHVORN = { ...SEITE, 0: '', 2: SEITE[5], 5: SEITE[2], 3: SEITE[4], 4: SEITE[3] };
  const kante = n => n > 4 ? 46 : n > 3 ? 50 : 56;

  function wuerfelBauen(augen) {
    const k = kante(augen.length);
    $('wuerfel').style.setProperty('--k', `${k}px`);
    $('wuerfel').innerHTML = augen.map(a => `<div class="w"><i></i><div class="kubus${a ? '' : ' leer'}">${
      Object.keys(SEITE).map(f => `<svg viewBox="0 0 56 56" style="transform:${SEITE[f]} translateZ(${k / 2}px)">
        <rect width="56" height="56" rx="9" fill="#d8c8b4"/><rect x="2" y="2" width="52" height="52" rx="10" fill="#fff"/>
        ${PUNKTE[f].map(p => `<circle cx="${14 + p % 3 * 14}" cy="${14 + (p / 3 | 0) * 14}" r="5.4" fill="#2b1216"/>`).join('')}</svg>`).join('')
    }</div></div>`).join('');
    return [...$('wuerfel').children].map(w => ({ w, schatten: w.firstChild, kubus: w.lastChild }));
  }
  function wuerfelZeigen(augen) {
    const k = kante(augen.length);
    wuerfelBauen(augen).forEach(({ kubus }, i) => { kubus.style.transform = `translateZ(${-k / 2}px) ${NACHVORN[augen[i]]}`; });
    $('wuerfel').setAttribute('aria-label', augen[0] ? `Gewürfelt: ${augen.join(', ')}` : 'Würfel');
  }

  const wuerfelLeeren = () => { $('wuerfel').style.opacity = ''; wuerfelZeigen(Array(s.cfg.wuerfelzahl).fill(0)); };

  // Ein Wurf: Die Würfel fliegen von der Seite herein, rollen schräg durch die Schale, prallen an
  // den Wänden ab und bleiben kurz nacheinander liegen. Liefert eine Funktion, die das Bild zum
  // Zeitpunkt t (ms) zeichnet und zählt, wie oft bis dahin ein Würfel aufgeschlagen ist.
  function wuerfelRollen(augen, plan) {
    const n = augen.length, k = kante(n), teile = wuerfelBauen(augen), dauer = R.summe(plan), feld = $('wuerfel');
    feld.setAttribute('aria-label', 'Die Würfel rollen');
    const zufall = (a, b) => a + Math.random() * (b - a), K = plan.length;
    const breit = feld.clientWidth;
    const platzX = Math.max(14, (breit - n * k - (n - 1) * 12) / 2 - 8), platzY = (feld.clientHeight - k * 1.3) / 2 - 7;
    const schraeg = zufall(9, 23), bogen = schraeg * Math.PI / 180;
    const schritt = Math.min(k * 0.9, 1.7 * platzX / Math.cos(bogen), 1.7 * platzY / Math.sin(bogen));

    // Der gemeinsame Weg, vom Ziel aus rückwärts geplant. r: nach rechts oder links, q: Seite der Schräge.
    let r = Math.random() < 0.5 ? 1 : -1, q = Math.random() < 0.5 ? 1 : -1;
    const ende = r, px = Array(K + 1).fill(0), py = Array(K + 1).fill(0), kipp = [], gier = [];
    for (let i = K - 1; i >= 0; i--) {
      if (Math.abs(px[i + 1] - r * schritt * Math.cos(bogen)) > platzX) { r = -r; q = -q; } // Seitenwand
      if (Math.abs(py[i + 1] - r * q * schritt * Math.sin(bogen)) > platzY) q = -q;           // Wand oben/unten
      px[i] = px[i + 1] - r * schritt * Math.cos(bogen);
      py[i] = py[i + 1] - r * q * schritt * Math.sin(bogen);
      kipp[i] = r; gier[i] = q * schraeg;
    }
    const lagen = augen.map(a => {
      const l = Array(K).fill(NACHVORN[a]);
      for (let i = K - 2; i >= 0; i--) l[i] = `rotateY(${-90 * kipp[i + 1]}deg) ${l[i + 1]}`;
      return l;
    });
    // Wer vorne rollt, liegt zuerst. So stoßen die Würfel beim Ausrollen nicht ineinander.
    const abstand = n > 1 ? Math.min(70, 160 / (n - 1)) : 0;
    const eigen = augen.map((_, j) => ({
      voraus: abstand * (ende > 0 ? j : n - 1 - j), y: zufall(-7, 7), dreh: zufall(-5, 5), wirbel: zufall(-150, 150), sprung: zufall(0.7, 1.3),
    }));

    return t => {
      let aufschlaege = 0;
      teile.forEach(({ w, schatten, kubus }, j) => {
        const e = eigen[j], tj = Math.min(dauer, t + e.voraus);
        let i = 0, start = 0;
        while (i < K - 1 && tj >= start + plan[i]) start += plan[i++];
        aufschlaege += tj >= dauer ? K : i;
        const u = Math.min(1, (tj - start) / plan[i]);
        const kippt = u ** (1 + 0.9 * plan[i] / 400); // langsam über die Kante, dann fällt er
        const rest = 1 - tj / dauer, flug = Math.max(0, 1 - tj / 420) ** 1.6;
        const x = px[i] + (px[i + 1] - px[i]) * kippt - kipp[0] * flug * (breit / 2 + k * (2 + n / 2));
        const y = py[i] + (py[i + 1] - py[i]) * kippt + e.y;
        const g0 = gier[Math.max(0, i - 1)], g = g0 + (gier[i] - g0) * Math.min(1, u * 2.5);
        const hoehe = Math.sin(Math.PI * kippt) * (2 + 20 * rest) * e.sprung + 45 * flug;
        w.style.transform = `translate(${x}px,${y}px)`;
        schatten.style.transform = `translate(${hoehe * 0.6}px,${hoehe * 0.7}px) rotate(${g + e.dreh + e.wirbel * rest ** 3}deg)`;
        kubus.style.transform = `translateY(${-hoehe * 0.5}px) translateZ(${hoehe - k / 2}px) rotateZ(${g + e.dreh + e.wirbel * rest ** 3}deg) rotateY(${-90 * kipp[i] * (1 - kippt)}deg) ${lagen[j][i]}`;
      });
      return aufschlaege;
    };
  }

  // ---------- Spielablauf ----------
  // Phasen: aus → bereit (warten auf alle Griffe) → gleich → rollt → offen → (schluss) → fertig.
  // Nach einem Fehlwurf geht es über pause zurück zu bereit.
  let griff = null;            // Griff des Menschen: { zeiger, y } oder { taste: true }
  const greifen = new Set();   // Computergegner, die gerade festhalten
  const haelt = i => i === 0 ? !!griff : greifen.has(i);
  let s = null, phase = 'aus', wurf = null, letzteRegel = null;
  const uhren = new Set();
  const spaeter = (fn, ms) => { const u = setTimeout(() => { uhren.delete(u); fn(); }, ms); uhren.add(u); };
  const stopp = () => { uhren.forEach(clearTimeout); uhren.clear(); };

  const melde = t => { $('meldung').textContent = t; };
  const hinweis = t => { $('los').textContent = t; };
  const liste = ids => {
    const n = ids.map(i => i ? LEUTE[i].name : 'dich');
    return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`;
  };

  function vorschau() {
    tischDecken(cfg.gegner + 1, R.katzeIn(cfg.rolle, 0, cfg.gegner + 1), null);
    wuerfelZeigen([5, 3, 6, 2, 4].slice(0, cfg.wuerfelzahl));
    $('regel').textContent = cfg.art === 'zufall' ? 'Jede Runde anders' : R.name(cfg);
    melde(cfg.rolle === 'katze' ? 'Fang die Mäuse, bevor sie weg sind.' : 'Zieh deine Maus weg, bevor der Becher fällt.');
    hinweis('Halte zum Start dein Schild fest');
    $('hilfe').textContent = '';
  }

  function ansicht(laeuft) {
    document.body.classList.toggle('spielt', laeuft);
    document.body.classList.toggle('gehalten', !!griff);
    $('ende').hidden = !laeuft;
    $('wahl').hidden = laeuft;
    $('stand').hidden = !s;
  }

  function starten() {
    const n = cfg.gegner + 1;
    const leer = () => Array(n).fill(0);
    s = { cfg: { ...cfg }, n, runden: rundenzahl(), runde: 0, punkte: leer(), gefangen: leer(), gerettet: leer(), patzer: leer(), best: null };
    letzteRegel = null;
    ansicht(true);
    scrollTo({ top: 0 });
    rundeBeginnen();
  }

  function rundeBeginnen() {
    greifen.clear();
    const vorher = s.katze;
    s.katze = R.katzeIn(s.cfg.rolle, s.runde, s.n);
    // Neue Rolle heißt anderer Griff und andere Richtung: bewusst neu zugreifen.
    const wechsel = griff && vorher !== undefined && (vorher === 0) !== (s.katze === 0);
    if (wechsel) griff = null;
    // Wer einfach weiter festhält, bekommt trotzdem Zeit, Rolle und Auslöser zu lesen.
    s.ab = performance.now() + (s.cfg.art === 'zufall' ? 2800 : 1800);
    s.regel = s.cfg.art === 'zufall' ? R.zufallsregel(s.cfg.wuerfelzahl, letzteRegel) : { art: s.cfg.art, x: s.cfg.x };
    letzteRegel = s.regel;
    $('regel').textContent = R.name(s.regel);
    tischDecken(s.n, s.katze, s.punkte);
    wuerfelLeeren();
    standZeigen();
    const ich = s.katze === 0;
    melde(`Runde ${s.runde + 1} von ${s.runden}. ${ich ? 'Du bist die Katze!' : `${LEUTE[s.katze].name} ist die Katze, du bist eine Maus.`}${wechsel ? ' Greif neu zu!' : ''}`);
    $('hilfe').textContent = ich ? 'Halte dein Namensschild fest und schieb es nach vorne. Tastatur: Leertaste halten, dann Pfeil hoch.'
      : 'Halte dein Namensschild fest und zieh es nach hinten. Tastatur: Leertaste halten, dann Pfeil runter.';
    bereitmachen();
  }

  // Alle greifen zu. Gewürfelt wird erst, wenn wirklich jeder festhält.
  function bereitmachen() {
    phase = 'bereit';
    tischDecken(s.n, s.katze, s.punkte);
    for (let i = 1; i < s.n; i++) if (!greifen.has(i)) spaeter(() => { greifen.add(i); griffePruefen(); }, 350 + Math.random() * 900);
    griffePruefen();
  }
  function griffePruefen() {
    if (!s || phase === 'aus') return;
    document.body.classList.toggle('gehalten', !!griff);
    schilder(s.katze, s.punkte);
    if (phase !== 'bereit') return;
    if (!griff) return hinweis('Halte dein Schild fest');
    if (greifen.size < s.n - 1) return hinweis('Warten auf die anderen');
    phase = 'gleich';
    hinweis('Alle halten fest!');
    spaeter(rollen, Math.max(700 + Math.random() * 500, s.ab - performance.now()));
  }
  function loslassen() {
    if (!griff) return;
    griff = null;
    // Vor dem Ergebnis losgelassen: Der Wurf wird abgebrochen. Liegen die Würfel schon, läuft er weiter.
    if (s && (phase === 'gleich' || (phase === 'rollt' && !wurf.raus.has(0)))) {
      stopp();
      if (phase === 'rollt') { wuerfelLeeren(); melde('Losgelassen! Es wird neu gewürfelt, sobald alle halten.'); }
      return bereitmachen();
    }
    if (phase === 'offen' && amZug()) mausStellen(0, 0);
    griffePruefen();
  }

  function rollen() {
    phase = 'rollt';
    const n = s.cfg.wuerfelzahl;
    wurf = { augen: R.wuerfeln(n), raus: new Set(), zeiten: {}, katzeMs: null };
    tischDecken(s.n, s.katze, s.punkte);
    if (griff) griff.anker = griff.y;
    hinweis('Augen auf die Würfel!');
    melde('');
    const w = wurf, plan = R.rollplan(), dauer = R.summe(plan), t0 = performance.now();
    let zeichne;
    if (ruhig.matches) { // Ohne Bewegung: leere Würfel werden bis zum Ergebnis immer deutlicher.
      wuerfelZeigen(Array(n).fill(0));
      $('wuerfel').setAttribute('aria-label', 'Die Würfel rollen');
      zeichne = t => { $('wuerfel').style.opacity = Math.min(1, 0.15 + 0.85 * t / dauer); return 0; };
    } else zeichne = wuerfelRollen(wurf.augen, plan);
    let kippen = 0;
    const bild = () => {
      if (phase !== 'rollt' || wurf !== w) return; // abgebrochen
      const t = performance.now() - t0;
      if (t >= dauer) {
        if (ruhig.matches) wuerfelZeigen(w.augen); else zeichne(dauer); // bleiben liegen, wie sie gefallen sind
        return liegt();
      }
      const i = zeichne(t);
      if (i !== kippen) { kippen = i; klang('klack'); }
      requestAnimationFrame(bild);
    };
    bild();
  }

  function liegt() {
    phase = 'offen';
    $('wuerfel').style.opacity = '';
    $('wuerfel').setAttribute('aria-label', `Gewürfelt: ${wurf.augen.join(', ')}`);
    klang('klack');
    wurf.t0 = performance.now();
    wurf.gilt = R.trifft(s.regel, wurf.augen);
    const { tempo, wuerfelzahl: n } = s.cfg;
    const zeit = i => R.reaktion(tempo, LEUTE[i].tempo, s.regel, n);
    const gegner = Array.from({ length: s.n - 1 }, (_, i) => i + 1);

    if (wurf.gilt) {
      let letzte = 0;
      for (const i of gegner) {
        const ms = zeit(i);
        if (i === s.katze) spaeter(() => schlag(ms), ms);
        else {
          wurf.zeiten[i] = ms;
          letzte = Math.max(letzte, ms);
          spaeter(() => ziehen(i), ms);
        }
      }
      // Verschläft die menschliche Katze, ist nach der letzten Maus Schluss.
      if (s.katze === 0) spaeter(abrechnen, letzte + 900);
    } else {
      let schluss = 1500 + (n - 2) * 150;
      for (const i of gegner) if (Math.random() < R.TEMPO[tempo].patzer * LEUTE[i].patzer) {
        const ms = zeit(i);
        schluss = Math.max(schluss, ms + 700);
        spaeter(() => patzer(i), ms);
      }
      spaeter(() => {
        phase = 'pause';
        if (!$('meldung').textContent) melde(`${grund()}. Alle bleiben sitzen.`);
        spaeter(bereitmachen, 900);
      }, schluss);
    }
  }

  const grund = () => {
    const { art } = s.regel, gilt = R.trifft(s.regel, wurf.augen);
    return art === 'pasch' ? (gilt ? 'Pasch' : 'Kein Pasch') : art === 'sechs' ? (gilt ? 'Eine 6 ist dabei' : 'Keine 6') : `Summe ${R.summe(wurf.augen)}`;
  };

  function ziehen(i) { mausStellen(i, 78); klang('piep'); }

  function patzer(i, geraten) {
    s.punkte[i]--; s.patzer[i]++;
    const du = i === 0, wer = du ? 'Du' : LEUTE[i].name;
    const warum = geraten ? 'zu früh' : grund();
    klang('patzer');
    if (i === s.katze) {
      stopp();
      if (phase === 'rollt') wuerfelLeeren();
      phase = 'pause';
      becherSchlag();
      melde(`${wer} ${du ? 'hast' : 'hat'} als Katze gezuckt (${warum}): 1 Minuspunkt.`);
      spaeter(bereitmachen, 2300);
    } else {
      wurf.raus.add(i);
      greifen.delete(i);
      ziehen(i);
      melde(`${wer} ${du ? 'hast' : 'hat'} falsch gezogen (${warum}): 1 Minuspunkt.`);
    }
    schilder(s.katze, s.punkte);
    standZeigen();
  }

  function becherSchlag() {
    becherStellen(s.katze, true);
    klang('wumms');
    $('tisch').classList.remove('wumms');
    $('tisch').getBoundingClientRect();
    $('tisch').classList.add('wumms');
    try { navigator.vibrate?.(40); } catch {}
  }

  function schlag(ms) {
    stopp();
    wurf.katzeMs = ms;
    phase = 'schluss';
    becherSchlag();
    // Kurz warten: Eine Berührung von vor dem Schlag kann noch unterwegs sein.
    spaeter(abrechnen, 60);
  }

  function abrechnen() {
    stopp();
    phase = 'fertig';
    const maeuse = sitz.map((_, i) => i).filter(i => i !== s.katze && !wurf.raus.has(i)).map(id => ({ id, ms: wurf.zeiten[id] ?? null }));
    const { entkommen, gefangen } = R.auswerten(wurf.katzeMs, maeuse);
    for (const i of entkommen) { s.punkte[i]++; s.gerettet[i]++; mausStellen(i, 78); }
    s.punkte[s.katze] += gefangen.length;
    s.gefangen[s.katze] += gefangen.length;
    if (wurf.katzeMs !== null) $('fangzahl').innerHTML = `<text y="13" fill="#fff" transform="rotate(${sitz[s.katze]})" style="font-size:38px">${gefangen.length}</text>`;

    const ich = s.katze === 0 ? wurf.katzeMs : wurf.zeiten[0] ?? null;
    if (ich !== null && (s.best === null || ich < s.best)) s.best = ich;

    let t = `${grund()}! `;
    if (s.katze === 0) {
      t += wurf.katzeMs === null ? 'Du hast nicht zugeschlagen, die Mäuse sind weg.'
        : gefangen.length ? `Nach ${Math.round(ich)} ms hast du ${liste(gefangen)} gefangen.`
        : `Nach ${Math.round(ich)} ms war keine Maus mehr da.`;
    } else {
      const k = LEUTE[s.katze].name;
      if (entkommen.includes(0)) {
        t += `Gerettet, ${Math.round(wurf.katzeMs - ich)} ms vor dem Becher.`;
        if (gefangen.length) t += ` ${k} fängt ${liste(gefangen)}.`;
      } else t += gefangen.length ? `${k} fängt ${liste(gefangen)}.` : `${k} fängt niemanden.`;
    }
    melde(t);
    wurf.erwischt = gefangen.includes(0);
    schilder(s.katze, s.punkte);
    s.runde++;
    standZeigen();
    const letzte = s.runde >= s.runden;
    hinweis(letzte ? 'Gleich kommt das Ergebnis' : 'Gleich geht’s weiter');
    spaeter(letzte ? ergebnis : rundeBeginnen, 2800);
  }

  function ergebnis() {
    phase = 'aus';
    griff = null;
    const max = Math.max(...s.punkte), sieger = s.punkte.map((p, i) => p === max ? i : -1).filter(i => i >= 0);
    const p = `${String(max).replace('-', '−')} ${Math.abs(max) === 1 ? 'Punkt' : 'Punkten'}`;
    ansicht(false);
    if (sieger[0] !== 0) melde(`${sieger.map(i => LEUTE[i].name).join(' und ')} ${sieger.length > 1 ? 'gewinnen' : 'gewinnt'} mit ${p}.`);
    else melde(sieger.length > 1 ? `Gleichstand! Du teilst dir den Sieg mit ${liste(sieger.slice(1))} (${p}).` : `Du gewinnst mit ${p}!`);
    $('hilfe').textContent = '';
    // Tisch schon für die erste Runde des nächsten Spiels decken, damit der Griff zur Rolle passt.
    tischDecken(s.n, R.katzeIn(s.cfg.rolle, 0, s.n), s.punkte);
    hinweis('Noch mal? Halte dein Schild fest');
  }

  function standZeigen() {
    const z = v => String(v).replace('-', '−');
    $('zeilen').innerHTML = s.punkte.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p || a.i - b.i)
      .map(({ p, i }) => `<tr><td>${LEUTE[i].name}</td><td>${z(p)}</td><td>${s.gefangen[i]}</td><td>${s.gerettet[i]}</td><td>${s.patzer[i]}</td></tr>`).join('');
    $('bestzeit').textContent = s.best === null ? '' : `Deine schnellste Reaktion: ${Math.round(s.best)} ms`;
  }

  // ---------- Eingabe ----------
  // t ist der Zeitstempel des Ereignisses selbst, nicht der seiner Verarbeitung.
  function handeln(t) {
    if (!s) return;
    const katze = s.katze === 0;
    if (phase === 'rollt') {
      if (!wurf.raus.has(0)) patzer(0, true);
    } else if (phase === 'offen') {
      if (wurf.raus.has(0) || wurf.zeiten[0] !== undefined) return;
      const ms = t - wurf.t0;
      if (ms < R.FRUEHSTART) patzer(0, true);
      else if (!wurf.gilt) patzer(0);
      else if (katze) schlag(ms);
      else { wurf.zeiten[0] = ms; ziehen(0); }
    } else if ((phase === 'schluss' || phase === 'fertig') && !katze && !wurf.raus.has(0) && wurf.zeiten[0] === undefined) {
      const ms = t - wurf.t0;
      wurf.zeiten[0] = ms;
      const zuSpaet = ms - wurf.katzeMs;
      if (phase === 'fertig' && wurf.erwischt && zuSpaet < 1500) $('meldung').textContent += ` Du warst ${Math.max(1, Math.round(zuSpaet))} ms zu langsam.`;
    }
  }

  // Mäuse ziehen nach hinten (unten), die Katze schiebt nach vorne (oben).
  // Beide müssen gleich weit kommen, damit niemand einen Vorteil hat.
  const WEG = 14;
  const amZug = () => s && s.katze !== 0 && (phase === 'rollt' || phase === 'offen') && !wurf.raus.has(0) && wurf.zeiten[0] === undefined;

  $('tisch').addEventListener('pointerdown', e => {
    if (griff || !e.isPrimary || !e.target.closest('#griff')) return;
    e.preventDefault();
    $('tisch').setPointerCapture(e.pointerId);
    zugreifen({ zeiger: e.pointerId, y: e.clientY, anker: e.clientY });
  });
  // Auf dem Schild darf ein Finger nie die Seite scrollen, auch nicht vor dem Spielstart.
  $('tisch').addEventListener('touchstart', e => { if (e.target.closest('#griff')) e.preventDefault(); }, { passive: false });
  $('tisch').addEventListener('pointermove', e => {
    if (!s || griff?.zeiger !== e.pointerId) return;
    griff.y = e.clientY;
    if (griff.fertig === wurf || !wurf) return;
    const vor = s.katze === 0 ? -1 : 1;
    // Ausholen in die Gegenrichtung ist erlaubt, der Weg zählt dann von dort.
    if ((griff.y - griff.anker) * vor < 0) griff.anker = griff.y;
    const weit = (griff.y - griff.anker) * vor;
    if (weit >= WEG && phase !== 'bereit' && phase !== 'gleich') { griff.fertig = wurf; handeln(e.timeStamp); }
    else if (amZug()) mausStellen(0, weit / 3);
  });
  for (const art of ['pointerup', 'pointercancel', 'lostpointercapture'])
    $('tisch').addEventListener(art, e => { if (griff?.zeiger === e.pointerId) loslassen(); });

  // Zugreifen ist alles: Es startet das Spiel und jede Runde.
  function zugreifen(neu) {
    griff = neu;
    if (phase === 'aus') starten(); else griffePruefen();
  }
  // Browser erlauben Ton erst nach einer Eingabe, bei Touch sogar erst nach dem Loslassen.
  for (const art of ['pointerdown', 'pointerup', 'keydown']) addEventListener(art, () => {
    if (cfg.ton) try { audio ??= new AudioContext(); if (audio.state !== 'running') audio.resume().catch(() => {}); } catch {}
  });
  $('ende').onclick = () => { stopp(); s = null; griff = null; phase = 'aus'; ansicht(false); vorschau(); };

  // Tastatur: Leertaste hält den Griff, die Pfeiltaste in der eigenen Richtung zieht oder schiebt.
  addEventListener('keydown', e => {
    if (e.code === 'Space' && e.repeat && s) e.preventDefault(); // Spielende bei gehaltener Taste: nicht scrollen
    if (e.target.closest('button,select')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;
      if (!griff) zugreifen({ taste: true });
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      if (!griff) return;
      e.preventDefault();
      if (!e.repeat && (e.code === 'ArrowUp') === (s.katze === 0)) handeln(e.timeStamp);
    }
  });
  addEventListener('keyup', e => {
    if (e.code !== 'Space' || e.target.closest('button,select')) return;
    e.preventDefault();
    if (griff?.taste) loslassen();
  });
  addEventListener('blur', () => { if (griff?.taste) loslassen(); });

  // Tab gewechselt: laufenden Wurf verwerfen und warten, bis alle wieder halten.
  function anhalten() {
    griff = null;
    if (!s || phase === 'aus' || phase === 'fertig') return;
    stopp();
    wuerfelLeeren();
    melde('Pause. Der Wurf zählt nicht. Es geht weiter, sobald du wieder hältst.');
    bereitmachen();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) anhalten(); });

  // Als Artefakt: Spielstand über eine neue Version der Seite retten.
  const hot = window.claude?.hot;
  const start = d => {
    if (d?.s) {
      s = d.s;
      ansicht(true);
      standZeigen();
      if (s.runde < s.runden) {
        s.katze = undefined;
        rundeBeginnen();
      } else { tischDecken(s.n, s.katze, s.punkte); ergebnis(); }
    }
    wahlZeigen();
    if (!s) vorschau();
  };
  hot?.snapshot?.(() => ({ s: phase === 'aus' ? null : s }));
  hot?.ready ? hot.ready(start) : start(hot?.data);
}
