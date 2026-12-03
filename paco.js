// Paco, sur l'accueil : il respire, suit le pointeur des yeux et de la tête, cligne des yeux,
// et s'énerve quand on le touche (dix colères différentes, de la plus légère à la plus forte).
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bouton = document.querySelector('.paco');
  if (!bouton) return;
  const svg = bouton.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const qq = (s) => [...svg.querySelectorAll(s)];
  const nums = (el, a) => el.dataset[a].split(' ').map(Number);

  const visage = q('.visage'), moustaches = qq('.moustache, .moustache-trait'), nez = q('.nez');
  // Tout ce qui est rouge dans le visage fonce quand il s'énerve.
  const rouges = qq('.visage [fill="#D02A1C"], .visage [stroke="#D02A1C"]').map((el) => ({
    el, f: el.getAttribute('fill') === '#D02A1C',
    s: el.getAttribute('stroke') === '#D02A1C' && !el.classList.contains('moustache') }));  // son contour hors du visage reste rouge
  let rougeAvant = 0;
  const veine = q('.veine'), vapeurs = q('.vapeurs'), souffles = q('.souffles');
  const paupieres = qq('.paupiere').map((el) => ({ el, p: nums(el, 'pivot'), s: +el.dataset.sens }));
  const fermetures = qq('.fermeture').map((el) => ({ el, h: +el.dataset.haut }));
  const cheveux = qq('.cheveu').map((el) => ({ el, b: nums(el, 'base') }));
  const pupilles = qq('.pupille').map((el) => {
    const [cx, cy, r] = nums(el, 'oeil');
    const x0 = +el.getAttribute('cx'), y0 = +el.getAttribute('cy');
    return { el, cx, cy, r, x0, y0, r0: +el.getAttribute('r'), x: x0, y: y0 };
  });
  const bulles = [...vapeurs.children].map((el) => ({ el, x: +el.getAttribute('cx'), y: +el.getAttribute('cy') }));
  const narines = [...souffles.children].map((el, i) => ({ el, x: +el.getAttribute('cx'), y: +el.getAttribute('cy'), d: i ? 1 : -1 }));

  // Réglages du visage, au repos.
  const REPOS = {
    hx: 0, hy: 0, hr: 0, hs: 1,          // tête : décalage, rotation, taille
    sourcil: 0, ferme: 0, pupille: 1,    // paupières froncées, yeux plissés, taille des pupilles
    mY: 0, mS: 1, mR: 0, nez: 1,         // moustache et nez
    rouge: 0, dresse: 0, veine: 0,       // visage qui fonce, cheveux dressés, veine de colère
    vapeur: 0, souffle: 0, tremble: 0, detourne: 0,
  };
  const cur = { ...REPOS };
  let vapeurT = 0, souffleT = 0, chute = 0, repousse = 1;

  // Le pointeur (souris ou doigt).
  let vise = null;
  const viser = (e) => { vise = { x: e.clientX, y: e.clientY }; };
  addEventListener('pointermove', viser, { passive: true });
  addEventListener('pointerdown', viser, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { vise = null; });

  const doux = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const env = (t, a, b) => doux(t / a) * (1 - doux((t - b) / (1 - b)));
  const osc = (t, n) => Math.sin(2 * Math.PI * n * t);
  const abs = Math.abs;

  // Dix colères, de la plus légère à la plus forte. t va de 0 à 1.
  const COLERES = [
    { d: 1100, f: (t) => { const e = env(t, .12, .7); return { sourcil: e, pupille: 1 - .3 * e }; } },             // fronce les sourcils
    { d: 1000, f: (t) => { const e = env(t, .1, .8); return { sourcil: e, hr: 7 * osc(t, 3) * e, hx: 4 * osc(t, 3) * e }; } }, // non de la tête
    { d: 1300, f: (t) => { const e = env(t, .15, .75); return { sourcil: .8 * e, ferme: .82 * e, hs: 1 + .05 * e, hy: -3 * e }; } }, // plisse les yeux
    { d: 1100, f: (t) => { const e = env(t, .08, .85); return { sourcil: .9 * e, mY: -5 * abs(osc(t, 5)) * e, mS: 1 + .1 * e, mR: 3 * osc(t, 5) * e }; } }, // moustache qui frémit
    { d: 1300, f: (t) => { const e = env(t, .08, .85); souffleT = (t * 2) % 1; return { sourcil: e, nez: 1 + .22 * abs(osc(t, 2)) * e, souffle: e }; } }, // souffle par le nez
    { d: 1800, f: (t) => { const e = env(t, .2, .75); return { detourne: e, hr: -12 * e, hx: -10 * e, ferme: .72 * e, sourcil: .3 * e, mR: -2 * e }; } }, // boude
    { d: 1500, f: (t) => { const e = env(t, .15, .8); return { rouge: e, sourcil: 1.2 * e, pupille: 1 - .5 * e, tremble: .4 * e }; } }, // devient rouge
    { d: 1500, f: (t) => { const e = env(t, .05, .85); return { veine: e * (1 + .15 * abs(osc(t, 3))), sourcil: 1.1 * e, tremble: .3 * e, rouge: .4 * e }; } }, // la veine
    { d: 1700, f: (t) => { const e = env(t, .1, .85); vapeurT = (t * 1.6) % 1; return { dresse: e, vapeur: e, sourcil: 1.2 * e, rouge: .5 * e, hs: 1 + .03 * e }; } }, // fume
    { d: 2300, f: (t) => { const e = env(t, .08, .7); vapeurT = (t * 2.2) % 1; chute = t > .6 ? (t - .6) / .4 : 0;      // explose, et perd un cheveu
      return { tremble: e, rouge: e, sourcil: 1.5 * e, pupille: 1 - .6 * e, dresse: e, veine: e, vapeur: e, hs: 1 + .08 * e }; } },
  ];
  const AJOUTE = { hx: 1, hy: 1, hr: 1, sourcil: 1 };

  let colere = null, rang = 0, dernier = -1e9, humeur = 0;
  let cligne = -1e9, prochain = performance.now() + 2500;
  bouton.addEventListener('click', () => {
    const now = performance.now();
    if (now - dernier > 8000) rang = 0;   // calmé : on repart de la plus légère
    dernier = now;
    colere = { r: rang, t0: now };
    rang = (rang + 1) % COLERES.length;
    humeur = Math.min(1, humeur + .12);
  });

  const r1 = (n) => Math.round(n * 100) / 100;
  let avant = performance.now();
  const image = (now) => {
    const dt = Math.min(64, now - avant);
    avant = now;
    const cible = { ...REPOS };

    // Au repos : il respire, tourne un peu la tête vers le pointeur, cligne des yeux.
    if (!calme) {
      cible.hs = 1 + .012 * Math.sin(now / 4000 * 2 * Math.PI);
      if (now > prochain) { cligne = now; prochain = now + 2500 + Math.random() * 4500; }
      if (vise) {
        const box = svg.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, (vise.x - (box.left + box.width / 2)) / (box.width * 1.5)));
        const ny = Math.max(-1, Math.min(1, (vise.y - (box.top + box.height * .3)) / box.height));
        cible.hx = nx * 8; cible.hy = ny * 5; cible.hr = nx * 4;
      }
    }
    // Il garde un peu de rancune après plusieurs clics.
    humeur = Math.max(0, humeur - dt / 30000);
    cible.sourcil = .4 * humeur;

    if (colere) {
      const r = COLERES[colere.r], t = (now - colere.t0) / r.d;
      if (t >= 1) {
        if (colere.r === COLERES.length - 1) repousse = 0;   // le cheveu repousse
        colere = null; chute = 0;
      } else {
        const p = r.f(t);
        for (const k in p) cible[k] = AJOUTE[k] ? cible[k] + p[k] : p[k];
      }
    }

    const k = 1 - Math.exp(-dt / 70);
    for (const n in cur) cur[n] += (cible[n] - cur[n]) * k;
    repousse = Math.min(1, repousse + dt / 700);

    // Tête
    const tr = calme ? 0 : cur.tremble;
    const jx = (Math.random() - .5) * 7 * tr, jy = (Math.random() - .5) * 5 * tr;
    visage.setAttribute('transform',
      `translate(${r1(cur.hx + jx)} ${r1(cur.hy + jy)}) rotate(${r1(cur.hr)} 200 250) translate(200 250) scale(${cur.hs.toFixed(4)}) translate(-200 -250)`);

    // Paupières qui se froncent
    for (const p of paupieres) p.el.setAttribute('transform', `rotate(${r1(p.s * 20 * cur.sourcil)} ${p.p[0]} ${p.p[1]})`);

    // Yeux qui se plissent ou clignent
    const c = (now - cligne) / 220;
    const f = Math.max(cur.ferme, c < 1 ? Math.sin(Math.PI * c) : 0);
    for (const o of fermetures) {
      if (f < .02) { o.el.setAttribute('visibility', 'hidden'); continue; }
      o.el.setAttribute('visibility', 'visible');
      o.el.setAttribute('transform', `translate(0 ${o.h}) scale(1 ${f.toFixed(3)}) translate(0 ${-o.h})`);
    }

    // Pupilles : suivent le pointeur, regardent ailleurs quand il boude
    const m = visage.getScreenCTM();
    for (const o of pupilles) {
      let tx = o.x0, ty = o.y0;
      if (vise && m) {
        const pt = new DOMPoint(vise.x, vise.y).matrixTransform(m.inverse());
        const dx = pt.x - o.cx, dy = pt.y - o.cy, d = Math.hypot(dx, dy) || 1;
        const kk = Math.min(o.r, d * .12) / d;
        tx = o.cx + dx * kk; ty = o.cy + dy * kk;
      }
      tx += (o.cx - o.r - tx) * cur.detourne;
      ty += (o.cy + 6 - ty) * cur.detourne;
      const kp = calme ? 1 : .2;
      o.x += (tx - o.x) * kp; o.y += (ty - o.y) * kp;
      o.el.setAttribute('cx', r1(o.x)); o.el.setAttribute('cy', r1(o.y));
      o.el.setAttribute('r', r1(o.r0 * cur.pupille));
    }

    // Moustache, nez, couleur du visage
    const tm = `translate(0 ${r1(cur.mY)}) rotate(${r1(cur.mR)} 200 300) translate(200 300) scale(1 ${cur.mS.toFixed(3)}) translate(-200 -300)`;
    for (const el of moustaches) el.setAttribute('transform', tm);
    nez.setAttribute('transform', `translate(204 225) scale(${cur.nez.toFixed(3)}) translate(-204 -225)`);
    const g = cur.rouge;
    if (Math.abs(g - rougeAvant) > .003) {
      rougeAvant = g;
      const col = `rgb(${Math.round(208 - 86 * g)},${Math.round(42 - 24 * g)},${Math.round(28 - 18 * g)})`;
      for (const r of rouges) { if (r.f) r.el.setAttribute('fill', col); if (r.s) r.el.setAttribute('stroke', col); }
    }

    // Cheveux : se dressent, le cheveu du milieu tombe puis repousse
    cheveux.forEach((h, i) => {
      const [bx, by] = h.b;
      const a = [24, 0, -22][i] * cur.dresse;
      let s = 1 + .25 * cur.dresse, drop = 0, spin = 0, op = 1;
      if (i === 1) { s *= repousse; drop = chute * 150; spin = chute * 170; op = 1 - chute; }
      h.el.setAttribute('transform',
        `translate(${r1(chute * 30 * (i === 1))} ${r1(drop)}) rotate(${r1(a + spin)} ${bx} ${by}) translate(${bx} ${by}) scale(${s.toFixed(3)}) translate(${-bx} ${-by})`);
      h.el.setAttribute('opacity', op.toFixed(2));
    });

    // Fumée au-dessus de la tête
    vapeurs.setAttribute('opacity', cur.vapeur.toFixed(2));
    bulles.forEach((b, i) => {
      const p = (vapeurT + i / 3) % 1;
      b.el.setAttribute('cy', r1(b.y - 80 * p));
      b.el.setAttribute('r', r1(7 + 13 * p));
      b.el.setAttribute('opacity', Math.sin(Math.PI * p).toFixed(2));
    });

    // Souffle par le nez
    souffles.setAttribute('opacity', cur.souffle.toFixed(2));
    narines.forEach((n) => {
      n.el.setAttribute('cx', r1(n.x + n.d * 28 * souffleT));
      n.el.setAttribute('cy', r1(n.y + 10 * souffleT));
      n.el.setAttribute('r', r1(4 + 6 * souffleT));
      n.el.setAttribute('opacity', Math.sin(Math.PI * souffleT).toFixed(2));
    });

    // Veine de colère
    const v = Math.max(.001, cur.veine);
    veine.setAttribute('opacity', Math.min(1, cur.veine * 1.5).toFixed(2));
    veine.setAttribute('transform', `translate(296 66) rotate(-10) scale(${(1.5 * v).toFixed(3)})`);

    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);

  // Quand on change d'onglet.
  const titre = document.title;
  document.addEventListener('visibilitychange', () => {
    document.title = document.hidden ? 'Paco t’attend.' : titre;
  });
})();
