// What the sampled density is for. Two panels over the same 40 columns, both reading upwards and both
// meaning the same thing — taller is worse — so comparing them is a matter of looking down the two rows.
//
// The point of the slide is the middle step. The model's score and the assay's ΔΔG are in different units, so
// a bar in one panel cannot be compared with a bar in the other; ranking each panel within itself puts both on
// the same axis (1 to 39, worst tallest), which is exactly what Spearman's ρ does before it correlates. The
// bars animate from their raw heights into their rank heights, so you can watch the two silhouettes become
// comparable.
//
// Steps: 1 the model's score · 2 the assay's ΔΔG under it · 3 both turned into ranks, the same scale in each
// panel · 4 rank against rank, and ρ.
//
// The model's side inherits slide 9's ILLUSTRATIVE counts, so the ρ here is illustrative too. It is computed
// live from SHAPE, so wiring in a banked run makes this number real with it. The ΔΔG side is real throughout.
{
const SITE = '141';
const SHAPE = { LEU: 230, ILE: 120, VAL: 95, NLE: 70, MET: 58, PHE: 46, ABU: 40, NVA: 38, ALA: 34, CHA: 30,
  TBU: 26, CPA: 24, THR: 20, AHP: 18, CYS: 16, SER: 14, TRP: 12, AOC: 11, TYR: 10, GLY: 9, TME: 8 };
const N = 1000;
const CH = { x: 322, w: 1218, hi: 420, lo: 700, h: 152 };   // the two baselines, in 1600 x 900 units
const S = { x: 70, y: 430, w: 200 };                        // the rank-against-rank square

Deck.slide('compare', {
  steps: 4,
  notes: 'Two panels, the same 40 columns, and in both of them a taller bar means worse: the model builds it '
    + 'less often, the assay measured less binding. The catch is that the two are in different units — a '
    + 'log-likelihood ratio and a free energy — so the heights cannot be compared across the panels as they '
    + 'stand. Ranking each panel within itself fixes that, and it is all Spearman does: both axes become 1 to '
    + '39, and the question is only whether the two orders agree. Watch the silhouettes at step 3 — where the '
    + 'two panels rise and fall together, the model has the order right. One position gives one ρ; pooling '
    + 'over positions and assays gives the numbers on the next slide. The model side is still the illustrative '
    + 'density, so the ρ printed is illustrative with it; the ΔΔG side is the real scan.',

  mount(frame, { palette: P, data, css, esc }) {
    const D = data.puma_dms;
    const ri = D.rows.findIndex((r) => r.key === SITE);
    const PRETTY = { ABU: 'Abu', NVA: 'Nva', NLE: 'Nle', AHP: 'Ahp', AOC: 'Aoc', TME: 'TMe', HSM: 'hSM',
      TBU: 'tBu', CPA: 'Cpa', CHA: 'Cha', AIB: 'Aib', MEG: 'MeG', MEA: 'MeA', MEB: 'MeB', MEF: 'MeF',
      '2TH': '2Th', '3TH': '3Th', YME: 'YMe', '2NP': '2Np', BZT: 'Bzt', DAL: 'DAl' };
    const canonical = (key) => !(key in PRETTY);
    const name = (key) => PRETTY[key] || key[0] + key.slice(1).toLowerCase();

    const cols = D.cols.map((c) => c.key);
    const raw = cols.map((k) => SHAPE[k] || 0);
    const scale = N / raw.reduce((a, v) => a + v, 0);
    const counts = raw.map((v) => Math.round(v * scale));
    const p = counts.map((v) => (v + 1) / (N + counts.length));
    const wt = cols.indexOf(D.rows[ri].label);
    const dnll = p.map((v) => -Math.log(v) + Math.log(p[wt]));   // bigger: the model builds it less often
    const ddg = D.values[ri];                                    // bigger: the assay measured worse binding
    const live = cols.map((k, i) => i).filter((i) => i !== wt && ddg[i] !== null);

    // ranks within each panel, average ranks for ties (the model ties everything it never built)
    const ranked = (vals) => {
      const order = live.map((i) => [vals[i], i]).sort((a, b) => a[0] - b[0]);
      const r = {};
      for (let i = 0; i < order.length;) {
        let j = i;
        while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j += 1;
        const mid = (i + j) / 2 + 1;
        for (let m = i; m <= j; m += 1) r[order[m][1]] = mid;
        i = j + 1;
      }
      return r;
    };
    const rankA = ranked(dnll), rankB = ranked(ddg);
    const n = live.length;
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const rho = (() => {
      const xs = live.map((i) => rankA[i]), ys = live.map((i) => rankB[i]);
      const mx = mean(xs), my = mean(ys);
      const num = xs.reduce((s, v, i) => s + (v - mx) * (ys[i] - my), 0);
      const den = Math.sqrt(xs.reduce((s, v) => s + (v - mx) ** 2, 0) * ys.reduce((s, v) => s + (v - my) ** 2, 0));
      return num / den;
    })();

    // heights: raw (each panel on its own units) and ranked (both panels 1..n). Tall is bad in both.
    const spanOf = (vals) => { const vs = live.map((i) => vals[i]); return [Math.min(...vs), Math.max(...vs)]; };
    const [aLo, aHi] = spanOf(dnll), [bLo, bHi] = spanOf(ddg);
    const rawH = { a: (i) => ((dnll[i] - aLo) / (aHi - aLo)) * CH.h,
                   b: (i) => ((ddg[i] - bLo) / (bHi - bLo)) * CH.h };
    const rankH = { a: (i) => (rankA[i] / n) * CH.h, b: (i) => (rankB[i] / n) * CH.h };

    const cw = CH.w / cols.length;
    const X = (i) => CH.x + i * cw;

    css(`
      .cm-fig { position: absolute; inset: 0; }
      .cm-fig svg { display: block; width: 100%; height: 100%; }
      .cm-fig text { font-family: Lato, sans-serif; }
      .cm-fig .reveal-in { transform: none; }
    `);

    const base = (side) => CH[side === 'a' ? 'hi' : 'lo'];
    const bars = (side, from) => live.map((i) => `<rect class="cm-bar reveal-in" data-side="${side}"
        data-i="${i}" data-from="${from}" x="${(X(i) + 1.5).toFixed(1)}" y="${base(side)}"
        width="${(cw - 3).toFixed(1)}" height="0" rx="2" fill="${canonical(cols[i]) ? P.muted : P.accent}"
        fill-opacity="${side === 'a' && !counts[i] ? 0.45 : 1}"/>`).join('')
      + `<text class="reveal-in" data-from="${from}" x="${(X(wt) + cw / 2).toFixed(1)}" y="${base(side) - 8}"
        font-size="12" text-anchor="middle" fill="${P.detail}">wt</text>`;

    const axis = (side, from, title, sub) => `
      <line class="reveal-in" data-from="${from}" x1="${CH.x}" y1="${CH[side]}" x2="${CH.x + CH.w}"
        y2="${CH[side]}" stroke="${P.detail}" stroke-width="1.5"/>
      <text class="reveal-in" data-from="${from}" x="${CH.x}" y="${CH[side] - CH.h - 34}" font-size="19"
        fill="${P.fg}">${esc(title)}</text>
      <text class="cm-sub reveal-in" data-side="${side === 'hi' ? 'a' : 'b'}" data-from="${from}"
        x="${CH.x}" y="${CH[side] - CH.h - 12}" font-size="15" fill="${P.muted}">${esc(sub)}</text>`;

    const names = cols.map((k, i) => `<g transform="rotate(-90 ${(X(i) + cw / 2).toFixed(1)} ${CH.lo + 16})">
      <text class="reveal-in" data-from="1" x="${(X(i) + cw / 2).toFixed(1)}" y="${CH.lo + 16}" font-size="13"
        text-anchor="end" fill="${canonical(k) ? P.muted : P.fg}">${esc(name(k))}</text></g>`).join('');

    // rank against rank, and the number it gives
    const px = (r) => S.x + ((r - 1) / (n - 1)) * S.w;
    const py = (r) => S.y + S.w - ((r - 1) / (n - 1)) * S.w;
    const scatter = `<g class="reveal-in" data-from="4">
      <rect x="${S.x}" y="${S.y}" width="${S.w}" height="${S.w}" fill="none" stroke="${P.detail}" stroke-width="1.5"/>
      <line x1="${S.x}" y1="${S.y + S.w}" x2="${S.x + S.w}" y2="${S.y}" stroke="${P.detail}" stroke-width="1"
        stroke-dasharray="5 5"/>
      ${live.map((i) => `<circle cx="${px(rankA[i]).toFixed(1)}" cy="${py(rankB[i]).toFixed(1)}" r="4.5"
        fill="${canonical(cols[i]) ? P.muted : P.accent}" fill-opacity=".85"/>`).join('')}
      <text x="${S.x}" y="${S.y - 12}" font-size="14" fill="${P.muted}">${esc('measured rank')}</text>
      <text x="${S.x + S.w}" y="${S.y + S.w + 22}" font-size="14" text-anchor="end"
        fill="${P.muted}">${esc('predicted rank')}</text>
      <text x="${S.x}" y="${S.y + S.w + 78}" font-size="34" font-weight="700" fill="${P.fg}">${
        esc(`ρ = ${rho.toFixed(2)}`)}</text>
      <text x="${S.x}" y="${S.y + S.w + 104}" font-size="15" fill="${P.muted}">${
        esc(`Spearman ρ for ${n} substitutions`)}</text>
      <text x="${S.x}" y="${S.y + S.w + 126}" font-size="14" fill="${P.detail}">${
        esc('based on illustrative counts')}</text></g>`;

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('Evaluating predictions with Spearman ρ')}</h2>
      <div class="cm-fig"><svg viewBox="0 0 1600 900">
        ${axis('hi', 1, 'model prediction', 'ΔNLL: taller bars mean less frequent samples')}
        ${axis('lo', 2, 'measured binding', 'ΔΔG: taller bars mean weaker binding')}
        ${bars('a', 1)}${bars('b', 2)}${names}${scatter}
        <text class="reveal-in" data-from="1" x="${S.x}" y="${S.y - 56}" font-size="20"
          fill="${P.fg}">${esc(`${name(D.rows[ri].label)}${SITE}`)}</text>
        <text class="reveal-in" data-from="2" x="1540" y="118" font-size="12" text-anchor="end"
          fill="${P.detail}">${esc('Measured values: Rogers, Passioura & Suga, PNAS 2018, Fig. 2E.')}</text>
      </svg></div>
      <p class="deck-caption reveal-in" data-from="4">${esc(
        'Spearman ρ measures agreement between the predicted and measured rankings.')}</p>`;

    const subs = [...frame.querySelectorAll('.cm-sub')];
    const bits = [...frame.querySelectorAll('.cm-bar')].map((el) => ({
      el, side: el.dataset.side, i: +el.dataset.i, y0: base(el.dataset.side) }));

    // mix = 0: each panel on its own units. mix = 1: both panels ranked 1..n.
    const draw = (mix) => bits.forEach(({ el, side, i, y0 }) => {
      const h = rawH[side](i) * (1 - mix) + rankH[side](i) * mix;
      el.setAttribute('y', (y0 - h).toFixed(1));
      el.setAttribute('height', Math.max(0, h).toFixed(1));
    });
    const LABEL = {
      0: { a: 'ΔNLL: taller bars mean less frequent samples', b: 'ΔΔG: taller bars mean weaker binding' },
      1: { a: `rank, 1 to ${n}: taller bars mean less frequent samples`,
           b: `rank, 1 to ${n}: taller bars mean weaker binding` },
    };

    let run = 0, now = 0;
    function tween(target, ms) {
      const id = ++run, from = now;
      subs.forEach((el) => { el.textContent = LABEL[target][el.dataset.side]; });
      if (!ms) { now = target; draw(target); return Promise.resolve(); }
      const t0 = performance.now();
      return new Promise((done) => {
        const tick = (clock) => {
          if (id !== run) return done();
          const u = Math.min(1, Math.max(0, (clock - t0) / ms));   // a frame can be stamped before t0
          now = from + (target - from) * (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
          draw(now);
          if (u < 1) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
    }

    draw(0);
    return {
      enter(step, animate) {
        frame.classList.toggle('instant', !animate);
        void frame.offsetWidth;
        Deck.show(frame, step, animate);
        return tween(step >= 3 ? 1 : 0, animate && step === 3 ? 1100 : 0);
      },
      destroy() { run++; },
    };
  },
});
}
