/* ============================================================
   Storage layer. Three modes, always disclosed in the UI:
   - cloud : the artifact's private per-user database (data/users/<id>/),
             readable only by the signed-in person; also mirrored locally.
   - local : this browser's localStorage only.
   - memory: nothing persists; the person is told to export.
   Cloud layout (each doc < 256 KiB):
     data/users/<id>/mmp-profile             settings, categories, sources, meta
     data/users/<id>/mmp-plan                recurring, budgets, savings plan, goals, calc
     data/users/<id>/mmp-profile/tx/<YYYY-MM> one doc per month of transactions
     data/users/<id>/mmp-profile/restore/<ts> restore points (max 5)
   ============================================================ */
/* Standalone = running outside Claude (installed PWA / normal website). */
const STANDALONE = !(window.claude && typeof window.claude.use === 'function');

/* IndexedDB: the primary on-device store for the standalone app (larger and
   longer-lived than localStorage). Writes are serialised; latest state wins. */
const IDB = {
  ok: false, db: null, busy: false, next: null,
  open() {
    return new Promise((res, rej) => {
      try {
        if (!('indexedDB' in window)) return rej(new Error('no idb'));
        const r = indexedDB.open('moneyflow', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { IDB.db = r.result; IDB.ok = true; res(IDB.db); };
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  },
  get(k) { return new Promise((res, rej) => { try { const q = IDB.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); } catch (e) { rej(e); } }); },
  set(k, v) { return new Promise((res, rej) => { try { const tx = IDB.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); } catch (e) { rej(e); } }); },
  async queue(json) {
    IDB.next = json; if (IDB.busy) return;
    IDB.busy = true;
    while (IDB.next !== null) {
      const j = IDB.next; IDB.next = null;
      try { await IDB.set('state', j); Store.sync = 'saved'; Store.syncErr = null; }
      catch (e) { Store.sync = Local.ok ? 'saved' : 'error'; Store.syncErr = Local.ok ? null : 'idb'; }
    }
    IDB.busy = false; Store.emit();
  }
};

const Local = {
  ok: (() => { try { const k = '__mmp_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } })(),
  key: id => 'mmp.v1.' + (id || 'device'),
  load(id) { if (!Local.ok) return null; try { const r = localStorage.getItem(Local.key(id)); return r ? JSON.parse(r) : null; } catch (e) { return null; } },
  save(id, s) { if (!Local.ok) return false; try { localStorage.setItem(Local.key(id), JSON.stringify(s)); return true; } catch (e) { return false; } },
  remove(id) { try { localStorage.removeItem(Local.key(id)); } catch (e) { } },
  ui() { try { return JSON.parse(localStorage.getItem('mmp.ui') || '{}'); } catch (e) { return {}; } },
  setUi(o) { try { localStorage.setItem('mmp.ui', JSON.stringify(o)); } catch (e) { } },
  restoreList(id) { try { return JSON.parse(localStorage.getItem('mmp.rp.' + (id || 'device')) || '[]'); } catch (e) { return []; } },
  restoreSave(id, list) { try { localStorage.setItem('mmp.rp.' + (id || 'device'), JSON.stringify(list)); return true; } catch (e) { return false; } }
};

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const Store = {
  state: emptyState(), mode: 'memory', uid: null, db: null,
  sync: 'idle', syncErr: null, listeners: [], lastSaved: new Map(), pending: new Map(), inflight: new Set(), timer: null,
  base() { return 'data/users/' + Store.uid; },
  profileRef() { return Store.db.doc(Store.base() + '/mmp-profile'); },
  ref(path) { return Store.db.doc(path); },
  on(fn) { Store.listeners.push(fn); },
  emit(kind) { for (const f of Store.listeners) f(kind || 'sync'); },

  chunks(s) {
    const b = Store.base(), out = new Map();
    out.set(b + '/mmp-profile', { schema: s.schema, meta: s.meta, settings: s.settings, categories: s.categories, sources: s.sources });
    out.set(b + '/mmp-plan', { recurring: s.recurring, budgets: s.budgets, savingsPlan: s.savingsPlan, goals: s.goals, calc: s.calc });
    const months = {};
    for (const t of s.tx) (months[t.date.slice(0, 7)] = months[t.date.slice(0, 7)] || []).push(t);
    for (const [ym, items] of Object.entries(months)) out.set(b + '/mmp-profile/tx/' + ym, { ym, items });
    return out;
  },

  async loadCloud() {
    const prof = await withTimeout(Store.profileRef().get(), 10000);
    if (!prof.exists) return null;
    const plan = await withTimeout(Store.ref(Store.base() + '/mmp-plan').get(), 10000);
    const txs = await withTimeout(Store.profileRef().collection('tx').get(), 15000);
    const p = prof.data(), q = plan.exists ? plan.data() : {};
    const raw = { ...p, ...q, tx: [] };
    for (const d of txs.docs) { const items = d.data()?.items; if (Array.isArray(items)) raw.tx.push(...items); }
    const res = sanitize(raw);
    // remember exactly what is stored so only real changes are written
    for (const [path, body] of Store.chunks(res.state)) Store.lastSaved.set(path, JSON.stringify(body));
    for (const d of txs.docs) { const path = Store.base() + '/mmp-profile/tx/' + d.id; if (!Store.lastSaved.has(path)) Store.lastSaved.set(path, '{}'); }
    return res.state;
  },

  /* Apply a change. fn mutates a deep copy; returns the previous state for undo. */
  commit(fn, opts) {
    const prev = Store.state;
    const next = JSON.parse(JSON.stringify(prev));
    fn(next);
    next.meta.updatedAt = Date.now(); next.meta.rev = (next.meta.rev || 0) + 1;
    Store.state = next;
    Store.persist();
    if (!(opts && opts.silent)) Store.emit('data');
    return prev;
  },
  replace(s) { Store.state = s; s.meta.updatedAt = Date.now(); s.meta.rev = (s.meta.rev || 0) + 1; Store.persist(); Store.emit('data'); },

  persist() {
    if (Store.mode === 'memory') return;
    const ok = Local.save(Store.mode === 'cloud' || Store.mode === 'local' ? Store.uid : null, Store.state);
    if (Store.mode === 'local') {
      if (STANDALONE && IDB.ok) { Store.sync = 'saving'; IDB.queue(JSON.stringify(Store.state)); return; }
      Store.sync = ok ? 'saved' : 'error'; Store.syncErr = ok ? null : 'localFull'; return;
    }
    clearTimeout(Store.timer);
    Store.sync = 'saving';
    Store.timer = setTimeout(Store.flush, 350);
  },

  flush() {
    const chunks = Store.chunks(Store.state);
    for (const [path, body] of chunks) {
      const j = JSON.stringify(body);
      if (Store.lastSaved.get(path) !== j) Store.pending.set(path, { body, j });
    }
    for (const path of Store.lastSaved.keys()) if (!chunks.has(path) && Store.lastSaved.get(path) !== null) Store.pending.set(path, { body: null, j: null });
    if (!Store.pending.size && !Store.inflight.size) { Store.sync = 'saved'; Store.emit(); return; }
    for (const path of [...Store.pending.keys()]) if (!Store.inflight.has(path)) Store.write(path);
  },

  async write(path) {
    const job = Store.pending.get(path); if (!job) return;
    Store.pending.delete(path); Store.inflight.add(path);
    if (job.j && job.j.length > 250000) { Store.inflight.delete(path); Store.fail('tooLarge'); return; }
    let attempt = 0;
    while (true) {
      try {
        if (job.body === null) await Store.ref(path).delete(); else await Store.ref(path).set(job.body);
        Store.lastSaved.set(path, job.j); break;
      } catch (e) {
        if ((e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) && attempt < 2) { attempt++; await sleep(600 + Math.random() * 900 * attempt); continue; }
        Store.inflight.delete(path);
        if (!Store.pending.has(path)) Store.pending.set(path, job);
        Store.fail(e && e.code || 'unknown'); return;
      }
    }
    Store.inflight.delete(path);
    if (Store.pending.has(path)) { Store.write(path); return; }
    if (!Store.pending.size && !Store.inflight.size) { Store.sync = 'saved'; Store.syncErr = null; Store.emit(); }
  },
  fail(code) { if (Store.sync !== 'error' && typeof Sound !== 'undefined') Sound.play('error'); Store.sync = 'error'; Store.syncErr = code; Store.emit(); },
  retry() { Store.sync = 'saving'; Store.syncErr = null; Store.emit(); Store.flush(); },
  busy() { return (Store.mode === 'cloud' && (Store.pending.size > 0 || Store.inflight.size > 0 || Store.sync === 'saving')) || (STANDALONE && (IDB.busy || IDB.next !== null)); },
  async rpGet() { if (STANDALONE && IDB.ok) { try { return JSON.parse(await IDB.get('restore') || '[]'); } catch (e) { return []; } } return Local.restoreList(Store.uid); },
  async rpSet(list) { if (STANDALONE && IDB.ok) { try { await IDB.set('restore', JSON.stringify(list)); return true; } catch (e) { return false; } } return Local.restoreSave(Store.uid, list); },

  /* ---- Restore points ---- */
  async listRestore() {
    if (Store.mode === 'cloud') {
      try {
        const q = await withTimeout(Store.profileRef().collection('restore').get(), 10000);
        return q.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.at).sort((a, b) => b.at - a.at);
      } catch (e) { return []; }
    }
    return (await Store.rpGet()).sort((a, b) => b.at - a.at);
  },
  async createRestore(label) {
    const at = Date.now(), body = { at, label: String(label || '').slice(0, 60), rev: Store.state.meta.rev, data: JSON.stringify(Store.state) };
    if (body.data.length > (STANDALONE ? 20000000 : 240000)) throw { code: 'tooLarge' };
    if (Store.mode === 'cloud') {
      const col = Store.profileRef().collection('restore');
      await col.doc('rp-' + at).set(body);
      const list = await Store.listRestore();
      for (const old of list.slice(5)) { try { await col.doc(old.id).delete(); } catch (e) { } }
      return;
    }
    if (Store.mode === 'local') {
      const list = [{ id: 'rp-' + at, ...body }, ...(await Store.rpGet())].slice(0, 5);
      if (!(await Store.rpSet(list))) throw { code: 'localFull' };
      return;
    }
    throw { code: 'noStorage' };
  },
  async deleteRestore(id) {
    if (Store.mode === 'cloud') await Store.profileRef().collection('restore').doc(id).delete();
    else await Store.rpSet((await Store.rpGet()).filter(x => x.id !== id));
  }
};
