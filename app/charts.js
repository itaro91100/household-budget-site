/* Hearth & Ledger — small chart helpers. Everything is drawn as inline
   SVG or plain HTML, so the charts work offline with no library. */

'use strict';

/* Format a number as dollars, e.g. 1234.5 -> "$1,234.50". */
function money(amount) {
  return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* Format a date string "2026-11-04" as "Nov 4". */
function shortDate(iso) {
  const parts = iso.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]);
}

/* Escape text for safe insertion into HTML. */
function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* A donut chart of spending by category. `slices` is a list of
   {name, amount, color}. Returns an SVG string, 180x180, with a hole
   that shows the total in the middle. */
function donutChart(slices, total) {
  const size = 180;
  const radius = 80;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  let parts = '';
  for (const slice of slices) {
    const share = total > 0 ? slice.amount / total : 0;
    const len = Math.max(share * circumference - 2, 0);
    parts += '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius +
      '" fill="none" stroke="' + slice.color + '" stroke-width="26" ' +
      'stroke-dasharray="' + len.toFixed(1) + ' ' + (circumference - len).toFixed(1) + '" ' +
      'stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
    offset += share * circumference;
  }
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size +
    '" role="img" aria-label="Spending by category, total ' + money(total) + '">' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none" stroke="#ece5d3" stroke-width="26"/>' +
    parts +
    '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" font-size="13" fill="#5b6656">Spent in Nov</text>' +
    '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" font-size="19" font-weight="700" fill="#143a27">' + money(total) + '</text>' +
    '</svg>';
}

/* A horizontal comparison bar: two bars, this month vs last month,
   scaled to the larger of the two. */
function compareBars(now, before) {
  const max = Math.max(now, before, 1);
  const nowPct = Math.round((now / max) * 100);
  const beforePct = Math.round((before / max) * 100);
  return '<div style="display:grid;gap:4px">' +
    '<div class="bar"><i style="width:' + nowPct + '%"></i></div>' +
    '<div class="bar"><i class="warn" style="width:' + beforePct + '%"></i></div>' +
    '</div>';
}
