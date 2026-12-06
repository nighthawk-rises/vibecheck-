/* VIBE CHECK · Bitcoin all-time chart (files/btc.js), Dec 5-6, 2026.
   Data: btcdaily (daily closes from Coin Metrics to May 23, 2026, then Bitstamp; Bitstamp candles from 2013),
   history (btcd:o/h/l/c rows the runs add each day, the runs' own "btc" prices, and "fng"), btcevents.
   Drawings: btcchart, btcevlist. Outside them it only listens (page buttons, keys, the address's #bitcoin) and sets
   hidden, class, style, disabled and aria-*. Needs only dash and d3, so it can load before or after the page script.
   Touch: one finger reads a day; two fingers (or a mouse drag) measure between two days; the strip under the chart
   moves the window and its ends resize it; the ⤢ button fills the screen, turned sideways on a phone held upright. */
(() => {
  'use strict';
  if (typeof dash === 'undefined' || typeof d3 === 'undefined' || window.vcBtcLoaded) return;
  window.vcBtcLoaded = true;

  const DAY = 864e5;
  const GENESIS = Date.UTC(2009, 0, 3);
  const MARKET = Date.UTC(2010, 6, 18);
  const HALVINGS = ['2012-11-28', '2016-07-09', '2020-05-11', '2024-04-20'];
  const CYC_COL = { 2012: '#9aa0a6', 2016: '#4c8dff', 2020: '#a259ff', 2024: '#f7931a' };
  const SPAN = { '1m': 31, '6m': 183, '1y': 366, '5y': 1827, '10y': 3653 };
  const RANGE_NAME = { '1m': 'Past month', '6m': 'Past 6 months', '1y': 'Past year', '5y': 'Past 5 years', '10y': 'Past 10 years' };
  const MIN_SPAN = 14 * DAY;
  // Claude's Dashboard host reruns a drawing on dash.draw(name); the website's stand-in for it only registers drawings
  const IN_HOST = typeof dash.setLink === 'function' || typeof dash.params === 'function';
  const keep = { // the range you last picked, for your next visit (this browser only)
    get: () => { try { const v = localStorage.getItem('vc-btc-range'); return v === 'all' || SPAN[v] ? v : null; } catch (e) { return null; } },
    set: (v) => { try { localStorage.setItem('vc-btc-range', v); } catch (e) { /* storage off */ } },
  };
  const S = { range: keep.get() || '5y', dom: null, log: false, ev: false, cyc: false, fg: false, full: false, pin: null, homeY: 0 };
  let V = null; // what the chart last drew: scales, rows on screen, marks

  // ---------------------------------------------------------------- formats
  const num = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
  const tOf = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const fDay = d3.utcFormat('%b %-d, %Y');
  const fDow = d3.utcFormat('%a, %b %-d, %Y');
  const fMon = d3.utcFormat('%b %Y');
  const money = (v) => (v == null ? '—' : v >= 1000 ? '$' + d3.format(',.0f')(v) : v >= 1 ? '$' + d3.format(',.2f')(v) : '$' + d3.format('.3~r')(v));
  const axisMoney = (v) => (v >= 1000 ? '$' + d3.format('~s')(v).replace('k', 'K') : '$' + d3.format('~g')(v));
  const pct = (f) => { const a = Math.abs(f * 100); return (f >= 0 ? '+' : '−') + (a >= 100 ? d3.format(',.0f')(a) : d3.format('.1f')(a)) + '%'; };
  const mult = (x) => (x >= 10 ? d3.format(',.0f')(x) : x >= 2 ? d3.format('.2~r')(x) : d3.format('.2~f')(x)) + '×';
  const nowVs = (then, now) => {
    const r = now / then;
    if (Math.abs(r - 1) < 0.005) return 'About today’s price';
    if (r < 1) return 'Now ' + d3.format('.0f')((1 - r) * 100) + '% lower';
    if (r < 2) return 'Now ' + d3.format('.0f')((r - 1) * 100) + '% higher';
    return 'Now ' + mult(r) + ' this price';
  };
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const motion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: no-preference)').matches);
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

  // ---------------------------------------------------------------- data
  let memo = { b: null, h: null, out: null };
  const series = () => {
    const B = dash.data('btcdaily') || {}, Hd = dash.data('history') || {};
    if (B.status !== 'ok' || !Array.isArray(B.data) || !B.data.length) return { wait: B.status === 'error' ? 'error' : 'loading' };
    const hist = Hd.status === 'ok' && Array.isArray(Hd.data) ? Hd.data : null;
    if (memo.b === B.data && memo.h === hist) return memo.out;
    const rows = [];
    for (const r of B.data) {
      const c = num(r && r.c);
      if (c == null || !r.d) continue;
      const x = { t: tOf(String(r.d)), d: String(r.d).slice(0, 10), c, src: 'close' };
      const o = num(r.o), h = num(r.h), l = num(r.l), k = num(r.k);
      if (o != null && h != null && l != null && k != null) Object.assign(x, { o, h, l, k });
      rows.push(x);
    }
    rows.sort((a, b) => a.t - b.t);
    const baseEnd = rows[rows.length - 1].d;
    const tail = new Map(), runs = new Map(), fng = [];
    for (const r of hist || []) {
      const id = r && r.id, d = String((r && r.date) || '').slice(0, 10), v = num(r && r.value);
      if (v == null || d.length !== 10) continue;
      if (id === 'fng') fng.push({ t: tOf(d), d, v });
      else if (d > baseEnd) {
        if (id === 'btc') runs.set(d, v);
        else if (id === 'btcd:o' || id === 'btcd:h' || id === 'btcd:l' || id === 'btcd:c') {
          if (!tail.has(d)) tail.set(d, {});
          tail.get(d)[id.slice(5)] = v;
        }
      }
    }
    for (const d of [...new Set([...tail.keys(), ...runs.keys()])].sort()) {
      const x = tail.get(d);
      if (x && x.c != null && x.o != null && x.h != null && x.l != null) rows.push({ t: tOf(d), d, c: x.c, o: x.o, h: x.h, l: x.l, k: x.c, src: 'close' });
      else if (runs.has(d)) rows.push({ t: tOf(d), d, c: runs.get(d), src: 'run' });
    }
    fng.sort((a, b) => a.t - b.t);
    let rec = rows[0];
    for (let i = 0; i < rows.length; i++) {
      if (i) rows[i].chg = rows[i].c / rows[i - 1].c - 1;
      if (rows[i].c > rec.c) rec = rows[i];
    }
    const out = { rows, fng, rec, last: rows[rows.length - 1], baseEnd };
    memo = { b: B.data, h: hist, out };
    return out;
  };
  let evMemo = { src: null, out: [] };
  const events = () => {
    const E = dash.data('btcevents') || {};
    if (E.status !== 'ok' || !Array.isArray(E.data)) return [];
    if (evMemo.src !== E.data) {
      evMemo = { src: E.data, out: E.data.filter((e) => e && e.d && e.t).map((e) => Object.assign({}, e, { at: tOf(String(e.d)) })).sort((a, b) => a.at - b.at) };
    }
    return evMemo.out;
  };
  const bisectT = d3.bisector((r) => r.t).left;
  const nearest = (rows, t) => Math.max(0, Math.min(rows.length - 1, d3.bisector((r) => r.t).center(rows, t)));
  let cycMemo = { src: null, out: [] };
  const cycles = (D) => {
    if (cycMemo.src === D) return cycMemo.out;
    const out = [];
    HALVINGS.forEach((hd, i) => {
      const t0 = tOf(hd), t1 = i + 1 < HALVINGS.length ? tOf(HALVINGS[i + 1]) : Infinity;
      const i0 = bisectT(D.rows, t0);
      if (i0 >= D.rows.length || D.rows[i0].t !== t0) return;
      const base = D.rows[i0].c, pts = [];
      for (let j = i0; j < D.rows.length && D.rows[j].t < t1; j++) pts.push({ n: Math.round((D.rows[j].t - t0) / DAY), m: D.rows[j].c / base, r: D.rows[j] });
      out.push({ year: +hd.slice(0, 4), d: hd, base, pts, now: t1 === Infinity });
    });
    cycMemo = { src: D, out };
    return out;
  };

  // ---------------------------------------------------------------- domains
  const fullDom = (D) => [GENESIS - 40 * DAY, D.last.t + 2 * DAY];
  const clampDom = (a, b, full) => {
    const span = Math.max(MIN_SPAN, Math.min(b - a, full[1] - full[0]));
    let t0 = (a + b) / 2 - span / 2;
    t0 = Math.max(full[0], Math.min(t0, full[1] - span));
    return [t0, t0 + span];
  };
  const curDom = (D) => {
    const full = fullDom(D);
    if (S.dom) return clampDom(S.dom[0], S.dom[1], full);
    if (S.range && SPAN[S.range]) return [full[1] - SPAN[S.range] * DAY, full[1]];
    return full;
  };
  const isFull = (D, dom) => { const f = fullDom(D); return dom[0] <= f[0] + DAY && dom[1] >= f[1] - DAY; };

  // ---------------------------------------------------------------- where a finger is, in a drawing's own units
  // getBoundingClientRect gives the box on screen; when the card is turned sideways its x runs down the screen
  const turned = () => !!document.querySelector('#bitcoin .vc-btc-card.btc-rot');
  const loc = (ev, node) => {
    const r = node.getBoundingClientRect();
    return turned() ? [ev.clientY - r.top, r.right - ev.clientX] : [ev.clientX - r.left, ev.clientY - r.top];
  };

  // ---------------------------------------------------------------- the chart drawing
  const skeleton = (el) => {
    let root = el.querySelector(':scope > .btc-root');
    if (root) return root;
    el.replaceChildren();
    root = mk('div', 'btc-root btc-chart');
    const read = mk('div', 'btc-read');
    read.append(mk('div', 'a'), mk('div', 'b'), mk('div', 'c'));
    const plot = mk('div', 'btc-plot'), fg = mk('div', 'btc-fg'), nav = mk('div', 'btc-nav'), cap = mk('p', 'btc-cap');
    fg.hidden = true;
    root.append(read, plot, nav, fg, cap);
    el.append(root);
    if (!IN_HOST && typeof ResizeObserver === 'function') { // the host reruns drawings when their width changes
      let w = 0, h = 0, timer = 0;
      new ResizeObserver(() => {
        const nw = el.clientWidth, nh = plot.clientHeight;
        if (Math.abs(nw - w) < 2 && (!S.full || Math.abs(nh - h) < 2)) return;
        w = nw; h = nh; clearTimeout(timer); timer = setTimeout(drawAll, w ? 60 : 0);
      }).observe(el);
    }
    return root;
  };

  const logTicks = (lo, hi, maxN) => {
    if (hi / lo < 12) return d3.ticks(lo, hi, Math.max(3, maxN - 1)).filter((v) => v > 0);
    for (const ms of [[1, 2, 5], [1, 3], [1]]) {
      const out = [];
      for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)); e++) {
        for (const m of ms) { const v = +(m * Math.pow(10, e)).toPrecision(6); if (v >= lo && v <= hi) out.push(v); }
      }
      if (out.length <= maxN) return out;
      if (ms.length === 1) { const k = Math.ceil(out.length / maxN); return out.filter((v, i) => i % k === (out.length - 1) % k); }
    }
    return [];
  };

  const weekly = (rows) => {
    const out = [];
    let cur = null;
    for (const r of rows) {
      if (r.o == null) continue;
      const wk = d3.utcMonday.floor(new Date(r.t)).getTime();
      if (!cur || cur.t !== wk) { cur = { t: wk, o: r.o, h: r.h, l: r.l, k: r.k, d0: r.d, d1: r.d, last: r }; out.push(cur); }
      else { cur.h = Math.max(cur.h, r.h); cur.l = Math.min(cur.l, r.l); cur.k = r.k; cur.d1 = r.d; cur.last = r; }
    }
    return out;
  };

  const svgIn = (box, W, H, label) => {
    let svg = d3.select(box).select('svg');
    if (svg.empty()) svg = d3.select(box).append('svg').attr('role', 'img');
    svg.attr('width', W).attr('height', H).attr('aria-label', label);
    svg.selectAll('*').remove();
    return svg;
  };

  const drawChart = () => {
    const el = document.querySelector('#bitcoin [data-draw="btcchart"]');
    if (!el || !el.isConnected) return;
    const root = skeleton(el);
    const D = series();
    const plot = root.querySelector('.btc-plot');
    if (!D.rows) {
      V = null;
      plot.replaceChildren(mk('div', 'btc-wait', D.wait === 'error' ? 'The Bitcoin history did not load. Try again in a minute.' : 'Loading Bitcoin’s history…'));
      root.querySelector('.btc-read').hidden = true;
      return;
    }
    root.querySelector('.btc-read').hidden = false;
    plot.querySelectorAll(':scope > .btc-wait').forEach((n) => n.remove());
    const W = el.clientWidth;
    if (W < 120) return; // hidden: it draws once it has a width
    const small = W < 560;
    // show or hide the panels first, so the plot gets the room that is left
    root.querySelector('.btc-fg').hidden = !(S.fg && !S.cyc);
    root.querySelector('.btc-nav').hidden = S.cyc;
    const H = S.full ? Math.max(140, Math.floor(plot.clientHeight)) : small ? Math.round(Math.max(290, Math.min(380, W * 0.9))) : 430;
    const wide = !small || S.full; // room for the prices in a margin right of the plot
    const m = { t: 10, r: S.cyc ? 16 : wide ? 58 : 16, b: 24, l: 16 };
    if (S.cyc) drawCycles(root, D, W, H, m, small);
    else drawPrice(root, D, W, H, m, small, wide);
    drawNav(root, D, W, m);
    drawFg(root, D, W, m);
    readIdle();
  };

  const drawPrice = (root, D, W, H, m, small, wide) => {
    const dom = curDom(D);
    const x = d3.scaleUtc().domain(dom).range([m.l, W - m.r]);
    const plotW = W - m.l - m.r;
    const spanDays = (dom[1] - dom[0]) / DAY;
    const pxDay = plotW / spanDays;
    const mode = spanDays <= 400 ? (pxDay >= 2.5 ? 'day' : 'week') : 'line';
    const i0 = Math.max(0, bisectT(D.rows, dom[0] - DAY) - 1), i1 = Math.min(D.rows.length, bisectT(D.rows, dom[1] + DAY) + 1);
    const vis = D.rows.slice(i0, i1);
    const bars = mode === 'day' ? vis.filter((r) => r.o != null) : mode === 'week' ? weekly(vis) : [];
    let lo = Infinity, hi = -Infinity;
    for (const r of vis) if (r.t + DAY >= dom[0] && r.t <= dom[1]) { lo = Math.min(lo, r.c); hi = Math.max(hi, r.c); }
    for (const b of bars) if (b.t + DAY >= dom[0] && b.t <= dom[1]) { lo = Math.min(lo, b.l); hi = Math.max(hi, b.h); }
    if (!(lo < Infinity)) { lo = D.last.c * 0.9; hi = D.last.c * 1.1; }
    const plotTop = m.t, plotBot = H - m.b;
    let y;
    if (!S.log) { const pad = (hi - lo) * 0.07 || hi * 0.05; y = d3.scaleLinear().domain([Math.max(0, lo - pad), hi + pad]).range([plotBot, plotTop]); }
    else { const pad = Math.max(0.015, (Math.log(hi) - Math.log(lo)) * 0.06); y = d3.scaleLog().domain([lo * Math.exp(-pad), hi * Math.exp(pad)]).range([plotBot, plotTop]); }
    const maxN = Math.max(3, Math.floor((plotBot - plotTop) / 38));
    const yt = !S.log ? y.ticks(Math.min(6, maxN)) : logTicks(y.domain()[0], y.domain()[1], maxN);
    const svg = svgIn(root.querySelector('.btc-plot'), W, H, 'Bitcoin price, ' + (mode === 'line' ? 'daily closes' : mode === 'day' ? 'daily candles' : 'weekly candles') + ', ' + fDay(new Date(Math.max(dom[0], MARKET))) + ' to ' + fDay(new Date(Math.min(dom[1], D.last.t))) + (S.log ? ', log scale' : ''));
    const X = (t) => x(t + DAY / 2);
    svg.append('defs').append('clipPath').attr('id', 'vc-btc-clip').append('rect').attr('x', m.l).attr('y', plotTop - 12).attr('width', plotW).attr('height', plotBot - plotTop + 12);
    const clip = (g) => g.attr('clip-path', 'url(#vc-btc-clip)');

    // before the first market price
    if (dom[0] < MARKET) {
      const a = Math.max(m.l, x(GENESIS)), b = Math.min(W - m.r, x(MARKET));
      if (b > a + 2) {
        const g = svg.append('g').attr('class', 'btc-pre');
        g.append('rect').attr('x', a).attr('y', plotTop).attr('width', b - a).attr('height', plotBot - plotTop).attr('rx', 6);
        if (b - a >= 72) {
          const roomy = b - a >= 124, tx = g.append('text').attr('x', (a + b) / 2).attr('y', (plotTop + plotBot) / 2).attr('text-anchor', 'middle');
          tx.append('tspan').attr('x', (a + b) / 2).attr('dy', '-0.3em').text(roomy ? 'No market price yet' : 'No price yet');
          tx.append('tspan').attr('x', (a + b) / 2).attr('dy', '1.3em').text(roomy ? 'Jan 2009 – Jul 2010' : '2009–10');
        }
      }
    }
    // grid and date labels
    svg.append('g').attr('class', 'btc-grid').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r)
      .attr('y1', (v) => Math.round(y(v)) + 0.5).attr('y2', (v) => Math.round(y(v)) + 0.5);
    const nx = Math.max(2, Math.floor(plotW / (small ? 68 : 92)));
    const xt = x.ticks(nx).filter((t) => +t >= dom[0] && +t <= dom[1]);
    const fx = spanDays > 1100 ? d3.utcFormat('%Y') : spanDays > 100 ? (t) => (t.getUTCMonth() === 0 ? d3.utcFormat('%Y')(t) : d3.utcFormat('%b')(t)) : d3.utcFormat('%b %-d');
    svg.append('g').attr('class', 'btc-xlab').selectAll('text').data(xt).join('text')
      .attr('x', (t) => x(t)).attr('y', H - 6).attr('text-anchor', 'middle').text(fx);

    // price
    const line = d3.line().x((r) => X(r.t)).y((r) => y(r.c));
    const lineRows = vis.filter((r) => r.c > 0);
    const pg = svg.append('g').call(clip);
    if (mode === 'line') {
      const id = 'btcfill' + Math.random().toString(36).slice(2, 7);
      const gr = svg.append('defs').append('linearGradient').attr('id', id).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
      gr.append('stop').attr('offset', '0%').attr('stop-color', 'var(--btc)').attr('stop-opacity', 0.16);
      gr.append('stop').attr('offset', '100%').attr('stop-color', 'var(--btc)').attr('stop-opacity', 0);
      pg.append('path').attr('d', d3.area().x((r) => X(r.t)).y0(plotBot).y1((r) => y(r.c))(lineRows)).attr('fill', 'url(#' + id + ')');
      pg.append('path').attr('d', line(lineRows)).attr('fill', 'none').attr('stroke', 'var(--btc)').attr('stroke-width', small ? 1.6 : 1.8).attr('stroke-linejoin', 'round');
    } else {
      pg.append('path').attr('d', line(lineRows)).attr('fill', 'none').attr('stroke', 'var(--color-fg)').attr('stroke-opacity', 0.28).attr('stroke-width', 1);
      const w = Math.max(1, Math.min(16, (mode === 'day' ? pxDay : pxDay * 7) * 0.68));
      const cx = (b) => (mode === 'day' ? X(b.t) : x(b.t + 3.5 * DAY));
      const g = pg.append('g');
      g.selectAll('line').data(bars).join('line').attr('x1', cx).attr('x2', cx).attr('y1', (b) => y(b.h)).attr('y2', (b) => y(b.l))
        .attr('stroke', (b) => (b.k >= b.o ? 'var(--btc-up)' : 'var(--btc-down)')).attr('stroke-width', 1);
      g.selectAll('rect').data(bars).join('rect').attr('x', (b) => cx(b) - w / 2).attr('width', w)
        .attr('y', (b) => y(Math.max(b.o, b.k))).attr('height', (b) => Math.max(1, Math.abs(y(b.o) - y(b.k))))
        .attr('fill', (b) => (b.k >= b.o ? 'var(--btc-up)' : 'var(--btc-down)'));
    }
    // events
    const marks = [];
    if (S.ev) {
      const g = svg.append('g').attr('class', 'btc-ev').call(clip);
      let lastLab = -1e9;
      for (const e of events()) {
        if (e.at < dom[0] || e.at > dom[1]) continue;
        const ex = X(e.at);
        if (e.kind === 'halving') {
          const hg = g.append('g').attr('class', 'halv');
          hg.append('line').attr('x1', ex).attr('x2', ex).attr('y1', plotTop).attr('y2', plotBot);
          if (ex - lastLab > 56 && ex + 52 < W - m.r) { hg.append('text').attr('x', ex + 4).attr('y', plotTop + 10).text('Halving'); lastLab = ex; }
        }
        let ey;
        if (e.kind === 'era') ey = plotBot - 6;
        else {
          const r = D.rows[Math.min(D.rows.length - 1, bisectT(D.rows, e.at))];
          const c = num(e.c) != null ? num(e.c) : r && r.t === e.at ? r.c : null;
          if (c == null) continue;
          ey = y(c);
        }
        const shape = e.kind === 'top' ? d3.symbolTriangle : e.kind === 'era' ? d3.symbolDiamond : d3.symbolCircle;
        const size = e.kind === 'top' || e.kind === 'bottom' ? 46 : e.kind === 'era' ? 30 : 28;
        const node = g.append('path').attr('class', 'mk ' + e.kind).attr('d', d3.symbol(shape, size)())
          .attr('transform', 'translate(' + ex + ',' + (e.kind === 'top' ? ey - 7 : e.kind === 'bottom' ? ey + 7 : ey) + ')' + (e.kind === 'bottom' ? ' rotate(180)' : ''));
        marks.push({ e, x: ex, y: ey, node });
      }
    }
    // the record close, from its day to today, so a fall from it shows at a glance
    if (D.rec.t <= dom[1]) {
      const ry = y(D.rec.c);
      if (ry >= plotTop - 1 && ry <= plotBot) {
        const x0 = Math.max(m.l, X(D.rec.t)), down = (1 - D.last.c / D.rec.c) * 100;
        const g = svg.append('g').attr('class', 'btc-rec');
        g.append('line').attr('x1', x0).attr('x2', W - m.r).attr('y1', Math.round(ry) + 0.5).attr('y2', Math.round(ry) + 0.5);
        const lab = 'Record ' + money(D.rec.c) + (down >= 1 ? ' · now −' + d3.format('.0f')(down) + '%' : '');
        const left = x0 > m.l + plotW * 0.55;
        g.append('text').attr('x', left ? x0 - 6 : x0 + 6).attr('y', ry - 6).attr('text-anchor', left ? 'end' : 'start').text(lab);
        g.append('circle').attr('cx', x0).attr('cy', ry).attr('r', 3);
      }
    }
    // the last price, and the price labels over everything else
    let tagY = null;
    const ylab = svg.append('g').attr('class', 'btc-ylab');
    if (D.last.t >= dom[0] && D.last.t <= dom[1]) {
      const label = money(D.last.c), tw = label.length * 6.6 + 10;
      tagY = Math.max(plotTop, Math.min(plotBot - 18, y(D.last.c) - 9));
      const g = svg.append('g').attr('class', 'btc-tag').attr('transform', 'translate(' + (wide ? W - m.r + 3 : W - m.r - tw) + ',' + tagY + ')');
      g.append('rect').attr('width', tw).attr('height', 18).attr('rx', 9);
      g.append('text').attr('x', tw / 2).attr('y', 12.5).attr('text-anchor', 'middle').text(label);
    }
    ylab.selectAll('text').data(yt.filter((v) => tagY == null || Math.abs((wide ? y(v) - 9 : y(v) - 13) - tagY) > 16)).join('text')
      .attr('x', wide ? W - m.r + 6 : W - m.r - 2).attr('y', (v) => (wide ? y(v) + 4 : y(v) - 4)).attr('text-anchor', wide ? 'start' : 'end').text(axisMoney);
    ylab.raise();
    svg.select('.btc-tag').raise();
    // what a finger shows: one line for a day, a band between two days
    const meas = svg.append('g').attr('class', 'btc-meas').style('display', 'none');
    meas.append('rect').attr('y', plotTop).attr('height', plotBot - plotTop);
    meas.append('line').attr('class', 'a').attr('y1', plotTop).attr('y2', plotBot);
    meas.append('line').attr('class', 'b').attr('y1', plotTop).attr('y2', plotBot);
    meas.append('circle').attr('class', 'a').attr('r', 4.5);
    meas.append('circle').attr('class', 'b').attr('r', 4.5);
    const cross = svg.append('g').attr('class', 'btc-cross').style('display', 'none');
    cross.append('line').attr('y1', plotTop).attr('y2', plotBot);
    cross.append('circle').attr('r', 4.5);
    V = { kind: 'price', svg, x, y, X, dom, mode, vis, bars, marks, cross, meas, W, H, m, plotTop, plotBot, D, plotW };
    const what = mode === 'line' ? 'Daily closes' : mode === 'day' ? 'Daily candles' : 'Weekly candles';
    const how = coarse() ? 'Touch for a day’s price; two fingers measure between two days.' : 'Point for a day’s price; drag to measure between two days.';
    root.querySelector('.btc-cap').textContent = what + (S.log ? ', log scale' : '') + '. ' + how + (D.last.src === 'run' ? ' Last point: latest run price.' : '');
    bindPointers(svg);
  };

  const drawCycles = (root, D, W, H, m, small) => {
    const cyc = cycles(D);
    const cur = cyc.find((c) => c.now);
    const maxN = Math.max(1460, cur ? cur.pts[cur.pts.length - 1].n + 40 : 0);
    const x = d3.scaleLinear().domain([0, maxN]).range([m.l, W - m.r - (small ? 34 : 44)]);
    let lo = Infinity, hi = -Infinity;
    for (const c of cyc) for (const p of c.pts) { lo = Math.min(lo, p.m); hi = Math.max(hi, p.m); }
    const plotTop = m.t, plotBot = H - m.b;
    const y = d3.scaleLog().domain([lo / 1.15, hi * 1.15]).range([plotBot, plotTop]);
    const yt = logTicks(y.domain()[0], y.domain()[1], Math.max(3, Math.floor((plotBot - plotTop) / 38)));
    const svg = svgIn(root.querySelector('.btc-plot'), W, H, 'Bitcoin after each halving: price as a multiple of the halving-day price, 2012, 2016, 2020 and 2024 cycles');
    svg.append('g').attr('class', 'btc-grid').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r)
      .attr('y1', (v) => Math.round(y(v)) + 0.5).attr('y2', (v) => Math.round(y(v)) + 0.5);
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(1)).attr('y2', y(1)).attr('stroke', 'var(--color-fg)').attr('stroke-opacity', 0.35).attr('stroke-dasharray', '4 3');
    const years = [0, 365, 730, 1095, 1460].filter((n) => n <= maxN);
    svg.append('g').attr('class', 'btc-xlab').selectAll('text').data(years).join('text').attr('x', (n) => x(n)).attr('y', H - 6)
      .attr('text-anchor', (n) => (n === 0 ? 'start' : 'middle')).text((n) => (n === 0 ? 'Halving' : n / 365 + (small ? 'y' : n === 365 ? ' year' : ' years')));
    const line = d3.line().x((p) => x(p.n)).y((p) => y(p.m));
    for (const c of cyc.slice().sort((a, b) => (a.now ? 1 : 0) - (b.now ? 1 : 0))) {
      svg.append('path').attr('d', line(c.pts)).attr('fill', 'none').attr('stroke', CYC_COL[c.year] || 'var(--color-fg-muted)')
        .attr('stroke-width', c.now ? 2.4 : 1.4).attr('stroke-opacity', c.now ? 1 : 0.85).attr('stroke-linejoin', 'round');
    }
    const labs = cyc.map((c) => { const p = c.pts[c.pts.length - 1]; return { c, x: x(p.n) + 5, y: y(p.m) }; }).sort((a, b) => a.y - b.y);
    for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 12 && Math.abs(labs[i].x - labs[i - 1].x) < 40) labs[i].y = labs[i - 1].y + 12;
    svg.append('g').selectAll('text').data(labs).join('text').attr('x', (l) => l.x).attr('y', (l) => l.y + 4)
      .attr('font-size', 11).attr('font-weight', (l) => (l.c.now ? 700 : 500)).attr('fill', (l) => CYC_COL[l.c.year]).text((l) => (l.c.now ? 'Now' : String(l.c.year)));
    svg.append('g').attr('class', 'btc-ylab').selectAll('text').data(yt).join('text').attr('x', m.l + 2).attr('y', (v) => y(v) - 4).text((v) => mult(v));
    const cross = svg.append('g').attr('class', 'btc-cross').style('display', 'none');
    cross.append('line').attr('y1', plotTop).attr('y2', plotBot);
    V = { kind: 'cyc', svg, x, y, cyc, cur, cross, W, H, m, plotTop, plotBot, D, maxN };
    root.querySelector('.btc-cap').textContent = 'Cycles: each line is the price after a halving, as a multiple of the halving-day close (1× is the dashed line). Halvings: ' + HALVINGS.map((d) => fDay(new Date(tOf(d)))).join(', ') + '.';
    bindPointers(svg);
  };

  const drawFg = (root, D, W, m) => {
    const box = root.querySelector('.btc-fg');
    if (box.hidden || !V || V.kind !== 'price') return;
    const H = 78, top = 14, bot = H - 4, x = V.x, X = V.X, dom = V.dom;
    const y = d3.scaleLinear().domain([0, 100]).range([bot, top]);
    const svg = svgIn(box, W, H, 'Crypto Fear and Greed index, 0 to 100, under the price chart');
    svg.append('rect').attr('class', 'band').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', y(100)).attr('height', y(75) - y(100));
    svg.append('rect').attr('class', 'band').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', y(25)).attr('height', y(0) - y(25));
    svg.append('text').attr('class', 'lab').attr('x', m.l + 2).attr('y', 10).text('Fear & Greed (alternative.me)');
    svg.append('text').attr('class', 'lab').attr('x', W - m.r - 2).attr('y', y(100) + 9).attr('text-anchor', 'end').text('Greed');
    svg.append('text').attr('class', 'lab').attr('x', W - m.r - 2).attr('y', y(0) - 3).attr('text-anchor', 'end').text('Fear');
    const pts = D.fng.filter((p) => p.t + DAY >= dom[0] && p.t <= dom[1]);
    if (D.fng.length && dom[0] < D.fng[0].t) {
      const a = Math.max(m.l, x(dom[0])), b = Math.min(W - m.r, X(D.fng[0].t));
      if (b - a > 120) svg.append('text').attr('class', 'lab').attr('x', (a + b) / 2).attr('y', (top + bot) / 2 + 4).attr('text-anchor', 'middle').text('Readings here start ' + fDay(new Date(D.fng[0].t)));
    }
    if (!pts.length) return;
    const id = 'btcfg' + Math.random().toString(36).slice(2, 7);
    const gr = svg.append('defs').append('linearGradient').attr('id', id).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('x2', 0).attr('y1', y(0)).attr('y2', y(100));
    [[0, '--vc-vlow', '#1fae4b'], [25, '--vc-low', '#86c540'], [50, '--vc-norm', '#e8b81a'], [75, '--vc-high', '#f2862e'], [100, '--vc-vhigh', '#e5383b']]
      .forEach(([o, v, f]) => gr.append('stop').attr('offset', o + '%').attr('stop-color', 'var(' + v + ', ' + f + ')'));
    svg.append('path').attr('d', d3.line().x((p) => X(p.t)).y((p) => y(p.v))(pts)).attr('fill', 'none').attr('stroke', 'url(#' + id + ')').attr('stroke-width', 1.6);
    V.fgCross = svg.append('line').attr('y1', top).attr('y2', bot).attr('stroke', 'var(--color-fg)').attr('stroke-opacity', 0.45).style('display', 'none');
  };

  // ---------------------------------------------------------------- the strip under the chart: drag the box to move, its ends to zoom
  let NAV = null;
  const drawNav = (root, D, W, m) => {
    const box = root.querySelector('.btc-nav');
    if (box.hidden || !V || V.kind !== 'price') return;
    const H = 46, full = fullDom(D);
    if (!NAV || NAV.W !== W || NAV.D !== D || NAV.log !== S.log || NAV.m.l !== m.l || NAV.m.r !== m.r || !NAV.svg.node().isConnected) {
      const x = d3.scaleUtc().domain(full).range([m.l, W - m.r]);
      const thin = D.rows.filter((r, i) => i % 3 === 0 || i === D.rows.length - 1);
      const y = S.log ? d3.scaleLog().domain([d3.min(thin, (r) => r.c) * 0.8, D.rec.c * 1.25]).range([H - 5, 5])
        : d3.scaleLinear().domain([0, D.rec.c * 1.08]).range([H - 5, 5]);
      const svg = svgIn(box, W, H, 'Whole history. Drag the box to move through time, or its ends to zoom.');
      svg.append('rect').attr('class', 'bg').attr('x', m.l).attr('y', 1).attr('width', W - m.l - m.r).attr('height', H - 2).attr('rx', 8);
      svg.append('path').attr('class', 'area').attr('d', d3.area().x((r) => x(r.t)).y0(H - 5).y1((r) => y(r.c))(thin));
      const win = svg.append('g').attr('class', 'win');
      win.append('rect').attr('class', 'box').attr('y', 1).attr('height', H - 2).attr('rx', 6);
      win.append('rect').attr('class', 'grip l').attr('width', 4).attr('height', 20).attr('y', (H - 20) / 2).attr('rx', 2);
      win.append('rect').attr('class', 'grip r').attr('width', 4).attr('height', 20).attr('y', (H - 20) / 2).attr('rx', 2);
      NAV = { W, D, x, svg, win, log: S.log, m, full };
      bindNav(svg.node());
    }
    const a = NAV.x(V.dom[0]), b = NAV.x(V.dom[1]), w = Math.max(8, b - a);
    const L = Math.max(m.l, Math.min((a + b) / 2 - w / 2, W - m.r - w)), grips = w >= 56;
    NAV.win.select('.box').attr('x', L).attr('width', w);
    NAV.win.select('.grip.l').attr('x', L + 4).style('display', grips ? null : 'none');
    NAV.win.select('.grip.r').attr('x', L + w - 8).style('display', grips ? null : 'none');
    NAV.L = L; NAV.R = L + w; NAV.grips = grips;
  };
  const bindNav = (node) => {
    if (node.__btcBound) return;
    node.__btcBound = true;
    let drag = null;
    const go = (px) => {
      if (!NAV || !V || !drag) return;
      const x = NAV.x, full = NAV.full, cur = S.dom ? clampDom(S.dom[0], S.dom[1], full) : V.dom;
      if (drag.mode === 'move') { const t = +x.invert(px - drag.off); S.dom = clampDom(t - drag.span / 2, t + drag.span / 2, full); }
      else if (drag.mode === 'left') S.dom = clampDom(Math.max(full[0], Math.min(+x.invert(px), cur[1] - MIN_SPAN)), cur[1], full);
      else S.dom = clampDom(cur[0], Math.min(full[1], Math.max(+x.invert(px), cur[0] + MIN_SPAN)), full);
      S.range = null; S.pin = null;
      schedule();
    };
    node.addEventListener('pointerdown', (ev) => {
      if (!NAV || !V || V.kind !== 'price') return;
      ev.preventDefault();
      try { node.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ }
      const [px] = loc(ev, node), L = NAV.L, R = NAV.R;
      let mode = 'move', off = 0;
      if (NAV.grips && Math.abs(px - L) <= 20) mode = 'left';
      else if (NAV.grips && Math.abs(px - R) <= 20) mode = 'right';
      else if (px >= L && px <= R) off = px - (L + R) / 2; // took hold of the box: it moves with the finger, without a jump
      drag = { id: ev.pointerId, mode, off, span: V.dom[1] - V.dom[0] };
      go(px);
    });
    node.addEventListener('pointermove', (ev) => { if (drag && ev.pointerId === drag.id) go(loc(ev, node)[0]); });
    const end = (ev) => { if (drag && ev.pointerId === drag.id) { drag = null; syncButtons(); } };
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  };

  // ---------------------------------------------------------------- the lines above the chart: price now, a touched day, or the change between two
  const readEls = () => { const r = document.querySelector('#bitcoin .btc-read'); return r ? [r.querySelector('.a'), r.querySelector('.b'), r.querySelector('.c')] : null; };
  const setB = (b, v, k, cls) => { b.replaceChildren(mk('span', 'v', v)); if (k) b.append(mk('span', 'k ' + (cls || ''), k)); };
  const fngOn = (D, t) => { if (!D.fng.length) return null; const i = d3.bisector((p) => p.t).center(D.fng, t); const p = D.fng[i]; return p && Math.abs(p.t - t) <= 1.5 * DAY ? p : null; };
  const fngWord = (v) => (v <= 25 ? 'extreme fear' : v <= 45 ? 'fear' : v < 55 ? 'neutral' : v < 75 ? 'greed' : 'extreme greed');

  const readIdle = () => {
    const els = readEls();
    if (!els || !V) return;
    const [a, b, c] = els;
    if (S.pin != null && V.kind === 'price') { const mkr = V.marks.find((q) => q.e.at === S.pin); if (mkr) { readAt(mkr.x, mkr); return; } }
    if (V.kind === 'cyc') {
      a.textContent = 'Price as a multiple of each halving day';
      if (V.cur) {
        const p = V.cur.pts[V.cur.pts.length - 1];
        setB(b, mult(p.m), 'day ' + d3.format(',')(p.n) + ' of this cycle');
        c.textContent = 'Same day in past cycles: ' + V.cyc.filter((q) => !q.now).map((q) => { const z = q.pts.find((s) => s.n >= p.n); return q.year + ' ' + (z ? mult(z.m) : '—'); }).join(' · ');
      }
      return;
    }
    const D = V.D, L = D.last, dom = V.dom;
    a.textContent = (L.src === 'run' ? 'Latest run price · ' : 'Close · ') + fDay(new Date(L.t));
    setB(b, money(L.c), L.chg != null ? pct(L.chg) + (L.src === 'run' ? ' today' : ' that day') : null, L.chg >= 0 ? 'btc-up' : 'btc-down');
    const inView = D.rows.filter((r) => r.t + DAY >= dom[0] && r.t <= dom[1]);
    const parts = [];
    if (inView.length > 1) {
      const f = inView[0], z = inView[inView.length - 1];
      if (isFull(D, dom)) parts.push('Up ' + mult(z.c / f.c) + ' since ' + fMon(new Date(f.t)));
      else parts.push((S.range && RANGE_NAME[S.range] ? RANGE_NAME[S.range] : fDay(new Date(f.t)) + ' – ' + fDay(new Date(z.t))) + ' ' + pct(z.c / f.c - 1));
    }
    parts.push(L === D.rec ? 'a record close' : d3.format('.0f')((1 - L.c / D.rec.c) * 100) + '% under the record');
    c.textContent = parts.join(' · ');
  };

  const readAt = (px, mark) => {
    const els = readEls();
    if (!els || !V) return;
    const [a, b, c] = els;
    if (V.meas) V.meas.style('display', 'none');
    if (V.kind === 'cyc') {
      const n = Math.max(0, Math.min(V.maxN, Math.round(V.x.invert(px))));
      V.cross.style('display', null).attr('transform', 'translate(' + V.x(n) + ',0)');
      V.cross.selectAll('circle').remove();
      const parts = [];
      for (const q of V.cyc) {
        const p = q.pts.find((s) => s.n >= n);
        if (!p || p.n - n > 3) continue;
        V.cross.append('circle').attr('r', 3.5).attr('cx', 0).attr('cy', V.y(p.m)).attr('fill', CYC_COL[q.year]);
        parts.push({ q, p });
      }
      a.textContent = 'Day ' + d3.format(',')(n) + ' after a halving (' + (n / 365).toFixed(1) + ' years)';
      const now = parts.find((z) => z.q.now);
      if (now) setB(b, mult(now.p.m), 'this cycle · ' + fDay(new Date(now.p.r.t)));
      else if (parts.length) { const z = parts[parts.length - 1]; setB(b, mult(z.p.m), z.q.year + ' cycle · ' + fDay(new Date(z.p.r.t))); }
      else b.replaceChildren(mk('span', 'v', '—'));
      c.replaceChildren(...parts.filter((z) => !z.q.now).flatMap((z, i) => [i ? ' · ' : '', mk('b', null, String(z.q.year)), ' ' + mult(z.p.m) + ' (' + money(z.p.r.c) + ')']));
      return;
    }
    const D = V.D;
    // past either end of the plot, a finger holds the first or last day on screen
    let t = +V.x.invert(Math.max(V.m.l, Math.min(V.W - V.m.r, px))) - DAY / 2;
    if (!mark && V.marks.length) {
      let best = null;
      for (const q of V.marks) if (Math.abs(q.x - px) <= 9 && (!best || Math.abs(q.x - px) < Math.abs(best.x - px))) best = q;
      mark = best;
    }
    V.marks.forEach((q) => q.node.classed('on', q === mark));
    if (mark) t = mark.e.at;
    else {
      const onScreen = V.vis.filter((r) => r.t + DAY >= V.dom[0] && r.t <= V.dom[1]);
      if (onScreen.length) t = Math.max(onScreen[0].t, Math.min(onScreen[onScreen.length - 1].t, t));
    }
    let week = null;
    if (V.mode === 'week' && !mark && V.bars.length) week = V.bars[Math.max(0, Math.min(V.bars.length - 1, d3.bisector((w) => w.t + 3.5 * DAY).center(V.bars, t + DAY / 2)))];
    const row = week ? week.last : D.rows[nearest(D.rows, t)];
    const era = mark && mark.e.kind === 'era';
    const cx = week ? V.x(week.t + 3.5 * DAY) : V.X(era ? mark.e.at : row.t);
    V.cross.style('display', null).attr('transform', 'translate(' + cx + ',0)');
    V.cross.select('circle').style('display', era ? 'none' : null).attr('cy', era ? 0 : V.y(row.c)).attr('cx', 0);
    if (V.fgCross) V.fgCross.style('display', null).attr('x1', cx).attr('x2', cx);
    const f = S.fg ? fngOn(D, row.t) : null;
    const fTxt = f ? 'Fear & Greed ' + Math.round(f.v) + ' (' + fngWord(f.v) + ') · ' : '';
    if (era) {
      a.textContent = fDow(new Date(mark.e.at));
      setB(b, num(mark.e.p) != null ? money(num(mark.e.p)) : 'No price yet', null);
      c.replaceChildren(mk('b', null, mark.e.t), ' · ' + (mark.e.x || ''));
      return;
    }
    if (week) {
      a.textContent = 'Week of ' + fDay(new Date(tOf(week.d0)));
      const k = week.k / week.o - 1;
      setB(b, money(week.k), pct(k) + ' that week', k >= 0 ? 'btc-up' : 'btc-down');
      c.textContent = fTxt + 'Open ' + money(week.o) + ' · High ' + money(week.h) + ' · Low ' + money(week.l);
      return;
    }
    a.textContent = fDow(new Date(row.t)) + (row.src === 'run' ? ' · run price' : '');
    setB(b, money(row.c), row.chg != null ? pct(row.chg) + ' that day' : null, row.chg >= 0 ? 'btc-up' : 'btc-down');
    if (mark) c.replaceChildren(mk('b', null, mark.e.t), ' · ' + (mark.e.x || ''));
    else if (V.mode === 'day' && row.o != null) c.textContent = fTxt + 'Open ' + money(row.o) + ' · High ' + money(row.h) + ' · Low ' + money(row.l) + ' · Close ' + money(row.k);
    else c.textContent = fTxt + (row === D.last ? (row.src === 'run' ? 'The latest run price' : 'The latest close') : nowVs(row.c, D.last.c));
  };

  // two fingers, or a mouse drag: the change between two days
  const measure = (xa, xb) => {
    if (!V || V.kind !== 'price') { readAt(xb); return; }
    const els = readEls();
    if (!els) return;
    const onScreen = V.vis.filter((r) => r.t + DAY >= V.dom[0] && r.t <= V.dom[1]);
    if (onScreen.length < 2) return;
    const at = (px) => { const t = +V.x.invert(Math.max(V.m.l, Math.min(V.W - V.m.r, px))) - DAY / 2; return onScreen[nearest(onScreen, t)]; };
    const A = at(Math.min(xa, xb)), B = at(Math.max(xa, xb));
    if (A === B) { readAt(xb); return; }
    let hi = A, lo = A;
    for (const r of onScreen) if (r.t >= A.t && r.t <= B.t) { if (r.c > hi.c) hi = r; if (r.c < lo.c) lo = r; }
    V.cross.style('display', 'none');
    V.marks.forEach((q) => q.node.classed('on', false));
    if (V.fgCross) V.fgCross.style('display', 'none');
    const ax = V.X(A.t), bx = V.X(B.t);
    V.meas.style('display', null);
    V.meas.select('rect').attr('x', ax).attr('width', Math.max(1, bx - ax));
    V.meas.select('line.a').attr('x1', ax).attr('x2', ax);
    V.meas.select('line.b').attr('x1', bx).attr('x2', bx);
    V.meas.select('circle.a').attr('cx', ax).attr('cy', V.y(A.c));
    V.meas.select('circle.b').attr('cx', bx).attr('cy', V.y(B.c));
    const [a, b, c] = els, ch = B.c / A.c - 1;
    a.textContent = fDay(new Date(A.t)) + ' → ' + fDay(new Date(B.t)) + ' · ' + d3.format(',')(Math.round((B.t - A.t) / DAY)) + ' days';
    setB(b, pct(ch), money(A.c) + ' → ' + money(B.c));
    b.querySelector('.v').classList.add(ch >= 0 ? 'btc-up' : 'btc-down');
    c.textContent = 'High ' + money(hi.c) + ' (' + fDay(new Date(hi.t)) + ') · Low ' + money(lo.c) + ' (' + fDay(new Date(lo.t)) + ')';
  };

  const clearRead = () => {
    if (!V) return;
    V.cross.style('display', 'none');
    if (V.meas) V.meas.style('display', 'none');
    if (V.fgCross) V.fgCross.style('display', 'none');
    if (V.marks) V.marks.forEach((q) => q.node.classed('on', false));
    readIdle();
  };

  // ---------------------------------------------------------------- fingers, mouse and wheel on the chart
  const bindPointers = (svg) => {
    const node = svg.node();
    if (node.__btcBound) return;
    node.__btcBound = true;
    const ptrs = new Map();
    let press = null; // a mouse press: where it started
    const px = (ev) => loc(ev, node)[0];
    node.addEventListener('pointerdown', (ev) => {
      if (!V) return;
      ev.preventDefault();
      ptrs.set(ev.pointerId, px(ev));
      try { node.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ }
      S.pin = null;
      if (ptrs.size >= 2) { const [p, q] = [...ptrs.values()]; measure(p, q); }
      else if (ev.pointerType === 'mouse') { press = { x0: px(ev), moved: false }; readAt(px(ev)); }
      else readAt(px(ev));
    });
    node.addEventListener('pointermove', (ev) => {
      if (!V) return;
      const x = px(ev);
      if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, x);
      if (ptrs.size >= 2) { const [p, q] = [...ptrs.values()]; measure(p, q); return; }
      if (press && ev.buttons) {
        if (Math.abs(x - press.x0) > 4) press.moved = true;
        if (press.moved) { measure(press.x0, x); return; }
      }
      if (ev.pointerType !== 'mouse' && !ptrs.has(ev.pointerId)) return;
      readAt(x);
    });
    const up = (ev) => {
      ptrs.delete(ev.pointerId);
      if (ev.pointerType === 'mouse') { press = null; if (ev.type === 'pointerup') readAt(px(ev)); else clearRead(); return; }
      if (ptrs.size === 1) readAt([...ptrs.values()][0]);
      else if (!ptrs.size) clearRead();
    };
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    node.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse' && !ev.buttons) clearRead(); });
    node.addEventListener('wheel', (ev) => {
      if (!V || V.kind !== 'price') return;
      const x = px(ev);
      if (ev.ctrlKey || ev.metaKey) { // a trackpad pinch arrives as ctrl + wheel
        ev.preventDefault();
        const k = Math.exp(Math.max(-60, Math.min(60, ev.deltaY)) * 0.01);
        const t = +V.x.invert(x), span = (V.dom[1] - V.dom[0]) * k;
        const t0 = t - (x - V.m.l) / V.plotW * span;
        S.dom = clampDom(t0, t0 + span, fullDom(V.D)); S.range = null; syncButtons(); schedule();
      } else if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) && !isFull(V.D, V.dom)) {
        ev.preventDefault();
        const dt = ev.deltaX / V.plotW * (V.dom[1] - V.dom[0]);
        S.dom = clampDom(V.dom[0] + dt, V.dom[1] + dt, fullDom(V.D)); S.range = null; syncButtons(); schedule();
      }
    }, { passive: false });
  };

  let queued = false;
  const schedule = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; drawChart(); }); };

  // ---------------------------------------------------------------- the event list drawing
  const drawEvList = (el) => {
    const D = series(), E = events();
    if (!E.length) { el.replaceChildren(mk('p', 'btc-cap', 'Loading events…')); return; }
    const ol = mk('ol', 'btc-evs');
    let yr = null;
    for (const e of E) {
      const y = e.d.slice(0, 4);
      if (y !== yr) { yr = y; ol.append(mk('li', 'yr', y)); }
      const li = mk('li'), b = mk('button');
      b.type = 'button'; b.dataset.btcEv = e.d;
      const t = mk('span', 't'); t.append(mk('span', 'dot ' + e.kind), mk('span', 'd', d3.utcFormat('%b %-d')(new Date(e.at))), e.t);
      let p = num(e.p) != null ? num(e.p) : num(e.c);
      if (p == null && D.rows) { const r = D.rows[bisectT(D.rows, e.at)]; if (r && r.t === e.at) p = r.c; }
      b.append(t, mk('span', 'p', p == null ? '' : money(p)), mk('span', 'x', e.x || ''));
      li.append(b);
      ol.append(li);
    }
    el.replaceChildren(ol);
  };

  // ---------------------------------------------------------------- buttons, full screen and the #bitcoin page
  const card = () => document.querySelector('#bitcoin .vc-btc-card');
  const syncButtons = () => {
    const page = document.getElementById('bitcoin');
    if (!page) return;
    page.querySelectorAll('[data-btc-range]').forEach((b) => { b.setAttribute('aria-pressed', String(!S.dom && S.range === b.dataset.btcRange)); b.disabled = S.cyc; });
    page.querySelectorAll('[data-btc-toggle]').forEach((b) => {
      const k = b.dataset.btcToggle;
      b.setAttribute('aria-pressed', String(!!S[k]));
      b.disabled = S.cyc && k !== 'cyc';
    });
    page.querySelectorAll('[data-btc-full]').forEach((b) => {
      b.setAttribute('aria-pressed', String(S.full));
      b.setAttribute('aria-label', S.full ? 'Close full screen' : 'Full screen');
    });
    const list = page.querySelector('[data-draw="btcevlist"]');
    if (list) list.hidden = !(S.ev && !S.cyc);
  };

  const redraw = () => {
    if (!IN_HOST) { drawAll(); return; }
    ['btcchart', 'btcevlist'].forEach((n) => { try { dash.draw(n); } catch (e) { /* a host without reruns */ } });
  };
  const drawAll = () => {
    const page = document.getElementById('bitcoin');
    if (!page || page.hidden) return;
    drawChart();
    const list = page.querySelector('[data-draw="btcevlist"]');
    if (list && !list.hidden) drawEvList(list);
  };

  const bleed = () => { // on a phone the chart card runs from edge to edge of the screen
    const page = document.getElementById('bitcoin'), c = card();
    if (!page || page.hidden || !c || S.full) return;
    const vw = document.documentElement.clientWidth, r = page.getBoundingClientRect(), on = vw < 600;
    c.classList.toggle('btc-bleed', on);
    c.style.marginLeft = on ? -Math.max(0, Math.round(r.left)) + 'px' : '';
    c.style.marginRight = on ? -Math.max(0, Math.round(vw - r.right)) + 'px' : '';
  };
  const turn = () => { const c = card(); if (c) c.classList.toggle('btc-rot', S.full && window.innerHeight > window.innerWidth); };
  const setFull = (on) => {
    const c = card();
    if (!c || S.full === on) return;
    S.full = on;
    c.classList.toggle('btc-full', on);
    turn();
    document.documentElement.style.overflow = on ? 'hidden' : '';
    if (!on) bleed();
    syncButtons();
    redraw();
  };
  window.addEventListener('resize', () => { bleed(); turn(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && S.full) setFull(false); });

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('#bitcoin [data-btc-range], #bitcoin [data-btc-toggle], #bitcoin [data-btc-ev], #bitcoin [data-btc-full]');
    if (!b) return;
    if (b.hasAttribute('data-btc-full')) { setFull(!S.full); return; }
    if (b.dataset.btcRange) { S.range = b.dataset.btcRange; S.dom = null; S.pin = null; keep.set(S.range); }
    else if (b.dataset.btcToggle) { const k = b.dataset.btcToggle; S[k] = !S[k]; S.pin = null; }
    else if (b.dataset.btcEv) {
      const D = series();
      if (!D.rows) return;
      const t = tOf(b.dataset.btcEv), e = events().find((q) => q.d === b.dataset.btcEv);
      const half = e && e.kind === 'era' ? 330 * DAY : 120 * DAY;
      S.dom = clampDom(t - half, t + half, fullDom(D)); S.range = null; S.cyc = false; S.ev = true; S.pin = t;
      const c = card();
      if (c && c.scrollIntoView) c.scrollIntoView({ block: 'start', behavior: motion() ? 'smooth' : 'auto' });
    }
    syncButtons();
    redraw();
  });

  const route = () => {
    const page = document.getElementById('bitcoin'), home = document.getElementById('vc-home');
    if (!page || !home) return;
    const on = location.hash === '#bitcoin';
    if (page.hidden === !on) return;
    if (!on && S.full) setFull(false);
    if (on) S.homeY = window.scrollY || 0;
    page.hidden = !on;
    home.hidden = on;
    if (typeof dash.setLink === 'function') { try { dash.setLink(on ? 'bitcoin' : 'top'); } catch (e) { /* the host may not keep links */ } }
    if (on) { window.scrollTo(0, 0); syncButtons(); bleed(); if (!IN_HOST) requestAnimationFrame(drawAll); }
    else requestAnimationFrame(() => window.scrollTo(0, S.homeY));
  };
  window.addEventListener('hashchange', route);

  dash.draw('btcchart', () => drawChart());
  dash.draw('btcevlist', (el) => { if (!el.hidden) drawEvList(el); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { route(); syncButtons(); });
  else { route(); syncButtons(); }
})();
