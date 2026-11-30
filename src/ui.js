/* ============================================================
   UI layer: helpers, icons, module registry, views, charts.
   ============================================================ */
const $ = (q, r) => (r || document).querySelector(q);
const $$ = (q, r) => [...(r || document).querySelectorAll(q)];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let LANG = 'en';
function t(k, v) {
  let s = (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;
  if (v) s = s.replace(/\{(\w+)\}/g, (_, n) => v[n] != null ? v[n] : '');
  return s;
}
const S = () => Store.state;
const UI = {
  ym: D.curYM(), view: 'dashboard', tx: { mode: 'month', anchor: D.today(), q: '', type: '', cat: '', limit: 80 },
  flowMode: 'day', donutSel: null, calcSel: 12, banner: null, bannerHidden: false, booted: false
};

const M = (sen, cls) => `<span class="num${sen < 0 ? ' neg' : ''}${cls ? ' ' + cls : ''}">${Money.fmt(sen)}</span>`;
const monthLabel = ym => t('m' + +ym.slice(5, 7)) + ' ' + ym.slice(0, 4);
const monthShort = ym => t('ms' + +ym.slice(5, 7));
const fmtDate = d => +d.slice(8, 10) + ' ' + t('ms' + +d.slice(5, 7)) + ' ' + d.slice(0, 4);
const fmtDay = d => t('dw' + D.dow(d)) + ', ' + +d.slice(8, 10) + ' ' + t('ms' + +d.slice(5, 7));
const pct = v => v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1) + '%';
const hasData = s => !!(s && ((s.tx && s.tx.length) || (s.recurring && s.recurring.length) || (s.goals && s.goals.length) || (s.settings && (s.settings.plannedSavings || s.settings.openingSavings))));

/* ---------- Icons (24px stroke set) ---------- */
const IC = {
  wallet: 'M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3M3 7h16a2 2 0 0 1 2 2v3M21 12h-4a2 2 0 0 0 0 4h4z',
  up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M19 12l-7 7-7-7',
  piggy: 'M5 11.5C5 8 8.1 5.5 12 5.5c2.6 0 4.8 1 6 2.6h2v4h-1.6a6.5 6.5 0 0 1-2.4 3V19h-3v-2h-3v2H7v-3.7a5.6 5.6 0 0 1-2-3.8zM15.5 10.5h.01M3 10.5c.4.9 1.1 1.4 2 1.5M10 5.6V4.5',
  bolt: 'M13 2L4.5 14H11l-1 8 8.5-12H12z', drop: 'M12 3.5s-6 6.4-6 10.7a6 6 0 0 0 12 0C18 9.9 12 3.5 12 3.5z',
  utensils: 'M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.2 1-3.5 3.2-3.5 6v4H17',
  fuel: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 8l3 2v7a1.5 1.5 0 0 0 3 0V8l-3-3',
  wifi: 'M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01',
  bag: 'M5.5 7h13l1 14h-15zM9 7a3 3 0 0 1 6 0', house: 'M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5',
  car: 'M3.5 13l1.8-4.6A2 2 0 0 1 7.2 7h9.6a2 2 0 0 1 1.9 1.4l1.8 4.6v4.5h-17zM6.5 17.5V20M17.5 17.5V20M7 13.8h.01M17 13.8h.01M3.5 13h17',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12h.01',
  chart: 'M4 20h16M7 16v-4M12 16V7M17 16v-7', line: 'M3 17l5-5 4 3 9-9M3 21h18',
  calc: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2.5v2.5M12 19v2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M2.5 12H5M19 12h2.5M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', del: 'M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5M14 11v5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6.2M9.5 20h.01M17 20h.01', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  bank: 'M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18', heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  grad: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a6 6 0 0 0-4-5.6',
  game: 'M6.5 9.5h4M8.5 7.5v4M15 10h.01M18 8h.01M7 5h10a5 5 0 0 1 5 5v1a4.5 4.5 0 0 1-8 2.8h-4A4.5 4.5 0 0 1 2 11v-1a5 5 0 0 1 5-5z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z',
  handheart: 'M12 8a3 3 0 0 1 5-2.2 3 3 0 0 1 0 4.2L12 14.5 7 10a3 3 0 0 1 0-4.2A3 3 0 0 1 12 8zM3 16h4l3 2h5a1.5 1.5 0 0 0 0-3h-3M15 15.5l4-2a1.5 1.5 0 0 1 2 2.2L15 20.5H3',
  phone: 'M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM11 18h2',
  coffee: 'M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h1.5a2.5 2.5 0 0 1 0 5H17M8 2.5v3M12 2.5v3', plane: 'M2.5 12.5l19-8-5.5 16-4.5-6.5zM11.5 14l10-9.5',
  gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-1.5-3-4.5-3.5-5-2s1.5 2 5 2zm0 0c1.5-3 4.5-3.5 5-2s-1.5 2-5 2z',
  briefcase: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5',
  laptop: 'M5 5h14v10H5zM2.5 19h19', star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z',
  coins: 'M9 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM15.5 9.2a5 5 0 1 1-6.3 6.3M8 6.5h1.2v3.5', percent: 'M19 5L5 19M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  receipt: 'M6 2.5h12v19l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4', dots: 'M5 12h.01M12 12h.01M19 12h.01',
  sound: 'M4 9.5v5h3.5l4.5 4V5.5l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11', mute: 'M4 9.5v5h3.5l4.5 4V5.5l-4.5 4zM16 10l5 5M21 10l-5 5',
  sun: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.5 6.5 0 0 0 10 10z', monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9M12 3C9.5 5.5 8.2 8.5 8.2 12s1.3 6.5 3.8 9',
  plus: 'M12 5v14M5 12h14', l: 'M15 6l-6 6 6 6', r: 'M9 6l6 6-6 6', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5',
  undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', dl: 'M12 4v11M7 10l5 5 5-5M4 20h16', ul: 'M12 16V5M7 10l5-5 5 5M4 20h16',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  repeat: 'M17 2.5l3.5 3.5-3.5 3.5M3.5 11v-1A4 4 0 0 1 7.5 6h13M7 21.5L3.5 18 7 14.5M20.5 13v1a4 4 0 0 1-4 4h-13',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01', lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  alert: 'M12 3.5l9.5 16.5h-19zM12 10v4.5M12 17.5h.01', note: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4', flow: 'M4 8h13l-3-3M20 16H7l3 3'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || IC.dots}"/></svg>`;
const bub = (icon, color, cls) => `<span class="bub ${cls || ''}" style="--c:${PALETTE[color] || PALETTE.grey}">${ic(icon)}</span>`;
const LOGO = `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="12" width="38" height="28" rx="9" fill="#9B7BF0"/><rect x="5" y="12" width="38" height="12" rx="9" fill="#AE93F7"/><path d="M9 14l20-7.5a3 3 0 0 1 3.8 1.9L34.6 13" fill="none" stroke="#F7A8CC" stroke-width="3.2" stroke-linecap="round"/><rect x="27" y="21" width="16" height="10" rx="5" fill="#FFD3E6"/><circle cx="33" cy="26" r="2.6" fill="#34C79A"/></svg>`;
const btn = (act, label, o = {}) => `<button type="button" class="btn ${o.cls || ''}" data-act="${act}"${o.data ? ' ' + Object.entries(o.data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ') : ''}${o.title ? ` aria-label="${esc(o.title)}" title="${esc(o.title)}"` : ''}>${o.icon ? ic(o.icon) : ''}${label ? `<span>${label}</span>` : ''}</button>`;
const iconBtn = (act, icon, title, data) => btn(act, '', { cls: 'ib', icon, title, data });

/* ---------- Categories / looks ---------- */
function lookOf(list, id, pre) {
  const c = list.find(x => x.id === id);
  return c ? { name: c.name || t(pre + c.key), icon: c.icon || 'dots', color: c.color || 'grey' } : { name: t('unknown'), icon: 'dots', color: 'grey' };
}
const catLook = id => lookOf(S().categories, id, 'cat.');
const srcLook = id => lookOf(S().sources, id, 'src.');
const catName = id => catLook(id).name;
const srcName = id => srcLook(id).name;
const goalName = id => { const g = S().goals.find(x => x.id === id); return g ? g.name : ''; };
function txLook(x) {
  if (x.type === 'income') return srcLook(x.srcId);
  if (x.type === 'expense') return catLook(x.catId);
  const g = x.goalId ? goalName(x.goalId) : '';
  return { name: (x.type === 'save' ? t('tx.toSavings') : t('tx.fromSavings')) + (g ? ' · ' + g : ''), icon: x.goalId ? 'target' : 'piggy', color: x.type === 'save' ? 'lavender' : 'pink' };
}
const txTitle = x => txLook(x).name;

/* ---------- Module registry (future modules register here) ---------- */
const MODULES = [
  { id: 'dashboard', icon: 'house', color: 'lavender', group: 'g.overview', month: true, render: vDashboard },
  { id: 'history', icon: 'clock', color: 'sky', group: 'g.overview', render: vHistory },
  { id: 'cash-flow', icon: 'chart', color: 'teal', group: 'g.overview', month: true, render: vCashflow },
  { id: 'income', icon: 'wallet', color: 'mint', group: 'g.money', month: true, render: vIncome },
  { id: 'expenses', icon: 'up', color: 'coral', group: 'g.money', month: true, render: vExpenses },
  { id: 'commitments', icon: 'cal', color: 'peach', group: 'g.money', month: true, render: vCommitments },
  { id: 'budget', icon: 'receipt', color: 'yellow', group: 'g.money', month: true, render: vBudget },
  { id: 'savings', icon: 'piggy', color: 'pink', group: 'g.savings', month: true, render: vSavings },
  { id: 'goals', icon: 'target', color: 'grape', group: 'g.savings', render: vGoals },
  { id: 'calculator', icon: 'calc', color: 'sky', group: 'g.savings', render: vCalculator },
  { id: 'preferences', icon: 'gear', color: 'grey', group: 'g.app', render: vPrefs }
];
const modById = id => MODULES.find(m => m.id === id) || MODULES[0];

/* ---------- Shared pieces ---------- */
function pageHead(mod, actions) {
  return `<header class="ph">${bub(mod.icon, mod.color, 'lg')}<div class="ph-t"><h1>${t('nav.' + mod.id)}</h1>${mod.month ? `<p class="muted">${monthLabel(UI.ym)}</p>` : ''}</div><div class="ph-act">${actions || ''}</div></header>`;
}
function emptyBox(icon, text, actions) { return `<div class="empty"><span class="empty-ic">${ic(icon)}</span><p>${text}</p>${actions ? `<div class="row-btns">${actions}</div>` : ''}</div>`; }
function txRow(x, o = {}) {
  const L = txLook(x), sign = x.type === 'income' ? '+' : x.type === 'expense' ? '−' : '';
  const tag = x.type === 'save' || x.type === 'withdraw' ? `<span class="tag">${ic('flow')}${t('tag.transfer')}</span>` : x.recId ? `<span class="tag">${ic('repeat')}${t(x.type === 'expense' ? 'tag.commitment' : 'tag.recurring')}</span>` : '';
  return `<li class="tx t-${x.type}">${bub(L.icon, L.color)}<div class="tx-main"><span class="tx-t"><b>${esc(L.name)}</b>${tag}</span><small>${o.noDate ? '' : fmtDate(x.date)}${x.note ? (o.noDate ? '' : ' · ') + esc(x.note) : ''}</small></div>
  <span class="tx-amt num">${sign}${Money.fmt(x.amount)}</span>${o.noAct ? '' : `<span class="tx-act">${iconBtn('edit-tx', 'edit', t('edit'), { id: x.id })}${iconBtn('del-tx', 'del', t('delete'), { id: x.id })}</span>`}</li>`;
}
const txList = (list, o) => `<ul class="list">${list.map(x => txRow(x, o)).join('')}</ul>`;
function iconBars(rows, total, lookFn) {
  if (!rows.length) return '';
  const max = Math.max(...rows.map(r => r.amount));
  return `<ul class="ibars">${rows.map(r => { const L = lookFn(r.id); return `<li>${bub(L.icon, L.color)}<div><div class="ib-top"><span>${esc(L.name)}</span><span class="num">${Money.fmt(r.amount)}</span></div><div class="pbar" style="--c:${PALETTE[L.color]}"><i style="width:${(r.amount / max * 100).toFixed(2)}%"></i></div><small class="muted">${pct(total ? r.amount * 100 / total : 0)}</small></div></li>`; }).join('')}</ul>`;
}
function kpi(icon, color, label, value, sub) { return `<div class="kpi">${bub(icon, color)}<p class="lbl">${label}</p><p class="val">${value}</p>${sub ? `<p class="sub">${sub}</p>` : ''}</div>`; }
function statusChip(st) {
  const map = { done: ['ok', 'check'], pending: ['info', 'clock'], overdue: ['bad', 'alert'], ok: ['ok', 'check'], near: ['warn', 'alert'], over: ['bad', 'alert'], none: ['info', 'receipt'] };
  const [c, i] = map[st] || map.none;
  return `<span class="chip c-${c}">${ic(i)}${t('st.' + st)}</span>`;
}
function ring(pctv, color, size, inner) {
  const r = 42, C = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pctv || 0));
  return `<div class="ring" style="--c:${PALETTE[color] || color};width:${size}px;height:${size}px"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="r-bg" cx="50" cy="50" r="${r}"/><circle class="r-fg" cx="50" cy="50" r="${r}" stroke-dasharray="${(C * p / 100).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 50 50)"/></svg><div class="ring-in">${inner || ''}</div></div>`;
}
function seg(act, cur, items, cls) { return `<div class="seg ${cls || ''}" role="group">${items.map(([v, l, i]) => `<button type="button" data-act="${act}" data-v="${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}">${i ? ic(i) : ''}<span>${l}</span></button>`).join('')}</div>`; }
const card = (title, body, o = {}) => `<section class="card ${o.cls || ''}">${title ? `<div class="ch"><h2>${o.icon ? bub(o.icon, o.color || 'lavender', 'sm') : ''}${title}</h2>${o.act || ''}</div>` : ''}${body}</section>`;

