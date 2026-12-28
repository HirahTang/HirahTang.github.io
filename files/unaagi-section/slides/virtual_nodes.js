// How a model with a fixed node count generates side chains of different sizes. The graph always has N_max
// nodes; some of them are typed NOATOM and dropped at the end, so the atom count is itself something the model
// decides. Training and sampling do this differently, and the slide keeps them apart.
//
// Steps: 1 the problem · 2 training: pad at the centre of mass · 3 sampling: draw N_max from a blob at Cα ·
// 4 what comes off at the end.
{
const POINTS = [
  { title: 'Glycine has none, tryptophan has ten', sub: 'the atom count is part of the answer', from: 1 },
  { title: 'Training: pad to N<sub>max</sub>', sub: 'n<sub>virt</sub> ~ U(0, N<sub>max</sub>) spare nodes at the centre of mass, typed NOATOM', html: true, from: 2 },
  { title: 'Sampling: start from N<sub>max</sub>', sub: 'every node drawn from a Gaussian around Cα', html: true, from: 3 },
  { title: 'Drop the NOATOM nodes', sub: 'the size is whatever it settled on', from: 4 },
];

Deck.slide('virtual-nodes', {
  steps: 4,
  notes: 'This is the piece that makes the vocabulary-free claim work. A fixed-size graph with a NOATOM type and '
    + 'NOBOND edges lets one model cover every side-chain size: during training we inject a uniform number of '
    + 'virtual nodes at the centre of mass so the network learns to label them; at sampling time we start from '
    + 'N_max nodes drawn around Cα and let it decide how many are real. No separate size predictor, no empirical '
    + 'size distribution to fit.',

  mount(frame, { palette: P, css, esc }) {
    css(`
      .vn-fig text { font-family: Lato, sans-serif; }
      .vn-fig .reveal-in { transform: none; }
      .vn-col { --col-left: 55%; --col-top: 19%; --col-gap: calc(2 * var(--u)); }
      .deck-frame .vn-figure { right: 46%; }
    `);
    const real = (x, y, from) => `<circle class="reveal-in" data-from="${from}" cx="${x}" cy="${y}" r="12"
      fill="${P.bg}" stroke="${P.accent}" stroke-width="2.6"/>`;
    const virt = (x, y, from) => `<circle class="reveal-in" data-from="${from}" cx="${x}" cy="${y}" r="11"
      fill="none" stroke="${P.muted}" stroke-width="2" stroke-dasharray="4 3.5"/>`;
    const bond = (a, b, from) => `<line class="reveal-in" data-from="${from}" x1="${a[0]}" y1="${a[1]}"
      x2="${b[0]}" y2="${b[1]}" stroke="${P.accent}" stroke-width="2.6"/>`;
    const caption = (x, y, text, colour, from) => `<text class="reveal-in" data-from="${from}" x="${x}" y="${y}"
      font-size="19" fill="${colour}">${esc(text)}</text>`;

    // a four-atom side chain hanging off Cα, the same chain in both rows
    const CA = [60, 92], chain = [[108, 62], [156, 96], [204, 66], [252, 100]];
    const row = (dy, from) => [
      bond([CA[0], CA[1] + dy], [chain[0][0], chain[0][1] + dy], from),
      ...chain.slice(1).map((p, i) => bond([chain[i][0], chain[i][1] + dy], [p[0], p[1] + dy], from)),
      ...chain.map((p) => real(p[0], p[1] + dy, from)),
      `<circle class="reveal-in" data-from="${from}" cx="${CA[0]}" cy="${CA[1] + dy}" r="12" fill="${P.muted}"
        fill-opacity=".25" stroke="${P.muted}" stroke-width="2.4"/>`,
      caption(CA[0] - 10, CA[1] + dy + 36, 'Cα', P.muted, from),
    ].join('');

    // training: virtual nodes stacked at the centre of mass of the real ones
    const com = [chain.reduce((s, p) => s + p[0], 0) / 4, chain.reduce((s, p) => s + p[1], 0) / 4];
    const ring = Array.from({ length: 4 }, (_, k) => {
      const a = (2 * Math.PI * k) / 4 - Math.PI / 4;
      return [com[0] + 21 * Math.cos(a), com[1] + 21 * Math.sin(a)];
    });
    // sampling: N_max nodes scattered in a blob around Cα
    const blob = Array.from({ length: 9 }, (_, k) => {
      const a = (2 * Math.PI * k) / 9 + 0.4, r = 28 + 20 * ((k * 37) % 5) / 4;
      return [168 + r * Math.cos(a), 252 + r * Math.sin(a) * 0.8];
    });

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('A side chain is not a fixed number of atoms')}</h2>
      <div class="deck-figure vn-figure vn-fig"><svg viewBox="0 0 330 350">
        ${row(0, 1)}
        ${ring.map((p) => virt(p[0], p[1] - 0, 2)).join('')}
        ${caption(18, 18, 'training · pad at the centre of mass', P.muted, 2)}
        <line class="reveal-in" data-from="2" x1="12" y1="152" x2="318" y2="152" stroke="${P.muted}"
          stroke-width="1" stroke-dasharray="3 4" opacity=".6"/>
        ${caption(18, 180, 'sampling · Nₘₐₓ nodes around Cα', P.muted, 3)}
        <circle class="reveal-in" data-from="3" cx="168" cy="252" r="60" fill="${P.accent}" fill-opacity=".07"
          stroke="${P.accent}" stroke-width="1.4" stroke-dasharray="5 4"/>
        ${blob.map((p) => virt(p[0], p[1], 3)).join('')}
        <circle class="reveal-in" data-from="3" cx="62" cy="252" r="12" fill="${P.muted}" fill-opacity=".25"
          stroke="${P.muted}" stroke-width="2.4"/>
        ${caption(52, 288, 'Cα', P.muted, 3)}
        <g class="reveal-in" data-from="4">
          <path d="M168,314 V330" stroke="${P.muted}" stroke-width="2"/>
          <text x="168" y="346" font-size="19" text-anchor="middle" fill="${P.fg}">${esc('keep the real ones')}</text>
        </g>
      </svg></div>
      ${Deck.points(POINTS, { className: 'vn-col' })}
      <p class="deck-caption deck-detail reveal-in" data-from="4">${esc(
        'Dashed nodes carry the NOATOM type and NOBOND edges; they are ordinary nodes to the network.')}</p>`;
    return { enter: (step, animate) => Deck.show(frame, step, animate) };
  },
});
}
