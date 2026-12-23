/* VIBE CHECK page script (files/vc.js), built by gen_page.py --js. */
// The host copies a whole dataset on every dash.data() call, and this page reads the
// same datasets hundreds of times per draw. Read each one once per pass instead.
const vcDataCache = new Map(); let vcDataQueued = false;
const vcDataClear = () => { vcDataCache.clear(); vcDataQueued = false; };
const vcData = (id) => {
  if (!vcDataCache.has(id)) { vcDataCache.set(id, dash.data(id)); if (!vcDataQueued) { vcDataQueued = true; queueMicrotask(vcDataClear); } }
  return vcDataCache.get(id);
};
dash.onData(vcDataClear);
const VC_BANDS = [[20, 'Very low', '--vc-vlow'], [40, 'Low', '--vc-low'], [60, 'Normal', '--vc-norm'], [80, 'High', '--vc-high'], [Infinity, 'Very high', '--vc-vhigh']];
const VC_ICONS = {"btc": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.6 7.6h3.3a2 2 0 0 1 0 4H9.6zM9.6 11.6h3.8a2.05 2.05 0 0 1 0 4.1H9.6zM9.6 7.6v8.1M10.9 6.2v1.4M12.9 6.2v1.4M10.9 15.7v1.4M12.9 15.7v1.4\"/>", "sol": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"4.6\"/><circle cx=\"12\" cy=\"12\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"/>", "fng": "<path d=\"M4 15.5a8 8 0 0 1 16 0\"/><path d=\"M12 15.5l3.6-4.4\"/><circle cx=\"12\" cy=\"15.5\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M6.2 15.5h1.4M16.4 15.5h1.4M12 8.4v1.3\"/>", "card_spark": "<rect x=\"6\" y=\"3\" width=\"12\" height=\"18\" rx=\"2.2\"/><path d=\"M12 8.6l1.05 2.35 2.35 1.05-2.35 1.05L12 15.4l-1.05-2.35L8.6 12l2.35-1.05z\" fill=\"currentColor\" stroke=\"none\"/>", "card_ball": "<rect x=\"6\" y=\"3\" width=\"12\" height=\"18\" rx=\"2.2\"/><circle cx=\"12\" cy=\"12\" r=\"3.3\"/><path d=\"M10.1 9.6c.9 1.4.9 3.4 0 4.8M13.9 9.6c-.9 1.4-.9 3.4 0 4.8\"/>", "pad": "<path d=\"M7.2 8h9.6a4.2 4.2 0 0 1 4.2 4.2v1.6a3 3 0 0 1-5.3 1.9L14.4 14H9.6l-1.3 1.7A3 3 0 0 1 3 13.8v-1.6A4.2 4.2 0 0 1 7.2 8z\"/><path d=\"M7.6 10.4v3M6.1 11.9h3\"/><circle cx=\"15.4\" cy=\"11\" r=\".95\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17.3\" cy=\"12.8\" r=\".95\" fill=\"currentColor\" stroke=\"none\"/>"};
const VC_ICON_OF = {"btc": "btc", "sol": "sol", "fng": "fng", "cnnfg": "fng", "pokemon": "card_spark", "sports": "card_ball", "retro": "pad"};
const VC_TICK = {"tsla": "TSLA", "spcx": "SPCX", "googl": "GOOGL", "amzn": "AMZN", "coin": "COIN", "nvda": "NVDA", "ceg": "CEG"};
const VC_SHORT = {"btc": "BTC", "sol": "SOL", "fng": "F&G", "tsla": "TSLA", "spcx": "SPCX", "googl": "GOOGL", "amzn": "AMZN", "coin": "COIN", "nvda": "NVDA", "ceg": "CEG", "retro": "N64·GC", "pokemon": "PKMN", "sports": "SPORTS", "cnnfg": "STK F&G"};
const VC_UNIT = { btc: 'usd', sol: 'usd', tsla: 'usd', spcx: 'usd', googl: 'usd', amzn: 'usd', coin: 'usd', nvda: 'usd', ceg: 'usd' };
const VC_GROUPS = ['Crypto', 'Stocks', 'Collectibles'];
// markets dropped from the page; an older build's row for one is left out everywhere (CNN's gauge, Dec 12, 2026)
const VC_DROPPED = new Set(['cnnfg']);
const vcVar = (label) => { const b = VC_BANDS.find((x) => x[1] === label); return b ? 'var(' + b[2] + ')' : 'var(--color-fg-muted)'; };
// a number, or null when missing or not a number, so one bad value can't break a whole drawing
const vcNum = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
const VC_NOBAND = [NaN, null, '--color-fg-muted'];
const vcBand = (h) => { const n = vcNum(h); return (n == null ? null : VC_BANDS.find((b) => n < b[0])) || VC_NOBAND; };
// band colours get more of the text colour mixed in on a light page (--vc-ink), so they stay readable
const vcInk = (v) => `color-mix(in srgb, var(${v}) var(--vc-ink), var(--color-fg))`;
const vcF = (spec) => (v) => d3.format(spec)(v).replace('−', '-');
// round first, so the sign and colour follow what's shown: -0.04 reads 0.0%, not a red -0.0%
const vcRound = (v, dec) => { const p = Math.pow(10, dec || 0); const r = Math.round(+v * p) / p; return r === 0 ? 0 : r; };
const vcCls = (v, dec) => { const n = vcNum(v); if (n == null) return 'flat'; const r = vcRound(n, dec == null ? 1 : dec); return r > 0 ? 'up' : r < 0 ? 'down' : 'flat'; };
const vcUSD = (v) => { const n = vcNum(v); return n == null ? '—' : '$' + (Math.abs(n) >= 1000 ? vcF(',.0f')(n) : vcF(',.2f')(n)); };
const vcFmt = (v, f) => {
  const n = vcNum(v);
  if (n == null) return '—';
  switch (f) {
    case 'int': return vcF('.0f')(vcRound(n, 0));
    case 'pct0': return vcF('.0f')(vcRound(n, 0)) + '%';
    case 'spct': { const r = vcRound(n, 1); return (r > 0 ? '+' : '') + vcF('.1f')(r) + '%'; }
    case 'dec1': return vcF('.1f')(vcRound(n, 1));
    case 'mult': return (n >= 10 ? vcF('.1f')(n) : vcF('.2f')(n)) + '×';
    case 'usd': return vcUSD(n);
    default: return String(v);
  }
};
const vcRow = (el) => {
  const d = vcData(el.dataset.source);
  if (d.status !== 'ok' || !el.dataset.where) return null;
  const [k, v] = el.dataset.where.split('=');
  return d.data.find((r) => String(r[k]) === decodeURIComponent(v)) || null;
};
const vcVal = (el) => { const r = vcRow(el); const v = r ? r[el.dataset.field] : null; return v === '' ? null : v; };
const vcValue = (r) => { const n = r ? vcNum(r.value) : null; return n == null ? '—' : (VC_UNIT[r.id] === 'usd' ? vcUSD(n) : vcF('.0f')(vcRound(n, 0))); };
const vcChipStyle = (el, label) => {
  if (!label) { el.style.background = ''; el.style.color = ''; return; }
  const c = vcVar(label);
  el.style.background = `color-mix(in srgb, ${c} 17%, transparent)`;
  el.style.color = `color-mix(in srgb, ${c} var(--vc-chipink), var(--color-fg))`;
};
const vcSvg = (inner, size) => {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  t.setAttribute('viewBox', '0 0 24 24'); t.setAttribute('width', size); t.setAttribute('height', size);
  t.setAttribute('fill', 'none'); t.setAttribute('stroke', 'currentColor'); t.setAttribute('stroke-width', '1.6');
  t.setAttribute('stroke-linecap', 'round'); t.setAttribute('stroke-linejoin', 'round'); t.setAttribute('aria-hidden', 'true');
  t.innerHTML = inner; // fixed line-art constants above, never data
  return t;
};
const vcIcon = (id, size) => {
  const box = document.createElement('span'); box.className = 'vc-icon';
  if (VC_TICK[id]) { const s = document.createElement('span'); s.className = 'vc-tick'; s.dataset.t = VC_TICK[id]; box.appendChild(s); }
  else if (VC_ICON_OF[id]) box.appendChild(vcSvg(VC_ICONS[VC_ICON_OF[id]], size || 18));
  return box;
};
const vcTip = (host) => {
  let t = host.querySelector(':scope > .vc-tip');
  if (!t) { t = document.createElement('div'); t.className = 'vc-tip'; t.hidden = true; host.appendChild(t); }
  return t;
};

// ---------------------------------------------------------------- shared helpers
// All defined before the first drawing, so a host that draws the moment a drawing is registered finds them.
const vcDate = (s) => new Date(String(s).slice(0, 10) + 'T12:00:00Z');
const vcDay = (d) => { const t = vcDate(d); if (isNaN(t)) return '—'; return d3.utcFormat(t.getUTCFullYear() === new Date().getUTCFullYear() ? '%b %-d' : '%b %-d, %Y')(t); };
const vcShortDate = (t) => (isNaN(t) ? '—' : d3.utcFormat('%b %-d')(t));
const vcMonthLabel = (d) => { if (!d) return ''; const t = vcDate(String(d).length === 7 ? d + '-15' : d); return isNaN(t) ? '' : d3.utcFormat(String(d).length === 7 ? '%b %Y' : '%b %-d, %Y')(t); };
const vcStore = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage off */ } } };
const vcPicks = () => { const d = vcData('picks'); return d.status === 'ok' && Array.isArray(d.data) ? d.data : []; };
// Picks come in two groups since Nov 4, 2026: markets, judged after 30 days, and collectibles, judged after 3 months
// with a second look at 6. Older rows carry no group or length: an item id (with a ':') means a collectible, judged at 30 days.
const VC_PICK_GROUPS = [['markets', 'Markets', 'crypto and stocks'], ['collectibles', 'Collectibles', 'games and boxes']];
const VC_MARKET_NAME = /^(bitcoin|solana|tesla|spacex|google|amazon|coinbase|nvidia|constellation|s&p|gold|silver|copper)\b/i;
const vcIsGroup = (g) => g === 'markets' || g === 'collectibles';
const vcRowGroup = (r) => (r && vcIsGroup(r.group)) ? r.group : (VC_MARKET_NAME.test(String((r && r.name) || '').trim()) ? 'markets' : 'collectibles');
const vcPickGroup = (r) => (r && vcIsGroup(r.group)) ? r.group : (String((r && r.asset) || '').includes(':') ? 'collectibles' : 'markets');
const vcJudgeDays = (r) => vcNum(r && r.judge_days) || 30;
const vcVerdict = (r) => (r && 'verdict_pct' in r) ? vcNum(r.verdict_pct) : vcNum(r && r.d30_pct);
const vcDueT = (r, key) => {
  const d = r && r[key || 'due']; if (d && !isNaN(vcDate(d))) return vcDate(d);
  const t0 = vcDate(r && r.start); return isNaN(t0) ? null : new Date(+t0 + (key === 'due180' ? 180 : vcJudgeDays(r)) * 864e5);
};
const vcLen = (days) => (days >= 60 ? Math.round(days / 30) + ' months' : days + ' days');
const vcGroupPicks = (g) => vcPicks().filter((r) => r && r.kind === 'pick' && vcPickGroup(r) === g);
// the length most of a group's picks are judged at (old rows say 30 days; new collectible rows 90)
const vcGroupDays = (picks, g) => {
  const n = new Map(); picks.forEach((p) => { const k = vcJudgeDays(p); n.set(k, (n.get(k) || 0) + 1); });
  return n.size ? [...n.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0] : (g === 'collectibles' ? 90 : 30);
};
const vcMoons = () => vcPicks().filter((r) => r.kind === 'moon');
const vcTipSpan = (key, text) => { const s = document.createElement('span'); s.className = 'vc-tipt'; s.dataset.tip = key; s.tabIndex = 0; s.textContent = text; return s; };
// history: one index per data update (by id, sorted by date, numbers only) instead of a scan per drawing
let vcHistSrc = null, vcHistSig = '', vcHistMap = new Map();
const vcHist = () => {
  const h = vcData('history');
  if (h.status !== 'ok' || !Array.isArray(h.data)) return null;
  const a = h.data;
  if (a !== vcHistSrc) {
    const sig = a.length + '|' + JSON.stringify(a[0] || null) + '|' + JSON.stringify(a[a.length - 1] || null);
    if (sig !== vcHistSig) {
      const m = new Map();
      a.forEach((r) => {
        const v = r ? vcNum(r.value) : null; if (v == null || !r.date) return;
        const t = vcDate(r.date); if (isNaN(t)) return;
        let s = m.get(r.id); if (!s) { s = []; m.set(r.id, s); }
        s.push({ t, v });
      });
      m.forEach((s) => s.sort((p, q) => p.t - q.t));
      vcHistMap = m; vcHistSig = sig;
    }
    vcHistSrc = a;
  }
  return vcHistMap;
};
const vcSeriesOf = (id) => { const m = vcHist(); return (m && m.get(id)) || []; };
const vcOnOrBefore = (ser, t) => { let v = null; for (const q of ser) { if (q.t <= t) v = q.v; else break; } return v; };
// daily closes, with month-end closes ("m:<id>") from before the daily series starts joined on in front
let vcLongSrc = null; const vcLongMemo = new Map();
const vcLongSeries = (id) => {
  const m = vcHist(); if (!m) return [];
  if (vcLongSrc !== m) { vcLongMemo.clear(); vcLongSrc = m; }
  if (vcLongMemo.has(id)) return vcLongMemo.get(id);
  const d = m.get(id) || [], old = m.get('m:' + id) || [];
  const first = d.length ? +d[0].t : Infinity;
  const s = old.length ? old.filter((q) => +q.t < first).concat(d) : d;
  vcLongMemo.set(id, s); return s;
};
const vcBisT = d3.bisector((q) => q.t);
// the last point on or before t, if it is no more than gap days older
const vcAtOrBefore = (ser, t, gap) => { const i = vcBisT.right(ser, t) - 1; return i >= 0 && (t - ser[i].t) / 864e5 <= gap ? ser[i] : null; };
// the point nearest t on either side, within gap days
const vcNearestPt = (ser, t, gap) => { if (!ser.length) return null; const q = ser[vcBisT.center(ser, t)]; return q && Math.abs(q.t - t) / 864e5 <= gap ? q : null; };
const vcDayT = (t) => (!(t instanceof Date) || isNaN(t) ? '—' : d3.utcFormat(t.getUTCFullYear() === new Date().getUTCFullYear() ? '%b %-d' : '%b %-d, %Y')(t));
const vcMoney = (x) => { const n = vcNum(x); if (n == null) return '—'; if (n >= 1000 && n % 1000 === 0) return '$' + vcF(',.0f')(n / 1000) + 'K'; return '$' + (Number.isInteger(n) ? vcF(',.0f')(n) : vcF(',.2f')(n)); };
const vcAgoDays = (d) => { const n = Math.max(1, Math.round(d)); return n < 61 ? n + (n === 1 ? ' day' : ' days') : Math.round(n / 30.4) + ' months'; };
const vcOrd = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
// a change that can run into the thousands: no decimals once it does
const vcWidePct = (v) => { const n = vcNum(v); if (n == null) return '—'; return Math.abs(n) >= 1000 ? (n > 0 ? '+' : '') + vcF(',.0f')(Math.round(n)) + '%' : vcFmt(n, 'spct'); };
const vcBigPct = (n) => { const big = Math.abs(n) >= 100, r = big ? Math.round(n) : vcRound(n, 1); return (r > 0 ? '+' : '') + vcF(big ? ',.0f' : '.1f')(r) + '%'; };
// BANG (Dec 18, 2026, the owner's design): a close 30% or more above or below the market's last BANG, or its first
// all-time high in 90 days or more. The first reference is its first close on or after Oct 31, 2026, when VIBE CHECK
// started; every stored close before that counts toward the all-time high. The price watch sends the same from live
// prices, four times a day.
const VC_BANG_STEP = 0.3, VC_BANG_GAP = 90, VC_BANG_FROM = '2026-10-31';
const VC_BANG = { btc: 'Bitcoin', sol: 'Solana', tsla: 'Tesla', googl: 'Google', spcx: 'SpaceX', amzn: 'Amazon', coin: 'Coinbase',
  nvda: 'NVIDIA', ceg: 'Constellation', voo: 'S&P 500 (VOO)', gold: 'Gold (GLD)', silver: 'Silver (SLV)', copper: 'Copper (CPER)' };
let vcBangSrc = null; const vcBangMemo = new Map();
const vcBang = (id) => {
  const m = vcHist(); if (!m || !VC_BANG[id]) return null;
  if (vcBangSrc !== m) { vcBangMemo.clear(); vcBangSrc = m; }
  if (vcBangMemo.has(id)) return vcBangMemo.get(id);
  const from = +vcDate(VC_BANG_FROM), ser = m.get(id) || [];
  let ath = null, athT = null, ref = null, refT = null, last = null; const list = [];
  ser.forEach((q) => {
    const p = q.v; if (!(p > 0)) return;
    if (q.t < from) { if (ath == null || p > ath) { ath = p; athT = q.t; } return; }
    if (ref == null) { ref = p; refT = q.t; if (ath == null || p > ath) { ath = p; athT = q.t; } return; }  // the start, no BANG
    let record = false;
    if (ath != null && p > ath) { record = (q.t - athT) / 864e5 >= VC_BANG_GAP; ath = p; athT = q.t; }
    const move = p / ref - 1;
    if (!record && Math.abs(move) < VC_BANG_STEP) return;
    const ev = { t: q.t, price: p, from: ref, fromT: refT, move, record, dir: move >= 0 ? 'up' : 'down' };
    list.push(ev); last = ev; ref = p; refT = q.t;
  });
  const res = ref == null ? null : { id, name: VC_BANG[id], list, last, ref, refT, ath, athT, up: ref * (1 + VC_BANG_STEP), down: ref * (1 - VC_BANG_STEP) };
  vcBangMemo.set(id, res); return res;
};
const vcBangPct = (ev) => (ev.move >= 0 ? '+' : '\u2212') + Math.round(Math.abs(ev.move) * 100) + '%';
const vcBangUsd = (v) => (v >= 1000 ? '$' + vcF(',.0f')(v) : vcMoney(v));  // whole dollars once a price runs into the thousands
const vcBangWord = (ev) => (ev.record ? 'New record' : (ev.dir === 'up' ? 'Up ' : 'Down ') + Math.round(Math.abs(ev.move) * 100) + '%');
// New York's date and clock for a moment
const vcNYFmt = (() => { try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { return null; } })();
const vcNYParts = (d) => {
  if (vcNYFmt) {
    try { const p = {}; vcNYFmt.formatToParts(d).forEach((x) => { p[x.type] = x.value; }); return { date: p.year + '-' + p.month + '-' + p.day, hour: (+p.hour) % 24, min: +p.minute }; } catch (e) { /* fall through */ }
  }
  return { date: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), hour: d.getHours(), min: d.getMinutes() };
};
const vcNYToday = () => vcDate(vcNYParts(new Date()).date);
const vcAgeShort = (t) => {
  const n = Math.round((vcNYToday() - t) / 864e5);
  if (!(n > 0)) return 'today';
  return n < 61 ? n + 'd' : n < 730 ? Math.round(n / 30.4) + 'mo' : Math.round(n / 365.25) + 'y';
};
// the last BANG in a few characters, "↓ −45% · 14d" or "★ Record · 3d", faded once it is a month old; null when there is none
const vcBangCell = (id) => {
  const b = vcBang(id), ev = b ? b.last : null;
  if (!ev) return null;
  const s = document.createElement('span'); s.className = 'vc-bangc'; s.dataset.tip = 'bang'; s.dataset.id = id; s.tabIndex = 0;
  if ((vcNYToday() - ev.t) / 864e5 > 30) s.classList.add('old');
  const w = document.createElement('span'); w.className = ev.record || ev.dir === 'up' ? 'up' : 'down'; w.textContent = ev.record ? '\u2605 Record' : (ev.dir === 'up' ? '\u2191 ' : '\u2193 ') + vcBangPct(ev);
  const a = document.createElement('span'); a.className = 'ag'; a.textContent = ' · ' + vcAgeShort(ev.t);
  s.append(w, a);
  s.setAttribute('aria-label', 'Last BANG: ' + (ev.record ? 'a new all-time high' : vcBangWord(ev).toLowerCase() + ' from its last BANG') + ' on ' + vcDayT(ev.t));
  return s;
};