/* ============================================================
   VIEWS
   ============================================================ */
function vDashboard() {
  const s = S(), m = F.summary(s, UI.ym), mod = modById('dashboard');
  let h = `<header class="ph home"><div class="ph-t"><p class="muted">${monthLabel(UI.ym)}</p><h1>${t('dash.hello')}</h1></div><div class="ph-act">${btn('add-tx', t('act.add'), { cls: 'pri', icon: 'plus' })}</div></header>`;
  const done = [s.tx.some(x => x.type === 'income') || s.recurring.some(r => r.type === 'income'), s.recurring.some(r => r.type === 'expense'), s.settings.plannedSavings > 0 || Object.keys(s.savingsPlan.overrides).length > 0];
  if (!s.settings.hideWelcome && !done.every(Boolean)) {
    const step = (i, icon, color, label, act, data) => `<li class="${done[i] ? 'done' : ''}">${done[i] ? `<span class="bub" style="--c:${PALETTE.mint}">${ic('check')}</span>` : bub(icon, color)}<b>${label}</b>${done[i] ? '' : `<button type="button" class="btn sm pri" data-act="${act}"${data ? ` data-type="${data}"` : ''}>${ic('plus')}</button>`}</li>`;
    h += `<section class="card welcome"><div class="ch"><h2>${t(hasData(s) ? 'wel.titleCont' : 'wel.title')}</h2>${iconBtn('welcome-hide', 'x', t('bn.hide'))}</div><ol class="steps">
      ${step(0, 'wallet', 'mint', t('wel.s1'), 'add-tx', 'income')}${step(1, 'cal', 'peach', t('wel.s2'), 'rec-add', 'expense')}${step(2, 'target', 'lavender', t('wel.s3'), 'plan-edit')}</ol>
      ${hasData(s) ? '' : `<button type="button" class="lnk" data-act="nav" data-to="preferences">${ic('ul')} ${t('wel.s4')}</button>`}</section>`;
  }
  const segs = [['exp', Math.max(0, m.expense), t('fb.spent'), 'up'], ['unp', m.unpaid, t('fb.unpaid'), 'cal'], ['sav', Math.max(m.planned, m.actualSavings, 0), t('fb.saved'), 'piggy'], ['rem', Math.max(0, m.remaining), t('fb.free'), 'sparkle']];
  const base = Math.max(m.income, segs.reduce((a, b) => a + b[1], 0));
  const daily = m.daily == null ? `<span class="pill">${ic('cal')}${t('dash.monthEnded')}</span>` : `<span class="pill">${ic('cal')}<b class="num">${Money.fmt(m.daily)}</b>/${t('dash.day')}</span><span class="pill">${ic('clock')}${t('dash.daysLeft', { n: m.daysLeft })}</span>`;
  h += `<section class="hero"><div class="hero-top"><p class="lbl">${ic('sparkle')}${t('k.remaining')}</p><p class="big">${M(m.remaining)}</p><div class="pills">${daily}</div></div>
    ${base > 0 ? `<div class="fbar" role="img" aria-label="${esc(t('fb.title'))}">${segs.filter(x => x[1] > 0).map(x => `<i class="s-${x[0]}" style="width:${(x[1] / base * 100).toFixed(3)}%"></i>`).join('')}</div>
    <ul class="flegend">${segs.map(x => `<li><i class="s-${x[0]}"></i><div><span>${x[2]}</span><b class="num">${Money.fmt(x[1])}</b></div></li>`).join('')}</ul>` : `<p class="hero-empty">${t('dash.noIncome')}</p>`}</section>`;
  if (m.remaining < 0) h += `<p class="alert a-bad">${ic('alert')}${t('dash.overspent', { v: Money.fmt(-m.remaining) })}</p>`;
  if (m.expectedPending > 0) h += `<p class="alert a-info">${ic('info')}${t('dash.expected', { v: Money.fmt(m.expectedPending) })}</p>`;
  h += `<section class="kpis">
    ${kpi('wallet', 'mint', t('k.income'), M(m.income), m.expectedPending ? t('n.pending', { v: Money.fmt(m.expectedPending) }) : '')}
    ${kpi('up', 'coral', t('k.expenses'), M(m.expense), '')}
    ${kpi('coins', 'sky', t('k.toSpend'), M(m.toSpend), '')}
    ${kpi('receipt', 'peach', t('k.after'), M(m.afterSpending), '')}
    ${kpi('target', 'lavender', t('k.planned'), M(m.planned), m.plannedRate != null ? pct(m.plannedRate) : '')}
    ${kpi('piggy', 'pink', t('k.actual'), M(m.actualSavings), '')}
    ${kpi('bank', 'teal', t('k.accum'), M(m.accumulated), '')}
    ${kpi('percent', 'yellow', t('k.rate'), `<span class="num">${pct(m.rate)}</span>`, '')}
  </section>`;
  h += `<div class="grid2">${donutCard(s, UI.ym, m.expense)}${summaryCard(m)}</div>`;
  const due = F.recFor(s, UI.ym, 'expense').filter(c => !c.tx), inc = F.recFor(s, UI.ym, 'income').filter(c => !c.tx);
  const bud = F.budgetRows(s, UI.ym).filter(b => b.limit).slice(0, 4);
  const recent = [...s.tx].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 5);
  h += `<div class="grid2">${card(t('dash.dueTitle'), (due.length || inc.length ? `<ul class="list">${inc.concat(due).slice(0, 6).map(recRow).join('')}</ul>` : emptyBox('cal', s.recurring.length ? t('dash.allPaid') : t('dash.noCommit'), s.recurring.length ? '' : btn('rec-add', t('act.addCommitment'), { icon: 'plus', data: { type: 'expense' } }))), { icon: 'cal', color: 'peach', act: btn('nav', '', { cls: 'ib', icon: 'r', title: t('viewAll'), data: { to: 'commitments' } }) })}
    ${card(t('dash.budgetTitle'), bud.length ? budgetList(bud) : emptyBox('receipt', t('bud.none'), btn('budget-edit', t('act.setBudgets'), { icon: 'plus' })), { icon: 'receipt', color: 'yellow', act: btn('nav', '', { cls: 'ib', icon: 'r', title: t('viewAll'), data: { to: 'budget' } }) })}</div>`;
  h += card(t('dash.recent'), recent.length ? txList(recent) : emptyBox('wallet', t('empty.tx'), btn('add-tx', t('act.add'), { icon: 'plus', cls: 'pri' })), { icon: 'clock', color: 'sky', act: btn('nav', '', { cls: 'ib', icon: 'r', title: t('viewAll'), data: { to: 'history' } }) });
  h += `<details class="card formulas"><summary>${ic('info')}${t('f.title')}</summary><dl>
    ${['income', 'expenses', 'toSpend', 'after', 'remaining', 'planned', 'actual', 'accum', 'daily', 'rate'].map(k => `<div><dt>${t('k.' + k)}</dt><dd>${t('fx.' + k)}</dd></div>`).join('')}
  </dl><p class="muted small">${t('f.noDouble')}</p></details>`;
  return h;
}

