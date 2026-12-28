// Where the talk starts: what a protein is made of, before any chemistry. A protein is one chain; the chain is
// written in a fixed order; the order is drawn from an alphabet of twenty. The next slide draws the twenty, so
// this one deliberately shows them only as letters — the figure zooms out, from a folded chain to its sequence
// to the alphabet it is spelled in.
//
// Steps: 1 a folded chain (schematic) · 2 the same chain pulled straight: its sequence · 3 the alphabet the
// sequence is spelled in, twenty letters.
{
const POINTS = [
  { title: 'A protein is one chain', sub: 'amino acids joined end to end', from: 1 },
  { title: 'The order is what is encoded', sub: 'and the order decides the fold', from: 2 },
  { title: 'Twenty letters', sub: 'nearly every protein, in every organism', from: 3 },
];
const SEQ = 'MQIFVKT';                     // the stretch the next two slides follow (ubiquitin 1-7)
const ALPHABET = 'ACDEFGHIKLMNPQRSTVWY';   // the twenty, in one-letter codes

Deck.slide('protein', {
  steps: 3,
  notes: 'The starting point, for an audience that does not spend its days on proteins. One chain; its order is '
    + 'what a gene spells out; the alphabet it is spelled in has twenty letters. The fold is drawn schematically '
    + '— the real thing arrives two slides later. Everything the talk does afterwards comes from one question: '
    + 'why twenty?',

  mount(frame, { palette: P, css, esc }) {
    css(`
      .pr-col { --col-top: 22%; --col-gap: calc(2.4 * var(--u)); }
      .pr-fig text { font-family: Lato, sans-serif; }
      .pr-fig .reveal-in { transform: none; }   /* SVG parts fade in place */
    `);
    // step 1: a folded chain, schematically. Step 2 pulls the same seven residues out straight, as beads.
    const bead = (x, y, r, from, fill, stroke) => `<circle class="reveal-in" data-from="${from}" cx="${x}" cy="${y}"
      r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    const chain = 'M34,96 C96,22 196,34 214,104 S168,206 236,214 C312,222 324,138 392,150 '
      + 'S470,214 538,170 C590,136 596,80 652,96';
    const X = (i) => 60 + i * 86, Y = 300;   // the bonds go down first, so no line crosses a bead
    const seq = [...SEQ].slice(1).map((_, i) => `<line class="reveal-in" data-from="2" x1="${X(i)}" y1="${Y}"
        x2="${X(i + 1)}" y2="${Y}" stroke="${P.accent}" stroke-width="5"/>`).join('')
      + [...SEQ].map((c, i) => `${bead(X(i), Y, 26, 2, P.bg, P.accent)}
        <text class="reveal-in" data-from="2" x="${X(i)}" y="${Y + 9}" font-size="26" font-weight="700"
          text-anchor="middle" fill="${P.accent}">${esc(c)}</text>`).join('');
    const letters = [...ALPHABET].map((c, i) => {
      const x = 46 + (i % 10) * 68, y = 382 + Math.floor(i / 10) * 44;
      return `<text class="reveal-in" data-from="3" x="${x}" y="${y}" font-size="27" font-weight="700"
        text-anchor="middle" fill="${P.muted}" style="--i:${i % 10}">${esc(c)}</text>`;
    }).join('');

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('A protein is a chain of amino acids')}</h2>
      <div class="deck-figure pr-fig" style="width:54%; height:74%; top:17%">
        <svg viewBox="0 0 700 430">
          <path class="reveal-in in" d="${chain}" fill="none" stroke="${P.accent}" stroke-width="15"
            stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>
          <text class="reveal-in in" x="34" y="152" font-size="21" fill="${P.muted}">${esc('one folded chain')}</text>
          ${seq}
          <text class="reveal-in" data-from="2" x="34" y="252" font-size="21"
            fill="${P.muted}">${esc('its sequence, in order')}</text>
          <text class="reveal-in" data-from="3" x="34" y="350" font-size="21"
            fill="${P.muted}">${esc('spelled from twenty letters')}</text>
          ${letters}
        </svg>
      </div>
      ${Deck.points(POINTS, { className: 'pr-col' })}
      <p class="deck-caption deck-detail reveal-in" data-from="1">${esc(
        'The fold is drawn schematically; the sequence is ubiquitin’s first seven residues.')}</p>`;
    return { enter: (step, animate) => Deck.show(frame, step, animate) };
  },
});
}
