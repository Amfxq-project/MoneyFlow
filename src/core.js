/* ============================================================
   MyMoney Pro — core layer (no DOM).
   Money is held as INTEGER SEN everywhere (RM 1.00 = 100) so
   every sum is exact to two decimal places.
   ============================================================ */
const SCHEMA = 2;
const APP_ID = 'MyMoneyPro';

/* ---------- Money ---------- */
const Money = {
  MAX: 99999999999, // RM 999,999,999.99
  parse(input, allowZero) {
    let s = String(input == null ? '' : input).trim().replace(/^RM\s*/i, '').replace(/[,\s]/g, '');
    if (!s) return { ok: false, err: 'amountRequired' };
    if (/^\d*\.\d{3,}$/.test(s)) return { ok: false, err: 'amountDecimals' };
    if (!/^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(s)) return { ok: false, err: 'amountInvalid' };
    const [w, f = ''] = s.split('.');
    if ((w || '').replace(/^0+/, '').length > 9) return { ok: false, err: 'amountTooLarge' };
    const v = Number(w || 0) * 100 + Number((f + '00').slice(0, 2));
    if (v > Money.MAX) return { ok: false, err: 'amountTooLarge' };
    if (v === 0 && !allowZero) return { ok: false, err: 'amountPositive' };
    return { ok: true, value: v };
  },
  dec(sen) { const n = sen < 0; const a = Math.abs(Math.round(sen)); return (n ? '-' : '') + Math.floor(a / 100) + '.' + String(a % 100).padStart(2, '0'); },
  fmt(sen) {
    const n = sen < 0; const a = Math.abs(Math.round(sen));
    const w = Math.floor(a / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n ? '−' : '') + 'RM ' + w + '.' + String(a % 100).padStart(2, '0');
  },
  compact(sen) {
    const a = Math.abs(sen) / 100, n = sen < 0 ? '−' : '';
    if (a >= 1e6) return n + 'RM' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M';
    if (a >= 1e3) return n + 'RM' + (a / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'k';
    return n + 'RM' + Math.round(a);
  },
  sum(list, f) { let t = 0; for (const x of list) t += f ? f(x) : x; return t; }
};

/* ---------- Dates (local calendar, ISO strings) ---------- */
const D = {
  pad: n => String(n).padStart(2, '0'),
  iso(d) { return d.getFullYear() + '-' + D.pad(d.getMonth() + 1) + '-' + D.pad(d.getDate()); },
  today() { return D.iso(new Date()); },
  curYM() { return D.today().slice(0, 7); },
  valid(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d && y >= 2000 && y <= 2099;
  },
  validYM(s) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(s || '') && +s.slice(0, 4) >= 2000 && +s.slice(0, 4) <= 2099; },
  addMonths(ym, n) { let [y, m] = ym.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return y + '-' + D.pad(m); },
  diff(a, b) { const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number); return (yb - ya) * 12 + (mb - ma); },
  dim(ym) { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); },
  lastDay(ym) { return ym + '-' + D.pad(D.dim(ym)); },
  addDays(iso, n) { const [y, m, d] = iso.split('-').map(Number); return D.iso(new Date(y, m - 1, d + n)); },
  dow(iso) { const [y, m, d] = iso.split('-').map(Number); return (new Date(y, m - 1, d).getDay() + 6) % 7; }, // 0 = Monday
  weekStart(iso) { return D.addDays(iso, -D.dow(iso)); },
  dayIn(ym, day) { return ym + '-' + D.pad(Math.min(Math.max(1, day | 0), D.dim(ym))); }
};

let _idc = 0;
function uid(p) {
  let r = '';
  try { r = crypto.randomUUID().replace(/-/g, '').slice(0, 12); } catch (e) { r = Math.random().toString(36).slice(2, 14); }
  return p + '_' + Date.now().toString(36) + (++_idc).toString(36) + r;
}