function summaryCard(m) {
  const rows = [['wallet', 'mint', t('k.income'), m.income], ['up', 'coral', t('k.expenses'), m.expense], ['piggy', 'lavender', t('k.actual'), Math.max(0, m.actualSavings)]];
  const max = Math.max(1, ...rows.map(r => r[3]));
  return card(t('dash.summary'), `<ul class="sumbars">${rows.map(r => `<li>${bub(r[0], r[1])}<div><div class="ib-top"><span>${r[2]}</span>${M(r[3])}</div><div class="pbar thick" style="--c:${PALETTE[r[1]]}"><i style="width:${(r[3] / max * 100).toFixed(2)}%"></i></div></div></li>`).join('')}</ul>
    <div class="net ${m.netFlow < 0 ? 'neg-bg' : ''}"><span>${ic('flow')}${t('cf.net')}</span>${M(m.netFlow)}</div>`, { icon: 'chart', color: 'teal' });
}

function donutCard(s, ym, total) {
  const exp = F.inMonth(s, ym, 'expense');
  if (!exp.length) return card(t('dash.donut'), emptyBox('up', t('empty.expense'), btn('add-tx', t('act.addExpense'), { icon: 'plus', data: { type: 'expense' } })), { icon: 'up', color: 'coral' });
  let rows = F.byKey(exp, 'catId').map(r => ({ ...r, ...catLook(r.id) }));
  if (rows.length > 7) { const rest = rows.slice(6); rows = rows.slice(0, 6).concat([{ id: '_rest', amount: Money.sum(rest, r => r.amount), name: t('donut.others', { n: rest.length }), icon: 'dots', color: 'grey' }]); }
  const sel = rows.find(r => r.id === UI.donutSel);
  const r = 70, C = 2 * Math.PI * r, gap = rows.length > 1 ? 2.2 : 0;
  let off = 0;
  const arcs = rows.map(x => {
    const len = Math.max(0.6, x.amount / total * C - gap);
    const a = `<circle class="d-seg${sel ? (sel.id === x.id ? ' on' : ' dim') : ''}" cx="100" cy="100" r="${r}" stroke="${PALETTE[x.color]}" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 100 100)" data-act="donut-sel" data-id="${esc(x.id)}" data-tip="${esc(x.name + '\n' + Money.fmt(x.amount) + ' · ' + pct(x.amount * 100 / total))}"/>`;
    off += x.amount / total * C; return a;
  }).join('');
  const center = sel ? `<span class="d-l">${esc(sel.name)}</span><b class="num">${Money.fmt(sel.amount)}</b><span class="d-p">${pct(sel.amount * 100 / total)}</span>` : `<span class="d-l">${t('dash.donut')}</span><b class="num">${Money.fmt(total)}</b><span class="d-p">${t('n.cats', { n: F.byKey(exp, 'catId').length })}</span>`;
  return card(t('dash.donut'), `<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(t('dash.donut'))}"><circle class="d-bg" cx="100" cy="100" r="${r}"/>${arcs}</svg><div class="d-c">${center}</div></div>
    <ul class="dlegend">${rows.map(x => `<li><button type="button" data-act="donut-sel" data-id="${esc(x.id)}" class="${sel && sel.id === x.id ? 'on' : ''}" aria-pressed="${!!(sel && sel.id === x.id)}">${bub(x.icon, x.color, 'sm')}<span class="dl-n">${esc(x.name)}</span><span class="dl-p">${pct(x.amount * 100 / total)}</span><b class="num">${Money.fmt(x.amount)}</b></button></li>`).join('')}</ul></div>`, { icon: 'up', color: 'coral', cls: 'donut-card' });
}

function recRow(c) {
  const r = c.r, isInc = r.type === 'income', L = isInc ? srcLook(r.srcId) : catLook(r.catId);
  const meta = c.tx ? t('rec.doneOn', { d: fmtDate(c.tx.date) }) : t('rec.dueOn', { d: fmtDate(c.due) });
  return `<li class="tx rec ${c.tx ? 'is-done' : ''}">${bub(L.icon, L.color)}<div class="tx-main"><span class="tx-t"><b>${esc(r.name)}</b>${statusChip(c.status)}</span><small>${meta}</small></div><span class="tx-amt num">${Money.fmt(c.amount)}</span>
    <span class="tx-act"><button type="button" class="tick ${c.tx ? 'on' : ''}" data-act="${c.tx ? 'rec-undo' : 'rec-pay'}" data-id="${esc(r.id)}" aria-pressed="${!!c.tx}" aria-label="${esc(c.tx ? t(isInc ? 'act.undoReceive' : 'act.undoPay') : t(isInc ? 'act.receive' : 'act.pay'))}" title="${esc(c.tx ? t(isInc ? 'act.undoReceive' : 'act.undoPay') : t(isInc ? 'act.receive' : 'act.pay'))}">${ic('check')}</button></span></li>`;
}

function budgetList(rows) {
  return `<ul class="ibars">${rows.map(b => { const L = catLook(b.cat.id), w = b.limit ? Math.min(100, b.spent * 100 / b.limit) : 0; return `<li>${bub(L.icon, L.color)}<div><div class="ib-top"><span>${esc(L.name)}</span><span class="num">${Money.fmt(b.spent)}${b.limit ? `<small class="muted"> / ${Money.fmt(b.limit)}</small>` : ''}</span></div>
  ${b.limit ? `<div class="pbar b-${b.status}" style="--c:${PALETTE[L.color]}"><i style="width:${w.toFixed(2)}%"></i></div><div class="ib-bot">${statusChip(b.status)}<small class="${b.left < 0 ? 'bad-t' : 'muted'}">${b.left >= 0 ? t('bud.left', { v: Money.fmt(b.left) }) : t('bud.overBy', { v: Money.fmt(-b.left) })}</small></div>` : `<small class="muted">${t('bud.noLimit')}</small>`}</div></li>`; }).join('')}</ul>`;
}

function vIncome() {
  const s = S(), mod = modById('income'), list = F.inMonth(s, UI.ym, 'income').sort((a, b) => b.date.localeCompare(a.date));
  const total = Money.sum(list, x => x.amount), rec = F.recFor(s, UI.ym, 'income');
  const pending = Money.sum(rec.filter(c => !c.tx), c => c.amount);
  let h = pageHead(mod, btn('add-tx', t('act.add'), { cls: 'pri', icon: 'plus', data: { type: 'income' } }));
  h += `<section class="kpis k3">${kpi('wallet', 'mint', t('k.income'), M(total), t('n.count', { n: list.length }))}${kpi('clock', 'sky', t('inc.expected'), M(pending), '')}${kpi('briefcase', 'lavender', t('inc.sources'), `<span class="num">${new Set(list.map(x => x.srcId)).size}</span>`, '')}</section>`;
  h += `<div class="grid2">${card(t('inc.bySource'), list.length ? iconBars(F.byKey(list, 'srcId'), total, srcLook) : emptyBox('wallet', t('empty.income')), { icon: 'chart', color: 'mint' })}
    ${card(t('inc.recurring'), (rec.length ? `<ul class="list">${rec.map(recRow).join('')}</ul>` : emptyBox('repeat', t('inc.noRecurring'))) + recurringManage('income'), { icon: 'repeat', color: 'sky', act: btn('rec-add', '', { cls: 'ib', icon: 'plus', title: t('act.addRecurringInc'), data: { type: 'income' } }) })}</div>`;
  h += card(t('inc.list'), list.length ? txList(list) : emptyBox('wallet', t('empty.income'), btn('add-tx', t('act.addIncome'), { icon: 'plus', data: { type: 'income' } })), { icon: 'clock', color: 'mint' });
  return h;
}

