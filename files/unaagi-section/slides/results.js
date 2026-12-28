// The benchmark: two peptide binders whose every position was substituted with 39 amino acids, canonical and
// not, and the binding change measured. The question is whether the ranking we read out of the sampler agrees
// with the measured one — and, more to the point, whether it still agrees on the non-canonical half, where
// a model that works from a vocabulary of twenty has nothing to say.
//
// Laid out like the paired barplot in the paper: panel (a) every substitution, panel (b) the non-canonical
// ones alone, with CP2 and PUMA side by side inside each. Here the two panels are the two click-steps.
//
// Steps: 1 all substitutions · 2 the non-canonical ones only.
{
// Spearman rho, as plotted in the paired barplot the baselines come from. These were read off that figure's
// vector geometry (no numeric layer), good to about ±0.001 — see reference_cp2puma_published_baselines.
const RHO = {
  // our own four come from Han directly (2026-11-02), so they are exact as given, not figure reads:
  // CP2 non-canonical 0.3674, PUMA all 0.3642, PUMA non-canonical 0.3950.
  unaagi:    { cp2all: 0.246, cp2nc: 0.3674, pumaall: 0.3642, pumanc: 0.3950 },
  af3:       { cp2all: 0.250, cp2nc: 0.036, pumaall: 0.015, pumanc: -0.128 },
  pepinvent: { cp2all: -0.035, cp2nc: 0.097, pumaall: 0.154, pumanc: 0.164 },
  // NCFlow, both variants. The nulls are not missing data on our side: the published figure prints a
  // literal "n/a" in those slots, so the model was never evaluated there. ATM has one cell of the four.
  ncaev:     { cp2all: -0.081, cp2nc: null, pumaall: 0.188, pumanc: null },
  ncatm:     { cp2all: 0.148, cp2nc: null, pumaall: null, pumanc: null },
  // Boltz-2 iPTM was on this chart and has been taken off at Han's request (2026-11-06). Keeping the
  // numbers here so the removal is reversible and so nobody re-derives them: cp2all 0.344 (the strongest
  // of any method on that column), cp2nc 0.142, pumaall 0.132, pumanc -0.006. From our own evaluation,
  // exact as given rather than ±0.001 figure reads.
};

Deck.slide('results', {
  steps: 2,
  notes: 'CP2 is a cyclic peptide binding KDM4A, PUMA a helical peptide binding MCL-1; both were scanned '
    + 'position by position against 39 substitutions (Rogers et al., PNAS 2018). Step 1 is every '
    + 'substitution — and say plainly that AF3 edges us there, 0.250 against 0.246 on CP2, which is a tie '
    + 'in all but name. Step 2 is the non-canonical half, which is the half that matters here: 0.37 '
    + 'against AF3 0.04 on CP2, and 0.40 against −0.13 on PUMA. That is the claim — not that we win '
    + 'everywhere, but that the lead is on the substitutions a twenty-letter model cannot address at all. '
    + 'NCFlow is on the chart and the point to make is the "n/a" slots: it was never evaluated on the '
    + 'non-canonical columns, so there is nothing to beat there rather than a zero to beat. Both variants '
    + 'are shown: AEV-PLIG has the two all-substitution cells, ATM has one, CP2 all = +0.148. Five '
    + 'sampling repeats per cell. (Boltz-2 iPTM used to be on this chart and was taken off: if anyone asks, '
    + 'it scored 0.344 on CP2 all — the best of any method on that column — and 0.142 / −0.006 on the '
    + 'non-canonical halves, so the non-canonical claim holds against it too.)',

  mount(frame, { esc, css }) {
    // The paper figure orders its legend UNAAGI first and draws it darkest. Series colours here are
    // positional (--plot-1, -2, ...), so putting UNAAGI first would hand it the pale grey and give the
    // accent to someone else. Remap through aliases defined on the frame: the aliases resolve against the
    // :root --plot-* values, and the chart below shadows --plot-* only for itself, so there is no cycle
    // and both themes keep working.
    css(`
      .rs-plot { --c-lead: var(--accent); --c-pale: var(--plot-1); --c-green: var(--plot-4);
                 --c-amber: var(--plot-2); --c-violet: var(--plot-6); }
      .rs-plot .deck-plot { --plot-1: var(--c-lead); --plot-2: var(--c-pale); --plot-3: var(--c-green);
                            --plot-4: var(--c-amber); --plot-5: var(--c-violet); }
    `);
    frame.classList.add('rs-plot');
    frame.innerHTML = `<h2 class="deck-heading reveal-in in">${esc(
      'State-of-the-art performance on NCAAs')}</h2>`;
    const plot = Deck.divergingBars(frame, {
      range: [-0.2, 0.4], ticks: 6, missing: 'n/a',
      // a real minus sign
      format: (v) => (v === 0 ? '0' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(2)),
      // legend order follows the paper figure: ours first, then the baselines
      series: [
        { key: 'unaagi', label: 'UNAAGI' },
        { key: 'af3', label: 'AF3 iPTM' },
        { key: 'pepinvent', label: 'PepINVENT' },
        { key: 'ncaev', label: 'NCFlow (AEV-PLIG)' },
        { key: 'ncatm', label: 'NCFlow (ATM)' },
      ],
      strong: 'unaagi',
      // grouped as the paper's two panels: (a) all mutations, then (b) non-canonical only, each with
      // CP2 beside PUMA, rather than interleaving the two targets
      groups: [
        { key: 'cp2all', label: ['CP2', 'all mutations'], step: 1,
          values: { unaagi: RHO.unaagi.cp2all, af3: RHO.af3.cp2all, pepinvent: RHO.pepinvent.cp2all,
            ncaev: RHO.ncaev.cp2all, ncatm: RHO.ncatm.cp2all } },
        { key: 'pumaall', label: ['PUMA', 'all mutations'], step: 1,
          values: { unaagi: RHO.unaagi.pumaall, af3: RHO.af3.pumaall, pepinvent: RHO.pepinvent.pumaall,
            ncaev: RHO.ncaev.pumaall, ncatm: RHO.ncatm.pumaall } },
        { key: 'cp2nc', label: ['CP2', 'NCAA only'], step: 2, highlight: true,
          values: { unaagi: RHO.unaagi.cp2nc, af3: RHO.af3.cp2nc, pepinvent: RHO.pepinvent.cp2nc,
            ncaev: RHO.ncaev.cp2nc, ncatm: RHO.ncatm.cp2nc } },
        { key: 'pumanc', label: ['PUMA', 'NCAA only'], step: 2, highlight: true,
          values: { unaagi: RHO.unaagi.pumanc, af3: RHO.af3.pumanc, pepinvent: RHO.pepinvent.pumanc,
            ncaev: RHO.ncaev.pumanc, ncatm: RHO.ncatm.pumanc } },
      ],
      footnote: ['Spearman ρ against measured ΔΔG · assay: Rogers, Passioura & Suga, PNAS 2018 · '
        + 'AF3, PepINVENT and NCFlow values read from the published figure (±0.001) · '
        + 'n/a indicates no evaluation, not a score of zero'],
    });
    return { enter: (step, animate) => plot.show(step, animate) };
  },
});
}
