// The canonical sanity check, built up from the proteins themselves: twenty-five ProteinGym deep mutational
// scans, each a real structure (AlphaFold models, tools/prep_protein.py → data/pg_structures.js), which
// settle into a row beneath the published figure, one under each assay name, and stay there.
//
// Steps: 1 the 25 structures, in a grid · 2 they settle into a row along the bottom and the figure arrives
// above them, each structure under the assay it belongs to. (Two further click-steps carried captions that
// are gone; with nothing left to change, the slide ends at 2.)
//
// The figure is the matplotlib export, inlined by tools/prep_svg.py with its black ink turned into
// currentColor so it reads in both themes. It is placed in a box of its own exact aspect ratio, so a column
// in the figure's coordinates (its markers sit at x = 127, 173.6, … 1245.6 of a 1561-unit width) lands at a
// known place on the slide — which is what lets the structures line up with it. A rebuild of the chart from
// recovered points lives in data/proteingym_dots.js and tools/prep_svg_scatter.py; the published figure is
// what we show.
{
// where the figure sits, in the slide's own 1600 x 900 units, at its native aspect (1561 x 699.22)
const FIG = { x: 190, y: 128, w: 1220 };
const SVG = { w: 1561.00044, h: 699.222112, first: 126.969, step: 46.611 };
const toX = (i) => FIG.x + (SVG.first + i * SVG.step) * (FIG.w / SVG.w);
const GRID = { cols: 7, size: 124, x: 800, y: 400 };   // the 25 structures, before they move
// The strip under the figure, one slot per assay name. dx nudges the whole row left: a structure centred on
// its dot column reads as sitting right of the name, because the tick labels are rotated and their ink
// trails down-LEFT of the tick (measured: a label's centre of ink is 11-15 slide units left of its column).
const ROW = { y: 714, size: 36, dx: -13 };
// The stage is sized so that putting a thing at (x, z) inside view.model puts it at (x, z) in the slide's
// own 1600 x 900 units — the camera frames exactly that box. (A scene a thousand units across would fall
// outside the camera's far plane, so view.model carries the shrink instead.)
const VB = 0.005;                                      // scene units per unit of the slide
const STAGE = { radius: 900 * VB / 2.3 };

Deck.slide('proteingym', {
  steps: 2,
  notes: 'A sanity check on somebody else\'s benchmark: 25 ProteinGym deep mutational scans, all canonical '
    + 'single mutants, which is the task the vocabulary models were built for. The structures are the '
    + 'AlphaFold models of the 25 assayed proteins — they are there to make the point that these are 25 '
    + 'different proteins, not 25 numbers. The grey cloud is nine models: MSA-Transformer (ensemble), '
    + 'ESM2-15B, Progen2-xlarge, ProtGPT2, Tranception-L, MIF-ST, ESM-IF1, ProteinMPNN and SaProt-650M. We '
    + 'land inside that cloud rather than at the top of it, which is the honest reading and is the point of '
    + 'showing it: a model that spends its capacity on atoms does not fall over on the task the sequence '
    + 'models own. PepINVENT is the only other method here that can score a non-canonical substitution at '
    + 'all, and on this canonical benchmark it sits at the bottom.',

  mount(frame, { palette: P, data, css, esc }) {
    const S = data.pg_structures;
    const names = Object.keys(S);

    css(`
      /* The stage itself takes no input: a drag of the camera, or a wheel, would slide the structures off
         the columns they land on. The sheet over it turns the models instead, which cannot. */
      .pg-stage { position: absolute; inset: 0; pointer-events: none; }
      .pg-grab { position: absolute; inset: 0; cursor: grab; touch-action: none; }
      .pg-grab:active { cursor: grabbing; }
      /* the figure's own box, at its own aspect, so the columns land where the structures do */
      .pg-fig { position: absolute; left: ${(100 * FIG.x / 1600).toFixed(2)}%;
        width: ${(100 * FIG.w / 1600).toFixed(2)}%; top: ${(100 * FIG.y / 900).toFixed(2)}%;
        aspect-ratio: ${SVG.w} / ${SVG.h}; color: var(--fg); }
      .pg-fig svg { display: block; width: 100%; height: 100%; }
      .pg-caption { position: absolute; left: 4.2%; top: 87%; width: 92%; font-size: var(--t-body); }
      .pg-caption div { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .5s; }
      .pg-caption div.in { opacity: 1; }
      .instant .pg-caption div { transition: none; }
    `);

    const CAPTIONS = {
      1: `Canonical deep mutational scans of ${names.length} proteins.`,
      2: 'ProteinGym benchmarks models that use the twenty canonical amino acids.',
    };

    frame.innerHTML = `
      <div class="deck-stage pg-stage"></div>
      <div class="pg-grab"></div>
      <div class="pg-fig reveal-in" data-from="2">${data.proteingym.svg}</div>
      <h2 class="deck-heading reveal-in in">${esc('Competitive performance on canonical DMS')}</h2>
      <div class="pg-caption">${Object.entries(CAPTIONS).map(([st, c]) =>
        `<div data-show="${st}">${esc(c)}</div>`).join('')}</div>`;

    // ---- the structures: one stage, 25 cartoons, each normalised to the same size on screen
    const view = Deck.turntable(frame.querySelector('.pg-stage'),
      { radius: STAGE.radius, scale: VB, rock: 0, tilt: 0,
        // the ink is sized in screen pixels, so at this size a full-strength outline swallows the ribbon
        look: { outline: { width: 1, strength: 0.5 } } });
    const T = window.ManimWeb.THREE;
    const mat = new T.MeshStandardMaterial({ color: new T.Color(P.accent), transparent: true });
    const models = names.map((n, i) => {
      const d = S[n];
      // the ribbon is sized to the protein, not to life: a thin one reads as a wire at this size
      const toon = Deck.cartoon(d, { material: mat, size: Math.max(0.9, d.radius / 15) });
      const g = new T.Group();
      g.add(toon.mesh);
      view.model.add(g);
      const col = i % GRID.cols, row = Math.floor(i / GRID.cols);
      const wide = (Math.min(GRID.cols, names.length - row * GRID.cols) - 1) / 2;
      return {
        toon,
        grid: { x: GRID.x + (col - wide) * GRID.size - 800, z: 450 - (GRID.y + (row - 1.6) * GRID.size),
                k: GRID.size * 0.48 / d.radius },
        axis: { x: toX(i) + ROW.dx - 800, z: 450 - ROW.y, k: ROW.size * 0.5 / d.radius },
        g,
      };
    });
    const put = (u) => {           // u = 0 in the grid, 1 in the row under the names
      models.forEach(({ g, grid, axis: a }) => {
        g.position.set(grid.x + (a.x - grid.x) * u, 0, grid.z + (a.z - grid.z) * u);
        g.scale.setScalar(grid.k + (a.k - grid.k) * u);
      });
      view.dirty();
    };

    // ---- turning them: every model spins about its own axis, so each one stays over its column. A gentle
    // rock while nobody is touching it, a drag to turn all 25 together, and a click still steps the deck.
    const ROCK = 0.32;
    const grab = frame.querySelector('.pg-grab');
    let yaw = 0, pitch = 0, drag = null, moved = false, held = false, waking = 0, phase = 0, spin = 0, last = 0;
    const turn = (ms) => {
      const dt = Math.min(0.1, (ms - last) / 1000);
      last = ms;
      if (!held && ms > waking) phase += dt * 0.45;
      models.forEach(({ g }, i) => g.rotation.set(pitch, 0, yaw + ROCK * Math.sin(phase + i * 0.5)));
      view.dirty();
      spin = requestAnimationFrame(turn);
    };
    const rock = (on) => {
      cancelAnimationFrame(spin);
      spin = 0;
      if (on) { last = performance.now(); spin = requestAnimationFrame(turn); }
    };
    grab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, k: 6 / grab.getBoundingClientRect().width };
      moved = false;
      held = true;
      grab.setPointerCapture(e.pointerId);
    });
    grab.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      yaw += dx * drag.k;
      pitch = Math.min(1.2, Math.max(-1.2, pitch + dy * drag.k));
      Object.assign(drag, { x: e.clientX, y: e.clientY });
    });
    const release = () => { drag = null; held = false; waking = performance.now() + 1500; };
    grab.addEventListener('pointerup', release);
    grab.addEventListener('pointercancel', release);
    // a press that moved is a turn, not a click: the deck should not step on it
    grab.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); moved = false; } }, true);

    let run = 0, now = 0;
    function tween(target, ms) {
      const id = ++run, from = now;
      if (!ms) { now = target; put(target); return Promise.resolve(); }
      const t0 = performance.now();
      return new Promise((done) => {
        const tick = (clock) => {
          if (id !== run) return done();
          const u = Math.min(1, Math.max(0, (clock - t0) / ms));   // a frame can be stamped before t0
          now = from + (target - from) * (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
          put(now);
          if (u < 1) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
    }

    const caps = [...frame.querySelectorAll('.pg-caption div')];
    put(0);
    return {
      enter(step, animate) {
        frame.classList.toggle('instant', !animate);
        void frame.offsetWidth;
        caps.forEach((el) => el.classList.toggle('in', +el.dataset.show === step));
        Deck.show(frame, step, animate);
        view.start();
        view.dirty();
        rock(true);                // they stay under the names, turning, for the rest of the slide
        return tween(step >= 2 ? 1 : 0, animate && step === 2 ? 1400 : 0);
      },
      leave() { rock(false); view.stop(); },
      freeze: view.render,
      destroy() {
        run++;
        rock(false);
        models.forEach((m) => m.toon.dispose());
        mat.dispose();
        view.dispose();
      },
    };
  },
});
}
