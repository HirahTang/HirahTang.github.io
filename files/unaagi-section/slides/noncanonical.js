// The non-canonical amino acids, introduced the same way the twenty were: the same backbone, drawn at the same
// scale, grouped by what they change. These are the 21 the benchmark actually measured (Rogers, Passioura &
// Suga, PNAS 2018, Fig. 2A), redrawn from SMILES by tools/prep_amino_acids.py --residue, so they are our own
// drawings in the deck's colours rather than a figure from the paper.
//
// Steps: 1 one amino acid, split into the backbone every amino acid shares and a side chain R — the point
// being that R is free · 2 the 21 of the benchmark in one shot, grouped by what they change: longer or
// branched side chains, ethers, rings, and the ones that change the backbone itself.
//
// Step 1 is the drawing the alphabet slide used to open with (data/amino_acids.js, "generic"); that slide is
// hidden now, and this is where its point belongs.
{
// the same five hues the alphabet slide uses (kept per slide, since only these two slides colour by kind)
const CLASSES = {
  dark: { alkyl: '#e0b85a', ether: '#5bc0be', aromatic: '#c58cf0', backbone: '#6c8cff' },
  light: { alkyl: '#a87400', ether: '#0d8580', aromatic: '#8a4fd0', backbone: '#3a5bd9' },
};
const KIND = {
  Abu: 'alkyl', Nva: 'alkyl', Nle: 'alkyl', Ahp: 'alkyl', Aoc: 'alkyl', tBu: 'alkyl', Cpa: 'alkyl', Cha: 'alkyl',
  TMe: 'ether', hSM: 'ether',
  '2Th': 'aromatic', '3Th': 'aromatic', YMe: 'aromatic', '2Np': 'aromatic', Bzt: 'aromatic',
  Aib: 'backbone', MeG: 'backbone', MeA: 'backbone', MeB: 'backbone', MeF: 'backbone', DAl: 'backbone',
};
const ROWS = [  // [class, label] groups per row, as on the alphabet slide
  [['alkyl', 'longer or branched'], ['ether', 'ethers']],
  [['aromatic', 'other rings'], ['backbone', 'backbone changes']],
];
const HEADINGS = { 1: 'A shared backbone, many possible side chains', 2: 'Non-canonical amino acids (NCAAs)' };
// one line between the heading and the grid: what the term means, and who reaches for them
const SUBTITLE = 'Amino acids beyond the standard twenty, used widely in peptide drug design.';
const CAPTIONS = {
  1: 'The ribosome encodes the standard twenty. Chemistry offers many more.',
  2: 'These 21 examples are only a small part of the available chemistry.',
};
const NOTE = {
  backbone: ['backbone', 'amine, Cα and carboxyl group'],
  side: ['side chain R', 'many possibilities beyond the standard twenty'],
};
const BIG = 0.15;    // --u per drawing pixel for the single amino acid of step 1
const TILE = 6.9;     // width of one tile, in --u (eleven to a row; the names live in the speaker notes)

Deck.slide('noncanonical', {
  steps: 2,
  notes: 'Step 1 is the whole argument in one drawing: every amino acid is the same backbone plus an R, and '
    + 'nothing about chemistry says R has to be one of twenty — that is a fact about the ribosome. ' + ' Synthesis — and reprogrammed '
    + 'translation, which is how this assay was made — can put almost anything at a position. The 21 here are '
    + 'the ones Rogers et al. measured in CP2 and PUMA, and they are the non-canonical half of the benchmark '
    + 'later in the talk. Note the last group: Aib adds a methyl at Cα, the Me- ones methylate the backbone '
    + 'nitrogen, and D-alanine is alanine mirrored. A model whose output is a choice among twenty letters has '
    + 'no way to name any of these; a model that builds atoms does. The codes: Abu 2-aminobutyric acid, Nva norvaline, Nle norleucine, Ahp 2-aminoheptanoic acid, Aoc 2-aminooctanoic acid, tBu tert-butylalanine, Cpa cyclopentylalanine, Cha cyclohexylalanine, TMe O-methyl threonine, hSM O-methyl homoserine, 2Th and 3Th thienylalanine, YMe O-methyl tyrosine, 2Np 2-naphthylalanine, Bzt 3-benzothienylalanine, Aib 2-aminoisobutyric acid, MeG, MeA, MeB and MeF the N-methyl forms of glycine, alanine, 2-aminobutyric acid and phenylalanine, DAl D-alanine.',

  mount(frame, { theme, palette, data, css, esc }) {
    const P = { ...palette, classes: CLASSES[theme] };
    const D = data.noncanonical.residues;
    const CAN = data.amino_acids;
    const u = (v) => `calc(${v} * var(--u))`;
    // the drawings come out of RDKit in placeholder colours (tools/prep_amino_acids.py); swap in the theme's
    const paint = (svg, side) => [['#010101', P.fg], ['#020202', P.el.N], ['#030303', P.el.O], ['#040404', P.el.S],
      ['#0a0a0a', side]].reduce((s, [a, b]) => s.replaceAll(a, b), svg);

    css(`
      .nc-draw { position: absolute; overflow: hidden; }
      .nc-draw svg { display: block; width: 100%; height: auto; }
      .nc-grid { position: absolute; left: 4.2%; top: calc(11 * var(--u)); display: flex; flex-direction: column;
        gap: calc(2.4 * var(--u)); }
      .nc-rowbox { display: flex; gap: calc(1.2 * var(--u)); }
      .nc-class { position: relative; display: flex; gap: calc(.9 * var(--u)); padding: calc(.9 * var(--u)) calc(.3 * var(--u)) calc(1.2 * var(--u)); }
      .nc-class::before { content: ''; position: absolute; inset: 0; border: 1.5px solid var(--c);
        border-radius: calc(1.1 * var(--u)); transition: opacity .4s; pointer-events: none; }
      .nc-group { position: absolute; left: calc(.7 * var(--u)); padding: 0 .45em; background: var(--bg);
        z-index: 1; font-size: calc(1.2 * var(--u)); font-weight: 700; letter-spacing: .06em;
        text-transform: uppercase; line-height: 1; white-space: nowrap; }
      .nc-group.above { top: -.55em; }
      .nc-group.below { bottom: -.5em; }
      .nc-group i { font-style: normal; transition: opacity .4s; }
      .nc-tile { position: relative; width: calc(${TILE} * var(--u)); transition: opacity .4s; }
      .nc-tile .nc-draw { position: relative; }
      .nc-label { text-align: center; line-height: 1.25; white-space: nowrap; }
      .nc-code { font-size: calc(1.5 * var(--u)); font-weight: 700; }
      .nc-box { position: absolute; border-radius: .9em; border: 2px dashed; }
      .nc-note { position: absolute; line-height: 1.3; max-width: 46%; }
      .nc-note b { display: block; font-size: var(--t-lead); font-weight: 600; }
      .nc-note span { font-size: var(--t-small); color: var(--muted); }
      .nc-fade { opacity: 0; transition: opacity .5s; }
      .nc-fade.in { opacity: 1; }
      .instant .nc-fade, .instant .nc-tile { transition: none; }
      /* the credit sits in the gap under the grid: a second line at the caption would fall off the slide */
      .nc-sub { position: absolute; left: 4.2%; top: 12.5%; width: 92%; margin: 0;
        font-size: var(--t-small); color: var(--muted); }
      /* the ellipsis past the last box: these 21 are a sample, not the catalogue */
      .nc-more { align-self: center; margin-left: calc(.8 * var(--u)); font-size: calc(3.2 * var(--u));
        line-height: 1; letter-spacing: .12em; color: var(--muted); }
      .nc-credit { position: absolute; right: 4.2%; top: 78%; font-size: var(--t-caption); color: var(--detail);
        text-align: right; }
      .nc-caption { position: absolute; left: 4.2%; top: 87%; width: 92%; font-size: var(--t-body); }
      .nc-caption div { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .5s; }
      .nc-caption div.in { opacity: 1; }
      .instant .nc-caption div { transition: none; }
    `);

    // ---- step 1: two pairs, each canonical drawing next to its non-canonical neighbour. Both files put the
    // Cα at a known pixel and use the same pixels per bond, so placing every drawing by its Cα lines them up.
    const g = CAN.generic;           // the amino acid every amino acid is: a backbone and an R
    const gx = 12, gy = 17;          // where its drawing sits, in --u
    const box = (pts, pad) => {
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      return { x: gx + (Math.min(...xs) - pad[0]) * BIG, y: gy + (Math.min(...ys) - pad[1]) * BIG,
               w: (Math.max(...xs) - Math.min(...xs) + 2 * pad[0]) * BIG,
               h: (Math.max(...ys) - Math.min(...ys) + pad[1] + pad[2]) * BIG };
    };
    const bb = box(g.atoms.slice(0, 5), [30, 26, 22]);   // N, Cα, C, O and OH, with room for their labels
    const sc = box(g.atoms.slice(5), [22, 16, 18]);
    const pairs = `
      <div class="nc-draw nc-fade" data-show="1" style="left:${u(gx)}; top:${u(gy)};
        width:${u(g.size[0] * BIG)}">${paint(g.svg, P.accent)}</div>
      <div class="nc-box nc-fade" data-show="1" style="left:${u(bb.x)}; top:${u(bb.y)}; width:${u(bb.w)};
        height:${u(bb.h)}; border-color:${P.muted}"></div>
      <div class="nc-box nc-fade" data-show="1" style="left:${u(sc.x)}; top:${u(sc.y)}; width:${u(sc.w)};
        height:${u(sc.h)}; border-color:${P.accent}"></div>
      <div class="nc-note nc-fade" data-show="1" style="left:${u(bb.x + bb.w + 5)}; top:${u(bb.y + 1.5)}">
        <b>${esc(NOTE.backbone[0])}</b><span>${esc(NOTE.backbone[1])}</span></div>
      <div class="nc-note nc-fade" data-show="1" style="left:${u(bb.x + bb.w + 5)}; top:${u(sc.y + 0.5)}">
        <b style="color:${P.accent}">${esc(NOTE.side[0])}</b><span>${esc(NOTE.side[1])}</span></div>`;

    // ---- steps 2-3: all 21, a row per line of ROWS, each row's drawings cut to its deepest side chain
    const scale = TILE / D[0].size[0];   // --u per drawing pixel
    const grid = `<div class="nc-grid nc-fade" data-show="2">${ROWS.map((groups, row) => {
      const members = groups.flatMap(([cls]) => D.filter((r) => KIND[r.label] === cls));
      const depth = Math.max(...members.map((r) => r.bottom)) * scale;
      return `<div class="nc-rowbox">${groups.map(([cls, text]) => `<div class="nc-class"
          style="--c:${P.classes[cls]}">
        <span class="nc-group ${row ? 'below' : 'above'}" style="color:${P.classes[cls]}"><i>${esc(text)}</i></span>
        ${D.filter((r) => KIND[r.label] === cls).map((r) => `<div class="nc-tile">
          <div class="nc-draw" style="height:${u(depth)}">${paint(r.svg, P.classes[cls])}</div>
          <div class="nc-label"><span class="nc-code" style="color:${P.classes[cls]}"
            >${esc(r.label)}</span></div></div>`).join('')}</div>`).join('')
        }${row === ROWS.length - 1 ? '<span class="nc-more">…</span>' : ''}</div>`;
    }).join('')}</div>`;

    frame.innerHTML = `
      <h2 class="deck-heading nc-fade" data-show="1">${esc(HEADINGS[1])}</h2>
      <h2 class="deck-heading nc-fade" data-show="2">${esc(HEADINGS[2])}</h2>
      <p class="nc-sub nc-fade" data-show="2">${esc(SUBTITLE)}</p>
      ${pairs}${grid}
      <div class="nc-caption">${Object.entries(CAPTIONS).map(([st, c]) =>
        `<div data-show="${st}">${esc(c)}</div>`).join('')}</div>
      <p class="nc-credit nc-fade" data-show="2">${esc(
        '21 amino acids from Rogers, Passioura & Suga, PNAS 2018 (Fig. 2A), redrawn from SMILES.')}</p>`;

    const shows = [...frame.querySelectorAll('[data-show]')].map((el) => [el, el.dataset.show.split(' ').map(Number)]);
    return {
      enter(step, animate) {
        frame.classList.toggle('instant', !animate);
        void frame.offsetWidth;   // flush, so a fresh mount fades in from the hidden state
        for (const [el, steps] of shows) el.classList.toggle('in', steps.includes(step));
      },
    };
  },
});
}