/* ---------- Defaults (categories only — never financial records) ---------- */
/* Colour palette shared by categories and charts (validated mid-tones that read on light and dark). */
const PALETTE = { lavender: '#9B7BF0', pink: '#F27BAE', mint: '#34C79A', sky: '#4DA6F2', peach: '#FF9A62', yellow: '#F4BE3A', teal: '#26B5BF', coral: '#EF6A6A', lime: '#8DC63F', grape: '#C77DDB', grey: '#A59FB2' };
const ICON_NAMES = ['utensils', 'cart', 'car', 'fuel', 'house', 'bolt', 'drop', 'wifi', 'receipt', 'shield', 'bank', 'heart', 'grad', 'users', 'bag', 'game', 'sparkle', 'handheart', 'phone', 'coffee', 'plane', 'gift', 'briefcase', 'trend', 'link', 'laptop', 'coins', 'star', 'piggy', 'dots'];
const CAT_DEFS = {
  food: ['utensils', 'peach'], groceries: ['cart', 'lime'], transport: ['car', 'sky'], fuel: ['fuel', 'coral'], housing: ['house', 'lavender'],
  electricity: ['bolt', 'yellow'], water: ['drop', 'teal'], telco: ['wifi', 'grape'], utilities: ['receipt', 'grey'], insurance: ['shield', 'mint'],
  loan: ['bank', 'pink'], health: ['heart', 'coral'], education: ['grad', 'sky'], family: ['users', 'peach'], shopping: ['bag', 'pink'],
  entertainment: ['game', 'grape'], personal: ['sparkle', 'lavender'], charity: ['handheart', 'mint'], other: ['dots', 'grey']
};
const SRC_DEFS = { salary: ['briefcase', 'mint'], passive: ['trend', 'sky'], affiliate: ['link', 'lavender'], side: ['laptop', 'peach'], bonus: ['gift', 'yellow'], other: ['coins', 'grey'] };
const DEFAULT_CATS = Object.keys(CAT_DEFS);
const DEFAULT_SRCS = Object.keys(SRC_DEFS);
const mkCat = (pre, defs) => k => ({ id: pre + k, key: k, icon: defs[k][0], color: defs[k][1] });

function emptyState() {
  const now = Date.now();
  return {
    schema: SCHEMA,
    meta: { createdAt: now, updatedAt: now, rev: 0 },
    settings: { lang: 'en', theme: 'system', openingSavings: 0, plannedSavings: 0, hideWelcome: false },
    categories: DEFAULT_CATS.map(mkCat('c_', CAT_DEFS)),
    sources: DEFAULT_SRCS.map(mkCat('s_', SRC_DEFS)),
    tx: [],          // actual transactions (see TX_TYPES)
    recurring: [],   // templates: recurring income + monthly commitments
    budgets: {},     // categoryId -> monthly limit (sen)
    savingsPlan: { overrides: {} }, // 'YYYY-MM' -> planned savings (sen)
    goals: [],
    calc: { initial: '', monthly: '', rate: '0', custom: '' }
  };
}

/* Transaction types. save/withdraw are INTERNAL transfers between
   spending money and savings: never income, never expense. */
const TX_TYPES = ['income', 'expense', 'save', 'withdraw'];

/* Schema migrations: add a function per new version; never drop data. */
const MIGRATIONS = {
  // v2: categories gain an icon and a colour; three everyday bill categories are added. No records change.
  2: s => {
    const fix = (list, defs, ic) => (Array.isArray(list) ? list : []).map(c => c && typeof c === 'object' ? { ...c, icon: c.icon || (c.key && defs[c.key] ? defs[c.key][0] : ic), color: c.color || (c.key && defs[c.key] ? defs[c.key][1] : 'grey') } : c);
    s.categories = fix(s.categories, CAT_DEFS, 'dots');
    s.sources = fix(s.sources, SRC_DEFS, 'coins');
    for (const k of ['fuel', 'electricity', 'water']) if (!s.categories.some(c => c && c.key === k)) {
      const i = s.categories.findIndex(c => c && c.key === 'other');
      s.categories.splice(i < 0 ? s.categories.length : i, 0, mkCat('c_', CAT_DEFS)(k));
    }
    return s;
  }
  // 3: s => { s.accounts = []; return s; }   // e.g. Account & Wallet module
};

