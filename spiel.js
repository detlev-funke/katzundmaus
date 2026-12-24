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
    if (!cfg.ton || !audio) return;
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
  const becherForm = `
    <path d="M0 40V330" stroke="#2b1216" stroke-width="47"/><path d="M0 40V330" stroke="#f08a35" stroke-width="42"/>
    <path d="M-21 104h42M-21 124h42M-21 144h42" stroke="#c9621a" stroke-width="7"/>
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
    $('becherlage').innerHTML = `<g class="becher" id="becher">${becherForm}</g>`;
    m.forEach(i => mausStellen(i, 0));
    becherStellen(katze, false);
    schilder(katze, punkte);
    $('tisch').getBoundingClientRect(); // Startlage übernehmen, bevor Übergänge wieder gelten
    $('tisch').classList.remove('sofort');
  }
  function mausStellen(i, zug) {
    const t = `translate(220px,220px) rotate(${-sitz[i]}deg) translate(0px,${37 + zug}px)`;
    $(`maus${i}`).style.transform = $(`seil${i}`).style.transform = t;
  }
  function becherStellen(katze, unten) {
    $('becher').style.transform = `translate(220px,220px) rotate(${-sitz[katze]}deg) translate(0px,${unten ? 0 : 126}px) scale(${unten ? 1.06 : 0.9})`;
  }
  function schilder(katze, punkte) {
    $('schilder').innerHTML = sitz.map((w, i) => {
      const r = w * Math.PI / 180;
      const x = Math.min(384, Math.max(56, 220 + Math.sin(r) * 197)), y = Math.min(421, Math.max(36, 220 + Math.cos(r) * 197));
      const k = i === katze;
      return `<g transform="translate(${x} ${y})">${k ? `<g fill="#f08a35" stroke="#2b1216" stroke-width="2.5" stroke-linejoin="round"><path d="M-47-4-43-35-16-14Z"/><path d="M47-4 43-35 16-14Z"/></g>` : ''}
        <rect x="-50" y="-16" width="100" height="32" rx="16" fill="${k ? '#f08a35' : '#fff'}" stroke="#2b1216" stroke-width="2.5"/>
        <text x="${punkte ? -9 : 0}" y="5.5" fill="#2b1216">${LEUTE[i].name}</text>
        <text x="33" y="5.5" fill="#2b1216">${punkte ? String(punkte[i]).replace('-', '−') : ''}</text></g>`;
    }).join('');
  }

  const PUNKTE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function wuerfelZeigen(augen, rollt) {
    $('wuerfel').classList.toggle('rollt', rollt);
    $('wuerfel').innerHTML = augen.map(a => `<svg viewBox="0 0 56 56"${rollt ? ` style="transform:rotate(${Math.random() * 90 - 45 | 0}deg) scale(.86)"` : ''}>
      <rect x="1" y="4" width="54" height="52" rx="12" fill="#c9b9a6"/><rect x="1" y="0" width="54" height="52" rx="12" fill="#fff"/>
      ${(PUNKTE[a] || []).map(p => `<circle cx="${14 + p % 3 * 14}" cy="${12 + (p / 3 | 0) * 14}" r="5.4" fill="#2b1216"/>`).join('')}</svg>`).join('');
    $('wuerfel').setAttribute('aria-label', rollt ? 'Die Würfel rollen' : `Gewürfelt: ${augen.join(', ')}`);
  }

  // ---------- Spielablauf ----------
  // Phasen: aus → bereit → rollt → offen → (schluss) → fertig, bei Fehlwurf wieder rollt.
  let s = null, phase = 'aus', wurf = null, letzteRegel = null;
  const uhren = new Set();
  const spaeter = (fn, ms) => { const u = setTimeout(() => { uhren.delete(u); fn(); }, ms); uhren.add(u); };
  const stopp = () => { uhren.forEach(clearTimeout); uhren.clear(); };

  const melde = t => { $('meldung').textContent = t; };
  function knopf(text, an = true) { $('los').textContent = text; $('los').disabled = !an; }
  const liste = ids => {
    const n = ids.map(i => i ? LEUTE[i].name : 'dich');
    return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`;
  };

  function vorschau() {
    tischDecken(cfg.gegner + 1, R.katzeIn(cfg.rolle, 0, cfg.gegner + 1), null);
    wuerfelZeigen([5, 3, 6, 2, 4].slice(0, cfg.wuerfelzahl), false);
    $('regel').textContent = cfg.art === 'zufall' ? 'Jede Runde anders' : R.name(cfg);
    melde(cfg.rolle === 'katze' ? 'Fang die Mäuse, bevor sie weg sind.' : 'Zieh deine Maus weg, bevor der Becher fällt.');
    knopf('Spiel starten');
    $('hilfe').textContent = '';
  }

  function ansicht(laeuft) {
    document.body.classList.toggle('spielt', laeuft);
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
    phase = 'bereit';
    s.katze = R.katzeIn(s.cfg.rolle, s.runde, s.n);
    s.regel = s.cfg.art === 'zufall' ? R.zufallsregel(s.cfg.wuerfelzahl, letzteRegel) : { art: s.cfg.art, x: s.cfg.x };
    letzteRegel = s.regel;
    $('regel').textContent = R.name(s.regel);
    tischDecken(s.n, s.katze, s.punkte);
    wuerfelZeigen(Array(s.cfg.wuerfelzahl).fill(0), false);
    standZeigen();
    const ich = s.katze === 0;
    melde(`Runde ${s.runde + 1} von ${s.runden}. ${ich ? 'Du bist die Katze!' : `${LEUTE[s.katze].name} ist die Katze, du bist eine Maus.`}`);
    $('hilfe').textContent = ich ? 'Zuschlagen: auf den Tisch tippen oder Leertaste.' : 'Retten: am Tisch ziehen oder kurz tippen, oder Leertaste.';
    knopf('Gleich geht’s los', false);
    spaeter(rollen, s.cfg.art === 'zufall' ? 2600 : 1900);
  }

  function rollen() {
    phase = 'rollt';
    const n = s.cfg.wuerfelzahl;
    wurf = { augen: R.wuerfeln(n), raus: new Set(), zeiten: {}, katzeMs: null };
    tischDecken(s.n, s.katze, s.punkte);
    knopf('Augen auf die Würfel!', false);
    melde('');
    const ende = performance.now() + 900 + Math.random() * 1500;
    const tick = () => {
      if (performance.now() >= ende) return requestAnimationFrame(liegt);
      wuerfelZeigen(ruhig.matches ? Array(n).fill(0) : R.wuerfeln(n), true);
      klang('klack');
      spaeter(tick, 85);
    };
    tick();
  }

  function liegt() {
    if (phase !== 'rollt') return; // inzwischen abgebrochen oder Patzer der Katze
    phase = 'offen';
    wuerfelZeigen(wurf.augen, false);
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
        spaeter(rollen, 900);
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
      phase = 'pause';
      becherSchlag();
      melde(`${wer} ${du ? 'hast' : 'hat'} als Katze gezuckt (${warum}): 1 Minuspunkt.`);
      spaeter(rollen, 2300);
    } else {
      wurf.raus.add(i);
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
    knopf('…', false);
    // Kleine Sperre, damit hektisches Tippen nicht gleich weiterschaltet.
    spaeter(() => knopf(s.runde < s.runden ? 'Nächste Runde' : 'Zum Ergebnis'), 800);
  }

  function ergebnis() {
    phase = 'aus';
    const max = Math.max(...s.punkte), sieger = s.punkte.map((p, i) => p === max ? i : -1).filter(i => i >= 0);
    const p = `${String(max).replace('-', '−')} ${Math.abs(max) === 1 ? 'Punkt' : 'Punkten'}`;
    ansicht(false);
    if (sieger[0] !== 0) melde(`${sieger.map(i => LEUTE[i].name).join(' und ')} ${sieger.length > 1 ? 'gewinnen' : 'gewinnt'} mit ${p}.`);
    else melde(sieger.length > 1 ? `Gleichstand! Du teilst dir den Sieg mit ${liste(sieger.slice(1))} (${p}).` : `Du gewinnst mit ${p}!`);
    $('hilfe').textContent = '';
    knopf('Noch mal spielen');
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

  let zug = null;
  const amZug = () => s && s.katze !== 0 && (phase === 'rollt' || phase === 'offen') && !wurf.raus.has(0) && wurf.zeiten[0] === undefined;
  $('tisch').addEventListener('pointerdown', e => {
    if (!s || phase === 'aus' || !e.isPrimary) return;
    e.preventDefault();
    if (s.katze === 0) return handeln(e.timeStamp); // Katze: jede Berührung ist ein Schlag
    zug = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    $('tisch').setPointerCapture(e.pointerId);
  });
  $('tisch').addEventListener('pointermove', e => {
    if (!zug || !e.isPrimary) return;
    const weit = Math.hypot(e.clientX - zug.x, e.clientY - zug.y);
    if (weit >= 16) { zug = null; handeln(e.timeStamp); }
    else if (amZug()) mausStellen(0, weit / 3);
  });
  $('tisch').addEventListener('pointerup', e => {
    if (!zug || !e.isPrimary) return;
    const kurz = e.timeStamp - zug.t < 250;
    zug = null;
    if (kurz) handeln(e.timeStamp); // Finger auflegen und wieder abheben ist erlaubt, kurzes Tippen zieht
    else if (amZug()) mausStellen(0, 0);
  });
  $('tisch').addEventListener('pointercancel', () => { zug = null; });

  function weiter() {
    if (cfg.ton) try { audio ??= new AudioContext(); audio.resume(); } catch {}
    if (phase === 'aus') starten();
    else if (phase === 'halt') rundeBeginnen();
    else if (phase === 'fertig') s.runde < s.runden ? rundeBeginnen() : ergebnis();
  }
  $('los').onclick = weiter;
  $('ende').onclick = () => { stopp(); s = null; phase = 'aus'; ansicht(false); vorschau(); };

  addEventListener('keydown', e => {
    if (e.code !== 'Space' || phase === 'aus' || e.target.closest('header')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!$('los').disabled) weiter();
    else handeln(e.timeStamp);
  });
  addEventListener('keyup', e => {
    if (e.code === 'Space' && phase !== 'aus' && !e.target.closest('header')) e.preventDefault();
  });

  // Tab gewechselt: laufenden Wurf verwerfen, Runde später neu beginnen.
  function anhalten() {
    if (!s || phase === 'aus' || phase === 'fertig') return;
    stopp();
    phase = 'halt';
    tischDecken(s.n, s.katze, s.punkte);
    melde('Pause. Der Wurf zählt nicht.');
    knopf('Weiterspielen');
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
        phase = 'halt';
        s.katze = R.katzeIn(s.cfg.rolle, s.runde, s.n);
        tischDecken(s.n, s.katze, s.punkte);
        wuerfelZeigen(Array(s.cfg.wuerfelzahl).fill(0), false);
        melde('Dein Spiel ist noch da.');
        knopf('Weiterspielen');
      } else { tischDecken(s.n, s.katze, s.punkte); ergebnis(); }
    }
    wahlZeigen();
    if (!s) vorschau();
  };
  hot?.snapshot?.(() => ({ s: phase === 'aus' ? null : s }));
  hot?.ready ? hot.ready(start) : start(hot?.data);
}
