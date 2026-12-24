'use strict';
{
  const R = Regeln;
  const $ = id => document.getElementById(id);
  const ruhig = matchMedia('(prefers-reduced-motion:reduce)');

  // tempo: kleiner = schneller. patzer: Vielfaches der Patzerquote.
  const LEUTE = [
    { name: 'Du', fell: '#ffffff', ohr: '#f7a8b8' },
    { name: 'Flitzi', fell: '#a9bccb', ohr: '#e7b7c0', tempo: 0.9, patzer: 1.8 },
    { name: 'Käthe', fell: '#cf8a56', ohr: '#e8a98c', tempo: 1.08, patzer: 0.4 },
    { name: 'Mampf', fell: '#8f8996', ohr: '#c99aa8', tempo: 1.12, patzer: 1.1 },
    { name: 'Socke', fell: '#eeb0b8', ohr: '#fbd5db', tempo: 1, patzer: 1 },
    { name: 'Krümel', fell: '#ecd5ae', ohr: '#f2c3b0', tempo: 0.96, patzer: 1.3 },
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
  function klang(art, kraft = 1) {
    if (!cfg.ton || audio?.state !== 'running') return;
    const jetzt = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    const [typ, von, bis, dauer, laut] = {
      klack: ['triangle', 700 + Math.random() * 500, 240, 0.045, 0.03 + 0.22 * kraft],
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
  // Schild und Becher sind durch den Arm verbunden: Abstand des Schilds zur Mitte und Schubweg.
  const RAND = i => i === 0 ? 224 : 196;
  const SCHUB = i => i === 0 ? 112 : 84;
  const becherForm = katze => `
    <path d="M0 40V${katze ? 98 : 120}" stroke="#2b1216" stroke-width="46"/><path d="M0 40V${katze ? 98 : 120}" stroke="#e58a3c" stroke-width="42"/>
    <circle class="schatten" cx="7" cy="9" r="66" fill="#000" opacity=".25"/>
    <circle r="66" fill="#0c2a33"/><circle r="63" fill="url(#blech)"/>
    <circle r="55" fill="none" stroke="#d9b26a" stroke-width="2"/><circle r="44" fill="none" stroke="#0c2a33" stroke-width="2" opacity=".6"/>
    <path d="M-54-26A60 60 0 0 1-20-56" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    <g fill="#e58a3c" stroke="#2b1216" stroke-width="2"><ellipse cx="-21" cy="57" rx="11" ry="16"/><ellipse cx="21" cy="57" rx="11" ry="16"/><ellipse cx="0" cy="53" rx="12" ry="17"/></g>
    <g id="fangzahl"></g>`;

  let sitz = [];
  function tischDecken(anzahl, katze, punkte) {
    sitz = Array.from({ length: anzahl }, (_, i) => winkel(i, anzahl));
    const m = sitz.map((_, i) => i).filter(i => i !== katze);
    $('tisch').classList.add('sofort');
    $('seile').innerHTML = m.map(i => `<g class="seil" id="seil${i}"><path d="M0 22C14 60-14 100 0 135V330" fill="none" stroke="#4a2a12" stroke-width="5"/><path d="M0 22C14 60-14 100 0 135V330" fill="none" stroke="#efdfbd" stroke-width="3" stroke-dasharray="6 2"/></g>`).join('');
    $('maeuse').innerHTML = m.map(i => `<g class="maus" id="maus${i}">${mausForm(LEUTE[i])}</g>`).join('');
    $('becherlage').innerHTML = `<g class="becher" id="becher">${becherForm(katze)}</g>`;
    const platte = i => `<g class="${i === katze ? 'schubgriff' : 'zuggriff'}" id="schild${i}"></g>`;
    $('griff').innerHTML = `${platte(0)}<rect x="110" y="${katze === 0 ? 290 : 404}" width="220" height="${katze === 0 ? 210 : 94}" fill="transparent"/>`;
    $('schilder').innerHTML = sitz.map((_, i) => i ? platte(i) : '').join('');
    m.forEach(i => mausStellen(i, 0));
    becherStellen(katze, false);
    schilder(katze, punkte);
    $('tisch').getBoundingClientRect(); // Startlage übernehmen, bevor Übergänge wieder gelten
    $('tisch').classList.remove('sofort');
  }
  function mausStellen(i, zug) {
    const t = `translate(220px,220px) rotate(${-sitz[i]}deg) translate(0px,${37 + zug}px)`;
    $(`maus${i}`).style.transform = $(`seil${i}`).style.transform = t;
    schildStellen(i, Math.min(zug, i === 0 ? 24 : 12));
  }
  function becherStellen(katze, unten) {
    $('becher').style.transform = `translate(220px,220px) rotate(${-sitz[katze]}deg) translate(0px,${unten ? 0 : 112}px) scale(${unten ? 1.06 : 0.9})`;
    schildStellen(katze, unten ? -SCHUB(katze) : 0);
  }
  function schildStellen(i, weiter) {
    $(`schild${i}`).style.transform = `translate(220px,220px) rotate(${-sitz[i]}deg) translate(0px,${RAND(i) + weiter}px)`;
  }

  // Das Namensschild ist der Griff. Es liegt quer zum Seil am Tischrand und bewegt sich beim
  // Ziehen oder Schieben mit. Nur das eigene zeigt mit Pfeilen die Richtung.
  // Pfoten am Schild: hält fest. Blass: hält noch nicht.
  const gravur = (x, text) => [[1.3, '#fffaf0'], [-0.7, '#3a210c'], [0, '#6e4822']]
    .map(([dy, farbe]) => `<text x="${x}" y="${7 + dy}" fill="${farbe}">${text}</text>`).join('');
  function schild(i, katze, punkte) {
    const ich = i === 0, k = i === katze, fest = punkte && haelt(i);
    const kopf = sitz[i] > 90 && sitz[i] < 270; // gegenüber: Schrift umdrehen, damit sie lesbar bleibt
    const pfeil = x => `<path d="M${x - 9} -9 ${x} 0 ${x + 9} -9M${x - 9} 2 ${x} 11 ${x + 9} 2"/>`;
    return `<g${punkte && !fest && !ich ? ' opacity=".55"' : ''}>
      ${ich && !k ? '<path d="M0-52V-20" stroke="#4a2a12" stroke-width="5"/><path d="M0-52V-20" stroke="#efdfbd" stroke-width="3" stroke-dasharray="6 2"/>' : ''}
      ${k ? '<g fill="#e58a3c" stroke="#2b1216" stroke-width="2" stroke-linejoin="round"><path d="M-84-12L-80-43L-52-22Z"/><path d="M84-12L80-43L52-22Z"/></g>' : ''}
      <g${kopf ? ' transform="rotate(180)"' : ''}><use href="#holzschild"/>
        ${gravur(!punkte ? 0 : ich ? -14 : -13, LEUTE[i].name)}${punkte ? gravur(ich ? 27 : 60, String(punkte[i]).replace('-', '−')) : ''}</g>
      ${ich ? `<g class="pfeile" fill="none" stroke="#6e4822" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"${k ? ' transform="scale(1 -1)"' : ''}>${pfeil(-62)}${pfeil(62)}</g>` : ''}
      ${fest ? `<g fill="${k ? '#e58a3c' : LEUTE[i].fell}" stroke="#2b1216" stroke-width="2"><ellipse cx="-62" cy="24" rx="13" ry="8"/><ellipse cx="62" cy="24" rx="13" ry="8"/></g>` : ''}</g>`;
  }
  const schilder = (katze, punkte) => sitz.forEach((_, i) => { $(`schild${i}`).innerHTML = schild(i, katze, punkte); });

  const PUNKTE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  // ---------- Würfel zeichnen ----------
  // Blick schräg von oben in die Schale. Rechnet Würfelkanten aus wurf.js in Bildpunkte um.
  const NEIGUNG = 24 * Math.PI / 180, SIN = Math.sin(NEIGUNG), COS = Math.cos(NEIGUNG);
  const LICHT = [-0.42, -0.35, 0.84];
  const stift = $('wuerfel').getContext('2d');
  function schale(n) { // Maße der Schale in Bildpunkten und Würfelkanten
    const b = $('schale').clientWidth, h = $('schale').clientHeight, k = n > 4 ? 40 : n > 3 ? 43 : 48;
    const oben = 48, unten = 12;
    return { b, h, k, mx: b / 2, my: (oben + h - unten) / 2 + k * SIN / 2, breite: (b - 12) / k, tiefe: (h - oben - unten) / (k * COS) };
  }
  // Seiten im Würfel wie in wurf.js: Achse der Normalen und Vorzeichen
  const SEITEN = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];

  function wuerfelMalen(lagen, seiten) {
    const f = schale(lagen.length), dpr = window.devicePixelRatio || 1, c = $('wuerfel');
    if (c.width !== Math.round(f.b * dpr) || c.height !== Math.round(f.h * dpr)) { c.width = Math.round(f.b * dpr); c.height = Math.round(f.h * dpr); }
    stift.setTransform(1, 0, 0, 1, 0, 0);
    stift.clearRect(0, 0, c.width, c.height);
    const wuerfel = lagen.map((p, i) => ({ p, m: Wurf.drehmatrix(...p.slice(3)), s: seiten[i], nah: 1 + 0.035 * Math.max(0, p[2] - 0.5) }));

    // Schatten: Würfelecken entlang des Lichts auf den Boden geworfen, höher heißt blasser und weicher.
    for (const { p, m } of wuerfel) for (const [weit, deckung] of [[1.16, 0.16], [1, 0.3]]) {
      const punkte = [];
      for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) for (const d of [-0.5, 0.5]) {
        const x = p[0] + (m[0] * a + m[1] * b + m[2] * d) * weit, y = p[1] + (m[3] * a + m[4] * b + m[5] * d) * weit, z = Math.max(0, p[2] + m[6] * a + m[7] * b + m[8] * d);
        punkte.push([f.mx + (x - LICHT[0] / LICHT[2] * z * 0.8) * f.k, f.my + (y - LICHT[1] / LICHT[2] * z * 0.8) * COS * f.k]);
      }
      stift.setTransform(dpr, 0, 0, dpr, 0, 0);
      stift.fillStyle = `rgba(12,4,0,${deckung / (1 + Math.max(0, p[2] - 0.6) * 0.9)})`;
      stift.beginPath();
      huelle(punkte).forEach(([x, y], i) => i ? stift.lineTo(x, y) : stift.moveTo(x, y));
      stift.fill();
    }

    // Würfel von hinten nach vorne, je Würfel nur die sichtbaren Seiten.
    wuerfel.sort((a, b) => (a.p[1] * SIN + a.p[2] * COS) - (b.p[1] * SIN + b.p[2] * COS));
    for (const { p, m, s, nah } of wuerfel) {
      const k = f.k * nah, sx = f.mx + p[0] * f.k, sy = f.my + (p[1] * COS - p[2] * SIN) * f.k;
      const spalte = a => [m[a], m[3 + a], m[6 + a]], bild = v => [v[0] * k, (v[1] * COS - v[2] * SIN) * k];
      for (const schicht of [0, 1]) SEITEN.forEach(([achse, vz], i) => {
        const n = spalte(achse).map(v => v * vz);
        if (n[1] * SIN + n[2] * COS <= 0.01) return;
        const u = bild(spalte((achse + 1) % 3)), v = bild(spalte((achse + 2) % 3)), o = bild(n);
        stift.setTransform(u[0] * dpr, u[1] * dpr, v[0] * dpr, v[1] * dpr, (sx + o[0] / 2) * dpr, (sy + o[1] / 2) * dpr);
        // Seiten deutlich dunkler, damit die Oberseite sofort ins Auge springt.
        const hell = 0.44 + 0.62 * Math.max(0, n[0] * LICHT[0] + n[1] * LICHT[1] + n[2] * LICHT[2]);
        const farbe = (r, g, b) => `rgb(${[r, g, b].map((x, j) => Math.min(255, x * hell ** (1 + j * 0.12) | 0))})`;
        stift.fillStyle = schicht ? farbe(255, 250, 240) : farbe(226, 212, 188);
        feld(schicht ? 0.475 : 0.5, schicht ? 0.17 : 0.09);
        if (!schicht || !s) return;
        stift.fillStyle = farbe(58, 28, 22);
        for (const q of PUNKTE[s[i]]) { stift.beginPath(); stift.arc((q % 3 - 1) * 0.255, ((q / 3 | 0) - 1) * 0.255, 0.098, 0, 7); stift.fill(); }
      });
    }
  }
  function feld(h, r) { // Quadrat mit runden Ecken um den Ursprung
    stift.beginPath();
    stift.moveTo(-h + r, -h);
    stift.arcTo(h, -h, h, h, r); stift.arcTo(h, h, -h, h, r); stift.arcTo(-h, h, -h, -h, r); stift.arcTo(-h, -h, h, -h, r);
    stift.fill();
  }
  function huelle(p) { // konvexe Hülle
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const halb = q => { const h = []; for (const c of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) <= (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0])) h.pop(); h.push(c); } h.pop(); return h; };
    return [...halb(p), ...halb([...p].reverse())];
  }

  let gemalt = null; // zuletzt gezeigter Stand, für neue Fenstergrößen
  const malen = (lagen, seiten) => { gemalt = [lagen, seiten]; wuerfelMalen(lagen, seiten); };
  addEventListener('resize', () => gemalt && wuerfelMalen(...gemalt));

  // Ruhende Würfel in einer Reihe. 0 heißt: ohne Augen.
  function wuerfelZeigen(augen) {
    $('wuerfel').style.opacity = '';
    malen(augen.map((_, i) => [(i - (augen.length - 1) / 2) * 1.35, 0, 0.5, 0, 0, 0, 1]), augen.map(a => a ? [3, 4, a === 2 || a === 5 ? 1 : 2, a === 2 || a === 5 ? 6 : 5, a, 7 - a] : null));
    $('wuerfel').setAttribute('aria-label', augen[0] ? `Gewürfelt: ${augen.join(', ')}` : 'Würfel');
  }
  const wuerfelLeeren = () => wuerfelZeigen(Array(s.cfg.wuerfelzahl).fill(0));

  // Zeichnet den vorausberechneten Wurf zum Zeitpunkt t (ms), zwischen den Bildern überblendet.
  function wurfZeigen(w, t) {
    const x = Math.min(w.bilder.length - 1, t / 1000 * Wurf.BILDER), i = Math.floor(x), u = x - i;
    const a = w.bilder[i], b = w.bilder[Math.min(i + 1, w.bilder.length - 1)];
    malen(a.map((p, j) => {
      const q = b[j], vz = p[3] * q[3] + p[4] * q[4] + p[5] * q[5] + p[6] * q[6] < 0 ? -1 : 1;
      const l = p.map((v, k) => v + ((k > 2 ? vz : 1) * q[k] - v) * u), n = Math.hypot(l[3], l[4], l[5], l[6]);
      return l.map((v, k) => k > 2 ? v / n : v);
    }), w.seiten);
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
    const w = wurf, f = schale(n), lauf = Wurf.werfen(w.augen, f.breite, f.tiefe), t0 = performance.now();
    const still = ruhig.matches; // Ohne Bewegung: leere Würfel werden bis zum Ergebnis immer deutlicher.
    if (still) wuerfelZeigen(Array(n).fill(0));
    $('wuerfel').setAttribute('aria-label', 'Die Würfel rollen');
    let stoss = 0;
    const bild = () => {
      const t = performance.now() - t0, laeuft = phase === 'rollt';
      // Nach dem Ergebnis rutschen die Würfel noch zu Ende aus, außer es wurde abgebrochen.
      if (wurf !== w || (!laeuft && !w.liegt)) return;
      if (!still) {
        wurfZeigen(lauf, t);
        for (; stoss < lauf.stoesse.length && lauf.stoesse[stoss].t <= t; stoss++) klang('klack', lauf.stoesse[stoss].kraft);
      } else if (laeuft) $('wuerfel').style.opacity = Math.min(1, 0.15 + 0.85 * t / lauf.dauer);
      if (laeuft && t >= lauf.dauer) {
        w.liegt = true;
        if (still) wuerfelZeigen(w.augen);
        liegt();
      }
      if (!still && t < lauf.bilder.length / Wurf.BILDER * 1000) requestAnimationFrame(bild);
      else if (still && !w.liegt) requestAnimationFrame(bild);
    };
    bild();
  }

  function liegt() {
    phase = 'offen';
    $('wuerfel').setAttribute('aria-label', `Gewürfelt: ${wurf.augen.join(', ')}`);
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
    if (wurf.katzeMs !== null) $('fangzahl').innerHTML = `<text y="13" fill="#f3dfb2" transform="rotate(${sitz[s.katze]})" style="font-size:38px">${gefangen.length}</text>`;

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
