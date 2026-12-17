'use strict';
/* =====================================================================
   RA Coach · app para Ricardo Aguilar (entrenador) y sus clientes
   - Modo demo: sin Firebase, datos de ejemplo en este navegador.
   - Modo real: Firebase (login con Google + Firestore en tiempo real).
   ===================================================================== */
const CFG = window.RA_CONFIG || {};
const DEMO = !(CFG.firebase && CFG.firebase.apiKey);
const COACH_EMAIL = (CFG.coachEmail || 'ricardo.demo@ra.app').trim().toLowerCase();
const APP_VERSION = '1.0';
const FB_VERSION = '10.12.2';

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = x => JSON.parse(JSON.stringify(x == null ? null : x));
const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => isoOf(new Date());
const parseIso = iso => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDate = iso => parseIso(iso).toLocaleDateString('es-PE', {day: 'numeric', month: 'short'});
const fmtDateLong = iso => parseIso(iso).toLocaleDateString('es-PE', {weekday: 'short', day: 'numeric', month: 'short'});
const fmtTime = ms => new Date(ms).toLocaleTimeString('es-PE', {hour: '2-digit', minute: '2-digit'});
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? null : n; };
const fmtNum = v => Math.abs(v) >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10);
const initials = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
const firstName = n => String(n || '').trim().split(/\s+/)[0] || '';
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); };
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysSince = iso => Math.round((startOfToday() - parseIso(iso)) / 864e5);
const mondayOf = d => { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); x.setHours(0, 0, 0, 0); return x; };
const empty = (t, s) => `<div class="empty"><b>${esc(t)}</b>${s ? esc(s) : ''}</div>`;
const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const dowIdx = d => (d.getDay() + 6) % 7;
const validUrl = u => /^https?:\/\//i.test(String(u || '').trim());

let toastH;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastH); toastH = setTimeout(() => t.classList.remove('on'), 2400); }
function openModal(html) { $('#modal').innerHTML = `<div class="ov" data-act="ovClose"><div class="sheet">${html}</div></div>`; }
function closeModal() { $('#modal').innerHTML = ''; }
let confirmCb = null;
function confirmDlg(msg, label, cb) {
  confirmCb = cb;
  openModal(`<p>${esc(msg)}</p><div class="btns"><button class="btn ghost" data-act="closeModal">Cancelar</button><button class="btn" data-act="confirmYes">${esc(label)}</button></div>`);
}
const fail = e => { console.error(e); toast('No se pudo guardar. Revisa tu conexión.'); };

/* ---------- íconos (trazos simples) ---------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  scale: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a5.5 5.5 0 0 1 8 0l-2.5 3h-3z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 13l2 2 4-4"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1 2.5 2 3 .5-3-1-5.5.5-8z"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  gym: '<path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6"/>'
};
const ic = (n, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* =====================================================================
   BACKEND DEMO (localStorage) — misma interfaz que el de Firebase
   ===================================================================== */
function localBackend() {
  const KEY = 'ra_coach_demo_v1', WHO = 'ra_coach_demo_who';
  let D = null;
  try { D = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!D || !D.clients) { D = demoData(); persist(); }
  const L = new Set();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  function emit() { persist(); L.forEach(l => { try { l(); } catch (e) { console.error(e); } }); }
  function sub(fire) { L.add(fire); setTimeout(fire, 0); return () => L.delete(fire); }
  const arr = o => Object.entries(o || {}).map(([id, v]) => Object.assign({id}, clone(v)));
  const coll = (k, cid) => (D[k][cid] = D[k][cid] || {});
  let authCb = null;
  function who() {
    let w = null; try { w = localStorage.getItem(WHO); } catch (e) {}
    if (!w) return null;
    if (w === 'coach') return {uid: 'coach', email: COACH_EMAIL, name: 'Ricardo Aguilar', photo: ''};
    const c = D.clients[w];
    return c ? {uid: w, email: c.email, name: c.name, photo: ''} : null;
  }
  const ok = v => Promise.resolve(v);
  return {
    demo: true,
    onAuth(cb) { authCb = cb; setTimeout(() => cb(who()), 0); },
    signIn(as) { try { localStorage.setItem(WHO, as); } catch (e) {} authCb(who()); return ok(); },
    signOut() { try { localStorage.removeItem(WHO); } catch (e) {} authCb(null); return ok(); },
    reset() { try { localStorage.removeItem(KEY); localStorage.removeItem(WHO); Object.keys(localStorage).filter(k => k.startsWith('ra_draft_')).forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload(); },
    demoClients() { return arr(D.clients).filter(c => c.active !== false); },
    watchClients(cb) { return sub(() => cb(arr(D.clients))); },
    watchClientByEmail(email, cb) { return sub(() => cb(arr(D.clients).filter(c => c.email === email))); },
    saveClient(c) { const k = c.id || uid(); const d = clone(c); delete d.id; D.clients[k] = Object.assign(D.clients[k] || {}, d); emit(); return ok(k); },
    patchClient(id, p) { if (D.clients[id]) Object.assign(D.clients[id], clone(p)); emit(); return ok(); },
    watchSessions(cid, cb) { return sub(() => cb(arr(D.sessions[cid]))); },
    addSession(cid, s) { const d = clone(s); delete d.id; coll('sessions', cid)[s.id] = d; emit(); return ok(s.id); },
    updateSession(cid, sid, p) { const s = coll('sessions', cid)[sid]; if (s) Object.assign(s, clone(p)); emit(); return ok(); },
    deleteSession(cid, sid) { delete coll('sessions', cid)[sid]; emit(); return ok(); },
    watchMessages(cid, cb) { return sub(() => cb(arr(D.messages[cid]).sort((a, b) => a.at - b.at))); },
    sendMessage(cid, m) { const d = clone(m); delete d.id; coll('messages', cid)[m.id] = d; emit(); return ok(); },
    watchCheckins(cid, cb) { return sub(() => cb(arr(D.checkins[cid]))); },
    addCheckin(cid, k) { const d = clone(k); delete d.id; coll('checkins', cid)[k.id] = d; emit(); return ok(); },
    watchLibrary(cb) { return sub(() => cb(clone(D.library))); },
    saveLibrary(items) { D.library = clone(items); emit(); return ok(); }
  };
}

/* =====================================================================
   BACKEND FIREBASE (Auth con Google + Firestore)
   ===================================================================== */
async function fireBackend(cfg) {
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
  const [A, AU, F] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = A.initializeApp(cfg.firebase);
  const auth = AU.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})}); }
  catch (e) { db = F.getFirestore(app); }
  const docs = s => s.docs.map(d => Object.assign({id: d.id}, d.data()));
  const strip = o => { const d = clone(o); delete d.id; return d; };
  const onErr = e => console.error(e);
  return {
    demo: false,
    onAuth(cb) {
      AU.getRedirectResult(auth).catch(e => { console.error(e); toast('No se pudo iniciar sesión con Google.'); });
      AU.onAuthStateChanged(auth, u => cb(u ? {uid: u.uid, email: (u.email || '').toLowerCase(), name: u.displayName || '', photo: u.photoURL || ''} : null));
    },
    async signIn() {
      const p = new AU.GoogleAuthProvider();
      p.setCustomParameters({prompt: 'select_account'});
      try { await AU.signInWithPopup(auth, p); }
      catch (e) {
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request', 'auth/web-storage-unsupported'].includes(e.code)) await AU.signInWithRedirect(auth, p);
        else if (e.code !== 'auth/popup-closed-by-user') { console.error(e); toast('No se pudo iniciar sesión con Google.'); }
      }
    },
    signOut() { return AU.signOut(auth); },
    watchClients(cb) { return F.onSnapshot(F.collection(db, 'clients'), s => cb(docs(s)), onErr); },
    watchClientByEmail(email, cb, err) { return F.onSnapshot(F.query(F.collection(db, 'clients'), F.where('email', '==', email)), s => cb(docs(s)), e => { onErr(e); if (err) err(e); }); },
    async saveClient(c) {
      if (c.id) { await F.setDoc(F.doc(db, 'clients', c.id), strip(c), {merge: true}); return c.id; }
      const r = F.doc(F.collection(db, 'clients')); F.setDoc(r, strip(c)).catch(fail); return r.id;
    },
    patchClient(id, p) { return F.updateDoc(F.doc(db, 'clients', id), clone(p)); },
    watchSessions(cid, cb) { return F.onSnapshot(F.query(F.collection(db, 'clients', cid, 'sessions'), F.orderBy('createdAt', 'desc'), F.limit(300)), s => cb(docs(s)), onErr); },
    addSession(cid, s) { return F.setDoc(F.doc(db, 'clients', cid, 'sessions', s.id), strip(s)); },
    updateSession(cid, sid, p) { return F.updateDoc(F.doc(db, 'clients', cid, 'sessions', sid), clone(p)); },
    deleteSession(cid, sid) { return F.deleteDoc(F.doc(db, 'clients', cid, 'sessions', sid)); },
    watchMessages(cid, cb) { return F.onSnapshot(F.query(F.collection(db, 'clients', cid, 'messages'), F.orderBy('at', 'asc'), F.limitToLast(300)), s => cb(docs(s)), onErr); },
    sendMessage(cid, m) { return F.setDoc(F.doc(db, 'clients', cid, 'messages', m.id), strip(m)); },
    watchCheckins(cid, cb) { return F.onSnapshot(F.query(F.collection(db, 'clients', cid, 'checkins'), F.orderBy('createdAt', 'desc'), F.limit(200)), s => cb(docs(s)), onErr); },
    addCheckin(cid, k) { return F.setDoc(F.doc(db, 'clients', cid, 'checkins', k.id), strip(k)); },
    watchLibrary(cb) { return F.onSnapshot(F.doc(db, 'config', 'library'), d => cb((d.exists() && d.data().items) || []), onErr); },
    saveLibrary(items) { return F.setDoc(F.doc(db, 'config', 'library'), {items: clone(items)}); }
  };
}

/* =====================================================================
   ESTADO
   ===================================================================== */
const S = {ready: false, user: null, role: null, me: null, clients: [], sessions: {}, messages: {}, checkins: {}, library: [], err: null};
let B = null;
const subs = {};
function watch(key, fn) { if (!subs[key]) subs[key] = fn(); }
function clearWatches() { Object.keys(subs).forEach(k => { try { subs[k] && subs[k](); } catch (e) {} delete subs[k]; }); }
function freshUI() { return {paused: false, tab: null, cid: null, sub: 'programa', q: '', prog: null, progCid: null, progDirty: false, progDay: 0, dayPick: null, msg: '', fb: {}, openS: null, pv: 'e1rm', pr: '12w', exSel: null, metric: 'e1rm', draft: null, selDate: today(), libq: ''}; }
let ui = freshUI();

const sortSessions = ss => ss.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
const getClient = id => S.role === 'client' ? (S.me && S.me.id === id ? S.me : null) : S.clients.find(c => c.id === id);
const activeClients = () => S.clients.filter(c => c.active !== false).sort((a, b) => a.name.localeCompare(b.name, 'es'));
const sessionsOf = cid => S.sessions[cid] || [];

function watchClientData(cid, withMessages) {
  watch('s:' + cid, () => B.watchSessions(cid, ss => { S.sessions[cid] = sortSessions(ss); render(); }));
  watch('k:' + cid, () => B.watchCheckins(cid, ks => { S.checkins[cid] = ks.sort((a, b) => b.createdAt - a.createdAt); render(); }));
  if (withMessages) watchMessages(cid);
}
function watchMessages(cid) { watch('m:' + cid, () => B.watchMessages(cid, ms => { S.messages[cid] = ms; render(); })); }

async function boot() {
  try { B = DEMO ? localBackend() : await fireBackend(CFG); }
  catch (e) { console.error(e); S.err = 'No se pudo cargar la app. Revisa tu conexión a internet e inténtalo de nuevo.'; S.ready = true; render(); return; }
  B.onAuth(u => {
    clearWatches();
    Object.assign(S, {user: u, role: null, me: null, clients: [], sessions: {}, messages: {}, checkins: {}, library: []});
    ui = freshUI();
    if (!u) { S.ready = true; render(true); return; }
    if (u.email === COACH_EMAIL) {
      S.role = 'coach'; ui.tab = 'inicio'; loadDraft();
      watch('clients', () => B.watchClients(cs => {
        S.clients = cs; cs.forEach(c => { if (c.active !== false) watchClientData(c.id, false); });
        S.ready = true; render();
      }));
      watch('lib', () => B.watchLibrary(l => { S.library = (l || []).slice().sort((a, b) => a.name.localeCompare(b.name, 'es')); render(); }));
    } else {
      S.ready = false; render();
      watch('me', () => B.watchClientByEmail(u.email, cs => {
        const c = cs.find(x => x.active !== false) || null;
        S.me = c; S.role = c ? 'client' : 'none';
        if (c) { watchClientData(c.id, true); if (!ui.tab) ui.tab = 'hoy'; loadDraft(); }
        S.ready = true; render();
      }, () => { S.role = 'none'; S.ready = true; render(); }));
    }
  });
}

/* ---------- borrador de sesión (se guarda en el teléfono por si se cierra la app) ---------- */
const draftKey = () => 'ra_draft_' + (S.user ? S.user.uid : 'x');
function loadDraft() { try { const d = JSON.parse(localStorage.getItem(draftKey())); if (d && d.exercises) ui.draft = d; } catch (e) {} }
let draftT;
function saveDraft() { clearTimeout(draftT); draftT = setTimeout(() => { try { if (ui.draft) localStorage.setItem(draftKey(), JSON.stringify(ui.draft)); else localStorage.removeItem(draftKey()); } catch (e) {} }, 250); }
function clearDraft() { ui.draft = null; try { localStorage.removeItem(draftKey()); } catch (e) {} }

/* =====================================================================
   RENDER
   ===================================================================== */
