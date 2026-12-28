// Why any of this matters in practice: a peptide bound in a groove (the PUMA BH3 peptide on MCL-1, PDB 2ROC,
// data/puma_mcl1.js via tools/prep_complex.py). Side chains do the binding, and side chains are what peptide
// chemistry changes — very often to something non-canonical. Nothing here is generated: these are the
// deposited coordinates.
//
// Steps: 1 the complex · 2 the peptide's side chains · 3 in a little, with the host quietened: the side chains
// are the handles. (Earlier versions went in on one residue and deleted it; that detail now lives on the scan
// slide, which does the same thing with data.)
{
const SCALE = 0.11;          // scene units per Å (the complex is ~28 Å in radius, so ~3.1 units)

Deck.slide('task', {
  steps: 3,
  interactive: true,
  smoothBack: true,
  notes: 'PUMA, a 27-residue helical peptide, bound to MCL-1 (PDB 2ROC, the first NMR model). The point of the '
    + 'slide is where peptide chemistry actually works: the backbone holds the helix, a handful of side chains '
    + 'sit in the groove and do the binding, and those side chains are what gets changed. Non-canonical ones '
    + 'are routine in peptide drugs — Aib to stabilise a helix (it is in semaglutide), N-methylation and '
    + 'D-residues to survive proteases, unusual aromatics to fill a pocket. That is the design space this talk '
    + 'is about, and the next slide is an assay that measured all of it at once. Drag to turn the complex.',

  mount(frame, { palette: P, data, css, esc }) {
    const D = data.puma_mcl1;
    const pep = D.chains.B, host = D.chains.A;
    const atoms = pep.atoms;

    css(`.ta-col { --col-left: 58.5%; --col-top: 21%; --col-gap: calc(2.2 * var(--u)); }
      .deck-frame .ta-stage { right: 40%; }`);
    frame.innerHTML = `
      <div class="deck-stage turnable ta-stage"></div>
      <h2 class="deck-heading reveal-in in">${esc('Engineering peptide–receptor binding')}</h2>
      ${Deck.points([
        { title: 'The natural peptide needs improvement',
          sub: `PUMA, ${pep.ca.length} residues, in MCL-1 · PDB 2ROC`, from: 1 },
        { title: 'Side chains form non-covalent contacts',
          sub: 'the backbone holds the helix', from: 2 },
        { title: 'Which NCAA should replace each residue?', from: 3 },
      ], { className: 'ta-col' })}
      <p class="deck-caption deck-detail reveal-in" data-from="1">${esc(
        'Deposited structure. Drag to turn, scroll to zoom.')}</p>`;

    const view = Deck.turntable(frame.querySelector('.ta-stage'), { radius: D.radius * SCALE, scale: SCALE, rock: 0.35 });
    const T = window.ManimWeb.THREE;

    // the two cartoons: MCL-1 quiet, the peptide in the accent colour. Their own materials, so they can fade.
    const mats = { host: new T.MeshStandardMaterial({ color: new T.Color(P.neutral), transparent: true }),
                   pep: new T.MeshStandardMaterial({ color: new T.Color(P.accent), transparent: true }) };
    const toons = { host: Deck.cartoon(host, { material: mats.host }), pep: Deck.cartoon(pep, { material: mats.pep }) };
    for (const t of Object.values(toons)) view.model.add(t.mesh);

    // the peptide's heavy atoms, ball-and-stick, in Å inside view.model (which is scaled into the scene)
    const sticks = {
      peptide: Deck.ballStick(atoms.xyz, Deck.elementColours(atoms.elements, P, P.accent), atoms.bonds,
        { atom: 0.32, bond: 0.11 }),
    };
    for (const s of Object.values(sticks)) view.model.add(s.group);

    // opacity per step: everything is set from the step, never nudged, so jumping in is the same as clicking in
    const WANT = {
      1: { host: 1, pep: 1, peptide: 0 },
      2: { host: 1, pep: 1, peptide: 1 },
      3: { host: 0.35, pep: 1, peptide: 1 },
    };
    // MCL-1's centroid is the origin, so the peptide's own centroid points out of the groove: looking from
    // there shows the peptide rather than the back of the protein.
    const centre = pep.ca.reduce((a, c) => a.map((v, k) => v + c[k] / pep.ca.length), [0, 0, 0]);
    const n = Math.hypot(...centre);
    const fromPeptide = centre.map((v) => v / n);
    const CAMERA = { 1: [1, 0], 2: [1, 0], 3: [1.25, 1] };   // [zoom, centred on the peptide?]

    let fade = 0;   // a running fade, so a quick second click does not leave two of them fighting
    function paint(want, ms) {
      const id = ++fade;
      const from = { host: mats.host.opacity, pep: mats.pep.opacity,
        ...Object.fromEntries(Object.keys(sticks).map((k) => [k, sticks[k].group.userData.a ?? 0])) };
      const at = (e) => {
        const v = (k) => from[k] + (want[k] - from[k]) * e;
        for (const k of ['host', 'pep']) {
          mats[k].opacity = v(k);
          mats[k].depthWrite = v(k) > 0.99;
          toons[k].mesh.visible = v(k) > 0.004;
        }
        for (const k of Object.keys(sticks)) { sticks[k].opacity(v(k)); sticks[k].group.userData.a = v(k); }
        view.dirty();
      };
      if (!ms) { at(1); return; }
      const t0 = performance.now();
      const tick = (now) => {
        if (id !== fade) return;
        const t = Math.min(1, (now - t0) / ms);
        at(t * t * (3 - 2 * t));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    return {
      enter(step, animate) {
        view.start();
        Deck.show(frame, step, animate);
        const ms = animate ? (animate === 'back' ? 450 : 900) : 0;
        paint(WANT[step], ms);
        const [zoom, onPeptide] = CAMERA[step];
        return view.focus(onPeptide ? centre : [0, 0, 0], zoom, ms, { from: fromPeptide });
      },
      leave: view.stop,
      freeze: view.render,
      destroy() {
        for (const t of Object.values(toons)) t.dispose();
        for (const m of Object.values(mats)) m.dispose();
        for (const s of Object.values(sticks)) s.dispose();
        view.dispose();
      },
    };
  },
});
}