function recurringManage(type) {
  const all = S().recurring.filter(r => r.type === type);
  if (!all.length) return '';
  return `<details class="manage"><summary>${ic('gear')}${t('rec.manage', { n: all.length })}</summary><ul class="list">${all.map(r => { const L = type === 'income' ? srcLook(r.srcId) : catLook(r.catId); return `<li class="tx">${bub(L.icon, L.color, 'sm')}<div class="tx-main"><b>${esc(r.name)}</b><small>${Money.fmt(r.amount)} · ${t('rec.day', { d: r.day })} · ${monthShort(r.start)} ${r.start.slice(0, 4)} → ${r.end ? monthShort(r.end) + ' ' + r.end.slice(0, 4) : '∞'}</small></div><span class="tx-act">${iconBtn('rec-edit', 'edit', t('edit'), { id: r.id })}${iconBtn('rec-del', 'del', t('delete'), { id: r.id })}</span></li>`; }).join('')}</ul></details>`;
}

function vExpenses() {
  const s = S(), mod = modById('expenses'), m = F.summary(s, UI.ym), list = F.inMonth(s, UI.ym, 'expense').sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  let h = pageHead(mod, btn('add-tx', t('act.add'), { cls: 'pri', icon: 'plus', data: { type: 'expense' } }));
  h += `<section class="kpis k3">${kpi('up', 'coral', t('k.expenses'), M(m.expense), t('n.count', { n: list.length }))}${kpi('cal', 'peach', t('exp.commit'), M(m.commitPaidHere), m.unpaid ? t('exp.commitNote', { v: Money.fmt(m.unpaid) }) : '')}${kpi('cart', 'lime', t('exp.daily'), M(m.dayToDay), '')}</section>`;
  h += donutCard(s, UI.ym, m.expense);
  h += card(t('exp.list'), list.length ? txList(list) : emptyBox('up', t('empty.expense'), btn('add-tx', t('act.addExpense'), { icon: 'plus', data: { type: 'expense' } })), { icon: 'clock', color: 'coral' });
  return h;
}

function vCashflow() {
  const s = S(), mod = modById('cash-flow');
  const rows = F.series(s, 'month', UI.ym).map(b => ({ ym: b.key, income: b.income, expense: b.expense }));
  const m = F.summary(s, UI.ym);
  CHARTS.cash = rows;
  const ser = F.series(s, UI.flowMode, UI.ym);
  CHARTS.line = { mode: UI.flowMode, pts: ser };
  const anyLine = ser.some(x => x.income || x.expense);
  let h = pageHead(mod, '');
  h += `<section class="kpis k3">${kpi('down', 'mint', t('cf.in'), M(m.income), '')}${kpi('up', 'coral', t('cf.out'), M(m.expense), '')}${kpi('flow', 'teal', t('cf.net'), M(m.netFlow), '')}</section>`;
  h += card(t('cf.chart'), `<ul class="legend"><li><i style="background:${PALETTE.mint}"></i>${t('lg.income')}</li><li><i style="background:${PALETTE.coral}"></i>${t('lg.expense')}</li></ul>
    ${rows.some(r => r.income || r.expense) ? `<div class="fig" data-chart="cash"><svg role="img" aria-label="${esc(t('cf.chart'))}"></svg></div>` : emptyBox('chart', t('cf.noData'))}`, { icon: 'chart', color: 'teal' });
  h += card(t('cf.trend'), `${seg('flow-mode', UI.flowMode, [['day', t('per.day')], ['week', t('per.week')], ['month', t('per.month')], ['year', t('per.year')]], 'full')}
    <ul class="legend"><li><i style="background:${PALETTE.mint}"></i>${t('lg.income')}</li><li><i style="background:${PALETTE.coral}"></i>${t('lg.expense')}</li></ul>
    ${anyLine ? `<div class="fig" data-chart="line"><svg role="img" aria-label="${esc(t('cf.trend'))}"></svg></div>` : emptyBox('line', t('cf.noData'))}`, { icon: 'line', color: 'sky' });
  h += heatCard(s, UI.ym);
  h += `<div class="grid2">${card(t('cf.inflows'), F.inMonth(s, UI.ym, 'income').length ? iconBars(F.byKey(F.inMonth(s, UI.ym, 'income'), 'srcId'), m.income, srcLook) : emptyBox('down', t('empty.income')), { icon: 'down', color: 'mint' })}
    ${card(t('cf.internal'), `<ul class="list"><li class="tx">${bub('piggy', 'lavender')}<div class="tx-main"><b>${t('tx.toSavings')}</b></div>${M(m.saveIn, 'tx-amt')}</li><li class="tx">${bub('piggy', 'pink')}<div class="tx-main"><b>${t('tx.fromSavings')}</b></div>${M(m.saveOut, 'tx-amt')}</li></ul><p class="muted small">${ic('info')} ${t('cf.internalNote')}</p>`, { icon: 'flow', color: 'lavender' })}</div>`;
  h += card(t('cf.table'), `<div class="scroll"><table class="tbl"><thead><tr><th>${t('col.month')}</th><th>${t('lg.income')}</th><th>${t('lg.expense')}</th><th>${t('lg.net')}</th><th>${t('lg.saved')}</th></tr></thead><tbody>
    ${rows.slice().reverse().map(r => { const x = F.summary(s, r.ym); return `<tr><td><button class="lnk" data-act="goto-month" data-ym="${r.ym}">${monthLabel(r.ym)}</button></td><td>${M(x.income)}</td><td>${M(x.expense)}</td><td>${M(x.netFlow)}</td><td>${M(x.actualSavings)}</td></tr>`; }).join('')}
  </tbody></table></div>`, { icon: 'note', color: 'grey' });
  return h;
}

function heatCard(s, ym) {
  const sums = F.daySums(s, ym, 'expense'), max = Math.max(...sums), first = D.dow(ym + '-01'), today = D.today();
  let cells = '';
  for (let i = 0; i < first; i++) cells += '<span class="hm-pad"></span>';
  sums.forEach((v, i) => {
    const d = D.dayIn(ym, i + 1), lvl = !v ? 0 : Math.min(4, Math.ceil(v / max * 4));
    cells += `<button type="button" class="hm l${lvl}${d === today ? ' today' : ''}" data-act="day-open" data-d="${d}" aria-label="${esc(fmtDate(d) + ': ' + Money.fmt(v))}" data-tip="${esc(fmtDay(d) + '\n' + Money.fmt(v))}">${i + 1}</button>`;
  });
  return card(t('cf.heat'), `<div class="hm-grid">${[0, 1, 2, 3, 4, 5, 6].map(i => `<span class="hm-h">${t('dw' + i).slice(0, 2)}</span>`).join('')}${cells}</div>
    <div class="hm-key"><span>${t('hm.less')}</span>${[0, 1, 2, 3, 4].map(l => `<i class="hm l${l}"></i>`).join('')}<span>${t('hm.more')}</span></div><p class="muted small center">${t('hm.tap')}</p>`, { icon: 'cal', color: 'pink' });
}

function vCommitments() {
  const s = S(), mod = modById('commitments'), rows = F.recFor(s, UI.ym, 'expense');
  const total = Money.sum(rows, c => c.amount), paid = Money.sum(rows.filter(c => c.tx), c => c.amount), p = total ? paid * 100 / total : 0;
  let h = pageHead(mod, btn('rec-add', t('act.add'), { cls: 'pri', icon: 'plus', data: { type: 'expense' } }));
  h += `<section class="card ring-card">${ring(p, 'peach', 120, `<b>${Math.round(p)}%</b><small>${t('com.paid')}</small>`)}<div class="rc-stats">
    <div>${bub('cal', 'peach', 'sm')}<span>${t('com.total')}</span>${M(total)}</div><div>${bub('check', 'mint', 'sm')}<span>${t('com.paid')}</span>${M(paid)}</div><div>${bub('clock', 'coral', 'sm')}<span>${t('com.unpaid')}</span>${M(total - paid)}</div></div></section>`;
  h += card(t('com.thisMonth'), (rows.length ? `<ul class="list">${rows.map(recRow).join('')}</ul>` : emptyBox('cal', t('com.none'), btn('rec-add', t('act.addCommitment'), { icon: 'plus', data: { type: 'expense' } }))) + `<p class="muted small">${ic('info')} ${t('com.note')}</p>` + recurringManage('expense'), { icon: 'repeat', color: 'peach' });
  return h;
}