let rq = false, rTop = false, tInt = null, lastChatLen = -1;
function render(top) { if (top) rTop = true; if (rq) return; rq = true; requestAnimationFrame(() => { rq = false; const t = rTop; rTop = false; doRender(t); }); }
function doRender(top) {
  const app = $('#app');
  const a = document.activeElement;
  let fid = null, s0 = null, s1 = null;
  if (a && a.id && app.contains(a)) { fid = a.id; try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) {} }
  const y = window.scrollY;
  if (tInt) { clearInterval(tInt); tInt = null; }
  let html, full = false;
  if (!S.ready) html = `<div class="empty" style="padding-top:40vh">Cargando…</div>`;
  else if (S.err) html = empty('Algo salió mal', S.err);
  else if (!S.user) html = loginHTML();
  else if (S.role === 'none') html = notRegisteredHTML();
  else if (ui.draft && !ui.paused && ((S.role === 'client' && ui.tab === 'hoy') || (S.role === 'coach' && ui.tab === 'sesion'))) { html = sessionHTML(); full = true; }
  else if (S.role === 'coach') html = coachHTML() + navHTML();
  else html = clientHTML() + navHTML();
  app.className = 'wrap' + (full ? ' full' : '');
  app.innerHTML = html;
  if (fid) { const n = document.getElementById(fid); if (n) { n.focus({preventScroll: true}); try { if (s0 != null) n.setSelectionRange(s0, s1); } catch (e) {} } }
  const tb = app.querySelector('.tabs'), on = tb && tb.querySelector('button.on');
  if (on) tb.scrollLeft = Math.max(0, on.offsetLeft - tb.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2);
  const chat = isChatOpen();
  if (chat) {
    const n = (S.messages[chat] || []).length;
    if (top || n !== lastChatLen) window.scrollTo(0, document.documentElement.scrollHeight);
    else window.scrollTo(0, y);
    lastChatLen = n; markRead(chat);
  } else { lastChatLen = -1; window.scrollTo(0, top ? 0 : Math.min(y, Math.max(0, document.documentElement.scrollHeight - innerHeight))); }
  if (full) { tick(); tInt = setInterval(tick, 1000); }
}
function tick() { const e = $('#tm'); if (e && ui.draft) e.textContent = mmss(Date.now() - ui.draft.start); }
function isChatOpen() {
  if (S.role === 'client' && ui.tab === 'chat' && S.me) return S.me.id;
  if (S.role === 'coach' && ui.tab === 'clientes' && ui.cid && ui.sub === 'chat') return ui.cid;
  return null;
}
function unreadFor(c, role) {
  if (!c || !c.lastMsgAt) return false;
  if (role === 'coach') return c.lastMsgFrom === 'client' && (c.coachReadAt || 0) < c.lastMsgAt;
  return c.lastMsgFrom === 'coach' && (c.clientReadAt || 0) < c.lastMsgAt;
}
function markRead(cid) {
  const c = getClient(cid); if (!c) return;
  if (S.role === 'coach' && unreadFor(c, 'coach')) B.patchClient(cid, {coachReadAt: Date.now()}).catch(fail);
  if (S.role === 'client' && unreadFor(c, 'client')) B.patchClient(cid, {clientReadAt: Date.now()}).catch(fail);
}
function navHTML() {
  const items = S.role === 'coach'
    ? [['inicio', 'home', 'Inicio'], ['clientes', 'users', 'Clientes'], ['ejercicios', 'book', 'Ejercicios'], ['mas', 'more', 'Más']]
    : [['hoy', 'home', 'Hoy'], ['historial', 'clock', 'Historial'], ['progreso', 'chart', 'Progreso'], ['chat', 'chat', 'Chat']];
  const badge = k => {
    if (S.role === 'coach' && k === 'inicio') { const n = toReview().length + S.clients.filter(c => unreadFor(c, 'coach')).length; return n ? `<span class="bdg">${n}</span>` : ''; }
    if (S.role === 'client' && k === 'chat' && unreadFor(S.me, 'client')) return `<span class="bdg">1</span>`;
    if (S.role === 'client' && k === 'hoy' && ui.draft) return `<span class="bdg">•</span>`;
    return '';
  };
  return `<nav class="nav"><div>${items.map(([k, i, l]) => `<button class="${ui.tab === k || (S.role === 'coach' && ui.tab === 'sesion' && k === 'clientes') ? 'on' : ''}" data-act="nav" data-k="${k}">${ic(i)}${l}${badge(k)}</button>`).join('')}</div></nav>`;
}

/* ---------- login ---------- */
function loginHTML() {
  let h = `<div class="login"><img src="brand/logo-full.png" alt="Ricardo Aguilar · Entrenador Personal">
    <div class="hero">Entrena con <em>Ricardo.</em></div>
    <p class="m" style="font-size:15px;margin:0 2px 22px">Tu rutina, tus registros y el chat con tu entrenador en un solo lugar.</p>`;
  if (DEMO) {
    h += `<button class="btn big" data-act="demoIn" data-as="coach">Entrar como entrenador</button>`;
    h += B.demoClients().map(c => `<button class="btn big line" data-act="demoIn" data-as="${esc(c.id)}">Entrar como ${esc(firstName(c.name))} (cliente)</button>`).join('');
    h += `<div class="demo">Modo demo: datos de ejemplo, guardados solo en este navegador.</div>`;
  } else {
    h += `<button class="btn big gbtn" data-act="signIn"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Entrar con Google</button>`;
  }
  return h + `</div>`;
}
function notRegisteredHTML() {
  return `<div class="login"><img src="brand/logo-full.png" alt="Ricardo Aguilar · Entrenador Personal">
    <div class="hero" style="font-size:36px">Aún no tienes <em>acceso.</em></div>
    <p class="m" style="font-size:15px;margin:0 2px 22px">Entraste con <b style="color:var(--text)">${esc(S.user.email)}</b>. Pídele a Ricardo que te agregue con este mismo correo y vuelve a entrar.</p>
    <button class="btn big line" data-act="signOut">Usar otra cuenta</button></div>`;
}
function topBar(title, opts) {
  opts = opts || {};
  return `<div class="top">${opts.back ? `<button class="ib" data-act="${opts.back}" aria-label="Volver">${ic('back')}</button>` : `<img class="logo" src="brand/logo-mark.png" alt="RA">`}<h1>${title}</h1>${opts.right || ''}</div>`;
}

/* =====================================================================
   PROGRESO (compartido entrenador / cliente)
   ===================================================================== */
