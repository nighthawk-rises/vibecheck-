/* VIBE CHECK · price charts (files/btc.js), Dec 9-10, 2026.
   #bitcoin: Bitcoin every day since 2009. Data: btcdaily (Coin Metrics daily closes to May 23, 2026, then Bitstamp;
   Bitstamp candles from 2013), history (btcd:o/h/l/c rows the runs add each day, the runs' own "btc" prices, "fng"),
   btcevents, and btclive (the price watch's latest Bitcoin price) when the page has it.
   #chart-<id>: another market's chart from history (daily closes since Oct 2023, month-end closes "m:<id>" before).
   Views: Price, Cycles (Bitcoin) and From the top. Options, all off until someone turns them on: Events, 200-week avg,
   Fear & Greed and Market cap (Bitcoin), and Log scale.
   Drawings: btcchart, btcevlist, btcwatch, mktchart, mkttitle. Outside them it only listens (buttons, keys, the address) and sets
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
  // From the top: Bitcoin's falls keep their cycle's colour; other markets' go oldest to newest through PAL
  const TOP_COL = { 2011: '#14b8a6', 2013: '#9aa0a6', 2017: '#4c8dff', 2021: '#a259ff' };
  const PAL = ['#9aa0a6', '#4c8dff', '#a259ff', '#14b8a6'];
  const SPAN = { '1m': 31, '6m': 183, '1y': 366, '5y': 1827, '10y': 3653 };
  const RANGE_NAME = { '1m': 'Past month', '6m': 'Past 6 months', '1y': 'Past year', '5y': 'Past 5 years', '10y': 'Past 10 years' };
  const MIN_SPAN = 14 * DAY;
  const FALL = 0.2; // From the top shows falls of 20% or more: the four deepest, and today's
  const WATCH = 0.4; // Bottom watch shows while Bitcoin's fall has gone past 40%, and counts earlier lows from there
  const LATE = 360; // days after the top: about a year. The last three bottoms all came that late
  // Claude's Dashboard host reruns a drawing on dash.draw(name); the website's stand-in for it only registers drawings
  const IN_HOST = typeof dash.setLink === 'function' || typeof dash.params === 'function';
  // every other market with a chart: its id in history, its name and ticker
  const MKTS = { sol: ['Solana', 'SOL'], tsla: ['Tesla', 'TSLA'], spcx: ['SpaceX', 'SPCX'], googl: ['Google', 'GOOGL'], amzn: ['Amazon', 'AMZN'],
    coin: ['Coinbase', 'COIN'], nvda: ['NVIDIA', 'NVDA'], ceg: ['Constellation Energy', 'CEG'], voo: ['S&P 500', 'VOO'], gold: ['Gold', 'GLD'],
    silver: ['Silver', 'SLV'], copper: ['Copper', 'CPER'] };

  // ---------------------------------------------------------------- formats
  const num = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
  const tOf = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const fDay = d3.utcFormat('%b %-d, %Y');
  const fDow = d3.utcFormat('%a, %b %-d, %Y');
  const fMon = d3.utcFormat('%b %Y');
  const money = (v) => (v == null ? '—' : v >= 1000 ? '$' + d3.format(',.0f')(v) : v >= 1 ? '$' + d3.format(',.2f')(v) : '$' + d3.format('.3~r')(v));
  const axisMoney = (v) => (v >= 1000 ? '$' + d3.format('~s')(v).replace('k', 'K') : '$' + d3.format('~g')(v));
  const bigMoney = (v) => (v >= 1e12 ? '$' + d3.format('.2f')(v / 1e12) + 'T' : v >= 1e9 ? '$' + d3.format(v >= 1e11 ? '.0f' : '.1f')(v / 1e9) + 'B'
    : v >= 1e6 ? '$' + d3.format(v >= 1e8 ? '.0f' : '.1f')(v / 1e6) + 'M' : '$' + d3.format(',.0f')(v));
  const pct = (f) => { const a = Math.abs(f * 100); return (f >= 0 ? '+' : '−') + (a >= 100 ? d3.format(',.0f')(a) : d3.format('.1f')(a)) + '%'; };
  const pct0 = (f) => (f >= 0 ? '+' : '−') + d3.format('.0f')(Math.abs(f) * 100) + '%';
  const drop = (p, dec) => (p > -0.0005 ? '0%' : '−' + d3.format(dec ? '.1f' : '.0f')(-p * 100) + '%'); // a fall from the top
  const mult = (x) => (x >= 10 ? d3.format(',.0f')(x) : x >= 2 ? d3.format('.2~r')(x) : d3.format('.2~f')(x)) + '×';
  const days = (n) => d3.format(',')(Math.round(n));
  const nowVs = (then, now) => {
    const r = now / then;
    if (Math.abs(r - 1) < 0.005) return 'About today’s price';
    if (r < 1) return 'Now ' + d3.format('.0f')((1 - r) * 100) + '% lower';
    if (r < 2) return 'Now ' + d3.format('.0f')((r - 1) * 100) + '% higher';
    return 'Now ' + mult(r) + ' this price';
  };
  const nyTime = (() => { try { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }); return (t) => f.format(new Date(t)); } catch (e) { return () => ''; } })();
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const motion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: no-preference)').matches);
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const bisectT = d3.bisector((r) => r.t).left;
  const nearest = (rows, t) => Math.max(0, Math.min(rows.length - 1, d3.bisector((r) => r.t).center(rows, t)));

  // ---------------------------------------------------------------- Bitcoin's block height, coins and next halving
  // Height at the start of each month from Jan 2009 to May 2026 (Coin Metrics' daily block counts, summed), then the
  // heights on May 23, 2026 (Coin Metrics) and Nov 2, 2026 (CoinGlass). Past the last one, the pace since the Apr 2024
  // halving: 145.1 blocks a day.
  const H_MON = [0,2548,5928,9394,12836,16219,18455,20380,21944,24103,26229,28446,32494,37498,43101,48302,53880,58820,63566,71441,77457,83002,88897,94806,100414,105575,111141,116043,121131,127870,134126,139040,143413,147570,151319,155456,160041,164785,169140,173809,178019,182433,186968,191741,196620,201315,205923,210354,214567,219011,223669,229012,233979,238956,244164,249529,255366,260993,267192,272384,278000,283472,288374,293487,298517,303556,308676,313408,318535,323273,327943,332367,336865,341396,345615,350166,354420,358885,363267,367850,372445,376914,381474,386123,391186,396053,400605,405183,409642,414262,418727,423092,427741,432288,436832,441345,446037,450949,455204,459836,464274,469126,473597,478483,482889,487744,492562,496936,501965,507020,511389,516044,520654,525371,529971,534617,539420,543839,548218,552088,556463,560988,565113,569663,574001,578722,583241,588011,592687,597322,601846,606092,610695,615432,619586,623841,628354,632546,637095,641684,646205,650736,654937,659403,663917,668552,672632,677227,681300,685723,689261,693632,698476,702956,707638,712015,716603,721262,725359,729901,734319,738794,743092,747433,752080,756453,761196,765378,769791,774517,778726,783400,787709,792321,796634,801135,805656,810082,814753,819191,823790,828312,832607,837169,841576,845986,850165,854877,859307,863570,868331,872694,877263,881697,885788,890329,894673,899301,903459,908033,912621,917153,921687,925944,930345,934546,938785,943134,947353];
  const H_PTS = H_MON.map((h, i) => [Date.UTC(2009, i, 1), h]).concat([[Date.UTC(2026, 4, 23), 950591], [Date.UTC(2026, 10, 2), 974317]]);
  const H_RATE = 145.1;
  const NEXT_HALVING = 1050000;
  const heightAt = (t) => {
    if (t <= H_PTS[0][0]) return 0;
    const z = H_PTS[H_PTS.length - 1];
    if (t >= z[0]) return z[1] + (t - z[0]) / DAY * H_RATE;
    const i = d3.bisector((p) => p[0]).right(H_PTS, t), a = H_PTS[i - 1], b = H_PTS[i];
    return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
  };
  // coins issued by a height: 50 a block for the first 210,000 blocks, then half as many for each 210,000 after
  const coinsAt = (t) => { let h = heightAt(t), s = 0, r = 50; while (h > 0) { const n = Math.min(h, 210000); s += n * r; h -= n; r /= 2; } return s; };
  const capOf = (r) => r.c * coinsAt(r.t + DAY);
  const nextHalving = () => { const now = Date.now(), left = NEXT_HALVING - heightAt(now); return { left, days: left / H_RATE, t: now + left / H_RATE * DAY }; };

  // ---------------------------------------------------------------- one chart page: Bitcoin's, or the one other markets share
  const chart = (C) => {
    const sel = '#' + C.page;
    const keep = { // the range last picked, for the next visit (this browser only)
      get: () => { try { const v = localStorage.getItem(C.keep); return v === 'all' || SPAN[v] ? v : null; } catch (e) { return null; } },
      set: (v) => { try { localStorage.setItem(C.keep, v); } catch (e) { /* storage off */ } },
    };
    const S = { range: keep.get() || '5y', dom: null, view: 'price', log: false, ev: false, fg: false, wma: false, cap: false, full: false, pin: null, id: null };
    let V = null; // what the chart last drew: scales, rows on screen, marks
    let NAV = null;
    const page = () => document.getElementById(C.page);
    const card = () => document.querySelector(sel + ' .vc-btc-card');
    const hiName = C.btc ? 'record' : 'high';

    // ---------------------------------------------------------------- data
    let memo = { k: null, out: null };
    const withChanges = (rows) => {
      let rec = rows[0];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], p = rows[i - 1];
        if (p && (r.src === 'month' || (r.t - p.t) / DAY <= 5)) r.chg = r.c / p.c - 1;
        if (r.c > rec.c) rec = r;
      }
      return rec;
    };
    // the 200-week average for each day: the last 199 weekly closes (weeks start Monday, UTC) and that day's close
    const addW200 = (rows) => {
      const wk = [], wkOf = new Array(rows.length);
      let k = -1, key = null;
      for (let i = 0; i < rows.length; i++) {
        const m = d3.utcMonday.floor(new Date(rows[i].t)).getTime();
        if (m !== key) { key = m; k++; wk.push(0); }
        wk[k] = rows[i].c; wkOf[i] = k;
      }
      const sum = [0];
      for (const c of wk) sum.push(sum[sum.length - 1] + c);
      for (let i = 0; i < rows.length; i++) { const j = wkOf[i]; if (j >= 199) rows[i].w = (sum[j] - sum[j - 199] + rows[i].c) / 200; }
    };
    const btcSeries = () => {
      const B = dash.data('btcdaily') || {}, Hd = dash.data('history') || {}, L = dash.data('btclive') || {};
      if (B.status !== 'ok' || !Array.isArray(B.data) || !B.data.length) return { wait: B.status === 'error' ? 'error' : 'loading' };
      const hist = Hd.status === 'ok' && Array.isArray(Hd.data) ? Hd.data : null;
      const live = L.status === 'ok' && Array.isArray(L.data) ? L.data : null;
      // the host hands out a fresh copy on every call, so a short signature says whether anything changed
      const sig = [B.data.length, JSON.stringify(B.data[B.data.length - 1]), hist ? hist.length : -1, hist ? JSON.stringify(hist[hist.length - 1]) : '',
        live ? JSON.stringify(live) : ''].join('|');
      if (memo.k === sig) return memo.out;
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
        else if (runs.has(d)) rows.push({ t: tOf(d), d, c: runs.get(d), src: 'run', at: tOf(d) + 13.75 * 36e5 });
      }
      // the price watch's newest price: a new last day, or a later price for a day that has only the morning run's
      let lv = null;
      for (const r of live || []) { const at = Date.parse(r && r.at), c = num(r && r.price); if (c > 0 && Number.isFinite(at) && (!lv || at > lv.at)) lv = { at, c }; }
      if (lv) {
        const d = new Date(lv.at).toISOString().slice(0, 10), z = rows[rows.length - 1];
        if (d > z.d) rows.push({ t: tOf(d), d, c: lv.c, src: 'live', at: lv.at });
        else if (d === z.d && z.src === 'run' && lv.at > z.at) rows[rows.length - 1] = { t: z.t, d, c: lv.c, src: 'live', at: lv.at };
      }
      fng.sort((a, b) => a.t - b.t);
      const rec = withChanges(rows);
      addW200(rows);
      const out = { rows, fng, rec, last: rows[rows.length - 1], first: rows[0], baseEnd };
      memo = { k: sig, out };
      return out;
    };
    const mktSeries = () => {
      const Hd = dash.data('history') || {};
      if (Hd.status !== 'ok' || !Array.isArray(Hd.data)) return { wait: Hd.status === 'error' ? 'error' : 'loading' };
      if (!S.id) return { wait: 'loading' };
      const sig = [S.id, Hd.data.length, JSON.stringify(Hd.data[Hd.data.length - 1])].join('|');
      if (memo.k === sig) return memo.out;
      const daily = [], month = [];
      for (const r of Hd.data) {
        const id = r && r.id;
        if (id !== S.id && id !== 'm:' + S.id) continue;
        const d = String(r.date || '').slice(0, 10), v = num(r.value);
        if (v == null || !(v > 0) || d.length !== 10) continue;
        (id === S.id ? daily : month).push({ t: tOf(d), d, c: v, src: id === S.id ? 'close' : 'month' });
      }
      daily.sort((a, b) => a.t - b.t); month.sort((a, b) => a.t - b.t);
      const startD = daily.length ? daily[0].t : Infinity;
      const rows = month.filter((r) => r.t < startD).concat(daily);
      let out;
      if (!rows.length) out = { wait: 'empty' };
      else { const rec = withChanges(rows); out = { rows, fng: [], rec, last: rows[rows.length - 1], first: rows[0], daily: daily.length ? daily[0] : null }; }
      memo = { k: sig, out };
      return out;
    };
    const series = () => (C.btc ? btcSeries() : mktSeries());
    let evMemo = { src: null, out: [] };
    const events = () => {
      if (!C.btc) return [];
      const E = dash.data('btcevents') || {};
      if (E.status !== 'ok' || !Array.isArray(E.data)) return [];
      if (evMemo.src !== E.data) {
        evMemo = { src: E.data, out: E.data.filter((e) => e && e.d && e.t).map((e) => Object.assign({}, e, { at: tOf(String(e.d)) })).sort((a, b) => a.at - b.at) };
      }
      return evMemo.out;
    };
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
    // each fall from a record (or, for other markets, a high in the stored prices) until the price passes it again
    let topMemo = { src: null, out: null };
    const falls = (D) => {
      if (topMemo.src === D) return topMemo.out;
      const R = D.rows, eps = [];
      let top = 0, ep = null;
      for (let i = 0; i < R.length; i++) {
        if (R[i].c >= R[top].c) { if (ep) { ep.end = i; eps.push(ep); ep = null; } top = i; continue; }
        if (!ep) ep = { top, low: i, end: null };
        if (R[i].c < R[ep.low].c) ep.low = i;
      }
      const shape = (e, now) => {
        const T = R[e.top], end = e.end == null ? R.length - 1 : e.end, pts = [];
        let low = null;
        for (let j = e.top; j <= end; j++) { const q = { n: (R[j].t - T.t) / DAY, p: R[j].c / T.c - 1, r: R[j] }; pts.push(q); if (j === e.low) low = q; }
        // the day it got back to the top: where the line crosses 0%, between the last day under and the first day over
        if (e.end != null && pts.length > 1) {
          const z = pts[pts.length - 1], q = pts[pts.length - 2];
          if (z.p > 0 && q.p < 0) pts[pts.length - 1] = { n: q.n + (0 - q.p) / (z.p - q.p) * (z.n - q.n), p: 0, r: z.r };
        }
        return { top: T, low: R[e.low], lowPt: low, depth: 1 - R[e.low].c / T.c, dLow: (R[e.low].t - T.t) / DAY, dEnd: pts[pts.length - 1].n, pts, now, back: e.end != null };
      };
      const past = eps.map((e) => shape(e, false)).filter((e) => e.depth >= FALL).sort((a, b) => b.depth - a.depth).slice(0, 4).sort((a, b) => a.top.t - b.top.t);
      const cur = ep && R[ep.low].c < R[ep.top].c * 0.999 ? shape(ep, true) : null;
      past.forEach((e, i) => {
        const y = new Date(e.top.t).getUTCFullYear(), twin = past.filter((q) => new Date(q.top.t).getUTCFullYear() === y).length > 1;
        e.name = twin ? d3.utcFormat('%b ’%y')(new Date(e.top.t)) : String(y);
        e.col = (C.btc && !twin && TOP_COL[y]) || PAL[i % PAL.length];
      });
      if (cur) { cur.name = 'Now'; cur.col = 'var(--btc)'; }
      const out = { past, cur, all: cur ? past.concat([cur]) : past };
      topMemo = { src: D, out };
      return out;
    };

    // ---------------------------------------------------------------- domains
    const fullDom = (D) => (C.btc ? [GENESIS - 40 * DAY, D.last.t + 2 * DAY] : [D.first.t - 3 * DAY, D.last.t + 2 * DAY]);
    const clampDom = (a, b, full) => {
      const span = Math.max(MIN_SPAN, Math.min(b - a, full[1] - full[0]));
      let t0 = (a + b) / 2 - span / 2;
      t0 = Math.max(full[0], Math.min(t0, full[1] - span));
      return [t0, t0 + span];
    };
    const curDom = (D) => {
      const full = fullDom(D);
      if (S.dom) return clampDom(S.dom[0], S.dom[1], full);
      if (S.range && SPAN[S.range]) return clampDom(full[1] - SPAN[S.range] * DAY, full[1], full);
      return full;
    };
    const isFull = (D, dom) => { const f = fullDom(D); return dom[0] <= f[0] + DAY && dom[1] >= f[1] - DAY; };

    // ---------------------------------------------------------------- where a finger is, in a drawing's own units
    // getBoundingClientRect gives the box on screen; when the card is turned sideways its x runs down the screen
    const turned = () => !!document.querySelector(sel + ' .vc-btc-card.btc-rot');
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
      const plot = mk('div', 'btc-plot'), fg = mk('div', 'btc-fg'), nav = mk('div', 'btc-nav'), cap = mk('div', 'btc-cap');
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
      const el = document.querySelector(sel + ' [data-draw="' + C.draw + '"]');
      if (!el || !el.isConnected) return;
      const root = skeleton(el);
      const D = series();
      const plot = root.querySelector('.btc-plot');
      if (!D.rows) {
        V = null;
        const msg = D.wait === 'error' ? 'The price history did not load. Try again in a minute.' : D.wait === 'empty' ? 'No stored prices for this market yet.'
          : C.btc ? 'Loading Bitcoin’s history…' : 'Loading prices…';
        plot.replaceChildren(mk('div', 'btc-wait', msg));
        root.querySelector('.btc-read').hidden = true;
        root.querySelector('.btc-nav').hidden = true;
        root.querySelector('.btc-cap').replaceChildren();
        return;
      }
      root.querySelector('.btc-read').hidden = false;
      plot.querySelectorAll(':scope > .btc-wait').forEach((n) => n.remove());
      const W = el.clientWidth;
      if (W < 120) return; // hidden: it draws once it has a width
      const small = W < 560;
      const view = C.btc || S.view !== 'cyc' ? S.view : 'price';
      // show or hide the panels first, so the plot gets the room that is left
      root.querySelector('.btc-fg').hidden = !(C.btc && S.fg && view === 'price');
      root.querySelector('.btc-nav').hidden = view !== 'price';
      const H = S.full ? Math.max(140, Math.floor(plot.clientHeight)) : small ? Math.round(Math.max(290, Math.min(380, W * 0.9))) : 430;
      const wide = !small || S.full; // room for the prices in a margin right of the plot
      const m = { t: 10, r: view !== 'price' ? 16 : wide ? 58 : 16, b: 24, l: 16 };
      if (view === 'cyc') drawCycles(root, D, W, H, m, small);
      else if (view === 'top') drawTop(root, D, W, H, m, small);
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
      // Dec 15, 2026, the owner's call: the same orange line on every range. Up to a year, a faint band behind it shows
      // each day's high and low (only Bitcoin has them), in place of the daily and weekly candles it had before.
      const mode = C.btc && spanDays <= 400 ? 'band' : 'line';
      const i0 = Math.max(0, bisectT(D.rows, dom[0] - DAY) - 1), i1 = Math.min(D.rows.length, bisectT(D.rows, dom[1] + DAY) + 1);
      const vis = D.rows.slice(i0, i1);
      const bars = [], hl = mode === 'band' ? vis.filter((r) => r.h > 0 && r.l > 0) : [];
      const wma = C.btc && S.wma ? vis.filter((r) => r.w != null) : [];
      let lo = Infinity, hi = -Infinity;
      for (const r of vis) if (r.t + DAY >= dom[0] && r.t <= dom[1]) { lo = Math.min(lo, r.c); hi = Math.max(hi, r.c); }
      for (const r of hl) if (r.t + DAY >= dom[0] && r.t <= dom[1]) { lo = Math.min(lo, r.l); hi = Math.max(hi, r.h); }
      for (const r of wma) if (r.t + DAY >= dom[0] && r.t <= dom[1]) { lo = Math.min(lo, r.w); hi = Math.max(hi, r.w); }
      if (!(lo < Infinity)) { lo = D.last.c * 0.9; hi = D.last.c * 1.1; }
      const plotTop = m.t, plotBot = H - m.b;
      let y;
      if (!S.log) { const pad = (hi - lo) * 0.07 || hi * 0.05; y = d3.scaleLinear().domain([Math.max(0, lo - pad), hi + pad]).range([plotBot, plotTop]); }
      else { const pad = Math.max(0.015, (Math.log(hi) - Math.log(lo)) * 0.06); y = d3.scaleLog().domain([lo * Math.exp(-pad), hi * Math.exp(pad)]).range([plotBot, plotTop]); }
      const maxN = Math.max(3, Math.floor((plotBot - plotTop) / 38));
      const yt = !S.log ? y.ticks(Math.min(6, maxN)) : logTicks(y.domain()[0], y.domain()[1], maxN);
      const what = mode === 'band' ? 'daily closes, with each day’s high and low shaded' : C.btc ? 'daily closes' : 'closes';
      const svg = svgIn(root.querySelector('.btc-plot'), W, H, (C.btc ? 'Bitcoin' : (MKTS[S.id] || [''])[0]) + ' price, ' + what + ', '
        + fDay(new Date(Math.max(dom[0], C.btc ? MARKET : D.first.t))) + ' to ' + fDay(new Date(Math.min(dom[1], D.last.t))) + (S.log ? ', log scale' : ''));
      const X = (t) => x(t + DAY / 2);
      const clipId = 'vc-clip-' + C.page;
      svg.append('defs').append('clipPath').attr('id', clipId).append('rect').attr('x', m.l).attr('y', plotTop - 12).attr('width', plotW).attr('height', plotBot - plotTop + 12);
      const clip = (g) => g.attr('clip-path', 'url(#' + clipId + ')');

      // before the first market price
      if (C.btc && dom[0] < MARKET) {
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

      // the 200-week average, under the price
      if (wma.length > 1) {
        const g = svg.append('g').attr('class', 'btc-wma').call(clip);
        g.append('path').attr('d', d3.line().x((r) => X(r.t)).y((r) => y(r.w))(wma));
      }
      // price
      const line = d3.line().x((r) => X(r.t)).y((r) => y(r.c));
      const lineRows = vis.filter((r) => r.c > 0);
      const pg = svg.append('g').call(clip);
      if (mode === 'band') { // each day's high-to-low range, faint, behind the line
        pg.append('path').attr('class', 'btc-band')
          .attr('d', d3.area().defined((r) => r.h > 0 && r.l > 0).x((r) => X(r.t)).y0((r) => y(r.l)).y1((r) => y(r.h))(vis))
          .attr('fill', 'var(--btc)').attr('fill-opacity', 0.2);
      }
      {
        const id = 'btcfill' + Math.random().toString(36).slice(2, 7);
        const gr = svg.append('defs').append('linearGradient').attr('id', id).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
        gr.append('stop').attr('offset', '0%').attr('stop-color', 'var(--btc)').attr('stop-opacity', mode === 'band' ? 0.07 : 0.16);
        gr.append('stop').attr('offset', '100%').attr('stop-color', 'var(--btc)').attr('stop-opacity', 0);
        pg.append('path').attr('d', d3.area().x((r) => X(r.t)).y0(plotBot).y1((r) => y(r.c))(lineRows)).attr('fill', 'url(#' + id + ')');
        pg.append('path').attr('d', line(lineRows)).attr('fill', 'none').attr('stroke', 'var(--btc)').attr('stroke-width', small ? 1.6 : 1.8).attr('stroke-linejoin', 'round');
      }
      // events
      const marks = [];
      if (C.btc && S.ev) {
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
      // the record close (another market: its highest stored close), from its day to today, so a fall from it shows at a glance
      if (D.rec.t <= dom[1]) {
        const ry = y(D.rec.c);
        if (ry >= plotTop - 1 && ry <= plotBot) {
          const x0 = Math.max(m.l, X(D.rec.t)), down = (1 - D.last.c / D.rec.c) * 100;
          const g = svg.append('g').attr('class', 'btc-rec');
          g.append('line').attr('x1', x0).attr('x2', W - m.r).attr('y1', Math.round(ry) + 0.5).attr('y2', Math.round(ry) + 0.5);
          const lab = (C.btc ? 'Record ' : 'High ') + money(D.rec.c) + (down >= 1 ? ' · now −' + d3.format('.0f')(down) + '%' : '');
          const left = x0 > m.l + plotW * 0.55, under = ry - plotTop < 16;
          g.append('text').attr('x', left ? x0 - 6 : x0 + 6).attr('y', under ? ry + 15 : ry - 6).attr('text-anchor', left ? 'end' : 'start').text(lab);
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
      const how = coarse() ? 'Touch for a day’s price; two fingers measure between two days.' : 'Point for a day’s price; drag to measure between two days.';
      const W1 = mode === 'band' ? 'Daily closes; the shading shows each day’s high and low'
        : C.btc ? 'Daily closes' : D.daily && dom[0] < D.daily.t ? 'Month-end closes to Sep 2023, then daily' : 'Daily closes';
      const capText = W1 + (S.log ? ', log scale' : '') + '. ' + how
        + (D.last.src === 'run' ? ' Last point: latest run price.' : D.last.src === 'live' ? ' Last point: the price watch’s latest price.' : '');
      const capEl = root.querySelector('.btc-cap');
      if (wma.length > 1) { // the key for the extra line
        const keys = mk('div', 'keys'), k = mk('span', 'key line'), i = mk('i');
        i.style.background = 'var(--btc-wma)'; k.append(i, '200-week avg'); keys.append(k);
        capEl.replaceChildren(keys, capText);
      } else capEl.textContent = capText;
      bindPointers(svg);
    };

    const drawCycles = (root, D, W, H, m, small) => {
      const cyc = cycles(D);
      const cur = cyc.find((c) => c.now);
      const nh = nextHalving(), nN = (nh.t - tOf(HALVINGS[HALVINGS.length - 1])) / DAY;
      const maxN = Math.max(1460, cur ? cur.pts[cur.pts.length - 1].n + 40 : 0, nN + 30);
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
      // the next halving, where this cycle will end
      const nx = x(nN);
      if (nx > m.l + 40 && nx < W - m.r) {
        const g = svg.append('g').attr('class', 'btc-next');
        g.append('line').attr('x1', nx).attr('x2', nx).attr('y1', plotTop).attr('y2', plotBot);
        g.append('text').attr('x', nx - 4).attr('y', plotTop + 10).attr('text-anchor', 'end').text('Next halving');
      }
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
      root.querySelector('.btc-cap').textContent = 'Each line is the price after a halving, as a multiple of the halving-day close (1× is the dashed line). '
        + 'The next halving, at block 1,050,000, is about ' + days(nh.days) + ' days away, around ' + fMon(new Date(nh.t)) + '.';
      bindPointers(svg);
    };

    // From the top: each fall from a record, by days since the top, today's in bold
    const drawTop = (root, D, W, H, m, small) => {
      const F = falls(D), list = F.all;
      const plotTop = m.t, plotBot = H - m.b;
      const svg = svgIn(root.querySelector('.btc-plot'), W, H, 'Each fall of 20% or more from a ' + hiName + ', by days since the top');
      const capEl = root.querySelector('.btc-cap');
      const since = C.btc ? '' : ' since ' + fMon(new Date(D.first.t));
      if (!list.length) {
        svg.append('text').attr('class', 'btc-none').attr('x', W / 2).attr('y', H / 2).attr('text-anchor', 'middle').text('No fall of 20% or more' + since);
        V = { kind: 'top', svg, F, none: true, x: d3.scaleLinear(), y: d3.scaleLinear(), cross: svg.append('g'), W, H, m, plotTop, plotBot, D, maxN: 1 };
        capEl.textContent = 'From the top lines up each fall of 20% or more from a ' + hiName + '.';
        bindPointers(svg);
        return;
      }
      const maxEnd = d3.max(F.past, (e) => e.dEnd) || 0;
      const maxN = Math.max(F.cur ? F.cur.dEnd + 45 : 0, Math.min(1400, maxEnd + 15), 90);
      const x = d3.scaleLinear().domain([0, maxN]).range([m.l, W - m.r - (small ? 6 : 12)]);
      const lo = d3.min(list, (e) => -e.depth);
      const y = d3.scaleLinear().domain([Math.max(-1, lo * 1.05 - 0.02), 0.05]).range([plotBot, plotTop + 4]);
      const yt = y.ticks(5).filter((v) => v < 0);
      const g0 = svg.append('g').attr('class', 'btc-top');
      g0.append('g').attr('class', 'btc-grid').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r)
        .attr('y1', (v) => Math.round(y(v)) + 0.5).attr('y2', (v) => Math.round(y(v)) + 0.5);
      g0.append('line').attr('class', 'zero').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0));
      const yrs = [0, 365, 730, 1095, 1460].filter((n) => n <= maxN);
      const lab = (n) => (n === 0 ? 'Top' : maxN < 500 ? Math.round(n / 30.4) + ' mo' : n / 365 + (small ? 'y' : n === 365 ? ' year' : ' years'));
      const xticks = maxN < 500 ? [0, 91, 183, 274, 365, 456].filter((n) => n <= maxN) : yrs;
      g0.append('g').attr('class', 'btc-xlab').selectAll('text').data(xticks).join('text').attr('x', (n) => x(n)).attr('y', H - 6)
        .attr('text-anchor', (n) => (n === 0 ? 'start' : 'middle')).text(lab);
      const line = d3.line().x((p) => x(p.n)).y((p) => y(p.p)).curve(d3.curveMonotoneX);
      const clipId = 'vc-topclip-' + C.page;
      svg.append('defs').append('clipPath').attr('id', clipId).append('rect').attr('x', m.l).attr('y', plotTop - 2).attr('width', W - m.l - m.r).attr('height', plotBot - plotTop + 4);
      const lines = g0.append('g').attr('clip-path', 'url(#' + clipId + ')');
      // drawn from one close every few days (about 6 px apart), keeping the top, the bottom and the last point, so the lines read calmly
      const step = Math.max(7, Math.ceil(maxN / (W - m.l - m.r) * 6));
      const calm = (e) => e.pts.filter((q, i) => { const nx = e.pts[i + 1]; return i === 0 || q === e.lowPt || !nx || q.r.src === 'month' || Math.floor(nx.n / step) !== Math.floor(q.n / step); });
      for (const e of list) {
        lines.append('path').attr('d', line(calm(e).filter((p) => p.n <= maxN + 30))).attr('fill', 'none').attr('stroke', e.col)
          .attr('stroke-width', e.now ? 2.6 : 1.25).attr('stroke-opacity', e.now ? 1 : 0.62).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
      }
      // where each past fall bottomed, and where today's stands
      g0.append('g').selectAll('circle').data(F.past.filter((e) => e.dLow <= maxN)).join('circle')
        .attr('cx', (e) => x(e.dLow)).attr('cy', (e) => y(-e.depth)).attr('r', 3.2).attr('fill', (e) => e.col).attr('stroke', 'var(--color-panel)').attr('stroke-width', 1.5);
      if (F.cur) {
        const z = F.cur.pts[F.cur.pts.length - 1];
        g0.append('circle').attr('cx', x(z.n)).attr('cy', y(z.p)).attr('r', 4.2).attr('fill', F.cur.col).attr('stroke', 'var(--color-panel)').attr('stroke-width', 2);
      }
      g0.append('g').attr('class', 'btc-ylab').selectAll('text').data(yt).join('text').attr('x', m.l + 2).attr('y', (v) => y(v) - 4).text((v) => drop(v));
      g0.append('text').attr('class', 'btc-zlab').attr('x', W - m.r).attr('y', y(0) - 5).attr('text-anchor', 'end').text(C.btc ? 'Record' : 'High');
      const cross = svg.append('g').attr('class', 'btc-cross').style('display', 'none');
      cross.append('line').attr('y1', plotTop).attr('y2', plotBot);
      V = { kind: 'top', svg, x, y, F, cross, W, H, m, plotTop, plotBot, D, maxN };
      // the key: one dot and name for each line
      const keys = mk('div', 'keys');
      for (const e of list) { const k = mk('span', 'key'); const i = mk('i'); i.style.background = e.col; k.append(i, e.now ? 'Now' : e.name); keys.append(k); }
      capEl.replaceChildren(keys, (C.btc ? 'The four deepest falls from a record close since 2010, and today’s. '
        : 'The deepest falls of 20% or more from a high in the stored prices' + since + (D.daily && D.first.t < D.daily.t ? ' (month-end closes before Oct 2023)' : '') + ', and today’s. ')
        + 'Each line ends when the price made a new ' + hiName + '.');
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
    const drawNav = (root, D, W, m) => {
      const box = root.querySelector('.btc-nav');
      if (box.hidden || !V || V.kind !== 'price') return;
      const H = 46, full = fullDom(D);
      if (!NAV || NAV.W !== W || NAV.D !== D || NAV.log !== S.log || NAV.m.l !== m.l || NAV.m.r !== m.r || !NAV.svg.node().isConnected) {
        const x = d3.scaleUtc().domain(full).range([m.l, W - m.r]);
        const thin = D.rows.length > 1500 ? D.rows.filter((r, i) => i % 3 === 0 || i === D.rows.length - 1) : D.rows;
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
    const readEls = () => { const r = document.querySelector(sel + ' .btc-read'); return r ? [r.querySelector('.a'), r.querySelector('.b'), r.querySelector('.c')] : null; };
    const setB = (b, v, k, cls) => { b.replaceChildren(mk('span', 'v', v)); if (k) b.append(mk('span', 'k ' + (cls || ''), k)); };
    const fngOn = (D, t) => { if (!D.fng.length) return null; const i = d3.bisector((p) => p.t).center(D.fng, t); const p = D.fng[i]; return p && Math.abs(p.t - t) <= 1.5 * DAY ? p : null; };
    const fngWord = (v) => (v <= 25 ? 'extreme fear' : v <= 45 ? 'fear' : v < 55 ? 'neutral' : v < 75 ? 'greed' : 'extreme greed');
    // what the options that are on add for a day, in front of the rest
    const extras = (D, r) => {
      const out = [];
      if (!C.btc || !r) return out;
      if (S.fg) { const f = fngOn(D, r.t); if (f) out.push('Fear & Greed ' + Math.round(f.v) + ' (' + fngWord(f.v) + ')'); }
      if (S.wma && r.w) out.push(d3.format('.2f')(r.c / r.w) + '× the 200-week avg (' + money(r.w) + ')');
      if (S.cap) out.push('Market cap ' + bigMoney(capOf(r)));
      return out;
    };
    const lastLabel = (L) => (L.src === 'live' ? 'Latest price · ' + fDay(new Date(L.t)) + (nyTime(L.at) ? ', ' + nyTime(L.at) + ' New York time' : '')
      : L.src === 'run' ? 'Latest run price · ' + fDay(new Date(L.t)) : 'Close · ' + fDay(new Date(L.t)));
    const pastBottoms = (F, D) => (F.past.length ? 'Past bottoms: ' + F.past.map((e) => e.name + ' ' + drop(-e.depth) + ' on day ' + days(e.dLow)).join(' · ')
      : 'No other fall of 20% or more' + (C.btc ? '' : ' since ' + fMon(new Date(D.first.t))) + '.');

    const readIdle = () => {
      const els = readEls();
      if (!els || !V) return;
      const [a, b, c] = els;
      if (S.pin != null && V.kind === 'price') { const mkr = V.marks.find((q) => q.e.at === S.pin); if (mkr) { readAt(mkr.x, mkr); return; } }
      if (V.kind === 'cyc') {
        const nh = nextHalving();
        a.textContent = 'Next halving in about ' + days(nh.days) + ' days, around ' + fMon(new Date(nh.t));
        if (V.cur) {
          const p = V.cur.pts[V.cur.pts.length - 1];
          setB(b, mult(p.m), 'day ' + days(p.n) + ' since the ' + fMon(new Date(tOf(V.cur.d))) + ' halving');
          c.textContent = 'Same day in past cycles: ' + V.cyc.filter((q) => !q.now).map((q) => { const z = q.pts.find((s) => s.n >= p.n); return q.year + ' ' + (z ? mult(z.m) : '—'); }).join(' · ');
        }
        return;
      }
      if (V.kind === 'top') {
        const F = V.F, D = V.D;
        if (F.cur) {
          const z = F.cur.pts[F.cur.pts.length - 1];
          a.textContent = (C.btc ? 'Below the record of ' : 'Below the high of ') + money(F.cur.top.c) + ' (' + fDay(new Date(F.cur.top.t)) + ')';
          setB(b, drop(z.p, true), 'day ' + days(z.n) + ' · lowest so far ' + drop(-F.cur.depth) + ' on day ' + days(F.cur.dLow), 'btc-muted');
          b.querySelector('.v').classList.add('btc-down');
        } else {
          a.textContent = C.btc ? 'From the top' : 'From the high';
          setB(b, C.btc ? 'At a record' : 'At its high', fDay(new Date(D.last.t)));
        }
        c.textContent = pastBottoms(F, D);
        return;
      }
      const D = V.D, L = D.last, dom = V.dom;
      a.textContent = lastLabel(L);
      setB(b, money(L.c), L.chg != null ? pct(L.chg) + (L.src === 'run' || L.src === 'live' ? ' today' : L.src === 'month' ? ' that month' : ' that day') : null, L.chg >= 0 ? 'btc-up' : 'btc-down');
      const inView = D.rows.filter((r) => r.t + DAY >= dom[0] && r.t <= dom[1]);
      const parts = extras(D, L);
      if (inView.length > 1) {
        const f = inView[0], z = inView[inView.length - 1];
        if (isFull(D, dom)) parts.push((z.c >= f.c ? 'Up ' : 'Down ') + (z.c >= f.c * 2 ? mult(z.c / f.c) : pct(z.c / f.c - 1).replace(/^[+−]/, '')) + ' since ' + fMon(new Date(f.t)));
        else parts.push((S.range && RANGE_NAME[S.range] ? RANGE_NAME[S.range] : fDay(new Date(f.t)) + ' – ' + fDay(new Date(z.t))) + ' ' + pct(z.c / f.c - 1));
      }
      parts.push(L === D.rec ? (C.btc ? 'a record close' : 'its highest close') : d3.format('.0f')((1 - L.c / D.rec.c) * 100) + '% under the ' + hiName);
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
        a.textContent = 'Day ' + days(n) + ' after a halving (' + (n / 365).toFixed(1) + ' years)';
        const now = parts.find((z) => z.q.now);
        if (now) setB(b, mult(now.p.m), 'this cycle · ' + fDay(new Date(now.p.r.t)));
        else if (parts.length) { const z = parts[parts.length - 1]; setB(b, mult(z.p.m), z.q.year + ' cycle · ' + fDay(new Date(z.p.r.t))); }
        else b.replaceChildren(mk('span', 'v', '—'));
        c.replaceChildren(...parts.filter((z) => !z.q.now).flatMap((z, i) => [i ? ' · ' : '', mk('b', null, String(z.q.year)), ' ' + mult(z.p.m) + ' (' + money(z.p.r.c) + ')']));
        return;
      }
      if (V.kind === 'top') {
        if (V.none) return;
        const n = Math.max(0, Math.min(V.maxN, Math.round(V.x.invert(px))));
        V.cross.style('display', null).attr('transform', 'translate(' + V.x(n) + ',0)');
        V.cross.selectAll('circle').remove();
        const at = (e) => {
          if (n > e.dEnd + 0.5) return null;
          const p = e.pts[Math.max(0, Math.min(e.pts.length - 1, d3.bisector((q) => q.n).center(e.pts, n)))];
          return p && Math.abs(p.n - n) <= (p.r.src === 'month' ? 20 : 4) ? p : null;
        };
        const seen = V.F.all.map((e) => ({ e, p: at(e) }));
        seen.forEach((s) => { if (s.p) V.cross.append('circle').attr('r', s.e.now ? 4 : 3.2).attr('cx', 0).attr('cy', V.y(s.p.p)).attr('fill', s.e.col); });
        a.textContent = 'Day ' + days(n) + ' after each top' + (n >= 365 ? ' (' + (n / 365).toFixed(1) + ' years)' : '');
        const lead = seen.find((s) => s.e.now && s.p) || seen.slice().reverse().find((s) => s.p);
        if (lead) { setB(b, drop(lead.p.p, true), (lead.e.now ? 'now' : lead.e.name) + ' · ' + fDay(new Date(lead.p.r.t)), 'btc-muted'); b.querySelector('.v').classList.add('btc-down'); }
        else b.replaceChildren(mk('span', 'v', '—'));
        c.replaceChildren(...seen.filter((s) => s !== lead).flatMap((s, i) => [i ? ' · ' : '', mk('b', null, s.e.now ? 'Now' : s.e.name), ' ' + (s.p ? drop(s.p.p) : s.e.back && n > s.e.dEnd ? 'back at the top' : '—')]));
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
      const ex = extras(D, row), pre = ex.length ? ex.join(' · ') + ' · ' : '';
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
        c.textContent = pre + 'Open ' + money(week.o) + ' · High ' + money(week.h) + ' · Low ' + money(week.l);
        return;
      }
      a.textContent = row.src === 'month' ? 'Month-end close · ' + fMon(new Date(row.t)) : row.src === 'live' ? lastLabel(row) : fDow(new Date(row.t)) + (row.src === 'run' ? ' · run price' : '');
      setB(b, money(row.c), row.chg != null ? pct(row.chg) + (row.src === 'month' ? ' that month' : row.src === 'live' ? ' today' : ' that day') : null, row.chg >= 0 ? 'btc-up' : 'btc-down');
      if (mark) c.replaceChildren(mk('b', null, mark.e.t), ' · ' + (mark.e.x || ''));
      else if (V.mode === 'band' && row.h > 0 && row.l > 0) c.textContent = pre + 'High ' + money(row.h) + ' · Low ' + money(row.l) + (row.o != null ? ' · Open ' + money(row.o) : '');
      else c.textContent = pre + (row === D.last ? (row.src === 'run' ? 'The latest run price' : row.src === 'live' ? 'The price watch’s latest price' : 'The latest close') : nowVs(row.c, D.last.c));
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
      a.textContent = fDay(new Date(A.t)) + ' → ' + fDay(new Date(B.t)) + ' · ' + days((B.t - A.t) / DAY) + ' days';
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

    // ---------------------------------------------------------------- the event list drawing (Bitcoin)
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
    // ---------------------------------------------------------------- Bottom watch (Bitcoin): this slump next to the same falls
    // every closing low 40% or more under the top: its day in the slump, how many days it stood, and whether it was the last
    const lowsOf = (e) => {
      const out = [];
      let lo = null;
      for (const q of e.pts) {
        if (lo && q.p >= lo.p) continue;
        if (lo && lo.p <= -WATCH) out.push({ n: lo.n, stood: q.n - lo.n, last: false });
        lo = q;
      }
      if (lo && lo.p <= -WATCH) out.push({ n: lo.n, stood: e.pts[e.pts.length - 1].n - lo.n, last: true });
      return out;
    };
    const drawWatch = (el) => {
      const D = series(), box = el.closest('.vc-btc-watch');
      if (!D.rows) { el.replaceChildren(mk('p', 'vc-why', D.wait === 'error' ? 'The price data didn’t load.' : 'Loading prices…')); return; }
      const F = falls(D), e = F.cur, on = !!e && e.depth >= WATCH;
      if (box) box.classList.toggle('vc-off', !on); // a class, not hidden: Claude's viewer never runs a drawing inside something hidden
      if (!on) { el.replaceChildren(); return; }
      const age = Math.round((D.last.t - e.low.t) / DAY), bold = (t) => mk('b', '', t), when = d3.utcFormat(age > 300 ? '%b %-d, %Y' : '%b %-d')(new Date(e.low.t));
      const lead = mk('p', 'vc-why');
      lead.append('Day ', bold(days((D.last.t - e.top.t) / DAY)), ' since the top. The low so far is ', bold(money(e.low.c)));
      if (age) lead.append(', on ' + when + ', ', bold(days(age)), age === 1 ? ' day ago.' : ' days ago.'); else lead.append(', set today.');
      const table = mk('table'), head = mk('tr'), body = mk('tbody'), thead = mk('thead');
      ['Top', 'Fall', 'Days to low', 'vs 200-wk avg'].forEach((t, i) => head.append(mk('th', i ? 'r' : '', t)));
      F.past.concat([e]).forEach((f) => {
        const tr = mk('tr', f.now ? 'now' : ''), name = mk('td'), dot = mk('i');
        dot.style.background = f.col;
        name.append(dot, f.name);
        tr.append(name, mk('td', 'r', drop(-f.depth)), mk('td', 'r', days(f.dLow)), mk('td', 'r', f.low.w ? (f.low.c / f.low.w > 0.995 && f.low.c / f.low.w < 1.005 ? '0%' : pct0(f.low.c / f.low.w - 1)) : '—'));
        body.append(tr);
      });
      thead.append(head); table.append(thead, body);
      const wrap = mk('div', 'vc-tablewrap'); wrap.append(table);
      // how earlier lows that stood this long turned out: all of them, then the ones set about a year or more after the top
      const mine = lowsOf(e).filter((q) => !q.last), old = F.past.flatMap(lowsOf).concat(mine).filter((q) => q.stood >= age);
      const won = old.filter((q) => q.last).length, late = old.filter((q) => q.n >= LATE), lateWon = late.filter((q) => q.last).length, stood = ' that stood ' + days(age) + ' days';
      let say = '';
      if (age < 7) say = 'This low is ' + (age ? days(age) + (age === 1 ? ' day' : ' days') + ' old' : 'new') + ', too soon to judge.';
      else if (old.length && won === old.length) say = won === 1 ? 'The one earlier low' + stood + ' was the bottom.' : 'All ' + won + ' earlier lows' + stood + ' were the bottom.';
      else if (old.length) {
        say = 'Of ' + old.length + ' earlier lows' + stood + ', ' + won + (won === 1 ? ' was' : ' were') + ' the bottom.';
        if (e.dLow >= LATE && late.length) say += ' Of the ' + late.length + ' that came about a year or more after the top, ' + (lateWon === late.length && lateWon > 1 ? 'all ' : '') + lateWon + (lateWon === 1 ? ' was.' : ' were.');
      }
      el.replaceChildren(lead, wrap, ...(say ? [mk('p', 'vc-verdict', say)] : []));
    };
    // the market's name over its chart
    const drawTitle = (el) => {
      const n = MKTS[S.id];
      if (!n) { el.textContent = '—'; return; }
      el.replaceChildren(n[0], mk('span', 'tk', n[1]));
    };

    // ---------------------------------------------------------------- buttons, full screen and the page itself
    const syncButtons = () => {
      const pg = page();
      if (!pg) return;
      const price = S.view === 'price';
      pg.querySelectorAll('[data-btc-range]').forEach((b) => b.setAttribute('aria-pressed', String(!S.dom && S.range === b.dataset.btcRange)));
      pg.querySelectorAll('[data-btc-view]').forEach((b) => b.setAttribute('aria-pressed', String(S.view === b.dataset.btcView)));
      pg.querySelectorAll('[data-btc-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(!!S[b.dataset.btcToggle])));
      // the time range and the options only work on the price view: the other views hide them
      pg.querySelectorAll('.vc-btc-ranges, .vc-btc-tools').forEach((g) => { g.hidden = !price; });
      pg.querySelectorAll('[data-btc-full]').forEach((b) => {
        b.setAttribute('aria-pressed', String(S.full));
        b.setAttribute('aria-label', S.full ? 'Close full screen' : 'Full screen');
      });
      if (C.list) { const list = pg.querySelector('[data-draw="' + C.list + '"]'); if (list) list.hidden = !(S.ev && price); }
    };

    const names = () => [C.draw].concat(C.list ? [C.list] : [], C.watch ? [C.watch] : [], C.title ? [C.title] : []);
    const drawAll = () => {
      const pg = page();
      if (!pg || pg.hidden) return;
      if (C.title) pg.querySelectorAll('[data-draw="' + C.title + '"]').forEach(drawTitle);
      drawChart();
      if (C.list) { const list = pg.querySelector('[data-draw="' + C.list + '"]'); if (list && !list.hidden) drawEvList(list); }
      if (C.watch) pg.querySelectorAll('[data-draw="' + C.watch + '"]').forEach(drawWatch);
    };
    const redraw = () => {
      if (!IN_HOST) { drawAll(); return; }
      names().forEach((n) => { try { dash.draw(n); } catch (e) { /* a host without reruns */ } });
    };

    const bleed = () => { // on a phone the chart card runs from edge to edge of the screen
      const pg = page(), c = card();
      if (!pg || pg.hidden || !c || S.full) return;
      const vw = document.documentElement.clientWidth, r = pg.getBoundingClientRect(), on = vw < 600;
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

    const click = (b) => {
      if (b.hasAttribute('data-btc-full')) { setFull(!S.full); return; }
      if (b.dataset.btcRange) { S.range = b.dataset.btcRange; S.dom = null; S.pin = null; keep.set(S.range); }
      else if (b.dataset.btcView) { if (S.view === b.dataset.btcView) return; S.view = b.dataset.btcView; S.pin = null; }
      else if (b.dataset.btcToggle) { const k = b.dataset.btcToggle; S[k] = !S[k]; S.pin = null; }
      else if (b.dataset.btcEv) {
        const D = series();
        if (!D.rows) return;
        const t = tOf(b.dataset.btcEv), e = events().find((q) => q.d === b.dataset.btcEv);
        const half = e && e.kind === 'era' ? 330 * DAY : 120 * DAY;
        S.dom = clampDom(t - half, t + half, fullDom(D)); S.range = null; S.view = 'price'; S.ev = true; S.pin = t;
        const c = card();
        if (c && c.scrollIntoView) c.scrollIntoView({ block: 'start', behavior: motion() ? 'smooth' : 'auto' });
      }
      syncButtons();
      redraw();
    };
    const show = () => {
      const pg = page();
      if (!pg) return;
      const was = pg.hidden;
      pg.hidden = false;
      if (typeof dash.setLink === 'function') { try { dash.setLink(C.btc ? 'bitcoin' : 'chart-' + S.id); } catch (e) { /* the host may not keep links */ } }
      if (was) window.scrollTo(0, 0);
      syncButtons(); bleed();
      if (!IN_HOST || !was) requestAnimationFrame(() => (IN_HOST ? redraw() : drawAll()));
    };
    const hide = () => {
      const pg = page();
      if (!pg || pg.hidden) return;
      if (S.full) setFull(false);
      pg.hidden = true;
    };
    const setId = (id) => {
      if (S.id === id) return;
      S.id = id; S.dom = null; S.pin = null; S.view = 'price'; NAV = null; V = null; topMemo = { src: null, out: null };
    };

    if (C.btc) {
      dash.draw(C.draw, () => drawChart());
      dash.draw(C.list, (el) => { if (!el.hidden) drawEvList(el); });
      dash.draw(C.watch, (el) => drawWatch(el));
    } else {
      dash.draw(C.draw, () => drawChart());
      dash.draw(C.title, (el) => drawTitle(el));
    }
    return {
      owns: (el) => !!(el.closest && el.closest(sel)), click, show, hide, setId, syncButtons,
      esc: () => { if (S.full) setFull(false); }, resize: () => { bleed(); turn(); }, visible: () => { const pg = page(); return !!pg && !pg.hidden; },
    };
  };

  const BTC = chart({ page: 'bitcoin', draw: 'btcchart', list: 'btcevlist', watch: 'btcwatch', btc: true, keep: 'vc-btc-range' });
  const MKT = chart({ page: 'market', draw: 'mktchart', title: 'mkttitle', btc: false, keep: 'vc-mkt-range' });
  const ALL = [BTC, MKT];

  // ---------------------------------------------------------------- one listener each for the whole page
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-btc-range], [data-btc-view], [data-btc-toggle], [data-btc-ev], [data-btc-full]');
    if (!b) return;
    const one = ALL.find((c) => c.owns(b));
    if (one) one.click(b);
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') ALL.forEach((c) => c.esc()); });
  window.addEventListener('resize', () => ALL.forEach((c) => { if (c.visible()) c.resize(); }));

  // #bitcoin opens Bitcoin's page, #chart-<id> another market's, anything else the home page
  let homeY = 0;
  const route = () => {
    const home = document.getElementById('vc-home');
    if (!home) return;
    const h = location.hash, mm = /^#chart-([a-z0-9]+)$/.exec(h);
    const want = h === '#bitcoin' ? BTC : mm && MKTS[mm[1]] ? MKT : null;
    const wasHome = !home.hidden;
    if (want && wasHome) homeY = window.scrollY || 0;
    ALL.forEach((c) => { if (c !== want) c.hide(); });
    if (want === MKT) MKT.setId(mm[1]);
    home.hidden = !!want;
    if (want) want.show();
    else if (!wasHome) {
      if (typeof dash.setLink === 'function') { try { dash.setLink('top'); } catch (e) { /* the host may not keep links */ } }
      requestAnimationFrame(() => window.scrollTo(0, homeY));
    }
  };
  window.addEventListener('hashchange', route);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { route(); ALL.forEach((c) => c.syncButtons()); });
  else { route(); ALL.forEach((c) => c.syncButtons()); }
})();
