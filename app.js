/* ============================================================
   App: shell, modals, forms, actions, boot.
   ============================================================ */
let downloadsCap = null, desktopCap = null;
function drawIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const bg = g.createLinearGradient(0, 0, 256, 256); bg.addColorStop(0, '#FFF1F8'); bg.addColorStop(1, '#EFE8FF');
  rr(8, 8, 240, 240, 60); g.fillStyle = bg; g.fill();
  g.lineCap = 'round'; g.strokeStyle = '#F7A8CC'; g.lineWidth = 16; g.beginPath(); g.moveTo(58, 84); g.lineTo(150, 50); g.quadraticCurveTo(170, 44, 176, 62); g.lineTo(182, 80); g.stroke();
  const w = g.createLinearGradient(40, 80, 216, 210); w.addColorStop(0, '#B89CFF'); w.addColorStop(1, '#8B6CF0');
  rr(40, 76, 176, 132, 36); g.fillStyle = w; g.fill();
  rr(148, 118, 80, 48, 24); g.fillStyle = '#FFD3E6'; g.fill();
  g.beginPath(); g.arc(178, 142, 12, 0, Math.PI * 2); g.fillStyle = '#34C79A'; g.fill();
  return c.toDataURL('image/png');
}
let deferredPrompt = null;
async function installApp(el) {
  if (STANDALONE) {
    if (!deferredPrompt) { openModal(t('act.install'), `<p>${t('pref.pwaManual')}</p>`); return; }
    deferredPrompt.prompt();
    try { const c = await deferredPrompt.userChoice; if (c && c.outcome === 'accepted') { UI.installable = false; } } catch (e) { }
    deferredPrompt = null; UI.installable = false; renderChrome(); if (UI.view === 'preferences') render(); return;
  }
  if (!desktopCap || !desktopCap.install) return;
  if (el) el.disabled = true;
  try {
    const r = await desktopCap.install.request();
    if (r === 'installed') { UI.installable = false; toast(t('toast.installed')); }
    else if (r === 'failed' || r === 'unavailable') toast(t('rp.failed'));
  } catch (e) { toast(t('rp.failed')); }
  finally { if (el) el.disabled = false; renderChrome(); }
}

/* ---------- Modal + toast ---------- */
let modalReturn = null;
function openModal(title, body, o = {}) {
  const ov = $('#modal');
  modalReturn = document.activeElement;
  ov.innerHTML = `<div class="sheet ${o.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mTitle"><div class="sh-head"><h2 id="mTitle">${title}</h2>${iconBtn('close-modal', 'x', t('close'))}</div><div class="sh-body">${body}</div></div>`;
  ov.hidden = false; document.body.classList.add('locked');
  setTimeout(() => { const f = ov.querySelector('input:not([type=hidden]):not([type=radio]),select,textarea,button.pri'); if (f) f.focus(); }, 30);
}
function closeModal() { const ov = $('#modal'); ov.hidden = true; ov.innerHTML = ''; document.body.classList.remove('locked'); if (modalReturn && modalReturn.focus && document.contains(modalReturn)) modalReturn.focus(); }
function confirmBox({ title, text, ok, danger, onOk, extra }) {
  openModal(title, `<p>${text}</p>${extra || ''}<div class="form-act">${btn('close-modal', t('cancel'), { cls: 'ghost' })}<button type="button" class="btn ${danger ? 'bad' : 'pri'}" id="cfOk">${ok || t('confirm')}</button></div>`);
  $('#cfOk').onclick = async () => { $('#cfOk').disabled = true; try { await onOk(); } finally { if ($('#cfOk')) $('#cfOk').disabled = false; } };
}
let toastTimer = null;
function toast(msg, undo, label, sticky) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button" class="btn sm" id="toastUndo">${ic(label ? 'repeat' : 'undo')}<span>${esc(label || t('undo'))}</span></button>` : ''}`;
  el.hidden = false; el.classList.add('show');
  if (undo) $('#toastUndo').onclick = () => { undo(); el.hidden = true; };
  clearTimeout(toastTimer); if (!sticky) toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 7000 : 3200);
}