const METRICS = {e1rm: '1RM est.', max: 'Peso máx.', vol: 'Volumen', reps: 'Reps máx.'};
const PROG_VIEWS = [['e1rm', '1RM est.'], ['net', 'Neto'], ['sets', 'Series'], ['freq', 'Frecuencia']];
const WK_RANGES = [['4w', '4 s', 4], ['8w', '8 s', 8], ['12w', '12 s', 12], ['all', 'Todo', null]];
const fmtWR = s => s.w > 0 ? fmtNum(s.w) + ' × ' + s.r : s.r + ' reps';
const e1rmOf = s => s.w > 0 ? s.w * (1 + s.r / 30) : 0;
const pct = (a, b) => b > 0 ? (a - b) / b * 100 : 0;
function metricVal(sets, m) {
  if (m === 'vol') return sets.reduce((a, s) => a + s.w * s.r, 0);
  if (m === 'max') return Math.max(...sets.map(s => s.w));
  if (m === 'reps') return Math.max(...sets.map(s => s.r));
  return Math.max(...sets.map(e1rmOf));
}
function progStart(key, ss) {
  const opt = WK_RANGES.find(o => o[0] === key) || WK_RANGES[2];
  if (opt[2] == null) return mondayOf(parseIso(ss.length ? ss[ss.length - 1].date : today()));
  const d = mondayOf(new Date()); d.setDate(d.getDate() - (opt[2] - 1) * 7); return d;
}
function exSeries(ss, name, m) {
  const out = []; let best = -Infinity, count = 0;
  [...ss].reverse().forEach(s => {
    const e = (s.exercises || []).find(x => x.name === name);
    if (!e || !e.sets || !e.sets.length) return;
    const y = metricVal(e.sets, m), pr = count > 0 && y > best + 1e-9;
    if (y > best) best = y; count++;
    out.push({d: s.date, y, pr, sets: e.sets});
  });
  return out;
}
const isBodyweight = (ss, name) => !ss.some(s => { const e = (s.exercises || []).find(x => x.name === name); return e && e.sets.some(x => x.w > 0); });
function weekBuckets(start, n) { const out = [], cur = mondayOf(new Date()); for (let d = new Date(start); d <= cur; d.setDate(d.getDate() + 7)) out.push(new Date(d)); return out.slice(-(n || 26)); }
function deltaBadge(p) {
  if (p == null || !isFinite(p)) return '';
  const r = Math.round(p * 10) / 10;
  if (Math.abs(r) < 0.5) return `<span class="delta eq">= igual</span>`;
  return `<span class="delta ${r > 0 ? 'up' : 'down'}">${r > 0 ? '▲ +' : '▼ '}${fmtNum(r)}%</span>`;
}
function setDelta(cur, prev) {
  const cw = cur.w || 0, pw = prev.w || 0, cr = cur.r || 0, pr = prev.r || 0, parts = [];
  if (Math.abs(cw - pw) > 1e-9) parts.push((cw > pw ? '+' : '−') + fmtNum(Math.abs(cw - pw)) + ' kg');
  if (cr !== pr) parts.push((cr > pr ? '+' : '−') + Math.abs(cr - pr) + (Math.abs(cr - pr) === 1 ? ' rep' : ' reps'));
  const sc = (cw > 0 || pw > 0) ? e1rmOf({w: cw, r: cr}) - e1rmOf({w: pw, r: pr}) : cr - pr;
  return {c: Math.abs(sc) < 1e-9 ? 'eq' : (sc > 0 ? 'up' : 'down'), t: parts.length ? parts.join(' · ') : 'igual'};
}
const setDeltaHTML = (cur, prev) => { const d = setDelta(cur, prev); return `<span class="delta ${d.c}" style="font-size:12px">${d.c === 'up' ? '▲ ' : d.c === 'down' ? '▼ ' : '= '}${d.t}</span>`; };
function progHTML(cid) {
  const ss = sessionsOf(cid);
  const names = [...new Set(ss.flatMap(s => (s.exercises || []).map(e => e.name)))];
  if (!names.length) return empty('Aún no hay datos', 'Cuando haya entrenamientos registrados verás aquí la progresión.');
  const start = progStart(ui.pr, ss), rs = ss.filter(s => parseIso(s.date) >= start);
  const nSets = rs.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.length, 0), 0);
  let nPR = 0;
  names.forEach(n => { exSeries(ss, n, isBodyweight(ss, n) ? 'reps' : 'e1rm').forEach(p => { if (p.pr && parseIso(p.d) >= start) nPR++; }); });
  let h = `<div class="tiles tiles3">
    <div class="tile"><span class="num">${rs.length}</span><span class="m">Sesiones</span></div>
    <div class="tile"><span class="num">${nSets}</span><span class="m">Series</span></div>
    <div class="tile"><span class="num" style="color:${nPR ? 'var(--accent)' : 'inherit'}">${nPR}</span><span class="m">Nuevos máximos</span></div></div>
    <div class="panel"><div class="pills">${PROG_VIEWS.map(([k, l]) => `<button class="${ui.pv === k ? 'on' : ''}" data-act="pv" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="ranges">${WK_RANGES.map(([k, l]) => `<button class="${ui.pr === k ? 'on' : ''}" data-act="pr" data-r="${k}">${l}</button>`).join('')}</div>`;
  if (ui.pv === 'net') h += netView(ss, names, start);
  else if (ui.pv === 'sets') h += setsView(ss, rs, start);
  else if (ui.pv === 'freq') h += freqView(ss, rs, start);
  else h += e1rmView(cid, ss, names, start);
  h += `</div>`;
  if (ui.pv === 'e1rm') {
    const base = exSeries(ss, ui.exSel, isBodyweight(ss, ui.exSel) ? 'reps' : 'e1rm').map(p => p.y);
    if (base.length >= 4 && Math.max(...base.slice(-3)) <= Math.max(...base.slice(0, -3))) h += `<div class="banner">Posible estancamiento: en las últimas 3 sesiones no superó su mejor marca en este ejercicio.</div>`;
  }
  return h;
}
function e1rmView(cid, ss, names, start) {
  const freq = {}; ss.forEach(s => s.exercises.forEach(e => { freq[e.name] = (freq[e.name] || 0) + 1; }));
  if (!ui.exSel || !names.includes(ui.exSel)) ui.exSel = [...names].sort((a, b) => freq[b] - freq[a] || a.localeCompare(b, 'es'))[0];
  const bw = isBodyweight(ss, ui.exSel);
  const m = bw ? 'reps' : (ui.metric === 'reps' ? 'e1rm' : (ui.metric || 'e1rm'));
  const unit = m === 'reps' ? 'reps' : 'kg';
  const all = exSeries(ss, ui.exSel, m), pts = all.filter(p => parseIso(p.d) >= start);
  let h = `<select class="input" id="exsel" data-in="exsel" style="margin:6px 0 10px;font-weight:700">${[...names].sort((a, b) => a.localeCompare(b, 'es')).map(n => `<option ${n === ui.exSel ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  if (!bw) h += `<div class="pills sm">${['e1rm', 'max', 'vol'].map(k => `<button class="${m === k ? 'on' : ''}" data-act="metric" data-m="${k}">${METRICS[k]}</button>`).join('')}</div>`;
  if (pts.length) {
    const last = pts[pts.length - 1].y, first = pts[0].y, best = Math.max(...pts.map(p => p.y));
    h += `<div class="ph"><div><div class="m">${METRICS[m]} · última sesión</div><div class="kpi">${fmtNum(last)}<small>${unit}</small></div></div>${pts.length > 1 ? deltaBadge(pct(last, first)) : ''}</div>`;
    h += lineChart(pts, {trend: true, prs: true});
    h += `<div class="legend"><span><i></i>Nuevo máximo</span><span><i class="tr"></i>Tendencia</span></div>`;
    const days = Math.max(1, (parseIso(pts[pts.length - 1].d) - parseIso(pts[0].d)) / 864e5);
    const perWeek = pts.length > 1 ? (last - first) / days * 7 : null;
    h += `<div class="stats"><div><span class="num">${fmtNum(best)}</span><span class="m">Mejor</span></div><div><span class="num">${pts.length}</span><span class="m">Sesiones</span></div>
      <div><span class="num ${perWeek == null ? '' : (perWeek >= 0 ? 'up' : 'down')}">${perWeek == null ? '—' : (perWeek >= 0 ? '+' : '') + fmtNum(perWeek)}</span><span class="m">${unit}/semana</span></div></div>`;
  } else h += `<div class="empty">Sin registros de este ejercicio en el rango elegido.</div>`;
  if (all.length >= 2) {
    const a = all[all.length - 2], b = all[all.length - 1], n = Math.max(a.sets.length, b.sets.length);
    let rows = '';
    for (let j = 0; j < n; j++) { const pa = a.sets[j], pb = b.sets[j]; rows += `<tr><td class="n">${j + 1}</td><td>${pa ? fmtWR(pa) : '—'}</td><td><b>${pb ? fmtWR(pb) : '—'}</b></td><td>${pa && pb ? setDeltaHTML(pb, pa) : ''}</td></tr>`; }
    h += `<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)"><div class="ph"><b class="t" style="font-size:15px">Vs. sesión anterior</b><span class="m">${fmtDate(a.d)} → ${fmtDate(b.d)}</span></div>
      <table class="cmp"><tr><th>#</th><th>Anterior</th><th>Última</th><th>Cambio</th></tr>${rows}</table></div>`;
  }
  return h;
}
function netView(ss, names, start) {
  const rows = [];
  names.forEach(n => {
    const bw = isBodyweight(ss, n), all = exSeries(ss, n, bw ? 'reps' : 'e1rm'), inR = all.filter(p => parseIso(p.d) >= start);
    if (!inR.length) return;
    let base = inR[0];
    if (inR.length === 1) { const i = all.indexOf(inR[0]); if (i > 0) base = all[i - 1]; else return; }
    const last = inR[inR.length - 1];
    rows.push({n, p: pct(last.y, base.y), from: base.y, to: last.y, unit: bw ? 'reps' : 'kg'});
  });
  if (!rows.length) return `<div class="empty">Necesitas al menos 2 sesiones de un mismo ejercicio para ver la progresión neta.</div>`;
  rows.sort((a, b) => b.p - a.p);
  const up = rows.filter(r => r.p >= 1).length, down = rows.filter(r => r.p <= -1).length, eq = rows.length - up - down;
  const avg = rows.reduce((a, r) => a + r.p, 0) / rows.length, maxAbs = Math.max(10, ...rows.map(r => Math.abs(r.p)));
  return `<div class="ph" style="margin-top:6px"><div><div class="m">Progresión neta promedio</div><div class="kpi" style="color:${avg >= 0 ? 'var(--good)' : 'var(--danger)'}">${avg >= 0 ? '+' : ''}${fmtNum(avg)}<small>%</small></div></div></div>
    <div class="m" style="margin:6px 0 16px">${up} mejoraron · ${eq} igual · ${down} bajaron</div><div class="net">` +
    rows.map(r => `<button class="nr" data-act="progEx" data-n="${esc(r.n)}"><span class="nn">${esc(r.n)}</span><span class="nv" style="color:${Math.abs(r.p) < 0.5 ? 'var(--muted)' : (r.p > 0 ? 'var(--good)' : 'var(--danger)')}">${r.p >= 0 ? '+' : ''}${fmtNum(r.p)}%</span>
      <span class="nb"><span class="${r.p >= 0 ? 'up' : 'down'}" style="width:${Math.min(50, Math.abs(r.p) / maxAbs * 50).toFixed(1)}%"></span></span><span class="m" style="grid-column:1/-1;font-size:12px">${fmtNum(r.from)} → ${fmtNum(r.to)} ${r.unit}</span></button>`).join('') + `</div>`;
}
function weekBars(ss, start, val) {
  const bars = weekBuckets(start).map(w => { const end = new Date(w); end.setDate(end.getDate() + 7); return {label: w.getDate() + '/' + (w.getMonth() + 1), y: val(ss.filter(s => { const d = parseIso(s.date); return d >= w && d < end; }))}; });
  if (bars.length) bars[bars.length - 1].on = true;
  return bars;
}
function setsView(ss, rs, start) {
  const bars = weekBars(ss, start, l => l.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.length, 0), 0));
  const avg = bars.reduce((a, b) => a + b.y, 0) / (bars.length || 1), cur = bars.length ? bars[bars.length - 1].y : 0, prev = bars.length > 1 ? bars[bars.length - 2].y : null;
  let h = `<div class="ph" style="margin-top:6px"><div><div class="m">Series esta semana</div><div class="kpi">${cur}<small>series</small></div></div>${prev ? deltaBadge(pct(cur, prev)) : ''}</div>`;
  h += barChart(bars, {avg}) + `<div class="legend"><span><i></i>Semana actual</span><span><i class="tr"></i>Promedio ${fmtNum(avg)} / semana</span></div>`;
  const per = {}; rs.forEach(s => s.exercises.forEach(e => { per[e.name] = (per[e.name] || 0) + e.sets.length; }));
  const top = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (top.length) h += `<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)"><b class="t" style="font-size:15px">Series por ejercicio</b><div class="net plain" style="margin-top:12px">${top.map(([n, v]) => `<div class="nr"><span class="nn">${esc(n)}</span><span class="nv">${v}</span><span class="nb"><span style="left:0;width:${(v / top[0][1] * 100).toFixed(1)}%;background:var(--text)"></span></span></div>`).join('')}</div></div>`;
  return h;
}
function streakWeeks(ss) {
  if (!ss.length) return 0;
  const all = weekBuckets(mondayOf(parseIso(ss[ss.length - 1].date)), 520);
  const has = w => { const end = new Date(w); end.setDate(end.getDate() + 7); return ss.some(s => { const d = parseIso(s.date); return d >= w && d < end; }); };
  let n = 0;
  for (let i = all.length - 1; i >= 0; i--) { if (has(all[i])) n++; else if (i === all.length - 1) continue; else break; }
  return n;
}
function freqView(ss, rs, start) {
  const bars = weekBars(ss, start, l => l.length), avg = bars.reduce((a, b) => a + b.y, 0) / (bars.length || 1);
  const dow = [0, 0, 0, 0, 0, 0, 0]; rs.forEach(s => { dow[dowIdx(parseIso(s.date))]++; });
  const mx = Math.max(1, ...dow);
  return `<div class="ph" style="margin-top:6px"><div><div class="m">Promedio por semana</div><div class="kpi">${fmtNum(avg)}<small>sesiones</small></div></div></div>` + barChart(bars, {avg, int: true}) +
    `<div class="stats"><div><span class="num">${streakWeeks(ss)}</span><span class="m">Semanas seguidas</span></div><div><span class="num">${daysSince(ss[0].date)}</span><span class="m">Días desde la última</span></div><div><span class="num">${ss.length}</span><span class="m">Sesiones totales</span></div></div>
    <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)"><b class="t" style="font-size:15px">Días que entrena</b>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:12px;align-items:end;height:96px">${dow.map((v, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end"><span class="m" style="font-size:11px">${v || ''}</span><div style="width:100%;height:${Math.max(4, v / mx * 56)}px;border-radius:6px;background:${v === mx && v ? 'var(--accent)' : 'var(--line2)'}"></div><span class="m" style="font-size:12px;font-weight:700">${DOW[i]}</span></div>`).join('')}</div></div>`;
}
let gid = 0;
function lineChart(pts, o) {
  o = o || {};
  if (pts.length < 2) return `<div class="empty">Necesitas al menos 2 registros para ver la gráfica.</div>`;
  const W = 320, H = 176, pl = 36, pr = 14, pt = 22, pb = 24;
  let mn = Math.min(...pts.map(p => p.y)), mx = Math.max(...pts.map(p => p.y));
  if (mn === mx) { mn -= 1; mx += 1; }
  const pad = (mx - mn) * .18; mn -= pad; mx += pad;
  const t0 = parseIso(pts[0].d).getTime(), span = parseIso(pts[pts.length - 1].d).getTime() - t0;
  const xs = pts.map((p, i) => span > 0 ? (parseIso(p.d).getTime() - t0) / span : i / (pts.length - 1));
  const X = f => pl + (W - pl - pr) * f, Y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn));
  const id = 'g' + (++gid);
  let g = '';
  for (let k = 0; k < 3; k++) { const v = mn + (mx - mn) * (k + .5) / 3, y = Y(v); g += `<line x1="${pl}" x2="${W - pr}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="gl"/><text x="${pl - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" class="ax">${fmtNum(v)}</text>`; }
  const P = pts.map((p, i) => [X(xs[i]), Y(p.y)]);
  const d = P.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
  const area = d + ` L${P[P.length - 1][0].toFixed(1)} ${H - pb} L${P[0][0].toFixed(1)} ${H - pb} Z`;
  let tr = '';
  if (o.trend && pts.length >= 3) {
    const n = xs.length, mxv = xs.reduce((a, b) => a + b, 0) / n, myv = pts.reduce((a, p) => a + p.y, 0) / n;
    let nu = 0, de = 0; xs.forEach((x, i) => { nu += (x - mxv) * (pts[i].y - myv); de += (x - mxv) ** 2; });
    const b = de ? nu / de : 0, a = myv - b * mxv;
    tr = `<line x1="${X(0).toFixed(1)}" y1="${Y(a).toFixed(1)}" x2="${X(1).toFixed(1)}" y2="${Y(a + b).toFixed(1)}" class="tr"/>`;
  }
  const dots = pts.map((p, i) => `<circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="${o.prs && p.pr ? 5 : 3.5}" class="${o.prs && p.pr ? 'pr' : 'dot'}"/>`).join('');
  const L = pts.length - 1;
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Gráfica de progreso"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0010A" stop-opacity=".28"/><stop offset="1" stop-color="#F0010A" stop-opacity="0"/></linearGradient></defs>
    ${g}<path d="${area}" fill="url(#${id})"/>${tr}<path d="${d}" class="ln"/>${dots}
    <text x="${pl}" y="${H - 6}" class="ax">${fmtDate(pts[0].d)}</text><text x="${W - pr}" y="${H - 6}" text-anchor="end" class="ax">${fmtDate(pts[L].d)}</text>
    <text x="${Math.min(P[L][0], W - pr).toFixed(1)}" y="${(P[L][1] - 10).toFixed(1)}" text-anchor="end" class="val">${fmtNum(pts[L].y)}</text></svg>`;
}
function barChart(bars, o) {
  o = o || {};
  if (!bars.length) return `<div class="empty">Sin datos en este rango.</div>`;
  const W = 320, H = 168, pl = 26, pr = 6, pt = 18, pb = 22, mx = Math.max(1, ...bars.map(b => b.y)) * 1.15;
  const n = bars.length, slot = (W - pl - pr) / n, bw = Math.min(28, slot * .62), Y = v => pt + (H - pt - pb) * (1 - v / mx);
  let g = '';
  for (let k = 1; k <= 2; k++) { const v = mx / 1.15 * k / 2, y = Y(v); g += `<line x1="${pl}" x2="${W - pr}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="gl"/><text x="${pl - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" class="ax">${o.int ? Math.round(v) : fmtNum(v)}</text>`; }
  const every = Math.ceil(n / 6);
  const rects = bars.map((b, i) => {
    const x = pl + slot * i + (slot - bw) / 2, y = Y(b.y), h = Math.max(b.y ? 2 : 0, H - pb - y);
    return `<rect x="${x.toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" class="bar${b.on ? ' on' : ''}"/>` +
      (n <= 12 && b.y ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - pb - h - 5).toFixed(1)}" text-anchor="middle" class="ax" style="fill:var(--text);font-weight:700">${b.y}</text>` : '') +
      ((i % every === 0 || i === n - 1) ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="ax">${b.label}</text>` : '');
  }).join('');
  const avg = o.avg > 0 ? `<line x1="${pl}" x2="${W - pr}" y1="${Y(o.avg).toFixed(1)}" y2="${Y(o.avg).toFixed(1)}" class="tr"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Gráfica semanal">${g}${rects}${avg}</svg>`;
}

/* =====================================================================
   SESIÓN DE ENTRENAMIENTO (la usa el cliente online y el entrenador en presencial)
   ===================================================================== */
const fmtTarget = t => [t.sets ? `<b>${esc(t.sets)} × ${esc(t.reps || '—')}</b>` : '', t.rir !== '' && t.rir != null ? `RIR ${esc(t.rir)}` : '', t.rest ? `desc. ${esc(t.rest)} s` : ''].filter(Boolean).join(' · ');
function lastFor(cid, name) {
  const n = String(name).toLowerCase();
  for (const s of sessionsOf(cid)) { const e = (s.exercises || []).find(x => x.name.toLowerCase() === n); if (e) return {date: s.date, sets: e.sets}; }
  return null;
}
function lastFeedback(cid, name) {
  const n = String(name).toLowerCase();
  for (const s of sessionsOf(cid)) { const f = (s.exFeedback || []).find(x => x.name.toLowerCase() === n && x.text); if (f) return {date: s.date, text: f.text}; }
  return null;
}
function suggestedDay(c) {
  const p = c.program; if (!p || !p.days || !p.days.length) return null;
  const last = sessionsOf(c.id).find(s => s.dayId);
  if (!last) return p.days[0].id;
  const i = p.days.findIndex(d => d.id === last.dayId);
  return p.days[(i + 1) % p.days.length].id;
}
function startSession(cid, dayId, by) {
  const c = getClient(cid); if (!c) return;
  if (ui.draft && ui.draft.cid !== cid) { toast('Termina o descarta primero la sesión en curso'); return; }
  if (!ui.draft) {
    const day = c.program && c.program.days ? c.program.days.find(d => d.id === dayId) : null;
    ui.draft = {id: uid(), cid, by, mode: by === 'coach' ? 'presencial' : 'online', dayId: day ? day.id : null, dayName: day ? day.name : 'Sesión libre', start: Date.now(), date: today(), note: '',
      exercises: (day ? day.exercises : []).map(e => newDraftEx(cid, e))};
  }
  ui.paused = false; ui.tab = by === 'coach' ? 'sesion' : 'hoy'; saveDraft(); render(true);
}
function newDraftEx(cid, e) {
  const prev = lastFor(cid, e.name), n = Math.min(10, Math.max(1, parseInt(e.sets, 10) || (prev ? prev.sets.length : 3)));
  return {planned: e.name, name: e.name, target: {sets: e.sets || '', reps: e.reps || '', rir: e.rir == null ? '' : e.rir, rest: e.rest || '', notes: e.notes || '', video: e.video || ''}, alts: (e.alts || []).slice(), showAlts: false, note: '', sets: Array.from({length: n}, () => ({w: '', r: '', rir: ''}))};
}
function liveDelta(st, p) {
  if (!p) return {c: 'eq', t: ''};
  const r = parseInt(st.r, 10);
  if (!(r > 0)) return {c: 'eq', t: 'Anterior: ' + fmtWR(p)};
  const d = setDelta({w: num(st.w) || 0, r}, p);
  return {c: d.c, t: (d.c === 'up' ? '▲ ' : d.c === 'down' ? '▼ ' : '= ') + d.t + ' vs anterior'};
}
function refreshLiveDelta(i, j) {
  const el = document.getElementById('sd-' + i + '-' + j); if (!el || !ui.draft) return;
  const ex = ui.draft.exercises[i]; if (!ex) return;
  const prev = lastFor(ui.draft.cid, ex.name), d = liveDelta(ex.sets[j], prev && prev.sets[j]);
  el.className = 'sd ' + d.c; el.textContent = d.t;
}
function sessionHTML() {
  const s = ui.draft, c = getClient(s.cid);
  let h = `<div class="top"><button class="ib" data-act="pause" aria-label="Salir sin cerrar la sesión">${ic('back')}</button>
    <div class="grow" style="text-align:center"><div class="t" style="font-size:16px">${esc(s.dayName)}${S.role === 'coach' ? ' · ' + esc(firstName(c ? c.name : '')) : ''}</div><div class="m">${s.mode === 'presencial' ? 'Presencial' : 'Online'} · <b id="tm">0:00</b></div></div>
    <button class="btn sm" data-act="finish">Terminar</button></div>`;
  if (!s.exercises.length) h += `<div class="card m">Añade los ejercicios que vas a hacer hoy.</div>`;
  s.exercises.forEach((ex, i) => {
    const prev = lastFor(s.cid, ex.name), fb = lastFeedback(s.cid, ex.name), t = ex.target || {};
    h += `<div class="card"><div class="ch"><div class="t" style="font-size:18px">${esc(ex.name)}</div><button class="xs" data-act="delEx" data-i="${i}" aria-label="Quitar ejercicio">×</button></div>`;
    if (ex.name !== ex.planned) h += `<div class="m" style="margin:-6px 0 6px">En lugar de ${esc(ex.planned)}</div>`;
    const tg = fmtTarget(t); if (tg) h += `<div class="target">Objetivo: ${tg}</div>`;
    if (t.notes) h += `<div class="note n">${esc(t.notes)}</div>`;
    const acts = [];
    if (validUrl(t.video)) acts.push(`<a class="btn ghost" href="${esc(t.video)}" target="_blank" rel="noopener">${ic('play', 's')}Ver video</a>`);
    if (ex.alts && ex.alts.length) acts.push(`<button class="btn ghost" data-act="toggleAlts" data-i="${i}">${ic('swap', 's')}Máquina ocupada</button>`);
    if (acts.length) h += `<div class="acts">${acts.join('')}</div>`;
    if (ex.showAlts) h += `<div class="m" style="margin:0 0 6px">Cámbialo por:</div><div class="chips" style="margin:0 0 12px">${[ex.planned, ...ex.alts].map(n => `<button class="${n === ex.name ? 'on' : ''}" data-act="pickAlt" data-i="${i}" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
    if (fb) h += `<div class="note"><b>Ricardo (${fmtDate(fb.date)}):</b> ${esc(fb.text)}</div>`;
    h += `<div class="prev">${prev ? 'Última vez (' + fmtDate(prev.date) + '): ' + prev.sets.map(fmtWR).join(' · ') : 'Primera vez con este ejercicio'}</div>`;
    h += `<div class="m" style="margin:0 0 6px 26px">kg · reps · RIR</div>`;
    ex.sets.forEach((st, j) => {
      const p = prev && prev.sets[j], d = liveDelta(st, p);
      h += `<div class="setcard"><div class="setrow"><span class="n">${j + 1}</span>
        <div class="stepper"><button class="stp" data-act="stepW" data-i="${i}" data-j="${j}" data-d="-1" aria-label="Menos peso">–</button><input class="input sv" id="w-${i}-${j}" inputmode="decimal" placeholder="${p && p.w > 0 ? fmtNum(p.w) : 'kg'}" value="${esc(st.w)}" data-in="w" data-i="${i}" data-j="${j}" aria-label="Peso serie ${j + 1}"><button class="stp" data-act="stepW" data-i="${i}" data-j="${j}" data-d="1" aria-label="Más peso">+</button></div>
        <div class="stepper"><button class="stp" data-act="stepR" data-i="${i}" data-j="${j}" data-d="-1" aria-label="Menos repeticiones">–</button><input class="input sv" id="r-${i}-${j}" inputmode="numeric" placeholder="${p ? p.r : 'reps'}" value="${esc(st.r)}" data-in="r" data-i="${i}" data-j="${j}" aria-label="Repeticiones serie ${j + 1}"><button class="stp" data-act="stepR" data-i="${i}" data-j="${j}" data-d="1" aria-label="Más repeticiones">+</button></div>
        <button class="xs" data-act="delSet" data-i="${i}" data-j="${j}" aria-label="Quitar serie">×</button></div>
        <span class="sd ${d.c}" id="sd-${i}-${j}">${esc(d.t)}</span>
        <div class="chips">${['0', '1', '2', '3', '4+'].map(v => `<button class="${String(st.rir) === v ? 'on' : ''}" data-act="rir" data-i="${i}" data-j="${j}" data-v="${v}">${v}</button>`).join('')}</div></div>`;
    });
    h += `<button class="btn line sm full" data-act="addSet" data-i="${i}">+ Serie</button>
      <textarea class="input" id="exn-${i}" rows="1" placeholder="Comentario para Ricardo (opcional)" data-in="exnote" data-i="${i}" style="margin-top:10px">${esc(ex.note)}</textarea></div>`;
  });
  const names = S.role === 'coach' ? S.library.map(e => e.name) : [...new Set(((c && c.program && c.program.days) || []).flatMap(d => d.exercises.flatMap(e => [e.name, ...(e.alts || [])])))];
  h += `<div class="card"><label style="margin:0">Añadir ejercicio</label><div class="row" style="margin-top:6px"><input id="newEx" class="input" list="exlist" placeholder="Busca o escribe uno" autocomplete="off"><button class="btn" data-act="addEx">Añadir</button></div>
    <datalist id="exlist">${names.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist></div>
    <div class="card"><label style="margin:0">¿Cómo te sentiste hoy?<textarea class="input" id="snote" rows="2" data-in="snote" placeholder="Energía, molestias, lo que quieras contarle a Ricardo…">${esc(s.note)}</textarea></label></div>
    <button class="btn big" data-act="finish">Guardar sesión</button><button class="lnk" data-act="discard">Descartar sesión</button>`;
  return h;
}
function draftExercises() {
  return ui.draft.exercises.map(ex => ({name: ex.name, planned: ex.planned, swapped: ex.name !== ex.planned,
    sets: ex.sets.map(x => ({w: num(x.w) || 0, r: parseInt(x.r, 10), rir: x.rir === '' || x.rir == null ? null : String(x.rir)})).filter(x => x.r > 0), note: (ex.note || '').trim()})).filter(e => e.sets.length);
}
function detectPRs(cid, exs) {
  const out = [];
  exs.forEach(e => {
    const prevBest = Math.max(0, ...sessionsOf(cid).flatMap(s => (s.exercises || []).filter(x => x.name === e.name).flatMap(x => x.sets.map(e1rmOf))));
    const now = Math.max(...e.sets.map(e1rmOf));
    if (prevBest > 0 && now > prevBest + 1e-9) out.push(e.name);
  });
  return out;
}
function openSummary() {
  const exs = draftExercises();
  if (!exs.length) { toast('Registra al menos una serie con repeticiones'); return; }
  const prs = detectPRs(ui.draft.cid, exs), sets = exs.reduce((a, e) => a + e.sets.length, 0), dur = Math.round((Date.now() - ui.draft.start) / 60000);
  openModal(`<h2>Resumen de la sesión</h2><div class="stats" style="margin:0 0 14px"><div><span class="num">${exs.length}</span><span class="m">Ejercicios</span></div><div><span class="num">${sets}</span><span class="m">Series</span></div><div><span class="num">${dur}</span><span class="m">Minutos</span></div></div>
    ${exs.map(e => `<div style="margin:0 0 8px"><b>${esc(e.name)}</b><div class="m">${e.sets.map(fmtWR).join(' · ')}</div></div>`).join('')}
    ${prs.length ? `<div class="note" style="margin-top:12px"><b>Nuevo máximo:</b> ${esc(prs.join(', '))}</div>` : ''}
    <div class="btns" style="margin-top:14px"><button class="btn ghost" data-act="closeModal">Seguir</button><button class="btn" data-act="saveSession">Guardar</button></div>`);
}
function saveSession() {
  const d = ui.draft, exs = draftExercises();
  if (!exs.length) return;
  const s = {id: d.id, date: d.date, createdAt: d.start, dur: Math.round((Date.now() - d.start) / 60000), dayId: d.dayId, dayName: d.dayName, by: d.by, mode: d.mode, exercises: exs, note: (d.note || '').trim(), coachSeen: d.by === 'coach', feedback: '', exFeedback: []};
  const prs = detectPRs(d.cid, exs);
  B.addSession(d.cid, s).catch(fail);
  if (S.role === 'client') B.patchClient(d.cid, {lastSessionAt: Date.now()}).catch(fail);
  const cid = d.cid; clearDraft(); closeModal();
  if (S.role === 'coach') { ui.tab = 'clientes'; ui.cid = cid; ui.sub = 'sesiones'; } else ui.tab = 'hoy';
  render(true);
  toast(prs.length ? '¡Nuevo máximo en ' + prs[0] + '!' : (S.role === 'client' ? 'Sesión guardada. Ricardo ya puede verla.' : 'Sesión presencial guardada'));
}

/* =====================================================================
   VISTA CLIENTE
   ===================================================================== */
function clientHTML() {
  const c = S.me;
  if (ui.tab === 'historial') return topBar('Historial') + historyHTML(c.id, false);
  if (ui.tab === 'progreso') return topBar('Progreso') + progHTML(c.id);
  if (ui.tab === 'chat') return topBar('Chat con <em>Ricardo</em>') + chatHTML(c.id);
  return clientHomeHTML(c);
}
function weekStrip(cid) {
  const mon = mondayOf(new Date()), done = new Set(sessionsOf(cid).map(s => s.date));
  let h = '<div class="days">';
  for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); const iso = isoOf(d);
    h += `<button class="${iso === ui.selDate ? 'on' : ''}" data-act="selDate" data-d="${iso}">${DOW[i]}<b>${d.getDate()}</b><i class="${done.has(iso) ? 'd' : ''}"></i></button>`; }
  return h + '</div>';
}
function clientHomeHTML(c) {
  const ss = sessionsOf(c.id), p = c.program, sel = ui.selDate, isToday = sel === today();
  const selDate = parseIso(sel), dayDone = ss.filter(s => s.date === sel);
  const presencial = c.type === 'hibrido' && (c.presencialDays || []).includes(dowIdx(selDate));
  let h = `<div class="top"><img class="logo" src="brand/logo-mark.png" alt="RA"><div class="grow"></div><button class="ib" data-act="nav" data-k="chat" aria-label="Chat">${ic('chat')}${unreadFor(c, 'client') ? '<span class="bdg">1</span>' : ''}</button><button class="ib" data-act="account" aria-label="Cuenta">${ic('user')}</button></div>`;
  h += `<div class="eyebrow">${esc(selDate.toLocaleDateString('es-PE', {weekday: 'long', day: 'numeric', month: 'long'}))}</div>`;
  h += isToday ? `<div class="hero">Hola, <em>${esc(firstName(c.name))}.</em></div>` : '';
  h += weekStrip(c.id);
  if (ui.draft) h += `<button class="card" data-act="goDraft" style="border-color:var(--accent)"><div class="ch" style="margin:0"><div class="t">${ic('dumbbell')}Sesión en curso</div><span class="tag r">Continuar</span></div></button>`;
  // tarjeta de entrenamiento
  h += `<div class="card"><div class="ch"><div class="t">${ic('dumbbell')}Entrenamiento</div>${presencial ? '<span class="tag y">Presencial</span>' : (p && p.days && p.days.length ? `<span class="tag">${esc(p.name || 'Tu programa')}</span>` : '<span class="tag">Sin plan</span>')}</div>`;
  if (dayDone.length) {
    h += dayDone.map(s => `<div class="row" style="margin:0 0 8px"><span style="color:var(--good)">${ic('check')}</span><div class="grow"><b>${esc(s.dayName || 'Sesión')}</b><div class="m">${s.exercises.length} ejercicios · ${s.exercises.reduce((a, e) => a + e.sets.length, 0)} series${s.mode === 'presencial' ? ' · con Ricardo' : ''}</div></div></div>`).join('');
  }
  if (!p || !p.days || !p.days.length) h += `<div class="m">Ricardo aún no te asignó una rutina. Te avisaremos aquí cuando esté lista.</div>`;
  else if (isToday && !dayDone.length || isToday && ui.dayPick) {
    if (presencial) h += `<div class="note n">Hoy entrenas con Ricardo en el gym; él registra la sesión. Si entrenas por tu cuenta, igual puedes hacerlo tú.</div>`;
    const pick = ui.dayPick || suggestedDay(c), day = p.days.find(d => d.id === pick) || p.days[0];
    h += `<div class="pills sm" style="margin:2px 0 10px">${p.days.map(d => `<button class="${d.id === day.id ? 'on' : ''}" data-act="dayPick" data-id="${esc(d.id)}">${esc(d.name)}</button>`).join('')}</div>`;
    if (day.notes) h += `<div class="m" style="margin:0 0 8px">${esc(day.notes)}</div>`;
    h += day.exercises.map((e, i) => `<div class="row" style="padding:8px 0;border-top:${i ? '1px solid var(--line)' : '0'}"><div class="grow"><b style="font-size:14.5px">${esc(e.name)}</b><div class="m">${fmtTarget(e)}${e.alts && e.alts.length ? ' · ' + e.alts.length + ' alternativa' + (e.alts.length > 1 ? 's' : '') : ''}</div></div>${validUrl(e.video) ? `<a class="ib" href="${esc(e.video)}" target="_blank" rel="noopener" aria-label="Ver video de ${esc(e.name)}">${ic('play', 's')}</a>` : ''}</div>`).join('');
    if (!ui.draft) h += `<button class="btn big" data-act="startDay" data-id="${esc(day.id)}" style="margin-top:12px">Empezar entrenamiento</button>`;
  } else if (isToday) h += `<button class="btn line sm" data-act="dayPick" data-id="${esc(suggestedDay(c))}">Entrenar otra vez hoy</button>`;
  else if (!dayDone.length) h += `<div class="m">${selDate > startOfToday() ? 'Día por venir.' : 'Sin entrenamiento registrado este día.'}</div>`;
  h += `</div>`;
  // tiles
  const wk = ss.filter(s => parseIso(s.date) >= mondayOf(new Date())).length, goal = p && p.days ? p.days.length : 0;
  const ks = S.checkins[c.id] || [], lastW = ks.find(k => k.weight != null), firstW = [...ks].reverse().find(k => k.weight != null);
  const fb = ss.find(s => s.feedback || (s.exFeedback || []).some(x => x.text));
  h += `<div class="tiles">
    <div class="tile"><div class="h">${ic('flame', 's')}Esta semana</div><span class="num">${wk}<small>${goal ? '/ ' + goal + ' sesiones' : 'sesiones'}</small></span><span class="m">Racha: ${streakWeeks(ss)} semana${streakWeeks(ss) === 1 ? '' : 's'}</span></div>
    <button class="tile" data-act="checkin"><div class="h">${ic('scale', 's')}Peso</div><span class="num">${lastW ? fmtNum(lastW.weight) + '<small>kg</small>' : '—'}</span><span class="m">${lastW && firstW && lastW !== firstW ? (lastW.weight - firstW.weight >= 0 ? '+' : '') + fmtNum(lastW.weight - firstW.weight) + ' kg desde el inicio' : 'Toca para registrar'}</span></button>
    <button class="tile" data-act="checkin"><div class="h">${ic('clip', 's')}Check-in</div><span class="m" style="margin-top:auto">${ks.length ? 'Último: ' + fmtDate(ks[0].date) : 'Cuéntale a Ricardo cómo vas'}</span><span class="tag r" style="align-self:flex-start">Registrar</span></button>
    <button class="tile" data-act="nav" data-k="chat"><div class="h">${ic('chat', 's')}Mensajes</div><span class="m" style="margin-top:auto">${unreadFor(c, 'client') ? '<b style="color:var(--text)">Tienes un mensaje nuevo</b>' : 'Escríbele a Ricardo'}</span></button></div>`;
  if (fb) {
    const parts = (fb.exFeedback || []).filter(x => x.text).map(x => `<div style="margin-top:6px"><b>${esc(x.name)}:</b> ${esc(x.text)}</div>`).join('');
    h += `<div class="card"><div class="ch"><div class="t">${ic('chat')}Comentario de Ricardo</div><span class="m">${fmtDate(fb.date)}</span></div>${fb.feedback ? `<div>${esc(fb.feedback)}</div>` : ''}${parts}</div>`;
  }
  return h;
}
function checkinModal() {
  openModal(`<h2>Check-in</h2><p class="m">Todo es opcional. Ricardo lo verá en tu ficha.</p>
    <div class="g2"><label>Peso (kg)<input id="ck_w" class="input" inputmode="decimal" placeholder="—"></label><label>Sueño (1 a 5)<input id="ck_s" class="input" inputmode="numeric" placeholder="—"></label></div>
    <div class="g2"><label>Energía (1 a 5)<input id="ck_e" class="input" inputmode="numeric" placeholder="—"></label><label>Estrés (1 a 5)<input id="ck_t" class="input" inputmode="numeric" placeholder="—"></label></div>
    <label>Nota<textarea id="ck_n" class="input" rows="2" placeholder="Molestias, cómo vas con la comida, lo que quieras contar"></textarea></label>
    <div class="btns"><button class="btn ghost" data-act="closeModal">Cancelar</button><button class="btn" data-act="saveCheckin">Enviar</button></div>`);
}
function saveCheckin() {
  const v = id => { const n = parseInt($(id).value, 10); return n >= 1 && n <= 5 ? n : null; };
  const k = {id: uid(), date: today(), createdAt: Date.now(), weight: num($('#ck_w').value), sleep: v('#ck_s'), energy: v('#ck_e'), stress: v('#ck_t'), note: $('#ck_n').value.trim()};
  if (k.weight == null && k.sleep == null && k.energy == null && k.stress == null && !k.note) { toast('Completa al menos un dato'); return; }
  B.addCheckin(S.me.id, k).catch(fail); closeModal(); toast('Check-in enviado');
}
function historyHTML(cid, coachView) {
  const ss = sessionsOf(cid);
  if (!ss.length) return empty('Sin sesiones todavía', coachView ? 'Aquí verás las sesiones del cliente.' : 'Cuando entrenes, tus sesiones quedarán aquí.');
  return ss.map(s => sessionCard(cid, s, coachView)).join('');
}
function sessionCard(cid, s, coachView) {
  const open = ui.openS === s.id, nSets = s.exercises.reduce((a, e) => a + e.sets.length, 0);
  const isNew = coachView && !s.coachSeen, hasFb = s.feedback || (s.exFeedback || []).some(x => x.text);
  let h = `<div class="card" style="${isNew ? 'border-color:var(--accent)' : ''}"><button class="row" style="width:100%;text-align:left" data-act="openS" data-id="${esc(s.id)}"><div class="grow"><div class="t" style="font-size:16px">${esc(fmtDateLong(s.date))} · ${esc(s.dayName || 'Sesión')}</div>
    <div class="m">${s.exercises.length} ejercicios · ${nSets} series${s.dur ? ' · ' + s.dur + ' min' : ''}</div></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">${isNew ? '<span class="tag r">Nueva</span>' : `<span class="tag ${s.mode === 'presencial' ? 'y' : ''}">${s.mode === 'presencial' ? 'Presencial' : 'Online'}</span>`}${!coachView && hasFb ? '<span class="tag g">Comentada</span>' : ''}</div></button>`;
  if (!open) return h + `</div>`;
  const fbd = ui.fb[s.id] || (ui.fb[s.id] = {g: s.feedback || '', ex: Object.fromEntries((s.exFeedback || []).map(x => [x.name, x.text]))});
  h += `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">`;
  s.exercises.forEach((e, i) => {
    h += `<div style="margin:0 0 12px"><b>${esc(e.name)}</b>${e.swapped ? `<span class="m"> · en lugar de ${esc(e.planned)}</span>` : ''}<div class="m">${e.sets.map(x => fmtWR(x) + (x.rir != null ? ' @' + x.rir : '')).join(' · ')}</div>${e.note ? `<div class="m" style="color:var(--text);margin-top:2px">“${esc(e.note)}”</div>` : ''}`;
    if (coachView) h += `<input class="input" id="fbx-${esc(s.id)}-${i}" data-in="fbx" data-sid="${esc(s.id)}" data-n="${esc(e.name)}" value="${esc(fbd.ex[e.name] || '')}" placeholder="Comentario para la próxima sesión" style="margin-top:6px;min-height:40px;font-size:14px">`;
    else { const f = (s.exFeedback || []).find(x => x.name === e.name && x.text); if (f) h += `<div class="note" style="margin:6px 0 0"><b>Ricardo:</b> ${esc(f.text)}</div>`; }
    h += `</div>`;
  });
  if (s.note) h += `<div class="note n"><b style="color:var(--text)">${coachView ? 'Nota del cliente' : 'Tu nota'}:</b> ${esc(s.note)}</div>`;
  if (coachView) {
    h += `<label style="margin:10px 0 8px">Comentario general<textarea class="input" id="fbg-${esc(s.id)}" data-in="fbg" data-sid="${esc(s.id)}" rows="2" placeholder="Buen trabajo, ajustes para la próxima…">${esc(fbd.g)}</textarea></label>
      <button class="btn full" data-act="saveFb" data-id="${esc(s.id)}">Guardar comentarios</button><button class="lnk" data-act="delSession" data-id="${esc(s.id)}">Eliminar sesión</button>`;
  } else if (s.feedback) h += `<div class="note"><b>Ricardo:</b> ${esc(s.feedback)}</div>`;
  return h + `</div></div>`;
}
function chatHTML(cid) {
  const ms = S.messages[cid];
  if (!ms) return `<div class="empty">Cargando mensajes…</div>`;
  const mine = S.role === 'coach' ? 'coach' : 'client';
  let h = '<div class="msgs">', lastDay = '';
  if (!ms.length) h += `<div class="empty">${S.role === 'coach' ? 'Aún no hay mensajes. Escribe el primero.' : 'Escríbele a Ricardo: dudas, cambios, cómo te sientes.'}</div>`;
  ms.forEach(m => { const d = isoOf(new Date(m.at)); if (d !== lastDay) { h += `<div class="msgday">${d === today() ? 'Hoy' : esc(fmtDateLong(d))}</div>`; lastDay = d; }
    h += `<div class="bub ${m.from === mine ? 'me' : 'th'}">${esc(m.text)}<small>${fmtTime(m.at)}</small></div>`; });
  return h + `</div><div class="composer"><div><textarea class="input" id="msgbox" data-in="msg" rows="1" placeholder="Escribe un mensaje">${esc(ui.msg)}</textarea><button class="btn" data-act="send" aria-label="Enviar" style="min-width:52px">${ic('send')}</button></div></div>`;
}
function sendMsg() {
  const cid = isChatOpen(), text = ui.msg.trim(); if (!cid || !text) return;
  const from = S.role === 'coach' ? 'coach' : 'client', at = Date.now();
  B.sendMessage(cid, {id: uid(), from, text, at}).catch(fail);
  const p = {lastMsgAt: at, lastMsgFrom: from}; p[from === 'coach' ? 'coachReadAt' : 'clientReadAt'] = at;
  B.patchClient(cid, p).catch(fail);
  ui.msg = ''; const box = $('#msgbox'); if (box) box.value = ''; render();
}

/* =====================================================================
   VISTA ENTRENADOR
   ===================================================================== */
function toReview() { return S.clients.filter(c => c.active !== false).flatMap(c => sessionsOf(c.id).filter(s => !s.coachSeen).map(s => ({c, s}))).sort((a, b) => b.s.createdAt - a.s.createdAt); }
function coachHTML() {
  if (ui.tab === 'clientes') return ui.cid && getClient(ui.cid) ? clientDetailHTML(getClient(ui.cid)) : clientsListHTML();
  if (ui.tab === 'ejercicios') return libraryHTML();
  if (ui.tab === 'mas') return moreHTML();
  return coachHomeHTML();
}
function typeTag(c) { return c.type === 'hibrido' ? `<span class="tag y">Presencial + online</span>` : `<span class="tag">100% online</span>`; }
function coachHomeHTML() {
  const act = activeClients(), mon = mondayOf(new Date());
  const wk = act.reduce((a, c) => a + sessionsOf(c.id).filter(s => parseIso(s.date) >= mon).length, 0);
  const rev = toReview(), unread = act.filter(c => unreadFor(c, 'coach'));
  const idle = act.filter(c => { const ss = sessionsOf(c.id); return !ss.length || daysSince(ss[0].date) >= 7; });
  const hoyIdx = dowIdx(new Date()), presToday = act.filter(c => c.type === 'hibrido' && (c.presencialDays || []).includes(hoyIdx));
  let h = `<div class="top"><img class="logo" src="brand/logo-mark.png" alt="RA"><div class="grow"></div><button class="ib" data-act="nav" data-k="clientes" aria-label="Clientes">${ic('users')}</button></div>
    <div class="eyebrow">${esc(new Date().toLocaleDateString('es-PE', {weekday: 'long', day: 'numeric', month: 'long'}))}</div><div class="hero">Hola, <em>Ricardo.</em></div>
    <div class="tiles">
      <button class="tile" data-act="nav" data-k="clientes"><div class="h">${ic('users', 's')}Clientes</div><span class="num">${act.length}</span><span class="m">${act.filter(c => c.type === 'hibrido').length} presencial + online · ${act.filter(c => c.type !== 'hibrido').length} online</span></button>
      <div class="tile"><div class="h">${ic('dumbbell', 's')}Esta semana</div><span class="num">${wk}</span><span class="m">sesiones registradas</span></div>
      <div class="tile"><div class="h">${ic('clip', 's')}Por revisar</div><span class="num" style="color:${rev.length ? 'var(--accent)' : 'inherit'}">${rev.length}</span><span class="m">sesiones online</span></div>
      <div class="tile"><div class="h">${ic('chat', 's')}Mensajes</div><span class="num" style="color:${unread.length ? 'var(--accent)' : 'inherit'}">${unread.length}</span><span class="m">chats sin leer</span></div></div>`;
  if (presToday.length) h += `<h2>Hoy en el gym</h2>` + presToday.map(c => `<div class="card row"><div class="av">${esc(initials(c.name))}</div><div class="grow"><div class="t">${esc(c.name)}</div><div class="m">${sessionsOf(c.id).some(s => s.date === today()) ? 'Sesión registrada ✓' : 'Sesión presencial'}</div></div>${ui.draft ? '' : `<button class="btn sm" data-act="startPres" data-id="${esc(c.id)}">Registrar</button>`}</div>`).join('');
  if (ui.draft) { const c = getClient(ui.draft.cid); h += `<button class="card" data-act="goDraft" style="border-color:var(--accent)"><div class="ch" style="margin:0"><div class="t">${ic('dumbbell')}Sesión en curso con ${esc(c ? firstName(c.name) : '')}</div><span class="tag r">Continuar</span></div></button>`; }
  h += `<h2>Por revisar</h2>`;
  h += rev.length ? rev.slice(0, 8).map(({c, s}) => `<button class="card row" data-act="reviewS" data-cid="${esc(c.id)}" data-id="${esc(s.id)}"><div class="av">${esc(initials(c.name))}</div><div class="grow"><div class="t">${esc(c.name)}</div><div class="m">${esc(s.dayName || 'Sesión')} · ${esc(fmtDateLong(s.date))}${s.exercises.some(e => e.swapped) ? ' · cambió ejercicios' : ''}${s.note ? ' · dejó nota' : ''}</div></div><span class="tag r">Revisar</span></button>`).join('') : `<div class="card m">Todo revisado. 👌</div>`;
  if (unread.length) h += `<h2>Mensajes nuevos</h2>` + unread.map(c => `<button class="card row" data-act="openChat" data-id="${esc(c.id)}"><div class="av">${esc(initials(c.name))}</div><div class="grow"><div class="t">${esc(c.name)}</div><div class="m">Te escribió ${esc(fmtTime(c.lastMsgAt))}</div></div>${ic('chat')}</button>`).join('');
  if (idle.length) h += `<h2>Sin entrenar hace 7+ días</h2>` + idle.map(c => { const ss = sessionsOf(c.id); return `<button class="card row" data-act="openClient" data-id="${esc(c.id)}"><div class="av">${esc(initials(c.name))}</div><div class="grow"><div class="t">${esc(c.name)}</div><div class="m">${ss.length ? 'Última sesión hace ' + daysSince(ss[0].date) + ' días' : 'Aún no registra sesiones'}</div></div></button>`; }).join('');
  return h;
}
function clientsListHTML() {
  const q = ui.q.trim().toLowerCase();
  const cs = S.clients.filter(c => !q || c.name.toLowerCase().includes(q)).sort((a, b) => ((a.active === false) - (b.active === false)) || a.name.localeCompare(b.name, 'es'));
  let h = topBar('Clientes') + `<input class="input" id="q" type="search" placeholder="Buscar cliente" value="${esc(ui.q)}" data-in="q" autocomplete="off" style="margin-bottom:12px">`;
  if (!S.clients.length) h += empty('Aún no tienes clientes', 'Toca «+ Cliente» para agregar el primero.');
  h += cs.map(c => { const ss = sessionsOf(c.id), rev = ss.filter(s => !s.coachSeen).length;
    return `<button class="card row" data-act="openClient" data-id="${esc(c.id)}" style="${c.active === false ? 'opacity:.5' : ''}"><div class="av">${esc(initials(c.name))}</div><div class="grow"><div class="t">${esc(c.name)}</div><div class="m">${c.active === false ? 'Inactivo' : (ss.length ? 'Última: ' + esc(fmtDate(ss[0].date)) : 'Sin sesiones')}${c.program && c.program.days && c.program.days.length ? '' : ' · sin rutina'}</div></div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">${typeTag(c)}${rev ? `<span class="tag r">${rev} por revisar</span>` : ''}${unreadFor(c, 'coach') ? '<span class="tag r">Mensaje</span>' : ''}</div></button>`; }).join('');
  return h + `<button class="fab" data-act="newClient">${ic('plus', 's')}Cliente</button>`;
}
function clientDetailHTML(c) {
  let h = topBar(esc(c.name), {back: 'closeClient', right: `<button class="btn ghost sm" data-act="editClient">Editar</button>`});
  h += `<div class="row" style="margin:0 0 10px;flex-wrap:wrap;gap:8px">${typeTag(c)}${c.type === 'hibrido' && (c.presencialDays || []).length ? `<span class="tag">Gym: ${c.presencialDays.map(i => DOW[i]).join(' ')}</span>` : ''}${c.goal ? `<span class="m">${esc(c.goal)}</span>` : ''}</div>`;
  if (ui.draft && ui.draft.cid === c.id) h += `<button class="btn big" data-act="goDraft">Continuar sesión presencial</button>`;
  else if (!ui.draft) h += `<button class="btn big line" data-act="startPres" data-id="${esc(c.id)}">${ic('dumbbell', 's')}Registrar sesión presencial</button>`;
  const rev = sessionsOf(c.id).filter(s => !s.coachSeen).length;
  const tabs = [['programa', 'Rutina'], ['sesiones', 'Sesiones' + (rev ? ' (' + rev + ')' : '')], ['progreso', 'Progreso'], ['checkins', 'Check-ins'], ['chat', 'Chat' + (unreadFor(c, 'coach') ? ' •' : '')]];
  h += `<div class="tabs">${tabs.map(([k, l]) => `<button class="${ui.sub === k ? 'on' : ''}" data-act="sub" data-t="${k}">${l}</button>`).join('')}</div>`;
  if (ui.sub === 'sesiones') h += historyHTML(c.id, true);
  else if (ui.sub === 'progreso') h += progHTML(c.id);
  else if (ui.sub === 'checkins') h += checkinsHTML(c.id);
  else if (ui.sub === 'chat') h += chatHTML(c.id);
  else h += programHTML(c);
  return h;
}
function checkinsHTML(cid) {
  const ks = S.checkins[cid] || [];
  if (!ks.length) return empty('Sin check-ins', 'El cliente los envía desde su inicio (peso, sueño, energía, estrés y una nota).');
  const pts = [...ks].reverse().filter(k => k.weight != null).map(k => ({d: k.date, y: k.weight}));
  let h = pts.length >= 2 ? `<div class="panel"><div class="m">Peso corporal</div><div class="kpi">${fmtNum(pts[pts.length - 1].y)}<small>kg</small></div>${lineChart(pts, {})}</div>` : '';
  h += ks.map(k => `<div class="card"><div class="ch" style="margin:0 0 4px"><div class="t" style="font-size:15px">${esc(fmtDateLong(k.date))}</div>${k.weight != null ? `<span class="tag">${fmtNum(k.weight)} kg</span>` : ''}</div>
    <div class="m">${[k.sleep != null ? 'Sueño ' + k.sleep + '/5' : '', k.energy != null ? 'Energía ' + k.energy + '/5' : '', k.stress != null ? 'Estrés ' + k.stress + '/5' : ''].filter(Boolean).join(' · ') || 'Sin escalas'}</div>${k.note ? `<div style="margin-top:6px">${esc(k.note)}</div>` : ''}</div>`).join('');
  return h;
}

/* ---------- constructor de rutina ---------- */
function blankDay(n) { return {id: uid(), name: 'Día ' + String.fromCharCode(65 + n), notes: '', exercises: []}; }
function blankEx(name) { const lib = S.library.find(e => e.name.toLowerCase() === String(name || '').toLowerCase()); return {id: uid(), name: name || '', sets: '3', reps: '8-10', rir: '2', rest: '90', notes: '', video: lib ? lib.video || '' : '', alts: lib ? (lib.alts || []).slice() : []}; }
function ensureProg(c) {
  if (ui.progCid !== c.id || (!ui.progDirty && JSON.stringify(ui.progBase) !== JSON.stringify(c.program || null))) {
    ui.progCid = c.id; ui.progBase = clone(c.program || null); ui.prog = clone(c.program) || {name: '', days: []}; ui.progDirty = false; ui.progDay = 0;
  }
  if (ui.progDay >= ui.prog.days.length) ui.progDay = Math.max(0, ui.prog.days.length - 1);
  return ui.prog;
}
function programHTML(c) {
  const p = ensureProg(c);
  let h = `<label>Nombre de la rutina<input class="input" id="pf-name" data-in="pname" value="${esc(p.name)}" placeholder="Ej.: Fuerza · Bloque 1"></label>`;
  if (!p.days.length) {
    h += `<div class="card"><div class="m" style="margin:0 0 12px">${esc(firstName(c.name))} aún no tiene rutina. Crea los días (Día A, Día B…) y añade ejercicios con sus alternativas por si la máquina está ocupada.</div>
      <button class="btn full" data-act="addDay">+ Crear primer día</button>${S.clients.some(x => x.id !== c.id && x.program && x.program.days && x.program.days.length) ? `<button class="btn line full" data-act="copyProg" style="margin-top:8px">Copiar rutina de otro cliente</button>` : ''}</div>`;
    return h + saveBar(c);
  }
  h += `<div class="row" style="gap:6px;margin:0 0 12px;flex-wrap:wrap"><div class="pills" style="margin:0">${p.days.map((d, i) => `<button class="${i === ui.progDay ? 'on' : ''}" data-act="progDay" data-i="${i}">${esc(d.name || 'Día')}</button>`).join('')}</div><button class="btn ghost sm" data-act="addDay">+ Día</button></div>`;
  const di = ui.progDay, d = p.days[di];
  h += `<div class="card"><div class="g2"><label>Nombre del día<input class="input" id="pf-${di}-dn" data-in="pd" data-d="${di}" data-k="name" value="${esc(d.name)}"></label><label>Nota del día<input class="input" id="pf-${di}-dno" data-in="pd" data-d="${di}" data-k="notes" value="${esc(d.notes)}" placeholder="Opcional"></label></div>`;
  d.exercises.forEach((e, ei) => {
    const pre = `pf-${di}-${ei}-`;
    h += `<div class="exed"><div class="eh"><b>${ei + 1}</b><input class="input" id="${pre}name" data-in="pe" data-ch="exname" data-d="${di}" data-e="${ei}" data-k="name" list="libnames" value="${esc(e.name)}" placeholder="Ejercicio" style="font-weight:700">
        <button class="xs" data-act="exUp" data-e="${ei}" aria-label="Subir">↑</button><button class="xs" data-act="exDown" data-e="${ei}" aria-label="Bajar">↓</button><button class="xs" data-act="exDel" data-e="${ei}" aria-label="Quitar">×</button></div>
      <div class="g4">${[['sets', 'Series', 'numeric'], ['reps', 'Reps', 'text'], ['rir', 'RIR', 'text'], ['rest', 'Desc. (s)', 'numeric']].map(([k, l, im]) => `<label>${l}<input class="input" id="${pre}${k}" data-in="pe" data-d="${di}" data-e="${ei}" data-k="${k}" inputmode="${im}" value="${esc(e[k])}"></label>`).join('')}</div>
      <label style="margin-top:10px">Video (enlace de YouTube, Instagram, Drive…)<input class="input" id="${pre}video" data-in="pe" data-d="${di}" data-e="${ei}" data-k="video" value="${esc(e.video)}" placeholder="https://"></label>
      <label>Indicaciones<input class="input" id="${pre}notes" data-in="pe" data-d="${di}" data-e="${ei}" data-k="notes" value="${esc(e.notes)}" placeholder="Tempo, técnica, agarre…"></label>
      <div class="m" style="font-weight:600;margin:0 0 6px">Si la máquina está ocupada, puede hacer:</div>
      <div class="chips" style="margin:0 0 8px">${(e.alts || []).map((a, ai) => `<span class="chip alt">${esc(a)}<button class="x" data-act="altDel" data-e="${ei}" data-a="${ai}" aria-label="Quitar ${esc(a)}">×</button></span>`).join('') || '<span class="m">Sin alternativas</span>'}</div>
      <div class="row" style="gap:8px"><input class="input" id="${pre}alt" list="libnames" placeholder="Añadir alternativa" style="min-height:40px;font-size:15px"><button class="btn ghost sm" data-act="altAdd" data-e="${ei}">Añadir</button></div></div>`;
  });
  h += `<button class="btn ghost full" data-act="exAdd">+ Ejercicio</button>
    <div class="row" style="margin-top:10px;gap:8px"><button class="btn line sm grow" data-act="dayDup">Duplicar día</button><button class="btn line sm grow" data-act="dayDel" style="color:var(--danger)">Eliminar día</button></div></div>
    <datalist id="libnames">${S.library.map(e => `<option value="${esc(e.name)}"></option>`).join('')}</datalist>`;
  return h + `<div style="height:70px"></div>` + saveBar(c);
}
function saveBar(c) {
  return `<div class="savebar"><div><span class="m" id="dirtyMsg">${ui.progDirty ? 'Cambios sin enviar' : (c.program && c.program.updatedAt ? 'Enviada ' + esc(fmtDateLong(isoOf(new Date(c.program.updatedAt)))) : 'Aún no enviada')}</span><button class="btn" id="saveProgBtn" data-act="saveProg" ${ui.progDirty ? '' : 'disabled'}>Guardar y enviar</button></div></div>`;
}
function markDirty() { ui.progDirty = true; const m = $('#dirtyMsg'), b = $('#saveProgBtn'); if (m) m.textContent = 'Cambios sin enviar'; if (b) b.disabled = false; }
function saveProgram() {
  const c = getClient(ui.cid); if (!c) return;
  const p = clone(ui.prog);
  p.name = (p.name || '').trim();
  p.days = p.days.map(d => Object.assign(d, {name: (d.name || '').trim() || 'Día', notes: (d.notes || '').trim(), exercises: d.exercises.filter(e => (e.name || '').trim()).map(e => Object.assign(e, {name: e.name.trim(), video: (e.video || '').trim(), notes: (e.notes || '').trim(), alts: (e.alts || []).filter(Boolean)}))}));
  p.updatedAt = Date.now();
  B.patchClient(c.id, {program: p}).catch(fail);
  // la biblioteca aprende los ejercicios nuevos, sus videos y alternativas
  const lib = clone(S.library); let changed = false;
  p.days.forEach(d => d.exercises.forEach(e => {
    let it = lib.find(x => x.name.toLowerCase() === e.name.toLowerCase());
    if (!it) { lib.push({name: e.name, video: e.video, alts: e.alts.slice()}); changed = true; return; }
    if (!it.video && e.video) { it.video = e.video; changed = true; }
    e.alts.forEach(a => { if (!(it.alts || []).some(x => x.toLowerCase() === a.toLowerCase())) { it.alts = (it.alts || []).concat(a); changed = true; } });
  }));
  if (changed) B.saveLibrary(lib).catch(fail);
  ui.progDirty = false; ui.progBase = clone(p); ui.prog = p; render();
  toast('Rutina enviada a ' + firstName(c.name));
}
function guardProg(fn) {
  if (!ui.progDirty) { fn(); return; }
  confirmCb = () => { ui.progDirty = false; ui.progCid = null; fn(); };
  openModal(`<p>Tienes cambios en la rutina que aún no enviaste.</p><div class="btns"><button class="btn ghost" data-act="confirmYes">Descartar</button><button class="btn" data-act="saveProgThen">Guardar y enviar</button></div>`);
  ui.afterSave = fn;
}

/* ---------- biblioteca de ejercicios ---------- */
function libraryHTML() {
  const q = ui.libq.trim().toLowerCase(), items = S.library.filter(e => !q || e.name.toLowerCase().includes(q));
  let h = topBar('Ejercicios') + `<p class="m" style="margin:0 2px 10px">Tu biblioteca: cada ejercicio con su video y sus alternativas. Al armar rutinas se completan solos.</p>
    <input class="input" id="libq" type="search" placeholder="Buscar ejercicio" value="${esc(ui.libq)}" data-in="libq" style="margin-bottom:12px">`;
  if (!S.library.length) h += empty('Biblioteca vacía', 'Se llena sola cuando guardas rutinas, o toca «+ Ejercicio».');
  h += items.map((e, i) => `<button class="card" data-act="libEdit" data-n="${esc(e.name)}"><div class="ch" style="margin:0 0 4px"><div class="t" style="font-size:15.5px">${esc(e.name)}</div>${validUrl(e.video) ? `<span class="tag g">${ic('play', 's')}Video</span>` : '<span class="tag">Sin video</span>'}</div><div class="m">${(e.alts || []).length ? 'Alternativas: ' + esc(e.alts.join(', ')) : 'Sin alternativas'}</div></button>`).join('');
  return h + `<button class="fab" data-act="libEdit" data-n="">${ic('plus', 's')}Ejercicio</button>`;
}
function libForm(name) {
  const e = S.library.find(x => x.name === name) || {name: '', video: '', alts: []};
  ui.libEditing = name || null;
  openModal(`<h2>${name ? 'Editar ejercicio' : 'Nuevo ejercicio'}</h2>
    <label>Nombre<input id="lf_n" class="input" value="${esc(e.name)}"></label>
    <label>Video (enlace)<input id="lf_v" class="input" value="${esc(e.video || '')}" placeholder="https://"></label>
    <label>Alternativas (separadas por coma)<textarea id="lf_a" class="input" rows="2" placeholder="Prensa de pierna, Sentadilla hack">${esc((e.alts || []).join(', '))}</textarea></label>
    <div class="btns"><button class="btn ghost" data-act="closeModal">Cancelar</button><button class="btn" data-act="libSave">Guardar</button></div>
    ${name ? '<button class="lnk" data-act="libDel">Eliminar de la biblioteca</button>' : ''}`);
}
function libSave() {
  const n = $('#lf_n').value.trim(); if (!n) { toast('Escribe un nombre'); return; }
  const it = {name: n, video: $('#lf_v').value.trim(), alts: $('#lf_a').value.split(',').map(x => x.trim()).filter(Boolean)};
  const lib = S.library.filter(x => x.name !== ui.libEditing && x.name.toLowerCase() !== n.toLowerCase()); lib.push(it);
  B.saveLibrary(lib).catch(fail); closeModal(); toast('Ejercicio guardado');
}

/* ---------- formulario de cliente ---------- */
function clientForm(id) {
  const c = id ? getClient(id) : {name: '', email: '', type: 'online', presencialDays: [], goal: '', active: true};
  ui.cf = {type: c.type || 'online', days: (c.presencialDays || []).slice(), active: c.active !== false, id: id || null};
  openModal(clientFormHTML(c));
}
function clientFormHTML(c) {
  const f = ui.cf;
  return `<h2>${f.id ? 'Editar cliente' : 'Nuevo cliente'}</h2>
    <label>Nombre<input id="cf_n" class="input" value="${esc(c.name)}"></label>
    <label>Correo de Google del cliente<input id="cf_e" class="input" type="email" inputmode="email" autocomplete="off" value="${esc(c.email)}" placeholder="cliente@gmail.com"></label>
    <div class="m" style="margin:-6px 0 12px">Con este correo entra a la app. Debe ser el mismo de su cuenta de Google.</div>
    <label style="margin-bottom:6px">Modalidad</label>
    <div class="pills" id="cf_type"><button class="${f.type === 'hibrido' ? 'on' : ''}" data-act="cfType" data-v="hibrido">Presencial + online</button><button class="${f.type !== 'hibrido' ? 'on' : ''}" data-act="cfType" data-v="online">100% online</button></div>
    <div id="cf_days" style="${f.type === 'hibrido' ? '' : 'display:none'}"><label style="margin-bottom:6px">Días que entrena contigo en el gym</label><div class="chips" style="margin:0 0 12px">${DOW.map((d, i) => `<button class="${f.days.includes(i) ? 'on' : ''}" data-act="cfDay" data-i="${i}">${d}</button>`).join('')}</div></div>
    <label>Objetivo<input id="cf_g" class="input" value="${esc(c.goal || '')}" placeholder="Ej.: ganar fuerza, bajar grasa…"></label>
    ${f.id ? `<div class="pills"><button class="${f.active ? 'on' : ''}" data-act="cfActive" data-v="1">Activo</button><button class="${f.active ? '' : 'on'}" data-act="cfActive" data-v="0">Inactivo</button></div>` : ''}
    <div class="btns"><button class="btn ghost" data-act="closeModal">Cancelar</button><button class="btn" data-act="saveClient">Guardar</button></div>`;
}
function refreshClientForm() {
  const keep = {name: $('#cf_n').value, email: $('#cf_e').value, goal: $('#cf_g').value};
  $('#modal .sheet').innerHTML = clientFormHTML(Object.assign({type: ui.cf.type, presencialDays: ui.cf.days}, keep));
}
async function saveClientForm() {
  const f = ui.cf, name = $('#cf_n').value.trim(), email = $('#cf_e').value.trim().toLowerCase();
  if (!name) { toast('Escribe el nombre'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Revisa el correo'); return; }
  if (email === COACH_EMAIL) { toast('Ese es tu correo de entrenador'); return; }
  if (S.clients.some(c => c.email === email && c.id !== f.id)) { toast('Ya hay un cliente con ese correo'); return; }
  const data = {name, email, type: f.type, presencialDays: f.type === 'hibrido' ? f.days.slice().sort() : [], goal: $('#cf_g').value.trim(), active: f.active};
  if (f.id) data.id = f.id; else data.createdAt = Date.now();
  closeModal();
  try {
    const id = await B.saveClient(data);
    if (!f.id) { ui.cid = id; ui.sub = 'programa'; ui.tab = 'clientes'; watchClientData(id, false); }
    render(true); toast(f.id ? 'Cliente actualizado' : 'Cliente agregado. Ya puede entrar con su Google.');
  } catch (e) { fail(e); }
}

/* ---------- Más ---------- */
function moreHTML() {
  let h = topBar('Más');
  h += `<div class="card row"><div class="av">${esc(initials(S.user.name || 'R A'))}</div><div class="grow"><div class="t">${esc(S.user.name || 'Ricardo')}</div><div class="m">${esc(S.user.email)} · entrenador</div></div></div>`;
  h += `<button class="card row" data-act="signOut">${ic('logout')}<div class="grow"><div class="t" style="font-size:15.5px">Cerrar sesión</div></div></button>`;
  if (DEMO) h += `<div class="card"><div class="t" style="font-size:15.5px">Modo demo</div><div class="m" style="margin:4px 0 10px">Los datos son de ejemplo y viven solo en este navegador. Para usarla de verdad hay que conectar tu proyecto de Firebase.</div><button class="btn line full" data-act="demoReset">Reiniciar datos de ejemplo</button></div>`;
  h += `<div class="card"><div class="t" style="font-size:15.5px">Instalar en tu teléfono</div><div class="m" style="margin-top:4px">Ábrela en Chrome y toca «Agregar a la pantalla principal». Tus clientes pueden hacer lo mismo.</div></div>`;
  h += `<div class="m" style="text-align:center;margin-top:14px">RA Coach · versión ${APP_VERSION}${DEMO ? ' · demo' : ''}</div>`;
  return h;
}
function accountModal() {
  openModal(`<h2>Tu cuenta</h2><p class="m">${esc(S.user.email)}</p><button class="btn line full" data-act="signOut">Cerrar sesión</button>${DEMO ? '<button class="btn ghost full" data-act="demoReset" style="margin-top:8px">Reiniciar datos de ejemplo</button>' : ''}<button class="btn ghost full" data-act="closeModal" style="margin-top:8px">Cerrar</button>`);
}

/* =====================================================================
   EVENTOS
   ===================================================================== */
function navTo(k) {
  const go = () => { ui.tab = k; if (k !== 'clientes') ui.cid = null; ui.openS = null; if (k === 'hoy') ui.selDate = today(); render(true); };
  if (S.role === 'coach') guardProg(go); else go();
}
function act(a, ds, t, e) {
  const d = ui.draft;
  switch (a) {
    case 'ovClose': if (e.target === t) closeModal(); break;
    case 'closeModal': closeModal(); break;
    case 'confirmYes': { const cb = confirmCb; confirmCb = null; closeModal(); if (cb) cb(); break; }
    case 'demoIn': B.signIn(ds.as); break;
    case 'signIn': B.signIn(); break;
    case 'signOut': closeModal(); confirmDlg('¿Cerrar sesión en este teléfono?', 'Cerrar sesión', () => B.signOut()); break;
    case 'demoReset': confirmDlg('Se borran los datos de ejemplo y vuelven a crearse desde cero.', 'Reiniciar', () => B.reset()); break;
    case 'account': accountModal(); break;
    case 'nav': navTo(ds.k); break;
    case 'selDate': ui.selDate = ds.d; ui.dayPick = null; render(); break;
    case 'dayPick': ui.dayPick = ds.id; render(); break;
    case 'startDay': startSession(S.me.id, ds.id, 'client'); break;
    case 'goDraft': ui.paused = false; ui.tab = S.role === 'coach' ? 'sesion' : 'hoy'; render(true); break;
    case 'checkin': checkinModal(); break;
    case 'saveCheckin': saveCheckin(); break;
    // sesión
    case 'pause': ui.paused = true; if (S.role === 'coach') { ui.tab = 'clientes'; ui.cid = d.cid; } else ui.tab = 'hoy'; render(true); toast('La sesión sigue abierta. Vuelve cuando quieras.'); break;
    case 'toggleAlts': d.exercises[+ds.i].showAlts = !d.exercises[+ds.i].showAlts; saveDraft(); render(); break;
    case 'pickAlt': { const ex = d.exercises[+ds.i]; ex.name = ds.n; ex.showAlts = false; saveDraft(); render(); break; }
    case 'addSet': { const ex = d.exercises[+ds.i], l = ex.sets[ex.sets.length - 1] || {}; ex.sets.push({w: l.w || '', r: l.r || '', rir: l.rir || ''}); saveDraft(); render(); break; }
    case 'delSet': d.exercises[+ds.i].sets.splice(+ds.j, 1); saveDraft(); render(); break;
    case 'delEx': d.exercises.splice(+ds.i, 1); saveDraft(); render(); break;
    case 'stepW': { const st = d.exercises[+ds.i].sets[+ds.j]; st.w = String(Math.max(0, Math.round(((num(st.w) || 0) + (+ds.d) * 2.5) * 100) / 100)); saveDraft(); render(); break; }
    case 'stepR': { const st = d.exercises[+ds.i].sets[+ds.j]; st.r = String(Math.max(0, (parseInt(st.r, 10) || 0) + (+ds.d))); saveDraft(); render(); break; }
    case 'rir': { const st = d.exercises[+ds.i].sets[+ds.j]; st.rir = String(st.rir) === ds.v ? '' : ds.v; saveDraft(); render(); break; }
    case 'addEx': { const n = $('#newEx').value.trim(); if (!n) break; if (d.exercises.some(x => x.name.toLowerCase() === n.toLowerCase())) { toast('Ya está en la sesión'); break; } const lib = S.library.find(x => x.name.toLowerCase() === n.toLowerCase()); d.exercises.push(newDraftEx(d.cid, {name: lib ? lib.name : n, video: lib ? lib.video : '', alts: lib ? lib.alts : []})); saveDraft(); render(); break; }
    case 'finish': openSummary(); break;
    case 'saveSession': saveSession(); break;
    case 'discard': confirmDlg('Se perderán los datos de esta sesión.', 'Descartar', () => { const cid = d.cid; clearDraft(); if (S.role === 'coach') { ui.tab = 'clientes'; ui.cid = cid; } else ui.tab = 'hoy'; render(true); }); break;
    // progreso
    case 'pv': ui.pv = ds.v; render(); break;
    case 'pr': ui.pr = ds.r; render(); break;
    case 'metric': ui.metric = ds.m; render(); break;
    case 'progEx': ui.exSel = ds.n; ui.pv = 'e1rm'; render(); break;
    // chat
    case 'send': sendMsg(); break;
    // entrenador
    case 'openClient': guardProg(() => { ui.tab = 'clientes'; ui.cid = ds.id; ui.sub = 'programa'; ui.openS = null; render(true); }); break;
    case 'closeClient': guardProg(() => { ui.cid = null; render(true); }); break;
    case 'openChat': ui.tab = 'clientes'; ui.cid = ds.id; ui.sub = 'chat'; watchMessages(ds.id); render(true); break;
    case 'reviewS': ui.tab = 'clientes'; ui.cid = ds.cid; ui.sub = 'sesiones'; openSession(ds.cid, ds.id); render(true); break;
    case 'sub': guardProg(() => { ui.sub = ds.t; ui.openS = null; if (ds.t === 'chat') watchMessages(ui.cid); render(true); }); break;
    case 'openS': if (ui.openS === ds.id) ui.openS = null; else openSession(S.role === 'coach' ? ui.cid : S.me.id, ds.id); render(); break;
    case 'saveFb': { const cid = ui.cid, f = ui.fb[ds.id] || {g: '', ex: {}}; B.updateSession(cid, ds.id, {feedback: (f.g || '').trim(), exFeedback: Object.entries(f.ex).filter(([, v]) => v && v.trim()).map(([name, text]) => ({name, text: text.trim()})), coachSeen: true}).catch(fail); ui.openS = null; delete ui.fb[ds.id]; render(); toast('Comentarios enviados'); break; }
    case 'delSession': confirmDlg('¿Eliminar esta sesión? No se puede deshacer.', 'Eliminar', () => { B.deleteSession(ui.cid, ds.id).catch(fail); ui.openS = null; }); break;
    case 'startPres': startSession(ds.id, suggestedDay(getClient(ds.id)), 'coach'); break;
    case 'newClient': clientForm(null); break;
    case 'editClient': clientForm(ui.cid); break;
    case 'cfType': ui.cf.type = ds.v; refreshClientForm(); break;
    case 'cfDay': { const i = +ds.i, a2 = ui.cf.days; const k = a2.indexOf(i); if (k >= 0) a2.splice(k, 1); else a2.push(i); refreshClientForm(); break; }
    case 'cfActive': ui.cf.active = ds.v === '1'; refreshClientForm(); break;
    case 'saveClient': saveClientForm(); break;
    // rutina
    case 'progDay': ui.progDay = +ds.i; render(); break;
    case 'addDay': ui.prog.days.push(blankDay(ui.prog.days.length)); ui.progDay = ui.prog.days.length - 1; markDirty(); render(); break;
    case 'dayDup': { const dd = clone(ui.prog.days[ui.progDay]); dd.id = uid(); dd.name = (dd.name || 'Día') + ' (copia)'; dd.exercises.forEach(x => { x.id = uid(); }); ui.prog.days.splice(ui.progDay + 1, 0, dd); ui.progDay++; markDirty(); render(); break; }
    case 'dayDel': confirmDlg('¿Eliminar «' + (ui.prog.days[ui.progDay].name || 'este día') + '» de la rutina?', 'Eliminar', () => { ui.prog.days.splice(ui.progDay, 1); ui.progDay = Math.max(0, ui.progDay - 1); markDirty(); render(); }); break;
    case 'exAdd': ui.prog.days[ui.progDay].exercises.push(blankEx('')); markDirty(); render(); setTimeout(() => { const n = document.getElementById(`pf-${ui.progDay}-${ui.prog.days[ui.progDay].exercises.length - 1}-name`); if (n) n.focus(); }, 60); break;
    case 'exDel': ui.prog.days[ui.progDay].exercises.splice(+ds.e, 1); markDirty(); render(); break;
    case 'exUp': case 'exDown': { const L = ui.prog.days[ui.progDay].exercises, i = +ds.e, j = a === 'exUp' ? i - 1 : i + 1; if (j < 0 || j >= L.length) break; [L[i], L[j]] = [L[j], L[i]]; markDirty(); render(); break; }
    case 'altAdd': { const inp = document.getElementById(`pf-${ui.progDay}-${ds.e}-alt`), v = inp ? inp.value.trim() : ''; if (!v) break; const ex = ui.prog.days[ui.progDay].exercises[+ds.e]; ex.alts = (ex.alts || []); if (!ex.alts.some(x => x.toLowerCase() === v.toLowerCase())) ex.alts.push(v); inp.value = ''; markDirty(); render(); break; }
    case 'altDel': ui.prog.days[ui.progDay].exercises[+ds.e].alts.splice(+ds.a, 1); markDirty(); render(); break;
    case 'saveProg': saveProgram(); break;
    case 'saveProgThen': { closeModal(); saveProgram(); const fn = ui.afterSave; ui.afterSave = null; if (fn) fn(); break; }
    case 'copyProg': openModal(`<h2>Copiar rutina de…</h2>${S.clients.filter(x => x.id !== ui.cid && x.program && x.program.days && x.program.days.length).map(x => `<button class="card row" data-act="copyFrom" data-id="${esc(x.id)}"><div class="grow"><div class="t" style="font-size:15.5px">${esc(x.name)}</div><div class="m">${esc(x.program.name || 'Rutina')} · ${x.program.days.length} días</div></div></button>`).join('')}<button class="btn ghost full" data-act="closeModal">Cancelar</button>`); break;
    case 'copyFrom': { const src = getClient(ds.id); ui.prog = clone(src.program); delete ui.prog.updatedAt; ui.prog.days.forEach(x => { x.id = uid(); }); ui.progDay = 0; closeModal(); markDirty(); render(); toast('Rutina copiada. Ajústala y envíala.'); break; }
    // biblioteca
    case 'libEdit': libForm(ds.n); break;
    case 'libSave': libSave(); break;
    case 'libDel': confirmDlg('¿Quitar «' + ui.libEditing + '» de la biblioteca? Las rutinas ya enviadas no cambian.', 'Quitar', () => { B.saveLibrary(S.library.filter(x => x.name !== ui.libEditing)).catch(fail); }); break;
  }
}
function openSession(cid, sid) {
  ui.openS = sid;
  if (S.role === 'coach') { const s = sessionsOf(cid).find(x => x.id === sid); if (s && !s.coachSeen) B.updateSession(cid, sid, {coachSeen: true}).catch(fail); }
}
function onInput(k, ds, v, el) {
  const d = ui.draft;
  if (k === 'w' || k === 'r') { if (d) { d.exercises[+ds.i].sets[+ds.j][k] = v; saveDraft(); refreshLiveDelta(+ds.i, +ds.j); } return; }
  if (k === 'exnote') { if (d) { d.exercises[+ds.i].note = v; saveDraft(); } return; }
  if (k === 'snote') { if (d) { d.note = v; saveDraft(); } return; }
  if (k === 'msg') { ui.msg = v; el.style.height = 'auto'; el.style.height = Math.min(120, el.scrollHeight) + 'px'; return; }
  if (k === 'q') { ui.q = v; render(); return; }
  if (k === 'libq') { ui.libq = v; render(); return; }
  if (k === 'exsel') { ui.exSel = v; render(); return; }
  if (k === 'fbx') { (ui.fb[ds.sid] = ui.fb[ds.sid] || {g: '', ex: {}}).ex[ds.n] = v; return; }
  if (k === 'fbg') { (ui.fb[ds.sid] = ui.fb[ds.sid] || {g: '', ex: {}}).g = v; return; }
  if (k === 'pname') { ui.prog.name = v; markDirty(); return; }
  if (k === 'pd') { ui.prog.days[+ds.d][ds.k] = v; markDirty(); return; }
  if (k === 'pe') { ui.prog.days[+ds.d].exercises[+ds.e][ds.k] = v; markDirty(); return; }
}
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (t) act(t.dataset.act, t.dataset, t, e); });
document.addEventListener('input', e => { const t = e.target.closest('[data-in]'); if (t) onInput(t.dataset.in, t.dataset, t.value, t); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.ch === 'exname') {
    // al elegir un ejercicio de la biblioteca, se completan su video y alternativas
    const ex = ui.prog.days[+t.dataset.d].exercises[+t.dataset.e], lib = S.library.find(x => x.name.toLowerCase() === t.value.trim().toLowerCase());
    if (lib) { if (!ex.video) ex.video = lib.video || ''; if (!ex.alts || !ex.alts.length) ex.alts = (lib.alts || []).slice(); render(); }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'msgbox') { e.preventDefault(); sendMsg(); }
  if (e.key === 'Enter' && e.target.id && /^pf-\d+-\d+-alt$/.test(e.target.id)) { e.preventDefault(); const m = e.target.id.split('-'); act('altAdd', {e: m[2]}, e.target, e); }
  if (e.key === 'Enter' && e.target.id === 'newEx') { e.preventDefault(); act('addEx', {}, e.target, e); }
});
window.addEventListener('beforeunload', e => { if (ui.progDirty) { e.preventDefault(); e.returnValue = ''; } });

