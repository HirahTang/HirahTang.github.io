// What the network actually sees: one graph holding the fixed environment and the atoms being generated, and
// three heads coming out of it. The backbone is EQGAT-diff's equivariant attention, reached through DrugFlow —
// a side chain tethered at Cα is, to the network, a very small ligand in a pocket.
//
// Steps: 1 the graph · 2 the context nodes are fixed · 3 the trunk · 4 the three heads · 5 why equivariance.
{
const POINTS = [
  { title: 'One graph, two kinds of node', sub: 'the pocket, and the atoms being built', from: 1 },
  { title: 'Context is never noised', sub: 'it conditions every step', from: 2 },
  { title: 'E(3)-equivariant attention', sub: 'EQGAT-diff blocks, via DrugFlow', from: 3 },
  { title: 'Three predictions, jointly', sub: 'positions, types, bonds — one pass', from: 4 },
  { title: 'A pocket has no canonical frame', sub: 'turn the input, the output turns with it', from: 5 },
];

Deck.slide('model', {
  steps: 5,
  notes: 'The architecture is EQGAT-diff, which we come to through DrugFlow: a ligand-in-pocket generator. A '
    + 'side chain anchored at Cα is a very small ligand, which is why the setup carries over. Coordinates update '
    + 'equivariantly and the categorical channels invariantly, so a rotation of the pocket rotates the side chain '
    + 'and leaves the atom types alone. That is the property a per-residue model needs: there is no frame in '
    + 'which to put a pocket.',

  mount(frame, { palette: P, css, esc }) {
    css(`
      .mo-col { --col-top: 18%; --col-gap: calc(1.8 * var(--u)); }
      .mo-fig text { font-family: Lato, sans-serif; }
      .mo-fig .reveal-in { transform: none; }   /* SVG parts fade in place */
    `);
    const node = (x, y, r, fill, stroke, from, dash = '') => `<circle class="reveal-in" data-from="${from}"
      cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" ${dash}/>`;
    const edge = (a, b, colour, from, width = 1.6) => `<line class="reveal-in" data-from="${from}"
      x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${colour}" stroke-width="${width}"/>`;

    // the generated atoms (accent) and the context atoms around them (muted)
    const built = [[180, 250], [240, 200], [232, 128], [168, 100], [120, 160]];
    const ctx = [[60, 95], [78, 250], [150, 330], [280, 300], [320, 190], [272, 60], [150, 40], [40, 180]];
    const graph = [
      ...built.slice(1).map((p, i) => edge(built[i], p, P.accent, 1, 2.6)),
      ...ctx.flatMap((c) => built.filter((b) => Math.hypot(b[0] - c[0], b[1] - c[1]) < 130)
        .map((b) => edge(c, b, P.muted, 1, 1.1))),
    ].join('');

    const box = (x, y, w, h, label, sub, from, accent) => `
      <g class="reveal-in" data-from="${from}">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${accent ? P.accent : P.muted}"
          fill-opacity="${accent ? '.14' : '.08'}" stroke="${accent ? P.accent : P.muted}" stroke-width="2.4"/>
        <text x="${x + w / 2}" y="${y + (sub ? h / 2 - 2 : h / 2 + 8)}" font-size="23" text-anchor="middle"
          fill="${P.fg}">${esc(label)}</text>
        ${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 24}" font-size="18" text-anchor="middle"
          fill="${P.muted}">${esc(sub)}</text>` : ''}
      </g>`;

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('What the network sees')}</h2>
      <div class="deck-figure mo-fig"><svg viewBox="0 0 700 430">
        <defs><marker id="mo-head" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
          <path d="M0,0 L9,3.5 L0,7 z" fill="${P.muted}"/></marker></defs>
        ${graph}
        ${ctx.map((p) => node(p[0], p[1], 11, P.bg, P.muted, 1)).join('')}
        ${built.map((p) => node(p[0], p[1], 13, P.bg, P.accent, 1)).join('')}
        <g class="reveal-in" data-from="2">
          <text x="60" y="400" font-size="19" fill="${P.muted}">${esc('context: fixed')}</text>
          <text x="180" y="400" font-size="19" fill="${P.accent}">${esc('generated: noised')}</text>
        </g>
        ${box(390, 155, 150, 72, 'equivariant', 'message passing', 3, true)}
        <path class="reveal-in" data-from="3" d="M345,191 H385" stroke="${P.muted}" stroke-width="2.4"
          marker-end="url(#mo-head)"/>
        ${['positions', 'atom types', 'bond types'].map((h, i) =>
          box(568, 80 + i * 90, 128, 56, h, '', 4, false)).join('')}
        ${[108, 198, 288].map((y) => `<path class="reveal-in" data-from="4" d="M542,191 L563,${y}"
          stroke="${P.muted}" stroke-width="2" fill="none" marker-end="url(#mo-head)"/>`).join('')}
      </svg></div>
      ${Deck.points(POINTS, { className: 'mo-col' })}
      <p class="deck-caption deck-detail reveal-in" data-from="5">${esc(
        'Coordinates update equivariantly, the categorical channels invariantly.')}</p>`;
    return { enter: (step, animate) => Deck.show(frame, step, animate) };
  },
});
}