function migrate(s) {
  let v = s.schema || 1;
  while (v < SCHEMA) { v++; if (MIGRATIONS[v]) s = MIGRATIONS[v](s); s.schema = v; }
  return s;
}

const isInt = n => Number.isInteger(n);
const str = (x, max) => typeof x === 'string' ? x.slice(0, max || 200) : '';

/* Validate + normalise any loaded or imported state. Invalid records are
   dropped and counted, never silently "fixed" into different amounts. */
function sanitize(input) {
  const report = { dropped: 0 };
  if (!input || typeof input !== 'object') throw new Error('notObject');
  if ((input.schema || 1) > SCHEMA) throw new Error('newerSchema');
  let s = migrate(JSON.parse(JSON.stringify(input)));
  const base = emptyState();
  const out = base;
  out.meta = { createdAt: +s.meta?.createdAt || base.meta.createdAt, updatedAt: +s.meta?.updatedAt || base.meta.updatedAt, rev: +s.meta?.rev || 0 };
  const st = s.settings || {};
  out.settings = {
    lang: st.lang === 'ms' ? 'ms' : 'en',
    theme: ['system', 'light', 'dark'].includes(st.theme) ? st.theme : 'system',
    openingSavings: isInt(st.openingSavings) && st.openingSavings >= 0 && st.openingSavings <= Money.MAX ? st.openingSavings : 0,
    plannedSavings: isInt(st.plannedSavings) && st.plannedSavings >= 0 && st.plannedSavings <= Money.MAX ? st.plannedSavings : 0,
    hideWelcome: st.hideWelcome === true
  };
  const cleanList = (list, fb) => {
    if (!Array.isArray(list) || !list.length) return fb;
    const seen = new Set(), res = [];
    for (const c of list) {
      if (!c || typeof c.id !== 'string' || seen.has(c.id)) continue;
      if (!c.key && !str(c.name).trim()) continue;
      seen.add(c.id);
      const look = { icon: ICON_NAMES.includes(c.icon) ? c.icon : 'dots', color: PALETTE[c.color] ? c.color : 'grey' };
      res.push(c.key ? { id: c.id, key: str(c.key, 40), ...(c.name ? { name: str(c.name, 40) } : {}), ...look } : { id: c.id, name: str(c.name, 40).trim(), ...look });
    }
    for (const f of fb) if (f.key === 'other' && !seen.has(f.id)) res.push({ ...f });
    return res;
  };
  out.categories = cleanList(s.categories, base.categories);
  out.sources = cleanList(s.sources, base.sources);
  const catIds = new Set(out.categories.map(c => c.id)), srcIds = new Set(out.sources.map(c => c.id));
  out.goals = (Array.isArray(s.goals) ? s.goals : []).filter(g => g && typeof g.id === 'string' && str(g.name).trim() && isInt(g.target) && g.target > 0 && g.target <= Money.MAX)
    .map(g => ({ id: g.id, name: str(g.name, 60).trim(), target: g.target, targetDate: D.valid(g.targetDate) ? g.targetDate : null, createdAt: +g.createdAt || Date.now() }));
  const goalIds = new Set(out.goals.map(g => g.id));
  out.recurring = (Array.isArray(s.recurring) ? s.recurring : []).filter(r => {
    const ok = r && typeof r.id === 'string' && ['income', 'expense'].includes(r.type) && isInt(r.amount) && r.amount > 0 && r.amount <= Money.MAX && D.validYM(r.start) && (!r.end || D.validYM(r.end)) && str(r.name).trim();
    if (!ok) report.dropped++; return ok;
  }).map(r => ({
    id: r.id, type: r.type, name: str(r.name, 60).trim(), amount: r.amount, day: Math.min(31, Math.max(1, r.day | 0 || 1)), start: r.start, end: r.end && r.end >= r.start ? r.end : null,
    catId: r.type === 'expense' ? (catIds.has(r.catId) ? r.catId : 'c_other') : null,
    srcId: r.type === 'income' ? (srcIds.has(r.srcId) ? r.srcId : 's_other') : null, note: str(r.note, 200)
  }));
  const seenTx = new Set();
  out.tx = (Array.isArray(s.tx) ? s.tx : []).filter(t => {
    const ok = t && typeof t.id === 'string' && !seenTx.has(t.id) && TX_TYPES.includes(t.type) && isInt(t.amount) && t.amount > 0 && t.amount <= Money.MAX && D.valid(t.date);
    if (ok) seenTx.add(t.id); else report.dropped++; return ok;
  }).map(t => ({
    id: t.id, type: t.type, amount: t.amount, date: t.date,
    catId: t.type === 'expense' ? (catIds.has(t.catId) ? t.catId : 'c_other') : null,
    srcId: t.type === 'income' ? (srcIds.has(t.srcId) ? t.srcId : 's_other') : null,
    goalId: (t.type === 'save' || t.type === 'withdraw') && goalIds.has(t.goalId) ? t.goalId : null,
    recId: typeof t.recId === 'string' ? t.recId : null, period: D.validYM(t.period) ? t.period : null,
    note: str(t.note, 200), createdAt: +t.createdAt || Date.now(), updatedAt: +t.updatedAt || Date.now()
  }));
  out.budgets = {};
  for (const [k, v] of Object.entries(s.budgets || {})) if (catIds.has(k) && isInt(v) && v > 0 && v <= Money.MAX) out.budgets[k] = v;
  out.savingsPlan = { overrides: {} };
  for (const [k, v] of Object.entries(s.savingsPlan?.overrides || {})) if (D.validYM(k) && isInt(v) && v >= 0 && v <= Money.MAX) out.savingsPlan.overrides[k] = v;
  const c = s.calc || {};
  out.calc = { initial: str(c.initial, 20), monthly: str(c.monthly, 20), rate: str(c.rate, 8) || '0', custom: str(c.custom, 6) };
  out.schema = SCHEMA;
  return { state: out, report };
}