// ---------------------------------------------------------------- how fresh each source is
// Each chip: green when the build has the newest price it could have, amber when a little behind, red when well behind, grey when paused or unknown.
const vcISO = (t) => t.toISOString().slice(0, 10);
// NYSE holidays worked out from its rules, so the list never runs out. A holiday on a Saturday shuts the Friday before and
// one on a Sunday the Monday after, but New Year's Day on a Saturday shuts nothing. Closings no rule predicts go in VC_NYSE_ONE_OFF.
const VC_NYSE_ONE_OFF = ['2025-01-09'];
const vcShutMemo = {};
const vcNyseShut = (y) => {
  if (vcShutMemo[y]) return vcShutMemo[y];
  const D = (m, d) => new Date(Date.UTC(y, m - 1, d, 12));
  const nth = (m, w, n) => { if (n > 0) return D(m, 1 + (w - D(m, 1).getUTCDay() + 7) % 7 + 7 * (n - 1)); const e = D(m + 1, 0); return D(m, e.getUTCDate() - (e.getUTCDay() - w + 7) % 7); };
  const fixed = (m, d, sat = true) => { const w = D(m, d).getUTCDay(); return w === 6 ? (sat ? D(m, d - 1) : null) : D(m, w === 0 ? d + 1 : d); };
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  const days = [fixed(1, 1, false), nth(1, 1, 3), nth(2, 1, 3), D(Math.floor(n / 31), n % 31 - 1), nth(5, 1, -1), y >= 2022 ? fixed(6, 19) : null, fixed(7, 4), nth(9, 1, 1), nth(11, 4, 4), fixed(12, 25)];
  return (vcShutMemo[y] = new Set(days.filter(Boolean).map(vcISO).concat(VC_NYSE_ONE_OFF.filter((s) => s.startsWith(y + '-')))));
};
const vcOpenDay = (t) => { const w = t.getUTCDay(); return w !== 0 && w !== 6 && !vcNyseShut(t.getUTCFullYear()).has(vcISO(t)); };
// the last trading day before the build day: the build runs before the open
const vcLastSession = (d) => { let t = new Date(+vcDate(d) - 864e5); for (let i = 0; i < 10 && !vcOpenDay(t); i++) t = new Date(+t - 864e5); return t; };
// the close the stock prices should carry: the build day's own close when the build ran after the 4 PM close on a
// trading day (the 4:30 PM evening update), else the last trading day before the build. The build time comes from
// the summary's as-of line ("... data as of 4:41 PM ET ...").
const vcAfterClose = () => {
  const s = vcData('summary'), r = s.status === 'ok' && Array.isArray(s.data) ? s.data.find((x) => x && x.kind === 'asof') : null;
  const m = r ? String(r.text || '').match(/data as of (\d{1,2}):(\d{2})\s*(AM|PM)/i) : null;
  return !!m && ((+m[1]) % 12 + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + (+m[2]) >= 16 * 60 + 15;
};
// the build day's own close is also due once its 4:30 PM evening update should be in (5:30 PM New York time, or any later
// day): a missed evening update then shows, since the stock prices are a day behind
const vcEveningDue = (d) => {
  const R = vcDate(d);
  if (isNaN(R) || !vcOpenDay(R) || vcAfterClose()) return false;
  const ny = vcNYParts(new Date()), days = Math.round((vcDate(ny.date) - R) / 864e5);
  return days > 0 || (days === 0 && ny.hour * 60 + ny.min >= 17 * 60 + 30);
};
const vcStockExpect = (d) => (vcOpenDay(vcDate(d)) && (vcAfterClose() || vcEveningDue(d)) ? vcDate(d) : vcLastSession(d));
// trading days a price date sits behind the one expected (0 when on time or newer)
const vcSessionsBehind = (d, exp) => { let t = vcDate(d), n = 0; if (isNaN(t)) return Infinity; while (t < exp && n < 60) { t = new Date(+t + 864e5); if (vcOpenDay(t)) n++; } return n; };
const vcDaysBehind = (d, exp) => { const t = vcDate(d); return isNaN(t) ? Infinity : Math.max(0, Math.round((exp - t) / 864e5)); };
const vcClock = (p) => ((p.hour % 12) || 12) + ':' + String(p.min).padStart(2, '0') + (p.hour < 12 ? ' AM' : ' PM');
const vcList = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const VC_WATCH_NAME = { 'BTC-USD': 'Bitcoin', 'SOL-USD': 'Solana', TSLA: 'Tesla', GOOGL: 'Google', SPCX: 'SpaceX', AMZN: 'Amazon', COIN: 'Coinbase', NVDA: 'NVIDIA', CEG: 'Constellation', VOO: 'S&P 500 (VOO)', GLD: 'Gold (GLD)', SLV: 'Silver (SLV)', CPER: 'Copper (CPER)' };
const vcFreshMemo = new Map();
const vcFreshChips = () => {
  const snap = vcData('snapshot');
  if (snap.status !== 'ok' || !Array.isArray(snap.data)) return [];
  const S = snap.data, row = (id) => S.find((r) => r && r.id === id) || null;
  const runDate = S.map((r) => r && r.asof).filter(Boolean).sort().pop();
  if (!runDate) return [];
  const R = vcDate(runDate), E = vcStockExpect(runDate), out = [];
  const lvl = (n) => (n <= 0 ? 'ok' : n === 1 ? 'warn' : 'bad');
  const late = (n, unit) => (n === 1 ? 'one ' + unit + ' behind' : n + ' ' + unit + 's behind');
  const noteText = (r) => String(r.note).replace(/\d{4}-\d{2}-\d{2}/g, (x) => vcShortDate(vcDate(x))).replace(/\.?\s*$/, '.');
  const WORD = { ok: 'fresh', warn: 'a little behind', bad: 'behind' };
  // markets that should all carry the same date; the chip shows the oldest
  const dated = (key, label, title, items, exp, unit, expText) => {
    const beh = items.map((x) => (!x.date ? Infinity : unit === 'day' ? vcDaysBehind(x.date, exp) : vcSessionsBehind(x.date, exp)));
    const st = lvl(Math.max(...beh)), dates = items.map((x) => x.date).filter(Boolean).sort();
    const lines = [];
    if (dates.length === items.length && dates[0] === dates[dates.length - 1]) lines.push(vcList(items.map((x) => x.name)) + ': prices from ' + vcDay(dates[0]) + '.');
    else items.forEach((x, i) => lines.push(x.name + ': ' + (x.date ? vcDay(x.date) + (beh[i] > 0 ? ', ' + late(beh[i], unit) : '') : 'no price') + '.'));
    lines.push(expText);
    out.push({ key, label, st, word: WORD[st], text: dates.length ? vcDay(dates[0]) : 'missing', tip: [title, ...lines] });
  };
  // the morning build itself
  const ny = vcNYParts(new Date()), days = Math.round((vcDate(ny.date) - R) / 864e5), missed = days - (ny.hour < 11 ? 1 : 0);
  const sum = vcData('summary'), Sm = sum.status === 'ok' && Array.isArray(sum.data) ? sum.data : [];
  const asofRow = Sm.find((r) => r && r.kind === 'asof');
  const eve = missed <= 0 && vcEveningDue(runDate);
  const ust = missed <= 0 ? (eve ? 'warn' : 'ok') : missed === 1 ? 'warn' : 'bad';
  out.push({ key: 'update', label: 'Update', st: ust, word: ust === 'ok' ? 'on time' : 'late',
    text: days <= 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days old',
    tip: ['Page updates', 'Last build: ' + (asofRow && asofRow.text ? String(asofRow.text) : vcDay(runDate)) + '.',
      eve ? (days <= 0 ? "This evening's update hasn't come in yet. It runs at 4:30 PM New York time." : 'The 4:30 PM update on ' + vcDay(runDate) + " didn't come in.") + ' Stock prices are from the close before.'
        : missed <= 0 ? 'Updates run at 8:40 AM and 4:30 PM New York time.' : missed === 1 ? "This morning's update hasn't come in yet. It runs at 8:40 AM New York time." : 'No new update for ' + days + ' days.'] });
  const sessionText = 'Fresh means the close on ' + vcDayT(E) + (+E === +R ? (vcAfterClose() ? ', since this build ran after the 4 PM close.' : ', since the 4:30 PM update should have it by now.') : ', the last trading day before this build.');
  dated('stocks', 'Stocks', 'Stock prices', [['tsla', 'Tesla'], ['googl', 'Google'], ['spcx', 'SpaceX'], ['amzn', 'Amazon'], ['coin', 'Coinbase'], ['nvda', 'NVIDIA'], ['ceg', 'Constellation']].map(([id, name]) => ({ name, date: (row(id) || {}).asof })), E, 'trading day', sessionText);
  const hist = vcHist(), FUNDS = [['voo', 'S&P 500 (VOO)'], ['gold', 'Gold (GLD)'], ['silver', 'Silver (SLV)'], ['copper', 'Copper (CPER)']];
  if (hist) dated('funds', 'Funds', 'Fund prices', FUNDS.map(([id, name]) => { const s = hist.get(id) || []; return { name, date: s.length ? vcISO(s[s.length - 1].t) : null }; }), E, 'trading day', sessionText);
  else { const hs = (vcData('history') || {}).status; out.push({ key: 'funds', label: 'Funds', st: 'off', word: hs === 'error' ? 'missing' : 'loading', text: hs === 'error' ? 'missing' : '…', tip: ['Fund prices', hs === 'error' ? "The price history didn't load." : 'The price history is still loading.'] }); }
  dated('coins', 'Coins', 'Coin prices', [['btc', 'Bitcoin'], ['sol', 'Solana']].map(([id, name]) => ({ name, date: (row(id) || {}).asof })), R, 'day', 'Fresh means the build day, ' + vcDayT(R) + '. Coins trade every day.');
  // Fear & Greed: the crypto one, read daily (CNN's stock gauge was dropped on Dec 12, 2026: CNN turns automatic reads away)
  const fg = row('fng');
  const fb = fg && fg.asof ? vcDaysBehind(fg.asof, R) : Infinity;
  const fst = lvl(fb);
  out.push({ key: 'fng', label: 'Fear & Greed', st: fst, word: WORD[fst], text: fg && fg.asof ? vcDay(fg.asof) : 'missing',
    tip: ['Fear & Greed', 'Crypto: ' + (fg && fg.asof ? vcDay(fg.asof) + (fb > 0 ? ', ' + late(fb, 'day') : '') : 'no reading') + '.',
      'Fresh means ' + vcDayT(R) + '.'] });
  // collectibles: the share of the basket read fresh in this build
  const bas = vcData('basket'), B = bas.status === 'ok' && Array.isArray(bas.data) ? bas.data : null;
  const coll = (key, label, title, market) => {
    const sr = row(market);
    if (!B) { out.push({ key, label, st: 'off', word: bas.status === 'error' ? 'missing' : 'loading', text: bas.status === 'error' ? 'missing' : '…', tip: [title, bas.status === 'error' ? "The basket didn't load." : 'The basket is still loading.'] }); return; }
    const rows = B.filter((r) => r && r.market === market), fresh = rows.filter((r) => !r.stale && vcNum(r.price) != null), old = rows.filter((r) => !fresh.includes(r));
    const share = rows.length ? fresh.length / rows.length : 0, st = !rows.length ? 'off' : share >= 0.9 ? 'ok' : share >= 0.6 ? 'warn' : 'bad';
    const lines = [rows.length ? fresh.length + ' of ' + rows.length + ' prices read fresh in this build.' : 'No items in this basket.'];
    if (old.length) {
      const nm = old.slice(0, 4).map((r) => String(r.name || r.id) + (market === 'retro' && r.sub ? ' (' + String(r.sub).toLowerCase().replace('cib', 'boxed') + ')' : ''));
      if (old.length > 4) nm.push((old.length - 4) + ' more');
      lines.push('Shown at an older price: ' + vcList(nm) + '.');
    }
    if (sr && sr.note) lines.push(noteText(sr));
    out.push({ key, label, st, word: st === 'ok' ? 'fresh' : st === 'warn' ? 'some old prices' : st === 'bad' ? 'mostly old prices' : 'no data', text: rows.length ? fresh.length + '/' + rows.length : 'none', tip: [title, ...lines] });
  };
  coll('games', 'Games', 'N64 and GameCube games', 'retro');
  coll('pokemon', 'Pokémon', 'Pokémon boxes', 'pokemon');
  // the price watch (10 AM, 1, 4 and 8 PM New York time), as the morning build last saw it
  const w = Sm.find((r) => r && r.kind === 'watch'), at = w && w.at ? new Date(w.at) : null;
  const watchJob = 'It checks prices four times a day, at 10 AM, 1, 4 and 8 PM New York time (Bitcoin and Solana only at 8 PM and on weekends, when stocks are closed), and sends your phone a BANG when a market moves 30% from its last BANG or sets its first record in 3 months.';
  if (!w || !at || isNaN(at)) out.push({ key: 'pings', label: 'Pings', st: 'off', word: 'no data', text: 'no data', tip: ['Price watch', "This build has no word from the price watch.", watchJob] });
  else {
    const p = vcNYParts(at), read = vcNum(w.read), of = vcNum(w.of);
    const wall = (date, h, m) => { const [y, mo, d] = String(date).split('-').map(Number); return Date.UTC(y, mo - 1, d, h, m); };
    const gapH = Math.max(0, (wall(runDate, 8, 40) - wall(p.date, p.hour, p.min)) / 36e5);
    // the last run before a morning build is the 8 PM one, about 12.5 hours earlier; the morning run flags one over 26 hours old
    const st = gapH > 26 || (read != null && of > 0 && read <= of / 2) ? 'bad' : (read != null && of != null && read < of) || gapH > 14 ? 'warn' : 'ok';
    const names = (a) => vcList((Array.isArray(a) ? a : []).map((t) => VC_WATCH_NAME[t] || String(t)));
    const same = p.date === runDate, both = read != null && of != null;
    const lines = ['Last check before this build: ' + (same ? '' : vcDay(p.date) + ', ') + vcClock(p) + (both ? ', ' + read + ' of ' + of + ' markets read.' : '.')];
    if (w.mode === 'coins') lines.push('Coins only: the stock market was closed, so stock prices could not have moved.');
    if (Array.isArray(w.stale) && w.stale.length) lines.push('Old copies left out: ' + names(w.stale) + '.');
    if (Array.isArray(w.missing) && w.missing.length) lines.push('Not read: ' + names(w.missing) + '.');
    if (gapH > 14) lines.push('That was ' + Math.round(gapH) + ' hours before the build.');
    lines.push(watchJob);
    out.push({ key: 'pings', label: 'Pings', st, word: st === 'ok' ? 'working' : st === 'warn' ? 'patchy' : 'stalled',
      text: (same ? vcClock(p) : vcDay(p.date)) + (both ? ' · ' + read + '/' + of : ''), tip: ['Price watch', ...lines] });
  }
  return out;
};
const vcFresh = (el) => {
  el.replaceChildren(); vcFreshMemo.clear();
  vcFreshChips().forEach((c) => {
    vcFreshMemo.set(c.key, c);
    const s = document.createElement('span'); s.className = 'vc-fr fr-' + c.st; s.dataset.tip = 'fresh'; s.dataset.id = c.key; s.tabIndex = 0;
    s.setAttribute('aria-label', c.label + ': ' + c.word + (c.text && c.text !== c.word ? ', ' + c.text : ''));
    const i = document.createElement('i'); i.setAttribute('aria-hidden', 'true');
    const b = document.createElement('b'); b.textContent = c.label;
    s.append(i, b);
    // a fresh source shows just its green dot: a date beside it read as old news (owner, Nov 15, 2026); the tip keeps the detail
    if (c.text && c.st !== 'ok') { const t = document.createElement('span'); t.className = 't'; t.textContent = c.text; s.appendChild(t); }
    el.appendChild(s);
  });
};
dash.draw('fresh', vcFresh);

// ---------------------------------------------------------------- old or missing numbers, marked where they show
// The owner's rule (Dec 10, 2026): nothing old or missing passes for today's. A number is old when its date is older than
// the fresh chips expect: the build day for the coins, the crypto gauge and the collectible scores; the last trading day
// before the build for the stocks. Each card says so under its number, At a glance dates it, and one line
// under the chips lists them all.
const VC_DAILY = new Set(['btc', 'sol', 'fng', 'retro', 'pokemon']);
const VC_SESSION = new Set(['tsla', 'spcx', 'googl', 'amzn', 'coin', 'nvda', 'ceg']);
const VC_GAUGE = new Set(['fng', 'cnnfg']), VC_SCORED = new Set(['retro', 'pokemon']);
const VC_FUND_NAMES = [['voo', 'S&P 500'], ['gold', 'Gold'], ['silver', 'Silver'], ['copper', 'Copper']];
const vcSnapRows = () => { const d = vcData('snapshot'); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
const vcRunDay = () => { const S = vcSnapRows(); return S ? S.map((r) => r && r.asof).filter(Boolean).sort().pop() || null : null; };
const vcStale = (r) => {
  const run = vcRunDay();
  if (!r || !run || !(VC_DAILY.has(r.id) || VC_SESSION.has(r.id))) return null;
  const what = VC_GAUGE.has(r.id) ? 'reading' : VC_SCORED.has(r.id) ? 'score' : 'price';
  if (vcNum(r.value) == null) return { lvl: 'missing', what, text: 'No ' + what + ' today' };
  if (!r.asof) return null;
  const n = VC_DAILY.has(r.id) ? vcDaysBehind(r.asof, vcDate(run)) : vcSessionsBehind(r.asof, vcStockExpect(run));
  return n > 0 ? { lvl: 'old', what, date: String(r.asof).slice(0, 10), text: 'Old ' + what + ' · ' + vcDay(r.asof) } : null;
};
dash.draw('stale', (el) => {
  const S = vcSnapRows(), r = S ? S.find((x) => x && x.id === el.dataset.mk) || null : null, st = vcStale(r);
  el.textContent = st ? st.text : '';
  vcOff(el, !st);
  el.classList.toggle('miss', !!st && st.lvl === 'missing');
  if (st) el.setAttribute('aria-label', st.text + '. Tap for where the prices come from.'); else el.removeAttribute('aria-label');
  const card = el.closest('.vc-card');
  if (card && card.classList.contains('vc-isold') !== !!st) card.classList.toggle('vc-isold', !!st);
});
// one line under the chips, only when something is off: a late build, a failed load, or old and missing numbers
const vcStaleLine = (el) => {
  const say = (text, bad) => { el.textContent = text; vcOff(el, false); el.classList.toggle('bad', !!bad); };
  const snap = vcData('snapshot');
  if (snap.status === 'error') { say('Today\u2019s prices didn\u2019t load. Try again in a minute.', true); return; }
  const S = vcSnapRows(), run = vcRunDay();
  if (!S || !run) { el.textContent = ''; vcOff(el, true); return; }
  // the whole build late, by the update chip's own rule (a new one is due each morning)
  const ny = vcNYParts(new Date()), days = Math.round((vcDate(ny.date) - vcDate(run)) / 864e5), missed = days - (ny.hour < 11 ? 1 : 0);
  if (missed >= 1) { say('No update since ' + vcDay(run) + '. Every number below is from then.', missed >= 2); return; }
  const old = new Map(), miss = [];
  const add = (d, name) => { if (!old.has(d)) old.set(d, []); old.get(d).push(name); };
  S.forEach((r) => { const st = vcStale(r); if (st) { if (st.lvl === 'missing') miss.push(r.name); else add(st.date, r.name); } });
  const hist = vcHist(), E = vcStockExpect(run);
  if (hist) VC_FUND_NAMES.forEach(([id, name]) => {
    const s = hist.get(id) || [];
    if (!s.length) { miss.push(name); return; }
    const d = vcISO(s[s.length - 1].t);
    if (vcSessionsBehind(d, E) > 0) add(d, name);
  });
  if (!old.size && !miss.length) { el.textContent = ''; vcOff(el, true); el.classList.remove('bad'); return; }
  const parts = [...old.entries()].sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0)).map(([d, names]) => vcList(names) + ' (' + vcDay(d) + ')');
  const eve = vcEveningDue(run) ? 'The 4:30 PM update ' + (days <= 0 ? "hasn't come in yet. " : "didn't come in. ") : '';
  say(eve + (parts.length ? 'Old today: ' + parts.join('; ') + '. ' : '') + (miss.length ? 'Missing: ' + vcList(miss) + '. ' : '') + 'Marked where they show.', miss.length > 0);
};
dash.draw('staleline', vcStaleLine);
// the update chip and the line under it age with the clock, so they are checked again every ten minutes while the page is open
setInterval(() => {
  document.querySelectorAll('[data-draw="fresh"]').forEach((el) => vcFresh(el));
  document.querySelectorAll('[data-draw="staleline"]').forEach((el) => vcStaleLine(el));
}, 6e5);
// pointer position in a chart's own units, from its box on screen: right under the page zoom too, where d3.pointer drifts
const vcPointer = (ev, W, H) => { const r = ev.currentTarget.getBoundingClientRect(); return [(ev.clientX - r.left) * W / (r.width || W), (ev.clientY - r.top) * H / (r.height || H)]; };
// while a dataset is still on its way, a quiet line instead of an empty state that would read as "none"
const vcBusy = (...names) => {
  const st = names.map((n) => (vcData(n) || {}).status);
  return st.includes('error') ? 'Couldn’t load this part.' : st.some((s) => s === 'loading' || s == null) ? 'Loading…' : '';
};
const vcWait = (el, ...names) => {
  const msg = vcBusy(...names); if (!msg) return false;
  if (el.tagName === 'TBODY') {
    const tr = document.createElement('tr'), td = document.createElement('td');
    td.className = 'vc-wait'; td.colSpan = 9; td.textContent = msg; tr.appendChild(td); el.replaceChildren(tr);
  } else { const p = document.createElement('div'); p.className = 'vc-wait'; p.textContent = msg; el.replaceChildren(p); }
  return true;
};
// light or dark page: read the text colour the host gives us (works whatever way the host switches themes)
// Always black (the owner's call, Dec 22, 2026), whatever the phone or the app is set to. In Claude the viewer copies the app's
// theme onto the page (data-mode), and data-mode-pin is the viewer's own way to hold one; this sets both and puts them back if
// they change. On the website the colours are dark to begin with.
const vcBlack = () => { const h = document.documentElement; for (const k of ['data-mode-pin', 'data-mode']) if (h.getAttribute(k) !== 'dark') h.setAttribute(k, 'dark'); };
vcBlack();
if (typeof MutationObserver === 'function') new MutationObserver(vcBlack).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'data-mode-pin', 'data-theme'] });
// Claude's viewer never runs a drawing marked hidden, or inside something hidden, so a line that starts out or goes hidden
// could never come back there (found Dec 22, 2026: the 5Y/10Y line, BANG flags, the lines of past, the old-number warnings).
// Drawings, and the sections they live in, switch off with this class instead. Never put "hidden" on a data-draw element.
const vcOff = (el, off) => { el.classList.toggle('vc-off', !!off); };
const vcInkMode = () => {
  const root = document.querySelector('.vc'); if (!root) return;
  const c = getComputedStyle(root).color;
  let rgb = null;
  const m = c.match(/^rgba?\(([^)]+)\)/);
  if (m) rgb = m[1].split(/[\s,\/]+/).map(Number);
  else {
    try { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); rgb = [...x.getImageData(0, 0, 1, 1).data]; } catch (e) { return; }
  }
  const mode = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 > 0.5 ? 'dark' : 'light';
  if (document.documentElement.dataset.vcInk !== mode) document.documentElement.dataset.vcInk = mode;
};
vcInkMode();
(() => {
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', vcInkMode); } catch (e) { /* old browser */ }
  if (typeof MutationObserver !== 'function') return;
  const mo = new MutationObserver(vcInkMode), attrs = { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode'] };
  mo.observe(document.documentElement, attrs);
  if (document.body) mo.observe(document.body, attrs);
  if (document.head) mo.observe(document.head, { childList: true, subtree: true, characterData: true });
})();
dash.onData(vcInkMode);

dash.draw('text', (el) => { const v = vcVal(el); el.textContent = v == null ? '—' : String(v); });
// "Since IPO" is too long for a change tile; the tile's tooltip explains it
dash.draw('cardnote', (el) => {
  const r = vcRow(el);
  const t = r && r.note ? String(r.note).replace(/\d{4}-\d{2}-\d{2}/g, (x) => vcShortDate(vcDate(x))) : '';
  el.textContent = t; vcOff(el, !t);
});
// the card's line of past, written by the scoring script ("64% under its record · a usual day moves 1.1%")
dash.draw('past', (el) => { const r = vcRow(el), t = r && r.past ? String(r.past) : ''; el.textContent = t; vcOff(el, !t); });
// the card's flip prices, worked out by the scoring script: where the rating would change ("Turns Low over $52,318")
// A list inside a row reaches the page as a list on the website and as text (JSON) in Claude's viewer: read both
const vcListOf = (v) => { if (Array.isArray(v)) return v; try { const x = JSON.parse(v); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
dash.draw('flips', (el) => {
  const r = vcRow(el), fl = vcListOf(r && r.flips).filter((f) => f && f.to && vcNum(f.price) != null);
  el.replaceChildren(); vcOff(el, !fl.length);
  let was = '';
  fl.forEach((f, i) => {
    const w = f.keep ? 'stays' : 'turns', n = vcNum(f.price), b = document.createElement('b');
    b.textContent = '$' + vcF(n >= 1000 || (n >= 100 && Math.abs(n / vcNum(r.value) - 1) >= 0.01) ? ',.0f' : ',.2f')(n);  // cents only when it's close
    if (i) el.append(' · ');
    if (w !== was) {
      const t = document.createElement('span');
      t.className = 'vc-tipt'; t.dataset.tip = 'flips'; t.tabIndex = 0; t.textContent = i ? w : w[0].toUpperCase() + w.slice(1);
      el.append(t, ' ');
    }
    el.append(f.to + (f.keep ? ' only ' : ' ') + f.side + ' ', b);
    was = w;
  });
});
dash.draw('chglabel', (el) => { const v = vcVal(el); el.textContent = v == null ? '1Y' : (v === 'Since IPO' ? 'IPO' : String(v)); });
dash.draw('num', (el) => {
  const v = vcVal(el);
  el.textContent = vcFmt(v, el.dataset.fmt);
  if (el.classList.contains('vc-heatnum')) el.style.color = vcNum(v) == null ? '' : vcInk(vcBand(v)[2]);
});
dash.draw('big', (el) => { el.textContent = vcValue(vcRow(el)); });
dash.draw('chg', (el) => {
  const pts = el.dataset.fmt === 'pts', n = vcNum(vcVal(el));
  el.classList.remove('up', 'down', 'flat');
  if (n == null) { el.textContent = '—'; el.classList.add('flat'); return; }
  const r = vcRound(n, pts ? 0 : 1);
  el.classList.add(r > 0 ? 'up' : r < 0 ? 'down' : 'flat');
  el.textContent = (r > 0 ? '+' : '') + (pts ? vcF('.0f')(r) + ' pts' : vcF('.1f')(r) + '%');
});
dash.draw('chip', (el) => {
  const v = vcVal(el);
  el.textContent = v == null ? '—' : v;
  vcChipStyle(el, v);
  const card = el.closest('.vc-card');
  if (card) card.style.setProperty('--vc-c', v == null ? 'transparent' : vcVar(v));
});
dash.draw('heatbar', (el) => {
  const v = vcNum(vcVal(el));
  el.replaceChildren();
  const bar = document.createElement('div'); bar.className = 'bar'; el.appendChild(bar);
  if (v == null) return;
  const dot = document.createElement('div'); dot.className = 'dot';
  dot.style.left = Math.max(0, Math.min(100, v)) + '%';
  dot.style.setProperty('--vc-c', 'var(' + vcBand(v)[2] + ')');
  el.appendChild(dot);
});
// At a glance sorts by any heading: first click in the order that column reads best, a second click flips it.
// Rows with nothing in that column go last either way. Now and 1 day put dollar (and %) rows before the gauges and
// baskets shown in points, so a price never sorts against a score. Remembered per viewer in the browser (vc-board-sort).
const VC_BOARD_FIRST = { name: 'asc', value: 'desc', chg1d: 'desc', bang: 'desc', heat: 'asc', rating: 'asc' };
const VC_BOARD_DEFAULT = { key: 'heat', dir: 'asc' };
let vcBoardSort = (() => {
  try { const v = JSON.parse(vcStore.get('vc-board-sort') || 'null'); if (v && VC_BOARD_FIRST[v.key] && (v.dir === 'asc' || v.dir === 'desc')) return v; } catch (e) { /* bad value */ }
  return VC_BOARD_DEFAULT;
})();
// [tier, value]: tier always sorts up, value follows the chosen order; null = nothing to sort by
const vcBoardKey = (r, k) => {
  const n = (v) => (v == null ? null : [0, v]);
  if (k === 'name') return [0, String(r.name || '')];
  if (k === 'value' || k === 'chg1d') { const v = vcNum(r[k]); return v == null ? null : [VC_UNIT[r.id] === 'usd' ? 0 : 1, v]; }
  if (k === 'heat') return n(vcNum(r.heat));
  if (k === 'rating') { const i = VC_BANDS.findIndex((b) => b[1] === r.rating); return i < 0 ? null : [0, i * 1000 + (vcNum(r.heat) ?? 500)]; }
  if (k === 'bang') { const b = VC_BANG[r.id] ? vcBang(r.id) : null; return b && b.last ? [0, +b.last.t] : null; }
  return null;
};
const vcBoardHeads = (table) => {
  table.querySelectorAll('th[data-field]').forEach((th) => {
    const f = th.dataset.field, on = f === vcBoardSort.key, want = on ? (vcBoardSort.dir === 'desc' ? 'descending' : 'ascending') : null;
    if (th.getAttribute('aria-sort') !== want) { if (want) th.setAttribute('aria-sort', want); else th.removeAttribute('aria-sort'); }
    const ar = th.querySelector('.vc-sort-ar'), g = (on ? vcBoardSort.dir : VC_BOARD_FIRST[f]) === 'desc' ? '↓' : '↑';
    if (ar && ar.textContent !== g) ar.textContent = g;
  });
};
const vcBoard = (tb) => {
  const d = vcData('snapshot');
  tb.replaceChildren();
  vcBoardHeads(tb.closest('table'));
  if (d.status !== 'ok') return;
  const cols = [...tb.closest('table').querySelectorAll('th[data-field]')].map((th) => th.dataset.field);
  const k = vcBoardSort.key, sgn = vcBoardSort.dir === 'desc' ? -1 : 1;
  const sorted = d.data.filter((r) => VC_GROUPS.includes(r.group) && r.group !== 'Collectibles' && !VC_DROPPED.has(r.id)).map((r) => [r, vcBoardKey(r, k)])
    .sort((a, b) => (a[1] == null) - (b[1] == null)
      || (a[1] == null ? 0 : a[1][0] - b[1][0] || (k === 'name' ? a[1][1].localeCompare(b[1][1]) : a[1][1] - b[1][1]) * sgn)
      || String(a[0].name).localeCompare(String(b[0].name)))
    .map((x) => x[0]);
  [sorted].forEach((rows) => {
    rows.forEach((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.id;
      cols.forEach((f) => {
        const td = document.createElement('td');
        if (f === 'name') {
          td.className = 'mk';
          td.appendChild(vcIcon(r.id, 16));
          const a = document.createElement('a'); a.href = '#card-' + r.id; a.textContent = r.name; td.appendChild(a);
        } else if (f === 'value') {
          td.className = 'r val'; td.textContent = vcValue(r);
          const st = vcStale(r);
          if (st) {
            td.classList.add('isold');
            const o = document.createElement('span'); o.className = 'vc-oldd' + (st.lvl === 'missing' ? ' miss' : '');
            o.textContent = st.lvl === 'missing' ? 'missing' : 'old · ' + vcShortDate(vcDate(st.date)); td.appendChild(o);
          }
        }
        else if (f === 'chg1d') {
          const usd = VC_UNIT[r.id] === 'usd', n = vcNum(r.chg1d), v = n == null ? null : vcRound(n, usd ? 1 : 0);
          td.className = 'r hide-s ' + (v == null ? 'flat' : v > 0 ? 'up' : v < 0 ? 'down' : 'flat');
          td.textContent = v == null ? '—' : (v > 0 ? '+' : '') + (usd ? vcF('.1f')(v) + '%' : vcF('.0f')(v) + ' pts');
          if (vcStale(r)) td.classList.add('isold');
        } else if (f === 'bang') {
          td.className = 'r hide-s bg';
          const c = VC_BANG[r.id] ? vcBangCell(r.id) : null;
          if (c) td.appendChild(c); else { td.classList.add('flat'); td.textContent = '—'; }
        } else if (f === 'heat') {
          td.className = 'r';
          const h = vcNum(r.heat);
          const s = document.createElement('span'); s.className = 'sc'; s.dataset.tip = 'score'; s.dataset.id = r.id; s.tabIndex = 0;
          const i = document.createElement('i');
          if (h != null) { const b = document.createElement('b'); b.style.left = Math.max(0, Math.min(100, h)) + '%'; b.style.setProperty('--vc-c', 'var(' + vcBand(h)[2] + ')'); i.appendChild(b); }
          const t = document.createElement('span'); t.textContent = h == null ? '—' : vcF('.0f')(vcRound(h, 0));
          if (h != null) t.style.color = vcInk(vcBand(h)[2]);
          s.append(i, t); td.appendChild(s);
        } else if (f === 'rating') {
          td.className = 'r';
          const c = document.createElement('span'); c.className = 'vc-chip'; c.textContent = r.rating || '—';
          if (r.rating) { c.dataset.tip = 'rating'; c.dataset.id = r.id; c.tabIndex = 0; }
          vcChipStyle(c, r.rating); td.appendChild(c);
        } else td.textContent = r[f] ?? '—';
        // a score or rating worked out from an old or missing price is dimmed with it
        if ((f === 'heat' || f === 'rating') && vcStale(r)) td.classList.add('isold');
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  });
};
dash.draw('board', vcBoard);
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest ? e.target.closest('.vc-board [data-sort]') : null; if (!b) return;
  const k = b.dataset.sort; if (!VC_BOARD_FIRST[k]) return;
  vcBoardSort = vcBoardSort.key === k ? { key: k, dir: vcBoardSort.dir === 'asc' ? 'desc' : 'asc' } : { key: k, dir: VC_BOARD_FIRST[k] };
  vcStore.set('vc-board-sort', JSON.stringify(vcBoardSort));
  document.querySelectorAll('[data-draw="board"]').forEach((el) => vcBoard(el));
});
// Phones: the scale stands upright (Cold at the top, Hot at the bottom) and each market gets its own row beside it
// with its score written out, instead of a tower of markers over a short bar (Nov 15, 2026).
const vcMeterTall = (el, rows, W) => {
  const n = rows.length, rowH = 40, padT = 30, padB = 30;
  const H = Math.max(360, n * rowH + padT + padB);
  const bx = 84, mx = bx + 50, clamp = (v) => Math.max(0, Math.min(100, v));
  const y = d3.scaleLinear([0, 100], [padT, H - padB]);
  // each label starts level with its score, then rows push apart just enough not to overlap
  const slot = rows.map((r) => y(clamp(r.h)));
  for (let i = 1; i < n; i++) slot[i] = Math.max(slot[i], slot[i - 1] + rowH);
  if (slot[n - 1] > H - padB) { slot[n - 1] = H - padB; for (let i = n - 2; i >= 0; i--) slot[i] = Math.min(slot[i], slot[i + 1] - rowH); }
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const g = svg.append('defs').append('linearGradient').attr('id', 'vcgradv').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  [['0%', '--vc-vlow'], ['26%', '--vc-low'], ['50%', '--vc-norm'], ['74%', '--vc-high'], ['100%', '--vc-vhigh']]
    .forEach(([o, c]) => g.append('stop').attr('offset', o).attr('style', `stop-color:var(${c})`));
  svg.append('rect').attr('x', bx - 3).attr('y', y(0)).attr('width', 6).attr('height', y(100) - y(0)).attr('rx', 3).attr('fill', 'url(#vcgradv)').attr('opacity', .9);
  [20, 40, 60, 80].forEach((t) => svg.append('line').attr('x1', bx - 5).attr('x2', bx + 5).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--color-panel)').attr('stroke-width', 2));
  const cap = (txt, yy, strong) => svg.append('text').attr('x', bx).attr('y', yy).attr('text-anchor', 'middle').attr('font-size', 10.5).attr('font-weight', 700)
    .attr('letter-spacing', '.12em').style('fill', strong ? 'var(--color-fg)' : 'var(--color-fg-muted)').text(txt);
  cap('COLD', padT - 14, true); cap('HOT', H - padB + 22, true);
  [[10, 'VERY LOW'], [30, 'LOW'], [50, 'NORMAL'], [70, 'HIGH'], [90, 'VERY HIGH']].forEach(([v, t]) => svg.append('text').attr('x', bx - 14).attr('y', y(v)).attr('dy', '0.35em')
    .attr('text-anchor', 'end').attr('font-size', 9.5).attr('font-weight', 600).attr('letter-spacing', '.1em').style('fill', 'var(--color-fg-muted)').text(t));
  rows.forEach((r, i) => {
    const yd = y(clamp(r.h)), ys = slot[i], col = 'var(' + vcBand(r.h)[2] + ')', pill = !!VC_TICK[r.id];
    const left = mx - (pill ? 21 : 16);
    svg.append('path').attr('d', `M${bx + 6},${yd} C${bx + 26},${yd} ${left - 20},${ys} ${left - 2},${ys}`).attr('fill', 'none')
      .style('stroke', 'var(--color-fg-muted)').attr('stroke-width', 1).attr('opacity', .4);
    svg.append('circle').attr('cx', bx).attr('cy', yd).attr('r', 4).style('fill', 'var(--color-panel)').style('stroke', col).attr('stroke-width', 2.5);
    const gg = svg.append('g').attr('transform', `translate(${mx},${ys})`);
    let tx = 31;
    if (pill) {
      gg.append('rect').attr('x', -21).attr('y', -15).attr('width', 42).attr('height', 30).attr('rx', 9).style('fill', 'var(--color-panel)').style('stroke', col).attr('stroke-width', 2);
      gg.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em').attr('font-size', 9.5).attr('font-weight', 800).attr('letter-spacing', '.04em').style('fill', 'var(--color-fg)').text(VC_TICK[r.id]);
    } else {
      gg.append('circle').attr('r', 16).style('fill', 'var(--color-panel)').style('stroke', col).attr('stroke-width', 2);
      const ic = gg.append('g').attr('transform', 'translate(-10,-10)').style('color', 'var(--color-fg)');
      ic.node().appendChild(vcSvg(VC_ICONS[VC_ICON_OF[r.id]], 20));
      tx = 26;
    }
    const t = gg.append('text').attr('x', tx).attr('dy', '0.35em').attr('font-size', 13);
    if (!pill && VC_SHORT[r.id]) t.append('tspan').attr('font-size', 10).attr('font-weight', 700).attr('letter-spacing', '.08em').style('fill', 'var(--color-fg-muted)').text(VC_SHORT[r.id] + '  ');
    t.append('tspan').attr('font-weight', 700).style('fill', 'var(--color-fg)').text(vcF('.0f')(vcRound(r.h, 0)));
    if (r.rating) t.append('tspan').attr('font-weight', 500).style('fill', col).text('  ' + r.rating);
  });
};
const vcMeter = (el) => {
  const d = vcData('snapshot');
  el.replaceChildren();
  if (d.status !== 'ok') return;
  // the crypto Fear & Greed index is a gauge, not a market: Bitcoin's own score stands for it here
  const rows = d.data.filter((r) => vcNum(r.heat) != null && r.group !== 'Collectibles' && !VC_DROPPED.has(r.id) && !(r.id === 'fng' && d.data.some((x) => x.id === 'btc' && vcNum(x.heat) != null))).map((r) => ({ ...r, h: vcNum(r.heat) })).sort((a, b) => a.h - b.h);
  if (!rows.length) return;
  const W = Math.max(300, el.clientWidth);
  const sec = el.closest('#meter'), tall = W < 560;
  if (sec && sec.classList.contains('vc-meter-tall') !== tall) sec.classList.toggle('vc-meter-tall', tall);
  if (tall) { vcMeterTall(el, rows, W); return; }
  const laneH = 50, gapX = 52;
  const x = d3.scaleLinear([0, 100], [24, W - 24]);
  // stack markers that would touch into higher lanes; the drawing grows to fit
  const lanesOf = [];
  rows.forEach((r) => {
    const cx = x(Math.max(0, Math.min(100, r.h)));
    let lane = 0;
    while (lanesOf.some((p) => p.lane === lane && Math.abs(p.cx - cx) < gapX)) lane++;
    lanesOf.push({ cx, lane });
  });
  const H = 30 + Math.max(2, d3.max(lanesOf, (p) => p.lane) + 1) * laneH;
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const g = svg.append('defs').append('linearGradient').attr('id', 'vcgrad');
  [['0%', '--vc-vlow'], ['26%', '--vc-low'], ['50%', '--vc-norm'], ['74%', '--vc-high'], ['100%', '--vc-vhigh']]
    .forEach(([o, c]) => g.append('stop').attr('offset', o).attr('style', `stop-color:var(${c})`));
  const barY = H - 10;
  svg.append('rect').attr('x', x(0)).attr('y', barY - 3).attr('width', x(100) - x(0)).attr('height', 6).attr('rx', 3).attr('fill', 'url(#vcgrad)').attr('opacity', .9);
  [20, 40, 60, 80].forEach((t) => svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', barY - 5).attr('y2', barY + 5).style('stroke', 'var(--color-panel)').attr('stroke-width', 2));
  const tip = vcTip(el);
  rows.forEach((r, i) => {
    const { cx, lane } = lanesOf[i];
    const cy = barY - 34 - lane * laneH;
    const col = 'var(' + vcBand(r.h)[2] + ')';
    const gg = svg.append('g').attr('transform', `translate(${cx},${cy})`);
    gg.append('line').attr('x1', 0).attr('x2', 0).attr('y1', VC_TICK[r.id] ? 15 : 34).attr('y2', barY - cy - 5).style('stroke', 'var(--color-fg-muted)').attr('stroke-width', 1).attr('opacity', .4);
    gg.append('circle').attr('cx', 0).attr('cy', barY - cy).attr('r', 4).style('fill', 'var(--color-panel)').style('stroke', col).attr('stroke-width', 2.5);
    if (VC_TICK[r.id]) {
      gg.append('rect').attr('x', -21).attr('y', -15).attr('width', 42).attr('height', 30).attr('rx', 9).style('fill', 'var(--color-panel)').style('stroke', col).attr('stroke-width', 2);
      gg.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em').attr('font-size', 9.5).attr('font-weight', 800).attr('letter-spacing', '.04em').style('fill', 'var(--color-fg)').text(VC_TICK[r.id]);
    } else {
      gg.append('circle').attr('r', 16).style('fill', 'var(--color-panel)').style('stroke', col).attr('stroke-width', 2);
      const ic = gg.append('g').attr('transform', 'translate(-10,-10)').style('color', 'var(--color-fg)');
      ic.node().appendChild(vcSvg(VC_ICONS[VC_ICON_OF[r.id]], 20));
      gg.append('text').attr('text-anchor', 'middle').attr('y', 29).attr('font-size', 9).attr('font-weight', 700).attr('letter-spacing', '.08em').style('fill', 'var(--color-fg-muted)').text(VC_SHORT[r.id] || '');
    }
    gg.on('pointerenter', () => {
      tip.hidden = false; tip.replaceChildren();
      const a = document.createElement('div'); a.className = 't'; a.textContent = r.name;
      const b = document.createElement('div'); b.textContent = vcF('.0f')(vcRound(r.h, 0)) + (r.rating ? ' · ' + r.rating : '');
      tip.append(a, b);
      const px = cx / W * el.clientWidth;
      tip.style.left = Math.min(Math.max(0, px - 60), el.clientWidth - 150) + 'px';
      tip.style.top = Math.max(0, (cy - 62) / H * el.clientHeight) + 'px';
    }).on('pointerleave', () => { tip.hidden = true; });
  });
};
dash.draw('meter', vcMeter);
const vcSpark = (el) => {
  el.replaceChildren();
  const id = el.dataset.series;
  const pts = vcSeriesOf(id);
  if (!pts.length) return;
  const last = pts[pts.length - 1].t;
  const p = pts.filter((q) => q.t >= d3.utcDay.offset(last, -(+el.dataset.days || 90)));
  const W = Math.max(140, el.clientWidth), H = 52, pad = 5;
  const x = d3.scaleUtc([p.length > 1 ? p[0].t : d3.utcDay.offset(last, -1), last], [pad, W - pad - 4]);
  const ext = d3.extent(p, (q) => q.v);
  const y = d3.scaleLinear(ext[0] === ext[1] ? [ext[0] - 1, ext[1] + 1] : ext, [H - pad, pad]);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  if (p.length > 1) {
    svg.append('path').datum(p).attr('fill', 'none').style('stroke', 'var(--color-fg)').attr('stroke-opacity', .85).attr('stroke-width', 1.6)
      .attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round').attr('d', d3.line().x((q) => x(q.t)).y((q) => y(q.v)));
  }
  const e = p[p.length - 1];
  svg.append('circle').attr('cx', x(e.t)).attr('cy', y(e.v)).attr('r', 3.5).style('fill', 'var(--vc-c, var(--color-fg))');
  if (p.length < 3) svg.append('text').attr('x', pad).attr('y', H / 2 + 4).attr('font-size', 11).style('fill', 'var(--color-fg-muted)').text('History starts today');
  const tip = vcTip(el);
  const fmtV = (v) => VC_UNIT[id] === 'usd' ? vcUSD(v) : vcF('.0f')(v);
  svg.on('pointermove', (ev) => {
    const [mx] = vcPointer(ev, W, H);
    const q = p[d3.bisector((z) => z.t).center(p, x.invert(mx))]; if (!q) return;
    tip.hidden = false; tip.replaceChildren();
    const a = document.createElement('div'); a.className = 't'; a.textContent = d3.utcFormat('%b %-d, %Y')(q.t);
    const b = document.createElement('div'); b.textContent = fmtV(q.v);
    tip.append(a, b);
    tip.style.left = Math.min(Math.max(0, x(q.t) / W * el.clientWidth - 44), el.clientWidth - 112) + 'px'; tip.style.top = '-40px';
  }).on('pointerleave', () => { tip.hidden = true; });
};
dash.draw('spark', vcSpark);
// one line by default; the full write-up behind a tap, only when there is more to say
const vcFirstSentence = (t) => { const m = String(t || '').match(/^.*?[.!?](?=\s+[A-Z0-9$]|$)/); return m ? m[0] : String(t || ''); };
const vcExpand = (short, full, cls) => {
  const s = String(short || vcFirstSentence(full)).trim(), f = String(full || '').trim();
  const norm = (x) => x.replace(/[.\s]+$/, '');
  if (!f || norm(f) === norm(s)) { const d = document.createElement('div'); d.className = 'vc-x plain' + (cls ? ' ' + cls : ''); d.textContent = s; return d; }
  const det = document.createElement('details'); det.className = 'vc-x' + (cls ? ' ' + cls : '');
  const sm = document.createElement('summary'); const sp = document.createElement('span'); sp.textContent = s;
  sm.appendChild(sp);
  sm.insertAdjacentHTML('beforeend', '<svg class="vc-fold-chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
  const p = document.createElement('p'); p.textContent = f;
  det.append(sm, p); return det;
};
dash.draw('today', (el) => {
  const d = vcData('summary');
  el.replaceChildren();
  if (vcWait(el, 'summary')) return;
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  d.data.filter((r) => r.kind === 'para').sort((a, b) => (+a.n) - (+b.n))
    .forEach((r) => el.appendChild(vcExpand(r.short, r.text, 'story')));
  if (!el.childNodes.length) el.textContent = '—';
});
const vcPickList = (rows, none) => {
  const list = document.createElement('div'); list.className = 'vc-picklist';
  if (!rows.length) {
    const p = document.createElement('div'); p.className = 'vc-pick'; const s = document.createElement('span'); s.textContent = none || 'Nothing stands out today.';
    p.appendChild(s); list.appendChild(p); return list;
  }
  rows.forEach((r) => {
    const p = document.createElement('div'); p.className = 'vc-pick';
    const b = document.createElement('b'); b.textContent = r.name || '';
    p.append(b, vcExpand(r.short, r.text, 'sub')); list.appendChild(p);
  });
  return list;
};
// Coldest and hottest markets, and the best game buys and sells: one block per group. Markets stopped being buys and
// sells on Dec 22, 2026; a write-up from before then still shows its own rows.
dash.draw('pickgroups', (el) => {
  const d = vcData('summary');
  el.replaceChildren();
  if (vcWait(el, 'summary') || d.status !== 'ok') return;
  const all = d.data.filter((r) => r && ['buy', 'sell', 'cold', 'hot'].includes(r.kind)).sort((a, b) => (+a.n) - (+b.n));
  const SIDES = { buy: ['Best buys', '--vc-vlow', 'Nothing stands out today.'], sell: ['Best sells', '--vc-vhigh', 'Nothing stands out today.'],
    cold: ['Coldest', '--vc-vlow', 'No market is very cold today.'], hot: ['Hottest', '--vc-vhigh', 'No market is very hot today.'] };
  const col = (side, rows) => {
    const w = document.createElement('div'); const h = document.createElement('h3');
    const dot = document.createElement('span'); dot.style.background = 'var(' + SIDES[side][1] + ')';
    h.append(dot, document.createTextNode(SIDES[side][0]));
    w.append(h, vcPickList(rows.filter((r) => r.kind === side), SIDES[side][2]));
    return w;
  };
  const sidesOf = (g, rows) => g === 'markets' && !rows.some((r) => r.kind === 'buy' || r.kind === 'sell') ? ['cold', 'hot'] : ['buy', 'sell'];
  const only = el.dataset.group || '';
  const groups = VC_PICK_GROUPS.filter(([g]) => !only || g === only).map(([g, name, what]) => [g, name, what, all.filter((r) => vcRowGroup(r) === g)]).filter((x) => only || x[3].length);
  if (!groups.length) { const box = document.createElement('div'); box.className = 'vc-picks'; box.append(...sidesOf(only, []).map((x) => col(x, []))); el.appendChild(box); return; }
  groups.forEach(([g, name, what, rows]) => {
    const box = document.createElement('div'); box.className = 'vc-picks'; box.dataset.group = g;
    const lab = document.createElement('p'); lab.className = 'vc-pg-name';
    const b = document.createElement('b'); b.appendChild(vcTipSpan('pg_' + g, name));
    const sp = document.createElement('span'); sp.textContent = ' · ' + what;
    lab.append(b, sp);
    box.append(lab, ...sidesOf(g, rows).map((x) => col(x, rows)));
    el.appendChild(box);
  });
});
// Moon shots: a ranked list, #1 the pick Claude is most sure of. One line each; tap for the case and the numbers.
dash.draw('longshots', (el) => {
  const d = vcData('summary');
  el.replaceChildren();
  if (vcWait(el, 'summary') || d.status !== 'ok') return;
  const rows = d.data.filter((r) => r.kind === 'moonshot').sort((a, b) => (+a.n) - (+b.n));
  if (!rows.length) { const p = document.createElement('p'); p.className = 'vc-empty'; p.textContent = 'Nothing worth the risk right now.'; el.appendChild(p); return; }
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const CHEV = '<svg class="vc-fold-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const head = mk('div', 'vc-moon-head');
  const sp = mk('span', 'r'); sp.appendChild(vcTipSpan('spotted', 'Since'));
  head.append(mk('span', 'rk', '#'), mk('span', null, 'Pick'), mk('span', 'r', 'Below high'), sp, mk('span', 'r nx', 'Next'), mk('span'));
  el.appendChild(head);
  rows.forEach((r, i) => {
    const price = vcNum(r.price) || 0, high = vcNum(r.high) || 0, spot = vcNum(r.spot_price) || 0;
    const det = mk('details', 'vc-moon'); det.dataset.key = r.ticker || r.name;
    const sm = mk('summary');
    const nmw = mk('span', 'nmw');
    const nm = mk('b', null, r.ticker ? r.name : String(r.name || '').split(' · ')[0]);
    if (r.ticker) nm.append(' ', mk('span', 'tk', r.ticker));  // the space lets the ticker wrap on a phone
    nmw.append(nm);
    const below = price > 0 && high > 0 ? Math.round((1 - price / high) * 100) : null;
    const bh = mk('span', 'r bh', below == null ? '—' : below > 0 ? below + '%' : 'At high');
    const ch = spot > 0 && price > 0 ? (price / spot - 1) * 100 : null;
    const sc = mk('span', 'r sp ' + vcCls(ch), ch == null ? '—' : vcFmt(ch, 'spct'));
    const nx = mk('span', 'r nx', r.next || '');
    const cv = mk('span', 'cv'); cv.insertAdjacentHTML('beforeend', CHEV);
    sm.append(mk('span', 'rk', String(vcNum(r.n) || i + 1)), nmw, bh, sc, nx, cv);
    if (r.text) sm.appendChild(mk('span', 'why', r.text));
    det.appendChild(sm);
    const body = mk('div', 'vc-moon-body');
    const line = (label, text) => { const q = mk('p'); q.append(mk('span', 'lbl', label), document.createTextNode(text)); body.appendChild(q); };
    if (r.next) body.appendChild(mk('p', 'nxs', 'Next: ' + r.next));
    line('Against', r.risk || '');
    if (r.more_for) line('The case for', r.more_for);
    if (r.more_against) line('The case against', r.more_against);
    const meta = mk('div', 'vc-moon-meta');
    if (r.since) meta.appendChild(mk('span', null, 'Spotted ' + r.since + (spot > 0 ? ' at ' + vcUSD(spot) : '')));
    if (price > 0) meta.appendChild(mk('span', null, 'Now ' + vcUSD(price) + (r.price_date ? ' (' + vcDay(r.price_date) + ')' : '')));
    if (high > 0 && price > 0) meta.appendChild(mk('span', null, 'High ' + vcUSD(high) + (r.high_date ? ' (' + vcMonthLabel(r.high_date) + ')' : '') + (high > price ? ', ' + vcFmt((high / price - 1) * 100, 'spct').replace(/\.\d%$/, '%') + ' away' : '')));
    if (r.link && /^https:\/\/(www\.)?robinhood\.com\//.test(r.link)) {
      const a = mk('a', 'vc-rh', 'Robinhood'); a.href = r.link; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.insertAdjacentHTML('beforeend', '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>');
      meta.appendChild(a);
    }
    body.appendChild(meta);
    det.appendChild(body);
    el.appendChild(det);
  });
});
dash.draw('moonrec', (el) => {
  el.replaceChildren();
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const lab = mk('span', 'lbl'); lab.appendChild(vcTipSpan('moonrec', 'Record')); el.appendChild(lab);
  const busy = vcBusy('picks');
  if (busy) { el.appendChild(mk('span', 'sub', busy)); return; }
  const rows = vcMoons();
  if (!rows.length) { el.appendChild(mk('span', 'sub', 'Starts with the next update')); return; }
  // the fixed 30-day check once any pick has reached it; until then, the record so far
  let key = 'beat30', mv = 'd30_pct', vv = 'd30_voo', when = 'after 30 days';
  let judged = rows.filter((r) => r.beat30 != null);
  if (!judged.length) { key = 'beat'; mv = 'since_pct'; vv = 'voo_pct'; when = 'so far'; judged = rows.filter((r) => r.beat != null); }
  if (!judged.length) { el.appendChild(mk('span', 'sub', rows.length + ' tracked · first result after the next market close')); return; }
  const beat = judged.filter((r) => r[key]).length;
  el.appendChild(mk('span', 'big ' + (beat * 2 > judged.length ? 'up' : beat * 2 < judged.length ? 'down' : 'flat'), beat + ' of ' + judged.length));
  el.appendChild(mk('span', 'txt', 'beat the S&P 500 ' + when));
  const avg = (k) => judged.reduce((a, r) => a + (+r[k] || 0), 0) / judged.length;
  const a = avg(mv), v = avg(vv);
  const s = mk('span', 'sub'); s.append('avg ', mk('b', a > v ? 'up' : a < v ? 'down' : 'flat', vcFmt(a, 'spct')), ' vs ' + vcFmt(v, 'spct'));
  el.appendChild(s);
});
dash.draw('moontable', (tb) => {
  tb.replaceChildren();
  if (vcWait(tb, 'picks')) return;
  const rows = vcMoons().slice().sort((a, b) => (a.open !== b.open ? (a.open ? -1 : 1) : String(b.start).localeCompare(String(a.start))));
  const td = (tr, cls, text) => { const c = document.createElement('td'); if (cls) c.className = cls; if (text != null) c.textContent = text; tr.appendChild(c); return c; };
  if (!rows.length) { const tr = document.createElement('tr'); td(tr, 'flat', 'None yet').colSpan = 4; tb.appendChild(tr); return; }
  // one cell per check: the pick's move (green if it beat the S&P 500, red if not) over the S&P's move
  const cell = (tr, m, v, b, due) => {
    const c = td(tr, 'r mv');
    if (m == null) { c.classList.add('flat'); c.textContent = due ? vcDay(due) : '—'; return; }
    const top = document.createElement('span'); top.className = b == null ? 'flat' : b ? 'good' : 'bad'; top.textContent = vcFmt(+m, 'spct');
    const sp = document.createElement('span'); sp.className = 'sp'; sp.textContent = 'vs ' + vcFmt(v == null ? null : +v, 'spct');
    c.append(top, sp);
  };
  rows.forEach((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r.id;
    const nm = td(tr, 'name', r.name || r.ticker);
    if (r.ticker && r.ticker !== r.name) { const k = document.createElement('span'); k.className = 'tk'; k.textContent = r.ticker; nm.appendChild(k); }
    const when = document.createElement('span'); when.className = 'left';
    when.textContent = !r.open && r.end ? vcDay(r.start) + ' \u2013 ' + vcDay(r.end) : 'since ' + vcDay(r.start);
    nm.appendChild(when);
    cell(tr, r.since_pct, r.voo_pct, r.beat, null);
    const due = (d) => d3.utcFormat('%Y-%m-%d')(new Date(+vcDate(r.start) + d * 864e5));
    cell(tr, r.d30_pct, r.d30_voo, r.beat30, r.due30 || due(30));
    cell(tr, r.d90_pct, r.d90_voo, r.beat90, r.due90 || due(90));
    tb.appendChild(tr);
  });
});
dash.draw('dots', (el) => {
  const d = vcData('summary');
  el.replaceChildren();
  if (vcWait(el, 'summary') || d.status !== 'ok') return;
  const rows = d.data.filter((r) => r.kind === 'dot').sort((a, b) => (+a.n) - (+b.n));
  if (!rows.length) { const p = document.createElement('p'); p.className = 'vc-empty'; p.textContent = 'Nothing stood out today.'; el.appendChild(p); return; }
  rows.forEach((r) => {
    const row = document.createElement('div'); row.className = 'vc-dot';
    const body = document.createElement('div');
    const b = document.createElement('b'); b.textContent = r.name || '';
    if (r.since) { const s = document.createElement('span'); s.className = 'since'; s.textContent = String(r.since).replace(/, \d{4}$/, ''); s.title = 'Spotted ' + r.since; b.appendChild(s); }
    body.append(b, vcExpand(r.short, r.text, 'sub'));
    row.append(document.createElement('i'), body);
    el.appendChild(row);
  });
});
dash.draw('idea', (el) => {
  const d = vcData('summary');
  el.replaceChildren();
  const r = d.status === 'ok' ? d.data.find((x) => x.kind === 'idea') : null;
  vcOff(el, !r);
  if (!r) return;
  const b = document.createElement('b'); b.textContent = 'Idea for you to OK';
  el.append(b, vcExpand(r.short, r.text, 'sub'));
});
// a collectible whose page failed today keeps its last price; say how old it is
const vcSeen = (r) => {
  if (vcNum(r.price) == null) return 'no recent price';
  const d = r.last_seen || (String(r.price_type || '').match(/last seen (\d{4}-\d{2}-\d{2})/) || [])[1];
  return d ? 'last seen ' + vcDay(d) : 'old price';
};
// an item's heat: the score the game picks use, 60% its gap to its own 12-month average, 40% its move in a month
const vcItemHeat = (r) => {
  const st = vcNum(r && r.stretch), mo = vcNum(r && r.mom1);
  if (st == null || mo == null) return null;
  const c = (v) => Math.max(-1, Math.min(1, v));
  return 0.6 * (50 + 50 * c(st / 25)) + 0.4 * (50 + 50 * c(mo / 10));
};
const VC_BASKET_TOP = 10;
// how many items (games or boxes, not copies) a basket holds
const vcBasketCount = (mk) => { const d = vcData('basket'); if (d.status !== 'ok' || !Array.isArray(d.data)) return null; const n = new Set(d.data.filter((r) => r && r.market === mk).map((r) => String(r.id).split(':')[0])).size; return n || null; };
const vcBasketAll = new Map();  // market -> true when the full list is open
const vcBasket = (tb) => {
  const d = vcData('basket');
  tb.replaceChildren();
  if (vcWait(tb, 'basket') || d.status !== 'ok') return;
  const fields = [...tb.closest('table').querySelectorAll('th[data-field]')].map((th) => [th.dataset.field, th.className]);
  const mk = tb.dataset.market;
  const rows = d.data.filter((r) => r.market === mk);
  const heat = new Map(rows.map((r) => [r, vcItemHeat(r)]));
  const hot = rows.filter((r) => heat.get(r) != null).sort((a, b) => heat.get(b) - heat.get(a) || String(a.name).localeCompare(String(b.name)));
  const rest = rows.filter((r) => heat.get(r) == null).sort((a, b) => String(a.name).localeCompare(String(b.name)) || String(a.sub || '').localeCompare(String(b.sub || '')));
  const maxLog = Math.max(1, ...rows.map((r) => vcNum(r.multiple) ? Math.log2(Math.max(1, vcNum(r.multiple))) : 0));
  const full = vcBasketAll.get(mk) === true;
  const split = hot.length > 2 * VC_BASKET_TOP;
  const band = (label, sub) => {
    const tr = document.createElement('tr'); tr.className = 'grp';
    const td = document.createElement('td'); td.colSpan = fields.length;
    const b = document.createElement('b'); b.appendChild(vcTipSpan('itemheat', label));
    const sp = document.createElement('span'); sp.textContent = sub;
    td.append(b, sp); tr.appendChild(td); tb.appendChild(tr);
  };
  const add = (r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r.id;
    const stale = !!r.stale || vcNum(r.price) == null;
    if (stale) tr.classList.add('stale');
    fields.forEach(([f, cls]) => {
      const td = document.createElement('td');
      if (cls.includes('hide-s')) td.classList.add('hide-s');
      const v = r[f];
      if (f === 'name') {
        // every sports box is a hobby box (the table says so), so the name drops it
        td.classList.add('name'); td.textContent = v == null ? '—' : (r.market === 'sports' ? String(v).replace(/ hobby box$/i, '') : v);
        // on phones the condition column is hidden, so it rides under the game's name
        if (r.market === 'retro' && r.sub) { const c = document.createElement('span'); c.className = 'cond'; c.textContent = r.sub; td.appendChild(c); }
        if (stale) { const s = document.createElement('span'); s.className = 'seen'; s.textContent = vcSeen(r); td.appendChild(s); }
      }
      else if (f === 'launch_price' || f === 'price') { td.classList.add('r'); td.textContent = vcUSD(v); }
      else if (f === 'multiple') {
        td.classList.add('r');
        const n = vcNum(v);
        if (n == null) td.textContent = '—';
        else {
          const s = document.createElement('span'); s.className = 'vc-mult';
          const i = document.createElement('i'); i.style.width = Math.round(4 + 40 * Math.log2(Math.max(1, n)) / maxLog) + 'px';
          i.style.background = stale ? 'var(--color-fg-muted)' : n < 1 ? 'var(--vc-vlow)' : n < 2 ? 'var(--vc-norm)' : 'var(--vc-high)';
          const t = document.createElement('span'); t.textContent = vcFmt(n, 'mult');
          s.append(i, t); td.appendChild(s);
        }
      } else if (f === 'trend' || f === 'mom1' || f === 'chg1y') { td.classList.add('r', vcCls(v)); td.textContent = vcFmt(v, 'spct'); }
      else if (f === 'stretch') { td.classList.add('r'); td.textContent = vcFmt(v, 'spct'); }
      else if (f === 'per_day') { td.classList.add('r'); const n = vcNum(v); td.textContent = n == null ? '—' : vcF(n > 0 && n < 0.1 ? '.2f' : '.1f')(n); }
      else td.textContent = v ?? '—';
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  };
  if (split && !full) {
    band('Hottest ' + VC_BASKET_TOP, ' · furthest over their usual price and rising');
    hot.slice(0, VC_BASKET_TOP).forEach(add);
    band('Coldest ' + VC_BASKET_TOP, ' · furthest under their usual price and falling');
    hot.slice(-VC_BASKET_TOP).reverse().forEach(add);
  } else {
    hot.forEach(add);
    rest.forEach(add);
  }
  const wrap = tb.closest('.vc-tablewrap'); if (wrap) wrap.classList.toggle('vc-scroll', full && rows.length > 30);
  if (split) {
    const tr = document.createElement('tr'); tr.className = 'more';
    const td = document.createElement('td'); td.colSpan = fields.length;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'vc-more';
    btn.textContent = full ? 'Show only the 10 hottest and coldest' : 'Show all ' + rows.length;
    btn.setAttribute('aria-expanded', full ? 'true' : 'false');
    btn.addEventListener('click', () => {
      vcBasketAll.set(mk, !full);
      vcBasket(tb);
      const nb = tb.querySelector('.vc-more'); if (nb) nb.focus({ preventScroll: true });
      if (full) { const sec = tb.closest('.vc-basket'); if (sec && sec.getBoundingClientRect().top < 0) sec.scrollIntoView({ block: 'start' }); }
    });
    td.appendChild(btn); tr.appendChild(td); tb.appendChild(tr);
  }
};
dash.draw('basket', vcBasket);
dash.draw('bcount', (el) => { const n = vcBasketCount(el.dataset.market); if (n) el.textContent = String(n); });

// ---------------------------------------------------------------- hover notes
const VC_TEXT = {
  ratinghdr: ['Rating', 'The band the score falls in: Very low 0 to 19, Low 20 to 39, Normal 40 to 59, High 60 to 79, Very high 80 to 100.', "Green is cold, red is hot. It describes the market; it doesn't say where the price goes next. Hover a market's rating for what it means there."],
  score: ['Score', "Out of 100: how a market feels next to its own past 3 years. 0 is the coldest, 100 the hottest. Hover a market's score to see what goes into it."],
  flips: ['Flip price', "Where this market's rating would change: at its next close for a stock, at the price right now for a coin.", 'It holds for one day. It shifts a little each day as the past month and year move on.'],
  btcwatch: ['Bottom watch', "This slump next to Bitcoin's four deepest since 2010, on daily closes. The low so far is the lowest close since the top, and it stands until a lower one comes.", 'Earlier lows count from 40% under the top. A bottom is only sure once a new record follows.'],
  rsi: ['RSI, the Relative Strength Index', "J. Welles Wilder's 1978 gauge of how hard a price has moved. It compares the average size of up days with down days over the last 14 days, on a 0 to 100 scale: under 30 means a sharp fall, over 70 a fast climb.", "Where it comes from: Claude's script works it out each morning from stored daily closes (Yahoo Finance for the past, then Public.com for stocks and Coinbase or CoinGecko for crypto)."],
  range: ['Place in the one-year range', "Where today's price sits between the past year's lowest close (0%) and highest close (100%)."],
  range_ipo: ['Place in the range since the IPO', "Where today's price sits between the lowest close (0%) and highest close (100%) since SpaceX listed in June."],
  ma: ['Gap to the 200-day average', "How far today's price sits over or under its average close of the last 200 trading days (for crypto, the last 200 days)."],
  ma_ipo: ['Gap to the average since the IPO', "How far today's price sits over or under its average close since SpaceX listed in June."],
  cnnfg: ['CNN Fear & Greed Index', "CNN's daily reading of the US stock market's mood, 0 to 100, from seven equal parts: S&P 500 momentum against its 125-day average, stocks at 52-week highs against lows, volume in rising against falling stocks, put against call options, junk bond demand, the VIX against its 50-day average, and stocks against bonds as a safe haven.", "Where it comes from: CNN's own data feed, read each morning."],
  fng: ['Fear & Greed index', "alternative.me's daily reading of the crypto mood, 0 to 100. It blends Bitcoin's volatility (25%), trading momentum and volume (25%), social media (15%), Bitcoin's share of the crypto market (10%) and Google searches (10%); a survey part (15%) is paused.", 'Where it comes from: the official alternative.me feed, read each morning.'],
  mom: ['Move in a month', "The change since PriceCharting's price about 30 days ago. On the card, the middle value across the basket."],
  avg12: ['Gap to the 12-month average', "The 12-month average is the average of the last 12 month-end prices, a steady read of an item's usual price. The gap shows how far today's price runs over or under it. On the card, the middle value across the basket."],
  ipo: ['Since IPO', "An IPO is the day a company's shares first go on sale to the public. SpaceX listed on June 12, 2026, at $135, so its changes run from then."],
  cond: ['Condition', 'Loose means the cartridge or disc alone. CIB means complete in box: the game with its box and manual.'],
  type: ['Type', 'A booster box holds 36 sealed packs. An Elite Trainer Box holds about 9 packs plus extras like sleeves and dice.'],
  launch_hdr: ['Launch', 'The price when the box first came out: its US list price.'],
  released: ['Released', 'The month the set first came out.'],
  avgmove: ['Avg move', 'The average price change over the period after each reading, across every reading in that band.'],
  rose: ['Rose', 'How often the price ended the period higher than where it started.'],
  few: ['Few cases', 'Under 30 cases in the tests: too few to judge. Read the row as a hint, not a finding.'],
  count: ['How many', 'How many readings fell in that band. Daily readings overlap, so many days can share one stretch of the market; month counts are cleaner.'],
  fixed: ['Fixed lines', 'Each gauge is turned into a score the same way every day, against set limits, rather than against how the asset behaved last year.'],
  mood: ['Mood gauge', "A read of how hot or cold a market feels, like a Fear & Greed index. It describes the market; it doesn't tell you when to buy or sell."],
  ranked: ['Ranked against its own past', "Each part is compared with the same reading on every day of that market's past 3 years. Lower than on all of them gives 0, higher than on all of them gives 100. A calm market and a jumpy one are each held to their own normal."],
  downdays: ['Down days', "The size of the falls over the past month's trading days (30 days for coins). Sharp falls count as cold, calm days as hot."],
  sp500: ['S&P 500', 'An index of 500 of the biggest US companies, the usual yardstick for the stock market as a whole.'],
  etf: ['Fund (ETF)', 'An exchange-traded fund: a basket you buy and sell like a single stock. VOO holds the S&P 500 companies, GLD holds gold, SLV holds silver, and CPER tracks copper prices.'],
  longshot: ['Moon shots', "The ten most undervalued assets Claude has found outside this page, where a win could pay several times what a loss would cost. Ranked by how sure Claude is: #1 is its strongest case. A pick keeps its place until news changes the case. Most moon shots fail; one win can pay for several misses.", 'Picked from news and price searches, not scored. Tap a pick for the case for and against. The record below checks each one against the S&P 500.'],
  record: ['Are the picks working?', 'Every game buy and sell, checked 3 months after it was first listed, with a second look at 6. A buy is right if the price rose, a sell if it fell. The markets group holds the buys made before Dec 22, 2026, each checked after 30 days; since then markets are listed as cold or hot, not as buys and sells.', 'The yardstick shows what simply holding did over the same days: the S&P 500 for markets, the whole N64 and GameCube baskets for games.'],
  pg_markets: ['Markets', 'The coldest and hottest crypto and stock, listed only at Very low (under 20) or Very high (80 and up). These are facts, not calls: in the tests neither end said which way prices went next. Tap one for what followed in its own past.'],
  rec_markets: ['Markets', 'The market buys made before Dec 22, 2026. Each is judged 30 days after it was first listed. No new ones are added.'],
  pg_collectibles: ['Collectibles', 'Single games far under or over their own 12-month average, up to three a side, one copy per game. Their record is kept apart and judged after 3 months, with a second look at 6.', "Why longer: games sell slowly, the edge in the tests built over months, and eBay's fee of about 13% plus shipping eats a quick flip."],
  itemheat: ['Hottest and coldest', "Each item's heat: 60% its gap to its own 12-month average, 40% its move over the past month. It is the same score the game picks use: 30 or under is a buy, 70 or over a sell.", 'Items without enough price history yet show only in the full list.'],
  gamesyard: ['All games', 'What the whole N64 and GameCube baskets did over the same months as the picks: an even split across every game. It shows how the market moved without picking.'],
  callway: ['In the call\u2019s direction', 'The average move with the call\u2019s sign: a buy that rose 5% counts +5%, a sell that fell 5% also counts +5%. Above zero means the calls made money on paper.'],
  tohigh: ['To high', 'How much the price would have to rise to get back to its high from the past five years.'],
  spotted: ['Since spotted', 'The change in price since Claude first listed it here.'],
  moonrec: ['Record', 'Each moon shot against the same money in the S&P 500 (VOO) over the same days. The headline uses the fixed 30-day check once picks reach it, so dropping a loser early can\u2019t help the record; before then it shows the record so far.', 'Averages give each pick the same weight.'],
  dots: ['Connecting dots', "Patterns Claude spots across everything on this page and its history, checked against the numbers. One can stay up for days while it still holds.", 'Some days have none.'],
  board: ['At a glance', 'Score out of 100 and the rating it earns. Green is cold, red is hot.', 'Click a heading to sort by it, again to flip. It starts coldest first.'],
  meter: ['Cold or hot', 'Each market on one scale, from cold to hot, next to its own past 3 years. Hover a marker for its score.'],
  basket_pokemon: ['Pokémon sealed (English)', 'Every English main-set booster box since 2020, plus the Elite Trainer Box of each special set (those have no booster box): 40 in all. Launch is the US list price, shown but not scored.', "Prices are PriceCharting's, built from eBay sales; the changes compare with its month-end prices."],
  basket_retro: ['N64 & GameCube (used)', "136 games, loose and complete in box: PriceCharting's most popular on each console, minus hardware and variant editions.", "Prices come from PriceCharting, built from eBay sales; the changes compare with its month-end prices."],
  rebal: ['Rebalanced', "At each month end the basket's money is moved around so every item holds an equal share again."],
  breadth: ['Games rising', "The share of the basket's games whose price rose over the past month. Flat ones count half."],
  breadth_box: ['Boxes rising', "The share of the basket's boxes whose price rose over the past month. Flat ones count half."],
  pace: ['Sales a day', "PriceCharting's own count of eBay sales a day. On the card, the total across the basket. Shown, not scored."],
  launch: ['Times launch price', "Today's price divided by its US list price at release. Shown, not scored."],
  asks: ['Retailer asks', "Waxstat's average asking price at online card stores, not a sold price. Real sales often run lower."],
  b_mom: ['1 month', "The change since this item's price about 30 days ago."],
  b_1y: ['1 year', "The change since this item's price a year ago."],
  k10: ['10k Relay', '$10,000 put in at the start of the range and held. Hover a line or row to pick it out; click to select it and see its numbers, and click again to clear.', 'Details sit under Context below the table.'],
  bangs: ['BANGs', "A BANG means a big move: a market closed 30% or more above or below its last BANG, or set its first all-time high in 3 months or more. The count started on Oct 31, 2026, when VIBE CHECK started. They're rare: about 29 a year across all 13 markets, going by the last three years of prices.", 'On closing prices. Your phone gets the same from live prices, checked four times a day.'],
  showtimes: ['Showtimes', 'Only the biggest dated events ahead that touch something on this page. No routine news.'],
  report: ['Report card', "How each market did over one calendar month, best first, graded against the S&P 500 (VOO) that month: A beat it by 10 points or more, B by 3 to 10, C came within 3, D trailed by 3 to 10, F by more.", 'Use the arrows for earlier months.'],
  grade: ['Grade', 'Against the S&P 500 that month: A beat it by 10 points or more, B by 3 to 10, C came within 3, D trailed by 3 to 10, F by more.'],
  longchg: ['5 and 10 years', 'The change in price over the past 5 and 10 years. Before the daily history starts, prices are month-end closes.'],
  right: ['Right', 'A buy counts as right if the price rose over the time after it was picked, 30 days for markets and 3 months for collectibles; a sell, if it fell.', 'Luck alone: how often each asset moved the call\u2019s way over the same length of time in the three years before, averaged over the picks. Prices rise in most months, so a buy can be right more than half the time by chance. Beating this number is what counts.'],
};
const VC_BAND_RANGE = { 'Very low': '0 to 19', 'Low': '20 to 39', 'Normal': '40 to 59', 'High': '60 to 79', 'Very high': '80 to 100' };
const VC_BAND_MEAN = { 'Very low': 'Among the coldest days of its past 3 years.', 'Low': 'Colder than usual for its past 3 years.', 'Normal': 'Near the middle of its past 3 years.', 'High': 'Hotter than usual for its past 3 years.', 'Very high': 'Among the hottest days of its past 3 years.' };
const VC_BAND_SPCX = { 'Very low': 'Far under its usual level, after a hard fall.', 'Low': 'Under its usual level.', 'Normal': 'Near its usual level.', 'High': 'Over its usual level.', 'Very high': 'Far over its usual level, after a strong run.' };
const VC_BAND_FNG = { 'Very low': 'Deep fear.', 'Low': 'Fear.', 'Normal': 'Neither fear nor greed.', 'High': 'Greed.', 'Very high': 'Deep greed.' };
const VC_BAND_COLL = { 'Very low': 'Prices far under their usual level.', 'Low': 'Prices under their usual level.', 'Normal': 'Prices near their usual level.', 'High': 'Prices over their usual level.', 'Very high': 'Prices far over their usual level.' };
const VC_BAND_COLOR = { 'Very low': 'Green means cold.', 'Low': 'Light green means cool.', 'Normal': '', 'High': 'Orange means warm.', 'Very high': 'Red means hot.' };
const VC_TESTED = {
  stock: { 'Very low': "In the tests, prices were higher a month later about as often as after any other day: a low score doesn't mean a rise is near.", 'Low': 'In the tests, about an ordinary month followed.', 'Normal': 'In the tests, about an ordinary month followed.', 'High': 'In the tests, about an ordinary month followed.', 'Very high': "In the tests, about an ordinary month followed: a high score doesn't mean a fall is near." },
  fng: { 'Very low': 'In the tests, Bitcoin was lower a month after deep fear began more often than higher, but only a few such spells are on record.', 'Low': 'In the tests, about an ordinary month followed for Bitcoin.', 'Normal': 'In the tests, about an ordinary month followed for Bitcoin.', 'High': 'In the tests, about an ordinary month followed for Bitcoin.', 'Very high': 'Too few readings this high in the tests to say.' },
};
const VC_BAND_ID = { 'Very low': 'vlow', 'Low': 'low', 'Normal': 'norm', 'High': 'high', 'Very high': 'vhigh' };
const vcTestedNote = (key, band) => {
  const blk = { stock: 'stocks', fng: 'fng' }[key]; if (!blk || !VC_BAND_ID[band]) return null;
  const d = vcData('evidence'); if (d.status !== 'ok') return null;
  const r = d.data.find((x) => x.id === blk + '-' + VC_BAND_ID[band]);
  return r && r.note ? r.note : null;
};
const VC_TESTED_ALL = {
  spcx: 'SpaceX has traded only since June, too short to test. Treat it as a rough guide.',
  retro: 'A mood gauge for the whole market. The tested signal is in single games, which drive the picks.',
  pokemon: 'A mood gauge only. In the tests, hot boxes kept rising, so this is not a buy or sell call.',
  sports: 'A mood gauge only. Sold prices for sports boxes are thin, and the tests on them are too small to trust yet.',
};
const VC_KEY = { btc: 'stock', fng: 'fng', cnnfg: 'cnnfg', sol: 'stock', tsla: 'stock', googl: 'stock', amzn: 'stock', coin: 'stock', nvda: 'stock', ceg: 'stock', spcx: 'spcx', retro: 'retro', pokemon: 'pokemon', sports: 'sports' };
const VC_SCORE = {
  stock: 'Four equal parts, each ranked against its own past 3 years: RSI, place in the one-year range, gap to the 200-day average, and how sharp the past month\u2019s down days were. 0 is the coldest, 100 the hottest.',
  spcx: 'From RSI, place in the range since the June IPO and the gap to the average since then, on fixed lines: too little past yet to rank it against. Higher means hotter.',
  fng: "alternative.me's daily index. Higher means more greed.",
  retro: "Across {n} games, loose and boxed: the typical game's gap to its own 12-month average (about half), the typical move over the past month (about a third) and the share of games rising.",
  pokemon: "Across {n} boxes: the typical box's gap to its own 12-month average (about half), the typical move over the past month (about a third) and the share of boxes rising.",
  sports: "Across {n} boxes: the typical box's gap to its own 12-month average (about half), the typical move over the past month (about a third) and the share of boxes rising.",
  cnnfg: "CNN's daily index, used as is. Higher means more greed.",
};
const vcSnapRow = (id) => { const d = vcData('snapshot'); return d.status === 'ok' ? d.data.find((r) => r.id === id) || null : null; };
const vcTipContent = (el) => {
  const k = el.dataset.tip, id = el.dataset.id;
  if (k === 'rating' || k === 'band') {
    const r = id ? vcSnapRow(id) : null;
    const band = el.dataset.band || (r && r.rating) || el.textContent.trim();
    if (!VC_BAND_RANGE[band]) return null;
    const key = id ? VC_KEY[id] : null;
    const mean = (key === 'fng' || key === 'cnnfg') ? VC_BAND_FNG[band] : (key === 'retro' || key === 'pokemon' || key === 'sports') ? VC_BAND_COLL[band] : key === 'spcx' ? VC_BAND_SPCX[band] : VC_BAND_MEAN[band];
    const out = [band + ' · ' + VC_BAND_RANGE[band], (mean + ' ' + VC_BAND_COLOR[band]).trim()];
    if (key) out.push(vcTestedNote(key, band) || (VC_TESTED[key] && VC_TESTED[key][band]) || VC_TESTED_ALL[key] || '');
    else out.push("Hover a market's rating for what this band has meant there.");
    return out;
  }
  if (k === 'bang') {
    const b = id ? vcBang(id) : null; if (!b) return VC_TEXT.bangs;
    const ev = b.last, out = [b.name + ' \u00b7 ' + (ev ? vcBangWord(ev) : 'No BANG yet')];
    if (!ev) out.push('No BANG since the count started at ' + vcBangUsd(b.ref) + ' on ' + vcDayT(b.refT) + '.');
    else if (ev.record) out.push('Closed at a new all-time high, ' + vcBangUsd(ev.price) + ', on ' + vcDayT(ev.t) + ': its first in 3 months or more.');
    else out.push('Closed at ' + vcBangUsd(ev.price) + ' on ' + vcDayT(ev.t) + ', ' + Math.round(Math.abs(ev.move) * 100) + '% ' + (ev.dir === 'up' ? 'above' : 'below')
      + ' its last BANG price (' + vcBangUsd(ev.from) + ' on ' + vcDayT(ev.fromT) + ').');
    out.push('The next BANG: a close at ' + vcBangUsd(b.up) + ' or ' + vcBangUsd(b.down) + ', 30% from ' + vcBangUsd(b.ref) + ', or a new record over ' + vcBangUsd(b.ath) + '.');
    out.push('On closing prices, counted from Oct 31, 2026. Your phone gets the same from live prices, checked four times a day.');
    return out;
  }
  if (k === 'fresh') {
    const c = vcFreshMemo.get(id); if (!c) return null;
    return [c.tip[0] + (c.word ? ' · ' + c.word : '')].concat(c.tip.slice(1));
  }
  if (k === 'score') {
    if (!id) return VC_TEXT.score;
    const r = vcSnapRow(id);
    const txt = String(VC_SCORE[id] || VC_SCORE[VC_KEY[id]] || VC_TEXT.score[1]);
    return ['Score' + (r && r.heat != null ? ' ' + vcF('.0f')(r.heat) + ' of 100' : ''), r && r.share ? r.share + '.' : '', txt.includes('{n}') ? txt.replace('{n}', vcBasketCount(id) || 'all the') : txt];
  }
  return VC_TEXT[k] || null;
};
// The note lives on the body, outside the zoomed page, so its fixed position is a true screen position;
// it takes the page's zoom through its font size instead.
const vcPop = document.createElement('div'); vcPop.className = 'vc-pop'; vcPop.hidden = true; vcPop.setAttribute('role', 'tooltip');
let vcPopFor = null, vcPopAt = 0;
const vcZoomNow = () => { const r = document.querySelector('.vc'); return (r && parseFloat(r.style.zoom)) || 1; };
const vcShowTip = (el) => {
  const c = vcTipContent(el); if (!c) return;
  if (vcPop.parentNode !== document.body) document.body.appendChild(vcPop);
  vcPop.replaceChildren();
  const b = document.createElement('b'); b.textContent = c[0]; vcPop.appendChild(b);
  c.slice(1).filter(Boolean).forEach((t) => { const sp = document.createElement('span'); sp.textContent = t; vcPop.appendChild(sp); });
  const z = vcZoomNow();
  vcPop.style.fontSize = z === 1 ? '' : (12.5 * z) + 'px';
  vcPop.style.maxWidth = z === 1 ? '' : 'min(' + (21 * z) + 'rem, calc(100vw - 24px))';
  vcPop.hidden = false;
  const r = el.getBoundingClientRect(), pw = vcPop.offsetWidth, ph = vcPop.offsetHeight;
  const vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
  const left = Math.max(8, Math.min(r.left + r.width / 2 - pw / 2, vw - pw - 8));
  let top = r.top - ph - 8;
  if (top < 8) top = r.bottom + 8;
  if (top + ph > vh - 8) top = Math.max(8, vh - ph - 8);
  vcPop.style.left = left + 'px'; vcPop.style.top = top + 'px';
  vcPopFor = el; vcPopAt = Date.now();
};
const vcHideTip = () => { vcPop.hidden = true; vcPopFor = null; };
// Mouse: hover shows the note. Touch and pen: one tap opens it; a second tap, or a tap anywhere else, closes it.
// Keyboard: focus shows it. A tap also focuses the term, so focus that comes from a pointer is left to the click.
let vcPtr = { type: '', at: 0 };
document.addEventListener('pointerdown', (e) => { vcPtr = { type: e.pointerType || '', at: Date.now() }; }, true);
const vcByPointer = () => Date.now() - vcPtr.at < 1000;
document.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el && el !== vcPopFor) vcShowTip(el); });
document.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) vcHideTip(); });
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-tip]');
  if (!el) { vcHideTip(); return; }
  if (vcByPointer() && vcPtr.type === 'mouse') return;
  if (el.matches('.vc-sort')) { if (vcByPointer()) vcHideTip(); return; }
  if (vcPopFor === el && !vcPop.hidden) vcHideTip(); else vcShowTip(el);
});
document.addEventListener('focusin', (e) => { if (vcByPointer()) return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el) vcShowTip(el); });
document.addEventListener('focusout', () => { if (vcByPointer() && vcPtr.type !== 'mouse') return; vcHideTip(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') vcHideTip(); });
// a tap can scroll the term into view a moment after the note opens; only a later scroll closes it
window.addEventListener('scroll', () => { if (Date.now() - vcPopAt > 400) vcHideTip(); }, { passive: true, capture: true });

// ---------------------------------------------------------------- since yesterday
const vcSince = (el) => {
  el.replaceChildren();
  if (vcWait(el, 'snapshot')) return;
  const s = vcData('snapshot'); if (s.status !== 'ok') return;
  const b = vcData('basket'), p = vcData('picks');
  const block = (title, rows, none) => {
    const box = document.createElement('div');
    const h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
    const list = document.createElement('div'); list.className = 'vc-since-list';
    if (!rows.length) { const n = document.createElement('div'); n.className = 'vc-since-none'; n.textContent = none; list.appendChild(n); }
    rows.forEach((r) => list.appendChild(r));
    box.appendChild(list); el.appendChild(box);
  };
  const row = (name, right) => { const d = document.createElement('div'); d.className = 'vc-since-row'; const n = document.createElement('span'); n.className = 'nm'; n.textContent = name; d.append(n, right); return d; };
  const chip = (label, id) => { const c = document.createElement('span'); c.className = 'vc-chip'; c.textContent = label; vcChipStyle(c, label); if (id) { c.dataset.tip = 'rating'; c.dataset.id = id; c.tabIndex = 0; } return c; };
  // data-scope "markets" keeps crypto and stocks, "collectibles" keeps games and boxes; none keeps both
  const scope = el.dataset.scope || '', isColl = (g) => g === 'Collectibles';
  const want = (coll) => !scope || (scope === 'collectibles') === coll;
  const all = s.data.filter((r) => VC_GROUPS.includes(r.group) && !VC_DROPPED.has(r.id));
  const snap = all.filter((r) => want(isColl(r.group)));
  const moved = snap.filter((r) => r.id !== 'fng' && r.rating && r.prev_rating && r.rating !== r.prev_rating).map((r) => {
    const rt = document.createElement('span'); rt.className = 'rt';
    const arrow = document.createElement('span'); arrow.textContent = '→';
    rt.append(chip(r.prev_rating), arrow, chip(r.rating, r.id));
    return row(r.name, rt);
  });
  block('Rating changes', moved, 'No rating changed.');
  if (scope === 'markets') {  // markets are no longer picks (Dec 22, 2026): the biggest score moves take the new picks' place
    const sm = snap.filter((r) => r.id !== 'fng' && vcNum(r.heat) != null && vcNum(r.prev_heat) != null && Math.abs(r.heat - r.prev_heat) >= 3)
      .sort((x, y) => Math.abs(y.heat - y.prev_heat) - Math.abs(x.heat - x.prev_heat)).slice(0, 3).map((r) => {
        const t = document.createElement('span'); t.className = 'v'; const from = document.createElement('span'); from.className = 'from';
        from.textContent = vcFmt(r.prev_heat, 'int') + ' → '; const to = document.createElement('span'); to.textContent = vcFmt(r.heat, 'int'); to.style.color = vcInk(vcBand(r.heat)[2]);
        t.append(from, to); return row(r.name, t);
      });
    block('Score moves', sm, 'No score moved much.');
  }
  const runDate = all.map((r) => r.asof).filter(Boolean).sort().pop();
  const short = (n) => String(n).replace(/, (loose|boxed)\)$/, ')');
  const seen = new Set();
  const fresh = (p.status === 'ok' ? p.data : []).filter((r) => r.kind === 'pick' && r.start === runDate && want(vcPickGroup(r) === 'collectibles')).filter((r) => {
    const k = r.side + '|' + short(r.name); if (seen.has(k)) return false; seen.add(k); return true;
  }).map((r) => {
    const t = document.createElement('span'); t.className = 'tag'; t.textContent = r.side_label;
    vcChipStyle(t, r.side === 'buy' ? 'Very low' : 'Very high');
    return row(short(r.name), t);
  });
  if (scope !== 'markets') block('New picks', fresh, 'No new picks.');
  const mv = [];
  if (want(false)) snap.forEach((r) => { if (vcNum(r.chg1d) != null && VC_UNIT[r.id] === 'usd') mv.push([r.name, vcNum(r.chg1d), vcNum(r.usual_day)]); });
  if (want(true) && b.status === 'ok') b.data.forEach((r) => { if (vcNum(r.chg1d) != null) mv.push([r.market === 'retro' && r.platform ? r.name + ' (' + r.platform + ')' : r.name, vcNum(r.chg1d)]); });
  mv.sort((a, c) => Math.abs(c[1]) - Math.abs(a[1]));
  const seenMv = new Set();
  block('Biggest moves', mv.filter(([n]) => !seenMv.has(n) && seenMv.add(n)).slice(0, 4).map(([n, v, us]) => {
    const t = document.createElement('span'); t.className = 'v ' + vcCls(v); t.textContent = vcFmt(v, 'spct');
    const line = row(n, t);
    if (us != null) { const u = document.createElement('span'); u.className = 'us'; u.textContent = 'usual day ' + vcF('.1f')(us) + '%'; line.firstChild.appendChild(u); }
    return line;
  }), 'Nothing moved.');
};
dash.draw('since', vcSince);

// ---------------------------------------------------------------- pinch and trackpad zoom
// The page runs inside a frame, where the browser's own pinch zoom doesn't reach it, so the page does it.
(() => {
  const root = document.querySelector('.vc'); if (!root) return;
  const MIN = 0.6, MAX = 2.5;
  let z = 1;
  try { const v = parseFloat(localStorage.getItem('vc-zoom')); if (v >= MIN && v <= MAX) z = v; } catch (e) { /* storage off */ }
  const pill = document.createElement('div'); pill.className = 'vc-zoom'; pill.hidden = true;
  const btn = (label, aria, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-label', aria); b.addEventListener('click', fn); return b; };
  const pct = document.createElement('span');
  pill.append(btn('−', 'Zoom out', () => set(z / 1.15)), pct, btn('+', 'Zoom in', () => set(z * 1.15)), btn('Reset', 'Reset zoom', () => set(1)));
  document.body.appendChild(pill);
  const scroller = () => { for (let el = root.parentElement; el; el = el.parentElement) { const o = getComputedStyle(el).overflowY; if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight) return el; } return document.scrollingElement || document.documentElement; };
  const set = (nz, cx, cy) => {
    nz = Math.min(MAX, Math.max(MIN, Math.round(nz * 100) / 100));
    if (Math.abs(nz - 1) < 0.04) nz = 1;
    const sc = scroller(), before = z;
    const ay = cy == null ? sc.clientHeight / 2 : cy, ax = cx == null ? sc.clientWidth / 2 : cx;
    const top = sc.scrollTop, left = sc.scrollLeft;
    z = nz; root.style.zoom = z === 1 ? '' : String(z);
    sc.scrollTop = (top + ay) * (z / before) - ay; sc.scrollLeft = Math.max(0, (left + ax) * (z / before) - ax);
    pct.textContent = Math.round(z * 100) + '%'; pill.hidden = z === 1;
    try { if (z === 1) localStorage.removeItem('vc-zoom'); else localStorage.setItem('vc-zoom', String(z)); } catch (e) { /* storage off */ }
  };
  if (z !== 1) { const s0 = z; z = 1; set(s0); }
  // Chrome, Edge and Firefox send a trackpad pinch as a wheel event with ctrlKey set
  window.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); set(z * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY); }, { passive: false });
  // Safari sends gesture events
  let g0 = null;
  window.addEventListener('gesturestart', (e) => { e.preventDefault(); g0 = z; }, { passive: false });
  window.addEventListener('gesturechange', (e) => { e.preventDefault(); if (g0 != null) set(g0 * e.scale, e.clientX, e.clientY); }, { passive: false });
  window.addEventListener('gestureend', (e) => { e.preventDefault(); g0 = null; }, { passive: false });
})();

