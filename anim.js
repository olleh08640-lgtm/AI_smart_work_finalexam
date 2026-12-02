/* 수요 예측의 불확실성을 줄이는 신선식품 발주 파일럿 — 90초 모션그래픽
   Every frame is a pure function of t (seconds). No timers, no randomness. */
(function (root) {
  'use strict';
  const W = 1920, H = 1080, DUR = 90;
  const FONT = '"Pretendard","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const C = {
    bg1: '#FFF9EC', bg2: '#FBEFD0', ink: '#26323F', sub: '#5E6E7E',
    yellow: '#F6C945', yellowD: '#DDA515', yellowL: '#FFF1BF',
    green: '#59B46A', greenD: '#2F8A4F', greenL: '#DDF1E0',
    slate: '#6F86A0', slateM: '#9FB3C8', slateL: '#D5DEE8', slateD: '#4A6580',
    blue: '#3E7BD8', blueL: '#D6E5FB', coral: '#F0705E', coralL: '#FDDDD6',
    white: '#FFFFFF', wood: '#DDA862', woodD: '#B8803F'
  };

  /* ---------- math ---------- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const p = (t, a, b) => clamp((t - a) / (b - a));
  const eo3 = x => 1 - Math.pow(1 - x, 3);
  const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const eoBack = x => { const c1 = 1.1, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const lerp = (a, b, x) => a + (b - a) * x;
  const hex = h => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).slice(0, 3).map(Number);
  const mixC = (a, b, x) => { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], x))).join(',') + ')'; };

  /* ---------- primitives ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function T(ctx, s, x, y, o) {
    o = o || {};
    ctx.save();
    ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.font = (o.weight || 700) + ' ' + (o.size || 40) + 'px ' + FONT;
    ctx.fillStyle = o.color || C.ink; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'middle';
    if (o.ls) ctx.letterSpacing = o.ls + 'px';
    ctx.fillText(s, x, y); ctx.restore();
  }
  function tw(ctx, s, size, weight) { ctx.save(); ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT; const w = ctx.measureText(s).width; ctx.restore(); return w; }
  function card(ctx, x, y, w, h, o) {
    o = o || {}; ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    if (o.shadow !== false) { ctx.shadowColor = 'rgba(38,50,63,.15)'; ctx.shadowBlur = 38; ctx.shadowOffsetY = 12; }
    rr(ctx, x, y, w, h, o.r || 28); ctx.fillStyle = o.fill || C.white; ctx.fill(); ctx.shadowColor = 'transparent';
    if (o.stroke) { ctx.lineWidth = o.lw || 3; ctx.strokeStyle = o.stroke; if (o.dash) ctx.setLineDash(o.dash); ctx.stroke(); }
    ctx.restore();
  }
  function pill(ctx, cx, cy, s, o) {
    o = o || {}; const size = o.size || 34, padX = o.padX || 30, h = o.h || size * 1.8;
    const w = tw(ctx, s, size, o.weight || 800) + padX * 2;
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    if (o.shadow) { ctx.shadowColor = 'rgba(38,50,63,.18)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6; }
    rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = o.bg || C.ink; ctx.fill(); ctx.shadowColor = 'transparent';
    if (o.stroke) { ctx.lineWidth = o.lw || 3; ctx.strokeStyle = o.stroke; if (o.dash) ctx.setLineDash(o.dash); ctx.stroke(); }
    ctx.restore();
    T(ctx, s, cx, cy + 1, { size, weight: o.weight || 800, color: o.color || C.white, align: 'center', alpha: o.alpha });
    return w;
  }
  function pop(ctx, cx, cy, k) { ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); }

  /* ---------- illustration pieces ---------- */
  function crate(ctx, x, y, s, kind, bob) {
    ctx.save(); ctx.translate(x, y + (bob || 0)); ctx.scale(s, s);
    if (kind === 'fruit') {
      [[28, 14, '#E8553F'], [62, 8, '#F29B38'], [94, 15, '#8BC34A']].forEach(a => {
        ctx.fillStyle = a[2]; ctx.beginPath(); ctx.arc(a[0], a[1] + 10, 21, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(a[0] - 7, a[1] + 3, 6, 0, 7); ctx.fill();
      });
    } else {
      [[26, 18], [58, 8], [92, 16]].forEach((a, i) => {
        ctx.fillStyle = i === 1 ? '#3F9A55' : '#59B46A'; ctx.beginPath(); ctx.ellipse(a[0], a[1] + 8, 18, 24, (i - 1) * 0.35, 0, 7); ctx.fill();
      });
      ctx.fillStyle = '#F08A2E'; ctx.beginPath(); ctx.moveTo(70, 14); ctx.lineTo(84, 14); ctx.lineTo(77, 44); ctx.closePath(); ctx.fill();
    }
    rr(ctx, 0, 30, 120, 52, 8); ctx.fillStyle = C.wood; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.woodD; ctx.stroke();
    ctx.strokeStyle = 'rgba(184,128,63,.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, 48); ctx.lineTo(114, 48); ctx.moveTo(6, 64); ctx.lineTo(114, 64); ctx.stroke();
    ctx.restore();
  }
  function truck(ctx, x, y, s, ang) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    rr(ctx, 0, -138, 214, 106, 14); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.slateM; ctx.stroke();
    rr(ctx, 0, -84, 214, 20, 4); ctx.fillStyle = C.green; ctx.fill();
    T(ctx, '신선 배송', 107, -108, { size: 30, color: C.greenD, align: 'center', weight: 800 });
    rr(ctx, 220, -102, 84, 70, 16); ctx.fillStyle = C.blue; ctx.fill();
    rr(ctx, 262, -92, 34, 30, 7); ctx.fillStyle = C.blueL; ctx.fill();
    rr(ctx, 0, -36, 304, 14, 6); ctx.fillStyle = C.slate; ctx.fill();
    [62, 244].forEach(wx => {
      ctx.save(); ctx.translate(wx, -14); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill();
      ctx.rotate(ang); ctx.fillStyle = C.slateL; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = C.slate; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke(); ctx.restore();
    });
    ctx.restore();
  }
  function building(ctx, x, y, s, label, tone) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    rr(ctx, 0, -190, 340, 190, 12); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.slateM; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -188); ctx.lineTo(170, -262); ctx.lineTo(354, -188); ctx.closePath(); ctx.fillStyle = tone || C.blue; ctx.fill();
    for (let i = 0; i < 3; i++) {
      rr(ctx, 28 + i * 104, -104, 78, 104, 8); ctx.fillStyle = C.slateL; ctx.fill();
      ctx.strokeStyle = C.slateM; ctx.lineWidth = 3; for (let j = 1; j < 5; j++) { ctx.beginPath(); ctx.moveTo(28 + i * 104, -104 + j * 21); ctx.lineTo(106 + i * 104, -104 + j * 21); ctx.stroke(); }
    }
    if (label) { rr(ctx, 70, -180, 200, 50, 14); ctx.fillStyle = C.yellow; ctx.fill(); T(ctx, label, 170, -154, { size: 30, align: 'center', weight: 800 }); }
    ctx.restore();
  }
  function shelf(ctx, x, y, w, h, n) {          // n = number of boxes shown 0..12
    ctx.save(); ctx.translate(x, y);
    rr(ctx, 0, 0, w, h, 16); ctx.fillStyle = '#F1E6D0'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.woodD; ctx.stroke();
    const rows = 3, cols = 4, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = C.woodD; ctx.fillRect(8, (r + 1) * rh - 10, w - 16, 10);
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c, bx = 24 + c * ((w - 40) / cols), bw = (w - 40) / cols - 16, by = r * rh + 14, bh = rh - 30;
        if (idx < n) { rr(ctx, bx, by, bw, bh, 8); ctx.fillStyle = idx % 2 ? '#B8E0B8' : '#FFD98A'; ctx.fill(); ctx.strokeStyle = C.woodD; ctx.lineWidth = 3; ctx.stroke(); }
        else { rr(ctx, bx, by, bw, bh, 8); ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(184,128,63,.45)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); }
      }
    }
    ctx.restore();
  }
  function bin(ctx, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    rr(ctx, -34, -26, 68, 70, 8); ctx.fillStyle = C.slateM; ctx.fill();
    rr(ctx, -42, -40, 84, 14, 7); ctx.fillStyle = C.slate; ctx.fill(); rr(ctx, -12, -50, 24, 12, 5); ctx.fill();
    ctx.strokeStyle = C.white; ctx.lineWidth = 5; ctx.lineCap = 'round';
    [-14, 0, 14].forEach(a => { ctx.beginPath(); ctx.moveTo(a, -12); ctx.lineTo(a, 30); ctx.stroke(); });
    ctx.restore();
  }
  function donut(ctx, cx, cy, r, th, f, col, bg) {
    ctx.save(); ctx.lineWidth = th; ctx.lineCap = 'round';
    ctx.strokeStyle = bg || C.slateL; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    if (f > 0) { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); }
    ctx.restore();
  }
  function gauge(ctx, cx, cy, r, v, col, wob) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 34;
    ctx.strokeStyle = C.slateL; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, Math.PI + Math.PI * clamp(v)); ctx.stroke();
    const a = Math.PI + Math.PI * clamp(v + (wob || 0));
    ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 40), cy + Math.sin(a) * (r - 40)); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fill(); ctx.restore();
  }
  function shield(ctx, cx, cy, s, chk, col) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(0, -90); ctx.bezierCurveTo(40, -70, 70, -68, 82, -64); ctx.bezierCurveTo(82, 10, 52, 64, 0, 94);
    ctx.bezierCurveTo(-52, 64, -82, 10, -82, -64); ctx.bezierCurveTo(-70, -68, -40, -70, 0, -90); ctx.closePath();
    ctx.fillStyle = col || C.blue; ctx.shadowColor = 'rgba(38,50,63,.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = C.white; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-32, 4); ctx.lineTo(-8, 30); ctx.lineTo(36, -22); ctx.setLineDash([140]); ctx.lineDashOffset = 140 * (1 - clamp(chk === undefined ? 1 : chk)); ctx.stroke();
    ctx.restore();
  }
  function arrow(ctx, x1, y1, x2, y2, col, lw, k) {
    k = k === undefined ? 1 : k; if (k <= 0) return;
    const x = lerp(x1, x2, k), y = lerp(y1, y2, k), a = Math.atan2(y2 - y1, x2 - x1);
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw || 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x - Math.cos(a) * 14, y - Math.sin(a) * 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a - 0.5) * 30, y - Math.sin(a - 0.5) * 30); ctx.lineTo(x - Math.cos(a + 0.5) * 30, y - Math.sin(a + 0.5) * 30); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function check(ctx, cx, cy, r, col, k) {
    ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.strokeStyle = C.white; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - r * .42, cy + r * .02); ctx.lineTo(cx - r * .1, cy + r * .34); ctx.lineTo(cx + r * .44, cy - r * .3);
    ctx.setLineDash([r * 2]); ctx.lineDashOffset = r * 2 * (1 - clamp(k === undefined ? 1 : k)); ctx.stroke(); ctx.restore();
  }
  function keySentence(ctx, t, lines, a, b) {
    const k = p(t, a, a + 0.5) * (1 - p(t, b - 0.4, b)); if (k <= 0) return;
    const size = 44, lh = 60, bw = Math.max.apply(null, lines.map(s => tw(ctx, s, size, 800))) + 90, bh = lines.length * lh + 36;
    const cy = 1080 - 40 - bh / 2 - (lines.length === 1 ? 0 : 0);
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - eo3(k)) * 16);
    card(ctx, 960 - bw / 2, cy - bh / 2, bw, bh, { r: 30, fill: 'rgba(255,255,255,.92)' });
    lines.forEach((s, i) => T(ctx, s, 960, cy - bh / 2 + 18 + lh / 2 + i * lh, { size, weight: 800, align: 'center' }));
    ctx.restore();
  }
  function badgeBacktest(ctx, t, a) {
    const k = eo3(p(t, a, a + 0.5)); if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k;
    pill(ctx, 960 - 190, 176, '과거 시뮬레이션', { size: 30, bg: C.blueL, color: C.blue, h: 54 });
    pill(ctx, 960 + 190, 176, '실운영 검증 전', { size: 30, bg: C.white, color: C.coral, stroke: C.coral, h: 54 });
    ctx.restore();
  }

  /* ---------- persistent layers ---------- */
  function background(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg1); g.addColorStop(1, C.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const blobs = [[300, 260, 340, C.yellowL], [1650, 220, 300, C.greenL], [1500, 880, 380, C.yellowL], [250, 900, 300, C.blueL]];
    blobs.forEach((b, i) => {
      const x = b[0] + Math.sin(t * 0.18 + i * 1.7) * 50, y = b[1] + Math.cos(t * 0.15 + i) * 36;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, b[2]); rg.addColorStop(0, b[3]); rg.addColorStop(1, 'rgba(255,249,236,0)');
      ctx.globalAlpha = 0.75; ctx.fillStyle = rg; ctx.fillRect(x - b[2], y - b[2], b[2] * 2, b[2] * 2); ctx.globalAlpha = 1;
    });
  }
  function logo(ctx) {
    ctx.save(); rr(ctx, 80, 50, 236, 66, 16); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
    ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = C.slateM; ctx.stroke(); ctx.setLineDash([]);
    rr(ctx, 98, 66, 34, 34, 8); ctx.fillStyle = C.slateM; ctx.fill();
    T(ctx, 'LOGO', 150, 84, { size: 30, color: C.slate, weight: 800, ls: 2 });
    ctx.restore();
  }

  /* ---------- scene 1 : opening (0 – 6.4) ---------- */
  function sceneOpening(ctx, t) {
    ctx.fillStyle = 'rgba(221,241,224,.85)'; ctx.fillRect(0, 790, W, 420);
    ctx.fillStyle = 'rgba(89,180,106,.25)'; ctx.fillRect(0, 790, W, 8);
    // order flow line  (building roof -> crates)
    const k = p(t, 1.0, 2.6);
    const bx = (u) => { const x = lerp(330, 1450, u), y = 560 - Math.sin(u * Math.PI) * 150; return [x, y]; };
    ctx.save(); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = C.blue; ctx.setLineDash([2, 18]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); for (let i = 0; i <= 60 * k; i++) { const q = bx(i / 60); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); ctx.restore();
    if (k >= 1) for (let i = 0; i < 4; i++) { const u = (t * 0.22 + i / 4) % 1, q = bx(u); ctx.fillStyle = C.blue; ctx.beginPath(); ctx.arc(q[0], q[1], 12, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, 7); ctx.fill(); }
    // building
    const bk = eoBack(p(t, 0.2, 0.9)); ctx.save(); pop(ctx, 330, 790, bk); ctx.globalAlpha *= p(t, 0.2, 0.6); building(ctx, 170, 790, 1.0, '물류센터'); ctx.restore();
    // truck
    const tk = p(t, 0.5, 1.1); const tx = lerp(-380, 560, eio(p(t, 0.5, 4.6)));
    ctx.save(); ctx.globalAlpha *= tk; truck(ctx, tx, 790, 1.15, tx / 25); ctx.restore();
    // crates
    const cr = [[1180, 706, 'fruit'], [1320, 706, 'veg'], [1460, 706, 'fruit'], [1250, 622, 'veg'], [1390, 622, 'fruit'], [1320, 538, 'veg']];
    cr.forEach((c, i) => { const k2 = p(t, 1.0 + i * 0.16, 1.55 + i * 0.16); if (k2 <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(k2 * 2); pop(ctx, c[0] + 84, c[1] + 55, eoBack(k2)); crate(ctx, c[0], c[1], 1.4, c[2], Math.sin(t * 2 + i) * 2); ctx.restore(); });
    // title
    const t1 = p(t, 1.5, 2.2), t2 = p(t, 2.0, 2.8);
    const s1 = '수요 예측의 불확실성을 줄이는', s2 = '신선식품 발주 파일럿';
    ctx.save(); ctx.globalAlpha *= t1; T(ctx, s1, 960, 250 + (1 - eo3(t1)) * 24, { size: 62, align: 'center', color: C.sub, weight: 800 }); ctx.restore();
    ctx.save(); ctx.globalAlpha *= t2; const w2 = tw(ctx, s2, 112, 800);
    rr(ctx, 960 - w2 / 2 - 10, 372, (w2 + 20) * eo3(p(t, 2.3, 3.2)), 34, 17); ctx.fillStyle = C.yellow; ctx.fill();
    T(ctx, s2, 960, 340 + (1 - eo3(t2)) * 24, { size: 112, align: 'center', weight: 800 }); ctx.restore();
  }

  /* ---------- scene 2 : over / under ordering (6.4 – 12.9) ---------- */
  function sceneOverUnder(ctx, t) {
    const cx = 110, cy = 200, cw = 830, ch = 600;
    card(ctx, cx, cy, cw, ch, { r: 32 });
    T(ctx, '일별 주문량', cx + 50, cy + 52, { size: 36, color: C.sub, weight: 800 });
    const px0 = cx + 60, px1 = cx + cw - 50, py0 = cy + 130, py1 = cy + ch - 60;
    ctx.strokeStyle = C.slateL; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const y = lerp(py0, py1, i / 3); ctx.beginPath(); ctx.moveTo(px0, y); ctx.lineTo(px1, y); ctx.stroke(); }
    const f = u => 0.5 + 0.30 * Math.exp(-Math.pow((u - 0.35) / 0.09, 2)) - 0.30 * Math.exp(-Math.pow((u - 0.75) / 0.09, 2)) + 0.045 * Math.sin(u * 42) + 0.03 * Math.sin(u * 17 + 2);
    const pt = u => [lerp(px0, px1, u), lerp(py1, py0, f(u))];
    const k = p(t, 6.7, 10.0);
    ctx.strokeStyle = C.blue; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i <= 200 * k; i++) { const q = pt(i / 200); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke();
    const pk = pt(0.35), vl = pt(0.75);
    const kp = eoBack(p(t, 7.6, 8.1)), kv = eoBack(p(t, 9.2, 9.7));
    if (kp > 0) { ctx.save(); pop(ctx, pk[0], pk[1], kp); ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(pk[0], pk[1], 22, 0, 7); ctx.fill(); ctx.strokeStyle = C.white; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); T(ctx, '과다 발주', pk[0], pk[1] - 56, { size: 32, align: 'center', color: C.yellowD, weight: 800, alpha: kp }); }
    if (kv > 0) { ctx.save(); pop(ctx, vl[0], vl[1], kv); ctx.fillStyle = C.coral; ctx.beginPath(); ctx.arc(vl[0], vl[1], 22, 0, 7); ctx.fill(); ctx.strokeStyle = C.white; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); T(ctx, '과소 발주', vl[0], vl[1] + 56, { size: 32, align: 'center', color: C.coral, weight: 800, alpha: kv }); }
    // top branch -> leftovers
    const branch = (from, to, col, k) => {
      if (k <= 0) return;
      const c1 = [from[0] + 120, from[1]], c2 = [to[0] - 140, to[1]];
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.setLineDash([2, 16]); ctx.lineCap = 'round'; ctx.lineDashOffset = -t * 30; ctx.beginPath();
      for (let i = 0; i <= 40 * k; i++) { const u = i / 40, m = 1 - u;
        const x = m * m * m * from[0] + 3 * m * m * u * c1[0] + 3 * m * u * u * c2[0] + u * u * u * to[0];
        const y = m * m * m * from[1] + 3 * m * m * u * c1[1] + 3 * m * u * u * c2[1] + u * u * u * to[1];
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
    };
    branch([pk[0] + 26, pk[1]], [1100, 330], C.yellowD, p(t, 7.9, 8.5));
    const pile = [[1150, 330, 'fruit'], [1290, 330, 'veg'], [1430, 330, 'fruit'], [1220, 250, 'veg'], [1360, 250, 'fruit'], [1290, 170, 'veg']];
    pile.forEach((c, i) => { const k2 = p(t, 8.2 + i * 0.1, 8.6 + i * 0.1); if (k2 <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(k2 * 2); pop(ctx, c[0] + 70, c[1] + 40, eoBack(k2)); crate(ctx, c[0], c[1], 1.15, c[2], 0); ctx.restore(); });
    const kbin = p(t, 8.8, 9.3); if (kbin > 0) { ctx.save(); ctx.globalAlpha *= kbin; bin(ctx, 1630, 360, 1.4); ctx.restore(); }
    const kl = p(t, 9.0, 9.5); T(ctx, '남는 상품 · 폐기', 1400, 462, { size: 38, align: 'center', color: C.yellowD, weight: 800, alpha: kl });
    // bottom branch -> empty shelf
    branch([vl[0] + 26, vl[1]], [1100, 640], C.coral, p(t, 9.4, 10.0));
    const ks = p(t, 9.8, 10.4); if (ks > 0) { ctx.save(); ctx.globalAlpha *= ks; pop(ctx, 1380, 650, eoBack(ks)); shelf(ctx, 1110, 520, 540, 250, 1); ctx.restore(); }
    const kt = p(t, 10.4, 10.9); if (kt > 0) { ctx.save(); ctx.translate(0, -(1 - eoBack(kt)) * 80); pill(ctx, 1380, 640, '품절', { size: 44, bg: C.coral, color: C.white, shadow: true, alpha: clamp(kt * 2), padX: 44 }); ctx.restore(); }
    T(ctx, '빈 진열대 · 품절', 1380, 806, { size: 38, align: 'center', color: C.coral, weight: 800, alpha: p(t, 10.2, 10.8) });
    keySentence(ctx, t, ['남김과 품절,', '두 부담을 함께 관리해야 합니다'], 10.3, 12.9);
  }

  /* ---------- scene 3+4 : loss structure (12.9 – 36.05) ---------- */
  const CATS = [['정육', 4.30], ['수산', 3.59], ['과일', 1.74], ['채소', 0.88], ['간편식', 1.56], ['유제품', 0.45]];
  function sceneLoss(ctx, t) {
    const base = 760, maxH = 320, bw = 150, gap = 56, x0 = (W - (6 * bw + 5 * gap)) / 2;
    const bx = i => x0 + i * (bw + gap);
    // headline number
    const kc = eo3(p(t, 13.3, 15.5)), km = eio(p(t, 17.0, 18.0));
    const ny = lerp(450, 215, km), ns = lerp(196, 84, km);
    T(ctx, '직접 손실 총액', 960, ny - lerp(150, 70, km), { size: lerp(46, 30, km), align: 'center', color: C.sub, weight: 800, alpha: p(t, 13.2, 13.8) });
    if (t > 13.3) T(ctx, (12.52 * kc).toFixed(2) + '억원', 960, ny, { size: ns, align: 'center', weight: 800, color: C.ink });
    // bars
    const hl = p(t, 18.0, 18.8), mm = p(t, 23.9, 24.7), dim = p(t, 29.6, 30.4);
    CATS.forEach((c, i) => {
      const kg = eo3(p(t, 17.5 + i * 0.13, 18.3 + i * 0.13)); if (kg <= 0) return;
      const h = c[1] / 4.30 * maxH * kg, isFV = i === 2 || i === 3, isMS = i < 2;
      let col = C.slateM;
      if (isFV) col = mixC(C.slateM, C.yellow, hl); else col = mixC(C.slateM, C.slateL, hl * 0.6);
      if (isMS) col = mixC(col, C.slateD, mm);
      const al = isFV ? 1 : lerp(1, 0.28, dim);
      ctx.save(); ctx.globalAlpha *= al;
      rr(ctx, bx(i), base - h, bw, h, 18); ctx.fillStyle = col; ctx.fill();
      if (isFV && hl > 0) { rr(ctx, bx(i), base - h, bw, h, 18); ctx.lineWidth = 4; ctx.strokeStyle = C.yellowD; ctx.stroke(); }
      T(ctx, c[1].toFixed(2), bx(i) + bw / 2, base - h - 30, { size: 36, align: 'center', weight: 800, alpha: p(t, 18.0 + i * 0.13, 18.6 + i * 0.13) });
      T(ctx, c[0], bx(i) + bw / 2, base + 40, { size: 36, align: 'center', weight: 700, color: C.sub, alpha: kg });
      ctx.restore();
    });
    ctx.strokeStyle = C.slateM; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 - 30, base); ctx.lineTo(x0 + 6 * bw + 5 * gap + 30, base); ctx.stroke();
    T(ctx, '단위: 억원', x0 - 30, base + 100, { size: 26, color: C.slateM, weight: 700, alpha: p(t, 18, 19) });
    // 과일·채소 bracket + donut (scene 3)
    const fvX0 = bx(2), fvX1 = bx(3) + bw, fvC = (fvX0 + fvX1) / 2;
    const kfv = eo3(p(t, 18.8, 19.5)) * (1 - p(t, 29.4, 30.0));
    if (kfv > 0) {
      ctx.save(); ctx.globalAlpha *= kfv; ctx.strokeStyle = C.yellowD; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(fvX0, 566); ctx.lineTo(fvX0, 552); ctx.lineTo(fvX1, 552); ctx.lineTo(fvX1, 566); ctx.stroke();
      pill(ctx, fvC, 500, '과일·채소 2.62억원', { size: 38, bg: C.yellow, color: C.ink, h: 66, shadow: true }); ctx.restore();
    }
    const kd = eo3(p(t, 21.0, 22.0)) * (1 - p(t, 23.3, 23.8));
    if (kd > 0) {
      ctx.save(); ctx.globalAlpha *= kd; pop(ctx, 1500, 500, 0.8 + 0.2 * kd);
      card(ctx, 1380, 380, 240, 240, { r: 40 });
      donut(ctx, 1500, 500, 76, 28, 0.209 * eo3(p(t, 21.2, 22.6)), C.yellowD, C.slateL);
      T(ctx, '20.9%', 1500, 500, { size: 42, align: 'center', weight: 800 }); ctx.restore();
    }
    // 정육·수산 bracket (scene 4)
    const kms = eo3(p(t, 24.2, 25.0)) * (1 - p(t, 29.4, 30.0));
    if (kms > 0) {
      const a = bx(0), b = bx(1) + bw, c2 = (a + b) / 2;
      ctx.save(); ctx.globalAlpha *= kms; ctx.strokeStyle = C.slateD; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a, 392); ctx.lineTo(a, 372); ctx.lineTo(b, 372); ctx.lineTo(b, 392); ctx.stroke();
      pill(ctx, c2, 322, '정육·수산 7.89억원', { size: 38, bg: C.slateD, color: C.white, h: 66, shadow: true }); ctx.restore();
      const k63 = eoBack(p(t, 27.0, 27.5)) * (1 - p(t, 29.4, 30.0));
      if (k63 > 0) { ctx.save(); pop(ctx, c2 + 262, 322, k63); pill(ctx, c2 + 262, 322, '63.0%', { size: 38, bg: C.white, color: C.slateD, stroke: C.slateD, h: 66, shadow: true }); ctx.restore(); }
    }
    // safe zone + 첫 검증 (scene 4, second half)
    const kz = eo3(p(t, 30.4, 31.4));
    if (kz > 0) {
      ctx.save(); ctx.globalAlpha *= kz;
      rr(ctx, fvX0 - 30, 540, fvX1 - fvX0 + 60, 322, 30); ctx.fillStyle = 'rgba(221,241,224,.18)'; ctx.fill();
      ctx.setLineDash([16, 12]); ctx.lineWidth = 5; ctx.strokeStyle = C.green; ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]);
      pill(ctx, fvC, 528, '낮은 손실 노출', { size: 34, bg: C.greenL, color: C.greenD, h: 58 }); ctx.restore();
    }
    const kf = p(t, 33.5, 34.2);
    if (kf > 0) {
      const fy = lerp(330, 420, eoBack(kf));
      ctx.save(); ctx.globalAlpha *= clamp(kf * 2);
      pill(ctx, fvC, fy, '첫 검증', { size: 48, bg: C.green, color: C.white, h: 84, padX: 46, shadow: true });
      ctx.fillStyle = C.green; ctx.beginPath(); ctx.moveTo(fvC - 18, fy + 42); ctx.lineTo(fvC + 18, fy + 42); ctx.lineTo(fvC, fy + 66); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    keySentence(ctx, t, ['직접 손실 12.52억원', '과일·채소 2.62억원 · 20.9%'], 18.9, 23.5);
    keySentence(ctx, t, ['큰 손실 영역은 후속 확대 대상', '첫 검증은 낮은 손실 노출에서'], 30.2, 36.05);
  }

  /* ---------- scene 5 : backtest (36.05 – 46.25) ---------- */
  function sceneBacktest(ctx, t) {
    badgeBacktest(ctx, t, 36.4);
    T(ctx, '정책 A · 현행 발주 규칙 대비', 960, 250, { size: 38, align: 'center', color: C.sub, weight: 800, alpha: p(t, 36.5, 37.1) });
    const defs = [
      { name: '총이익', val: '+8.9%', cur: 100, pol: 108.9, col: C.green, colL: C.greenL },
      { name: '폐기량', val: '−92.2%', cur: 100, pol: 7.8, col: C.green, colL: C.greenL },
      { name: '품절량', val: '약 3.0배', cur: 100, pol: 300, col: C.coral, colL: C.coralL }
    ];
    defs.forEach((d, i) => {
      const k = p(t, 36.9 + i * 0.12, 37.6 + i * 0.12); if (k <= 0) return;
      const x = 150 + i * 580, y = 300, w = 520, h = 520;
      const pulse = i === 2 ? 1 + 0.025 * Math.sin(p(t, 40.2, 42.2) * Math.PI * 4) * (p(t, 40.2, 40.5)) * (1 - p(t, 41.6, 42.2)) : 1;
      ctx.save(); ctx.globalAlpha *= clamp(k * 1.6); pop(ctx, x + w / 2, y + h / 2, eoBack(k) * pulse);
      card(ctx, x, y, w, h, { r: 36, stroke: i === 2 && t > 40.2 ? C.coral : null, lw: 5 });
      T(ctx, d.name, x + 44, y + 58, { size: 42, weight: 800, color: C.sub });
      const tag = i === 2 ? '증가' : i === 1 ? '감소' : '증가'; pill(ctx, x + w - 90, y + 58, tag, { size: 26, bg: d.colL, color: d.col === C.coral ? C.coral : C.greenD, h: 44, padX: 22 });
      const vn = p(t, 37.4 + i * 0.12, 38.4 + i * 0.12);
      T(ctx, d.val, x + w / 2, y + 170, { size: 92, align: 'center', weight: 800, color: d.col === C.coral ? C.coral : C.greenD, alpha: vn });
      // comparison bars
      const sc = 150 / 300, bh1 = d.cur * sc, bh2 = d.pol * sc * eo3(p(t, 37.8 + i * 0.12, 38.8 + i * 0.12)), by = y + 460;
      rr(ctx, x + 130, by - bh1, 90, bh1, 12); ctx.fillStyle = C.slateM; ctx.fill();
      rr(ctx, x + 300, by - Math.max(bh2, 6), 90, Math.max(bh2, 6), 12); ctx.fillStyle = d.col; ctx.fill();
      T(ctx, '현행', x + 175, by + 22, { size: 26, align: 'center', color: C.sub, weight: 700 });
      T(ctx, '정책 A', x + 345, by + 22, { size: 26, align: 'center', color: C.sub, weight: 700 });
      ctx.restore();
    });
    keySentence(ctx, t, ['백테스트의 가능성,', '그러나 품절 위험도 함께 확인'], 38.0, 46.25);
  }

  /* ---------- scene 6 : fruit&veg vs meat&seafood (46.25 – 62.4) ---------- */
  function sceneRoles(ctx, t) {
    badgeBacktest(ctx, t, 46.6);
    // left : 과일·채소
    const kl = eo3(p(t, 46.5, 47.2));
    const slide = eio(p(t, 56.6, 57.5));
    ctx.save(); ctx.globalAlpha *= kl; ctx.translate((1 - kl) * -40 + (1 - slide) * 435, 0);
    card(ctx, 110, 240, 830, 560, { r: 34 });
    rr(ctx, 110, 240, 830, 92, 34); ctx.fillStyle = C.yellow; ctx.fill(); ctx.fillRect(110, 290, 830, 42);
    crate(ctx, 150, 252, 0.7, 'fruit', 0); crate(ctx, 245, 252, 0.7, 'veg', 0);
    T(ctx, '과일·채소', 350, 288, { size: 44, weight: 800 });
    const sw = p(t, 50.1, 50.9);                                    // morph neutral -> verification
    const a1 = (1 - sw) * eo3(p(t, 46.9, 47.6)), a2 = sw;
    ctx.save(); ctx.globalAlpha *= a1;
    T(ctx, '총이익', 525, 400, { size: 38, align: 'center', color: C.sub, weight: 800 });
    T(ctx, '−0.1%', 525, 500, { size: 120, align: 'center', weight: 800, color: C.slate });
    ctx.strokeStyle = C.slateM; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(250, 600); ctx.lineTo(800, 600); ctx.stroke();
    ctx.fillStyle = C.slate; ctx.beginPath(); ctx.arc(525, 600, 14, 0, 7); ctx.fill();
    pill(ctx, 525, 690, '사실상 중립', { size: 36, bg: C.slateL, color: C.slateD, h: 62 }); ctx.restore();
    ctx.save(); ctx.globalAlpha *= a2; ctx.translate(0, (1 - eo3(a2)) * 20);
    pill(ctx, 525, 388, '운영 · 안전 검증', { size: 44, bg: C.green, color: C.white, h: 78, padX: 40, shadow: true });
    ['현행 발주와 후보 정책 병행 비교', '품절률 상한 · 즉시 복귀 안전장치', '총이익·폐기율·품절률 함께 평가'].forEach((s, i) => {
      const kk = p(t, 51.0 + i * 0.5, 51.5 + i * 0.5);
      check(ctx, 200, 500 + i * 90, 26, C.green, kk); T(ctx, s, 250, 500 + i * 90, { size: 34, weight: 700, color: C.ink, alpha: clamp(kk * 2) });
    });
    ctx.restore(); ctx.restore();
    // right : 정육·수산 shadow mode
    const kr = eo3(p(t, 56.9, 57.7));
    if (kr > 0) {
      ctx.save(); ctx.globalAlpha *= kr; ctx.translate((1 - kr) * 40, 0);
      card(ctx, 980, 240, 830, 560, { r: 34, fill: 'rgba(255,255,255,.55)', stroke: C.slateM, dash: [16, 12], shadow: false });
      T(ctx, '정육·수산', 1030, 288, { size: 44, weight: 800, color: C.slateD });
      pill(ctx, 1640, 288, '섀도 모드', { size: 32, bg: C.blueL, color: C.blue, h: 52 });
      // lane 1 actual order (unchanged)
      T(ctx, '실제 발주', 1030, 390, { size: 32, color: C.sub, weight: 800 });
      rr(ctx, 1030, 420, 730, 70, 16); ctx.fillStyle = C.slateL; ctx.fill();
      T(ctx, '현행 발주 그대로 유지  (변경 없음)', 1395, 456, { size: 32, align: 'center', color: C.slateD, weight: 800 });
      // lane 2 candidate recorded only
      const ka = p(t, 58.4, 59.4);
      T(ctx, '후보 정책 권고 발주량', 1030, 560, { size: 32, color: C.blue, weight: 800 });
      rr(ctx, 1030, 590, 730, 70, 16); ctx.setLineDash([14, 10]); ctx.strokeStyle = C.blue; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.blueL; ctx.globalAlpha *= 0.6; rr(ctx, 1030, 590, 730 * ka, 70, 16); ctx.fill(); ctx.globalAlpha /= 0.6;
      T(ctx, '일별 기록만  (실제 발주에 반영 안 함)', 1395, 626, { size: 32, align: 'center', color: C.blue, weight: 800, alpha: ka });
      arrow(ctx, 1395, 680, 1395, 740, C.blue, 7, p(t, 59.6, 60.4));
      T(ctx, '기록 → 확대 판단 근거', 1395, 765, { size: 28, align: 'center', color: C.sub, weight: 700, alpha: p(t, 60.2, 60.9) });
      ctx.restore();
    }
    keySentence(ctx, t, ['과일·채소는 운영 검증', '정육·수산은 섀도 모드로 학습'], 57.0, 62.4);
  }

  /* ---------- scene 7 : centers + timeline (62.4 – 72.3) ---------- */
  function sceneCenters(ctx, t) {
    ['이천', '대구'].forEach((nm, i) => {
      const k = eo3(p(t, 62.6 + i * 0.25, 63.5 + i * 0.25)); if (k <= 0) return;
      const x = 110 + i * 880, y = 190, w = 830, h = 420;
      ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 30);
      card(ctx, x, y, w, h, { r: 34 });
      building(ctx, x + 40, y + 235, 0.62, nm + ' 센터', C.blue);
      pill(ctx, x + 290, y + 60, nm + ' 센터', { size: 36, bg: C.ink, h: 60 });
      T(ctx, '같은 날짜 · 행사 조건', x + 540, y + 62, { size: 30, align: 'center', color: C.sub, weight: 800, alpha: p(t, 64.5, 65.3) });
      // lanes
      const lx = x + 300, lw = 480;
      [['현행 발주', C.slateM, 0], ['후보 정책', C.blue, 1]].forEach((L, j) => {
        const ly = y + 150 + j * 110; const kk = p(t, 64.2 + j * 0.3, 65.2 + j * 0.3);
        T(ctx, L[0], lx, ly - 34, { size: 30, color: L[1] === C.blue ? C.blue : C.sub, weight: 800, alpha: kk });
        rr(ctx, lx, ly - 14, lw, 38, 19); ctx.fillStyle = C.slateL; ctx.fill();
        ctx.save(); rr(ctx, lx, ly - 14, lw, 38, 19); ctx.clip();
        for (let q = 0; q < 6; q++) { const bxq = lx + ((q * 90 + t * 60) % (lw + 60)) - 40; ctx.globalAlpha = 0.9 * kk; rr(ctx, bxq, ly - 8, 56, 26, 8); ctx.fillStyle = L[1]; ctx.fill(); }
        ctx.restore();
      });
      // link dots between lanes
      ctx.strokeStyle = C.slateM; ctx.lineWidth = 3; ctx.setLineDash([4, 10]); ctx.beginPath(); ctx.moveTo(lx + lw + 24, y + 150); ctx.lineTo(lx + lw + 24, y + 260); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    });
    T(ctx, '＝', 960, 400, { size: 70, align: 'center', color: C.slateM, weight: 800, alpha: p(t, 65, 65.8) });
    // timeline
    const kt = p(t, 69.4, 70.2); const tx0 = 160, tw1 = 1600, y = 690;
    if (kt > 0) {
      const pw = tw1 * 0.2, ow = tw1 * 0.8;
      ctx.save(); ctx.globalAlpha *= clamp(kt * 2);
      rr(ctx, tx0, y, pw * eo3(p(t, 69.4, 70.0)), 84, 20); ctx.fillStyle = C.slateM; ctx.fill();
      const ko = eo3(p(t, 70.0, 71.4)); rr(ctx, tx0 + pw, y, ow * ko, 84, 20); ctx.fillStyle = C.blue; ctx.fill();
      T(ctx, '준비 2주', tx0 + pw / 2, y + 42, { size: 36, align: 'center', color: C.white, weight: 800, alpha: p(t, 69.8, 70.3) });
      T(ctx, '운영 8주', tx0 + pw + ow / 2, y + 42, { size: 40, align: 'center', color: C.white, weight: 800, alpha: p(t, 70.5, 71.0) });
      for (let w = 0; w <= 10; w++) { ctx.fillStyle = C.slateM; ctx.fillRect(tx0 + w * tw1 / 10 - 1.5, y + 96, 3, 14); }
      T(ctx, '0주', tx0, y + 134, { size: 26, align: 'center', color: C.sub, weight: 700 }); T(ctx, '10주', tx0 + tw1, y + 134, { size: 26, align: 'center', color: C.sub, weight: 700 });
      ctx.restore();
    }
    keySentence(ctx, t, ['이천·대구 2개 센터', '준비 2주 · 운영 8주'], 64.6, 72.3);
  }

  /* ---------- scene 8 : three gauges (72.3 – 80.5) ---------- */
  function sceneGauges(ctx, t) {
    ctx.translate(0, -24);
    const G = [['총이익', C.green, 0.62], ['폐기율', C.blue, 0.40], ['품절률', C.coral, 0.30]];
    G.forEach((g, i) => {
      const k = eo3(p(t, 72.8 + i * 1.1, 73.6 + i * 1.1)); if (k <= 0) return;
      const cx = 400 + i * 560, cy = 500;
      ctx.save(); ctx.globalAlpha *= k; pop(ctx, cx, 430, 0.9 + 0.1 * k);
      card(ctx, cx - 240, 230, 480, 410, { r: 36 });
      gauge(ctx, cx, cy, 150, g[2] * eo3(p(t, 73.2 + i * 1.1, 74.4 + i * 1.1)), g[1], 0.025 * Math.sin(t * 3 + i));
      T(ctx, g[0], cx, 590, { size: 54, align: 'center', weight: 800 });
      ctx.restore();
    });
    const kb = p(t, 75.9, 76.7);
    if (kb > 0) {
      ctx.save(); ctx.globalAlpha *= kb; ctx.strokeStyle = C.slateM; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(180, 678); ctx.lineTo(180, 700); ctx.lineTo(1740, 700); ctx.lineTo(1740, 678); ctx.stroke();
      pill(ctx, 960, 700, '세 지표를 함께 평가', { size: 36, bg: C.ink, h: 62, shadow: true }); ctx.restore();
    }
    // event tags separated
    const ke = p(t, 77.4, 78.2);
    if (ke > 0) {
      ctx.save(); ctx.globalAlpha *= ke; ctx.translate(0, (1 - eo3(ke)) * 24);
      rr(ctx, 480, 748, 960, 120, 30); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill(); ctx.setLineDash([14, 10]); ctx.lineWidth = 4; ctx.strokeStyle = C.yellowD; ctx.stroke(); ctx.setLineDash([]);
      T(ctx, '이벤트는 별도 분석', 960, 784, { size: 30, align: 'center', color: C.yellowD, weight: 800 });
      ctx.save(); pop(ctx, 780, 836, eoBack(p(t, 77.8, 78.4))); pill(ctx, 780, 836, '프로모션', { size: 32, bg: C.yellow, color: C.ink, h: 52 }); ctx.restore();
      ctx.save(); pop(ctx, 1010, 836, eoBack(p(t, 78.1, 78.7))); pill(ctx, 1010, 836, '명절', { size: 32, bg: C.coralL, color: C.coral, h: 52 }); ctx.restore();
      ctx.restore();
    }
    ctx.translate(0, 24);
    keySentence(ctx, t, ['총이익 · 폐기율 · 품절률', '이벤트는 별도 분석'], 73.6, 80.5);
  }

  /* ---------- scene 9 : safety stop + closing (80.5 – 90) ---------- */
  function sceneSafety(ctx, t) {
    const kc = 1 - p(t, 83.4, 84.1);
    if (kc > 0) {
      ctx.save(); ctx.globalAlpha *= kc;
      const ks = eoBack(p(t, 80.6, 81.2)); ctx.save(); pop(ctx, 400, 480, ks); shield(ctx, 400, 470, 1.55, p(t, 81.1, 81.8)); ctx.restore();
      T(ctx, '품절률 상한', 400, 650, { size: 46, align: 'center', weight: 800, alpha: p(t, 80.8, 81.4) });
      card(ctx, 700, 220, 1100, 560, { r: 34 });
      T(ctx, '품절률 추이', 750, 275, { size: 34, color: C.sub, weight: 800 });
      const px0 = 760, px1 = 1750, py0 = 330, py1 = 730, lim = 460;
      ctx.strokeStyle = C.coral; ctx.lineWidth = 5; ctx.setLineDash([18, 12]); ctx.beginPath(); ctx.moveTo(px0, lim); ctx.lineTo(px1, lim); ctx.stroke(); ctx.setLineDash([]);
      pill(ctx, px1 - 90, lim - 32, '상한', { size: 28, bg: C.coralL, color: C.coral, h: 46, padX: 24 });
      const f = u => { const rise = 0.14 + 0.62 * eo3(clamp((u - 0.18) / 0.4)); const back = u > 0.56 ? clamp((u - 0.56) / 0.12) : 0; return lerp(rise, 0.12 + 0.03 * Math.sin(u * 30), eio(back)) + 0.012 * Math.sin(u * 55); };
      const pt = u => [lerp(px0, px1, u), lerp(py1, py0, f(u))];
      const k = p(t, 81.0, 83.4);
      ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const n = 220; let prevOver = false;
      for (let i = 1; i <= n * k; i++) { const a = pt((i - 1) / n), b = pt(i / n); const over = (b[1] < lim) && (i / n < 0.58); ctx.strokeStyle = over ? C.coral : C.blue; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      // crossing + return
      const cross = p(t, 82.0, 82.4), back = p(t, 82.4, 83.2);
      if (cross > 0) { const q = pt(0.40); ctx.fillStyle = C.coral; ctx.beginPath(); ctx.arc(q[0], q[1], 20 + 8 * Math.sin(t * 12) * (1 - back), 0, 7); ctx.fill(); }
      if (back > 0) {
        pill(ctx, 1500, 565, '현행 발주 복귀', { size: 38, bg: C.ink, color: C.white, h: 70, padX: 40, shadow: true, alpha: back });
        arrow(ctx, 1500, 610, 1500, 668, C.ink, 8, back);
      }
      ctx.restore();
      keySentence(ctx, t, ['품절률 상한 초과 시 즉시 복귀', '확인된 결과로만 확대'], 81.4, 83.6);
    }
    // slogan
    const k1 = eo3(p(t, 83.8, 84.8)), k2 = eo3(p(t, 86.2, 87.2));
    if (k1 > 0) {
      ctx.save(); ctx.globalAlpha *= k1; ctx.translate(0, (1 - k1) * 30);
      shield(ctx, 960, 330, 0.95, 1, C.green);
      const s = '남김없이, 아낌없이'; const w = tw(ctx, s, 120, 800);
      rr(ctx, 960 - w / 2 - 16, 586, (w + 32) * eo3(p(t, 84.4, 85.4)), 34, 17); ctx.fillStyle = C.yellow; ctx.fill();
      T(ctx, s, 960, 540, { size: 120, align: 'center', weight: 800 }); ctx.restore();
    }
    if (k2 > 0) {
      ctx.save(); ctx.globalAlpha *= k2; ctx.translate(0, (1 - k2) * 20);
      T(ctx, '확인된 결과로만 다음 단계로 확대', 960, 700, { size: 56, align: 'center', weight: 800, color: C.sub });
      // expansion gate
      const gx = 960, gy = 945; ctx.strokeStyle = C.slateM; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(gx - 120, gy + 40); ctx.lineTo(gx - 120, gy - 30); ctx.arc(gx, gy - 30, 120, Math.PI, 2 * Math.PI); ctx.lineTo(gx + 120, gy + 40); ctx.stroke();
      arrow(ctx, gx - 60, gy + 10, gx + 70, gy + 10, C.green, 8, p(t, 87.2, 88.2));
      ctx.restore();
    }
  }

  /* ---------- timeline ---------- */
  const SCENES = [
    { t0: 0, t1: 6.4, label: '오프닝', desc: '신선식품 발주는 남김과 품절을 함께 줄여야 하는 과제', fn: sceneOpening, soft: [false, true] },
    { t0: 6.4, t1: 12.9, label: '과다·과소 발주', desc: '많이 주문하면 남는 부담, 적게 주문하면 품절', fn: sceneOverUnder, soft: [true, true] },
    { t0: 12.9, t1: 23.5, label: '직접 손실 12.52억원', desc: '과일·채소 2.62억원, 전체의 20.9%', fn: null },
    { t0: 23.5, t1: 36.05, label: '정육·수산과 첫 검증', desc: '큰 손실 영역은 후속 확대, 첫 검증은 낮은 손실 노출에서', fn: null },
    { t0: 36.05, t1: 46.25, label: '과거 백테스트', desc: '이익·폐기 개선 신호와 품절 증가를 함께 확인', fn: sceneBacktest, soft: [true, true] },
    { t0: 46.25, t1: 62.4, label: '운영 검증과 섀도 모드', desc: '과일·채소는 운영·안전 검증, 정육·수산은 섀도 모드', fn: sceneRoles, soft: [true, true] },
    { t0: 62.4, t1: 72.3, label: '이천·대구 병행 비교', desc: '준비 2주, 운영 8주 동안 현행 발주와 후보 정책 비교', fn: sceneCenters, soft: [true, true] },
    { t0: 72.3, t1: 80.5, label: '3개 지표 평가', desc: '총이익·폐기율·품절률을 함께 보고 이벤트는 별도 분석', fn: sceneGauges, soft: [true, true] },
    { t0: 80.5, t1: 90, label: '안전장치와 확대 게이트', desc: '품절률 상한 초과 시 즉시 현행 발주로 복귀', fn: sceneSafety, soft: [true, false] }
  ];
  const BLOCKS = [
    { a: 0, b: 6.4, fn: sceneOpening, inF: false, outF: true },
    { a: 6.4, b: 12.9, fn: sceneOverUnder, inF: true, outF: true },
    { a: 12.9, b: 36.05, fn: sceneLoss, inF: true, outF: true },
    { a: 36.05, b: 46.25, fn: sceneBacktest, inF: true, outF: true },
    { a: 46.25, b: 62.4, fn: sceneRoles, inF: true, outF: true },
    { a: 62.4, b: 72.3, fn: sceneCenters, inF: true, outF: true },
    { a: 72.3, b: 80.5, fn: sceneGauges, inF: true, outF: true },
    { a: 80.5, b: 90.01, fn: sceneSafety, inF: true, outF: false }
  ];

  function draw(ctx, t, scale) {
    scale = scale || 1; t = clamp(t, 0, DUR);
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.shadowColor = 'transparent';
    background(ctx, t);
    BLOCKS.forEach(b => {
      if (t < b.a - 1e-6 || t >= b.b) return;
      const fi = b.inF ? p(t, b.a, b.a + 0.5) : 1, fo = b.outF ? 1 - p(t, b.b - 0.5, b.b) : 1;
      const al = fi * fo; if (al <= 0) return;
      const sh = (b.inF ? (1 - eo3(fi)) * 70 : 0) - (b.outF ? eio(1 - fo) * 70 : 0);
      ctx.save(); ctx.globalAlpha = al; ctx.translate(sh, -50); b.fn(ctx, t); ctx.restore();   // logo removed: lift content to balance top/bottom margins
    });
    if (t < 0.5) { ctx.fillStyle = 'rgba(255,249,236,' + (1 - t / 0.5) + ')'; ctx.fillRect(0, 0, W, H); }
    if (t > DUR - 0.6) { ctx.fillStyle = 'rgba(255,249,236,' + clamp((t - (DUR - 0.6)) / 0.6) * 0.0 + ')'; ctx.fillRect(0, 0, W, H); }
  }

  /* narration subtitles: [start, end, text]  (times from the recorded voiceover) */
  const SUBS = [
    [0.00, 6.12, '신선식품 발주는 매일의 수요 변화 속에서, 남김과 품절을 함께 줄여야 하는 과제입니다.'],
    [6.66, 8.84, '많이 주문하면 남는 부담이 커지고,'],
    [8.84, 12.56, '적게 주문하면 고객이 원하는 상품을 놓칠 수 있습니다.'],
    [13.18, 17.18, '최근 분석에서 직접 손실은 총 12.52억원입니다.'],
    [17.96, 23.24, '이 가운데 과일·채소는 2.62억원, 전체의 20.9%를 차지합니다.'],
    [23.90, 28.82, '정육·수산의 직접 손실은 7.89억원, 63.0%입니다.'],
    [29.58, 35.82, '큰 과제이지만, 미검증 정책의 첫 적용은 더 낮은 손실 노출의 과일·채소에서 시작합니다.'],
    [36.26, 42.04, '과거 시뮬레이션에서는 이익과 폐기 개선 신호가 있었지만, 품절은 약 세 배 늘었습니다.'],
    [42.86, 45.92, '그래서 수치보다 안전한 운영 검증이 먼저입니다.'],
    [46.56, 50.04, '과일·채소의 백테스트 이익은 사실상 중립이었습니다.'],
    [50.72, 56.64, '이 파일럿은 큰 이익을 약속하는 실험이 아니라, 운영과 안전장치를 검증하는 실험입니다.'],
    [57.50, 62.10, '정육·수산은 실제 발주를 바꾸지 않고 섀도 모드로 함께 기록합니다.'],
    [62.66, 68.76, '이천과 대구 두 센터에서, 같은 조건 아래 현행 발주와 후보 정책을 병행 비교합니다.'],
    [69.50, 71.88, '준비 2주 뒤, 8주간 운영합니다.'],
    [72.64, 80.18, '총이익과 폐기율, 품절률을 함께 보고, 프로모션과 명절처럼 수요가 크게 달라지는 날은 따로 분석합니다.'],
    [80.84, 83.60, '상한을 넘으면 즉시 현행 발주로 복귀합니다.'],
    [83.60, 89.22, '남김없이, 아낌없이. 확인된 결과로만 다음 단계로 확대하겠습니다.']
  ];

  root.Anim = { W, H, DUR, draw, SCENES, SUBS, FONT };
})(typeof window !== 'undefined' ? window : globalThis);
