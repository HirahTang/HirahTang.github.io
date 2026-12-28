// The diffusion process, on the molecule itself: Leu141 of the PUMA peptide, in its pocket on MCL-1 (PDB 2ROC,
// data/puma_mcl1.js). The residue dissolves into a Gaussian cloud and is walked back. What moves is everything
// but the Cα — the side chain and the residue's own N, C and O; the Cα is pinned, and the pocket and the rest
// of the peptide never move. That is the model's own split: the Cα anchors the residue, everything else is
// generated. The walk back therefore ends on a whole amino acid, bonds and all, not a loose side chain.
//
// What is real and what is not: the atoms, the backbone and the pocket are deposited coordinates, and the
// forward path is the real forward process (a cosine schedule applied to those coordinates, with a fixed seed
// so it looks the same every time). The reverse here is that same path run backwards — it is what the network
// is trained to approximate, not a sampled trajectory. A render of an actual sample at this very position
// exists (renders/animations_geo/PUMA_pos141_tBu.mp4 in the Zealand deck) if a real trajectory is wanted.
//
// Steps: 1 the residue as deposited · 2 part way out: coordinates drifting, types and bonds dissolving ·
// 3 pure noise · 4 back again, in one sweep: a complete amino acid.
{
const SCALE = 0.11;          // scene units per Å
const SITE = 141;            // Leu141, the position the scan slide reads out
const ANCHOR = 'CA';         // the one atom that is held: everything else in the residue is generated
const POCKET = 7.5;          // Å: how much of MCL-1 to draw around the site
const SIGMA = 3.0;           // Å: the width of the Gaussian the coordinates end up in
const STEP_T = { 1: 0, 2: 0.55, 3: 1, 4: 0 };    // how far along the forward path each step stands
const VIRTUAL = 6;           // the padding nodes the model also has to place — "no atom" slots (slide 10)

Deck.slide('diffusion', {
  steps: 4,
  interactive: true,
  smoothBack: true,
  notes: 'The forward process destroys the residue: Gaussian noise on the coordinates, and the atom types and '
    + 'bonds walking to a uniform distribution over the categories. Everything but the Cα takes part — the '
    + 'side chain and the residue\'s own N, C and O — which is why the walk back ends on a whole amino acid '
    + 'rather than a loose side chain. The Cα is pinned: it is the anchor that says where the residue is. '
    + 'Training learns the reverse — given a noised residue, that pinned Cα and a fixed pocket, predict the '
    + 'clean coordinates and the clean types. At sampling time that reverse is run from pure noise, 20 steps with DPM-Solver++ and CTMC '
    + 'rather than the 500 of the plain sampler. Note what never moves: the backbone and the pocket condition '
    + 'every step. The reverse you see here is the forward path run backwards, not a sampled trajectory — '
    + 'honest framing matters, and there is a real sampled render of this exact position if we want it. The '
    + 'paler spheres in the cloud are padding: the model starts from a fixed number of nodes, more than the '
    + 'residue needs, and the extra ones resolve to a NOATOM type. That is how one model handles residues of '
    + 'different sizes without being told which one it is building.',

  mount(frame, { palette: P, data, css, esc }) {
    const D = data.puma_mcl1;
    const pep = D.chains.B, host = D.chains.A;
    const ri = pep.residues.findIndex((r) => r.num === SITE);
    const atoms = pep.atoms;
    const mine = atoms.residue.flatMap((r, i) => (r === ri ? [i] : []));
    const anchor = mine.find((i) => atoms.names[i] === ANCHOR);
    const moving = mine.filter((i) => i !== anchor);          // N, C, O and the whole side chain
    const pivot = atoms.xyz[anchor];
    const centre = mine.reduce((a, i) => a.map((v, k) => v + atoms.xyz[i][k] / mine.length), [0, 0, 0]);
    const near = (p) => Math.hypot(...p.map((v, k) => v - centre[k])) < POCKET;
    const pocket = host.atoms.xyz.flatMap((p, i) => (near(p) ? [i] : []));
    const pocketBonds = host.atoms.bonds.filter(([i, j]) => near(host.atoms.xyz[i]) && near(host.atoms.xyz[j]))
      .map(([i, j]) => [pocket.indexOf(i), pocket.indexOf(j)]);

    css(`.df-col { --col-left: 57%; --col-top: 23%; --col-gap: calc(2 * var(--u)); }
      .deck-frame .df-stage { right: 41%; }
      /* the lead has to stop short of the points column, which starts at 57% */
      .deck-frame .df-lead { width: 48%; }`);
    frame.innerHTML = `
      <div class="deck-stage turnable df-stage"></div>
      <h2 class="deck-heading reveal-in in">${esc('One model for canonical and non-canonical amino acids')}</h2>
      <p class="deck-lead df-lead reveal-in in">${esc('Rebuild amino acids atom by atom.')}</p>
      ${Deck.points([
        { title: `${pep.residues[ri].name}${SITE} in its pocket`, sub: 'the Cα and pocket stay fixed',
          from: 1 },
        { title: 'Forward: add noise', sub: 'coordinates, atom types and bonds become noisy', from: 2 },
        { title: 'Pure noise', sub: 'a Gaussian cloud with extra slots for variable residue size', from: 3 },
        { title: 'Reverse: rebuild the amino acid', from: 4 },
      ], { className: 'df-col' })}
      <p class="deck-caption deck-detail reveal-in" data-from="1">${esc(
        'Forward diffusion on deposited coordinates. The reverse animation retraces this path. Drag to rotate.')}</p>`;

    const view = Deck.turntable(frame.querySelector('.df-stage'), { radius: D.radius * SCALE, scale: SCALE, rock: 0.25 });
    const T = window.ManimWeb.THREE;

    // context: both cartoons, quiet, and the pocket in ball-and-stick. None of it ever moves.
    const mats = { host: new T.MeshStandardMaterial({ color: new T.Color(P.neutral), transparent: true,
                     opacity: 0.07, depthWrite: false }),
                   pep: new T.MeshStandardMaterial({ color: new T.Color(P.accent), transparent: true,
                     opacity: 0.22, depthWrite: false }) };
    const toons = { host: Deck.cartoon(host, { material: mats.host }), pep: Deck.cartoon(pep, { material: mats.pep }) };
    for (const t of Object.values(toons)) view.model.add(t.mesh);

    const stick = (xyz, elements, bonds, carbon) =>
      Deck.ballStick(xyz, Deck.elementColours(elements, P, carbon), bonds, { atom: 0.32, bond: 0.11 });
    const sub = (list, bonds) => bonds.filter(([i, j]) => list.includes(i) && list.includes(j))
      .map(([i, j]) => [list.indexOf(i), list.indexOf(j)]);
    const pick = (list) => ({ xyz: list.map((i) => atoms.xyz[i]), el: list.map((i) => atoms.elements[i]) });

    const fixed = {
      pocket: Deck.ballStick(pocket.map((i) => host.atoms.xyz[i]),
        Deck.elementColours(pocket.map((i) => host.atoms.elements[i]), P, P.muted), pocketBonds,
        { atom: 0.22, bond: 0.08 }),
      // the Cα, alone: it is the only atom of the residue that is not generated, and it stays put and visible
      anchor: stick([pivot], [atoms.elements[anchor]], [], P.accent),
    };
    fixed.pocket.opacity(0.32);
    for (const s of Object.values(fixed)) view.model.add(s.group);

    // the residue, twice over: whole (element colours, every bond, Cα included — so the clean end of the walk
    // is a complete amino acid) and as noise (one colour, no bonds, Cα left out since it never moves). Both are
    // moved every frame, and one fades into the other as the noise grows.
    const clean = stick(pick(mine).xyz, pick(mine).el, sub(mine, atoms.bonds), P.accent);
    const noisy = Deck.ballStick(pick(moving).xyz, moving.map(() => new T.Color(P.fg)), [],
      { atom: 0.36, bond: 0.11 });
    // and the padding: nodes that start at the side chain's centre of mass and end up meaning "no atom", so
    // they exist under noise and are gone by the time the side chain is back (the virtual-nodes slide explains)
    const ghost = Deck.ballStick([...Array(VIRTUAL)].map(() => pivot),
      [...Array(VIRTUAL)].map(() => new T.Color(P.muted)), [], { atom: 0.28, bond: 0.11 });
    view.model.add(clean.group, noisy.group, ghost.group);

    // one fixed draw of the noise, so the cloud looks the same every time the slide is shown
    let seed = 20240517;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const eps = moving.map(() => [gauss(), gauss(), gauss()]);
    const veps = [...Array(VIRTUAL)].map(() => [gauss(), gauss(), gauss()]);

    // the forward path: a cosine schedule, the coordinates blooming out of the Cα the residue hangs off
    const place = (t) => {
      const abar = Math.cos((Math.PI / 2) * t) ** 2;
      const a = Math.sqrt(abar), b = Math.sqrt(1 - abar) * SIGMA;
      const moved = moving.map((i, k) => atoms.xyz[i].map((v, c) => pivot[c] + a * (v - pivot[c]) + b * eps[k][c]));
      const where = new Map(moving.map((i, k) => [i, moved[k]]));
      return {
        moved,
        whole: mine.map((i) => where.get(i) || pivot),        // the residue, Cα in its place
        virtual: veps.map((e) => pivot.map((c, k) => c + b * e[k])),
      };
    };
    const at = (t) => {
      const xyz = place(t);
      clean.put(xyz.whole);
      noisy.put(xyz.moved);
      ghost.put(xyz.virtual);
      clean.opacity(Math.max(0, 1 - t) ** 0.7);      // the bonds stretch, then go
      noisy.opacity(t ** 0.7);
      ghost.opacity(0.75 * t ** 1.2);
      view.dirty();
    };

    let now = STEP_T[1], run = 0;
    function tween(target, ms) {
      const id = ++run, from = now;
      if (!ms) { now = target; at(target); return Promise.resolve(); }
      const t0 = performance.now();
      return new Promise((done) => {
        const tick = (clock) => {
          if (id !== run) return done();
          const u = Math.min(1, Math.max(0, (clock - t0) / ms));   // a frame can be stamped before t0
          const e = u * u * (3 - 2 * u);
          now = from + (target - from) * e;
          at(now);
          if (u < 1) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
    }

    at(now);
    view.focus(centre, 3, 0, { from: centre.map((v) => v / Math.hypot(...centre)) });
    return {
      enter(step, animate) {
        view.start();
        Deck.show(frame, step, animate);
        // the walk back is the point of the slide, so it is given longer than a forward click
        const ms = animate ? (animate === 'back' ? 500 : (step === 4 ? 2200 : 1100)) : 0;
        return tween(STEP_T[step], ms);
      },
      leave: view.stop,
      freeze: view.render,
      destroy() {
        run++;
        for (const t of Object.values(toons)) t.dispose();
        for (const m of Object.values(mats)) m.dispose();
        for (const s of Object.values(fixed)) s.dispose();
        clean.dispose();
        noisy.dispose();
        ghost.dispose();
        view.dispose();
      },
    };
  },
});
}