// ---------------------------------------------------------------- what $10K would be worth
const VC_RANGES = ['since', '1m', '3m', '1y', '3y', '5y', '10y'];
const VC_RANGE_SHORT = { '1m': '1M', '3m': '3M', '1y': '1Y', '3y': '3Y', '5y': '5Y', '10y': '10Y' };
let vcK10Range = null, vcK10Sel = null, vcK10Hov = null, vcK10Paint = () => {};
// hover shows only the line under the pointer; 'All values' brings back every asset's value (remembered per viewer)
let vcK10All = vcStore.get('vc-k10-all') === '1';
const vcK10Toggle = (a) => { vcK10Sel = vcK10Sel === a ? null : a; vcK10Hov = null; vcK10Redraw(); };
const vcK10Hover = (a) => {
  if (vcK10Hov === a) return;
  vcK10Hov = a;
  document.querySelectorAll('[data-draw="k10table"] tr').forEach((tr) => tr.classList.toggle('hov', !!a && tr.dataset.asset === a));
  vcK10Paint();
};
const vcK10Rows = () => { const d = vcData('growth'); return d.status === 'ok' ? d.data : []; };
const vcK10Pick = () => {
  const rows = vcK10Rows();
  if (!rows.length) return [];
  if (!vcK10Range || !rows.some((r) => r.range === vcK10Range && r.eligible)) {
    const saved = vcStore.get('vc-k10-range');
    if (saved && rows.some((r) => r.range === saved && r.eligible)) vcK10Range = saved;
    else {
      const s0 = rows.find((r) => r.range === 'since' && r.eligible);
      const age = s0 ? (vcDate(s0.now_date) - vcDate(s0.start_date)) / 864e5 : 0;
      vcK10Range = age >= 30 ? 'since' : (rows.some((r) => r.range === '1y') ? '1y' : 'since');
    }
  }
  const elig = rows.filter((r) => r.range === vcK10Range && r.eligible).sort((a, b) => (+a.rank) - (+b.rank) || (+b.value) - (+a.value));
  if (vcK10Sel && !elig.some((r) => r.asset === vcK10Sel)) vcK10Sel = null;
  return elig;
};
const vcK10 = {};
// rebuilding the rows and buttons would drop keyboard focus, so it goes back to the same row or button
const vcK10Redraw = () => {
  const a = document.activeElement;
  const row = a && a.closest ? a.closest('[data-draw="k10table"] tr') : null;
  const btn = a && a.closest ? a.closest('[data-draw="k10range"] button') : null;
  Object.keys(vcK10).forEach((k) => document.querySelectorAll('[data-draw="' + k + '"]').forEach((el) => vcK10[k](el)));
  const back = row ? [...document.querySelectorAll('[data-draw="k10table"] tr')].find((t) => t.dataset.asset === row.dataset.asset)
    : btn ? [...document.querySelectorAll('[data-draw="k10range"] button')].find((b) => b.dataset.range === btn.dataset.range) : null;
  if (back && document.activeElement !== back) { try { back.focus({ preventScroll: true }); } catch (e) { back.focus(); } }
};
vcK10.k10range = (el) => {
  el.replaceChildren();
  const rows = vcK10Rows(); if (!rows.length) return;
  vcK10Pick();
  // a range shows only when some asset has prices that far back
  VC_RANGES.filter((k) => rows.some((r) => r.range === k && r.eligible)).forEach((k) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.range = k;
    b.textContent = k === 'since' ? String((rows.find((r) => r.range === 'since') || {}).range_label || 'Since start').replace(', ' + new Date().getFullYear(), '') : VC_RANGE_SHORT[k];
    b.setAttribute('aria-pressed', String(k === vcK10Range));
    b.addEventListener('click', () => { vcK10Range = k; vcStore.set('vc-k10-range', k); vcK10Redraw(); });
    el.appendChild(b);
  });
};
vcK10.k10table = (tb) => {
  tb.replaceChildren();
  const elig = vcK10Pick(); if (!elig.length) return;
  const fields = [...tb.closest('table').querySelectorAll('th[data-field]')].map((th) => [th.dataset.field, th.className]);
  elig.forEach((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r.id; tr.dataset.asset = r.asset; tr.tabIndex = 0;
    tr.setAttribute('aria-selected', String(r.asset === vcK10Sel));
    if (r.asset === vcK10Sel) tr.className = 'sel';
    fields.forEach(([f, cls]) => {
      const td = document.createElement('td'); if (cls.includes('hide-s')) td.classList.add('hide-s');
      const v = r[f];
      if (f === 'rank') { td.classList.add('r', 'rk'); td.textContent = vcFmt(v, 'int'); }
      else if (f === 'value') { td.classList.add('r'); td.textContent = v == null ? '—' : vcUSD(+v); }
      else if (f === 'chg_pct') { td.classList.add('r', vcCls(v)); td.textContent = vcWidePct(v); }
      else if (f === 'start_label') { td.classList.add('r'); td.textContent = v ?? '—'; }
      else {
        td.classList.add('name'); td.textContent = v ?? '—';
        const c = f === 'name' && VC_BANG[r.asset] ? vcBangCell(r.asset) : null;
        if (c) td.appendChild(c);
      }
      tr.appendChild(td);
    });
    const choose = () => vcK10Toggle(r.asset);
    // a tap on the BANG chip opens its note instead of picking the row
    tr.addEventListener('click', (e) => { if (vcPtr.type !== 'mouse' && vcByPointer() && e.target.closest && e.target.closest('.vc-bangc')) return; choose(); });
    tr.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') vcK10Hover(r.asset); });
    tr.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') vcK10Hover(null); });
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
    tb.appendChild(tr);
  });
};
// the markets with a chart page (#chart-<id>, drawn by btc.js); Bitcoin's is #bitcoin
const VC_CHARTS = ['sol', 'tsla', 'spcx', 'googl', 'amzn', 'coin', 'nvda', 'ceg', 'voo', 'gold', 'silver', 'copper'];
vcK10.k10detail = (el) => {
  el.replaceChildren();
  const elig = vcK10Pick(); const r = elig.find((x) => x.asset === vcK10Sel);
  if (!r) return;
  const b = document.createElement('b'); b.textContent = r.name + (vcNum(r.rank) == null ? '' : ' · #' + vcFmt(r.rank, 'int') + ' of ' + elig.length);
  const sp = document.createElement('span');
  const units = vcNum(r.units);
  const bought = units != null
    ? '$10,000 bought ' + vcF(units < 10 ? ',.4f' : ',.2f')(units) + ' ' + r.unit + ' at ' + vcUSD(r.start_price) + ' on ' + r.start_label + '.'
    : '$10,000 split evenly across ' + r.members + ' items on ' + r.start_label + ', rebalanced each month.';
  const bench = elig.find((x) => x.asset === 'voo');
  const vs = bench && r.asset !== 'voo' ? ' The S&P 500 did ' + vcWidePct(bench.chg_pct) + ' over the same stretch.' : '';
  sp.textContent = bought + ' Worth ' + vcUSD(r.value) + ' on ' + r.now_label + ' (' + vcWidePct(r.chg_pct) + ').' + vs;
  el.append(b, sp);
  // the asset's own chart, when it has one
  const href = r.asset === 'btc' ? '#bitcoin' : VC_CHARTS.includes(r.asset) ? '#chart-' + r.asset : '';
  if (href) { const a = document.createElement('a'); a.className = 'vc-k10open'; a.href = href; a.textContent = 'Chart →'; el.append(' ', a); }
};
vcK10.k10missing = (el) => {
  const rows = vcK10Rows(); vcK10Pick();
  const miss = rows.filter((r) => r.range === vcK10Range && !r.eligible);
  el.textContent = miss.length ? 'Not enough history for this range: ' + miss.map((r) => r.name + ' (prices from ' + r.first_label + ')').join(', ') + '.' : '';
  vcOff(el, !miss.length);
};
const vcK10Stale = () => {
  const elig = vcK10Pick(); if (!elig.length) return [];
  const newest = elig.map((r) => r.now_date).filter(Boolean).sort().pop();
  return elig.filter((r) => r.now_date && (vcDate(newest) - vcDate(r.now_date)) / 864e5 >= 5);
};
vcK10.k10stale = (el) => {
  const st = vcK10Stale();
  el.textContent = st.length ? 'Old prices: ' + st.map((r) => r.name + ' last updated ' + r.now_label).join(', ') + (st.length > 1 ? '. Their lines stop' : '. Its line stops') + ' there until a fresh price comes in.' : '';
  vcOff(el, !st.length);
};
const vcAlertRows = (k) => { const d = vcData('summary'); return d.status === 'ok' ? d.data.filter((r) => r.kind === 'alert' && r.section === k && r.text) : []; };
dash.draw('ctxbadge', (el) => { vcOff(el, !vcAlertRows(el.dataset.ctx).length); });
dash.draw('ctxalerts', (el) => {
  const rows = vcAlertRows(el.dataset.ctx);
  el.replaceChildren(...rows.map((r) => { const q = document.createElement('p'); q.textContent = r.text; return q; }));
  vcOff(el, !rows.length);
});
vcK10.k10alert = (el) => { vcOff(el, !(vcK10Stale().length || vcAlertRows('k10').length)); };
vcK10.k10chart = (el) => {
  el.replaceChildren();
  if (vcWait(el, 'growth', 'history')) return;
  const elig = vcK10Pick();
  if (!vcHist() || !elig.length) return;
  const series = elig.map((r) => {
    const t0 = vcDate(r.start_date), p0 = vcNum(r.start_price);
    if (isNaN(t0) || !(p0 > 0)) return { r, pts: [] };
    const pts = vcLongSeries(r.asset).filter((q) => q.t >= t0).map((q) => ({ t: q.t, v: 10000 * q.v / p0, p: q.v }));
    return { r, pts };
  }).filter((s) => s.pts.length);
  const allT = series.flatMap((s) => s.pts.map((q) => q.t)), allV = series.flatMap((s) => s.pts.map((q) => q.v));
  const tMin = d3.min(allT), tMax = d3.max(allT);
  if (!(tMax > tMin)) {
    const p = document.createElement('p'); p.className = 'vc-empty';
    p.textContent = 'Tracking starts today. The lines grow each morning; pick a longer range to see the past.';
    el.appendChild(p); return;
  }
  // big by default: most of the window's height; full screen fills what the header and buttons leave
  const card = el.closest('#k10'), full = !!(card && card.classList.contains('vc-k10-full'));
  // a frame sized to the whole page reports a huge window height, so the screen's height caps it
  const vh = Math.min(window.innerHeight || 800, (window.screen && screen.availHeight) || 1e9), W = Math.max(300, el.clientWidth);
  const H = full ? Math.max(320, Math.round(vh - (el.getBoundingClientRect().top - card.getBoundingClientRect().top) - 20))
    : W < 560 ? Math.round(Math.min(480, Math.max(360, Math.min(vh * .55, W * 1.2))))
    : Math.round(Math.min(960, Math.max(560, Math.min(vh * .8, W * .78))));
  // phones: price labels sit inside the chart above their lines and the end value sits by its dot, so the lines get
  // nearly the full width (the side margins took a third of a phone's width before Nov 15, 2026)
  const narrow = W < 560;
  const mg = narrow ? { l: 4, r: 6, t: 18, b: 26 } : { l: 50, r: 64, t: 14, b: 26 };
  const x = d3.scaleUtc([tMin, tMax], [mg.l, W - mg.r]);
  // when one line grows far more than the rest (Bitcoin over ten years), a log scale keeps every line readable
  const vMin = Math.max(1, d3.min([...allV, 10000])), vMax = d3.max([...allV, 10000]), logY = vMax / vMin > 12;
  const y = logY ? d3.scaleLog([vMin * 0.92, vMax * 1.08], [H - mg.b, mg.t]) : d3.scaleLinear(d3.extent([...allV, 10000]), [H - mg.b, mg.t]).nice();
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).style('cursor', 'crosshair').style('touch-action', 'pan-y');
  let yt = y.ticks(W < 560 ? 5 : 7);
  if (logY) {
    const [a, b] = y.domain(), all = [];
    for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) [1, 2, 5].forEach((m) => { const v = m * Math.pow(10, e); if (v >= a && v <= b) all.push(v); });
    const max = W < 560 ? 6 : 9;
    yt = all.length <= max ? all : all.filter((v) => /^1/.test(String(v)) || all.filter((u) => /^1/.test(String(u))).length < 3 && /^[15]/.test(String(v)));
  }
  svg.append('g').selectAll('line').data(yt).join('line').attr('x1', mg.l).attr('x2', W - mg.r).attr('y1', (v) => y(v)).attr('y2', (v) => y(v)).style('stroke', 'var(--vc-hair)');
  const yLabels = svg.append('g');
  yLabels.selectAll('text').data(yt).join('text').attr('x', narrow ? mg.l : mg.l - 8).attr('y', (v) => y(v)).attr('dy', narrow ? '-0.45em' : '0.32em').attr('text-anchor', narrow ? 'start' : 'end')
    .attr('font-size', narrow ? 10.5 : 11).style('fill', 'var(--color-fg-muted)').text((v) => '$' + vcF('~s')(v).replace('k', 'K'));
  // on phones the labels sit over the lines, so they get a panel-coloured edge to stay readable
  if (narrow) yLabels.selectAll('text').style('stroke', 'var(--color-panel)').attr('stroke-width', 3).attr('paint-order', 'stroke');
  const span = (tMax - tMin) / 864e5, long = span > 300, years = span > 1500;
  svg.append('g').selectAll('text').data(x.ticks(W < 560 ? 3 : 7)).join('text').attr('x', (t) => x(t)).attr('y', H - 5)
    .attr('text-anchor', (t) => !narrow ? 'middle' : x(t) < mg.l + 26 ? 'start' : x(t) > W - mg.r - 26 ? 'end' : 'middle')
    .attr('font-size', 11).style('fill', 'var(--color-fg-muted)').text(d3.utcFormat(years ? '%Y' : long ? (W < 560 ? "%b '%y" : '%b %Y') : '%b %-d'));
  svg.append('line').attr('x1', mg.l).attr('x2', W - mg.r).attr('y1', y(10000)).attr('y2', y(10000)).style('stroke', 'var(--color-fg-muted)').attr('stroke-dasharray', '3 4').attr('opacity', .8);
  const line = d3.line().x((q) => x(q.t)).y((q) => y(q.v));
  const g = svg.append('g');
  const paths = new Map(series.map((s) => [s.r.asset, g.append('path').datum(s.pts).attr('fill', 'none').style('stroke', 'var(--color-fg)')
    .attr('stroke-dasharray', s.r.asset === 'voo' ? '5 4' : null).attr('stroke-linejoin', 'round').attr('d', line)]));
  if (narrow) yLabels.raise();
  // an asset with one price so far has no line yet: a dot marks it
  series.filter((s) => s.pts.length === 1).forEach((s) => g.append('circle').attr('cx', x(s.pts[0].t)).attr('cy', y(s.pts[0].v)).attr('r', 3).style('fill', 'var(--color-fg)').attr('opacity', .5));
  const cross = svg.append('line').attr('y1', mg.t).attr('y2', H - mg.b).style('stroke', 'var(--color-fg-muted)').attr('opacity', 0).attr('pointer-events', 'none');
  // end-of-line value for the focused asset
  const mark = svg.append('g').attr('pointer-events', 'none');
  const dot = mark.append('circle').attr('r', 4).style('fill', 'var(--color-fg)').style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
  const lab = mark.append('text').attr('dy', '0.32em').attr('font-size', 11.5).attr('font-weight', 600).style('fill', 'var(--color-fg)');
  // name tag that rides the hovered line at the crosshair
  const tag = svg.append('g').attr('pointer-events', 'none').attr('opacity', 0);
  const tagDot = tag.append('circle').attr('r', 5).style('fill', 'var(--color-fg)').style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
  const tagBox = tag.append('rect').attr('rx', 8).style('fill', 'var(--color-fg)');
  const tagText = tag.append('text').attr('font-size', 13).attr('font-weight', 700).style('fill', 'var(--color-panel)').attr('dy', '0.35em');
  const tagSub = tag.append('text').attr('font-size', 11.5).attr('font-weight', 500).style('fill', 'var(--color-panel)').attr('opacity', .78).attr('dy', '0.35em');
  // the hovered day, on the date axis under the crosshair
  const dayTag = svg.append('g').attr('class', 'vc-k10day').attr('pointer-events', 'none').attr('opacity', 0);
  const dayBox = dayTag.append('rect').attr('rx', 6).attr('height', 20).attr('y', H - 20);
  const dayText = dayTag.append('text').attr('font-size', 11.5).attr('font-weight', 600).attr('y', H - 10).attr('dy', '0.35em').attr('text-anchor', 'middle');
  // 'All values' box: one row per asset in ranking order, built once and updated in place
  const tip = vcTip(el); tip.classList.add('vc-k10tip'); tip.hidden = true;
  tip.replaceChildren();
  const tipHead = document.createElement('div'); tipHead.className = 't'; tip.appendChild(tipHead);
  const tipRows = new Map(series.map((s) => {
    const row = document.createElement('div'); row.className = 'kv';
    const n = document.createElement('span'); n.textContent = s.r.name; const v = document.createElement('span');
    row.append(n, v); tip.appendChild(row); return [s.r.asset, { row, v }];
  }));
  let lastF, curT = null;
  const at = (s, t) => { const i = d3.bisector((q) => q.t).right(s.pts, t) - 1; return i >= 0 ? s.pts[i] : null; };
  // phones: with nothing touched, the #1 line stands out with its name and value, so the chart reads at a glance
  const lead = narrow ? (series.find((s) => s.r.asset !== 'voo') || {}).r : null;
  vcK10Paint = () => {
    const def = !vcK10Hov && !vcK10Sel && lead ? lead.asset : null;
    const f = vcK10Hov || vcK10Sel || def;
    series.forEach((s) => {
      const a = s.r.asset, p = paths.get(a), bench = a === 'voo';
      let op, w;
      if (a === f) { op = 1; w = def ? 2.4 : 2.8; }
      else if (a === vcK10Sel) { op = .5; w = 1.8; }
      else if (def) { op = bench ? .55 : .2; w = bench ? 1.5 : 1.2; }
      else if (f) { op = bench ? .35 : .1; w = bench ? 1.5 : 1.3; }
      else { op = bench ? .6 : .3; w = bench ? 1.6 : 1.4; }
      p.attr('stroke-opacity', op).attr('stroke-width', w);
    });
    if (f !== lastF) {
      if (vcK10Sel && paths.has(vcK10Sel)) paths.get(vcK10Sel).raise();
      if (f && paths.has(f)) paths.get(f).raise();
      lastF = f;
    }
    const fs = series.find((s) => s.r.asset === f);
    if (fs) {
      const e = fs.pts[fs.pts.length - 1];
      dot.attr('cx', x(e.t)).attr('cy', y(e.v));
      if (narrow) lab.attr('x', x(e.t) - 8).attr('y', y(e.v) - 13).attr('text-anchor', 'end');
      else lab.attr('x', x(e.t) + 8).attr('y', y(e.v)).attr('text-anchor', 'start');
      lab.text((def ? fs.r.name + ' ' : '') + '$' + vcF('.3~s')(e.v).replace('k', 'K'));
    }
    mark.attr('opacity', fs ? 1 : 0);
    tipRows.forEach((o, a) => o.row.classList.toggle('on', a === f));
    // the tag names the line under the pointer
    const hs = vcK10Hov && curT ? series.find((s) => s.r.asset === vcK10Hov) : null;
    const q = hs ? at(hs, curT) : null;
    if (q) {
      const px = x(q.t), py = y(q.v);
      tagDot.attr('cx', px).attr('cy', py);
      // what $10K in this asset was worth that day, the change, and the asset's own price when it has one
      tagText.text(hs.r.name + '  ' + vcUSD(q.v) + '  ' + vcWidePct(100 * (q.v / 10000 - 1)));
      const sub = q.p > 0 && vcNum(hs.r.units) != null ? 'Price ' + vcUSD(q.p)
        : vcNum(hs.r.members) ? 'Even split across ' + vcFmt(hs.r.members, 'int') + ' items' : '';
      tagSub.text(sub);
      const th = sub ? 42 : 26, tw = Math.max(tagText.node().getComputedTextLength(), sub ? tagSub.node().getComputedTextLength() : 0) + 22;
      let bx = px + 14, by = py - th - 10;
      if (bx + tw > W - 4) bx = px - 14 - tw;
      if (by < mg.t) by = py + 12;
      tagBox.attr('x', bx).attr('y', by).attr('width', tw).attr('height', th);
      tagText.attr('x', bx + 11).attr('y', by + (sub ? 14 : 13));
      tagSub.attr('x', bx + 11).attr('y', by + 30).attr('opacity', sub ? .78 : 0);
      tag.attr('opacity', 1).raise();
    } else tag.attr('opacity', 0);
  };
  vcK10Paint();
  // snap to real dates; keep the hovered line until another is clearly closer
  const dates = Array.from(new Set(allT.map((t) => +t))).sort((a, b) => a - b).map((t) => new Date(t));
  const snap = (mx) => {
    const t = x.invert(Math.max(mg.l, Math.min(W - mg.r, mx)));
    const i = d3.bisector((d) => d).center(dates, t);
    return dates[Math.max(0, Math.min(dates.length - 1, i))];
  };
  // distance to each line as drawn: the value between its two nearest dates, not the step at a date
  const valAt = (s, t) => {
    const i = d3.bisector((q) => q.t).right(s.pts, t) - 1;
    if (i < 0) return null;
    if (i >= s.pts.length - 1) return s.pts[s.pts.length - 1].v;
    const a = s.pts[i], b = s.pts[i + 1], f = (t - a.t) / (b.t - a.t || 1);
    return a.v + (b.v - a.v) * f;
  };
  const snapTo = (a, t) => {
    const pts = (series.find((s) => s.r.asset === a) || {}).pts || [];
    if (!pts.length) return t;
    const i = d3.bisector((q) => q.t).center(pts, t);
    return pts[Math.max(0, Math.min(pts.length - 1, i))].t;
  };
  const R = W < 560 ? 32 : 28, STICK = 14;
  const pick = (t, my) => {
    let best = null, bd = Infinity, cur = Infinity;
    series.forEach((s) => {
      const v = valAt(s, t); if (v == null) return;
      const d = Math.abs(y(v) - my);
      if (d < bd) { bd = d; best = s.r.asset; }
      if (s.r.asset === vcK10Hov) cur = d;
    });
    if (vcK10Hov && cur < R + STICK && cur - bd < STICK) return vcK10Hov;
    return bd < R ? best : null;
  };
  let side = 'right';
  const showAt = (t, a) => {
    curT = t;
    cross.attr('x1', x(t)).attr('x2', x(t)).attr('opacity', .45);
    const dl = d3.utcFormat('%b %-d, %Y')(t);
    dayText.text(dl);
    const dw = dayText.node().getComputedTextLength() + 16, dx = Math.max(mg.l, Math.min(W - mg.r - dw, x(t) - dw / 2));
    dayBox.attr('x', dx).attr('width', dw); dayText.attr('x', dx + dw / 2);
    dayTag.attr('opacity', 1).raise();
    tipHead.textContent = dl;
    if (vcK10All) series.forEach((s) => { const q = at(s, t); const o = tipRows.get(s.r.asset); o.v.textContent = q ? vcUSD(q.v) : '—'; });
    tip.hidden = !vcK10All;
    if (vcK10Hov !== a) vcK10Hover(a); else vcK10Paint();
    svg.style('cursor', a ? 'pointer' : 'crosshair');
    // the box sits on one side of the crosshair and only switches past a wide middle band
    const scale = el.clientWidth / W, px = x(t) * scale;
    if (side === 'right' && px > el.clientWidth * .62) side = 'left';
    else if (side === 'left' && px < el.clientWidth * .38) side = 'right';
    const tw = tip.offsetWidth;
    const left = side === 'right' ? px + 16 : px - tw - 16;
    tip.style.left = Math.max(0, Math.min(el.clientWidth - tw, left)) + 'px';
    tip.style.top = (mg.t * scale) + 'px';
  };
  let frame = 0, last = null;
  svg.on('pointermove', (ev) => {
    last = vcPointer(ev, W, H);
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const [mx, my] = last;
      const tRaw = x.invert(Math.max(mg.l, Math.min(W - mg.r, mx))), a = pick(tRaw, my);
      showAt(a ? snapTo(a, tRaw) : snap(mx), a);
    });
  }).on('pointerleave', () => {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    curT = null; tip.hidden = true; cross.attr('opacity', 0); dayTag.attr('opacity', 0); svg.style('cursor', 'crosshair'); vcK10Hover(null);
  }).on('click', (ev) => {
    const [mx, my] = vcPointer(ev, W, H); const a = pick(x.invert(Math.max(mg.l, Math.min(W - mg.r, mx))), my);
    if (a) vcK10Toggle(a);
  });
};
Object.keys(vcK10).forEach((k) => dash.draw(k, vcK10[k]));
// 'All values' and 'Full screen' (Esc leaves full screen)
const vcK10Charts = () => document.querySelectorAll('[data-draw="k10chart"]').forEach((el) => vcK10.k10chart(el));
const vcK10Full = (on) => {
  const card = document.getElementById('k10'); if (!card) return;
  card.classList.toggle('vc-k10-full', on);
  const b = card.querySelector('[data-k10="full"]');
  if (b) { b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = on ? 'Close' : 'Full screen'; }
  if (on) card.scrollTop = 0;
  vcK10Charts();
};
document.querySelectorAll('[data-k10="all"]').forEach((b) => b.setAttribute('aria-pressed', String(vcK10All)));
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest ? e.target.closest('[data-k10]') : null; if (!b) return;
  if (b.dataset.k10 === 'all') {
    vcK10All = !vcK10All; vcStore.set('vc-k10-all', vcK10All ? '1' : '0');
    document.querySelectorAll('[data-k10="all"]').forEach((x) => x.setAttribute('aria-pressed', String(vcK10All)));
    vcK10Charts();
  } else if (b.dataset.k10 === 'full') vcK10Full(!document.querySelector('#k10.vc-k10-full'));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('#k10.vc-k10-full')) vcK10Full(false); });
{ let t = 0; window.addEventListener('resize', () => { if (!document.querySelector('#k10.vc-k10-full')) return; clearTimeout(t); t = setTimeout(vcK10Charts, 150); }); }

