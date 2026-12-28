// The talk's sections, the footer along the bottom of every slide, and the outline slide.
// OUTLINE is the single list of sections: the outline slide shows it, Deck.sections() puts it in the footer
// (FOOTER gives the shorter footer names), and Deck.topics() gives each section a dot per topic.
const OUTLINE = [
  ['1', 'Protein 101: the twenty standard amino acids and beyond'],
  ['2', 'UNAAGI: atom-level flow matching for amino acids'],
  ['3', 'Evaluation against experimental measurements'],
  ['4', 'Fine-tuning on assay data'],
];

const FOOTER = { 1: 'Protein 101', 2: 'UNAAGI', 3: 'Scoring and results', 4: 'Fine-tuning' };
Deck.sections(OUTLINE.map(([num, heading]) => [num, FOOTER[num] || heading]));

// [title, the slides that cover it, one line on what it is]
Deck.topics({
  1: [
    ['Protein 101', ['protein', 'backbone'], 'amino-acid chains and their shared backbone'],
    ['Beyond the twenty', ['noncanonical'], 'non-canonical amino acids'],
    ['Peptide engineering', ['task'], 'changing the side chains that contact a receptor'],
    ['The measurement', ['dms'], 'measuring substitutions at each position'],
  ],
  2: [
    ['Forward and reverse', ['diffusion'], 'adding noise and learning to remove it'],
  ],
  3: [
    ['From samples to a score', ['scoring', 'compare'], 'estimating frequencies and ranking substitutions'],
    ['Peptide binders', ['results'], 'CP2 and PUMA compared with published baselines'],
    ['Canonical benchmark', ['proteingym'], '25 ProteinGym assays'],
  ],
  4: [
    ['Preference optimisation', ['preference'], 'learning from measured mutation effects'],
  ],
});

function outlineSlide({ highlight = null } = {}) {
  return {
    steps: highlight ? 1 : 1 + OUTLINE.length,
    notes: highlight ? `Next: section ${highlight}.` : 'Four parts: amino acids beyond the standard twenty, '
      + 'the UNAAGI model, evaluation against experimental measurements, and fine-tuning with assay data.',
    mount(frame, { css, esc }) {
      css(`
        .o-list { position: absolute; left: 6.5%; top: 20%; }
        .o-group { margin-bottom: 1.25em; }
        .o-group.dim { opacity: .3; }
        .o-row { display: flex; align-items: baseline; font-size: var(--t-lead); }
        .o-num { width: 1.45em; font-weight: 700; color: var(--accent); }
        .o-sub { display: flex; align-items: baseline; font-size: var(--t-small); color: var(--muted);
          margin: .2em 0 0 2em; }
        .o-sub .o-num { width: 2em; font-weight: 400; color: var(--muted); }
      `);
      // a section's sub-items stagger in just behind it (--i); step 1 is the heading alone
      frame.innerHTML = `<h2 class="deck-heading reveal-in" data-from="1">Outline</h2>
        <div class="o-list">${OUTLINE.map(([num, heading, subs = []], i) => `
          <div class="o-group${highlight && highlight !== num ? ' dim' : ''}">
            <div class="o-row reveal-in" data-from="${highlight ? 1 : i + 2}"><span class="o-num">${esc(num)}</span>${esc(heading)}</div>
            ${subs.map(([n, h], j) => `<div class="o-sub reveal-in" data-from="${highlight ? 1 : i + 2}" style="--i:${j + 1}">
              <span class="o-num">${esc(n)}</span>${esc(h)}</div>`).join('')}
          </div>`).join('')}</div>`;
      return { enter: (step, animate) => Deck.show(frame, step, animate) };
    },
  };
}

Deck.slide('outline', outlineSlide());