/* ---------- Form helpers ---------- */
const fld = (name, label, input, hint) => `<label class="fld" data-f="${name}"><span>${label}</span>${input}${hint ? `<small class="hint">${hint}</small>` : ''}<small class="err" data-err="${name}"></small></label>`;
const moneyIn = (name, val) => `<div class="money-in"><b>RM</b><input name="${name}" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${val == null ? '' : esc(val)}"></div>`;
const sel = (name, opts, cur) => `<select name="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const formAct = label => `<div class="form-act">${btn('close-modal', t('cancel'), { cls: 'ghost' })}<button type="submit" class="btn pri">${ic('check')}<span>${label || t('save')}</span></button></div>`;
function setErrs(form, errs) {
  for (const el of $$('[data-err]', form)) el.textContent = errs[el.dataset.err] || '';
  for (const el of $$('[data-f]', form)) el.classList.toggle('has-err', !!errs[el.dataset.f]);
  const first = Object.keys(errs)[0]; if (first) { Sound.play('error'); const i = form.querySelector(`[name="${first}"]`); if (i) i.focus(); }
  return !Object.keys(errs).length;
}
const catOpts = () => S().categories.map(c => [c.id, catName(c.id)]);
const srcOpts = () => S().sources.map(c => [c.id, srcName(c.id)]);
const defaultDate = (ym, day) => ym === D.curYM() ? D.today() : day ? D.dayIn(ym, day) : (ym < D.curYM() ? D.lastDay(ym) : ym + '-01');

/* ---------- Quick add / transaction form ---------- */
const TYPE_LOOK = { expense: ['up', 'coral'], income: ['wallet', 'mint'], save: ['piggy', 'lavender'], withdraw: ['ul', 'pink'] };
function tileGroup(name, items, cur) {
  return `<div class="tgrid" role="radiogroup">${items.map(it => `<label class="ttile${it.id === cur ? ' on' : ''}"><input type="radio" name="${name}" value="${esc(it.id)}"${it.id === cur ? ' checked' : ''}>${bub(it.icon, it.color)}<span>${esc(it.name)}</span></label>`).join('')}${name !== 'goalId' ? `<button type="button" class="ttile add" data-act="tx-newcat" data-kind="${name === 'catId' ? 'cat' : 'src'}">${bub('plus', 'grey')}<span>${t('act.new')}</span></button>` : ''}</div>`;
}
function txForm(o = {}) {
  const e = o.tx, type = e ? e.type : (o.type || 'expense'), locked = !!(e ? e.recId : o.recId), v = e || o, s = S();
  const cats = s.categories.map(c => ({ id: c.id, ...catLook(c.id) })), srcs = s.sources.map(c => ({ id: c.id, ...srcLook(c.id) }));
  const goals = [{ id: '', name: t('fld.noGoal'), icon: 'piggy', color: 'lavender' }, ...s.goals.map((g, i) => ({ id: g.id, name: g.name, icon: 'target', color: ['mint', 'pink', 'sky', 'peach', 'yellow', 'teal', 'grape'][i % 7] }))];
  const body = `<form data-form="tx" class="f-tx" data-type="${type}" novalidate>
    <input type="hidden" name="id" value="${esc(e ? e.id : '')}"><input type="hidden" name="recId" value="${esc(v.recId || '')}"><input type="hidden" name="period" value="${esc(v.period || '')}">
    ${locked ? `<input type="hidden" name="type" value="${type}"><p class="alert a-info">${ic('repeat')}${t('tx.linked', { m: monthLabel(v.period || UI.ym) })}</p>` :
      `<div class="tseg" role="radiogroup" aria-label="${esc(t('hist.type'))}">${['expense', 'income', 'save', 'withdraw'].map(ty => `<label class="${ty === type ? 'on' : ''}" style="--c:${PALETTE[TYPE_LOOK[ty][1]]}"><input type="radio" name="type" value="${ty}"${ty === type ? ' checked' : ''}>${ic(TYPE_LOOK[ty][0])}<span>${t('type.' + ty)}</span></label>`).join('')}</div>`}
    <label class="amt-in" data-f="amount"><span class="sr">${t('fld.amount')}</span><b>RM</b><input name="amount" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${e ? Money.dec(e.amount) : v.amount != null ? Money.dec(v.amount) : ''}"></label><small class="err center" data-err="amount"></small>
    <div class="g g-expense">${tileGroup('catId', cats, v.catId || 'c_food')}</div>
    <div class="g g-income">${tileGroup('srcId', srcs, v.srcId || 's_salary')}</div>
    <div class="g g-save g-withdraw">${tileGroup('goalId', goals, v.goalId || '')}<p class="muted small">${ic('info')} ${t('tx.transferNote')}</p></div>
    <div class="two meta">${fld('date', ic('cal') + t('fld.date'), `<input type="date" name="date" min="2000-01-01" max="2099-12-31" value="${esc(v.date || defaultDate(UI.ym))}">`)}
    ${fld('note', ic('note') + t('fld.note'), `<input name="note" maxlength="200" value="${esc(v.note || '')}" placeholder="${esc(t('fld.notePh'))}">`)}</div>
    ${!e && !locked ? `<label class="check g g-expense g-income"><input type="checkbox" name="repeat"${v.repeat ? ' checked' : ''}> ${ic('repeat')}<span>${t('fld.repeat')}</span></label>` : ''}
    <div class="dup" hidden></div>
    <button type="submit" class="btn pri big-btn">${ic('check')}<span>${e ? t('save') : t('add')}</span></button></form>`;
  openModal(e ? t('tx.edit') : locked ? (type === 'income' ? t('act.receive') : t('act.pay')) + ' · ' + esc(o.recName || '') : t('tx.new'), body);
  syncTxType($('form[data-form=tx]'));
  setTimeout(() => { const a = $('#modal [name=amount]'); if (a) a.focus(); }, 60);
}
function syncTxType(form) {
  const ty = form.querySelector('[name=type]:checked, input[type=hidden][name=type]').value;
  form.dataset.type = ty;
  for (const g of $$('.g', form)) g.hidden = !g.classList.contains('g-' + ty);
  for (const l of $$('.tseg label', form)) l.classList.toggle('on', l.querySelector('input').checked);
}
function txDraft(form) { const fd = Object.fromEntries(new FormData(form)); return { type: fd.type, amount: Money.parse(fd.amount).ok ? Money.parse(fd.amount).value : null, date: fd.date, note: fd.note, catId: fd.catId, srcId: fd.srcId, goalId: fd.goalId, repeat: !!fd.repeat }; }
function submitTx(form) {
  const fd = Object.fromEntries(new FormData(form)), s = S(), errs = {};
  const type = fd.type, a = Money.parse(fd.amount);
  if (!a.ok) errs.amount = t('err.' + a.err);
  if (!D.valid(fd.date)) errs.date = t('err.date');
  if (type === 'expense' && !s.categories.some(c => c.id === fd.catId)) errs.amount = errs.amount || t('err.pickCat');
  if (type === 'income' && !s.sources.some(c => c.id === fd.srcId)) errs.amount = errs.amount || t('err.pickCat');
  const x = {
    id: fd.id || uid('tx'), type, amount: a.value, date: fd.date, note: (fd.note || '').trim().slice(0, 200),
    catId: type === 'expense' ? fd.catId : null, srcId: type === 'income' ? fd.srcId : null,
    goalId: (type === 'save' || type === 'withdraw') && fd.goalId ? fd.goalId : null,
    recId: fd.recId || null, period: fd.recId ? fd.period : null, createdAt: Date.now(), updatedAt: Date.now()
  };
  const old = fd.id ? s.tx.find(y => y.id === fd.id) : null;
  if (old) x.createdAt = old.createdAt;
  if (!fd.id && x.recId && s.tx.some(y => y.recId === x.recId && y.period === x.period && y.type === type)) errs.amount = t('err.alreadyRecorded');
  if (!Object.keys(errs).length && (type === 'save' || type === 'withdraw' || (old && (old.type === 'save' || old.type === 'withdraw')))) {
    // Savings can never go below zero, overall or inside a goal, at any point in time.
    const trial = { ...s, tx: s.tx.filter(y => y.id !== x.id).concat([x]) };
    const dates = [...new Set(trial.tx.filter(y => y.type === 'withdraw').map(y => y.date))];
    const neg = gid => dates.some(d => F.savingsBalance(trial, d, gid) < 0) || F.savingsBalance(trial, null, gid) < 0;
    const without = { ...s, tx: s.tx.filter(y => y.id !== x.id) };
    if (neg(null)) errs.amount = t('err.savingsNeg', { v: Money.fmt(Math.max(0, F.savingsBalance(without, x.date))) });
    else if (x.goalId && neg(x.goalId)) errs.amount = t('err.goalNeg', { v: Money.fmt(Math.max(0, F.savingsBalance(without, null, x.goalId))) });
    else if (old && old.goalId && old.goalId !== x.goalId && neg(old.goalId)) errs.amount = t('err.goalNeg', { v: Money.fmt(0) });
  }
  if (!setErrs(form, errs)) return;
  const dup = F.findDuplicate(s, x), dbox = form.querySelector('.dup');
  if (dup && form.dataset.dupOk !== '1') {
    dbox.hidden = false;
    dbox.innerHTML = `<p class="alert a-warn">${ic('alert')}${t('dup.text', { d: fmtDate(dup.date), v: Money.fmt(dup.amount) })}</p><button type="button" class="btn sm" id="dupOk">${t('dup.addAnyway')}</button>`;
    $('#dupOk').onclick = () => { form.dataset.dupOk = '1'; form.requestSubmit(); };
    Sound.play('error');
    return;
  }
  let rec = null;
  if (!old && fd.repeat && (type === 'expense' || type === 'income')) {
    const baseName = (x.note || (type === 'expense' ? catName(x.catId) : srcName(x.srcId))).slice(0, 54);
    let name = baseName, k = 2; while (s.recurring.some(r => r.type === type && r.name.toLowerCase() === name.toLowerCase())) name = baseName + ' ' + k++;
    rec = { id: uid('rec'), type, name, amount: x.amount, day: +x.date.slice(8, 10), start: x.date.slice(0, 7), end: null, catId: x.catId, srcId: x.srcId, note: '' };
    x.recId = rec.id; x.period = rec.start;
  }
  Store.commit(st => { const i = st.tx.findIndex(y => y.id === x.id); if (i >= 0) st.tx[i] = x; else st.tx.push(x); if (rec) st.recurring.push(rec); });
  closeModal(); Sound.play('success'); toast(old ? t('toast.updated') : rec ? t('toast.addedRepeat') : t('toast.added'));
}

/* ---------- Recurring (income + commitments) ---------- */
function recForm(type, r) {
  const v = r || { day: 1, start: UI.ym };
  openModal(r ? t('rec.edit') : t(type === 'income' ? 'act.addRecurringInc' : 'act.addCommitment'), `<form data-form="rec" novalidate>
    <input type="hidden" name="id" value="${esc(r ? r.id : '')}"><input type="hidden" name="type" value="${type}">
    ${fld('name', t('fld.name'), `<input name="name" maxlength="60" value="${esc(v.name || '')}" placeholder="${esc(t(type === 'income' ? 'fld.namePhInc' : 'fld.namePhCom'))}">`)}
    ${fld('amount', t(type === 'income' ? 'fld.expAmount' : 'fld.monthlyAmount'), moneyIn('amount', r ? Money.dec(r.amount) : ''), r ? t('rec.amountHint') : '')}
    <div class="two">${fld('day', t('fld.day'), `<input name="day" type="number" inputmode="numeric" min="1" max="31" value="${esc(v.day)}">`, t('fld.dayHint'))}
    ${type === 'income' ? fld('srcId', t('fld.source'), sel('srcId', srcOpts(), v.srcId || 's_salary')) : fld('catId', t('fld.category'), sel('catId', catOpts(), v.catId || 'c_housing'))}</div>
    <div class="two">${fld('start', t('fld.start'), `<input name="start" type="month" placeholder="YYYY-MM" value="${esc(v.start)}">`)}
    ${fld('end', t('fld.end'), `<input name="end" type="month" placeholder="YYYY-MM" value="${esc(v.end || '')}">`, t('fld.endHint'))}</div>
    ${fld('note', t('fld.note'), `<input name="note" maxlength="200" value="${esc(v.note || '')}">`)}${formAct()}</form>`);
}
function submitRec(form) {
  const fd = Object.fromEntries(new FormData(form)), errs = {}, a = Money.parse(fd.amount), day = Number(fd.day);
  if (!fd.name.trim()) errs.name = t('err.required');
  if (!a.ok) errs.amount = t('err.' + a.err);
  if (!Number.isInteger(day) || day < 1 || day > 31) errs.day = t('err.day');
  if (!D.validYM(fd.start)) errs.start = t('err.month');
  if (fd.end && !D.validYM(fd.end)) errs.end = t('err.month'); else if (fd.end && fd.end < fd.start) errs.end = t('err.endBefore');
  const name = fd.name.trim();
  if (S().recurring.some(r => r.id !== fd.id && r.type === fd.type && r.name.toLowerCase() === name.toLowerCase())) errs.name = t('err.dupName');
  if (!setErrs(form, errs)) return;
  const r = { id: fd.id || uid('rec'), type: fd.type, name: name.slice(0, 60), amount: a.value, day, start: fd.start, end: fd.end || null, catId: fd.type === 'expense' ? fd.catId : null, srcId: fd.type === 'income' ? fd.srcId : null, note: (fd.note || '').trim() };
  Store.commit(st => { const i = st.recurring.findIndex(x => x.id === r.id); if (i >= 0) st.recurring[i] = r; else st.recurring.push(r); });
  closeModal(); Sound.play('success'); toast(fd.id ? t('toast.updated') : t('toast.added'));
}

/* ---------- Goals, budgets, plan, opening, categories ---------- */
function goalForm(g) {
  openModal(g ? t('goal.edit') : t('act.addGoal'), `<form data-form="goal" novalidate><input type="hidden" name="id" value="${esc(g ? g.id : '')}">
    ${fld('name', t('fld.goalName'), `<input name="name" maxlength="60" value="${esc(g ? g.name : '')}" placeholder="${esc(t('fld.goalPh'))}">`)}
    ${fld('target', t('fld.target'), moneyIn('target', g ? Money.dec(g.target) : ''))}
    ${fld('targetDate', t('fld.targetDate'), `<input type="date" name="targetDate" value="${esc(g && g.targetDate || '')}">`, t('fld.optional'))}${formAct()}</form>`);
}
function submitGoal(form) {
  const fd = Object.fromEntries(new FormData(form)), errs = {}, a = Money.parse(fd.target), name = fd.name.trim();
  if (!name) errs.name = t('err.required');
  else if (S().goals.some(g => g.id !== fd.id && g.name.toLowerCase() === name.toLowerCase())) errs.name = t('err.dupName');
  if (!a.ok) errs.target = t('err.' + a.err);
  if (fd.targetDate && !D.valid(fd.targetDate)) errs.targetDate = t('err.date');
  if (!setErrs(form, errs)) return;
  Store.commit(st => { const i = st.goals.findIndex(g => g.id === fd.id); const g = { id: fd.id || uid('goal'), name, target: a.value, targetDate: fd.targetDate || null, createdAt: i >= 0 ? st.goals[i].createdAt : Date.now() }; if (i >= 0) st.goals[i] = g; else st.goals.push(g); });
  closeModal(); toast(fd.id ? t('toast.updated') : t('toast.added'));
}
function budgetForm() {
  const s = S();
  openModal(t('act.setBudgets'), `<form data-form="budget" novalidate><p class="muted small">${t('bud.formNote')}</p><div class="bud-grid">
    ${s.categories.map(c => fld('b_' + c.id, esc(catName(c.id)), moneyIn('b_' + c.id, s.budgets[c.id] ? Money.dec(s.budgets[c.id]) : ''))).join('')}</div>${formAct()}</form>`, { wide: true });
}
function submitBudget(form) {
  const fd = Object.fromEntries(new FormData(form)), errs = {}, out = {};
  for (const [k, v] of Object.entries(fd)) { if (!v.trim()) continue; const a = Money.parse(v); if (!a.ok) errs[k] = t('err.' + a.err); else out[k.slice(2)] = a.value; }
  if (!setErrs(form, errs)) return;
  Store.commit(st => { st.budgets = out; }); closeModal(); Sound.play('success'); toast(t('toast.saved'));
}
function planForm() {
  const s = S(), ov = s.savingsPlan.overrides[UI.ym];
  openModal(t('act.editPlan'), `<form data-form="plan" novalidate>
    ${fld('def', t('fld.planDefault'), moneyIn('def', Money.dec(s.settings.plannedSavings)), t('fld.planDefaultHint'))}
    <label class="check"><input type="checkbox" name="useOv" ${ov != null ? 'checked' : ''}> <span>${t('fld.planOverride', { m: monthLabel(UI.ym) })}</span></label>
    ${fld('ov', t('fld.planMonth', { m: monthLabel(UI.ym) }), moneyIn('ov', ov != null ? Money.dec(ov) : ''))}${formAct()}</form>`);
}
function submitPlan(form) {
  const fd = Object.fromEntries(new FormData(form)), errs = {}, a = Money.parse(fd.def || '0', true);
  if (!a.ok) errs.def = t('err.' + a.err);
  let o = null; if (fd.useOv) { o = Money.parse(fd.ov || '0', true); if (!o.ok) errs.ov = t('err.' + o.err); }
  if (!setErrs(form, errs)) return;
  Store.commit(st => { st.settings.plannedSavings = a.value; if (o) st.savingsPlan.overrides[UI.ym] = o.value; else delete st.savingsPlan.overrides[UI.ym]; });
  closeModal(); Sound.play('success'); toast(t('toast.saved'));
}
function openingForm() {
  openModal(t('sav.opening'), `<form data-form="opening" novalidate><p class="muted small">${t('sav.openingNote')}</p>${fld('amt', t('fld.amount'), moneyIn('amt', Money.dec(S().settings.openingSavings)))}${formAct()}</form>`);
}
function submitOpening(form) {
  const a = Money.parse(form.amt.value || '0', true);
  if (!setErrs(form, a.ok ? {} : { amt: t('err.' + a.err) })) return;
  const trial = { ...S(), settings: { ...S().settings, openingSavings: a.value } };
  const dates = [...new Set(S().tx.filter(y => y.type === 'withdraw').map(y => y.date))];
  if (dates.some(d => F.savingsBalance(trial, d) < 0)) { setErrs(form, { amt: t('err.openingNeg') }); return; }
  Store.commit(st => { st.settings.openingSavings = a.value; }); closeModal(); Sound.play('success'); toast(t('toast.saved'));
}
function catForm(kind, c, returnDraft) {
  const L = c ? (kind === 'cat' ? catLook(c.id) : srcLook(c.id)) : { name: '', icon: kind === 'cat' ? 'bag' : 'coins', color: 'lavender' };
  UI.catReturn = returnDraft || null;
  openModal(c ? t('cat.edit') : t(kind === 'cat' ? 'act.addCat' : 'act.addSrc'), `<form data-form="cat" novalidate><input type="hidden" name="id" value="${esc(c ? c.id : '')}"><input type="hidden" name="kind" value="${kind}">
    <div class="cat-preview">${bub(L.icon, L.color, 'xl')}</div>
    ${fld('name', t('fld.name'), `<input name="name" maxlength="40" value="${esc(c ? L.name : '')}">`)}
    <p class="lbl">${t('fld.icon')}</p><div class="icgrid" role="radiogroup">${ICON_NAMES.map(n => `<label class="${n === L.icon ? 'on' : ''}" title="${n}"><input type="radio" name="icon" value="${n}"${n === L.icon ? ' checked' : ''} aria-label="${n}">${ic(n)}</label>`).join('')}</div>
    <p class="lbl">${t('fld.color')}</p><div class="swgrid" role="radiogroup">${Object.keys(PALETTE).map(k => `<label class="${k === L.color ? 'on' : ''}" style="--c:${PALETTE[k]}"><input type="radio" name="color" value="${k}"${k === L.color ? ' checked' : ''} aria-label="${k}"></label>`).join('')}</div>
    <div class="form-act">${c && c.key !== 'other' ? `<button type="button" class="btn ghost bad-t" data-act="cat-del" data-id="${esc(c.id)}" data-kind="${kind}">${ic('del')}<span>${t('delete')}</span></button>` : ''}<span style="flex:1"></span>${btn('close-modal', t('cancel'), { cls: 'ghost' })}<button type="submit" class="btn pri">${ic('check')}<span>${t('save')}</span></button></div></form>`);
}
function submitCat(form) {
  const fd = Object.fromEntries(new FormData(form)), name = fd.name.trim(), listKey = fd.kind === 'cat' ? 'categories' : 'sources', nm = fd.kind === 'cat' ? catName : srcName;
  const errs = {};
  if (!name) errs.name = t('err.required');
  else if (S()[listKey].some(c => c.id !== fd.id && nm(c.id).toLowerCase() === name.toLowerCase())) errs.name = t('err.dupName');
  if (!setErrs(form, errs)) return;
  const icon = ICON_NAMES.includes(fd.icon) ? fd.icon : 'dots', color = PALETTE[fd.color] ? fd.color : 'grey';
  const newId = fd.id || uid(fd.kind === 'cat' ? 'c' : 's');
  Store.commit(st => { const l = st[listKey], i = l.findIndex(c => c.id === fd.id); if (i >= 0) { const c = { ...l[i], icon, color }; if (!c.key || name !== t((fd.kind === 'cat' ? 'cat.' : 'src.') + c.key)) c.name = name; l[i] = c; } else l.push({ id: newId, name, icon, color }); });
  const back = UI.catReturn; UI.catReturn = null;
  closeModal(); Sound.play('success'); toast(t('toast.saved'));
  if (back) txForm({ ...back, [fd.kind === 'cat' ? 'catId' : 'srcId']: newId });
}

/* ---------- Export / import ---------- */
function exportPayload() { return JSON.stringify({ app: APP_ID, schema: SCHEMA, exportedAt: new Date().toISOString(), amountUnit: 'sen (1/100 MYR, integer)', data: S() }, null, 2); }
async function offerFile(filename, data) {
  if (STANDALONE) {
    try {
      const blob = new Blob([data], { type: filename.endsWith('.json') ? 'application/json' : 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000); toast(t('toast.downloaded')); return;
    } catch (e) { }
  }
  if (downloadsCap) {
    try { await downloadsCap.save({ filename, data }); toast(t('toast.exported')); return; }
    catch (e) { if (e && e.code === 'declined') { toast(t('toast.declined')); return; } }
  }
  openModal(t('exp.fallbackTitle'), `<p class="muted small">${t('exp.fallback', { f: esc(filename) })}</p><textarea class="code" readonly rows="10">${esc(data)}</textarea><div class="form-act">${btn('close-modal', t('close'), { cls: 'ghost' })}<button type="button" class="btn pri" id="copyBtn">${t('copy')}</button></div>`, { wide: true });
  $('#copyBtn').onclick = async () => { try { await navigator.clipboard.writeText(data); toast(t('toast.copied')); } catch (e) { const ta = $('#modal textarea'); ta.select(); toast(t('toast.copyManual')); } };
}
function csvTx() {
  const s = S();
  const rows = [['Date', 'Type', 'Category / Source', 'Amount (MYR)', 'Cash effect (MYR)', 'Goal', 'Commitment / recurring period', 'Note', 'ID']];
  for (const x of [...s.tx].sort((a, b) => a.date.localeCompare(b.date))) {
    const eff = x.type === 'income' || x.type === 'withdraw' ? x.amount : -x.amount;
    rows.push([x.date, t('type.' + x.type), x.type === 'income' ? srcName(x.srcId) : x.type === 'expense' ? catName(x.catId) : '', Money.dec(x.amount), Money.dec(eff), x.goalId ? goalName(x.goalId) : '', x.period || '', x.note || '', x.id]);
  }
  return toCSV(rows);
}
function csvMonths() {
  const s = S(), rows = [['Month', 'Income (MYR)', 'Expenses (MYR)', 'Net cash flow (MYR)', 'To savings (MYR)', 'From savings (MYR)', 'Actual savings (MYR)', 'Planned savings (MYR)', 'Savings rate (%)', 'Accumulated savings (MYR)']];
  for (const ym of F.months(s).reverse()) { const m = F.summary(s, ym); rows.push([ym, Money.dec(m.income), Money.dec(m.expense), Money.dec(m.netFlow), Money.dec(m.saveIn), Money.dec(m.saveOut), Money.dec(m.actualSavings), Money.dec(m.planned), m.rate == null ? '' : m.rate.toFixed(1), Money.dec(m.accumulated)]); }
  return toCSV(rows);
}
function importForm() {
  openModal(t('act.import'), `<form data-form="import" novalidate><p class="muted small">${t('imp.note')}</p>
    ${fld('file', t('imp.file'), `<input type="file" name="file" accept=".json,application/json">`)}
    ${fld('text', t('imp.paste'), `<textarea name="text" rows="5" class="code" spellcheck="false"></textarea>`)}
    <div class="seg full" role="radiogroup"><label class="on"><input type="radio" name="mode" value="merge" checked>${t('imp.merge')}</label><label><input type="radio" name="mode" value="replace">${t('imp.replace')}</label></div>
    <p class="muted small">${t('imp.modeNote')}</p>${formAct(t('imp.check'))}</form>`, { wide: true });
}
function parseImport(text) {
  let j; try { j = JSON.parse(text); } catch (e) { throw t('imp.errJson'); }
  const data = j && j.app === APP_ID ? j.data : j && j.schema && j.tx ? j : null;
  if (!data) throw t('imp.errApp');
  try { return sanitize(data); } catch (e) { throw e.message === 'newerSchema' ? t('imp.errNewer') : t('imp.errApp'); }
}
function submitImport(form) {
  const text = form.text.value.trim(), mode = form.querySelector('[name=mode]:checked').value;
  if (!text) { setErrs(form, { text: t('imp.errEmpty') }); return; }
  let res; try { res = parseImport(text); } catch (msg) { setErrs(form, { text: String(msg) }); return; }
  const inc = res.state, cur = S();
  let merged = inc, skipped = 0;
  if (mode === 'merge') {
    merged = JSON.parse(JSON.stringify(cur));
    const add = (k) => { const ids = new Set(merged[k].map(x => x.id)); for (const x of inc[k]) { if (ids.has(x.id)) skipped += k === 'tx' ? 1 : 0; else merged[k].push(x); } };
    ['categories', 'sources', 'goals', 'recurring', 'tx'].forEach(add);
    for (const [k, v] of Object.entries(inc.budgets)) if (!(k in merged.budgets)) merged.budgets[k] = v;
    for (const [k, v] of Object.entries(inc.savingsPlan.overrides)) if (!(k in merged.savingsPlan.overrides)) merged.savingsPlan.overrides[k] = v;
    if (!merged.settings.openingSavings) merged.settings.openingSavings = inc.settings.openingSavings;
    if (!merged.settings.plannedSavings) merged.settings.plannedSavings = inc.settings.plannedSavings;
    merged = sanitize(merged).state;
  } else { merged.settings.lang = cur.settings.lang; merged.settings.theme = cur.settings.theme; }
  confirmBox({
    title: t('imp.confirmTitle'), ok: t(mode === 'merge' ? 'imp.doMerge' : 'imp.doReplace'), danger: mode === 'replace',
    text: t('imp.summary', { tx: inc.tx.length, rec: inc.recurring.length, goals: inc.goals.length, bad: res.report.dropped, skip: skipped }) + (mode === 'replace' ? ' ' + t('imp.replaceWarn') : ''),
    onOk: async () => { await safeRestorePoint(t('rp.beforeImport')); Store.replace(merged); closeModal(); Sound.play('success'); toast(t('toast.imported')); }
  });
}
async function safeRestorePoint(label) { try { await Store.createRestore(label); } catch (e) { } }

function shiftTx(dir) {
  const st = UI.tx, a = st.anchor;
  st.anchor = st.mode === 'day' ? D.addDays(a, dir) : st.mode === 'week' ? D.addDays(a, 7 * dir) : st.mode === 'year' ? (+a.slice(0, 4) + dir) + a.slice(4, 7) + '-01' : D.addMonths(a.slice(0, 7), dir) + '-01';
  st.limit = 80; render();
}
function dayOpen(d) {
  const list = S().tx.filter(x => x.date === d).sort((a, b) => b.createdAt - a.createdAt);
  const out = Money.sum(list.filter(x => x.type === 'expense'), x => x.amount), inc = Money.sum(list.filter(x => x.type === 'income'), x => x.amount);
  openModal(fmtDay(d), `<div class="pills soft-p"><span class="pill">${ic('up')}<b class="num">${Money.fmt(out)}</b></span><span class="pill">${ic('down')}<b class="num">${Money.fmt(inc)}</b></span></div>
    ${list.length ? txList(list, { noDate: true }) : emptyBox('cal', t('day.none'))}<button type="button" class="btn pri big-btn" id="dayAdd">${ic('plus')}<span>${t('act.add')}</span></button>`);
  $('#dayAdd').onclick = () => txForm({ type: 'expense', date: d });
}

/* ---------- Actions ---------- */
const ACT = {
  nav: el => go(el.dataset.to),
  more: () => openModal(t('nav.more'), `<nav class="more-nav">${MODULES.map(m => `<button type="button" data-act="nav" data-to="${m.id}" class="${UI.view === m.id ? 'on' : ''}">${bub(m.icon, m.color, 'lg')}<span>${t('nav.' + m.id)}</span></button>`).join('')}</nav>`),
  'tx-newcat': el => { const f = el.closest('form'); const d = txDraft(f); catForm(el.dataset.kind, null, d); },
  'donut-sel': el => { UI.donutSel = UI.donutSel === el.dataset.id ? null : el.dataset.id; render(); },
  'flow-mode': el => { UI.flowMode = el.dataset.v; render(); },
  'tx-mode': el => { UI.tx.mode = el.dataset.v; UI.tx.limit = 80; render(); },
  'tx-type': el => { UI.tx.type = el.dataset.v; UI.tx.limit = 80; for (const b of $$('[data-act=tx-type]')) { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', b === el); } histList(); },
  'tx-prev': () => shiftTx(-1), 'tx-next': () => shiftTx(1),
  'day-open': el => dayOpen(el.dataset.d),
  'close-modal': closeModal,
  'month-prev': () => { UI.ym = D.addMonths(UI.ym, -1); render(); },
  'month-next': () => { UI.ym = D.addMonths(UI.ym, 1); render(); },
  'month-today': () => { UI.ym = D.curYM(); render(); },
  'goto-month': el => { UI.ym = el.dataset.ym; go('dashboard'); },
  'add-tx': el => txForm({ type: el.dataset.type, goalId: el.dataset.goal }),
  'edit-tx': el => { const x = S().tx.find(y => y.id === el.dataset.id); if (x) txForm({ tx: x }); },
  'del-tx': el => {
    const x = S().tx.find(y => y.id === el.dataset.id); if (!x) return;
    confirmBox({ title: t('del.txTitle'), text: t('del.txText', { n: esc(txTitle(x)), v: Money.fmt(x.amount), d: fmtDate(x.date) }), ok: t('delete'), danger: true, onOk: () => {
      if (x.type === 'save' || x.type === 'withdraw') { const trial = { ...S(), tx: S().tx.filter(y => y.id !== x.id) }; const dates = [...new Set(trial.tx.filter(y => y.type === 'withdraw').map(y => y.date))]; if (dates.some(d => F.savingsBalance(trial, d) < 0 || (x.goalId && F.savingsBalance(trial, d, x.goalId) < 0))) { closeModal(); Sound.play('error'); toast(t('err.delNeg')); return; } }
      Store.commit(st => { st.tx = st.tx.filter(y => y.id !== x.id); }); closeModal(); Sound.play('delete');
      toast(t('toast.deleted'), () => { if (!S().tx.some(y => y.id === x.id)) Store.commit(st => { st.tx.push(x); }); });
    } });
  },
  'rec-add': el => recForm(el.dataset.type),
  'rec-edit': el => { const r = S().recurring.find(x => x.id === el.dataset.id); if (r) recForm(r.type, r); },
  'rec-del': el => {
    const r = S().recurring.find(x => x.id === el.dataset.id); if (!r) return;
    confirmBox({ title: t('del.recTitle'), text: t('del.recText', { n: esc(r.name) }), ok: t('delete'), danger: true, onOk: () => { Store.commit(st => { st.recurring = st.recurring.filter(x => x.id !== r.id); }); closeModal(); Sound.play('delete'); toast(t('toast.deleted')); } });
  },
  'rec-pay': el => {
    // One tap: record it now with the planned amount; edit the transaction later if the figure differed.
    const r = S().recurring.find(x => x.id === el.dataset.id); if (!r) return;
    if (F.linked(S(), r, UI.ym)) { Sound.play('error'); toast(t('err.alreadyRecorded')); return; }
    const x = { id: uid('tx'), type: r.type, amount: r.amount, date: defaultDate(UI.ym, UI.ym === D.curYM() ? 0 : r.day), note: r.name, catId: r.type === 'expense' ? r.catId : null, srcId: r.type === 'income' ? r.srcId : null, goalId: null, recId: r.id, period: UI.ym, createdAt: Date.now(), updatedAt: Date.now() };
    Store.commit(st => { st.tx.push(x); });
    Sound.play('success');
    toast(t(r.type === 'income' ? 'toast.received' : 'toast.paid', { v: Money.fmt(r.amount) }), () => { Store.commit(st => { st.tx = st.tx.filter(y => y.id !== x.id); }); });
  },
  'rec-undo': el => {
    const r = S().recurring.find(x => x.id === el.dataset.id), x = r && F.linked(S(), r, UI.ym); if (!x) return;
    confirmBox({ title: t(r.type === 'income' ? 'act.undoReceive' : 'act.undoPay'), text: t('del.undoText', { n: esc(r.name), v: Money.fmt(x.amount) }), ok: t('confirm'), danger: true, onOk: () => { Store.commit(st => { st.tx = st.tx.filter(y => y.id !== x.id); }); closeModal(); Sound.play('delete'); toast(t('toast.deleted'), () => { if (!S().tx.some(y => y.id === x.id)) Store.commit(st => { st.tx.push(x); }); }); } });
  },
  'goal-add': () => goalForm(),
  'goal-edit': el => { const g = S().goals.find(x => x.id === el.dataset.id); if (g) goalForm(g); },
  'goal-del': el => {
    const g = S().goals.find(x => x.id === el.dataset.id); if (!g) return; const n = S().tx.filter(x => x.goalId === g.id).length;
    confirmBox({ title: t('del.goalTitle'), text: t('del.goalText', { n: esc(g.name), c: n }), ok: t('delete'), danger: true, onOk: () => { Store.commit(st => { st.goals = st.goals.filter(x => x.id !== g.id); st.tx.forEach(x => { if (x.goalId === g.id) x.goalId = null; }); }); closeModal(); Sound.play('delete'); toast(t('toast.deleted')); } });
  },
  'budget-edit': budgetForm, 'plan-edit': planForm, 'opening-edit': openingForm,
  'cat-add': el => catForm(el.dataset.kind),
  'cat-edit': el => { const l = el.dataset.kind === 'cat' ? S().categories : S().sources; const c = l.find(x => x.id === el.dataset.id); if (c) catForm(el.dataset.kind, c); },
  'cat-del': el => {
    const kind = el.dataset.kind, id = el.dataset.id, s = S(), key = kind === 'cat' ? 'catId' : 'srcId', other = kind === 'cat' ? 'c_other' : 's_other';
    const used = s.tx.filter(x => x[key] === id).length + s.recurring.filter(x => x[key] === id).length;
    confirmBox({ title: t('del.catTitle'), text: t('del.catText', { n: esc(kind === 'cat' ? catName(id) : srcName(id)), c: used, o: esc(kind === 'cat' ? catName(other) : srcName(other)) }), ok: t('delete'), danger: true, onOk: () => {
      Store.commit(st => { const lk = kind === 'cat' ? 'categories' : 'sources'; st[lk] = st[lk].filter(c => c.id !== id); st.tx.forEach(x => { if (x[key] === id) x[key] = other; }); st.recurring.forEach(x => { if (x[key] === id) x[key] = other; }); if (kind === 'cat' && st.budgets[id]) { st.budgets[other] = (st.budgets[other] || 0) + st.budgets[id]; delete st.budgets[id]; } });
      closeModal(); Sound.play('delete'); toast(t('toast.deleted'));
    } });
  },
  'set-sound': el => { Sound.setEnabled(el.dataset.v === 'on'); if (Sound.isEnabled()) Sound.play('success'); render(); },
  'set-lang': el => { Store.commit(st => { st.settings.lang = el.dataset.v; }); },
  'set-theme': el => { Store.commit(st => { st.settings.theme = el.dataset.v; }); },
  'export-json': () => offerFile('moneyflow-backup-' + D.today() + '.json', exportPayload()),
  'export-csv-tx': () => S().tx.length ? offerFile('moneyflow-transactions-' + D.today() + '.csv', csvTx()) : toast(t('empty.tx')),
  'export-csv-month': () => S().tx.length ? offerFile('moneyflow-monthly-' + D.today() + '.csv', csvMonths()) : toast(t('empty.tx')),
  'import-open': importForm,
  'share-json': async () => {
    const name = 'moneyflow-backup-' + D.today() + '.json', data = exportPayload();
    try {
      const file = new File([data], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'MoneyFlow' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    offerFile(name, data);
  },
  'rp-create': async el => { el.disabled = true; try { await Store.createRestore(t('rp.manual')); Sound.play('success'); toast(t('toast.rpCreated')); rpRender(); } catch (e) { Sound.play('error'); toast(t(e && e.code === 'tooLarge' ? 'rp.tooLarge' : 'rp.failed')); } finally { el.disabled = false; } },
  'rp-restore': async el => {
    const list = await Store.listRestore(), rp = list.find(x => x.id === el.dataset.id); if (!rp) return;
    confirmBox({ title: t('rp.restoreTitle'), text: t('rp.restoreText', { d: new Date(rp.at).toLocaleString() }), ok: t('act.restore'), danger: true, onOk: async () => {
      let st; try { st = sanitize(JSON.parse(rp.data)).state; } catch (e) { Sound.play('error'); toast(t('rp.failed')); return; }
      await safeRestorePoint(t('rp.beforeRestore')); st.settings.lang = S().settings.lang; st.settings.theme = S().settings.theme; Store.replace(st); closeModal(); Sound.play('success'); toast(t('toast.restored'));
    } });
  },
  'rp-del': async el => { try { await Store.deleteRestore(el.dataset.id); Sound.play('delete'); } catch (e) { Sound.play('error'); } rpRender(); },
  'reset-all': () => {
    openModal(t('pref.reset'), `<form data-form="reset" novalidate><p>${t('reset.text')}</p>${fld('word', t('reset.type', { w: t('reset.word') }), `<input name="word" autocomplete="off">`)}<div class="form-act">${btn('close-modal', t('cancel'), { cls: 'ghost' })}<button type="submit" class="btn bad">${t('act.reset')}</button></div></form>`);
  },
  'sync-retry': () => Store.retry(),
  'install-app': el => installApp(el),
  'hist-more': () => { UI.tx.limit += 80; histList(); },
  'hist-clear': () => { UI.tx = { mode: 'all', anchor: UI.tx.anchor, q: '', type: '', cat: '', limit: 80 }; render(); },
  'calc-row': el => { UI.calcSel = +el.dataset.m; calcOut(); },
  'calc-use-actual': () => {
    const s = S(); Store.commit(st => { st.calc.initial = Money.dec(F.savingsBalance(s, D.today())); st.calc.monthly = Money.dec(F.planned(s, D.curYM())); }); toast(t('calc.used'));
  },
  'welcome-hide': () => Store.commit(st => { st.settings.hideWelcome = true; }),
  'banner-dismiss': () => { UI.bannerHidden = true; renderChrome(); },
  'use-local': () => { const b = UI.banner; UI.banner = null; try { Store.replace(sanitize(b.local).state); Sound.play('success'); toast(t('toast.restored')); } catch (e) { Sound.play('error'); toast(t('rp.failed')); } },
  'keep-cloud': () => { UI.banner = null; Local.save(Store.uid, S()); renderChrome(); },
  'migrate': () => { const b = UI.banner; UI.banner = null; try { Store.replace(sanitize(b.local).state); Sound.play('success'); toast(t('toast.imported')); } catch (e) { Sound.play('error'); toast(t('rp.failed')); } }
};

const FORMS = {
  tx: submitTx, rec: submitRec, goal: submitGoal, budget: submitBudget, plan: submitPlan, opening: submitOpening, cat: submitCat, import: submitImport,
  reset: async form => {
    if (form.word.value.trim().toUpperCase() !== t('reset.word')) { setErrs(form, { word: t('reset.wrong') }); return; }
    await safeRestorePoint(t('rp.beforeReset'));
    const fresh = emptyState(); fresh.settings.lang = S().settings.lang; fresh.settings.theme = S().settings.theme;
    Store.replace(fresh); closeModal(); Sound.play('delete'); toast(t('toast.reset'));
  }
};

/* ---------- Shell + render ---------- */
function go(id) {
  const m = modById(id);
  if (m.id !== UI.view) Sound.play('nav');
  UI.view = m.id;
  if (location.hash.slice(1) !== m.id) { try { history.replaceState(null, '', '#' + m.id); } catch (e) { location.hash = m.id; } }
  closeModal(); render(); window.scrollTo(0, 0);
}
function applyPrefs() {
  const s = S().settings; LANG = s.lang; document.documentElement.lang = s.lang === 'ms' ? 'ms' : 'en';
  if (s.theme === 'system') document.documentElement.removeAttribute('data-mode'); else document.documentElement.dataset.mode = s.theme;
  Local.setUi({ lang: s.lang, theme: s.theme });
  const tc = document.querySelector('meta[name=theme-color]');
  if (tc) { const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); if (bg) tc.setAttribute('content', bg); }
}
function renderNav() {
  let groups = '', last = '';
  for (const m of MODULES) {
    if (m.group !== last) { groups += (last ? '</div>' : '') + `<div class="ng"><p>${t(m.group)}</p>`; last = m.group; }
    groups += `<button type="button" data-act="nav" data-to="${m.id}" class="${UI.view === m.id ? 'on' : ''}" ${UI.view === m.id ? 'aria-current="page"' : ''}>${bub(m.icon, m.color, 'sm')}<span>${t('nav.' + m.id)}</span></button>`;
  }
  $('#sideNav').innerHTML = groups + '</div>';
  if (!$('#sideBrand').innerHTML) { $('#sideBrand').innerHTML = LOGO + '<span>MoneyFlow</span>'; $('#topBrand').innerHTML = LOGO + '<span>MoneyFlow</span>'; }
  const bn = [['dashboard', 'house', 'nav.home'], ['history', 'clock', 'nav.tx'], null, ['savings', 'piggy', 'nav.savings']];
  const main = ['dashboard', 'history', 'savings'];
  $('#bottomNav').innerHTML = bn.map(x => x ? `<button type="button" data-act="nav" data-to="${x[0]}" class="${UI.view === x[0] ? 'on' : ''}" ${UI.view === x[0] ? 'aria-current="page"' : ''}>${ic(x[1])}<span>${t(x[2])}</span></button>` : `<button type="button" data-act="add-tx" class="fab" aria-label="${esc(t('act.add'))}">${ic('plus')}</button>`).join('') +
    `<button type="button" data-act="more" class="${main.includes(UI.view) ? '' : 'on'}">${ic('grid')}<span>${t('nav.more')}</span></button>`;
}
function renderChrome() {
  const mod = modById(UI.view);
  $('#monthBar').hidden = !mod.month;
  $('#monthLbl').textContent = monthLabel(UI.ym);
  $('#monthToday').hidden = UI.ym === D.curYM(); $('#monthToday').textContent = t('thisMonth');
  $('#monthBar').setAttribute('aria-label', monthLabel(UI.ym));
  $('#installBtn').hidden = !UI.installable;
  $('#installBtn span').textContent = t('act.install');
  const chip = $('#sync');
  const st = Store.mode === 'cloud' ? (Store.sync === 'error' ? ['bad', t('sync.error')] : Store.sync === 'saving' ? ['info', t('sync.saving')] : ['ok', t('sync.cloud')]) : Store.mode === 'local' ? (STANDALONE ? (Store.sync === 'error' ? ['bad', t('sync.error')] : ['ok', t('sync.device')]) : ['warn', t('sync.local')]) : ['bad', t('sync.memory')];
  chip.className = 'sync c-' + st[0]; chip.querySelector('span').textContent = st[1]; chip.setAttribute('aria-label', st[1]);
  chip.dataset.act = Store.sync === 'error' ? 'sync-retry' : 'nav'; chip.dataset.to = 'preferences';
  chip.title = Store.sync === 'error' ? t('sync.retry') + ' (' + (Store.syncErr || '') + ')' : storageInfo().text;
  const b = UI.banner, box = $('#banner');
  let h = '';
  if (b && b.kind === 'conflict') h = `<div class="alert a-warn bn"><p>${t('bn.conflict', { a: new Date(b.local.meta.updatedAt).toLocaleString(), b: new Date(S().meta.updatedAt).toLocaleString() })}</p><div class="row-btns">${btn('use-local', t('bn.useLocal'), { cls: 'sm' })}${btn('keep-cloud', t('bn.keepCloud'), { cls: 'sm pri' })}</div></div>`;
  else if (b && b.kind === 'migrate') h = `<div class="alert a-info bn"><p>${t('bn.migrate', { n: (b.local.tx || []).length })}</p><div class="row-btns">${btn('migrate', t('bn.doMigrate'), { cls: 'sm pri' })}${btn('banner-dismiss', t('bn.later'), { cls: 'sm ghost' })}</div></div>`;
  else if (!UI.bannerHidden && Store.mode !== 'cloud' && !(STANDALONE && Store.mode === 'local')) h = `<div class="alert a-${Store.mode === 'memory' ? 'bad' : 'warn'} bn"><p>${storageInfo().text}</p><div class="row-btns">${btn('export-json', t('act.exportJson'), { cls: 'sm', icon: 'dl' })}${btn('banner-dismiss', t('bn.hide'), { cls: 'sm ghost' })}</div></div>`;
  if (b && b.kind === 'migrate' && UI.bannerHidden) h = '';
  box.innerHTML = h;
}
function render() {
  if (!UI.booted) return;
  applyPrefs(); renderNav(); renderChrome(); hideTip();
  const mod = modById(UI.view);
  $('#view').innerHTML = mod.render();
  document.title = t('nav.' + mod.id) + ' · MoneyFlow';
  if (UI.lastView !== mod.id) { UI.lastView = mod.id; $('#view').classList.remove('enter'); void $('#view').offsetWidth; $('#view').classList.add('enter'); }
  if (mod.id === 'history') histList();
  if (mod.id === 'calculator') calcOut();
  if (mod.id === 'preferences') rpRender();
  drawCharts();
}

/* ---------- Events ---------- */
// Tap sound for buttons and tappable tiles. Saves, deletes, errors and page changes play their own sound instead.
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('button, a[href], summary, [role=button], label.ttile, .tseg label, .icgrid label, .swgrid label, label.check');
  if (!el || el.disabled || el.type === 'submit') return;
  if (el.dataset.act === 'nav' || el.dataset.act === 'goto-month' || el.dataset.act === 'set-sound') return;
  Sound.tap();
}, true);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled && ACT[el.dataset.act]) { e.preventDefault(); ACT[el.dataset.act](el, e); return; }
  if (e.target.id === 'modal') closeModal();
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.busy === '1') return; // double-submit guard
  f.dataset.busy = '1';
  Promise.resolve(FORMS[f.dataset.form](f)).finally(() => { f.dataset.busy = '0'; });
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.name === 'type' && el.closest('form[data-form=tx]')) syncTxType(el.closest('form'));
  if (el.name === 'mode' && el.closest('form[data-form=import]')) for (const l of $$('.seg label', el.closest('form'))) l.classList.toggle('on', l.querySelector('input').checked);
  if (el.name === 'file' && el.files && el.files[0]) {
    const f = el.files[0], form = el.closest('form');
    if (f.size > 20 * 1024 * 1024) { setErrs(form, { file: t('imp.errSize') }); return; }
    f.text().then(txt => { form.text.value = txt; setErrs(form, {}); }).catch(() => setErrs(form, { file: t('imp.errRead') }));
  }
  if (el.dataset.calc) { const k = el.dataset.calc, v = el.value; Store.commit(st => { st.calc[k] = v; }, { silent: true }); }
  if (el.dataset.hist === 'cat') { UI.tx.cat = el.value; UI.tx.limit = 80; histList(); }
  if (el.name === 'catId' || el.name === 'srcId' || el.name === 'goalId' || el.name === 'icon' || el.name === 'color') {
    for (const l of $$(`[name="${el.name}"]`, el.form)) l.closest('label').classList.toggle('on', l.checked);
    if (el.form && el.form.dataset.form === 'cat') { const f = el.form, ic2 = f.querySelector('[name=icon]:checked'), co = f.querySelector('[name=color]:checked'); $('.cat-preview', f).innerHTML = bub(ic2 ? ic2.value : 'dots', co ? co.value : 'grey', 'xl'); }
  }
});
let histT = null;
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.calc) { S().calc[el.dataset.calc] = el.value; calcOut(); }
  if (el.dataset.hist === 'q') { UI.tx.q = el.value; UI.tx.limit = 80; clearTimeout(histT); histT = setTimeout(histList, 150); }
  if (el.closest && el.closest('form[data-form=tx]') && el.closest('form').dataset.dupOk) el.closest('form').dataset.dupOk = '';
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
document.addEventListener('mouseover', e => { const h = e.target.closest && e.target.closest('[data-tip]'); if (h) { const r = h.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top + 20, h.dataset.tip); } });
document.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('[data-tip]')) hideTip(); });
document.addEventListener('touchstart', e => { const h = e.target.closest && e.target.closest('[data-tip]'); if (h) { const r = h.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top + 20, h.dataset.tip); } else hideTip(); }, { passive: true });
window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== UI.view && MODULES.some(m => m.id === id)) go(id); });
window.addEventListener('beforeunload', e => { if (Store.busy() || (Store.mode === 'memory' && hasData(S()))) { e.preventDefault(); e.returnValue = ''; } });
Store.on(kind => { if (kind === 'data') render(); else if (UI.booted) renderChrome(); });

/* ---------- Boot ---------- */
async function boot() {
  const ui = Local.ui(); LANG = ui.lang === 'ms' || ui.lang === 'en' ? ui.lang : (STANDALONE ? 'ms' : 'en'); // standalone app starts in Bahasa Melayu
  if (ui.theme && ui.theme !== 'system') document.documentElement.dataset.mode = ui.theme;
  $('#view').innerHTML = `<div class="splash">${LOGO}<p>${t('boot.connecting')}</p><button type="button" class="btn ghost sm" id="skipBoot">${t('boot.skip')}</button></div>`;
  let skipped = false, skipFn; const skip = new Promise(r => { skipFn = r; });
  $('#skipBoot').onclick = () => { skipped = true; skipFn([null, null]); };
  let db = null, user = null, id = null;
  if (window.claude && typeof window.claude.use === 'function') {
    try { [db, user] = await Promise.race([Promise.all([claude.use('db'), claude.use('user')]), skip]); } catch (e) { }
    try { if (!skipped && user) id = await Promise.race([user.id(), skip.then(() => null)]); } catch (e) { }
    claude.use('downloads').then(d => { downloadsCap = d; }).catch(() => { });
    claude.use('desktop').then(async d => {
      desktopCap = d; if (!d) return;
      UI.inApp = !!(d.app && d.app.dock);
      if (UI.inApp) d.app.dock.setIcon(drawIcon()).catch(() => { });
      try { const st = await d.install.state(); UI.installable = st === 'available'; UI.installed = st === 'installed'; } catch (e) { }
      if (UI.booted) { renderChrome(); if (UI.view === 'preferences') render(); }
    }).catch(() => { });
  }
  const withPrefs = s => { if (!hasData(s) && !Local.load(id) && !Local.load(null)) { s.settings.lang = LANG; s.settings.theme = ui.theme || 'system'; } return s; };
  const fromLocal = k => { const l = Local.load(k); if (!l) return null; try { return sanitize(l).state; } catch (e) { return null; } };
  if (db && id && !skipped) {
    Store.db = db; Store.uid = id;
    try {
      const cloud = await Promise.race([Store.loadCloud(), skip.then(() => { throw { code: 'skipped' }; })]);
      Store.mode = 'cloud'; Store.sync = 'saved';
      const own = fromLocal(id);
      if (cloud) {
        Store.state = cloud;
        if (own && own.meta.updatedAt > cloud.meta.updatedAt + 2000 && JSON.stringify(own.tx) !== JSON.stringify(cloud.tx)) UI.banner = { kind: 'conflict', local: own };
        else Local.save(id, cloud);
      } else {
        const dev = fromLocal(null), cand = own && hasData(own) ? own : dev && hasData(dev) ? dev : null;
        Store.state = withPrefs(emptyState());
        if (cand) UI.banner = { kind: 'migrate', local: cand };
      }
    } catch (e) {
      Store.db = null; Store.mode = Local.ok ? 'local' : 'memory';
      Store.state = fromLocal(id) || withPrefs(emptyState());
    }
  } else if (STANDALONE) {
    Store.uid = null;
    try { await IDB.open(); } catch (e) { }
    let fromIdb = null;
    if (IDB.ok) { try { const raw = await IDB.get('state'); if (raw) fromIdb = sanitize(JSON.parse(raw)).state; } catch (e) { } }
    const fromLs = fromLocal(null);
    const pick = [fromIdb, fromLs].filter(Boolean).sort((a, b) => (b.meta.updatedAt || 0) - (a.meta.updatedAt || 0))[0];
    Store.mode = IDB.ok || Local.ok ? 'local' : 'memory'; Store.sync = 'saved';
    Store.state = pick || withPrefs(emptyState());
    if (pick && IDB.ok && pick !== fromIdb) IDB.queue(JSON.stringify(pick));
    UI.inApp = !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone);
    try { if (navigator.storage && navigator.storage.persist) UI.persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { }
  } else {
    Store.uid = null; Store.mode = Local.ok ? 'local' : 'memory';
    Store.state = fromLocal(null) || withPrefs(emptyState());
  }
  UI.booted = true;
  const h = location.hash.slice(1); UI.view = MODULES.some(m => m.id === h) ? h : 'dashboard';
  render();
  if (STANDALONE) pwaSetup();
}
function pwaSetup() {
  try { if (new URLSearchParams(location.search).get('action') === 'add') { history.replaceState(null, '', location.pathname + location.hash); txForm(); } } catch (e) { }
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    const ask = w => toast(t('upd.ready'), () => w.postMessage('skipWaiting'), t('upd.reload'), true);
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
    setInterval(() => reg.update().catch(() => { }), 60 * 60 * 1000);
  }).catch(() => { });
  // Reload only when an update replaces an existing worker, never on the first install.
  let reloaded = false; const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || !hadController) return; reloaded = true; const go2 = () => Store.busy() ? setTimeout(go2, 200) : location.reload(); go2(); });
}
window.addEventListener('beforeinstallprompt', e => { if (!STANDALONE) return; e.preventDefault(); deferredPrompt = e; UI.installable = true; if (UI.booted) { renderChrome(); if (UI.view === 'preferences') render(); } });
window.addEventListener('appinstalled', () => { deferredPrompt = null; UI.installable = false; UI.inApp = true; if (UI.booted) { toast(t('toast.pwaInstalled')); renderChrome(); if (UI.view === 'preferences') render(); } });
window.MMP = { version: "2.0", schema: SCHEMA, Store, F, Money, D, MODULES, ACT, UI, S, go, Sound }; // extension + diagnostics handle
boot();