// ---------------------------------------------------------------- 5 and 10 years, on the price cards
// from the snapshot when it carries them, else from stored prices: the daily close about 5 or 10 years before
// the snapshot's date, or the nearest month-end close within 20 days
const vcLongChg = (r, yrs) => {
  const have = vcNum(r[yrs === 5 ? 'chg5y' : 'chg10y']); if (have != null) return have;
  const now = vcNum(r.value), asof = vcDate(r.asof || '');
  if (!(now > 0) || isNaN(asof)) return null;
  const t = new Date(Date.UTC(asof.getUTCFullYear() - yrs, asof.getUTCMonth(), asof.getUTCDate(), 12));
  const daily = vcSeriesOf(r.id);
  const q = (daily.length && daily[0].t <= t ? vcAtOrBefore(daily, t, 7) : null) || vcNearestPt(vcSeriesOf('m:' + r.id), t, 20);
  return q && q.v > 0 ? 100 * (now / q.v - 1) : null;
};
dash.draw('longchg', (el) => {
  const r = vcSnapRow(el.dataset.id);
  el.replaceChildren();
  const parts = r ? [[5, '5Y'], [10, '10Y']].map(([y, lab]) => [lab, vcLongChg(r, y)]).filter((x) => x[1] != null) : [];
  vcOff(el, !parts.length);
  parts.forEach(([lab, n], i) => {
    if (i) el.append(' · ');
    const b = document.createElement('b'); b.className = vcCls(n, 0); b.textContent = vcBigPct(n);
    el.append(lab + ' ', b);
  });
});