function vBudget() {
  const s = S(), mod = modById('budget'), m = F.summary(s, UI.ym), rows = F.budgetRows(s, UI.ym);
  const limits = Object.values(s.budgets).reduce((a, b) => a + b, 0), spentB = Money.sum(rows.filter(r => r.limit), r => r.spent);
  const p = limits ? spentB * 100 / limits : 0, col = p > 100 ? 'coral' : p >= 80 ? 'yellow' : 'mint';
  let h = pageHead(mod, btn('budget-edit', t('act.setBudgets'), { cls: 'pri', icon: 'edit' }));
  if (limits) h += `<section class="card ring-card">${ring(p, col, 120, `<b>${Math.round(p)}%</b><small>${t('bud.used')}</small>`)}<div class="rc-stats">
    <div>${bub('receipt', 'yellow', 'sm')}<span>${t('bud.total')}</span>${M(limits)}</div><div>${bub('up', 'coral', 'sm')}<span>${t('bud.spent')}</span>${M(spentB)}</div><div>${bub('coins', 'mint', 'sm')}<span>${t('bud.left2')}</span>${M(limits - spentB)}</div></div></section>`;
  if (limits && m.income && limits > m.toSpend) h += `<p class="alert a-warn">${ic('alert')}${t('bud.exceedsPlan', { v: Money.fmt(m.toSpend) })}</p>`;
  h += card('', rows.length ? budgetList(rows) : emptyBox('receipt', t('bud.none'), btn('budget-edit', t('act.setBudgets'), { icon: 'plus', cls: 'pri' })));
  return h;
}

function vSavings() {
  const s = S(), mod = modById('savings'), m = F.summary(s, UI.ym);
  const list = s.tx.filter(x => x.type === 'save' || x.type === 'withdraw').sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const inGoals = Money.sum(s.goals, g => F.savingsBalance(s, null, g.id)), totalNow = F.savingsBalance(s, null);
  const pp = m.planned ? Math.min(100, Math.max(0, m.actualSavings * 100 / m.planned)) : (m.actualSavings > 0 ? 100 : 0);
  CHARTS.growth = F.savingsGrowth(s, UI.ym);
  let h = pageHead(mod, btn('add-tx', '', { cls: 'ib-l', icon: 'ul', title: t('act.withdraw'), data: { type: 'withdraw' } }) + btn('add-tx', t('act.save'), { cls: 'pri', icon: 'plus', data: { type: 'save' } }));
  h += `<section class="hero sav"><div class="hero-top"><p class="lbl">${ic('piggy')}${t('k.accum')}</p><p class="big">${M(totalNow)}</p><div class="pills"><span class="pill">${ic('target')}${t('sav.inGoals')} <b class="num">${Money.fmt(inGoals)}</b></span><span class="pill">${ic('coins')}${t('sav.unalloc')} <b class="num">${Money.fmt(totalNow - inGoals)}</b></span><button type="button" class="pill" data-act="opening-edit">${ic('edit')}${t('sav.opening')} <b class="num">${Money.fmt(s.settings.openingSavings)}</b></button></div></div></section>`;
  h += `<section class="card plan-card"><div class="ch"><h2>${bub('target', 'lavender', 'sm')}${t('sav.thisMonth', { m: monthLabel(UI.ym) })}</h2>${iconBtn('plan-edit', 'edit', t('act.editPlan'))}</div>
    <div class="plan-row">${ring(pp, 'lavender', 96, `<b>${Math.round(pp)}%</b>`)}<div class="rc-stats"><div><span>${t('lg.target')}</span>${M(m.planned)}</div><div><span>${t('sav.actualLine')}</span>${M(m.actualSavings)}</div><div><span>${t('sav.outstanding')}</span>${M(m.savingsOutstanding)}</div><div><span>${t('lg.rate')}</span><b class="num">${pct(m.rate)}</b></div></div></div></section>`;
  h += card(t('sav.growth'), `<ul class="legend"><li><i style="background:${PALETTE.lavender}"></i>${t('sav.actualLine')}</li><li><i class="dash"></i>${t('sav.projLine')}</li></ul>
    <div class="fig" data-chart="growth"><svg role="img" aria-label="${esc(t('sav.growth'))}"></svg></div><p class="muted small">${ic('info')} ${t('sav.projNote', { v: Money.fmt(s.settings.plannedSavings) })}</p>`, { icon: 'trend', color: 'lavender' });
  h += card(t('sav.transfers'), list.length ? txList(list.slice(0, 60)) + (list.length > 60 ? `<p class="muted small center">${t('sav.more', { n: list.length - 60 })}</p>` : '') : emptyBox('piggy', t('sav.none'), btn('add-tx', t('act.save'), { icon: 'plus', cls: 'pri', data: { type: 'save' } })), { icon: 'flow', color: 'pink' });
  return h;
}

function vGoals() {
  const s = S(), mod = modById('goals'), cols = ['lavender', 'mint', 'pink', 'sky', 'peach', 'yellow', 'teal', 'grape'];
  let h = pageHead(mod, btn('goal-add', t('act.add'), { cls: 'pri', icon: 'plus' }));
  if (!s.goals.length) return h + card('', emptyBox('target', t('goal.none'), btn('goal-add', t('act.addGoal'), { icon: 'plus', cls: 'pri' })));
  h += `<div class="goals">${s.goals.map((g, i) => {
    const x = F.goal(s, g), c = cols[i % cols.length];
    return `<article class="card goal">${ring(x.pct, c, 112, `<b>${Math.round(x.pct)}%</b>`)}<div class="g-main"><div class="ch"><h2>${esc(g.name)}</h2><span>${iconBtn('goal-edit', 'edit', t('edit'), { id: g.id })}${iconBtn('goal-del', 'del', t('delete'), { id: g.id })}</span></div>
      <p class="g-amt">${M(x.saved)} <small class="muted">/ ${Money.fmt(g.target)}</small></p>
      <div class="g-meta">${x.left > 0 ? `<span class="pill soft">${ic('coins')}${Money.fmt(x.left)}</span>` : ''}${g.targetDate ? `<span class="pill soft">${ic('cal')}${fmtDate(g.targetDate)}</span>` : ''}${x.perMonth != null ? `<span class="pill soft">${ic('repeat')}${Money.fmt(x.perMonth)}/${t('per.mo')}</span>` : ''}</div>
      ${x.pct >= 100 ? `<p class="alert a-ok">${ic('star')}${t('goal.reached')}</p>` : x.late ? `<p class="alert a-warn">${ic('alert')}${t('goal.late')}</p>` : ''}
      <div class="row-btns">${btn('add-tx', t('act.contribute'), { cls: 'pri sm', icon: 'plus', data: { type: 'save', goal: g.id } })}${x.saved > 0 ? btn('add-tx', t('act.withdraw'), { cls: 'sm', icon: 'ul', data: { type: 'withdraw', goal: g.id } }) : ''}</div></div></article>`;
  }).join('')}</div><p class="muted small">${ic('info')} ${t('goal.note')}</p>`;
  return h;
}

const HORIZONS = [1, 3, 6, 12, 24, 36, 48, 60, 120, 240, 360];
const horizonLabel = n => n === 1 ? t('n.month') : n < 12 || n % 12 ? t('n.months', { n }) : t(n === 12 ? 'n.year' : 'n.years', { n: n / 12 });
function calcInputs() {
  const c = S().calc, errs = {};
  const pi = c.initial.trim() ? Money.parse(c.initial, true) : { ok: true, value: 0 };
  const pm = c.monthly.trim() ? Money.parse(c.monthly, true) : { ok: true, value: 0 };
  if (!pi.ok) errs.initial = t('err.' + pi.err); if (!pm.ok) errs.monthly = t('err.' + pm.err);
  const rate = c.rate.trim() === '' ? 0 : Number(c.rate);
  if (!/^\d{0,2}(\.\d{1,2})?$/.test(c.rate.trim() || '0') || !(rate >= 0 && rate <= 30)) errs.rate = t('err.rate');
  let custom = null;
  if (c.custom.trim()) { custom = Number(c.custom); if (!Number.isInteger(custom) || custom < 1 || custom > 600) { errs.custom = t('err.custom'); custom = null; } }
  return { initial: pi.ok ? pi.value : 0, monthly: pm.ok ? pm.value : 0, rate: errs.rate ? 0 : rate, custom, errs };
}
function vCalculator() {
  const c = S().calc, mod = modById('calculator');
  const f = (k, label, icon, color, mode, ph) => `<label class="fld calc-f">${bub(icon, color, 'sm')}<span>${label}</span><input data-calc="${k}" inputmode="${mode || 'decimal'}" value="${esc(c[k])}" placeholder="${ph || '0.00'}" autocomplete="off"><small class="err" data-cerr="${k}"></small></label>`;
  return pageHead(mod, btn('calc-use-actual', t('calc.useActual'), { icon: 'piggy' })) +
    `<p class="alert a-info">${ic('info')}${t('calc.disclaimer')}</p>
    <section class="card"><div class="calc-in">${f('initial', t('calc.initial'), 'piggy', 'pink')}${f('monthly', t('calc.monthly'), 'repeat', 'lavender')}${f('rate', t('calc.rate'), 'percent', 'yellow', 'decimal', '0')}${f('custom', t('calc.custom'), 'cal', 'sky', 'numeric', t('calc.customPh'))}</div></section>
    <div id="calcOut"></div>`;
}
function calcOut() {
  const box = $('#calcOut'); if (!box) return;
  const x = calcInputs();
  for (const el of $$('[data-cerr]')) el.textContent = x.errs[el.dataset.cerr] || '';
  const hs = HORIZONS.slice(); if (x.custom && !hs.includes(x.custom)) hs.push(x.custom); hs.sort((a, b) => a - b);
  if (!hs.includes(UI.calcSel)) UI.calcSel = 12;
  const sel = F.project(x.initial, x.monthly, UI.calcSel, x.rate);
  CHARTS.proj = { path: sel.path, base: x.rate ? F.project(x.initial, x.monthly, UI.calcSel, 0).path : null };
  const cols = ['mint', 'sky', 'lavender', 'pink', 'peach', 'yellow', 'teal', 'grape', 'coral', 'lime', 'sky', 'mint'];
  box.innerHTML = `<section class="hero calc-hero"><div class="hero-top"><p class="lbl">${ic('trend')}${t('calc.after', { p: horizonLabel(UI.calcSel) })} · <em>${t('calc.projTag')}</em></p><p class="big">${M(sel.balance)}</p>
    <div class="pills"><span class="pill">${ic('repeat')}${t('calc.contrib')} <b class="num">${Money.fmt(sel.contributed)}</b></span><span class="pill">${ic('percent')}${t('calc.returns')} <b class="num">${Money.fmt(sel.interest)}</b></span></div></div></section>
    <div class="hcards" role="list">${hs.map((n, i) => { const p = F.project(x.initial, x.monthly, n, x.rate); return `<button type="button" role="listitem" class="hcard ${n === UI.calcSel ? 'on' : ''}" style="--c:${PALETTE[cols[i % cols.length]]}" data-act="calc-row" data-m="${n}" aria-pressed="${n === UI.calcSel}"><span>${horizonLabel(n)}${n === x.custom ? ' ★' : ''}</span><b class="num">${Money.compact(p.balance)}</b></button>`; }).join('')}</div>
    ${card(t('calc.chart'), `<ul class="legend"><li><i style="background:${PALETTE.sky}"></i>${t('calc.withRet')}</li>${x.rate ? `<li><i class="dash"></i>${t('calc.noRet')}</li>` : ''}</ul><div class="fig" data-chart="proj"><svg role="img" aria-label="${esc(t('calc.chart'))}"></svg></div>`, { icon: 'trend', color: 'sky' })}
    <details class="card"><summary>${ic('note')}${t('calc.table')}</summary><div class="scroll"><table class="tbl"><thead><tr><th>${t('calc.period')}</th><th>${t('calc.contrib')}</th><th>${t('calc.returns')}</th><th>${t('calc.balance')}</th></tr></thead><tbody>
    ${hs.map(n => { const p = F.project(x.initial, x.monthly, n, x.rate); return `<tr class="${n === UI.calcSel ? 'on' : ''}"><td>${horizonLabel(n)}</td><td>${M(p.contributed)}</td><td>${M(p.interest)}</td><td><b>${M(p.balance)}</b></td></tr>`; }).join('')}
    </tbody></table></div><p class="muted small">${t('calc.method')}</p></details>`;
  drawCharts();
}