/* =====================================================================
   DATOS DE EJEMPLO (solo modo demo)
   ===================================================================== */
function demoData() {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q + ' técnica');
  const library = [
    ['Sentadilla', ['Sentadilla hack', 'Prensa de pierna', 'Sentadilla goblet']], ['Press banca con barra', ['Press banca con mancuernas', 'Press en máquina de pecho']],
    ['Peso muerto rumano', ['Peso muerto rumano con mancuernas', 'Curl femoral tumbado']], ['Jalón al pecho', ['Dominadas asistidas', 'Remo en polea alta']],
    ['Remo en polea baja', ['Remo con mancuerna', 'Remo en máquina']], ['Hip thrust', ['Hip thrust en máquina', 'Puente de glúteo con mancuerna']],
    ['Press militar con mancuernas', ['Press de hombro en máquina']], ['Elevaciones laterales', ['Elevaciones laterales en polea']], ['Curl femoral tumbado', ['Curl femoral sentado']],
    ['Extensión de cuádriceps', ['Zancadas']], ['Prensa de pierna', ['Sentadilla hack']], ['Dominadas', ['Jalón al pecho']], ['Press inclinado con mancuernas', ['Press inclinado en máquina']]
  ].map(([name, alts]) => ({name, video: yt(name), alts}));
  const L = n => library.find(x => x.name === n);
  const ex = (n, sets, reps, rir, rest, notes) => ({id: uid(), name: n, sets: String(sets), reps, rir: String(rir), rest: String(rest), notes: notes || '', video: L(n) ? L(n).video : '', alts: L(n) ? L(n).alts.slice() : []});
  const now = Date.now(), day = 864e5;
  const clients = {
    ana: {name: 'Ana Torres', email: 'ana.torres@ejemplo.com', type: 'hibrido', presencialDays: [0, 2], goal: 'Ganar fuerza y masa muscular', active: true, createdAt: now - 80 * day,
      program: {name: 'Fuerza · Bloque 1', updatedAt: now - 20 * day, days: [
        {id: 'a1', name: 'Día A · Pierna', notes: 'Calienta 10 min en bici', exercises: [ex('Sentadilla', 3, '5-6', 2, 150, 'Baja hasta paralelo, pausa 1 s abajo'), ex('Peso muerto rumano', 3, '8-10', 2, 120), ex('Hip thrust', 3, '10-12', 1, 90), ex('Curl femoral tumbado', 3, '10-12', 1, 75)]},
        {id: 'a2', name: 'Día B · Torso', notes: '', exercises: [ex('Press banca con barra', 3, '6-8', 2, 120), ex('Jalón al pecho', 3, '8-10', 2, 90), ex('Press militar con mancuernas', 3, '8-10', 2, 90), ex('Remo en polea baja', 3, '10-12', 1, 75), ex('Elevaciones laterales', 3, '12-15', 1, 60)]},
        {id: 'a3', name: 'Día C · Full', notes: 'Sesión online: hazla en tu gym', exercises: [ex('Sentadilla', 3, '8', 2, 120), ex('Press inclinado con mancuernas', 3, '10', 2, 90), ex('Hip thrust', 3, '10-12', 1, 90), ex('Dominadas', 3, 'máx', 1, 120)]}]}},
    carlos: {name: 'Carlos Ruiz', email: 'carlos.ruiz@ejemplo.com', type: 'online', presencialDays: [], goal: 'Recomposición corporal', active: true, createdAt: now - 70 * day,
      program: {name: 'Recomposición · Torso/Pierna', updatedAt: now - 30 * day, days: [
        {id: 'c1', name: 'Torso', notes: '', exercises: [ex('Press inclinado con mancuernas', 3, '10-12', 2, 90), ex('Remo en polea baja', 3, '10-12', 2, 90), ex('Elevaciones laterales', 3, '15', 1, 60)]},
        {id: 'c2', name: 'Pierna', notes: '', exercises: [ex('Prensa de pierna', 4, '10-12', 2, 120), ex('Curl femoral tumbado', 3, '12', 1, 75), ex('Extensión de cuádriceps', 3, '15', 1, 60)]}]}},
    lucia: {name: 'Lucía Paredes', email: 'lucia.paredes@ejemplo.com', type: 'hibrido', presencialDays: [1, 3], goal: 'Preparación para trekking', active: true, createdAt: now - 3 * day}
  };
  const base = {'Sentadilla': 60, 'Peso muerto rumano': 60, 'Hip thrust': 80, 'Curl femoral tumbado': 30, 'Press banca con barra': 40, 'Jalón al pecho': 40, 'Press militar con mancuernas': 12, 'Remo en polea baja': 40, 'Elevaciones laterales': 6, 'Press inclinado con mancuernas': 14, 'Dominadas': 0, 'Prensa de pierna': 120, 'Extensión de cuádriceps': 35};
  const sessions = {ana: {}, carlos: {}}, k = {ana: 0, carlos: 0};
  const mk = (cid, d, dayObj, by, extra) => {
    const n = k[cid]++, exs = dayObj.exercises.map(e => {
      const b = base[e.name] || 20, w = Math.round((b * (1 + n * 0.012) + (rnd() - .5) * b * .03) / 2.5) * 2.5;
      const top = parseInt(String(e.reps), 10) || 8;
      return {name: e.name, planned: e.name, swapped: false, note: '', sets: Array.from({length: parseInt(e.sets, 10) || 3}, (_, j) => ({w: b ? w : 0, r: Math.max(1, (b ? top : 5 + Math.floor(n / 6)) - j + Math.round(rnd())), rir: String(Math.min(3, j + 1))}))};
    });
    const id = cid + 's' + n, iso = isoOf(d);
    sessions[cid][id] = Object.assign({date: iso, createdAt: d.getTime() + 18 * 36e5, dur: 50 + Math.round(rnd() * 20), dayId: dayObj.id, dayName: dayObj.name, by, mode: by === 'coach' ? 'presencial' : 'online', exercises: exs, note: '', coachSeen: true, feedback: '', exFeedback: []}, extra || {});
    return sessions[cid][id];
  };
  const start = mondayOf(new Date(now - 63 * day)), todayD = startOfToday();
  for (let w = 0; w < 10; w++) {
    [[0, 'a1', 'coach'], [2, 'a2', 'coach'], [4, 'a3', 'client']].forEach(([off, did, by]) => { const d = new Date(start); d.setDate(d.getDate() + w * 7 + off); if (d >= todayD) return; mk('ana', d, clients.ana.program.days.find(x => x.id === did), by); });
    [[1, 'c1'], [3, 'c2']].forEach(([off, did]) => { const d = new Date(start); d.setDate(d.getDate() + w * 7 + off); if (d >= todayD || rnd() < .15) return; mk('carlos', d, clients.carlos.program.days.find(x => x.id === did), 'client'); });
  }
  // la última sesión online de Ana: cambió una máquina y dejó nota (por revisar)
  const anaLast = Object.values(sessions.ana).filter(s => s.by === 'client').sort((a, b) => b.createdAt - a.createdAt)[0];
  if (anaLast) { const h = anaLast.exercises.find(e => e.name === 'Hip thrust'); if (h) { h.name = 'Hip thrust en máquina'; h.swapped = true; h.note = 'La barra estaba ocupada'; } anaLast.coachSeen = false; anaLast.note = 'Me sentí con mucha energía hoy 💪'; }
  const carLast = Object.values(sessions.carlos).sort((a, b) => b.createdAt - a.createdAt)[0]; if (carLast) carLast.coachSeen = false;
  const anaFb = Object.values(sessions.ana).filter(s => s.dayId === 'a1').sort((a, b) => b.createdAt - a.createdAt)[0];
  if (anaFb) { anaFb.exFeedback = [{name: 'Sentadilla', text: 'Muy buena profundidad. La próxima sube 2.5 kg si llegas a 6 reps en la primera serie.'}]; anaFb.feedback = 'Gran sesión, se nota la mejora en el control.'; }
  const t0 = now - 2 * 36e5;
  const messages = {ana: {m1: {from: 'coach', text: 'Hola Ana, ya tienes la rutina nueva. Cualquier duda me escribes.', at: t0 - 3 * day}, m2: {from: 'client', text: '¡Gracias! El viernes la hago en mi gym.', at: t0 - 3 * day + 6e5}, m3: {from: 'client', text: 'Ricardo, ¿el lunes subo peso en sentadilla?', at: t0}}, carlos: {m1: {from: 'coach', text: 'Carlos, ¿cómo vas con la pierna?', at: t0 - 2 * day}, m2: {from: 'client', text: 'Bien, un poco cargado el cuádriceps pero ok', at: t0 - 2 * day + 9e5}}};
  clients.ana.lastMsgAt = t0; clients.ana.lastMsgFrom = 'client'; clients.ana.coachReadAt = t0 - 1; clients.ana.clientReadAt = t0;
  clients.carlos.lastMsgAt = t0 - 2 * day + 9e5; clients.carlos.lastMsgFrom = 'client'; clients.carlos.coachReadAt = t0; clients.carlos.clientReadAt = t0;
  const checkins = {ana: {}, carlos: {}};
  for (let w = 0; w < 8; w++) { const d = new Date(now - (56 - w * 7) * day); checkins.ana['k' + w] = {date: isoOf(d), createdAt: d.getTime(), weight: Math.round((61 + w * 0.2 + (rnd() - .5) * .4) * 10) / 10, sleep: 3 + Math.round(rnd() * 2), energy: 3 + Math.round(rnd() * 2), stress: 2 + Math.round(rnd() * 2), note: w === 7 ? 'Dormí mejor esta semana' : ''}; }
  return {clients, sessions, messages, checkins, library};
}

/* ---------- arranque ---------- */
if ('serviceWorker' in navigator && !DEMO) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
boot();