// ---------------------------------------------------------------- BANGs
dash.draw('bangflag', (el) => {
  const b = vcBang(el.dataset.id), ev = b ? b.last : null;
  el.replaceChildren(); vcOff(el, !ev);
  if (!ev) return;
  const w = document.createElement('b'); w.className = ev.record || ev.dir === 'up' ? 'up' : 'down'; w.textContent = ev.record ? 'New record' : vcBangPct(ev);
  el.append('\u{1F4A5} ', w, ' \u00b7 ' + vcDayT(ev.t));
});

// ---------------------------------------------------------------- Showtimes
const vcToday = () => { const d = new Date(); return vcDate(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); };
const vcShowBody = (r) => {
  const s0 = String(r.short || vcFirstSentence(r.text) || '').trim(), f = String(r.text || '').trim();
  const link = /^https?:\/\/[^\s]+$/.test(String(r.link || '').trim()) ? String(r.link).trim() : '';
  const norm = (x) => x.replace(/[.\s]+$/, '');
  const more = f && norm(f) !== norm(s0);
  if (!more && !link) { const d = document.createElement('div'); d.className = 'vc-x plain sub'; d.textContent = s0; return d; }
  const det = document.createElement('details'); det.className = 'vc-x sub';
  const sm = document.createElement('summary'); const sp = document.createElement('span'); sp.textContent = s0; sm.appendChild(sp);
  sm.insertAdjacentHTML('beforeend', '<svg class="vc-fold-chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
  det.appendChild(sm);
  if (more) { const p = document.createElement('p'); p.textContent = f; det.appendChild(p); }
  if (link) {
    let host = link; try { host = new URL(link).hostname.replace(/^www\./, ''); } catch (e) { /* keep the raw link */ }
    const a = document.createElement('a'); a.className = 'vc-src'; a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Source: ' + host;
    det.appendChild(a);
  }
  return det;
};
dash.draw('showtimes', (el) => {
  el.replaceChildren();
  const sec = el.closest('section'), d = vcData('summary'), today = vcToday();
  const rows = d.status === 'ok' && Array.isArray(d.data)
    ? d.data.filter((r) => r && r.kind === 'showtime' && r.name && !isNaN(vcDate(r.date)) && vcDate(r.date) >= today)
      .sort((a, b) => vcDate(a.date) - vcDate(b.date) || (+a.n || 0) - (+b.n || 0))
    : [];
  if (sec) vcOff(sec, !rows.length);
  rows.forEach((r) => {
    const days = Math.round((vcDate(r.date) - today) / 864e5);
    const row = document.createElement('div'); row.className = 'vc-show';
    const when = document.createElement('div'); when.className = 'when';
    const chip = document.createElement('span'); chip.className = 'vc-chip'; chip.textContent = r.date_text || vcDayT(vcDate(r.date));
    const cd = document.createElement('span'); cd.className = 'cd';
    cd.textContent = days === 0 ? 'today' : days === 1 ? 'tomorrow' : (r.date_text ? 'in about ' : 'in ') + days + ' days';
    when.append(chip, cd);
    const what = document.createElement('div'); what.className = 'what';
    const hd = document.createElement('div'); hd.className = 'hd';
    const b = document.createElement('b'); b.textContent = r.name; hd.appendChild(b);
    if (r.touches) { const t = document.createElement('span'); t.className = 'tch'; t.textContent = r.touches; hd.appendChild(t); }
    what.append(hd, vcShowBody(r));
    row.append(when, what); el.appendChild(row);
  });
});

// ---------------------------------------------------------------- Report card
const VC_REP = [['btc', 'Bitcoin'], ['sol', 'Solana'], ['tsla', 'Tesla'], ['spcx', 'SpaceX'], ['googl', 'Google'], ['amzn', 'Amazon'],
  ['coin', 'Coinbase'], ['nvda', 'NVIDIA'], ['ceg', 'Constellation'], ['gold', 'Gold'], ['silver', 'Silver'], ['copper', 'Copper'], ['voo', 'S&P 500'], ['idx:n64', 'N64 games'], ['idx:gc', 'GameCube games'],
  ['idx:pokemon', 'Pokémon sealed']];
const VC_REP_DAILY = ['btc', 'sol', 'tsla', 'spcx', 'googl', 'amzn', 'coin', 'nvda', 'ceg', 'gold', 'silver', 'copper', 'voo'];
const VC_REP_NAME = Object.fromEntries(VC_REP);
const vcMonthEndT = (i) => new Date(Date.UTC(Math.floor(i / 12), i % 12 + 1, 0, 12));  // i = year * 12 + month (0-11)
const vcMonthIdx = (t) => t.getUTCFullYear() * 12 + t.getUTCMonth();
// a market's move over month i: its last close by the month's end over its last close by the month before's end
const vcRepMoves = (i) => {
  const e0 = vcMonthEndT(i - 1), e1 = vcMonthEndT(i);
  return VC_REP.map(([id, name]) => {
    const ser = vcLongSeries(id), a = vcAtOrBefore(ser, e0, 7), b = vcAtOrBefore(ser, e1, 7);
    return a && b && a.v > 0 ? { id, name, v: 100 * (b.v / a.v - 1) } : null;
  }).filter(Boolean);
};
let vcRepI = null, vcRepMore = false, vcRepSrc = null, vcRepCache = null;
const vcRepMonths = () => {
  const m = vcHist(); if (!m) return null;
  if (vcRepSrc === m && vcRepCache) return vcRepCache;
  const latest = d3.max(VC_REP_DAILY, (id) => { const s = vcSeriesOf(id); return s.length ? +s[s.length - 1].t : null; });
  const list = [];
  if (latest) {
    const top = vcMonthIdx(new Date(latest)) - 1;  // the last complete month
    let miss = 0;
    for (let i = top; i > top - 132 && miss < 12; i--) {
      if (vcRepMoves(i).length >= 3) { list.unshift(i); miss = 0; } else if (list.length) miss++; else if (top - i > 24) break;
    }
  }
  vcRepSrc = m; vcRepCache = { list, def: list.length ? list[list.length - 1] : null };
  return vcRepCache;
};
const vcGrade = (v, sp) => { const d = v - sp; return d >= 10 ? 'A' : d >= 3 ? 'B' : d > -3 ? 'C' : d > -10 ? 'D' : 'F'; };
const VC_GRADE_C = { A: '--vc-vlow', B: '--vc-low', D: '--vc-high', F: '--vc-vhigh' };
const vcReport = (el) => {
  el.replaceChildren();
  if (vcWait(el, 'history')) return;
  const sec = el.closest('section'), M = vcRepMonths();
  if (!M || !M.list.length) { if (sec) vcOff(sec, true); return; }
  if (sec) vcOff(sec, false);
  if (vcRepI == null || !M.list.includes(vcRepI)) vcRepI = M.def;
  const i = vcRepI, pos = M.list.indexOf(i), label = d3.utcFormat('%B %Y')(vcMonthEndT(i));
  const nav = document.createElement('div'); nav.className = 'vc-monthnav';
  const go = (to, dir) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.dir = dir;
    b.textContent = dir === 'prev' ? '◀' : '▶';
    b.setAttribute('aria-label', dir === 'prev' ? 'Earlier month' : 'Later month');
    b.disabled = to == null;
    if (to != null) b.addEventListener('click', () => {
      vcRepI = to;
      document.querySelectorAll('[data-draw="report"]').forEach((x) => vcReport(x));
      const nb = el.querySelector('button[data-dir="' + dir + '"]');
      const t = nb && !nb.disabled ? nb : el.querySelector('.vc-monthnav button:not(:disabled)');
      if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } }
    });
    return b;
  };
  const m = document.createElement('span'); m.className = 'm'; m.textContent = label;
  nav.append(go(pos > 0 ? M.list[pos - 1] : null, 'prev'), m, go(pos < M.list.length - 1 ? M.list[pos + 1] : null, 'next'));
  el.appendChild(nav);
  const moves = vcRepMoves(i).sort((a, b) => b.v - a.v), sp = moves.find((x) => x.id === 'voo');
  const list = document.createElement('div'); list.className = 'vc-replist';
  moves.forEach((x) => {
    const row = document.createElement('div'); row.className = 'vc-rep-row' + (x.id === 'voo' ? ' yard' : '');
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = x.name;
    const v = document.createElement('span'); v.className = 'v ' + (x.id === 'voo' ? '' : vcCls(x.v)); v.textContent = vcFmt(x.v, 'spct');
    const g = document.createElement('span'); g.className = 'vc-grade';
    if (x.id === 'voo') { g.classList.add('yard'); g.textContent = 'yardstick'; g.dataset.tip = 'grade'; g.tabIndex = 0; }
    else if (sp) {
      const L = vcGrade(x.v, sp.v); g.textContent = L; g.dataset.tip = 'grade'; g.tabIndex = 0;
      if (VC_GRADE_C[L]) { g.style.background = `color-mix(in srgb, var(${VC_GRADE_C[L]}) 17%, transparent)`; g.style.color = `color-mix(in srgb, var(${VC_GRADE_C[L]}) var(--vc-chipink), var(--color-fg))`; }
    } else g.hidden = true;
    row.append(nm, v, g); list.appendChild(row);
  });
  el.appendChild(list);
  // more about the month, behind a tap, each line only when it applies
  const extra = [], picks = vcPicks(), e0 = vcMonthEndT(i - 1), e1 = vcMonthEndT(i);
  const calls = picks.filter((r) => r && r.kind === 'pick' && vcVerdict(r) != null && vcDueT(r) && vcMonthIdx(vcDueT(r)) === i);
  if (calls.length) {
    const parts = VC_PICK_GROUPS.map(([g, name]) => {
      const c = calls.filter((r) => vcPickGroup(r) === g); if (!c.length) return null;
      return name.toLowerCase() + ' ' + c.filter((r) => r.worked).length + ' of ' + c.length + ' right after ' + vcLen(vcGroupDays(c, g));
    }).filter(Boolean);
    extra.push('Calls judged: ' + parts.join('; ') + '.');
  }
  const moons = picks.filter((r) => r && r.kind === 'moon');
  const chk = (due, beat) => moons.filter((r) => r[beat] != null && r[due] && !isNaN(vcDate(r[due])) && vcMonthIdx(vcDate(r[due])) === i);
  const m30 = chk('due30', 'beat30'), m90 = chk('due90', 'beat90');
  if (m30.length || m90.length) {
    extra.push('Moon shots: ' + [m30.length ? m30.filter((r) => r.beat30).length + ' of ' + m30.length + ' beat the S&P 500 at 30 days' : '',
      m90.length ? m90.filter((r) => r.beat90).length + ' of ' + m90.length + ' at 90 days' : ''].filter(Boolean).join(', ') + '.');
  }
  let big = null;
  VC_REP_DAILY.forEach((id) => {
    const s = vcSeriesOf(id);
    for (let k = Math.max(1, vcBisT.right(s, e0)); k < s.length && s[k].t <= e1; k++) {
      const a = s[k - 1]; if (!(a.v > 0) || (s[k].t - a.t) / 864e5 > 4) continue;
      const pc = 100 * (s[k].v / a.v - 1);
      if (!big || Math.abs(pc) > Math.abs(big.pc)) big = { id, pc, t: s[k].t };
    }
  });
  if (big) extra.push('Biggest day: ' + VC_REP_NAME[big.id] + ' ' + vcFmt(big.pc, 'spct') + ' on ' + d3.utcFormat('%b %-d')(big.t) + '.');
  const fg = (id) => { const s = vcSeriesOf(id), a = vcAtOrBefore(s, e0, 7), b = vcAtOrBefore(s, e1, 7); return a && b ? vcF('.0f')(a.v) + ' → ' + vcF('.0f')(b.v) : null; };
  const f1 = fg('fng'), f2 = fg('cnnfg');
  if (f1 || f2) extra.push('Fear & Greed over the month: ' + [f1 ? 'crypto ' + f1 : '', f2 ? 'stocks ' + f2 : ''].filter(Boolean).join(', ') + '.');
  if (extra.length) {
    const det = document.createElement('details'); det.className = 'vc-more vc-rep-more'; det.open = vcRepMore;
    const sm = document.createElement('summary'); sm.textContent = 'More about ' + d3.utcFormat('%B')(vcMonthEndT(i));
    sm.insertAdjacentHTML('beforeend', '<svg class="vc-fold-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
    det.appendChild(sm);
    extra.forEach((t) => { const q = document.createElement('p'); q.textContent = t; det.appendChild(q); });
    det.addEventListener('toggle', () => { vcRepMore = det.open; });
    el.appendChild(det);
  }
};
dash.draw('report', vcReport);