/* ---------- Transactions (history) ---------- */
function txRange() {
  const st = UI.tx, a = st.anchor;
  if (st.mode === 'day') return { from: a, to: a, label: fmtDay(a) + ' ' + a.slice(0, 4) };
  if (st.mode === 'week') { const f = D.weekStart(a), to = D.addDays(f, 6); return { from: f, to, label: +f.slice(8) + ' ' + t('ms' + +f.slice(5, 7)) + ' – ' + fmtDate(to) }; }
  if (st.mode === 'year') return { from: a.slice(0, 4) + '-01-01', to: a.slice(0, 4) + '-12-31', label: a.slice(0, 4) };
  if (st.mode === 'all') return { from: '0000', to: '9999', label: t('per.all') };
  return { from: a.slice(0, 7) + '-01', to: D.lastDay(a.slice(0, 7)), label: monthLabel(a.slice(0, 7)) };
}
function vHistory() {
  const s = S(), mod = modById('history'), st = UI.tx, r = txRange();
  const opts = [['', t('all')], ...s.categories.map(c => ['c:' + c.id, catName(c.id)]), ...s.sources.map(c => ['s:' + c.id, srcName(c.id)]), ...s.goals.map(g => ['g:' + g.id, g.name])];
  const types = [['', t('all'), 'grid'], ['expense', t('type.expense'), 'up'], ['income', t('type.income'), 'wallet'], ['save', t('type.save'), 'piggy'], ['withdraw', t('type.withdraw'), 'ul']];
  let h = pageHead(mod, btn('add-tx', t('act.add'), { cls: 'pri', icon: 'plus' }));
  h += `<section class="card filters">${seg('tx-mode', st.mode, [['day', t('per.day')], ['week', t('per.week')], ['month', t('per.month')], ['year', t('per.year')], ['all', t('per.all')]], 'full')}
    ${st.mode === 'all' ? '' : `<div class="pnav">${iconBtn('tx-prev', 'l', t('prev'))}<b>${esc(r.label)}</b>${iconBtn('tx-next', 'r', t('next'))}</div>`}
    <label class="search">${ic('search')}<input data-hist="q" type="search" value="${esc(st.q)}" placeholder="${esc(t('hist.searchPh'))}" aria-label="${esc(t('hist.search'))}"></label>
    <div class="chips-row">${types.map(([v, l, i]) => `<button type="button" class="fchip ${st.type === v ? 'on' : ''}" data-act="tx-type" data-v="${v}" aria-pressed="${st.type === v}">${ic(i)}<span>${l}</span></button>`).join('')}
    <select data-hist="cat" aria-label="${esc(t('hist.cat'))}" class="fsel">${opts.map(([v, l]) => `<option value="${esc(v)}"${st.cat === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div></section><div id="histList"></div>`;
  const months = F.months(s);
  if (months.length) h += `<details class="card"><summary>${ic('note')}${t('hist.records')}</summary><div class="scroll"><table class="tbl"><thead><tr><th>${t('col.month')}</th><th>${t('lg.income')}</th><th>${t('lg.expense')}</th><th>${t('lg.net')}</th><th>${t('k.rate')}</th></tr></thead><tbody>
    ${months.map(ym => { const x = F.summary(s, ym); return `<tr><td><button class="lnk" data-act="goto-month" data-ym="${ym}">${monthLabel(ym)}</button></td><td>${M(x.income)}</td><td>${M(x.expense)}</td><td>${M(x.netFlow)}</td><td class="num">${pct(x.rate)}</td></tr>`; }).join('')}</tbody></table></div></details>`;
  return h;
}
function histFiltered() {
  const s = S(), st = UI.tx, q = st.q.trim().toLowerCase(), r = txRange();
  return s.tx.filter(x => {
    if (x.date < r.from || x.date > r.to) return false;
    if (st.type && x.type !== st.type) return false;
    if (st.cat) { const k = st.cat.slice(0, 1), id = st.cat.slice(2); if ((k === 'c' && x.catId !== id) || (k === 's' && x.srcId !== id) || (k === 'g' && x.goalId !== id)) return false; }
    if (q && !(txTitle(x) + ' ' + (x.note || '') + ' ' + Money.dec(x.amount) + ' ' + fmtDate(x.date)).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}
function histList() {
  const box = $('#histList'); if (!box) return;
  const list = histFiltered(), shown = list.slice(0, UI.tx.limit);
  const sum = ty => Money.sum(list.filter(x => x.type === ty), x => x.amount);
  let h = `<section class="kpis k3 tight">${kpi('down', 'mint', t('k.income'), M(sum('income')), '')}${kpi('up', 'coral', t('k.expenses'), M(sum('expense')), '')}${kpi('piggy', 'lavender', t('k.actual'), M(sum('save') - sum('withdraw')), '')}</section>`;
  if (!list.length) h += card('', emptyBox('search', S().tx.length ? t('hist.noMatch') : t('empty.tx'), S().tx.length ? btn('hist-clear', t('hist.clear')) : btn('add-tx', t('act.add'), { icon: 'plus', cls: 'pri' })));
  else {
    const days = []; for (const x of shown) { const d = days[days.length - 1]; if (d && d.date === x.date) d.items.push(x); else days.push({ date: x.date, items: [x] }); }
    h += `<section class="card">${days.map(d => { const net = Money.sum(d.items, x => x.type === 'income' ? x.amount : x.type === 'expense' ? -x.amount : 0); return `<div class="day"><span>${fmtDay(d.date)}</span>${net ? M(net) : ''}</div>${txList(d.items, { noDate: true })}`; }).join('')}
    ${list.length > shown.length ? `<div class="row-btns center">${btn('hist-more', t('hist.more', { n: list.length - shown.length }))}</div>` : ''}</section>`;
  }
  box.innerHTML = h;
}

/* ---------- Preferences ---------- */
function vPrefs() {
  const s = S(), mod = modById('preferences');
  const catGrid = kind => {
    const list = kind === 'cat' ? s.categories : s.sources, lf = kind === 'cat' ? catLook : srcLook;
    return `<div class="cgrid">${list.map(c => { const L = lf(c.id); return `<button type="button" class="ctile" data-act="cat-edit" data-id="${esc(c.id)}" data-kind="${kind}" aria-label="${esc(t('edit') + ': ' + L.name)}">${bub(L.icon, L.color)}<span>${esc(L.name)}</span></button>`; }).join('')}
      <button type="button" class="ctile add" data-act="cat-add" data-kind="${kind}">${bub('plus', 'grey')}<span>${t('act.new')}</span></button></div>`;
  };
  const st = storageInfo();
  return pageHead(mod, '') + `<div class="grid2">
  ${card(t('pref.display'), `<div class="pref"><span>${ic('globe')}${t('pref.lang')}</span>${seg('set-lang', s.settings.lang, [['ms', 'BM'], ['en', 'EN']])}</div>
    <div class="pref"><span>${ic('sun')}${t('pref.theme')}</span>${seg('set-theme', s.settings.theme, [['light', t('theme.light'), 'sun'], ['dark', t('theme.dark'), 'moon'], ['system', t('theme.system'), 'monitor']])}</div>
    <div class="pref"><span>${ic(Sound.isEnabled() ? 'sound' : 'mute')}${t('pref.sound')}</span>${seg('set-sound', Sound.isEnabled() ? 'on' : 'off', [['on', t('sound.on')], ['off', t('sound.off')]])}</div>
    <div class="pref"><span>${ic('coins')}${t('pref.currency')}</span><b>MYR · RM</b></div>`, { icon: 'sparkle', color: 'pink' })}
  ${card(t('pref.storage'), `<p class="alert a-${st.cls}">${ic(st.cls === 'ok' ? 'lock' : 'alert')}${st.text}</p>
    <div class="tiles">${[['export-json', 'dl', 'mint', t('act.exportJson')], ['export-csv-tx', 'note', 'sky', t('act.exportCsvTx')], ['export-csv-month', 'chart', 'teal', t('act.exportCsvMonth')], ['import-open', 'ul', 'lavender', t('act.import')]].concat(STANDALONE && navigator.share ? [['share-json', 'link', 'pink', t('act.shareBackup')]] : []).map(([a, i, c, l]) => `<button type="button" class="tile" data-act="${a}">${bub(i, c)}<span>${l}</span></button>`).join('')}</div>
    <h3>${ic('undo')} ${t('rp.title')}</h3><div id="rpList"><p class="muted small">${t('loading')}</p></div>
    ${Store.mode !== 'memory' ? btn('rp-create', t('act.rpCreate'), { cls: 'sm', icon: 'plus' }) : ''}`, { icon: 'shield', color: 'mint' })}</div>
  ${card(t('pref.cats'), catGrid('cat'), { icon: 'up', color: 'coral' })}
  ${card(t('pref.srcs'), catGrid('src'), { icon: 'wallet', color: 'mint' })}
  <div class="grid2">${STANDALONE ? card(t('pref.app'), `${UI.inApp ? `<p class="alert a-ok">${ic('check')}${t('pref.pwaInstalled')}</p>` : UI.installable ? `<p class="muted">${t('pref.pwaInstall')}</p>${btn('install-app', t('act.install'), { cls: 'pri', icon: 'dl' })}` : `<p class="muted">${t('pref.pwaManual')}</p>`}
    <p class="alert a-${UI.persisted ? 'ok' : 'warn'} small">${ic(UI.persisted ? 'lock' : 'alert')}${t(UI.persisted ? 'pref.persistYes' : 'pref.persistNo')}</p>`, { icon: 'phone', color: 'sky' }) : card(t('pref.app'), `${UI.inApp || UI.installed ? `<p class="alert a-ok">${ic('check')}${t('pref.appInstalled')}</p>` : UI.installable ? `<p class="muted">${t('pref.appDesktop')}</p>${btn('install-app', t('act.install'), { cls: 'pri', icon: 'dl' })}` : `<p class="muted">${t('pref.appNoDesktop')}</p>`}
    <p class="muted small">${ic('phone')} ${t('pref.appPhone')}</p>`, { icon: 'laptop', color: 'sky' })}
  ${card(t('pref.reset'), `<p class="muted">${t('pref.resetNote')}</p>${btn('reset-all', t('act.reset'), { cls: 'bad', icon: 'del' })}`, { icon: 'del', color: 'coral', cls: 'danger' })}</div>
  <p class="muted small center">MoneyFlow · ${t('pref.version', { v: '2.0', s: SCHEMA })}${STANDALONE ? ' · PWA' : ''}</p>`;
}
function storageInfo() {
  if (Store.mode === 'cloud') return { cls: 'ok', text: t('stor.cloud') };
  if (Store.mode === 'local') return STANDALONE ? { cls: 'ok', text: t('stor.device') } : { cls: 'warn', text: t(Store.uid ? 'stor.localFallback' : 'stor.local') };
  return { cls: 'bad', text: t('stor.memory') };
}
async function rpRender() {
  const box = $('#rpList'); if (!box) return;
  if (Store.mode === 'memory') { box.innerHTML = `<p class="muted small">${t('rp.unavailable')}</p>`; return; }
  const list = await Store.listRestore();
  if (!$('#rpList')) return;
  $('#rpList').innerHTML = list.length ? `<ul class="list">${list.map(r => `<li class="tx">${bub('clock', 'grey', 'sm')}<div class="tx-main"><b>${esc(r.label || t('rp.manual'))}</b><small>${new Date(r.at).toLocaleString(LANG === 'ms' ? 'ms-MY' : 'en-MY')}</small></div><span class="tx-act">${btn('rp-restore', t('act.restore'), { cls: 'sm', data: { id: r.id } })}${iconBtn('rp-del', 'del', t('delete'), { id: r.id })}</span></li>`).join('')}</ul>` : `<p class="muted small">${t('rp.none')}</p>`;
}

/* ============================================================
   CHARTS (SVG at real pixel size, redrawn on resize)
   ============================================================ */
const CHARTS = {};
const ROs = [];
function drawCharts() {
  while (ROs.length) ROs.pop().disconnect();
  const fns = { cash: drawCash, line: drawLine, growth: drawGrowth, proj: drawProj };
  for (const fig of $$('.fig[data-chart]')) {
    const svg = fig.querySelector('svg'), fn = fns[fig.dataset.chart];
    const ro = new ResizeObserver(() => fn(svg, fig.clientWidth, fig.clientHeight)); ro.observe(fig); ROs.push(ro);
  }
}
function niceScale(v, n) { if (v <= 0) v = 10000; const raw = v / n, p = Math.pow(10, Math.floor(Math.log10(raw))); let step = 10 * p; for (const m of [1, 2, 2.5, 5]) if (m * p >= raw) { step = m * p; break; } const k = Math.ceil(v / step); return { max: step * k, ticks: k }; }
function axis(W, H, pad, sc) {
  let g = '';
  for (let i = 0; i <= sc.ticks; i++) { const v = sc.max * i / sc.ticks, y = H - pad.b - (H - pad.t - pad.b) * i / sc.ticks; g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}" class="grid"/><text x="${pad.l - 8}" y="${y + 4}" text-anchor="end" class="ax">${esc(Money.compact(v))}</text>`; }
  return g;
}
function smooth(pts, base) {
  if (!pts.length) return '';
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, k = 0.18;
    const c1 = [p1[0] + (p2[0] - p0[0]) * k, Math.min(base, p1[1] + (p2[1] - p0[1]) * k)], c2 = [p2[0] - (p3[0] - p1[0]) * k, Math.min(base, p2[1] - (p3[1] - p1[1]) * k)];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
function hover(svg, n, X, pad, H, tipFn, dotsFn) {
  const area = svg.querySelector('.hit-area'), cross = svg.querySelector('.cross'), dots = svg.querySelector('.hdots');
  const move = e => {
    const r = svg.getBoundingClientRect(), pt = e.touches ? e.touches[0] : e;
    let best = 0, bd = 1e9; for (let i = 0; i <= n; i++) { const dd = Math.abs(X(i) - (pt.clientX - r.left)); if (dd < bd) { bd = dd; best = i; } }
    cross.setAttribute('x1', X(best)); cross.setAttribute('x2', X(best)); cross.style.display = '';
    if (dots) dots.innerHTML = dotsFn(best);
    showTip(pt.clientX, pt.clientY, tipFn(best));
  };
  area.addEventListener('mousemove', move); area.addEventListener('touchmove', move, { passive: true }); area.addEventListener('touchstart', move, { passive: true });
  area.addEventListener('mouseleave', () => { cross.style.display = 'none'; if (dots) dots.innerHTML = ''; hideTip(); });
}
function drawCash(svg, W, H) {
  const all = CHARTS.cash || []; if (!W || !H || !all.length) return;
  const narrow = W < 520, d = narrow ? all.slice(-6) : all, pad = { t: 14, r: 8, b: 28, l: narrow ? 50 : 58 };
  const sc = niceScale(Math.max(...d.map(x => Math.max(x.income, x.expense))), narrow ? 3 : 4), max = sc.max;
  const gw = (W - pad.l - pad.r) / d.length, bw = Math.max(6, Math.min(22, (gw - 10) / 2)), ih = H - pad.t - pad.b;
  let g = axis(W, H, pad, sc);
  d.forEach((x, i) => {
    const cx = pad.l + gw * i + gw / 2;
    const bar = (v, x0, col) => { const h = v / max * ih; if (h <= 0) return ''; const rr = Math.min(bw / 2, h, 7); return `<path fill="${col}" d="M${x0},${H - pad.b}v${-(h - rr)}a${rr},${rr} 0 0 1 ${rr},${-rr}h${bw - 2 * rr}a${rr},${rr} 0 0 1 ${rr},${rr}v${h - rr}z"/>`; };
    g += bar(x.income, cx - bw - 1.5, PALETTE.mint) + bar(x.expense, cx + 1.5, PALETTE.coral);
    g += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax">${esc(monthShort(x.ym))}</text>`;
    g += `<rect class="hit" x="${pad.l + gw * i}" y="${pad.t}" width="${gw}" height="${ih}" rx="8" data-tip="${esc(monthLabel(x.ym) + '\n' + t('lg.income') + ': ' + Money.fmt(x.income) + '\n' + t('lg.expense') + ': ' + Money.fmt(x.expense) + '\n' + t('lg.net') + ': ' + Money.fmt(x.income - x.expense))}"/>`;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
}
function bucketLabel(mode, b, short) {
  if (mode === 'day') return String(+b.key.slice(8));
  if (mode === 'week') return +b.from.slice(8) + (short ? '' : ' ' + t('ms' + +b.from.slice(5, 7)));
  if (mode === 'year') return b.key;
  return monthShort(b.key);
}
function bucketLong(mode, b) {
  if (mode === 'day') return fmtDay(b.key);
  if (mode === 'week') return fmtDate(b.from) + ' – ' + fmtDate(b.to);
  if (mode === 'year') return b.key;
  return monthLabel(b.key);
}
function drawLine(svg, W, H) {
  const L = CHARTS.line; if (!L || !W || !H) return;
  const p = L.pts, n = p.length - 1, narrow = W < 520, pad = { t: 14, r: 12, b: 28, l: narrow ? 50 : 58 };
  const sc = niceScale(Math.max(...p.map(x => Math.max(x.income, x.expense))), narrow ? 3 : 4), ih = H - pad.t - pad.b, iw = W - pad.l - pad.r, base = H - pad.b;
  const X = i => pad.l + (n ? iw * i / n : iw / 2), Y = v => base - v / sc.max * ih;
  const pi = p.map((x, i) => [X(i), Y(x.income)]), pe = p.map((x, i) => [X(i), Y(x.expense)]);
  let g = `<defs><linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PALETTE.mint}" stop-opacity=".28"/><stop offset="1" stop-color="${PALETTE.mint}" stop-opacity="0"/></linearGradient><linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PALETTE.coral}" stop-opacity=".22"/><stop offset="1" stop-color="${PALETTE.coral}" stop-opacity="0"/></linearGradient></defs>` + axis(W, H, pad, sc);
  const every = Math.max(1, Math.ceil((n + 1) / (narrow ? 6 : 12)));
  p.forEach((b, i) => { if (i % every === 0 || i === n) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}" class="ax">${esc(bucketLabel(L.mode, b, narrow))}</text>`; });
  const area = (pts, id) => `<path fill="url(#${id})" d="${smooth(pts, base)}L${X(n)},${base}L${X(0)},${base}Z"/>`;
  g += area(pi, 'gInc') + area(pe, 'gExp') + `<path class="ln" stroke="${PALETTE.mint}" d="${smooth(pi, base)}"/><path class="ln" stroke="${PALETTE.coral}" d="${smooth(pe, base)}"/>`;
  g += `<line class="cross" x1="0" x2="0" y1="${pad.t}" y2="${base}" style="display:none"/><g class="hdots"></g><rect class="hit-area" x="${pad.l - 6}" y="${pad.t}" width="${iw + 12}" height="${ih}"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  hover(svg, n, X, pad, H, i => bucketLong(L.mode, p[i]) + '\n' + t('lg.income') + ': ' + Money.fmt(p[i].income) + '\n' + t('lg.expense') + ': ' + Money.fmt(p[i].expense),
    i => `<circle class="hd" cx="${X(i)}" cy="${Y(p[i].income)}" r="5" fill="${PALETTE.mint}"/><circle class="hd" cx="${X(i)}" cy="${Y(p[i].expense)}" r="5" fill="${PALETTE.coral}"/>`);
}
function drawGrowth(svg, W, H) {
  const G = CHARTS.growth; if (!G || !W || !H) return;
  const pts = G.actual.concat(G.proj), n = pts.length - 1, na = G.actual.length - 1, narrow = W < 520, pad = { t: 14, r: 12, b: 28, l: narrow ? 50 : 58 };
  const sc = niceScale(Math.max(1, ...pts.map(x => x.value)), narrow ? 3 : 4), ih = H - pad.t - pad.b, iw = W - pad.l - pad.r, base = H - pad.b;
  const X = i => pad.l + iw * i / n, Y = v => base - Math.max(0, v) / sc.max * ih;
  const pa = G.actual.map((x, i) => [X(i), Y(x.value)]), pp = [[X(na), Y(G.actual[na].value)]].concat(G.proj.map((x, i) => [X(na + 1 + i), Y(x.value)]));
  let g = `<defs><linearGradient id="gSav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PALETTE.lavender}" stop-opacity=".45"/><stop offset="1" stop-color="${PALETTE.lavender}" stop-opacity=".02"/></linearGradient><linearGradient id="gProj" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PALETTE.pink}" stop-opacity=".18"/><stop offset="1" stop-color="${PALETTE.pink}" stop-opacity="0"/></linearGradient></defs>` + axis(W, H, pad, sc);
  const every = narrow ? 6 : 3;
  pts.forEach((b, i) => { if (i % every === 0 || i === n) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}" class="ax">${esc(monthShort(b.key) + (narrow ? '' : ' ' + b.key.slice(2, 4)))}</text>`; });
  g += `<rect x="${X(na)}" y="${pad.t}" width="${X(n) - X(na)}" height="${ih}" class="proj-zone"/><text x="${X(na) + 6}" y="${pad.t + 14}" class="ax proj-t">${esc(t('sav.projLine'))}</text>`;
  g += `<path fill="url(#gProj)" d="${smooth(pp, base)}L${X(n)},${base}L${X(na)},${base}Z"/><path class="ln dash" stroke="${PALETTE.pink}" d="${smooth(pp, base)}"/>`;
  g += `<path fill="url(#gSav)" d="${smooth(pa, base)}L${X(na)},${base}L${X(0)},${base}Z"/><path class="ln" stroke="${PALETTE.lavender}" d="${smooth(pa, base)}"/>`;
  g += `<circle cx="${X(na)}" cy="${Y(G.actual[na].value)}" r="5" fill="${PALETTE.lavender}" class="hd"/>`;
  g += `<line class="cross" x1="0" x2="0" y1="${pad.t}" y2="${base}" style="display:none"/><g class="hdots"></g><rect class="hit-area" x="${pad.l - 6}" y="${pad.t}" width="${iw + 12}" height="${ih}"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  hover(svg, n, X, pad, H, i => monthLabel(pts[i].key) + '\n' + (i <= na ? t('sav.actualLine') : t('sav.projLine')) + ': ' + Money.fmt(pts[i].value),
    i => `<circle class="hd" cx="${X(i)}" cy="${Y(pts[i].value)}" r="5.5" fill="${i <= na ? PALETTE.lavender : PALETTE.pink}"/>`);
}
function drawProj(svg, W, H) {
  const p = CHARTS.proj; if (!p || !W || !H) return;
  const narrow = W < 520, pad = { t: 14, r: 12, b: 28, l: narrow ? 50 : 60 }, n = p.path.length - 1;
  const sc = niceScale(Math.max(...p.path, 1), narrow ? 3 : 4), ih = H - pad.t - pad.b, iw = W - pad.l - pad.r, base = H - pad.b;
  const X = i => pad.l + (n ? iw * i / n : iw / 2), Y = v => base - v / sc.max * ih;
  const step = Math.max(1, Math.ceil(n / 300)), idx = []; for (let i = 0; i <= n; i += step) idx.push(i); if (idx[idx.length - 1] !== n) idx.push(n);
  const pts = idx.map(i => [X(i), Y(p.path[i])]);
  let g = `<defs><linearGradient id="gPr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PALETTE.sky}" stop-opacity=".4"/><stop offset="1" stop-color="${PALETTE.sky}" stop-opacity=".02"/></linearGradient></defs>` + axis(W, H, pad, sc);
  [0, Math.round(n / 2), n].filter((v, i, a) => a.indexOf(v) === i).forEach(i => { g += `<text x="${X(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}" class="ax">${esc(i === 0 ? t('calc.now') : horizonLabel(i))}</text>`; });
  g += `<path fill="url(#gPr)" d="M${pts.map(q => q.join(',')).join('L')}L${X(n)},${base}L${X(0)},${base}Z"/>`;
  if (p.base) g += `<path class="ln dash thin" stroke="var(--mut)" d="M${idx.map(i => X(i) + ',' + Y(p.base[i])).join('L')}"/>`;
  g += `<path class="ln" stroke="${PALETTE.sky}" d="M${pts.map(q => q.join(',')).join('L')}"/><circle cx="${X(n)}" cy="${Y(p.path[n])}" r="5" fill="${PALETTE.sky}" class="hd"/>`;
  g += `<line class="cross" x1="0" x2="0" y1="${pad.t}" y2="${base}" style="display:none"/><g class="hdots"></g><rect class="hit-area" x="${pad.l - 6}" y="${pad.t}" width="${iw + 12}" height="${ih}"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  const X2 = i => X(i);
  hover(svg, n, X2, pad, H, i => (i === 0 ? t('calc.now') : horizonLabel(i)) + ' · ' + t('calc.projTag') + '\n' + Money.fmt(p.path[i]) + (p.base ? '\n' + t('calc.noRet') + ': ' + Money.fmt(p.base[i]) : ''),
    i => `<circle class="hd" cx="${X(i)}" cy="${Y(p.path[i])}" r="5.5" fill="${PALETTE.sky}"/>`);
}
function showTip(x, y, text) { const tip = $('#tip'); if (!tip) return; tip.textContent = text; tip.hidden = false; const w = tip.offsetWidth; tip.style.left = Math.min(window.innerWidth - w - 8, Math.max(8, x + 12)) + 'px'; tip.style.top = Math.max(8, y - tip.offsetHeight - 14) + 'px'; }
function hideTip() { const tip = $('#tip'); if (tip) tip.hidden = true; }
