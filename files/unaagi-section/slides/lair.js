// LAIR uses continuous fitness measurements to set within-site implicit-reward targets.
// The surface illustrates a reweighting of the pretrained distribution over atom coordinates.
// Weights use six selected residues at DN7A Ser29. Explicit normalisation holds the drawing's total
// amplitude constant; centering the weights alone does not conserve probability mass.
//
// Steps: 1 the density the model already has · 2 soft-max and centre, weights appear on the basins ·
// 3 the objective · 4 the target and density shift · 5 held-out results.
{
const ASSAY = 'DN7A_SACS2';
const SITE = '29';
// six of the eight from the DPO slide, spanning the outcome; the two named ones are its winner and loser
const PEAKS = [
  { key: 'TRP', at: [-0.60, 0.30], base: 1.00, name: true },
  { key: 'ALA', at: [0.26, 0.60], base: 0.92 },
  { key: 'VAL', at: [0.78, 0.12], base: 1.06 },
  { key: 'MET', at: [0.38, -0.66], base: 0.96 },
  { key: 'GLY', at: [-0.42, -0.62], base: 1.02 },
  { key: 'PRO', at: [-0.86, -0.12], base: 0.90, name: true },
];
const TAU = 1.0;        // the temperature the drawing uses; the DN7A runs used 0.2, which is stated too
const RUN_TAU = 0.2;
const LIFT = 2.2;       // how hard the drawing exaggerates exp(k·w): a cartoon knob, not a model one
const FIELD = { r: 1.15, n: 88, sigma: 0.3, h: 0.46 };
// held-out Spearman rho, pooled out of fold, positions split by modulo; base at matched sampling depth
const RESULTS = [
  { assay: 'DN7A_SACS2', what: 'ProteinGym', base: 0.257, lair: 0.463 },
  { assay: 'DLG4_RAT', what: 'ProteinGym', base: 0.233, lair: 0.328 },
  { assay: 'PUMA', what: 'peptide \u0394\u0394G', base: 0.210, lair: 0.317 },
];
const RHO_MAX = 0.5;
const STAGE = { radius: 1.1 };

Deck.slide('lair', {
  steps: 5,
  notes: 'LAIR uses the measured fitness scores directly. The four images from Figure 2(a) of the '
    + 'LAIR paper illustrate the input: a group of candidates, each with a continuous reward. '
    + 'For our application, a group contains substitutions at one site. Apply a softmax to their scores, '
    + 'then subtract 1/N_c to obtain centred weights. Positive weights favour fitter candidates. '
    + 'The implicit reward s compares the model\'s denoising error with the frozen reference\'s, with '
    + 'the diffusion weighting. The quadratic objective has the pointwise target s_i* = N_c w_i/(2 lambda). '
    + 'Under an approximate scaled log-density-ratio interpretation, this suggests reweighting the '
    + 'pretrained distribution towards fitter candidates. If s is beta times the log-density ratio, '
    + 'the corresponding exponential uses s/beta. This is a surrogate interpretation, rather than '
    + 'an exact statement about the trained density. '
    + 'The surface is a cartoon over two coordinates, using six selected substitutions at Ser29 of '
    + 'DN7A_SACS2. Its weights come from their measured DMS scores. The drawing uses tau = 1 for '
    + 'visibility, while the DN7A runs used 0.2. Explicit normalisation preserves the drawing\'s total '
    + 'amplitude. Zero-sum weights alone do not conserve probability mass. '
    + 'The final view shows held-out Spearman correlations, pooled across folds that split by position, '
    + 'with matched sampling depth for the base model. DN7A_SACS2 improves from 0.257 to 0.463, '
    + 'DLG4_RAT from 0.233 to 0.328, and PUMA from 0.210 to 0.317. Grey marks the base model and blue '
    + 'marks LAIR.',

  mount(frame, { palette: P, data, css, esc }) {
    const D = data.dn7a_dms;
    const ri = D.rows.findIndex((r) => r.key === SITE);
    const name = (key) => key[0] + key.slice(1).toLowerCase();
    const at = (key) => D.values[ri][D.cols.findIndex((c) => c.key === key)];

    // equation (6) on these six: r is the DMS score itself (higher is fitter), p = softmax(r/tau),
    // w = p - 1/N_c
    const ex = PEAKS.map((p) => Math.exp(at(p.key) / TAU));
    const Z = ex.reduce((a, b) => a + b, 0);
    const w = ex.map((v) => v / Z - 1 / PEAKS.length);
    // Explicit normalisation preserves the drawing's total amplitude after the tilt.
    const raw = PEAKS.map((p, i) => p.base * Math.exp(LIFT * w[i]));
    const keep = PEAKS.reduce((a, p) => a + p.base, 0) / raw.reduce((a, b) => a + b, 0);
    const tilted = raw.map((v) => v * keep);

    css(`
      .deck-frame .lr-stage { position: absolute; left: 1%; top: 36%; width: 48%; height: 41%; }
      .lr-lab { position: absolute; transform: translate(-50%, -50%); text-align: center;
        font-size: var(--t-caption); font-weight: 700; pointer-events: none; white-space: nowrap;
        text-shadow: 0 0 calc(.6 * var(--u)) var(--bg), 0 0 calc(.6 * var(--u)) var(--bg); }
      .lr-lab b { display: block; font-size: var(--t-micro); font-weight: 700; letter-spacing: .06em;
        opacity: 0; transition: opacity .45s; }
      .lr-weighted .lr-lab b { opacity: 1; }
      .instant .lr-lab b { transition: none; }
      .deck-frame .lr-stage { transition: opacity .5s; }
      .lr-done .lr-stage { opacity: 0; }
      .lr-done .lr-lab { opacity: 0; transition: opacity .35s; }
      .deck-frame.lr-done p.lr-foot.reveal-in.in { opacity: 0; }
      .lr-foot { transition: opacity .5s; }
      .lr-res { position: absolute; left: 4.2%; top: 31%; width: 44%; opacity: 0;
        transition: opacity .5s; pointer-events: none; }
      .lr-done .lr-res { opacity: 1; }
      .lr-res-legend { margin: 0 0 calc(2 * var(--u)); font-size: var(--t-caption); }
      .lr-res-legend span + span { margin-left: calc(2 * var(--u)); }
      .instant .lr-stage, .instant .lr-res, .instant .lr-lab { transition: none; }
      .lr-res-row { margin-bottom: calc(3 * var(--u)); }
      .lr-res-name { display: flex; justify-content: space-between; align-items: baseline;
        font-size: var(--t-small); font-weight: 700; margin-bottom: .45em; }
      .lr-res-name span { font-weight: 400; font-size: var(--t-micro); color: var(--muted); }
      .lr-res-track { position: relative; height: calc(2.2 * var(--u)); }
      .lr-res-track i { position: absolute; top: 50%; height: calc(.5 * var(--u));
        transform: translateY(-50%); background: var(--accent); border-radius: 1px; }
      .lr-res-dot { position: absolute; top: 50%; width: calc(1.5 * var(--u));
        height: calc(1.5 * var(--u)); border-radius: 50%; transform: translate(-50%, -50%); }
      .lr-res-num { position: absolute; top: calc(1.4 * var(--u)); transform: translateX(-50%);
        font-size: var(--t-micro); font-variant-numeric: tabular-nums; white-space: nowrap; }
      .lr-head { position: absolute; left: 24%; top: 15.5%; width: 26%; font-size: var(--t-caption);
        color: var(--muted); }

      /* Fig. 2(a) of the LAIR paper: one prompt, a group of candidates, each with its own reward */
      .lr-cand { position: absolute; left: 4.2%; top: 15.5%; width: 18%;
        transition: opacity .5s; }
      .lr-cand-row { display: flex; gap: calc(.6 * var(--u)); }
      .lr-cand figure { margin: 0; flex: 1; }
      .lr-cand img { display: block; width: 100%; border-radius: calc(.3 * var(--u)); }
      .lr-cand figcaption { margin-top: .3em; font-size: var(--t-micro); color: var(--muted);
        font-variant-numeric: tabular-nums; text-align: center; white-space: nowrap; }
      .lr-cand p { margin: .45em 0 0; font-size: var(--t-micro); color: var(--detail);
        line-height: 1.4; white-space: nowrap; }
      /* .reveal-in.in sets opacity on the element itself, so the fade-out needs to outrank it */
      .deck-frame.lr-done div.lr-cand.reveal-in.in,
      .deck-frame.lr-done p.lr-head.reveal-in.in { opacity: 0; }
      .lr-head { transition: opacity .5s; }
      .instant .lr-cand { transition: none; }
      .lr-foot { position: absolute; left: 4.2%; top: 79%; width: 44%; font-size: var(--t-micro);
        color: var(--detail); }

      .lr-right { position: absolute; left: 51%; width: 45%; top: 15.5%; }
      .lr-block { margin-bottom: calc(1.5 * var(--u)); }
      .lr-block .lr-in { transition: opacity .4s; }
      .lr-block.lr-past .lr-in { opacity: .75; }
      .instant .lr-block .lr-in { transition: none; }
      .lr-tagline { display: block; font-size: var(--t-micro); font-weight: 700; letter-spacing: .14em;
        text-transform: uppercase; color: var(--accent); margin-bottom: .4em; }
      .lr-eqn { float: right; font-size: var(--t-micro); color: var(--muted); font-weight: 700; }
      .lr-math { font-family: "Latin Modern Math", "STIX Two Math", "Cambria Math", Georgia,
        "Times New Roman", serif; font-size: calc(2.1 * var(--u)); line-height: 1.3; white-space: nowrap; }
      .lr-math i { font-style: italic; }
      .lr-math sub { font-size: .58em; vertical-align: -.28em; }
      .lr-math sup { font-size: .58em; vertical-align: .5em; }
      .lr-math .op { margin: 0 .26em; }
      .lr-math em { font-style: italic; color: var(--accent); }
      .lr-frac { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center;
        line-height: 1.02; font-size: .66em; margin: 0 .25em; }
      .lr-frac b { font-weight: 400; border-bottom: 1px solid currentColor; padding: 0 .3em; }
      .lr-sum { font-size: 1.2em; vertical-align: -.08em; }
      .lr-note { display: block; margin-top: .5em; font-size: var(--t-caption); color: var(--muted);
        line-height: 1.45; }
      .lr-note i { font-style: italic; }
    `);

    const FRAC = (a, b) => `<span class="lr-frac"><b>${a}</b><span>${b}</span></span>`;
    const SUM = (sub) => `<span class="lr-sum">Σ</span><sub><i>${sub}</i></sub>`;

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc(
        'LAIR learns from measured fitness')}</h2>
      <p class="lr-head reveal-in" data-from="1">${esc(
        'The pretrained model defines a distribution over structures.')}</p>
      <div class="lr-cand reveal-in" data-from="1">
        <div class="lr-cand-row">${[1, 2, 3, 4].map((k, i) => `<figure>
          <img src="assets/lair_fig2a_${k}.jpg" alt="${esc(`candidate ${k}`)}">
          <figcaption><i>r</i><sub>${k}</sub> ${esc(['0.92', '0.81', '0.55', '0.21'][i])}</figcaption>
        </figure>`).join('')}</div>
        <p>${esc('One score per candidate')}</p>
      </div>
      <div class="deck-stage lr-stage turnable"></div>
      <div class="lr-res">
        <p class="lr-res-legend"><span class="deck-muted">${esc('Base model')}</span><span
          class="deck-accent">LAIR</span></p>${RESULTS.map((r) => {
        const x = (v) => `${(v / RHO_MAX * 100).toFixed(1)}%`;
        return `<div class="lr-res-row">
          <div class="lr-res-name">${esc(r.assay)}<span>${esc(r.what)}</span></div>
          <div class="lr-res-track">
            <i style="left:${x(r.base)};width:${x(r.lair - r.base)}"></i>
            <span class="lr-res-dot" style="left:${x(r.base)};background:${P.muted}"></span>
            <span class="lr-res-dot" style="left:${x(r.lair)};background:${P.accent}"></span>
            <span class="lr-res-num" style="left:${x(r.base)};color:${P.muted}">${r.base.toFixed(3)}</span>
            <span class="lr-res-num" style="left:${x(r.lair)};color:${P.accent}">${r.lair.toFixed(3)}</span>
          </div></div>`;
      }).join('')}</div>
      <p class="lr-foot reveal-in" data-from="1">${esc(
        'Illustrative density. Six selected residues at DN7A Ser29.')}</p>
      <div class="lr-right">
        <div class="lr-block reveal-in" data-from="2"><div class="lr-in">
          <span class="lr-eqn">(6)</span>
          <span class="lr-tagline">${esc('Weights from measured scores')}</span>
          <div class="lr-math"><i>p<sub>i</sub></i><span class="op">=</span>${
            FRAC('exp(<i>r<sub>i</sub></i>/τ)', `${SUM('j')}exp(<i>r<sub>j</sub></i>/τ)`)}<span
            class="op">,</span><i>w<sub>i</sub></i><span class="op">=</span><i>p<sub>i</sub></i><span
            class="op">−</span>${FRAC('1', '<i>N</i><sub>c</sub>')}</div>
          <span class="lr-note">${SUM('i')} <i>w<sub>i</sub></i> = 0 (${esc(
            'centred within each site')})</span>
        </div></div>
        <div class="lr-block reveal-in" data-from="3"><div class="lr-in">
          <span class="lr-eqn">(7)</span>
          <span class="lr-tagline">${esc('LAIR objective')}</span>
          <div class="lr-math"><i>L</i>(θ)<span class="op">=</span>− ${SUM('i')}<i>w<sub>i</sub>
            s</i><sup>(<i>i</i>)</sup><span class="op">+</span>${FRAC('λ', '<i>N</i><sub>c</sub>')}${
            SUM('i')}(<i>s</i><sup>(<i>i</i>)</sup>)<sup>2</sup></div>
          <span class="lr-note"><i>s</i> ≈ β log(<i>p</i><sub>θ</sub> / <i>p</i><sub>ref</sub>)
          </span>
        </div></div>
        <div class="lr-block reveal-in" data-from="4"><div class="lr-in">
          <span class="lr-eqn">(8)</span>
          <span class="lr-tagline">${esc('The implicit-reward target')}</span>
          <div class="lr-math"><em>s*<sub>i</sub></em><span class="op">=</span>${
            FRAC('<i>N</i><sub>c</sub>', '2λ')}<i>w<sub>i</sub></i></div>
          <span class="lr-note">${esc('Higher fitness shifts the target upward.')}</span>
        </div></div>
        <div class="lr-block reveal-in" data-from="5"><div class="lr-in">
          <span class="lr-tagline">${esc('Held-out performance')}</span>
          <span class="lr-note" style="color:var(--fg)">${esc(
            'Spearman ρ, pooled across held-out folds.')}</span>
        </div></div>
      </div>
      <p class="deck-caption deck-detail reveal-in" data-from="5">${esc(
        `LAIR: arXiv:2605.26491, Eqs. (6)–(8), Fig. 2(a). Cartoon τ = ${TAU.toFixed(1)}; DN7A runs τ = ${RUN_TAU}.`)}</p>`;

    // ---- the surface: z is a sum of Gaussians, one per candidate, whose amplitudes are what the tilt moves
    const host = frame.querySelector('.lr-stage');
    const view = Deck.turntable(host, { radius: STAGE.radius, scale: 1, rock: 0.22, tilt: 0.62 });
    const T = window.ManimWeb.THREE;
    const geo = new T.PlaneGeometry(2 * FIELD.r, 2 * FIELD.r, FIELD.n, FIELD.n);
    const pos = geo.attributes.position;
    const col = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
    geo.setAttribute('color', col);
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide });
    const mesh = new T.Mesh(geo, mat);
    view.model.add(mesh);

    const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
    const BASE = hex(P.series[0]), UP = hex(P.series[4]), DOWN = hex(P.series[2]);
    const amps = PEAKS.map((p) => p.base);          // what is drawn now; the tween writes into this

    function surface() {
      const s2 = 2 * FIELD.sigma * FIELD.sigma;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v), y = pos.getY(v);
        let z = 0, up = 0, down = 0;
        for (let i = 0; i < PEAKS.length; i++) {
          const dx = x - PEAKS[i].at[0], dy = y - PEAKS[i].at[1];
          const g = Math.exp(-(dx * dx + dy * dy) / s2);
          z += amps[i] * g;
          // how far this peak has moved from where it started, which is what the colour says
          const d = (amps[i] - PEAKS[i].base) / PEAKS[i].base;
          if (d > 0) up += d * g; else down += -d * g;
        }
        pos.setZ(v, z * FIELD.h);
        const k = Math.min(1, up * 1.6), j = Math.min(1, down * 1.6);
        col.setXYZ(v, BASE[0] + (UP[0] - BASE[0]) * k + (DOWN[0] - BASE[0]) * j,
          BASE[1] + (UP[1] - BASE[1]) * k + (DOWN[1] - BASE[1]) * j,
          BASE[2] + (UP[2] - BASE[2]) * k + (DOWN[2] - BASE[2]) * j);
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
      geo.computeVertexNormals();
      view.dirty();
    }

    // ---- one label per basin, kept over its peak by the camera
    const labs = PEAKS.map((p, i) => {
      const el = document.createElement('div');
      el.className = 'lr-lab';
      el.innerHTML = `${p.name ? esc(name(p.key)) : ''}<b style="color:${w[i] > 0 ? P.series[4] : P.series[2]}">`
        + `${w[i] > 0 ? '▲ +' : '▼ −'}${Math.abs(w[i]).toFixed(3)}</b>`;
      host.appendChild(el);
      return el;
    });
    view.onRender = () => {
      PEAKS.forEach((p, i) => {
        const [x, y] = view.project([p.at[0], p.at[1], amps[i] * FIELD.h + 0.12]);
        labs[i].style.left = `${x}px`;
        labs[i].style.top = `${y}px`;
      });
    };

    let run = 0;
    function tween(to, ms) {
      const id = ++run, from = amps.slice();
      if (!ms) { to.forEach((v, i) => { amps[i] = v; }); surface(); return Promise.resolve(); }
      const t0 = performance.now();
      return new Promise((done) => {
        const tick = (clock) => {
          if (id !== run) return done();
          const u = Math.min(1, Math.max(0, (clock - t0) / ms));   // a frame can be stamped before t0
          const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
          to.forEach((v, i) => { amps[i] = from[i] + (v - from[i]) * e; });
          surface();
          if (u < 1) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
    }

    surface();
    return {
      enter(step, animate) {
        frame.classList.toggle('instant', !animate);
        Deck.show(frame, step, animate);
        frame.classList.toggle('lr-weighted', step >= 2);
        frame.classList.toggle('lr-done', step >= 5);   // the cartoon has done its job; the numbers take over
        [...frame.querySelectorAll('.lr-block')].forEach((el) =>
          el.classList.toggle('lr-past', +el.dataset.from < step));
        view.start();
        return tween(step >= 4 ? tilted : PEAKS.map((p) => p.base), animate && step === 4 ? 1500 : 0);
      },
      leave() { view.stop(); },
      freeze: view.render,
      destroy() { run++; geo.dispose(); mat.dispose(); view.dispose(); },
    };
  },
});
}