// ---------------------------------------------------------------- how the picks did
// a yardstick over each pick's own window: the S&P 500 for markets, the N64 and GameCube baskets for collectibles
const vcYardMove = (ids, t0, days) => {
  const mv = ids.map((id) => { const ser = vcSeriesOf(id), a = vcOnOrBefore(ser, t0), b = vcOnOrBefore(ser, new Date(+t0 + days * 864e5)); return a && b ? 100 * (b / a - 1) : null; })
    .filter((v) => v != null);
  return mv.length ? mv.reduce((a, v) => a + v, 0) / mv.length : null;
};
dash.draw('scorecard', (el) => {
  el.replaceChildren();
  if (vcWait(el, 'picks')) return;
  const g = el.dataset.group || 'markets';
  const picks = vcGroupPicks(g), days = vcGroupDays(picks, g);
  const stat = (label, tipKey, value, cls, sub) => {
    const w = document.createElement('div'); const dt = document.createElement('dt');
    dt.appendChild(tipKey ? vcTipSpan(tipKey, label) : document.createTextNode(label));
    const dd = document.createElement('dd'); if (cls) dd.className = cls; dd.textContent = value;
    w.append(dt, dd);
    if (sub) { const s = document.createElement('span'); s.className = 'sub'; s.textContent = sub; w.appendChild(s); }
    el.appendChild(w);
  };
  if (!picks.length) {
    stat('Picks so far', null, '0', 'flat', g === 'collectibles' ? 'The first one appears when a game sells far under or over its usual price.' : 'The first one appears when a reading hits an extreme.');
    return;
  }
  const judged = picks.filter((r) => vcVerdict(r) != null);
  if (!judged.length) {
    const first = picks.map((p) => vcDueT(p)).filter((t) => t && !isNaN(t)).sort((a, b) => a - b)[0];
    stat('Right after ' + vcLen(days), 'right', '—', 'flat', first ? 'First verdict ' + vcShortDate(first) : '');
    const nb = picks.filter((p) => p.side === 'buy').length, ns = picks.length - nb;
    stat('Open picks', null, String(picks.length), null, nb + (nb === 1 ? ' buy' : ' buys') + ' · ' + ns + (ns === 1 ? ' sell' : ' sells'));
    const live = picks.filter((p) => vcNum(p.since_pct) != null);
    const avg = live.length ? live.reduce((a, p) => a + (p.side === 'buy' ? 1 : -1) * vcNum(p.since_pct), 0) / live.length : null;
    stat('So far', 'callway', vcFmt(avg, 'spct'), vcCls(avg), 'Average move since picked, the calls’ way');
    return;
  }
  const hits = judged.filter((r) => r.worked).length;
  const pct = Math.round(100 * hits / judged.length);
  const b = judged.filter((r) => r.side === 'buy'), sl = judged.filter((r) => r.side === 'sell');
  const ch = judged.map((r) => vcNum(r.chance)).filter((v) => v != null);
  const luck = ch.length ? Math.round(ch.reduce((a, v) => a + v, 0) / ch.length) : 50;
  stat('Right after ' + vcLen(days), 'right', hits + ' of ' + judged.length, pct > luck ? 'up' : pct < luck ? 'down' : 'flat',
    pct + '% · luck alone ' + luck + '% · buys ' + b.filter((r) => r.worked).length + '/' + b.length + ' · sells ' + sl.filter((r) => r.worked).length + '/' + sl.length);
  const way = judged.reduce((a, p) => a + (p.side === 'buy' ? 1 : -1) * vcVerdict(p), 0) / judged.length;
  stat('Average result', 'callway', vcFmt(way, 'spct'), vcCls(way), 'In the call’s direction, ' + vcLen(days) + ' on');
  const games = g === 'collectibles' && vcSeriesOf('idx:n64').length && vcSeriesOf('idx:gc').length;
  const ym = judged.map((p) => { const t0 = vcDate(p.start); return isNaN(t0) ? null : vcYardMove(games ? ['idx:n64', 'idx:gc'] : ['voo'], t0, vcJudgeDays(p)); }).filter((v) => v != null);
  const yavg = ym.length ? ym.reduce((a, v) => a + v, 0) / ym.length : null;
  if (games) stat('All games, same ' + vcLen(days), 'gamesyard', vcFmt(yavg, 'spct'), vcCls(yavg), 'What the whole N64 and GameCube baskets did');
  else stat('S&P 500, same ' + vcLen(days), 'sp500', vcFmt(yavg, 'spct'), vcCls(yavg), 'What simply holding it did');
});
dash.draw('openpicks', (el) => {
  el.replaceChildren();
  const open = vcGroupPicks(el.dataset.group || 'markets').filter((r) => vcVerdict(r) == null);
  if (!open.length) return;
  const h = document.createElement('h3'); h.textContent = 'Waiting for a verdict'; el.appendChild(h);
  open.forEach((r) => {
    const row = document.createElement('div'); row.className = 'vc-since-row';
    const n = document.createElement('span'); n.className = 'nm'; n.textContent = r.name;
    const right = document.createElement('span'); right.className = 'rt';
    const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = r.side_label;
    vcChipStyle(tag, r.side === 'buy' ? 'Very low' : 'Very high');
    const mv = document.createElement('span'); mv.className = 'v';
    const v = vcNum(r.since_pct) == null ? null : vcRound(vcNum(r.since_pct), 1);
    mv.classList.add(v == null || v === 0 ? 'flat' : ((r.side === 'buy') === (v > 0) ? 'good' : 'bad'));
    mv.textContent = vcFmt(v, 'spct');
    const dueT = vcDueT(r);
    const due = document.createElement('span'); due.className = 'due'; due.textContent = 'verdict ' + (dueT ? vcShortDate(dueT) : '—');
    right.append(tag, mv, due); row.append(n, right); el.appendChild(row);
  });
});
dash.draw('picktable', (tb) => {
  tb.replaceChildren();
  if (vcWait(tb, 'picks')) return;
  const fields = [...tb.closest('table').querySelectorAll('th[data-field]')].map((th) => [th.dataset.field, th.className]);
  const rows = vcGroupPicks(tb.dataset.group || 'markets');
  const vth = tb.closest('table').querySelector('th[data-field="verdict_pct"]');
  if (vth && rows.length) vth.textContent = 'After ' + vcLen(vcGroupDays(rows, tb.dataset.group || 'markets'));
  if (!rows.length) {
    const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = fields.length; td.className = 'vc-empty-td';
    td.textContent = 'No picks yet.'; tr.appendChild(td); tb.appendChild(tr); return;
  }
  rows.forEach((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r.id;
    const way = (v) => { const n = vcNum(v) == null ? 0 : vcRound(vcNum(v), 1); return n === 0 ? 'flat' : ((r.side === 'buy') === (n > 0) ? 'good' : 'bad'); };
    fields.forEach(([f, cls]) => {
      const td = document.createElement('td'); if (cls.includes('hide-s')) td.classList.add('hide-s');
      const v = r[f];
      if (f === 'name') { td.className = 'name'; td.textContent = v ?? '—'; }
      else if (f === 'start_label') { td.className = 'date'; td.textContent = r.start && !isNaN(vcDate(r.start)) ? vcDay(r.start) : (v ?? '—'); }
      else if (f === 'side_label') { td.className = 'side ' + (r.side === 'buy' ? 'good' : 'bad'); td.textContent = v ?? '—'; }
      else if (f === 'entry' || f === 'now') { td.classList.add('r'); td.textContent = vcUSD(v); }
      else if (f === 'verdict_pct') { const x = vcVerdict(r); td.classList.add('r', way(x)); td.textContent = vcFmt(x, 'spct'); }
      else if (f === 'since_pct' || f === 'd30_pct' || f === 'd180_pct') { td.classList.add('r', way(v)); td.textContent = vcFmt(v, 'spct'); }
      else td.textContent = v ?? '—';
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
});
const vcPickChart = (el) => {
  el.replaceChildren();
  if (vcWait(el, 'picks', 'history')) return;
  const g = el.dataset.group || 'markets';
  const picks = vcGroupPicks(g);
  if (!picks.length) { const p = document.createElement('p'); p.className = 'vc-empty'; p.textContent = 'No picks yet.'; el.appendChild(p); return; }
  // dashed lines where the picks get judged: 30 days for markets; 3 and 6 months for collectibles
  const jd = vcGroupDays(picks, g);
  const marks = [...new Set([jd, ...(g === 'collectibles' && jd >= 60 ? [180] : [])])].sort((a, b) => a - b);
  if (!vcHist()) return;
  const lines = picks.map((p) => {
    const t0 = vcDate(p.start), e = vcNum(p.entry);
    if (isNaN(t0) || !(e > 0)) return null;
    const pts = vcSeriesOf(p.asset).filter((q) => q.t >= t0).map((q) => ({ x: (q.t - t0) / 864e5, y: (q.v / e - 1) * 100 }));
    if (!pts.length || pts[0].x > 0) pts.unshift({ x: 0, y: 0 });
    return { p, pts };
  }).filter(Boolean);
  if (!lines.length || d3.max(lines, (l) => l.pts.length) < 2) {
    const p = document.createElement('p'); p.className = 'vc-empty';
    p.textContent = 'Lines start the day after a pick.';
    el.appendChild(p); return;
  }
  const W = Math.max(300, el.clientWidth), H = W < 560 ? 210 : 250, mg = { l: 44, r: 16, t: 12, b: 26 };
  const maxX = Math.max(marks[marks.length - 1], d3.max(lines, (l) => d3.max(l.pts, (q) => q.x)));
  const x = d3.scaleLinear([0, maxX], [mg.l, W - mg.r]);
  const y = d3.scaleLinear(d3.extent([0, ...lines.flatMap((l) => l.pts.map((q) => q.y))]), [H - mg.b, mg.t]).nice();
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const yt = y.ticks(4);
  // enough decimals that small steps don't print the same label twice (+0.5% steps would show +1%, +1%)
  const yDec = yt.length > 1 ? d3.precisionFixed(Math.abs(yt[1] - yt[0])) : 0;
  svg.append('g').selectAll('line').data(yt).join('line').attr('x1', mg.l).attr('x2', W - mg.r).attr('y1', (v) => y(v)).attr('y2', (v) => y(v)).style('stroke', 'var(--vc-hair)');
  svg.append('g').selectAll('text').data(yt).join('text').attr('x', mg.l - 8).attr('y', (v) => y(v)).attr('dy', '0.32em').attr('text-anchor', 'end')
    .attr('font-size', 11).style('fill', 'var(--color-fg-muted)').text((v) => (v > 0 ? '+' : '') + vcF('.' + yDec + 'f')(v) + '%');
  svg.append('g').selectAll('text').data(x.ticks(W < 560 ? 4 : 6)).join('text').attr('x', (v) => x(v)).attr('y', H - 6).attr('text-anchor', 'middle')
    .attr('font-size', 11).style('fill', 'var(--color-fg-muted)').text((v) => vcF('.0f')(v) + 'd');
  svg.append('line').attr('x1', mg.l).attr('x2', W - mg.r).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--color-fg-muted)').attr('opacity', .6);
  marks.forEach((d) => {
    svg.append('line').attr('x1', x(d)).attr('x2', x(d)).attr('y1', mg.t).attr('y2', H - mg.b).style('stroke', 'var(--color-fg-muted)').attr('stroke-dasharray', '3 4').attr('opacity', .7);
    const atEnd = x(d) > W - mg.r - 60;  // keep the label inside the chart when the line sits at its right edge
    svg.append('text').attr('x', atEnd ? x(d) - 4 : x(d) + 4).attr('text-anchor', atEnd ? 'end' : 'start').attr('y', mg.t + 10).attr('font-size', 10.5).style('fill', 'var(--color-fg-muted)').text(vcLen(d));
  });
  const line = d3.line().x((q) => x(q.x)).y((q) => y(q.y));
  lines.forEach((l) => svg.append('path').datum(l.pts).attr('fill', 'none').style('stroke', l.p.side === 'buy' ? 'var(--vc-vlow)' : 'var(--vc-vhigh)')
    .attr('stroke-width', 1.6).attr('stroke-opacity', .75).attr('stroke-linejoin', 'round').attr('d', line));
  const tip = vcTip(el);
  const all = lines.flatMap((l) => l.pts.map((q) => ({ l, q })));
  svg.on('pointermove', (ev) => {
    const [mx, my] = vcPointer(ev, W, H);
    const best = d3.least(all, (z) => Math.hypot(x(z.q.x) - mx, y(z.q.y) - my));
    if (!best) return;
    tip.hidden = false; tip.replaceChildren();
    const a = document.createElement('div'); a.className = 't'; a.textContent = best.l.p.name + ' · ' + best.l.p.side_label + ' · picked ' + best.l.p.start_label;
    const b = document.createElement('div'); b.textContent = vcFmt(best.q.y, 'spct') + ' after ' + vcF('.0f')(best.q.x) + ' days';
    tip.append(a, b);
    const px = x(best.q.x) / W * el.clientWidth;
    tip.style.left = Math.max(0, Math.min(px - 60, el.clientWidth - 220)) + 'px'; tip.style.top = Math.max(0, y(best.q.y) / H * el.clientHeight - 56) + 'px';
  }).on('pointerleave', () => { tip.hidden = true; });
};
dash.draw('pickchart', vcPickChart);
dash.onData(() => {
  vcK10Redraw();
  document.querySelectorAll('[data-draw="fresh"]').forEach((el) => vcFresh(el));
  document.querySelectorAll('[data-draw="staleline"]').forEach((el) => vcStaleLine(el));
  document.querySelectorAll('[data-draw="board"]').forEach((el) => vcBoard(el));
  document.querySelectorAll('[data-draw="since"]').forEach((el) => vcSince(el));
  document.querySelectorAll('[data-draw="pickchart"]').forEach((el) => vcPickChart(el));
});

// ---------------------------------------------------------------- redraw charts when the width changes
// Charts are drawn to the width they have; a resize, a turned phone, a zoom, or opening a closed section
// (where a chart drew at no width) draws them again.
const vcRedrawCharts = (scope) => {
  const s = scope || document;
  s.querySelectorAll('[data-draw="meter"]').forEach((el) => vcMeter(el));
  s.querySelectorAll('[data-draw="spark"]').forEach((el) => vcSpark(el));
  s.querySelectorAll('[data-draw="k10chart"]').forEach((el) => vcK10.k10chart(el));
  s.querySelectorAll('[data-draw="pickchart"]').forEach((el) => vcPickChart(el));
};
(() => {
  const root = document.querySelector('.vc'); if (!root) return;
  let w = root.clientWidth, timer = 0;
  const later = () => { clearTimeout(timer); timer = setTimeout(() => vcRedrawCharts(), 150); };
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { const nw = root.clientWidth; if (Math.abs(nw - w) < 2) return; w = nw; later(); }).observe(root);
  else window.addEventListener('resize', later);
  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d && d.open && d.querySelector && d.querySelector('[data-draw="pickchart"],[data-draw="k10chart"],[data-draw="spark"],[data-draw="meter"]')) vcRedrawCharts(d);
  }, true);
})();

