// The title slide: no section, so no footer. The title is there on arrival; the byline joins on the second click.
Deck.slide('title', {
  steps: 2,
  notes: 'UNAAGI uses atom-level flow matching to build an amino-acid side chain in a fixed protein environment, '
    + 'without choosing from a list of twenty. Keys: S speaker notes, O overview, T theme, L laser pointer.',
  mount(frame, { theme, css, esc }) {
    const TITLE = {
      title: 'Beyond the twenty: predicting mutation effects with atom-level flow matching',
      name: 'Han Tang',
      with: 'joint work with Alexander Tong and Wouter Boomsma',
      place: 'BioML group · DIKU, University of Copenhagen · ML Section meeting',
    };
    const KEYS = [
      ['→', 'next'], ['←', 'back'], ['F', 'fullscreen'], ['L', 'laser'], ['O', 'overview'], ['S', 'speaker notes'],
      ['T', theme === 'dark' ? 'light mode' : 'dark mode'],
    ];
    frame.innerHTML = `
      <h1 class="deck-title reveal-in" data-from="1">${
        esc(TITLE.title).replace('atom-level', '<span class="ti-nb">atom-level</span>')}</h1>
      <div class="deck-byline ti-byline reveal-in" data-from="2">${esc(TITLE.name)}<em
        class="ti-with">${esc(TITLE.with)}</em><span>${esc(TITLE.place)}</span></div>
      <p class="ti-keys deck-detail reveal-in" data-from="1" style="--i:3">${KEYS.map(([k, what]) =>
        `<span><kbd>${esc(k)}</kbd>${esc(what)}</span>`).join('')}</p>`;
    // the keys, for whoever opens the deck afterwards: not part of the talk, so they sit low and quiet
    css(`.ti-nb { white-space: nowrap; }
      /* page 1 carries no heading of its own, so the title takes the accent the headings have */
      .deck-frame .deck-title { color: var(--accent); }
      /* the co-authors ride beside the name, quieter than it and louder than the affiliation line */
      /* name and credit in the accent; the affiliation line below keeps deck.css's muted grey */
      .deck-frame .ti-byline { color: var(--accent); }
      .ti-with { font-style: normal; font-size: var(--t-small); color: inherit; }
      .ti-with::before { content: '·'; margin: 0 .5em; }
      .ti-keys { position: absolute; left: 8%; right: 4.2%; top: 86.5%; margin: 0; display: flex; flex-wrap: wrap;
        gap: .4em 1.3em; font-size: var(--t-caption); }
      .ti-keys kbd { margin-right: .45em; }`);
    return { enter: (step, animate) => Deck.show(frame, step, animate) };
  },
});
