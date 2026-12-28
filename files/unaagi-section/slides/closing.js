// The last slide: where the work is heading. One statement, the credits, and the floor opened.
// Out of every section, so no footer.
Deck.slide('closing', {
  steps: 1,
  notes: 'Where this is going: the aim is a pipeline people in industry can actually use, and biotechs and '
    + 'pharma companies have already asked about it. Three things I would still genuinely like opinions on, '
    + 'off-slide. First: the likelihood is a Monte Carlo frequency, which is fine at 1,000 samples per site '
    + 'and hopeless for anything rarer — is there a better estimator that does not need a vocabulary? '
    + 'Second: coverage. The model only proposes what it has learnt to build, and no amount of preference '
    + 'optimisation reaches a residue it never samples. Third: the benchmark. Two peptide assays and 25 '
    + 'ProteinGym scans is thin, and the non-canonical half of the world has almost no labelled data in it.',

  mount(frame, { css, esc }) {
    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('Where this is going')}</h2>
      <div class="cl-message reveal-in in">
        <p class="cl-lead">${esc(
          'We are developing UNAAGI for use in the pharmaceutical industry.')}</p>
        <p class="cl-detail">${esc(
          'Biotech and pharma companies have already expressed interest.')}</p>
      </div>
      <p class="cl-ask reveal-in in">${esc('Questions and ideas for future work are welcome.')}</p>
      <p class="deck-caption cl-thanks reveal-in in">${esc(
        'Han Tang · Alexander Tong · Wouter Boomsma')}</p>`;
    // Keep the message in normal flow so the supporting sentence follows any wrapped headline.
    // Closing-slide selectors avoid inheriting the generic .deck-lead's position and width.
    css(`.deck-frame .cl-message { position: absolute; left: 8%; width: 84%; top: 28%; }
      .deck-frame .cl-lead { margin: 0; font-size: var(--t-heading); font-weight: 600;
        line-height: 1.2; color: var(--fg); }
      .deck-frame .cl-detail { margin: calc(1.8 * var(--u)) 0 0; font-size: var(--t-body);
        line-height: 1.4; color: var(--muted); }
      .deck-frame .cl-ask { position: absolute; left: 8%; right: 8%; top: 68%; margin: 0;
        font-size: var(--t-lead); font-weight: 600; line-height: 1.3; color: var(--accent); }
      .deck-frame .cl-thanks { left: 8%; right: 8%; color: var(--muted); }`);
    return { enter: (step, animate) => Deck.show(frame, step, animate) };
  },
});
