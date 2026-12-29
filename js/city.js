// Рисованный город на главном экране. Каждый бизнес, дом, яхта и самолёт игрока появляется здесь.
const City = (() => {
  const r = (x, y, w, h, f, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${rx}"/>`;
  const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
  const wins = (x, y, cols, rows, dx, dy, w = 5, h = 7) => { let s = ''; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) s += r(x + i * dx, y + j * dy, w, h, 'var(--win)', 1); return s; };
  // Корпус со светлой левой гранью и тенью справа. Земля на y=0, рисуем вверх
  const body = (w, h, f) => r(-w / 2, -h, w, h, f, 2) + r(w / 4, -h, w / 4, h, '#0a1a3030') + r(-w / 2, -h, 2.5, h, '#ffffff66');
  const ART = {
    coffee: h => body(46, h, '#c9653f') + r(-17, -19, 14, 19, '#5a2a1e') + r(2, -21, 16, 12, 'var(--win)', 1) + [0, 1, 2, 3, 4, 5].map(i => p(`M${-26 + i * 8.7} -32h8.7v6q-4.3 5-8.7 0z`, i % 2 ? '#fff' : '#0b7a83')).join('') + r(-9, -h - 15, 18, 14, '#fff', 3) + `<path d="M9 ${-h - 12}q8 3 0 8" fill="none" stroke="#fff" stroke-width="3"/>` + wins(-15, -h + 7, 3, Math.max(0, Math.floor((h - 44) / 14)), 13, 14),
    wash: h => body(50, h, '#3f9fd0') + [-1, 1].map(i => p(`M${i * 12 - 9} 0v-17a9 9 0 0 1 18 0v17z`, '#123b5c')).join('') + c(-14, -h - 5, 6, '#fff') + c(-3, -h - 9, 8, '#fff') + c(9, -h - 5, 6, '#fff') + wins(-18, -h + 6, 4, Math.max(0, Math.floor((h - 36) / 12)), 11, 12, 6, 5),
    taxi: h => body(50, h, '#f2b01e') + r(-19, -21, 38, 21, '#2b3350', 2) + [0, 1, 2, 3, 4, 5].map(i => r(-24 + i * 8, i % 2 ? -29 : -33, 8, 4, '#17233a')).join('') + car(-13, -9, '#ffe08a') + wins(-18, -h + 6, 4, Math.max(0, Math.floor((h - 42) / 12)), 11, 12, 6, 6),
    shop: h => body(48, h, '#e4587a') + r(-20, -28, 40, 22, 'var(--win)', 2) + [-11, 0, 11].map((x, i) => p(`M${x - 3} -23h6l-1 5 3 10h-10l3-10z`, ['#7a2a5a', '#0b7a83', '#d9822b'][i])).join('') + r(-24, -36, 48, 6, '#fff', 2) + wins(-17, -h + 7, 4, Math.max(0, Math.floor((h - 46) / 14)), 10, 14),
    build: h => { let s = ''; for (let i = 0; i < h / 17 - 1; i++) s += r(-20, -17 * (i + 1), 36, 3.5, '#b8a98d') + r(-19, -17 * (i + 1), 3, 17, '#8d8069') + r(-3, -17 * (i + 1), 3, 17, '#8d8069') + r(12, -17 * (i + 1), 3, 17, '#6f6453'); const t = -h - 26; return s + r(19, t, 4, -t, '#e8632c') + r(-26, t, 56, 4, '#e8632c') + p(`M21 ${t - 12}l-30 12h40z`, 'none', 'stroke="#e8632c" stroke-width="1.5"') + r(-19, t + 4, 1, 16, '#555') + r(-24, t + 20, 11, 7, '#c9653f'); },
    game: h => body(46, h, '#5b4bc4') + wins(-17, -h + 26, 4, Math.floor((h - 34) / 13), 10, 13, 6, 6) + `<g transform="translate(0 ${-h + 13})">${r(-14, -7, 28, 13, '#fff', 6)}${r(-10, -1.8, 8, 2.5, '#5b4bc4')}${r(-7.2, -4.5, 2.5, 8, '#5b4bc4')}${c(5, 1, 2, '#e4587a')}${c(9, -3, 2, '#0b9a8f')}</g>`,
    clinic: h => body(50, h, '#f6fafb') + wins(-19, -h + 28, 4, Math.floor((h - 44) / 13), 11, 13, 6, 6).replaceAll('var(--win)', '#5fb6c9') + r(-3.5, -h + 5, 7, 19, '#0b9a8f') + r(-9.5, -h + 11, 19, 7, '#0b9a8f') + r(-6, -13, 12, 13, '#2d6f85'),
    bank: h => { const k = h - 20; return r(-26, -5, 52, 5, '#b9b19c') + r(-23, -k, 46, k - 5, '#e9dfc6') + [-20, -10, 0, 10].map(x => r(x, -k, 6, k - 5, '#fffaf0') + r(x + 4, -k, 2, k - 5, '#cdbf9d')).join('') + p(`M-28 ${-k}h56l-28 -20z`, '#d8caa6') + c(0, -k - 7, 4.5, '#ffc83d'); },
    air: h => p(`M-7 0l2 ${-h + 22}h10l2 ${h - 22}z`, '#dfe7ee') + p(`M1 0v${-h + 22}h4l2 ${h - 22}z`, '#0a1a3030') + p(`M-18 ${-h + 24}l-5 -17h46l-5 17z`, '#17506e') + r(-21, -h + 10, 42, 7, 'var(--win)') + r(-13, -h + 3, 26, 5, '#e8632c', 2) + r(-1, -h - 14, 2, 17, '#8a97a5') + r(-26, -14, 52, 14, '#b9c8d4', 7),
    space: h => r(-25, -6, 50, 6, '#6f7a8c') + r(15, -h + 8, 6, h - 8, '#e8632c') + r(8, -h + 40, 9, 3, '#e8632c') + p(`M-14 -8l7 -22h12l7 22z`, '#e8432c') + p(`M-9 -10V${-h + 26}Q-8 ${-h + 4} -1 ${-h - 8}Q6 ${-h + 4} 7 ${-h + 26}V-10z`, '#fff') + p(`M2 -10V${-h}Q7 ${-h + 8} 7 ${-h + 26}V-10z`, '#0a1a3025') + c(-1, -h + 30, 4.5, '#2d8fb0'),
  };
  const H = { coffee: 46, wash: 40, taxi: 48, shop: 62, build: 90, game: 88, clinic: 96, bank: 78, air: 124, space: 150 };
  function car(x, y, f) { return `<g transform="translate(${x} ${y})">${p('M0 7V3q0-1 2-1h3l4-6h10l5 6q4 0 4 3v2z', f)}${p('M7 2l3-4.5h4v4.5zM15.5 2v-4.5h3l3.5 4.5z', '#2b4a66')}${c(7, 7, 3, '#17233a')}${c(21, 7, 3, '#17233a')}</g>`; }
  const ORDER = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9];
  const boat = (x, y, k, f) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="bob">${p('M-30 0h62l-10 12h-44z', '#fff')}${p('M-26 6h52l-5 6h-40z', f)}${p('M-14 0l5-10h22l5 10z', '#e6eef2')}${r(-6, -8, 16, 4, '#2b4a66', 1)}${r(-3, -16, 10, 6, '#fff', 1)}</g></g>`;
  function draw(s) {
    let far = '', back = '', front = '';
    for (let i = 0; i < 34; i++) { const h = 34 + (i * 53 % 61) + (i > 9 && i < 25 ? 34 : 0); far += r(i * 30 - 6, 330 - h, 27, h, 'var(--far)'); }
    [...s.props].map((q, i) => ({ q, i, v: Engine.propValue(s, q) })).sort((a, b) => b.v - a.v).slice(0, 14).sort((a, b) => a.i - b.i).forEach(({ q, v }, i) => {
      const x = 500 + (i % 2 ? 1 : -1) * (Math.ceil(i / 2) * 41 + 14), h = 62 + Math.min(150, Math.log10(v / 5000 + 1) * 24), f = ['#d98f5c', '#6f8fc0', '#c4715f', '#8fa8a0', '#a583b5'][q.id % 5];
      back += `<g transform="translate(${x} 330)">${body(36, h, f)}${wins(-13, -h + 9, 3, Math.floor((h - 12) / 14), 10, 14, 6, 7)}${h > 130 ? r(-1, -h - 16, 2, 16, f) : p(`M-20 ${-h}h40l-8 -9h-24z`, '#0a1a3055')}</g>`;
    });
    D.BIZ.forEach((b, i) => {
      const x = 266 + ORDER[i] * 52, o = s.biz[b.id];
      front += o ? `<g class="slot" data-a="sheet" data-k="biz" data-id="${b.id}" transform="translate(${x} 330)"><title>${b.n}</title>${ART[b.id](Math.round(H[b.id] * (1 + Math.min(.45, Math.log2(o.n) * .07))))}</g>`
        : `<g transform="translate(${x} 330)">${c(-8, -7, 8, 'var(--mid)')}${c(3, -10, 11, 'var(--mid)')}${c(13, -6, 7, 'var(--mid)')}</g>`;
    });
    const has = k => D.SHELVES.find(x => x.id === k).it.map((_, i) => i).filter(i => s.items.includes(k + i)), ya = has('yacht'), je = has('jet');
    return `<svg viewBox="0 -190 1000 610" preserveAspectRatio="xMidYMax slice" aria-label="Ваш город">
${c(690, s.phase === 'down' ? 205 : 130, 34, 'var(--orb)')}${p('M0 300Q140 215 300 268T620 240T1000 262V340H0z', 'var(--far)', 'opacity=".55"')}${far}${back}
<g fill="#fff" opacity=".7"><ellipse cx="330" cy="150" rx="46" ry="9"/><ellipse cx="356" cy="142" rx="28" ry="9"/><ellipse cx="610" cy="185" rx="38" ry="7"/></g>
${je.length ? `<g class="fly"><g transform="translate(0 110) scale(${.8 + je.length * .15})">${p('M0 0q30-9 62-5l16-14h8l-6 18 4 5q-40 7-84 2z', '#fff')}${p('M34 1l20 16h9l-9-16z', '#c9d6de')}</g></g>` : ''}
${front}${r(0, 330, 1000, 16, 'var(--road)')}${r(0, 344, 1000, 4, '#0a1a3040')}
${s.biz.taxi ? `<g class="drive">${car(0, 330, '#ffc83d')}</g>` : ''}${s.biz.taxi?.n > 9 ? `<g class="drive" style="animation-delay:-9s">${car(0, 332, '#ffc83d')}</g>` : ''}
${r(0, 348, 1000, 80, 'var(--sea)')}${p('M0 384q50-7 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0V430H0z', 'var(--sea2)')}
<g fill="#fff" opacity=".35">${[260, 390, 520, 640, 730].map((x, i) => r(x, 360 + i % 3 * 9, 34, 2, '#fff', 1)).join('')}</g>
${ya.map((i, n) => boat([420, 600, 320, 510][n], [388, 380, 372, 400][n], [.5, .75, 1.05, 1.5][i], ['#e8632c', '#0b7a83', '#17233a', '#ffc83d'][i])).join('')}</svg>`;
  }

  // Предметы на полках
  const TINT = [['#c98d5a', '#8a5732'], ['#7fa3bf', '#4c6f8c'], ['#e8632c', '#a83c14'], ['#ffc83d', '#c4901a']];
  function thing(kind, i) {
    const [a, b] = TINT[i], v = x => `<svg viewBox="0 0 120 70" aria-hidden="true">${x}</svg>`;
    return v({
      watch: () => p('M48 0h24l3 20h-30zM45 50h30l-3 20h-24z', b) + c(60, 35, 23, a) + c(60, 35, 18, '#fff') + `<path d="M60 35V23M60 35l8 5" stroke="#17233a" stroke-width="2.5" stroke-linecap="round"/>` + r(83, 32, 5, 6, a, 1) + (i > 1 ? c(53, 43, 4, a) + c(67, 28, 2, b) : ''),
      car: () => p(i < 1 ? 'M12 54V38l12-4 12-16h42l12 17 18 4v15z' : i < 2 ? 'M8 54V42l24-6 20-14h26l20 16 14 4v12z' : 'M6 54l3-10 30-8 22-12h20l22 14 11 6v10z', a) + p(i < 1 ? 'M34 34l8-11h16v11zM62 34V23h13l8 11z' : 'M44 36l14-10h10v10zM72 36V26h6l12 10z', '#cfe9f2') + p('M8 48h106v6H8z', b) + c(32, 54, 10, '#17233a') + c(90, 54, 10, '#17233a') + c(32, 54, 4, '#cbd5db') + c(90, 54, 4, '#cbd5db') + (i === 3 ? p('M6 30h22l-3 5H8z', b) : ''),
      art: () => r(22, 2, 76, 66, b, 2) + r(27, 7, 66, 56, a) + r(32, 12, 56, 46, ['#cfe9f2', '#2b3f73', '#17506e', '#fff3d6'][i]) + [() => p('M32 48h56v10H32z', '#1b8f9d') + p('M66 48l3-24h6l3 24z', '#fff') + r(68, 32, 8, 4, '#e8432c'), () => p('M44 58q2-16 16-16t16 16z', '#6f8fd8') + c(60, 32, 10, '#e9c4a4') + p('M49 32q0-14 12-13t10 12q-9-6-22 1z', '#17233a'), () => p('M32 58V40q14-22 34-14 14 6 6 14-6-8-14-2 2 14 30 10v10z', '#ff8a3d') + p('M32 58V48q20-10 56 4v6z', '#e8432c'), () => c(50, 32, 12, '#e8432c') + r(58, 24, 22, 26, '#17506e') + p('M36 54l14-16 12 16z', '#ffc83d')][i](),
      yacht: () => (i === 1 ? p('M58 4v44H24zM62 12v36h26z', '#fff') + r(59, 2, 2, 50, b) : p('M30 44l8-14h38l12 14z', '#eef4f6') + (i > 1 ? p('M42 30l5-11h22l7 11z', '#fff') : '') + (i > 2 ? r(52, 9, 14, 10, '#fff', 2) : '') + r(42, 34, 32, 4, '#2b4a66', 1)) + p('M8 44h104l-16 16H22z', a) + p('M15 52h89l-8 8H22z', b) + p('M0 62q10-5 20 0t20 0 20 0 20 0 20 0 20 0v8H0z', '#1b8f9d'),
      jet: () => i === 3 ? p('M42 52L60 4l18 48z', '#fff') + p('M60 4l18 48H60z', '#d7e0e6') + p('M42 52l-12 10 2-20 14-4zM78 52l12 10-2-20-14-4z', a) + c(60, 30, 5, '#2d8fb0') + p('M52 54h16l-8 16z', '#ff8a3d') : p('M6 38q34-12 80-8l18-18h10l-6 24-6 6q-50 8-92 2z', '#fff') + p('M8 40q44 6 98-4l-4 6q-50 8-92 2z', a) + p('M48 38l26 26h12L74 38z', b) + [30, 40, 50, 60, 70, 80].slice(0, 2 + i * 2).map(x => r(x, 31, 5, 4, '#2b4a66', 1)).join(''),
    }[kind]());
  }
  return { draw, thing };
})();
