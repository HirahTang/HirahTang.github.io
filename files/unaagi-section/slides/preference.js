// Introduce fine-tuning with pairwise preferences, then motivate using the measured scores directly.
//
// The eight candidates are real measurements at one site of the DN7A_SACS2 scan, read from data/dn7a_dms.js —
// so the list the viewer watches collapse into a pair is a real list, not a drawing. The site is chosen to be
// graded rather than all-or-nothing: five substitutions beat wild type, one is neutral, two break the fold.
// The example shows what binary labels omit: the size of the measured fitness differences.
//
// Steps: 1 the list, as measured · 2 what DPO trains on: one winner, one loser · 3 the objective ·
// 4 what the pairing costs.
{
const ASSAY = 'DN7A_SACS2';          // the assay LAIR was actually trained on, so the example is its own
const SITE = '29';                   // Ser29: a graded site — several substitutions beat wild type, two break it
const SHOWN = ['TRP', 'ALA', 'VAL', 'ILE', 'MET', 'GLY', 'ASP', 'PRO'];   // eight spanning the outcome
const CLIP = 2.5;                    // where the bar saturates, in DMS-score units

Deck.slide('preference', {
  steps: 4,
  notes: 'So far, we have scored mutations without using assay labels. We can now fine-tune the model '
    + 'on measured fitness. DPO is one way to learn from preferences: each training pair identifies a '
    + 'preferred and a rejected sample under the same conditions. '
    + 'The pictures come from Figure 3 of the Diffusion-DPO paper. They show SDXL before and after DPO '
    + 'tuning, rather than a training pair. In the paper\'s aggregate human evaluation on PartiPrompts, '
    + 'raters prefer DPO-SDXL in 70% of comparisons. The illustrated prompt is "A monk in an orange robe '
    + 'by a round window in a spaceship". '
    + 'In the loss, each Delta is the model\'s denoising error minus the frozen reference\'s. Minimising '
    + 'the loss favours the preferred sample relative to the rejected sample. '
    + 'The bars show eight measured substitutions at Ser29 of DN7A_SACS2. Higher DMS scores mean higher '
    + 'fitness. This site has nineteen measured substitutions, with a range of effects. We can form '
    + 'many pairs from that group, but binary labels discard the measured score differences. That '
    + 'motivates using the continuous scores directly.',

  mount(frame, { palette: P, data, css, esc }) {
    const D = data.dn7a_dms;
    const ri = D.rows.findIndex((r) => r.key === SITE);
    const name = (key) => key[0] + key.slice(1).toLowerCase();
    const row = D.cols.map((c, k) => ({ key: c.key, v: D.values[ri][k] })).filter((x) => x.v !== null);
    const items = SHOWN.map((key) => row.find((x) => x.key === key)).filter(Boolean)
      .sort((a, b) => b.v - a.v);                       // fittest first: the score is higher-is-better
    const win = items[0], lose = items[items.length - 1];

    css(`
      /* the measured list, as bars either side of zero: red = fitter than wild type, blue = less fit */
      .dp-list { position: absolute; left: 4.6%; top: 28%; width: 44%; }
      .dp-row { display: grid; grid-template-columns: calc(6 * var(--u)) 1fr calc(6.5 * var(--u))
        calc(8 * var(--u)); align-items: center; gap: calc(1 * var(--u)); height: calc(3.6 * var(--u));
        font-size: var(--t-caption); transition: opacity .45s; }
      .dp-code { font-weight: 700; }
      .dp-track { position: relative; height: calc(1.8 * var(--u)); background: var(--el);
        border-radius: calc(.3 * var(--u)); }
      .dp-track::before { content: ''; position: absolute; left: 50%; top: -15%; bottom: -15%;
        width: 1px; background: var(--muted); opacity: .5; }
      .dp-track i { position: absolute; top: 0; bottom: 0; border-radius: calc(.3 * var(--u)); }
      .dp-val { text-align: right; font-variant-numeric: tabular-nums; color: var(--muted);
        transition: opacity .45s; }
      .dp-row.dp-dim { opacity: .28; }
      .dp-tag { font-size: var(--t-micro); font-weight: 700; letter-spacing: .12em;
        opacity: 0; transition: opacity .4s; white-space: nowrap; }
      .dp-paired .dp-tag { opacity: 1; }
      .dp-lost .dp-val { opacity: .16; }
      .instant .dp-val, .instant .dp-row, .instant .dp-tag { transition: none; }
      .dp-cap { position: absolute; left: 4.6%; top: 18%; width: 44%; font-size: var(--t-caption);
        color: var(--muted); }

      /* the right-hand column: what DPO sees, then the objective, then the price */
      .dp-right { position: absolute; left: 51%; width: 45%; top: 14%; }
      .dp-block { margin-bottom: calc(1.1 * var(--u)); }
      .dp-tagline { display: block; font-size: var(--t-micro); font-weight: 700; letter-spacing: .14em;
        text-transform: uppercase; color: var(--accent); margin-bottom: .45em; }
      .dp-math { font-family: "Latin Modern Math", "STIX Two Math", "Cambria Math", Georgia,
        "Times New Roman", serif; font-size: calc(2.2 * var(--u)); line-height: 1.3; white-space: nowrap; }
      .dp-math.dp-small { font-size: calc(1.55 * var(--u)); color: var(--muted); margin-top: .55em; }
      .dp-math i { font-style: italic; }
      .dp-math sub { font-size: .58em; vertical-align: -.28em; }
      .dp-math sup { font-size: .58em; vertical-align: .5em; }
      .dp-math .op { margin: 0 .26em; }
      .dp-w { color: var(--accent); }
      .dp-l { color: var(--detail); }
      .dp-note { display: block; margin-top: .55em; font-size: var(--t-caption); color: var(--muted);
        line-height: 1.45; }
      .dp-pair { margin: 0; font-size: var(--t-body); line-height: 1.5; }
      .dp-pair b { font-weight: 700; }

      /* Figure 3 of the Diffusion-DPO paper: the same prompt before and after the tuning */
      .dp-prompt { margin: 0 0 .45em; font-size: var(--t-micro); font-style: italic;
        color: var(--muted); }
      .dp-shots { display: flex; gap: calc(1 * var(--u)); }
      .dp-shots figure { margin: 0; width: calc(8.4 * var(--u)); }
      .dp-shots img { display: block; width: 100%; border-radius: calc(.4 * var(--u)); }
      .dp-shots figcaption { margin-top: .3em; font-size: var(--t-micro); font-weight: 700;
        letter-spacing: .06em; white-space: nowrap; }
      .dp-shots figcaption i { font-style: italic; font-family: "Latin Modern Math",
        "STIX Two Math", Georgia, serif; }
      .dp-shots figcaption sup { font-size: .7em; vertical-align: .45em; }
    `);

    const bar = (v) => {
      const f = Math.min(1, Math.abs(v) / CLIP) * 50;
      return v < 0
        ? `<i style="right:50%;width:${f}%;background:${P.series[2]}"></i>`
        : `<i style="left:50%;width:${f}%;background:${P.series[4]}"></i>`;
    };
    const rows = items.map((x) => {
      const tag = x === win ? `<span class="dp-tag dp-w">WINNER</span>`
        : x === lose ? `<span class="dp-tag dp-l">LOSER</span>` : '';
      return `<div class="dp-row" data-key="${esc(x.key)}"><span class="dp-code">${esc(name(x.key))}</span>`
        + `<span class="dp-track">${bar(x.v)}</span>`
        + `<span class="dp-val">${x.v > 0 ? '+' : '−'}${Math.abs(x.v).toFixed(2)}</span>`
        + `${tag || '<span class="dp-tag"></span>'}</div>`;
    }).join('');

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('DPO learns from pairwise preferences')}</h2>
      <p class="dp-cap reveal-in" data-from="1">${esc(
        `${ASSAY}, ${name(D.rows[ri].label)}${SITE}`)}<br>${esc('DMS score (higher is better)')}</p>
      <div class="dp-list">${rows}</div>
      <div class="dp-right">
        <div class="dp-block reveal-in" data-from="2">
          <span class="dp-tagline">${esc('DPO in image generation')}</span>
          <div class="dp-shots">
            <figure><img src="assets/dpo_fig3_sdxl.jpg" alt="${esc('SDXL sample')}">
              <figcaption class="dp-l">SDXL</figcaption></figure>
            <figure><img src="assets/dpo_fig3_tuned.jpg" alt="${esc('DPO-tuned sample')}">
              <figcaption class="dp-w">DPO-SDXL</figcaption></figure>
          </div>
          <span class="dp-note">${esc('Same prompt, before and after DPO tuning.')}</span>
        </div>
        <div class="dp-block reveal-in" data-from="3">
          <span class="dp-tagline">${esc('Diffusion-DPO loss')}</span>
          <div class="dp-math"><i>L</i>(θ)<span class="op">=</span>− 𝔼 log σ
            (−β<i>T</i> ω(λ<sub>t</sub>)[<span class="dp-w">Δ<sub>W</sub></span><span
            class="op">−</span><span class="dp-l">Δ<sub>L</sub></span>])</div>
          <div class="dp-math dp-small">Δ<span class="op">=</span>‖ε<span
            class="op">−</span>ε<sub>θ</sub>(<i>x<sub>t</sub></i>, <i>t</i>)‖<sup>2</sup><span
            class="op">−</span>‖ε<span class="op">−</span>ε<sub>ref</sub>(<i>x<sub>t</sub></i>, <i>t</i>)‖<sup>2</sup></div>
        </div>
        <div class="dp-block reveal-in" data-from="4">
          <span class="dp-tagline">${esc('What binary labels omit')}</span>
          <p class="dp-pair" style="font-size:var(--t-small)">${esc(
            'The measured difference in fitness.')}</p>
        </div>
      </div>
      <p class="deck-caption deck-detail reveal-in" data-from="4">${esc(
        `Wallace et al., arXiv:2311.12908, Eq. (14) and Fig. 3. Bars: ${ASSAY} measurements.`)}</p>`;

    const rowEls = [...frame.querySelectorAll('.dp-row')];
    return {
      enter(step, animate) {
        frame.classList.toggle('instant', !animate);
        Deck.show(frame, step, animate);
        frame.classList.toggle('dp-paired', step >= 2);
        frame.classList.toggle('dp-lost', step >= 4);
        rowEls.forEach((el) => el.classList.toggle('dp-dim',
          step >= 2 && el.dataset.key !== win.key && el.dataset.key !== lose.key));
      },
    };
  },
});
}
