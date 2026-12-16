// Rank history on an artist page (switch rank_history). One series, so no legend: the title names it.
// The line is brass on the dark surface; text stays in the text inks; a table view carries every value.

import { esc, t } from '../components.js';
import { locale } from '../i18n.js';
import { summarizeRankHistory, rankChartLayout } from '../../core/rank-history.js';

/** @param {string} d @param {Intl.DateTimeFormatOptions} [opts] */
const dateLabel = (d, opts = { month: 'short', day: 'numeric' }) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale(), { ...opts, timeZone: 'UTC' });

/** rows: null while loading, else the server's daily rows. */
export function rankHistoryHTML(rows) {
  const head = `<h2 class="eyebrow">${t('Rank history')}</h2>`;
  if (rows == null) return `<section class="rank-history">${head}<div class="skel skel-line"></div></section>`;
  const sum = summarizeRankHistory(rows);
  if (!sum) return `<section class="rank-history">${head}<p class="muted">${t('Not ranked yet. The server records ranks once a day, from the first day an artist is ranked.')}</p></section>`;
  const { latest, first, change } = sum;
  const trend = sum.days < 2 ? t('Recorded daily since {date}. The line appears after the second day.', { date: dateLabel(first.d) })
    : change > 0 ? t('Up {n} since {date}', { n: change, date: dateLabel(first.d) })
      : change < 0 ? t('Down {n} since {date}', { n: -change, date: dateLabel(first.d) })
        : t('No change since {date}', { date: dateLabel(first.d) });
  const L = rankChartLayout(rows);
  const last = L.points[L.points.length - 1];
  const chart = sum.days < 2 ? '' : `<div class="rank-chart" data-points="${esc(JSON.stringify(L.points.map((p) => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), d: dateLabel(p.d, { month: 'short', day: 'numeric', year: 'numeric' }), r: p.r, c: p.c }))))}">
    <svg viewBox="0 0 ${L.width} ${L.height}" role="img" aria-label="${esc(t('Worldwide rank from {from} to {to}: No. {a} to No. {b}', { from: dateLabel(first.d), to: dateLabel(latest.d), a: first.r, b: latest.r }))}">
      ${L.ticks.map((k) => `<line class="rank-grid" x1="${L.pad.left}" x2="${L.width - L.pad.right}" y1="${k.y}" y2="${k.y}"/><text class="rank-axis" x="${L.pad.left - 10}" y="${k.y + 4}" text-anchor="end">${esc(t('No. {n}', { n: k.r }))}</text>`).join('')}
      <text class="rank-axis" x="${L.pad.left}" y="${L.height - 6}">${esc(dateLabel(first.d))}</text>
      <text class="rank-axis" x="${L.width - L.pad.right}" y="${L.height - 6}" text-anchor="end">${esc(dateLabel(latest.d))}</text>
      ${L.segments.map((seg) => (seg.length > 1 ? `<polyline class="rank-line" points="${seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}"/>` : `<circle class="rank-dot" cx="${seg[0].x}" cy="${seg[0].y}" r="3"/>`)).join('')}
      <circle class="rank-end" cx="${last.x}" cy="${last.y}" r="4"/>
      <text class="rank-end-label" x="${last.x + 10}" y="${last.y + 4}">${esc(t('No. {n}', { n: last.r }))}</text>
      <line class="rank-cross" x1="0" x2="0" y1="${L.pad.top}" y2="${L.height - L.pad.bottom}" hidden/>
      <circle class="rank-hover" r="4" hidden/>
    </svg>
    <div class="rank-tip" role="status" hidden></div>
  </div>`;
  return `<section class="rank-history">${head}
    <p class="rank-headline"><b>${esc(t('No. {n} worldwide', { n: latest.r }))}</b>${latest.c ? ` <span class="muted">· ${esc(t('No. {n} in their country', { n: latest.c }))}</span>` : ''}</p>
    <p class="muted rank-trend">${esc(trend)}</p>
    ${chart}
    <details class="rank-table"><summary>${t('Show as a table')}</summary>
      <table><thead><tr><th>${t('Date')}</th><th>${t('Worldwide')}</th><th>${t('In their country')}</th><th>${t('Influence')}</th></tr></thead>
      <tbody>${rows.slice().reverse().map((x) => `<tr><td>${esc(dateLabel(x.d, { month: 'short', day: 'numeric', year: 'numeric' }))}</td><td>${x.r}</td><td>${x.c ?? '—'}</td><td>${x.s}</td></tr>`).join('')}</tbody></table>
    </details>
    <p class="fine">${t('Recorded by the server once a day (00:00 UTC) from the same scores as Rankings. Plans and payments play no part.')}</p>
  </section>`;
}