/* ============================================================
   Finance engine — pure functions over state.
   ============================================================ */
const F = {
  inMonth(s, ym, type) { return s.tx.filter(t => t.date.slice(0, 7) === ym && (!type || t.type === type)); },
  recActive(r, ym) { return r.start <= ym && (!r.end || ym <= r.end); },
  planned(s, ym) { const o = s.savingsPlan.overrides[ym]; return o != null ? o : s.settings.plannedSavings; },
  linked(s, r, ym) { return s.tx.find(t => t.recId === r.id && t.period === ym && t.type === r.type) || null; },

  /* Recurring templates for a month with their status. */
  recFor(s, ym, type, today) {
    today = today || D.today();
    return s.recurring.filter(r => r.type === type && F.recActive(r, ym)).map(r => {
      const tx = F.linked(s, r, ym), due = D.dayIn(ym, r.day);
      const status = tx ? 'done' : due < today ? 'overdue' : 'pending';
      return { r, tx, due, status, amount: tx ? tx.amount : r.amount };
    }).sort((a, b) => a.due.localeCompare(b.due) || a.r.name.localeCompare(b.r.name));
  },

  savingsBalance(s, uptoDate, goalId) {
    let b = goalId ? 0 : s.settings.openingSavings;
    for (const t of s.tx) {
      if (uptoDate && t.date > uptoDate) continue;
      if (goalId && t.goalId !== goalId) continue;
      if (t.type === 'save') b += t.amount; else if (t.type === 'withdraw') b -= t.amount;
    }
    return b;
  },

  /* Every headline figure for one month. All values in sen. */
  summary(s, ym, today) {
    today = today || D.today();
    const tx = F.inMonth(s, ym);
    let income = 0, expense = 0, saveIn = 0, saveOut = 0, commitPaidHere = 0;
    for (const t of tx) {
      if (t.type === 'income') income += t.amount;
      else if (t.type === 'expense') { expense += t.amount; if (t.recId) commitPaidHere += t.amount; }
      else if (t.type === 'save') saveIn += t.amount;
      else if (t.type === 'withdraw') saveOut += t.amount;
    }
    const commits = F.recFor(s, ym, 'expense', today);
    const commitTotal = Money.sum(commits, c => c.amount);
    const unpaid = Money.sum(commits.filter(c => !c.tx), c => c.amount);
    const recInc = F.recFor(s, ym, 'income', today);
    const expectedPending = Money.sum(recInc.filter(c => !c.tx), c => c.amount);
    const planned = F.planned(s, ym);
    const actualSavings = saveIn - saveOut;
    const toSpend = income - planned;                               // Balance to be spent
    const afterSpending = income - expense;                         // Balance after spending
    const savingsOutstanding = Math.max(0, planned - Math.max(0, actualSavings)); // target not yet transferred
    const remaining = income - expense - unpaid - Math.max(planned, actualSavings); // Remaining spendable balance
    const cur = today.slice(0, 7);
    const daysLeft = ym === cur ? D.dim(ym) - +today.slice(8, 10) + 1 : ym > cur ? D.dim(ym) : 0;
    const daily = daysLeft > 0 ? Math.floor(Math.max(0, remaining) / daysLeft) : null;
    const rate = income > 0 ? Math.round(actualSavings * 1000 / income) / 10 : null;
    const plannedRate = income > 0 ? Math.round(planned * 1000 / income) / 10 : null;
    return {
      ym, income, expense, saveIn, saveOut, actualSavings, planned, commitTotal, unpaid, commitPaidHere,
      dayToDay: expense - commitPaidHere, expectedPending, toSpend, afterSpending, savingsOutstanding,
      remaining, daysLeft, daily, rate, plannedRate, netFlow: income - expense,
      accumulated: F.savingsBalance(s, D.lastDay(ym)), count: tx.length
    };
  },

  byKey(list, key) {
    const m = {};
    for (const t of list) m[t[key]] = (m[t[key]] || 0) + t.amount;
    return Object.entries(m).map(([id, amount]) => ({ id, amount })).sort((a, b) => b.amount - a.amount);
  },

  budgetRows(s, ym) {
    const exp = F.inMonth(s, ym, 'expense');
    return s.categories.filter(c => s.budgets[c.id] || exp.some(t => t.catId === c.id)).map(c => {
      const spent = Money.sum(exp.filter(t => t.catId === c.id), t => t.amount);
      const limit = s.budgets[c.id] || 0;
      const pct = limit ? Math.round(spent * 1000 / limit) / 10 : null;
      const status = !limit ? 'none' : spent > limit ? 'over' : pct >= 80 ? 'near' : 'ok';
      return { cat: c, spent, limit, pct, status, left: limit - spent };
    }).sort((a, b) => (b.limit ? 1 : 0) - (a.limit ? 1 : 0) || (b.pct || 0) - (a.pct || 0) || b.spent - a.spent);
  },

  months(s) {
    const set = new Set(s.tx.map(t => t.date.slice(0, 7)));
    return [...set].sort().reverse();
  },

  goal(s, g, today) {
    today = today || D.today();
    const saved = F.savingsBalance(s, null, g.id);
    const left = Math.max(0, g.target - saved);
    let monthsLeft = null, perMonth = null;
    if (g.targetDate && left > 0) {
      monthsLeft = Math.max(1, D.diff(today.slice(0, 7), g.targetDate.slice(0, 7)) + (g.targetDate >= today ? 1 : 0));
      perMonth = g.targetDate < today ? left : Math.ceil(left / monthsLeft);
    }
    return { saved, left, pct: Math.min(100, Math.round(saved * 1000 / g.target) / 10), monthsLeft, perMonth, late: !!(g.targetDate && g.targetDate < today && left > 0) };
  },

  /* Future savings projection. Contributions at month end; returns
     compound monthly; every month rounded to the sen. 0% by default. */
  project(initial, monthly, months, annualRate) {
    const r = (annualRate || 0) / 100 / 12;
    let bal = initial, interest = 0; const path = [bal];
    for (let i = 0; i < months; i++) {
      const gain = r ? Math.round(bal * r) : 0;
      interest += gain; bal += gain + monthly; path.push(bal);
    }
    return { balance: bal, contributed: initial + monthly * months, interest, path };
  },

  /* Sums inside an inclusive date range. */
  range(s, from, to) {
    const r = { income: 0, expense: 0, save: 0, withdraw: 0 };
    for (const t of s.tx) if (t.date >= from && t.date <= to) r[t.type] += t.amount;
    return r;
  },
  /* Buckets for the cash-flow line: day | week | month | year. */
  buckets(mode, ym, today) {
    today = today || D.today();
    const out = [];
    if (mode === 'day') { for (let d = 1; d <= D.dim(ym); d++) { const x = D.dayIn(ym, d); out.push({ from: x, to: x, key: x }); } }
    else if (mode === 'week') {
      const anchor = ym === today.slice(0, 7) ? today : D.lastDay(ym);
      let ws = D.addDays(D.weekStart(anchor), -7 * 11);
      for (let i = 0; i < 12; i++) { out.push({ from: ws, to: D.addDays(ws, 6), key: ws }); ws = D.addDays(ws, 7); }
    } else if (mode === 'year') { const y = +ym.slice(0, 4); for (let i = 4; i >= 0; i--) out.push({ from: (y - i) + '-01-01', to: (y - i) + '-12-31', key: String(y - i) }); }
    else { for (let i = 11; i >= 0; i--) { const m = D.addMonths(ym, -i); out.push({ from: m + '-01', to: D.lastDay(m), key: m }); } }
    return out;
  },
  series(s, mode, ym, today) { return F.buckets(mode, ym, today).map(b => ({ ...b, ...F.range(s, b.from, b.to) })); },
  daySums(s, ym, type) {
    const a = new Array(D.dim(ym)).fill(0);
    for (const t of s.tx) if (t.type === type && t.date.slice(0, 7) === ym) a[+t.date.slice(8, 10) - 1] += t.amount;
    return a;
  },
  /* Actual accumulated savings at each month end, then a separate projection
     using the monthly savings target (0% return). */
  savingsGrowth(s, ym, today) {
    today = today || D.today();
    const cur = today.slice(0, 7), end = ym < cur ? ym : cur, actual = [];
    for (let i = 11; i >= 0; i--) { const m = D.addMonths(end, -i); actual.push({ key: m, value: F.savingsBalance(s, m === cur ? today : D.lastDay(m)) }); }
    let v = actual[actual.length - 1].value; const proj = [];
    for (let i = 1; i <= 12; i++) { const m = D.addMonths(end, i); v += F.planned(s, m); proj.push({ key: m, value: v }); }
    return { actual, proj };
  },

  /* Possible duplicate: same type, amount, date and category/source. */
  findDuplicate(s, t) {
    return s.tx.find(x => x.id !== t.id && x.type === t.type && x.amount === t.amount && x.date === t.date &&
      (x.catId || null) === (t.catId || null) && (x.srcId || null) === (t.srcId || null) &&
      (x.goalId || null) === (t.goalId || null) && (x.note || '').trim().toLowerCase() === (t.note || '').trim().toLowerCase()) || null;
  }
};

/* ---------- CSV ---------- */
function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; // spreadsheet formula guard
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function toCSV(rows) { return '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n'); }

if (typeof module !== 'undefined') module.exports = { Money, D, F, uid, emptyState, sanitize, migrate, toCSV, SCHEMA, APP_ID, TX_TYPES, PALETTE, ICON_NAMES, CAT_DEFS };
