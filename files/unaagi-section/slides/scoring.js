// Turning a generator into a density. The model gives samples, not probabilities, so the probabilities are
// estimated the blunt way: run many samplers at one site in parallel, identify each molecule that comes out by
// graph isomorphism, and count. The slide animates that — replicates firing, identities flying into a
// histogram, a counter running to 1,000 — and ends on the density over the amino acids the benchmark covers.
//
// The five samplers down the left are the real thing, not a diagram: one WebGL stage with five copies of
// Leu141 in it, each running the same denoising motion as slide 8 a fifth of a cycle apart. Drag turns all
// five together.
//
// Steps: 1 one site, five of its samplers, nothing sampled yet · 2 they run: each walks a cloud of atoms back
// into a molecule, and the identity flies into the histogram
// and the counter climbs to 1,000 · 3 the counts, normalised: a density over the 40 · 4 the score, a log ratio
// of two of those bars. What the ranking is then measured against is the next slide.
//
// THE BAR HEIGHTS ARE ILLUSTRATIVE. They are the shape of a frequency vector at a hydrophobic site, not a
// measured one, and the caption says so. To use a real run, replace SHAPE with counts from a banked
// aa_distribution_*.csv (see NOTES.md) — nothing else on the slide needs to change.
{
const SITE = '141';
const N = 1000, REPLICATES = 20;          // 20 samplers; five of them are drawn
const PANEL = { x: 70, y: 180, w: 300, h: 96, gap: 10 };    // the five, stacked, in the 1600 x 900 figure
const SCALE = 0.11;                       // scene units per Å, as on slide 8
const PITCH = 7.6;                        // Å between one sampler and the next, up the stage
const SIGMA = 2.6;                        // Å: how wide the cloud each one starts from is
const POCKET = 5.4;                       // Å of MCL-1 drawn behind each copy, as context
const HELIX = 5;                          // residues either side of the site, as a stub of PUMA's helix
const SHOWN = ['LEU', 'ILE', 'NLE', 'TBU', 'VAL'];          // what comes out of each of the five drawn
const CYCLE = 2.4;                        // seconds for one draw: cloud, molecule, identity, repeat
const COLS = { x: 620, w: 920, base: 690, top: 300 };    // the histogram, in the figure's 1600 x 900 units
// the shape: a hydrophobic site keeps hydrophobes, and the model puts most of its mass on a few of them
const SHAPE = { LEU: 230, ILE: 120, VAL: 95, NLE: 70, MET: 58, PHE: 46, ABU: 40, NVA: 38, ALA: 34, CHA: 30,
  TBU: 26, CPA: 24, THR: 20, AHP: 18, CYS: 16, SER: 14, TRP: 12, AOC: 11, TYR: 10, GLY: 9, 'TME': 8 };

Deck.slide('scoring', {
  steps: 4,
  interactive: true,
  notes: 'The model is not a classifier: it gives samples, not a likelihood. So we estimate the likelihood by '
    + 'Monte Carlo — a thousand draws at one site, with the pocket and the rest of the peptide held fixed, at '
    + '20 denoising steps rather than 500, which is what makes a thousand affordable. Each sample is a '
    + 'molecular graph, and we identify it afterwards by graph isomorphism against reference graphs: that is '
    + 'the step that lets non-canonical residues be scored at all, since nothing in the pipeline knows there '
    + 'are twenty. Samples that match nothing are set aside; add-one smoothing keeps a residue that was never '
    + 'sampled from scoring as minus infinity. The bars here are illustrative — the shape of a frequency '
    + 'vector, not a measured one.',

  mount(frame, { palette: P, data, css, esc }) {
    const D = data.puma_dms;
    const canonical = (key) => !(key in { ABU: 1, NVA: 1, NLE: 1, AHP: 1, AOC: 1, TME: 1, HSM: 1, TBU: 1,
      CPA: 1, CHA: 1, AIB: 1, MEG: 1, MEA: 1, MEB: 1, MEF: 1, '2TH': 1, '3TH': 1, YME: 1, '2NP': 1, BZT: 1,
      DAL: 1 });
    const PRETTY = { ABU: 'Abu', NVA: 'Nva', NLE: 'Nle', AHP: 'Ahp', AOC: 'Aoc', TME: 'TMe', HSM: 'hSM',
      TBU: 'tBu', CPA: 'Cpa', CHA: 'Cha', AIB: 'Aib', MEG: 'MeG', MEA: 'MeA', MEB: 'MeB', MEF: 'MeF',
      '2TH': '2Th', '3TH': '3Th', YME: 'YMe', '2NP': '2Np', BZT: 'Bzt', DAL: 'DAl' };
    const name = (key) => PRETTY[key] || key[0] + key.slice(1).toLowerCase();

    // counts over exactly the columns the benchmark uses, so the density lines up with the scan's row
    const cols = D.cols.map((c) => c.key);
    const raw = cols.map((k) => SHAPE[k] || 0);
    const scale = N / raw.reduce((a, v) => a + v, 0);
    const counts = raw.map((v) => Math.round(v * scale));
    const peak = Math.max(...counts);
    const cw = COLS.w / cols.length;
    const X = (i) => COLS.x + i * cw;
    const H = (v) => (v / peak) * (COLS.base - COLS.top);
    const wt = cols.indexOf('LEU'), alt = cols.indexOf('TBU');

    css(`
      .deck-frame .mc-stage { inset: 19% 76.8% 23% 4.4%; }   /* the column the five copies live in */
      .mc-fig { position: absolute; inset: 0; pointer-events: none; }
      .mc-fig svg { display: block; width: 100%; height: 100%; }
      .mc-fig text { font-family: Lato, sans-serif; }
      .mc-fig .reveal-in { transform: none; }
      /* the replicates: each tile breathes while the bank is running */
      /* the identity each sampler produced, leaving for its bar. Timed against the same cycle the atoms
         run on, so a chip leaves just after that sampler's molecule has settled. */
      .mc-chip { opacity: 0; transform-box: fill-box; transform-origin: center; }
      .mc-run .mc-chip { animation: mc-fly var(--cycle) ease-in-out infinite var(--delay); }
      @keyframes mc-fly {
        0%, 56% { opacity: 0; transform: translate(0, 0); }
        63% { opacity: 1; transform: translate(0, 0); }
        93% { opacity: 1; transform: translate(var(--dx), var(--dy)); }
        100% { opacity: 0; transform: translate(var(--dx), var(--dy)); } }
      .mc-caption { position: absolute; left: 4.2%; top: 87%; width: 92%; font-size: var(--t-body); }
      .mc-caption div { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .5s; }
      .mc-caption div.in { opacity: 1; }
      .instant .mc-caption div { transition: none; }
    `);

    // ---- the identity each sampler hands over, flying from its slot to the top of its bar. The slots line
    // up with the five copies in the 3D stage, which is sized to the same rectangle.
    const py = (k) => PANEL.y + k * (PANEL.h + PANEL.gap);
    const panels = SHOWN.map((key, k) => {
      const i = cols.indexOf(key), cx = PANEL.x + PANEL.w + 34, cy = py(k) + PANEL.h / 2;
      const dx = X(i) + cw / 2 - cx, dy = COLS.base - H(counts[i]) - 22 - cy;
      return `<g class="mc-chip" style="--delay:${
          (-k * CYCLE / SHOWN.length).toFixed(2)}s; --cycle:${CYCLE}s; --dx:${dx.toFixed(0)}px;
          --dy:${dy.toFixed(0)}px">
        <rect x="${cx - 34}" y="${cy - 15}" width="68" height="30" rx="8" fill="${P.bg}"
          stroke="${canonical(key) ? P.muted : P.accent}" stroke-width="2"/>
        <text x="${cx}" y="${cy + 6}" font-size="18" font-weight="700" text-anchor="middle"
          fill="${canonical(key) ? P.fg : P.accent}">${esc(name(key))}</text></g>`;
    }).join('');
    const PROG = { x: PANEL.x, y: 712, w: PANEL.w, h: 16 };
    const progress = `<g class="reveal-in" data-from="1">
      <rect x="${PROG.x}" y="${PROG.y}" width="${PROG.w}" height="${PROG.h}" rx="8" fill="none"
        stroke="${P.detail}" stroke-width="1.5"/>
      <rect class="mc-bar" x="${PROG.x + 2}" y="${PROG.y + 2}" width="0" height="${PROG.h - 4}" rx="6"
        fill="${P.accent}"/>
      <text class="mc-count" x="${PROG.x}" y="${PROG.y - 14}" font-size="22" font-weight="700"
        fill="${P.fg}">0 / ${N.toLocaleString()}</text>
      <text x="${PROG.x}" y="${PROG.y + 40}" font-size="17" fill="${P.muted}">${
        esc(`${REPLICATES} parallel samplers, five shown`)}</text></g>`;

    // ---- the histogram over the benchmark's 40 amino acids
    const bars = cols.map((k, i) => `<rect class="mc-col" data-i="${i}" x="${(X(i) + 1.5).toFixed(1)}"
      y="${COLS.base}" width="${(cw - 3).toFixed(1)}" height="0" rx="2"
      fill="${canonical(k) ? P.muted : P.accent}"/>`).join('');
    const names = cols.map((k, i) => `<g transform="rotate(-90 ${(X(i) + cw / 2).toFixed(1)} ${COLS.base + 14})">
      <text class="reveal-in" data-from="1" x="${(X(i) + cw / 2).toFixed(1)}" y="${COLS.base + 14}"
        font-size="13" text-anchor="end" fill="${canonical(k) ? P.muted : P.fg}">${esc(name(k))}</text></g>`).join('');
    const axis = `<line class="reveal-in" data-from="1" x1="${COLS.x}" y1="${COLS.base}"
      x2="${COLS.x + COLS.w}" y2="${COLS.base}" stroke="${P.detail}" stroke-width="1.5"/>
      <text class="reveal-in" data-from="1" x="${COLS.x + COLS.w}" y="${COLS.top - 18}" font-size="18"
        text-anchor="end" fill="${P.muted}">${esc('sample count for each amino acid')}</text>`;

    // ---- steps 4 and 5: the two bars that make a score, and what the ranking is checked against
    const mark = (i, text, from) => `<g class="reveal-in" data-from="${from}">
      <rect x="${(X(i) - 1).toFixed(1)}" y="${(COLS.base - H(counts[i]) - 6).toFixed(1)}"
        width="${(cw + 2).toFixed(1)}" height="${(H(counts[i]) + 6).toFixed(1)}" fill="none"
        stroke="${P.fg}" stroke-width="2" rx="3"/>
      <text x="${(X(i) + cw / 2).toFixed(1)}" y="${(COLS.base - H(counts[i]) - 16).toFixed(1)}" font-size="16"
        font-weight="700" text-anchor="middle" fill="${P.fg}">${esc(text)}</text></g>`;
    const score = `${mark(wt, 'wild type', 4)}${mark(alt, 'a substitution', 4)}
      <text class="reveal-in" data-from="4" x="${COLS.x}" y="${COLS.top - 64}" font-size="24" fill="${P.fg}">
        ΔNLL(a) = −log p̂(a) + log p̂(a<tspan baseline-shift="sub" font-size="16">wt</tspan>)</text>
`;

    const CAPTIONS = {
      1: 'One site, with everything else fixed. Estimate probabilities by repeated sampling.',
      2: 'Identify each sampled amino acid, then count how often it appears.',
      3: 'Normalise the counts to estimate the density over the benchmark’s amino acids.',
    };

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('Estimating the learned density')}</h2>
      <div class="deck-stage turnable mc-stage"></div>
      <div class="mc-fig"><svg viewBox="0 0 1600 900">
        <text class="reveal-in" data-from="1" x="${PANEL.x}" y="${PANEL.y - 24}" font-size="20"
          fill="${P.fg}">${esc(`Leu${SITE}, pocket fixed`)}</text>
        ${panels}${progress}${axis}${bars}${names}${score}
      </svg></div>
      <div class="mc-caption">${Object.entries(CAPTIONS).map(([st, c]) =>
        `<div data-show="${st}">${esc(c)}</div>`).join('')}</div>`;

    const caps = [...frame.querySelectorAll('.mc-caption div')];
    const colEls = [...frame.querySelectorAll('.mc-col')];
    const barEl = frame.querySelector('.mc-bar');
    const countEl = frame.querySelector('.mc-count');

    // the draw so far: n samples in, bars at their share of n. A little decaying jitter early on, so the
    // counts look sampled rather than interpolated; at n = N it is exactly `counts`.
    const noise = counts.map((_, i) => Math.sin(i * 12.9898) * 43758.5453 % 1);
    const show = (n) => {
      const f = n / N;
      colEls.forEach((el, i) => {
        const jitter = (1 - f) * noise[i] * 0.22 * counts[i];
        const v = Math.max(0, counts[i] * f + (n > 0 ? jitter : 0));
        el.setAttribute('height', H(v).toFixed(1));
        el.setAttribute('y', (COLS.base - H(v)).toFixed(1));
      });
      barEl.setAttribute('width', (Math.max(0, (PROG.w - 4) * f)).toFixed(1));
      countEl.textContent = `${Math.round(n).toLocaleString()} / ${N.toLocaleString()}`;
    };

    let run = 0, now = 0;
    function tween(target, ms) {
      const id = ++run, from = now;
      if (!ms) { now = target; show(target); return Promise.resolve(); }
      const t0 = performance.now();
      return new Promise((done) => {
        const tick = (clock) => {
          if (id !== run) return done();
          const u = Math.min(1, Math.max(0, (clock - t0) / ms));   // a frame can be stamped before t0
          now = from + (target - from) * (1 - (1 - u) ** 2);
          show(now);
          if (u < 1) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
    }

    // ---- the five samplers, in 3D: one stage, five copies of the site, each on its own phase of the same
    // denoising motion as slide 8. Each copy ends on the residue its chip names — the geometries come from
    // tools/prep_residues_3d.py (data/residues3d.js), each built in its own backbone frame and dropped into
    // the frame Leu141's own N, Cα and C define, so they sit in the pocket the way that residue would. The
    // pocket behind them is the real MCL-1 atoms, the same in every copy, because it is the same site.
    // Nothing here is a sampled trajectory: it is slide 8's forward path run backwards, five times over.
    const pep = data.puma_mcl1.chains.B, A = pep.atoms, host = data.puma_mcl1.chains.A;
    const ri = pep.residues.findIndex((r) => r.num === +SITE);
    const idx = A.residue.flatMap((r, i) => (r === ri ? [i] : []));
    const named = (n) => idx.find((i) => A.names[i] === n);
    const pivot = A.xyz[named('CA')];
    const minus = (a, b) => a.map((v, k) => v - b[k]);
    const unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };
    const dot = (a, b) => a.reduce((t, v, k) => t + v * b[k], 0);
    // the same frame the prep tool writes its residues in: x to N, y to C in the N-Cα-C plane, z the cross
    const ex = unit(minus(A.xyz[named('N')], pivot));
    const ey = (() => { const v = minus(A.xyz[named('C')], pivot);
      return unit(v.map((q, k) => q - ex[k] * dot(v, ex))); })();
    const ez = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
    const place = (l) => [0, 1, 2].map((c) => l[0] * ex[c] + l[1] * ey[c] + l[2] * ez[c]);

    // the context behind every copy, identical in all five because it is the same site: the pocket in
    // ball-and-stick, and a stub of PUMA's helix as a cartoon — the same two things slide 8 shows, cropped
    // to what fits beside a molecule this small.
    const sideAtoms = idx.filter((i) => !['N', 'CA', 'C', 'O'].includes(A.names[i]));
    const sideMid = sideAtoms.reduce((a, i) => a.map((v, k) => v + A.xyz[i][k] / sideAtoms.length), [0, 0, 0]);
    const near = host.atoms.xyz.flatMap((q, i) => (Math.hypot(...minus(q, sideMid)) < POCKET ? [i] : []));
    const nearBonds = host.atoms.bonds.filter(([i, j]) => near.includes(i) && near.includes(j))
      .map(([i, j]) => [near.indexOf(i), near.indexOf(j)]);
    const lo = Math.max(0, ri - HELIX), hi = Math.min(pep.ca.length, ri + HELIX + 1);
    const stub = { ca: pep.ca.slice(lo, hi), ss: pep.ss.slice(lo, hi), dir: pep.dir.slice(lo, hi), breaks: [] };

    const view = Deck.turntable(frame.querySelector('.mc-stage'),
      { radius: (SHOWN.length * PITCH / 2 + 0.8) * SCALE, scale: SCALE, rock: 0.18, tilt: 0.1 });
    const T = window.ManimWeb.THREE;

    // Each copy is turned so the helix lies across the slot and the side chain points up out of it: five
    // helices stacked end-on would run into each other, and this way each slot reads on its own.
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const along = unit(minus(pep.ca[hi - 1], pep.ca[lo]));
    const out = (() => { const v = minus(sideMid, pivot);
      return unit(v.map((q, k) => q - along[k] * dot(v, along))); })();
    const turn = new T.Matrix4().makeBasis(new T.Vector3(...along),
      new T.Vector3(...cross3(out, along)), new T.Vector3(...out)).transpose();

    // the cartoon is built once and cloned into each copy: same geometry, same material, five transforms
    const mats = { stub: new T.MeshStandardMaterial({ color: new T.Color(P.accent), transparent: true,
      opacity: 0.38, depthWrite: false }) };
    const toon = Deck.cartoon(stub, { material: mats.stub });
    let seed = 20260601;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const copies = SHOWN.map((key, k) => {
      const R = data.residues3d.residues.find((r) => r.label === name(key));
      const xyz = R.xyz.map(place);                       // the residue, about its Cα, in the site's frame
      const move = xyz.map((_, i) => i).filter((i) => i !== R.ca);
      const g = new T.Group();
      g.position.set(0, 0, (SHOWN.length - 1) / 2 * PITCH - k * PITCH);    // z is up on screen
      g.setRotationFromMatrix(turn);
      const ribbon = toon.mesh.clone();
      ribbon.position.set(-pivot[0], -pivot[1], -pivot[2]);
      g.add(ribbon);
      const context = Deck.ballStick(near.map((i) => minus(host.atoms.xyz[i], pivot)),
        near.map(() => new T.Color(P.muted)), nearBonds, { atom: 0.2, bond: 0.07 });
      context.opacity(0.28);
      const clean = Deck.ballStick(xyz, Deck.elementColours(R.elements, P, P.accent),
        R.bonds.map(([i, j]) => [i, j]), { atom: 0.42, bond: 0.15 });
      const noisy = Deck.ballStick(move.map((i) => xyz[i]), move.map(() => new T.Color(P.fg)), [],
        { atom: 0.46, bond: 0.15 });
      g.add(context.group, clean.group, noisy.group);
      view.model.add(g);
      return { xyz, move, context, clean, noisy, eps: move.map(() => [gauss(), gauss(), gauss()]) };
    });

    // t = 0 is the molecule, t = 1 is the cloud it came from
    const atoms3d = (c, t) => {
      const abar = Math.cos((Math.PI / 2) * t) ** 2;
      const a = Math.sqrt(abar), b = Math.sqrt(1 - abar) * SIGMA;
      const moved = c.move.map((i, m) => c.xyz[i].map((v, d) => a * v + b * c.eps[m][d]));
      const where = new Map(c.move.map((i, m) => [i, moved[m]]));
      c.clean.put(c.xyz.map((_, i) => where.get(i) || [0, 0, 0]));
      c.noisy.put(moved);
      c.clean.opacity(Math.max(0, 1 - t) ** 0.7);
      c.noisy.opacity(t ** 0.7);
    };
    // one draw: walk back from the cloud, hold the molecule while its identity leaves, then start again
    const phaseT = (u) => (u < 0.5 ? 1 - (u / 0.5) ** 0.8 : (u < 0.9 ? 0 : (u - 0.9) / 0.1));
    const paint = (u) => {
      copies.forEach((c, k) => atoms3d(c, phaseT(((u + k / SHOWN.length) % 1 + 1) % 1)));
      view.dirty();
    };

    let spin = 0;
    function cycle(on) {
      cancelAnimationFrame(spin);
      if (!on) return;
      const t0 = performance.now();
      const tick = (clock) => {
        paint(((clock - t0) / 1000 / CYCLE) % 1);
        spin = requestAnimationFrame(tick);
      };
      spin = requestAnimationFrame(tick);
    }

    show(0);
    paint(0);
    return {
      enter(step, animate) {
        frame.classList.toggle('instant', !animate);
        void frame.offsetWidth;
        frame.classList.toggle('mc-run', step === 2);   // the samplers only run while they are being shown
        caps.forEach((el) => el.classList.toggle('in', +el.dataset.show === step));
        Deck.show(frame, step, animate);
        view.start();
        cycle(step === 2);
        if (step !== 2) copies.forEach((c) => atoms3d(c, step === 1 ? 1 : 0));   // waiting, or settled
        view.dirty();
        return tween(step === 1 ? 0 : N, animate && step === 2 ? 3200 : 0);
      },
      leave() { frame.classList.remove('mc-run'); cycle(false); view.stop(); },
      freeze: view.render,
      destroy() {
        run++;
        cycle(false);
        copies.forEach((c) => { c.clean.dispose(); c.noisy.dispose(); c.context.dispose(); });
        toon.dispose();
        Object.values(mats).forEach((m) => m.dispose());
        view.dispose();
      },
    };
  },
});
}
