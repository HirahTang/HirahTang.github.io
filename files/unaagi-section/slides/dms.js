// The deep mutational scan, built up the way it was measured: the peptide, one position in it, every amino
// acid put there in turn, what each one cost, and the row of numbers that comes out — then the same at every
// position, which is the matrix. The numbers are the published PUMA scan (Rogers, Passioura & Suga, PNAS 2018,
// Fig. 2E) through tools/prep_matrix.py. Nothing here is predicted: this is the assay the model is scored on.
//
// Steps: 1 the peptide, drawn flat from the same coordinates as the previous slide, with Leu141 marked ·
// 2 eight of the amino acids that could go there, fanned out of that position · 3 what each one cost,
// measured · 4 they fly into their places in a row of 40 · 5 the row shrinks into the matrix and every other
// position fills in · 6 the colour scale.
//
// The eight chips are columns of that row chosen to span the outcome; the other 32 cells fade in behind them.
// Which eight is the only presentation choice on the slide — every number is read from the data.
{
const SITE = '141';                 // the position the row is built for (the task slide's residue)
const SHOWN = ['ILE', 'ALA', 'TRP', 'PRO', 'TBU', 'CPA', '2NP', 'MEA'];   // the eight that fan out
const ONE = { ALA: 'A', ARG: 'R', ASN: 'N', ASP: 'D', CYS: 'C', GLN: 'Q', GLU: 'E', GLY: 'G', HIS: 'H',
  ILE: 'I', LEU: 'L', LYS: 'K', MET: 'M', PHE: 'F', PRO: 'P', SER: 'S', THR: 'T', TRP: 'W', TYR: 'Y', VAL: 'V' };
// how the assay's codes are written in the paper (anything not here is a canonical three-letter code)
const PRETTY = { ABU: 'Abu', NVA: 'Nva', NLE: 'Nle', AHP: 'Ahp', AOC: 'Aoc', TME: 'TMe', HSM: 'hSM', TBU: 'tBu',
  CPA: 'Cpa', CHA: 'Cha', AIB: 'Aib', MEG: 'MeG', MEA: 'MeA', MEB: 'MeB', MEF: 'MeF', '2TH': '2Th', '3TH': '3Th',
  YME: 'YMe', '2NP': '2Np', BZT: 'Bzt', DAL: 'DAl' };
const CLIP = { neg: 2, pos: 4 };    // where the colour scale saturates, as in the published figure
const G = { x: 326, y: 236, w: 1114, h: 510 };   // the matrix, in the figure's 1600 x 900 units
const ZOOM = 4, STRIP_Y = 470;      // the picked row, enlarged in place: it swells out of its own row
const PEP = { x: 96, y: 200, w: 200, h: 520 };   // the peptide, drawn flat from its own coordinates
const CHIP = { x: 420, y: 186, w: 176, h: 56, gap: 70 };

Deck.slide('dms', {
  steps: 6,
  notes: 'The measurement the whole benchmark rests on, in the order it was done. The peptide is the one from '
    + 'the previous slide, with the same coordinates shown flat. We focus on Leu141. Put every '
    + 'other amino acid there in turn — 18 canonical, 21 not — and measure what each costs in binding: ΔΔG, '
    + 'positive meaning worse than the wild-type peptide. Those forty numbers are one row. Do it at every '
    + 'position and the rows stack into the matrix: 34 x 40, 1,326 measured cells, the 34 blanks being the '
    + 'wild-type residue itself. Leu141 makes the argument on its own — every substitution that keeps the '
    + 'binding is outside the twenty. The eight chips are picked to span the outcome; the rest of the row is '
    + 'the same data.',

  mount(frame, { palette: P, data, css, esc }) {
    const D = data.puma_dms;
    const ri = D.rows.findIndex((r) => r.key === SITE);
    const cw = G.w / D.cols.length, ch = G.h / D.rows.length;
    const canonical = (key) => !(key in PRETTY);
    const name = (key) => PRETTY[key] || key[0] + key.slice(1).toLowerCase();

    // the diverging scale: red below zero (binds better than wild type), blue above it, saturating at CLIP
    const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
    const mix = (a, b, t) => `rgb(${hex(a).map((v, k) => Math.round(v + (hex(b)[k] - v) * t)).join(',')})`;
    const colour = (v) => (v === null ? 'none'
      : v < 0 ? mix(P.bg, P.series[4], Math.min(1, -v / CLIP.neg))
        : mix(P.bg, P.series[2], Math.min(1, v / CLIP.pos)));

    // what the picked row says — counted from the data, so the words follow it
    const row = D.cols.map((c, k) => ({ c, k, v: D.values[ri][k] })).filter((x) => x.v !== null);
    const chips = SHOWN.map((key) => row.find((x) => x.c.key === key)).filter(Boolean);

    const CAPTIONS = {
      1: `One position: ${name(D.rows[ri].label)}${SITE}.`,
      2: 'Test every other amino acid at this position.',
      3: 'Measure the binding change, ΔΔG, relative to the wild-type peptide.',
      5: `One row per position: ${D.rows.length} × ${D.cols.length}, ${D.measured} measurements.`,
      6: 'Red: stronger binding than wild type. Blue: weaker binding.',
    };

    css(`
      .dm-fig { position: absolute; inset: 0; }
      .dm-fig svg { display: block; width: 100%; height: 100%; }
      .dm-fig text { font-family: Lato, sans-serif; }
      .dm-fig .reveal-in { transform: none; }          /* SVG parts fade in place */
      /* the row travels twice: the chips fly into it, then it shrinks into the matrix */
      .dm-pick, .dm-cols, .dm-chip { transform-box: view-box; transform-origin: 0 0;
        transition: transform .85s cubic-bezier(.45, 0, .25, 1); }
      .dm-zoom .dm-pick { transform: var(--pick); }
      .dm-zoom .dm-cols { transform: var(--cols); }
      /* a chip hands over to its cell: it is on its way out as the row fades in under it */
      .dm-chip { transition: transform .85s cubic-bezier(.45, 0, .25, 1), opacity .3s .55s; }
      .dm-flown .dm-chip { transform: var(--to); opacity: 0; }
      .dm-rest { transition: opacity .5s; }
      .instant .dm-pick, .instant .dm-cols, .instant .dm-chip, .instant .dm-rest { transition: none; }
      .dm-caption { position: absolute; left: 4.2%; top: 87%; width: 92%; font-size: var(--t-body); }
      .dm-caption div { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .5s; }
      .dm-caption div.in { opacity: 1; }
      .instant .dm-caption div { transition: none; }
    `);

    const X = (k) => G.x + k * cw, Y = (i) => G.y + i * ch;
    const cell = (i, k, v, delay = 0) => (v === null
      ? `<rect x="${(X(k) + cw * 0.3).toFixed(1)}" y="${(Y(i) + ch / 2 - 0.6).toFixed(1)}"
          width="${(cw * 0.4).toFixed(1)}" height="1.2" fill="${P.detail}"/>`
      : `<rect x="${(X(k) + 0.3).toFixed(1)}" y="${(Y(i) + 0.3).toFixed(1)}" width="${(cw - 0.6).toFixed(1)}"
          height="${(ch - 0.6).toFixed(1)}" fill="${colour(v)}"${
          delay ? ` style="transition-delay:${delay}s"` : ''}/>`);

    // ---- the peptide, flat: its own Cα coordinates (data/puma_mcl1.js, the previous slide's structure),
    // projected onto the plane that shows the helix side-on, its long axis up the page
    const ca = data.puma_mcl1.chains.B.ca;
    const nums = data.puma_mcl1.chains.B.residues.map((r) => r.num);
    const sub3 = (a, b) => a.map((v, k) => v - b[k]);
    const dot = (a, b) => a.reduce((t, v, k) => t + v * b[k], 0);
    const unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };
    const mid = ca.reduce((a, p) => a.map((v, k) => v + p[k] / ca.length), [0, 0, 0]);
    const axis = unit(sub3(ca[ca.length - 1], ca[0]));                  // the helix axis
    const off = ca.map((p) => { const d = sub3(p, mid); return sub3(d, axis.map((v) => v * dot(d, axis))); });
    const wide = unit(off.reduce((a, q) => (Math.hypot(...q) > Math.hypot(...a) ? q : a)));  // widest offset
    const flat = ca.map((p, i) => [dot(off[i], wide), dot(sub3(p, mid), axis)]);
    const span = (k) => [Math.min(...flat.map((q) => q[k])), Math.max(...flat.map((q) => q[k]))];
    const [x0, x1] = span(0), [y0, y1] = span(1);
    const sc = Math.min(PEP.w / (x1 - x0 || 1), PEP.h / (y1 - y0));
    const pts = flat.map((q) => [PEP.x + PEP.w / 2 + (q[0] - (x0 + x1) / 2) * sc, PEP.y + PEP.h - (q[1] - y0) * sc]);
    const pi = nums.indexOf(+SITE);
    const peptide = `<g class="reveal-in" data-show="1 2 3 4">
      <polyline points="${pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none"
        stroke="${P.accent}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".4"/>
      ${pts.map((q, i) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${i === pi ? 11 : 6}"
        fill="${i === pi ? P.accent : P.bg}" stroke="${i === pi ? P.accent : P.muted}" stroke-width="2"/>`).join('')}
      <text x="${(pts[pi][0] - 24).toFixed(1)}" y="${(pts[pi][1] + 6).toFixed(1)}" font-size="20"
        font-weight="700" text-anchor="end" fill="${P.accent}">${esc(`${name(D.rows[ri].label)}${SITE}`)}</text>
      <text x="${PEP.x + PEP.w / 2}" y="${PEP.y - 24}" font-size="16" text-anchor="middle"
        fill="${P.muted}">${esc('PUMA peptide')}</text></g>`;

    // ---- the candidates, fanned out of that position, each flying to its own column in the row at step 4
    const chipY = (i) => CHIP.y + i * CHIP.gap;
    const fan = chips.map((x, i) => {
      const cx = CHIP.x + CHIP.w / 2, cy = chipY(i) + CHIP.h / 2;
      const to = `translate(${(X(x.k) + cw / 2 - cx).toFixed(1)}px, ${(STRIP_Y - cy).toFixed(1)}px) scale(.16)`;
      return `<path class="reveal-in" data-show="2 3" d="M${(pts[pi][0] + 15).toFixed(1)},${pts[pi][1].toFixed(1)}
            C${CHIP.x - 70},${pts[pi][1].toFixed(1)} ${CHIP.x - 70},${cy.toFixed(1)} ${CHIP.x - 8},${cy.toFixed(1)}"
            fill="none" stroke="${P.detail}" stroke-width="1.2"/>
        <g class="dm-chip" style="--to:${to}; transform-origin:${cx.toFixed(1)}px ${cy.toFixed(1)}px">
          <g class="reveal-in" data-from="2">
            <rect x="${CHIP.x}" y="${chipY(i)}" width="${CHIP.w}" height="${CHIP.h}" rx="10" fill="${P.bg}"
              stroke="${canonical(x.c.key) ? P.muted : P.fg}" stroke-width="2"/>
            <text x="${CHIP.x + 16}" y="${chipY(i) + 36}" font-size="23" font-weight="700"
              fill="${canonical(x.c.key) ? P.muted : P.fg}">${esc(name(x.c.key))}</text></g>
          <g class="reveal-in" data-from="3">
            <rect x="${CHIP.x + 94}" y="${chipY(i) + 9}" width="${CHIP.w - 106}" height="${CHIP.h - 18}" rx="7"
              fill="${colour(x.v)}" stroke="${P.detail}" stroke-width="1"/>
            <text x="${(CHIP.x + 94 + (CHIP.w - 106) / 2).toFixed(1)}" y="${chipY(i) + 36}" font-size="20"
              text-anchor="middle" fill="${P.fg}">${esc(x.v > 0 ? `+${x.v.toFixed(2)}` : x.v.toFixed(2))}</text>
          </g></g>`;
    }).join('');
    const more = `<text class="reveal-in" data-show="2 3" x="${CHIP.x + CHIP.w / 2}"
      y="${chipY(chips.length) + 24}" font-size="18" text-anchor="middle" fill="${P.muted}">${
      esc(`… and ${row.length - chips.length} more`)}</text>`;

    // ---- every row but the picked one, each its own group so they wash in from the picked row outwards
    const rest = D.rows.map((r, i) => (i === ri ? '' : `<g class="dm-rest reveal-in" data-from="5"
      style="transition-delay:${(0.014 * Math.abs(i - ri)).toFixed(3)}s">${
      D.cols.map((c, k) => cell(i, k, D.values[i][k])).join('')}</g>`)).join('');

    // ---- the picked row: the chips land in it at step 4, and it carries the whole row from then on
    const pick = `<g class="dm-pick" style="--pick:translate(0px, ${
      (STRIP_Y - ZOOM * (Y(ri) + ch / 2)).toFixed(1)}px) scale(1, ${ZOOM})">
      <g class="reveal-in" data-from="4">${D.cols.map((c, k) => cell(ri, k, D.values[ri][k],
        chips.some((x) => x.k === k) ? 0.5 : 0.15)).join('')}</g></g>`;

    // ---- the amino acids across the top; they ride down with the row while it stands on its own
    const cols = `<g class="dm-cols" style="--cols:translate(0px, ${
      (STRIP_Y - ZOOM * ch / 2 - G.y).toFixed(1)}px)">
      ${D.cols.map((c, k) => `<g transform="rotate(-90 ${(X(k) + cw / 2).toFixed(1)} ${G.y - 12})"><text
        class="reveal-in" data-from="4" x="${(X(k) + cw / 2).toFixed(1)}" y="${G.y - 12}" font-size="13"
        fill="${canonical(c.key) ? P.muted : P.fg}">${esc(name(c.key))}</text></g>`).join('')}
      <line class="reveal-in" data-from="4" x1="${X(19).toFixed(1)}" y1="${G.y - 58}" x2="${X(19).toFixed(1)}"
        y2="${G.y - 4}" stroke="${P.detail}" stroke-width="1"/>
      <text class="reveal-in" data-from="4" x="${(X(19) - 10).toFixed(1)}" y="${G.y - 64}" font-size="15"
        text-anchor="end" fill="${P.muted}">${esc('canonical')}</text>
      <text class="reveal-in" data-from="4" x="${(X(19) + 10).toFixed(1)}" y="${G.y - 64}" font-size="15"
        fill="${P.fg}">${esc('non-canonical')}</text></g>`;

    // ---- the sequence down the left, once the matrix is there
    const seq = D.rows.map((r, i) => `<text class="reveal-in" data-from="5" x="${G.x - 12}"
        y="${(Y(i) + ch / 2 + 4.5).toFixed(1)}" font-size="13" text-anchor="end"
        fill="${i === ri ? P.accent : P.muted}" font-weight="${i === ri ? 700 : 400}">${esc(ONE[r.label] || '?')}</text>
      ${(+r.key) % 5 === 0 || i === ri ? `<text class="reveal-in" data-from="5" x="${G.x - 26}"
        y="${(Y(i) + ch / 2 + 4.5).toFixed(1)}" font-size="12" text-anchor="end"
        fill="${i === ri ? P.accent : P.detail}">${esc(r.key)}</text>` : ''}`).join('');

    // ---- the colour scale, in the margin the peptide leaves behind
    const BAR = { x: 150, y: 300, w: 26, h: 246 };
    const bar = [...Array(41)].map((_, k) => `<rect x="${BAR.x}" y="${(BAR.y + k * (BAR.h / 41)).toFixed(1)}"
      width="${BAR.w}" height="${(BAR.h / 41 + 0.3).toFixed(2)}"
      fill="${colour(-CLIP.neg + (k / 40) * (CLIP.neg + CLIP.pos))}"/>`).join('');
    const legend = `<g class="reveal-in" data-from="6">${bar}
      <rect x="${BAR.x - 0.5}" y="${BAR.y - 0.5}" width="${BAR.w + 1}" height="${BAR.h + 1}" fill="none"
        stroke="${P.detail}" stroke-width="1"/>
      ${[[-CLIP.neg, BAR.y], [0, BAR.y + BAR.h * (CLIP.neg / (CLIP.neg + CLIP.pos))], [CLIP.pos, BAR.y + BAR.h]]
        .map(([v, y]) => `<text x="${BAR.x + BAR.w + 8}" y="${(y + 5).toFixed(1)}" font-size="13"
          fill="${P.muted}">${esc(v > 0 ? `+${v}` : `${v}`)}</text>`).join('')}
      <g transform="rotate(-90 ${BAR.x - 12} ${BAR.y + BAR.h / 2})"><text x="${BAR.x - 12}"
        y="${BAR.y + BAR.h / 2}" font-size="14" fill="${P.muted}" text-anchor="middle">${
        esc('ΔΔG (kcal/mol)')}</text></g>
      <text x="${BAR.x}" y="${BAR.y - 18}" font-size="14" fill="${P.series[4]}">${esc('binds better')}</text>
      <text x="${BAR.x}" y="${BAR.y + BAR.h + 26}" font-size="14" fill="${P.series[2]}">${
        esc('binds worse')}</text></g>`;

    const credit = `<text class="reveal-in" data-from="1" x="1540" y="118" font-size="12" text-anchor="end"
      fill="${P.detail}">${esc('Measured values: Rogers, Passioura & Suga, PNAS 2018, Fig. 2E.')}</text>`;

    frame.innerHTML = `
      <h2 class="deck-heading reveal-in in">${esc('Deep mutational scanning (DMS)')}</h2>
      <div class="dm-fig"><svg viewBox="0 0 1600 900">
        ${rest}${pick}${cols}${seq}${peptide}${fan}${more}${legend}${credit}</svg></div>
      <div class="dm-caption">${Object.entries(CAPTIONS).map(([st, c]) =>
        `<div data-show="${st}">${esc(c)}</div>`).join('')}</div>`;

    const caps = [...frame.querySelectorAll('.dm-caption div')];
    return {
      enter(step, animate) {
        frame.classList.toggle('instant', !animate);
        void frame.offsetWidth;
        frame.classList.toggle('dm-flown', step >= 4);   // the chips have flown into the row
        frame.classList.toggle('dm-zoom', step === 4);   // the row stands enlarged on its own
        caps.forEach((el) => el.classList.toggle('in', +el.dataset.show === step));
        Deck.show(frame, step, animate);
      },
    };
  },
});
}