dash.draw('tests', (el) => {
  const d = vcData('evidence');
  el.replaceChildren();
  if (vcWait(el, 'evidence') || d.status !== 'ok') return;
  const blocks = new Map();
  d.data.slice().sort((a, b) => ((+a.block_order || 0) - (+b.block_order || 0)) || ((+a.order) - (+b.order))).forEach((r) => {
    const k = r.block || r.signal; if (k === 'cnn' || k === 'bang') return;  // CNN's gauge left the page on Dec 12, 2026; the round-number BANGs on Dec 18
    if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(r);
  });
  blocks.forEach((rows, k) => {
    const base = rows.find((r) => String(r.id).endsWith('-any')) || rows[rows.length - 1];
    const box = document.createElement('div'); box.className = 'vc-test';
    const h = document.createElement('h3'); h.textContent = rows[0].title || rows[0].signal || '';
    if (String(k).startsWith('p-')) { const t = document.createElement('span'); t.className = 'vc-test-new'; t.textContent = 'Found by Claude'; h.appendChild(t); }
    const cap = document.createElement('p'); cap.className = 'vc-note'; cap.textContent = base.tested || '';
    const table = document.createElement('table');
    const hr = document.createElement('tr');
    const multi = rows.some((r) => r.n3 != null);
    const cols = multi
      ? [['Reading', null, ''], ['1 month', 'avgmove', 'r'], ['3 months', 'avgmove', 'r'], ['6 months', 'avgmove', 'r']]
      : [['Reading', null, ''], ['Avg move', 'avgmove', 'r'], ['Rose', 'rose', 'r'], [base.unit || 'Count', 'count', 'r']];
    cols.forEach(([label, tk, cls]) => {
      const th = document.createElement('th'); if (cls) th.className = cls; th.appendChild(tk ? vcTipSpan(tk, label) : document.createTextNode(label)); hr.appendChild(th);
    });
    const thead = document.createElement('thead'); thead.appendChild(hr);
    const tb = document.createElement('tbody');
    const FEW = 30;  // under this many cases a row or cell is too thin to judge
    const moveCell = (avg, rose, n) => {
      const td = document.createElement('td'); td.className = 'r';
      if (multi && vcNum(n) != null && n < FEW) td.classList.add('thin');
      const v = document.createElement('span'); v.className = vcCls(avg); v.textContent = vcFmt(avg, 'spct');
      td.appendChild(v);
      if (multi && vcNum(rose) != null) {
        // the count drops out on phones, where the table has no room for it
        const sub = document.createElement('span'); sub.className = 'rose'; sub.textContent = vcFmt(rose, 'pct0') + ' rose';
        const c = document.createElement('span'); c.className = 'n'; c.textContent = ' · ' + vcFmt(n, 'int'); sub.appendChild(c);
        td.appendChild(sub);
      }
      return td;
    };
    rows.forEach((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.id; if (r === base) tr.className = 'base';
      const a = document.createElement('td'); a.textContent = r.reading ?? '—';
      if (r !== base && vcNum(r.n) != null && r.n < FEW) {
        tr.classList.add('thin');
        const f = vcTipSpan('few', 'few cases'); f.classList.add('vc-few'); a.appendChild(f);
      }
      if (multi) tr.append(a, moveCell(r.avg, r.rose, r.n), moveCell(r.avg3, r.rose3, r.n3), moveCell(r.avg6, r.rose6, r.n6));
      else {
        const c = document.createElement('td'); c.className = 'r'; c.textContent = vcFmt(r.rose, 'pct0');
        const n = document.createElement('td'); n.className = 'r'; n.textContent = vcFmt(r.n, 'int');
        tr.append(a, moveCell(r.avg), c, n);
      }
      tb.appendChild(tr);
    });
    table.append(thead, tb);
    const wrap = document.createElement('div'); wrap.className = 'vc-tablewrap'; wrap.appendChild(table);
    box.append(h, cap, wrap);
    if (base.verdict) { const v = document.createElement('p'); v.className = 'vc-verdict'; v.textContent = base.verdict; box.appendChild(v); }
    el.appendChild(box);
  });
});
dash.draw('bands', (el) => {
  el.replaceChildren();
  let lo = 0;
  VC_BANDS.forEach(([cut, label, c]) => {
    const s = document.createElement('span');
    s.style.background = `color-mix(in srgb, var(${c}) 17%, transparent)`;
    s.style.color = `color-mix(in srgb, var(${c}) var(--vc-chipink), var(--color-fg))`;
    s.textContent = label + (cut === Infinity ? ' · ' + lo + '+' : ' · ' + lo + '–' + (cut - 1));
    s.dataset.tip = 'band'; s.dataset.band = label; s.tabIndex = 0;
    lo = cut; el.appendChild(s);
  });
});
// ---------------------------------------------------------------- look back (Dec 13, 2026)
// Each morning and evening update is saved as a commit of the website's GitHub repo, so "Look back" lists those
// commits and shows one as the page read then: mood, headline, scores, write-up, picks, dots and moon shots. It runs on
// the website (its page carries <meta name="vc-site">, and the host name backs that up); the dashboard's button opens
// the website instead.
const VC_SITE = !!document.querySelector('meta[name="vc-site"]') || /(^|\.)vibecheck-snowy\.vercel\.app$/.test(location.hostname);
const VC_SITE_URL = 'https://vibecheck-snowy.vercel.app/';
const VC_REPO = 'nighthawk-rises/vibecheck-';
const VC_MOODS = [[20, '\u{1F976}', 'FROZEN'], [40, '\u{1F62C}', 'SHAKY'], [60, '\u{1F610}', 'CALM'], [80, '\u{1F60E}', 'WARM'], [Infinity, '\u{1F525}', 'HOT']];
const vcLook = { list: null, runs: new Map(), fromPage: false, depth: 0, listY: 0, pageY: 0, inited: false };
const vcEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
const vcET = (d, opt) => new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'America/New_York' }, opt)).format(d);
const vcLookOn = () => { const m = /^#look(?:=([0-9a-f]{7,40}))?$/.exec(location.hash); return m ? (m[1] || '') : null; };
const vcLookBox = () => document.getElementById('vc-look');
const vcLookGet = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
// one saved update: its day and part (morning or evening) as the run's commit message names them ("Evening data for
// 2026-12-12", "Data for 2026-12-13 (morning copy)"), else from the time it was saved
const vcLookItem = (c) => {
  const who = c && c.commit ? (c.commit.committer || c.commit.author || {}) : {};
  const at = new Date(who.date), msg = (c && c.commit && c.commit.message) || '';
  if (!c || !/^[0-9a-f]{40}$/.test(c.sha || '') || isNaN(at)) return null;
  const md = /\b(20\d\d-\d\d-\d\d)\b/.exec(msg);
  const date = md ? md[1] : new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
  const noon = new Date(date + 'T12:00:00Z');
  if (isNaN(noon)) return null;
  const part = /^evening/i.test(msg) ? 'Evening' : /morning/i.test(msg) ? 'Morning' : +vcET(at, { hour: 'numeric', hourCycle: 'h23' }) < 13 ? 'Morning' : 'Evening';
  const day = new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' },
    noon.getUTCFullYear() === new Date().getUTCFullYear() ? {} : { year: 'numeric' })).format(noon);
  return { sha: c.sha, at, date, day, part, time: vcET(at, { hour: 'numeric', minute: '2-digit' }) };
};
const vcLookSet = (title, sub, back) => {
  const box = vcLookBox();
  box.querySelector('.vc-look-title').textContent = title;
  box.querySelector('.vc-look-sub').textContent = sub || '';
  box.querySelector('[data-look="back"]').hidden = !back;
  const body = box.querySelector('.vc-look-body');
  body.replaceChildren();
  return body;
};
const vcLookFail = (body, msg, retry) => {
  body.replaceChildren(vcEl('p', 'vc-look-err', msg));
  if (retry) { const b = vcEl('button', 'vc-look-btn', 'Try again'); b.type = 'button'; b.addEventListener('click', retry); body.appendChild(b); }
};
const vcLookList = () => {
  const body = vcLookSet('Look back', 'Every morning and evening update the website saved, newest first. Tap one to see the page as it read then.', false);
  const draw = () => {
    body.replaceChildren();
    if (!vcLook.list.length) { body.appendChild(vcEl('p', 'vc-look-err', 'No saved updates yet.')); return; }
    const days = [];
    vcLook.list.forEach((it) => { const last = days[days.length - 1]; if (last && last.date === it.date) last.runs.push(it); else days.push({ date: it.date, day: it.day, runs: [it] }); });
    days.forEach((g) => {
      const row = vcEl('div', 'vc-look-day'), runs = vcEl('div', 'vc-look-runs');
      row.appendChild(vcEl('b', null, g.day));
      g.runs.slice().sort((a, b) => (a.part === b.part ? a.at - b.at : a.part === 'Morning' ? -1 : 1)).forEach((it) => { const a = vcEl('a', 'vc-look-run', it.part); a.href = '#look=' + it.sha; runs.appendChild(a); });
      row.appendChild(runs);
      body.appendChild(row);
    });
    requestAnimationFrame(() => { vcLookBox().scrollTop = vcLook.listY; });
  };
  if (vcLook.list) { draw(); return; }
  body.appendChild(vcEl('p', 'vc-look-note', 'Loading the saved updates…'));
  vcLookGet('https://api.github.com/repos/' + VC_REPO + '/commits?path=data/summary.json&per_page=100')
    .then((j) => {
      // one morning and one evening a day: a re-run replaced the earlier copy, and the list is newest first
      const seen = new Set();
      vcLook.list = (Array.isArray(j) ? j : []).map(vcLookItem).filter((it) => { if (!it || seen.has(it.date + it.part)) return false; seen.add(it.date + it.part); return true; });
      if (vcLookOn() === '') draw();
    })
    .catch(() => { if (vcLookOn() === '') vcLookFail(body, "Couldn't load the saved updates. GitHub may be busy: try again in a minute.", vcLookList); });
};
const vcLookCapsule = (body, d, it) => {
  body.replaceChildren();
  const rows = Array.isArray(d.sum) ? d.sum.filter(Boolean) : [], snap = Array.isArray(d.snap) ? d.snap.filter(Boolean) : [];
  const kind = (k) => rows.filter((r) => r.kind === k).sort((a, b) => (vcNum(a.n) || 0) - (vcNum(b.n) || 0));
  const one = (k) => kind(k)[0] || null;
  const sec = (title) => { const s = vcEl('section', 'vc-look-sec'); if (title) s.appendChild(vcEl('h3', null, title)); body.appendChild(s); return s; };
  const top = sec(null);
  // the mood, by the scoring script's rule: the average score of the non-collectible markets, Bitcoin standing in
  // for the crypto Fear & Greed gauge
  let mrows = snap.filter((r) => vcNum(r.heat) != null && r.group !== 'Collectibles');
  if (mrows.some((r) => r.id === 'btc')) mrows = mrows.filter((r) => r.id !== 'fng');
  if (mrows.length) {
    const avg = Math.round(mrows.reduce((t, r) => t + vcNum(r.heat), 0) / mrows.length);
    const m = VC_MOODS.find((x) => avg < x[0]);
    const p = vcEl('p', 'vc-look-mood', m[1] + ' ' + m[2]);
    p.appendChild(vcEl('small', null, 'average score ' + avg + ' across ' + mrows.length + ' markets'));
    top.appendChild(p);
  }
  const head = one('headline');
  if (head && head.text) top.appendChild(vcEl('p', 'vc-look-take', head.text));
  const asof = one('asof');
  if (asof && asof.text) top.appendChild(vcEl('p', 'vc-look-note', asof.text));
  const named = !it && asof && /^([^·]+?)\s*·.*?\b\d{1,2}:\d{2}\s*(AM|PM)\b/.exec(asof.text);
  if (named) vcLookBox().querySelector('.vc-look-title').textContent = named[1] + ' · ' + (named[2] === 'AM' ? 'Morning' : 'Evening');
  if (snap.length) {
    const s = sec('Scores'), t = vcEl('table', 'vc-look-t'), hr = vcEl('tr'), tb = vcEl('tbody');
    [['Market', ''], ['Then', 'r'], ['1 day', 'r hide-s'], ['Score', 'r'], ['Rating', 'r']].forEach(([h, c]) => hr.appendChild(vcEl('th', c, h)));
    t.appendChild(vcEl('thead')).appendChild(hr);
    t.appendChild(tb);
    snap.forEach((r) => {
      if (!r.name) return;
      const tr = vcEl('tr'), usd = r.unit === 'usd', c1 = vcNum(r.chg1d);
      tr.appendChild(vcEl('td', null, r.name));
      tr.appendChild(vcEl('td', 'r', vcNum(r.value) == null ? '—' : usd ? vcUSD(r.value) : vcFmt(r.value, 'int')));
      tr.appendChild(vcEl('td', 'r hide-s ' + vcCls(c1, usd ? 1 : 0), c1 == null ? '—' : usd ? vcFmt(c1, 'spct') : (vcRound(c1, 0) > 0 ? '+' : '') + vcFmt(c1, 'int') + ' pts'));
      tr.appendChild(vcEl('td', 'r', vcFmt(r.heat, 'int')));
      const td = vcEl('td', 'r');
      if (r.rating) { const chip = vcEl('span', 'vc-look-chip', r.rating); vcChipStyle(chip, r.rating); td.appendChild(chip); }
      tr.appendChild(td);
      tb.appendChild(tr);
    });
    s.appendChild(t);
  }
  const items = (title, list, line) => {
    if (!list.length) return;
    const s = sec(title);
    list.forEach((r) => {
      const [b, p, more] = line(r), box = vcEl('div', 'vc-look-item');
      if (b) box.appendChild(vcEl('b', null, b));
      if (p) box.appendChild(vcEl('p', null, p));
      if (more && more !== p) { const det = vcEl('details'); det.appendChild(vcEl('summary', null, 'More')); det.appendChild(vcEl('p', null, more)); box.appendChild(det); }
      s.appendChild(box);
    });
  };
  items('The write-up', kind('para'), (r) => [null, r.short || r.text, r.text]);
  items('Coldest', kind('cold'), (r) => [r.name, r.short || r.text, r.text]);
  items('Hottest', kind('hot'), (r) => [r.name, r.short || r.text, r.text]);
  items('Buys', kind('buy'), (r) => [r.name, r.short || r.text, r.text]);
  items('Sells', kind('sell'), (r) => [r.name, r.short || r.text, r.text]);
  items('Connecting dots', kind('dot'), (r) => [r.name, r.short || r.text, r.text]);
  items('Moon shots', kind('moonshot'), (r) => [(r.n ? r.n + '. ' : '') + (r.name || r.ticker || '') + (r.ticker && r.name ? ' (' + r.ticker + ')' : '') + (vcNum(r.price) != null ? ' · ' + vcUSD(r.price) : ''), r.text, r.risk ? 'Risk: ' + r.risk : null]);
  items('Showtimes', kind('showtime'), (r) => [[r.date_text || (r.date ? vcDay(r.date) : ''), r.name].filter(Boolean).join(' · '), r.short || r.text, r.text]);
  items('Alerts that day', kind('alert'), (r) => [null, r.text, null]);
  body.appendChild(vcEl('p', 'vc-look-note', 'As the page read then: every price, score and word comes from that update' + (it ? ', saved ' + it.day + ' at ' + it.time + ' New York time.' : '.')));
};
const vcLookRun = (sha) => {
  const it = vcLook.list && vcLook.list.find((x) => x.sha === sha);
  const body = vcLookSet(it ? it.day + ' · ' + it.part : 'A past update', it ? 'Saved at ' + it.time + ' New York time.' : '', true);
  vcLookBox().scrollTop = 0;
  const draw = (d) => { if (vcLookOn() === sha) vcLookCapsule(body, d, it); };
  if (vcLook.runs.has(sha)) { draw(vcLook.runs.get(sha)); return; }
  body.appendChild(vcEl('p', 'vc-look-note', 'Loading…'));
  const raw = (f) => vcLookGet('https://raw.githubusercontent.com/' + VC_REPO + '/' + sha + '/data/' + f + '.json');
  Promise.all([raw('summary'), raw('snapshot')])
    .then(([s, p]) => { const d = { sum: Array.isArray(s) ? s : (s && s.rows) || [], snap: Array.isArray(p) ? p : (p && p.rows) || [] }; vcLook.runs.set(sha, d); draw(d); })
    .catch(() => { if (vcLookOn() === sha) vcLookFail(body, "Couldn't load that update. Try again in a minute.", () => vcLookRun(sha)); });
};
const vcLookOffsite = () => {
  const body = vcLookSet('Look back', '', false);
  body.appendChild(vcEl('p', 'vc-look-err', 'Look back lives on the website, which keeps every saved update.'));
  const a = vcEl('a', 'vc-look-btn', 'Open it on the website →'); a.href = VC_SITE_URL + '#look'; a.target = '_blank'; a.rel = 'noopener';
  body.appendChild(a);
};
const vcLookRoute = (ev) => {
  const box = vcLookBox();
  if (!box) return;
  const on = vcLookOn(), old = ev && typeof ev.oldURL === 'string' ? (ev.oldURL.split('#')[1] || '') : null;
  const wasLook = old != null && /^look(=|$)/.test(old);
  if (on == null) {
    vcLook.fromPage = false; vcLook.depth = 0;
    if (!box.hidden) {
      box.hidden = true; document.documentElement.classList.remove('vc-look-open');
      const y = vcLook.pageY || 0; requestAnimationFrame(() => window.scrollTo(0, y));  // back where the page was
    }
    return;
  }
  if (old != null && !wasLook) { vcLook.fromPage = true; vcLook.depth = 1; }
  else if (old === 'look' && on) { vcLook.listY = box.scrollTop; vcLook.depth++; }
  else if (wasLook && old !== 'look' && on === '') vcLook.depth = Math.max(1, vcLook.depth - 1);
  if (box.hidden) { vcLook.pageY = window.scrollY || 0; box.hidden = false; document.documentElement.classList.add('vc-look-open'); }
  if (!VC_SITE) vcLookOffsite(); else if (on) vcLookRun(on); else vcLookList();
};
const vcLookClose = () => {
  if (vcLook.fromPage && vcLook.depth > 0) { history.go(-vcLook.depth); return; }
  history.replaceState(null, '', location.pathname + location.search);
  vcLookRoute();
};
const vcLookInit = () => {
  const box = vcLookBox();
  if (!box || vcLook.inited) return;
  vcLook.inited = true;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-look]');
    if (!b) return;
    if (b.dataset.look === 'close') vcLookClose();
    else if (vcLook.depth > 1) history.back();  // the list is the step before
    else { history.replaceState(null, '', location.pathname + location.search + '#look'); vcLookRoute(); }  // came straight to a run
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) vcLookClose(); });
  window.addEventListener('hashchange', vcLookRoute);
  vcLookRoute();
};
dash.draw('lookbtn', (el) => {
  if (VC_SITE) { el.setAttribute('href', '#look'); el.removeAttribute('target'); el.removeAttribute('rel'); }
  else { el.setAttribute('href', VC_SITE_URL + '#look'); el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); }
  vcLookInit();
});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vcLookInit); else vcLookInit();

