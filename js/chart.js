// SVG renderer for Describe Image charts (bar, line, pie, table, process).
const COLORS = ['#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#e53935', '#00acc1', '#6d4c41'];
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export function chartSVG(c) {
  const W = 620, H = 380;
  let body = '';
  const title = `<text x="${W / 2}" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#222">${esc(c.title)}</text>`;
  if (c.type === 'bar' || c.type === 'line') {
    const max = Math.max(...c.values) * 1.15, min = c.type === 'line' ? Math.min(...c.values) * 0.85 : 0;
    const x0 = 70, y0 = H - 50, w = W - 100, h = H - 110;
    const step = w / c.labels.length;
    for (let i = 0; i <= 5; i++) {
      const v = min + (max - min) * i / 5, y = y0 - h * i / 5;
      body += `<line x1="${x0}" x2="${x0 + w}" y1="${y}" y2="${y}" stroke="#e0e0e0"/><text x="${x0 - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#555">${Math.round(v * 10) / 10}</text>`;
    }
    const pts = c.values.map((v, i) => [x0 + step * i + step / 2, y0 - h * (v - min) / (max - min)]);
    if (c.type === 'bar') c.values.forEach((v, i) => {
      const bw = step * 0.55, x = x0 + step * i + (step - bw) / 2, y = pts[i][1];
      body += `<rect x="${x}" y="${y}" width="${bw}" height="${y0 - y}" fill="${COLORS[i % COLORS.length]}" rx="3"/><text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="12" fill="#222">${v}</text>`;
    });
    else {
      body += `<polyline fill="none" stroke="#1e88e5" stroke-width="3" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
      pts.forEach((p, i) => body += `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#1e88e5"/><text x="${p[0]}" y="${p[1] - 10}" text-anchor="middle" font-size="12" fill="#222">${c.values[i]}</text>`);
    }
    c.labels.forEach((l, i) => body += `<text x="${x0 + step * i + step / 2}" y="${y0 + 18}" text-anchor="middle" font-size="12" fill="#333">${esc(l)}</text>`);
    body += `<line x1="${x0}" x2="${x0}" y1="${y0 - h}" y2="${y0}" stroke="#555"/><line x1="${x0}" x2="${x0 + w}" y1="${y0}" y2="${y0}" stroke="#555"/>`;
    body += `<text x="18" y="${y0 - h / 2}" transform="rotate(-90 18 ${y0 - h / 2})" text-anchor="middle" font-size="12" fill="#555">${esc(c.unit)}</text>`;
  } else if (c.type === 'pie') {
    const cx = 200, cy = 205, r = 140, tot = c.values.reduce((a, b) => a + b, 0); let a0 = -Math.PI / 2;
    c.values.forEach((v, i) => {
      const a1 = a0 + v / tot * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0;
      body += `<path d="M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z" fill="${COLORS[i]}" stroke="#fff" stroke-width="2"/>`;
      const am = (a0 + a1) / 2; body += `<text x="${cx + r * .65 * Math.cos(am)}" y="${cy + r * .65 * Math.sin(am) + 4}" text-anchor="middle" font-size="13" fill="#fff" font-weight="700">${v}%</text>`;
      body += `<rect x="390" y="${90 + i * 32}" width="18" height="18" fill="${COLORS[i]}"/><text x="416" y="${104 + i * 32}" font-size="14" fill="#222">${esc(c.labels[i])}</text>`;
      a0 = a1;
    });
  } else if (c.type === 'table') {
    const cols = ['City', ...c.cols], cw = [160, 200, 160], x0 = 50;
    cols.forEach((h, j) => body += `<rect x="${x0 + cw.slice(0, j).reduce((a, b) => a + b, 0)}" y="55" width="${cw[j]}" height="36" fill="#1e88e5"/><text x="${x0 + cw.slice(0, j).reduce((a, b) => a + b, 0) + 10}" y="78" font-size="13" fill="#fff" font-weight="700">${esc(h)}</text>`);
    c.labels.forEach((l, i) => [l, ...c.rows[i]].forEach((v, j) => {
      const x = x0 + cw.slice(0, j).reduce((a, b) => a + b, 0), y = 91 + i * 36;
      body += `<rect x="${x}" y="${y}" width="${cw[j]}" height="36" fill="${i % 2 ? '#f5f5f5' : '#fff'}" stroke="#ddd"/><text x="${x + 10}" y="${y + 23}" font-size="13" fill="#222">${typeof v === 'number' ? v.toLocaleString() : esc(v)}</text>`;
    }));
  } else if (c.type === 'process') {
    const n = c.labels.length, bw = 150, bh = 56;
    c.labels.forEach((l, i) => {
      const col = i % 3, rowi = Math.floor(i / 3), x = 40 + col * 195, y = 70 + rowi * 140;
      body += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="10" fill="${COLORS[i % COLORS.length]}"/><text x="${x + bw / 2}" y="${y + 33}" text-anchor="middle" font-size="14" fill="#fff" font-weight="700">${i + 1}. ${esc(l)}</text>`;
      if (i < n - 1) body += col < 2 ? `<path d="M${x + bw + 4},${y + bh / 2} l36,0" stroke="#555" stroke-width="3" marker-end="url(#ar)"/>` : `<path d="M${x + bw / 2},${y + bh + 4} C${x + bw / 2},${y + 110} 115,${y + 70} 115,${y + 134}" fill="none" stroke="#555" stroke-width="3" marker-end="url(#ar)"/>`;
    });
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;background:#fff;border:1px solid #ddd;border-radius:4px">
    <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#555"/></marker></defs>${title}${body}</svg>`;
}
