/* ====== Apps Script Web app URL (must end with /exec) ====== */
/* folder helpers: index.html is in the root, every other page is in /pages/ */
const IN_PAGES = location.pathname.indexOf('/pages/') > -1, PG = IN_PAGES ? '' : 'pages/', HOME = IN_PAGES ? '../index.html' : 'index.html';
const API_URL = 'https://script.google.com/macros/s/AKfycbzaaduDIQ5m4KKRomi1Zf4d7rzq5XrvaUl6IMaTeo9Or8epags-XBZeRJ-0_nTx_cd1xQ/exec';

/* Every option in the app is a permission, grouped by tab. The Super Admin ticks them per role on the Roles page. */
const PERM_SECTIONS = [
  { id: 'dash', title: 'Dashboard', tab: null, items: [['dash_summary', 'Summary banner with progress ring'], ['dash_stats', 'Task numbers (total, in progress, done, overdue)'], ['dash_rating', 'Average rating box'], ['dash_quick', 'Quick action tiles'], ['dash_reports', 'My work reports section'], ['dash_team', 'Team overview table']] },
  { id: 'tasks', title: 'Tasks', tab: 'tab_tasks', items: [['tasks_view_all', 'See everyone\u2019s tasks'], ['tasks_create', 'Create tasks (for themselves)'], ['tasks_assign_others', 'Assign tasks to other people'], ['tasks_edit_all', 'Edit any task'], ['tasks_delete', 'Delete tasks'], ['tasks_status_own', 'Change the status of their own tasks'], ['tasks_reopen', 'Reopen completed tasks (off for everyone by default)']] },
  { id: 'reviews', title: 'Reviews', tab: 'tab_reviews', items: [['reviews_view_all', 'See everyone\u2019s reviews'], ['reviews_give', 'Give ratings and reviews (master switch)'], ['reviews_juniors', 'Review people junior to this role'], ['reviews_peers', 'Review people at the same level'], ['reviews_delete_own', 'Delete reviews they wrote'], ['reviews_delete_any', 'Delete any review']] },
  { id: 'attendance', title: 'Attendance', tab: 'tab_attendance', items: [['att_checkin', 'Check in (record their own IN time)'], ['att_out', 'Out Time menu: record when they leave the office'], ['att_lunch', 'Lunch Break menu: start and end their lunch'], ['att_view_all', 'See everyone\u2019s attendance (otherwise only their own)'], ['att_edit_own', 'Correct their own times (last 7 days)'], ['att_edit', 'Correct anyone\u2019s times and remarks'], ['att_mark', 'Show the "Mark leave / holiday" button: set Leave, Holiday, Absent, Present or unlock a missed day'], ['att_settings', 'Show the "Office hours" button: set office IN time, OUT time and lunch break for each month'], ['att_export', 'Download attendance as a CSV file']] },
  { id: 'holiday', title: 'Holiday', tab: 'tab_holiday', items: [['att_holiday_add', 'Add Holiday menu: add holidays in advance (everyone\u2019s attendance becomes Holiday on those dates) and delete them'], ['att_holiday_view', 'Holiday List menu: see all holidays']] },
  { id: 'leave', title: 'Leave', tab: 'tab_leave', items: [['leave_apply', 'Apply for a leave menu: apply for their own leave'], ['leave_view', 'Leave Application List menu: see their own applications'], ['leave_view_all', 'See everyone\u2019s leave applications'], ['leave_approve', 'Approve or reject leave (approved leave shows as Leave in attendance)'], ['leave_types', 'Add and delete leave types'], ['leave_mail', 'Mail settings: choose who gets the leave email (To and CC), switch it on or off, send a test']] },
  { id: 'team', title: 'Employees', tab: 'tab_team', items: [['team_profiles', 'Open other people\u2019s profiles'], ['team_ratings', 'See ratings in the list']] },
  { id: 'projects', title: 'Projects', tab: 'tab_projects', items: [['projects_view_all', 'See all projects (otherwise only the ones they are assigned to)'], ['projects_create', 'Create new projects'], ['projects_edit', 'Edit and archive projects'], ['projects_assign', 'Assign people to projects'], ['projects_delete', 'Delete projects']] },
  { id: 'qr', title: 'QR Codes', tab: 'tab_qr', items: [['qr_create', 'Create QR codes'], ['qr_view_all', 'See everyone\u2019s QR codes (otherwise only their own)'], ['qr_download', 'Download QR codes'], ['qr_delete_own', 'Delete QR codes they created'], ['qr_delete_any', 'Delete any QR code']] },
  { id: 'barcodes', title: 'Barcodes', tab: 'tab_barcodes', items: [['barcode_create', 'Create barcodes'], ['barcode_view_all', 'See everyone\u2019s barcodes (otherwise only their own)'], ['barcode_download', 'Download barcodes'], ['barcode_delete_own', 'Delete barcodes they created'], ['barcode_delete_any', 'Delete any barcode']] },
  { id: 'reports', title: 'Work reports', tab: null, items: [['reports_write', 'Write their own work reports'], ['reports_view_all', 'View everyone\u2019s reports'], ['reports_pdf', 'Download report PDF']] }
];
const STATUS = ['To Do', 'In Progress', 'Review', 'Done', 'Blocked'], PRIO = ['Low', 'Medium', 'High', 'Urgent'], TEAMS = ['App', 'Web', 'ERP', 'Security', 'Network', 'Other'];
const IC = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  tasks: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
  reviews: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.3c2.2.6 3.5 2.4 3.5 5.7"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  projects: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4"/>',
  barcode: '<path d="M4 5v14M7 5v14M11 5v14M14 5v14M17 5v14M20 5v14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  holiday: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M12 14l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 16.3l2-.3z"/>',
  leave: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chev: '<path d="M6 9l6 6 6-6"/>'
};

let tok = '', me = null, tasks = [], users = [], reviews = [], reports = [], reviewable = [], roles = [], projects = [], projectList = [], codes = [], att = [], attCfg = { start: '09:00', grace: 0, lunchMin: 60, weekend: [5] }, built = false, counted = false;
/* ---- browser storage: localStorage is shared by every tab of this browser, so a new tab stays signed in.
   Signing out wipes everything (token, data cache, page caches) in every tab. The session itself lasts 6 hours, like the server. ---- */
const store = {
  get(k) { try { return localStorage.getItem('bb:' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('bb:' + k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('bb:' + k); } catch (e) {} }
};
function wipe() {
  try { Object.keys(localStorage).filter(k => k.indexOf('bb:') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  try { ['tk', 'cache', 'pv', 'ngo', 'flash'].forEach(k => sessionStorage.removeItem(k)); } catch (e) {}
}
tok = store.get('tk') || '';
if (tok && Date.now() - Number(store.get('tt') || 0) > 6 * 3600 * 1000) { wipe(); tok = ''; } // the server session is over: drop the old copy
addEventListener('storage', e => { if (e.key === 'bb:tk' && !e.newValue && tok) { tok = ''; location.href = HOME; } }); // signed out in another tab

/* ---- data cache: the last complete state from the server, kept in the browser and refreshed by version ---- */
const LISTS = ['users', 'tasks', 'reviews', 'reports', 'reviewable', 'roles', 'projects', 'projectList', 'codes', 'attendance', 'attCfg'];
const DELTA_KEYS = { tasks: 'updatedAt', reviews: 'createdAt', reports: 'updatedAt', codes: 'createdAt' };
const READ_ONLY = ['login', 'init', 'page', 'attMonth', 'leaveData', 'holidayList'], NO_STATE = ['login', 'page', 'attMonth', 'leaveData', 'holidayList'];
let DB = { me: null, vers: {} }, PENDING = {}, filling = false;
const PAGE_SIZE = 30;
const bustT = () => Number(store.get('bust') || 0);
function bust() { store.set('bust', String(Date.now())); } // any write makes older page caches stale
function pgGet(key, ttl, keepOnBust) {
  try {
    const c = JSON.parse(store.get('pg:' + key) || 'null');
    if (c && c.u === (me && me.email) && (keepOnBust || c.t > bustT()) && (!ttl || Date.now() - c.t < ttl)) return c;
  } catch (e) {}
  return null;
}
function pgSet(key, d) {
  const j = JSON.stringify({ u: me && me.email, t: Date.now(), d: d });
  if (j.length > 1500000) return; // too big for localStorage: keep it in memory only
  if (!store.set('pg:' + key, j)) { try { Object.keys(localStorage).filter(k => k.indexOf('bb:pg:') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} store.set('pg:' + key, j); }
}
/* cached call: answers at once from the browser while the copy is fresh, otherwise asks the server and keeps the answer */
async function ccall(key, a, p, ttl, msg) {
  const c = pgGet(key, ttl); if (c) return c.d;
  const stop = msg ? loading(msg) : () => {};
  try { const d = await call(a, p); pgSet(key, d); return d; } finally { stop(); }
}
function cvNow() { const o = {}; LISTS.forEach(k => { if (DB.vers && DB.vers[k]) o[k] = DB.vers[k]; }); return o; }
function csNow() { // newest row stamp we hold for the big lists: the server then sends only newer rows
  const o = {};
  Object.keys(DELTA_KEYS).forEach(k => { if (DB.vers && DB.vers[k] && DB[k] && DB[k].length) { const f = DELTA_KEYS[k]; let m = ''; DB[k].forEach(x => { const v = String(x[f] || ''); if (v > m) m = v; }); if (m) o[k] = { since: m }; } });
  return o;
}
function merge(r) { // put the server's answer (only what changed) on top of what we have
  if (!r) return;
  DB.me = r.me || DB.me; DB.vers = DB.vers || {};
  LISTS.forEach(k => {
    if (r[k] !== undefined) { DB[k] = r[k]; if (r.vers && r.vers[k] !== undefined) DB.vers[k] = r.vers[k]; if (r.partial && r.partial[k]) PENDING[k] = r.partial[k]; else delete PENDING[k]; }
    else if (r.delta && r.delta[k]) {
      const d = r.delta[k], map = {}; (DB[k] || []).forEach(x => map[x.id] = x); d.rows.forEach(x => map[x.id] = x);
      const f = DELTA_KEYS[k], out = Object.keys(map).map(i => map[i]).sort((a, b) => (String(a[f] || '') < String(b[f] || '') ? 1 : -1));
      if (out.length === d.total) { DB[k] = out; DB.vers[k] = r.vers[k]; delete PENDING[k]; }
      else { DB.vers[k] = ''; PENDING[k] = { total: d.total, lv: r.vers[k], restart: true }; } // a row was deleted: load that list again
    } else if (r.vers && r.vers[k] !== undefined) DB.vers[k] = r.vers[k];
  });
}
function persist() {
  if (Object.keys(PENDING).length || !DB.me) return; // never keep a half-loaded list
  if (!store.set('cache', JSON.stringify({ u: DB.me.email, t: Date.now(), d: DB }))) store.del('cache');
}
/* big lists arrive in two steps: newest rows first (the screen opens at once), the rest in the background */
async function fillPending() {
  if (filling || !Object.keys(PENDING).length) return;
  filling = true; bar(true);
  try {
    for (const k of Object.keys(PENDING)) {
      const w = PENDING[k]; let all = w.restart ? [] : (DB[k] || []).slice(), lv = w.lv, tries = 0;
      while (all.length < w.total) {
        const r = await call('page', { key: k, from: all.length, size: 350 });
        if (r.lv !== lv) { if (++tries > 3) break; lv = r.lv; w.total = r.total; all = []; continue; } // the list changed meanwhile: start again
        if (!r.items.length) break;
        all = all.concat(r.items); w.total = r.total;
      }
      if (all.length >= w.total) { DB[k] = all; DB.vers[k] = lv; delete PENDING[k]; apply(DB); persist(); if (window.redraw) await window.redraw(); }
    }
  } catch (e) { /* the next load tries again */ } finally { filling = false; bar(false); }
}

/* ---- pagination: 30 rows per page. pgSlice cuts the list, pgHTML draws the buttons. A new filter (sig) goes back to page 1. ---- */
const PGS = {}, PGHOOK = {};
function pgSlice(key, list, sig) {
  const st = PGS[key] || (PGS[key] = { p: 1, sig: '' }); sig = sig || '';
  if (st.sig !== sig) { st.sig = sig; st.p = 1; }
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE)); if (st.p > pages) st.p = pages;
  const start = (st.p - 1) * PAGE_SIZE;
  return { key: key, items: list.slice(start, start + PAGE_SIZE), start: start, total: list.length, page: st.p, pages: pages, size: PAGE_SIZE };
}
function pgHTML(g) {
  if (!g || g.pages <= 1) return '';
  const n = g.pages, c = g.page, set = {}; [1, n, c - 1, c, c + 1].forEach(x => { if (x >= 1 && x <= n) set[x] = 1; });
  const nums = Object.keys(set).map(Number).sort((a, b) => a - b); let b = '', last = 0;
  nums.forEach(x => { if (x - last > 1) b += '<span class="dots">...</span>'; b += '<button class="' + (x === c ? 'on' : '') + '" data-pgk="' + g.key + '" data-pgn="' + x + '">' + x + '</button>'; last = x; });
  const from = g.start + 1, to = Math.min(g.total, g.start + g.size);
  return '<div class="pgn"><div class="pgi">Showing ' + from + '-' + to + ' of ' + g.total + '</div><button data-pgk="' + g.key + '" data-pgn="' + (c - 1) + '"' + (c <= 1 ? ' disabled' : '') + '>Prev</button>' + b + '<button data-pgk="' + g.key + '" data-pgn="' + (c + 1) + '"' + (c >= n ? ' disabled' : '') + '>Next</button></div>';
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-pgk]'); if (!b || b.disabled) return;
  const k = b.dataset.pgk, n = +b.dataset.pgn;
  if (PGHOOK[k]) PGHOOK[k](n); else (PGS[k] || (PGS[k] = { p: 1, sig: '' })).p = n;
  if (window.redraw) window.redraw().then(() => { const m = $('#main'); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'start' }); });
});

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cls = s => String(s).replace(/ /g, '-');
const ico = n => '<svg viewBox="0 0 24 24">' + IC[n] + '</svg>';
const stars = n => '<span class="star" title="' + n + ' / 5">' + '\u2605'.repeat(Math.round(n)) + '\u2606'.repeat(5 - Math.round(n)) + '</span>';
const today = () => new Date().toISOString().slice(0, 10);
const nm = e => (users.find(u => u.email === e) || { name: e }).name;
const avg = e => { const r = reviews.filter(x => x.assignee === e); return r.length ? r.reduce((a, x) => a + Number(x.rating), 0) / r.length : 0; };
const late = t => t.due && t.due < today() && t.status !== 'Done';
/* The Super Admin can preview the app as any role (menu, dashboard and buttons follow that role). Real permissions are always enforced by the server. */
function pvRole() { try { const n = sessionStorage.getItem('pv'); return n && roles.some(r => r.name === n) ? n : ''; } catch (e) { return ''; } }
const can = p => { if (p === 'tab_dashboard') return true; /* the Dashboard menu is always visible; its blocks have their own switches */ if (me.role !== 'Super Admin') return me.perms.indexOf(p) > -1; const n = pvRole(); return n ? roles.find(r => r.name === n).perms.indexOf(p) > -1 : true; };
const isSA = () => me.role === 'Super Admin' && !pvRole();
const val = id => $('#' + id).value;
const sel = (id, arr, v) => '<select id="' + id + '">' + arr.map(o => '<option ' + (o === v ? 'selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
const usel = (id, v) => '<select id="' + id + '" data-people>' + users.filter(u => u.active).map(u => '<option value="' + esc(u.email) + '" ' + (u.email === v ? 'selected' : '') + '>' + esc(u.name) + ' (' + esc(u.role) + ')</option>').join('') + '</select>';
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const av = (n, z) => { const p = String(n || '?').trim().split(/\s+/), i = ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  return '<span class="av" style="background:hsl(' + hue(n) + ' 48% 42%)' + (z ? ';width:' + z + 'px;height:' + z + 'px;font-size:' + Math.round(z * .38) + 'px' : '') + '">' + esc(i) + '</span>'; };
const logo = z => '<svg class="lg" width="' + (z || 38) + '" height="' + (z || 38) + '" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4658ff"/><stop offset="1" stop-color="#20c8f0"/></linearGradient></defs><rect width="40" height="40" rx="11" fill="url(#lgg)"/><path d="M20 8.5l10 5.6v11.8L20 31.5l-10-5.6V14.1z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M10 14.1l10 5.7 10-5.7M20 19.8v11.7" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
const who = n => '<span class="who">' + av(n) + '<span>' + esc(n) + '</span></span>';

/* Report text format: "## Heading" starts a section, every other line is one numbered item */
function parseBody(b) {
  const secs = []; let cur = null;
  String(b || '').split(/\r?\n/).forEach(l => {
    l = l.trim(); if (!l) return;
    if (l.indexOf('## ') === 0) { cur = { h: l.slice(3), items: [] }; secs.push(cur); return; }
    if (!cur) { cur = { h: 'Summary', items: [] }; secs.push(cur); }
    cur.items.push(l.replace(/^(\d+[.)]|[-*\u2022])\s*/, ''));
  });
  return secs;
}

async function call(a, p) {
  let r;
  try {
    if (READ_ONLY.indexOf(a) < 0) bust();
    if (NO_STATE.indexOf(a) < 0) p = Object.assign({ cv: cvNow(), cs: csNow() }, p || {}); // tell the server what we already have: it sends only what changed
    const x = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ token: tok, action: a, payload: p || {} }) }); // no custom headers: avoids CORS preflight
    r = await x.json();
  } catch (e) { throw new Error('Cannot reach the server. Check API_URL in assets/js/core.js and the Apps Script deployment.'); }
  if (r && r.error) {
    if (r.error === 'SESSION' && a !== 'login') { signOut(); throw new Error('Session expired'); }
    throw new Error(r.error);
  }
  return r;
}
function signOut() { wipe(); tok = ''; DB = { me: null, vers: {} }; location.href = HOME; }
function apply(r) {
  me = r.me; users = r.users; tasks = r.tasks; reviews = r.reviews; reports = r.reports; reviewable = r.reviewable; roles = r.roles || []; projects = r.projects || []; projectList = r.projectList || []; codes = r.codes || []; att = r.attendance || []; attCfg = r.attCfg || attCfg;
  const n = me.role === 'Super Admin' ? pvRole() : '';
  if (n) { // preview: narrow the data to what that role would see
    const pr = roles.find(r => r.name === n), P = k => pr.perms.indexOf(k) > -1, rk = x => (roles.find(r => r.name === x) || { rank: 0 }).rank;
    tasks = tasks.filter(x => P('tasks_view_all') || x.assignee === me.email); reviews = reviews.filter(x => P('reviews_view_all') || x.assignee === me.email); reports = reports.filter(x => P('reports_view_all') || x.email === me.email);
    projectList = projectList.filter(p => P('projects_view_all') || !p.members.length || p.members.indexOf(me.email) > -1); projects = projectList.filter(p => p.active).map(p => p.name);
    att = att.filter(x => x.email === '*' || P('att_view_all') || x.email === me.email);
    codes = codes.filter(c => P(c.kind === 'qr' ? 'tab_qr' : 'tab_barcodes') && (P(c.kind === 'qr' ? 'qr_view_all' : 'barcode_view_all') || c.createdBy === me.email));
    reviewable = P('reviews_give') ? users.filter(u => u.email !== me.email && u.active && u.role !== 'Super Admin' && ((rk(u.role) < pr.rank && P('reviews_juniors')) || (rk(u.role) === pr.rank && P('reviews_peers')))).map(u => u.email) : [];
  }
}
function startPreview(name) { const r = roles.find(x => x.name === name); if (!r) return; try { sessionStorage.setItem('pv', name); } catch (e) {} location.href = PG + landing({ role: name, perms: r.perms }); }
function endPreview() { try { sessionStorage.removeItem('pv'); } catch (e) {} location.href = 'roles.html'; }
const pvBanner = () => pvRole() ? '<div class="pvb"><span>Previewing the app as <b>' + esc(pvRole()) + '</b>. This is the menu and screens that role gets.</span><button class="s" onclick="endPreview()">Exit preview</button></div>' : '';
function bar(on) { const b = $('#bar'); if (b) b.className = on ? 'on' : ''; }
/* the Binary Box loader: a small cube with 0 and 1 on its faces */
const bcube = z => '<span class="bcw" style="--s:' + (z || 40) + 'px"><span class="bcube"><i>0</i><i>1</i><i>1</i><i>0</i><i>1</i><i>0</i></span></span>';
let lpN = 0, lpT = null, lpS = 0;
/* click shield: from the first instant of a load/save nothing behind it can be clicked or sent with Enter (auto-releases after 60s so a hung request can never lock the page) */
function lockUi() {
  lpS++; const p = $('#lp'); if (p && p.classList.contains('lp')) p.classList.add('busy');
  let done = false; const t = setTimeout(rel, 60000);
  function rel() { if (done) return; done = true; clearTimeout(t); lpS = Math.max(0, lpS - 1); if (!lpS) { const q = $('#lp'); if (q && q.classList.contains('lp')) q.classList.remove('busy'); } }
  return rel;
}
document.addEventListener('keydown', e => { if (!lpS || e.key === 'Escape' || e.key === 'Tab') return; const t = e.target, btn = t && t.closest && t.closest('button,a,[role=button]'); if (e.key === 'Enter' || (e.key === ' ' && btn)) { e.preventDefault(); e.stopPropagation(); } }, true);
function loading(msg) { // top line + centered Binary Box overlay (the overlay shows only if the wait is longer than a blink; the click shield starts at once)
  lpN++; clearTimeout(lpT); bar(true); const unlock = lockUi();
  lpT = setTimeout(() => { const p = $('#lp'); if (p && lpN > 0) { p.innerHTML = '<div class="lpc">' + bcube(60) + '<span>' + esc(msg || 'Working') + '</span><em></em></div>'; p.classList.add('on'); } }, 150);
  return () => { unlock(); lpN = Math.max(0, lpN - 1); if (!lpN) { clearTimeout(lpT); const p = $('#lp'); if (p) p.classList.remove('on'); bar(false); } };
}
async function adopt(st) { try { merge(st); apply(DB); persist(); if (window.redraw) await window.redraw(); } finally { releaseBusy(); } fillPending(); } // the click shield of every Saving... button is released here, success or not
function landing(u) { u = u || me; const P = k => u.role === 'Super Admin' || u.perms.indexOf(k) > -1; return P('tab_dashboard') ? 'dashboard.html' : P('tab_tasks') ? 'tasks.html' : P('tab_reviews') ? 'reviews.html' : P('tab_team') ? 'team.html' : P('tab_projects') ? 'projects.html' : P('tab_qr') ? 'qr.html' : P('tab_barcodes') ? 'barcodes.html' : P('tab_attendance') ? 'attendance.html' : 'profile.html'; }
function toggleNav() { document.body.classList.toggle('nav-open'); }

/* ---- feedback: toast, confirm, busy buttons ---- */
function toast(m, t) {
  let c = $('#toasts'); if (!c) { c = document.createElement('div'); c.id = 'toasts'; document.body.appendChild(c); }
  const d = document.createElement('div'); d.className = 'toast ' + (t || 'ok'); d.innerHTML = '<i>' + (t === 'err' ? '!' : '\u2713') + '</i><span>' + esc(m) + '</span>';
  c.appendChild(d); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }, t === 'err' ? 4500 : 3000);
}
function ask(msg, okText, danger) {
  return new Promise(res => {
    let o = $('#dlg'); if (!o) { o = document.createElement('div'); o.id = 'dlg'; document.body.appendChild(o); }
    o.innerHTML = '<div class="dbox"><h3>' + esc(msg) + '</h3><div class="end"><button id="dn">Cancel</button><button id="dy" class="p' + (danger ? ' dng' : '') + '">' + esc(okText || 'Confirm') + '</button></div></div>';
    o.classList.add('on');
    const done = v => { o.classList.remove('on'); res(v); };
    $('#dn').onclick = () => done(false); $('#dy').onclick = () => done(true); o.onclick = e => { if (e.target === o) done(false); }; $('#dy').focus();
  });
}
const BUSYS = new Set(); // every button that is showing "Saving..." (so the click shield can never stay on)
function releaseBusy() { Array.from(BUSYS).forEach(f => f()); }
function busy(b, t) {
  const o = b.innerHTML, unlock = lockUi(); b.classList.add('load'); b.disabled = true; b.innerHTML = bcube(16) + '<span>' + esc(t) + '</span>';
  const rel = () => { BUSYS.delete(rel); unlock(); b.classList.remove('load'); b.disabled = false; b.innerHTML = o; };
  BUSYS.add(rel); return rel;
}
/* Runs an action. With opt() the screen updates instantly and the server catches up in the background (the server sends back fresh data, so no second request). */
async function act(fn, msg, opt) {
  if (opt) { opt(); if (window.redraw) await window.redraw(); if (msg) toast(msg); }
  const stop = loading('Syncing');
  try { const r = await fn(); if (r && r.state) await adopt(r.state); else await refresh(); if (!opt && msg) toast(msg); }
  catch (e) { toast(e.message, 'err'); await refresh(true); }
  finally { stop(); }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#m')) closeM(); const d = $('#dlg'); if (d && d.classList.contains('on')) $('#dn').click(); } });

/* ---- count-up + progress ring (animates once per page load) ---- */
function countUp() {
  const first = !counted, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.querySelectorAll('[data-n]').forEach(e => {
    const n = +e.dataset.n, d = +e.dataset.d || 0;
    if (!first || still) { e.textContent = n.toFixed(d); return; }
    const t0 = performance.now();
    (function f(t) { const k = Math.min(1, (t - t0) / 700); e.textContent = (n * (1 - Math.pow(1 - k, 3))).toFixed(d); if (k < 1) requestAnimationFrame(f); })(t0);
  });
  document.querySelectorAll('.ring .v').forEach(c => { if (first && !still) requestAnimationFrame(() => requestAnimationFrame(() => c.style.strokeDashoffset = c.dataset.off)); else { c.style.transition = 'none'; c.style.strokeDashoffset = c.dataset.off; } });
  counted = true;
}

function ngTog(b, k) { const g = b.parentNode; g.classList.toggle('open'); let o = {}; try { o = JSON.parse(sessionStorage.getItem('ngo') || '{}'); } catch (e) {} o[k] = g.classList.contains('open') ? 1 : 0; try { sessionStorage.setItem('ngo', JSON.stringify(o)); } catch (e) {} }
function navHTML(page) {
  const nav = [];
  if (can('tab_dashboard')) nav.push(['dashboard', 'Dashboard', 'dashboard']);
  if (can('tab_tasks')) nav.push(['tasks', can('tasks_view_all') ? 'All tasks' : 'My tasks', 'tasks']);
  if (can('tab_reviews')) nav.push(['reviews', can('reviews_view_all') ? 'Reviews' : 'My reviews', 'reviews']);
  if (can('tab_team')) nav.push(['team', 'Employees', 'team']);
  if (can('tab_projects')) nav.push(['projects', 'Projects', 'projects']);
  if (can('tab_attendance')) nav.push(['attendance', 'Attendance', 'clock', [['attendance', 'Attendance List', true], ['outtime', 'Out Time', can('att_out')], ['lunch', 'Lunch Break', can('att_lunch')]].filter(x => x[2])]);
  if (can('tab_holiday') && (can('att_holiday_add') || can('att_holiday_view'))) nav.push(['holiday', 'Holiday', 'holiday', [['holiday-add', 'Add Holiday', can('att_holiday_add')], ['holiday-list', 'Holiday List', can('att_holiday_view')]].filter(x => x[2])]);
  if (can('tab_leave') && (can('leave_apply') || can('leave_view'))) nav.push(['leave', 'Leave', 'leave', [['leave-list', 'Leave Application List', can('leave_view')], ['leave-apply', 'Apply for a leave', can('leave_apply')]].filter(x => x[2])]);
  if (can('tab_qr')) nav.push(['qr', 'QR Codes', 'qr']);
  if (can('tab_barcodes')) nav.push(['barcodes', 'Barcodes', 'barcode']);
  if (isSA()) nav.push(['roles', 'Roles and access', 'shield']);
  let open = {}; try { open = JSON.parse(sessionStorage.getItem('ngo') || '{}'); } catch (e) {}
  return nav.map(n => {
    if (n[3]) {
      const here = n[3].some(x => x[0] === page), o = here || open[n[0]] === 1;
      return '<div class="ngp' + (o ? ' open' : '') + (here ? ' here' : '') + '"><button class="ngh" onclick="ngTog(this,\'' + n[0] + '\')">' + ico(n[2]) + n[1] + '<svg class="chv" viewBox="0 0 24 24">' + IC.chev + '</svg></button><div class="sub"><div>' +
        n[3].map(x => '<a href="' + x[0] + '.html" class="' + (x[0] === page ? 'on' : '') + '"><span class="sm">\u00bb</span>' + x[1] + '</a>').join('') + '</div></div></div>';
    }
    return (n[0] === 'roles' ? '<div class="ng">Admin</div>' : '') + '<a href="' + n[0] + '.html" class="' + (n[0] === page ? 'on' : '') + '">' + ico(n[2]) + n[1] + '</a>';
  }).join('');
}
/* after fresh data arrives, update the menu (and preview banner) in place if permissions changed */
function syncNav(page) { const n = $('aside nav'); if (n) { const h = navHTML(page); if (n.innerHTML !== h) n.innerHTML = h; } const b = $('#pvbox'); if (b) b.innerHTML = pvBanner(); }
function build(page) {
  document.body.innerHTML = '<div id="bar"></div><div class="app"><aside><div class="brand">' + logo(38) + '<div><b>Binary Box</b><small>Engineers</small></div></div>' +
    '<nav>' + navHTML(page) + '</nav>' +
    '<div class="me"><a class="mecard" href="profile.html?e=' + encodeURIComponent(me.email) + '">' + av(me.name, 34) + '<span>' + esc(me.name) + '<small>' + esc(me.role) + '</small></span></a>' +
    '<div class="mb"><button onclick="pwForm()">Password</button><button onclick="signOut()">Sign out</button></div></div></aside><div class="scrim" onclick="toggleNav()"></div>' +
    '<div class="content"><div id="pvbox">' + pvBanner() + '</div><div class="mtop"><button onclick="toggleNav()" aria-label="Menu">' + ico('menu') + '</button>' + logo(26) + 'Binary Box Engineers</div><main id="main"></main></div></div>' +
    '<div id="m"><div id="mb"></div></div><div class="lp" id="lp"></div>';
  $('#m').onclick = e => { if (e.target.id === 'm') closeM(); };
  built = true;
}

/* Shows cached data instantly (if any), then refreshes from the server in the background */
async function boot(page, render) {
  if (!tok) { location.href = HOME; return; }
  const draw = async () => {
    const need = window.NEED;
    if (need && !(need === 'sa' ? isSA() : can(need))) {
      if (need === 'tab_dashboard' && landing() !== 'dashboard.html') { location.replace(PG + landing()); return; }
      $('#main').innerHTML = '<div class="box empty">You do not have access to this page. Ask the Super Admin if you need it.</div>'; return; }
    try { await render(); } catch (e) { $('#main').innerHTML = '<div class="box empty">' + esc(e.message) + '</div>'; }
  };
  window.redraw = draw;
  window.refresh = async force => {
    const stop = built ? loading('Syncing') : (bar(true), () => bar(false)), before = JSON.stringify(DB.me);
    let changed = true;
    try {
      const r = await call('init', force ? { cv: {}, cs: {} } : {});
      changed = !!force || !built || JSON.stringify(r.me) !== before || LISTS.some(k => r[k] !== undefined || (r.delta && r.delta[k]));
      merge(r); apply(DB); persist();
    }
    catch (e) {
      stop();
      if (!built) document.body.innerHTML = '<div class="login"><h2>Could not load</h2><p class="err">' + esc(e.message) + '</p><div class="end"><button class="p" onclick="location.reload()">Try again</button></div></div>';
      else toast(e.message, 'err');
      return;
    }
    if (!built) build(page); else syncNav(page);
    stop(); if (changed) await draw();
    fillPending();
    try { const f = sessionStorage.getItem('flash'); if (f) { sessionStorage.removeItem('flash'); toast(f); } } catch (e) {}
  };
  let c = null; try { c = JSON.parse(store.get('cache') || 'null'); } catch (e) {}
  if (c && c.d && c.d.me && c.u === c.d.me.email && Date.now() - c.t < 6 * 3600 * 1000) { DB = c.d; DB.vers = DB.vers || {}; apply(DB); build(page); await draw(); } // instant: the copy from the last visit (any tab)
  else document.body.innerHTML = '<div id="bar" class="on"></div><div class="splash">' + bcube(64) + '<div class="mu">Loading your workspace</div><div class="track"><i></i></div></div>';
  await refresh();
}

function modal(h, wide) {
  $('#mb').classList.toggle('wide', !!wide);
  $('#mb').innerHTML = h + '<div class="err" id="me"></div>'; $('#m').classList.add('on');
  const i = $('#mb input:not([disabled]):not([type=checkbox]),#mb textarea'); if (i && matchMedia('(pointer:fine)').matches) i.focus();
}
function closeM() { $('#m').classList.remove('on'); }
async function submit(a, p, msg) {
  const b = $('#sv'), back = b ? busy(b, 'Saving...') : () => {};
  try { const r = await call(a, p); closeM(); toast(msg || 'Saved'); if (r && r.state) await adopt(r.state); else await refresh(); }
  catch (e) { const m = $('#me'); if (m) m.textContent = e.message; else toast(e.message, 'err'); }
  finally { back(); } // always release the click shield (before, a successful save left the page locked until reload)
}
function pwForm() {
  modal('<h3>Change password</h3><label>Current password</label><input id="w1" type="password"><label>New password (8+ characters)</label><input id="w2" type="password">' +
    '<div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Change password</button></div>');
  $('#sv').onclick = () => submit('changePw', { oldPassword: val('w1'), newPassword: val('w2') }, 'Password changed');
}

/* ---- reviews ---- */
const RTAGS = ['Quality work', 'On time', 'Team player', 'Clear communication', 'Fast learner', 'Needs more focus', 'Missed deadlines'];
const RLAB = ['Tap a star to rate', 'Needs improvement', 'Fair', 'Good', 'Great', 'Outstanding'];
function revParts(c) { const m = /^\[([^\]]+)\]\s*([\s\S]*)$/.exec(c || ''); return m ? { tags: m[1].split(',').map(x => x.trim()).filter(Boolean), text: m[2] } : { tags: [], text: c || '' }; }
/* one review as a card: who it is about, stars, the words, tags, task and who wrote it */
function revCard(r, del) {
  const p = revParts(r.comment), t = tasks.find(x => x.id === r.taskId), n = Number(r.rating), u = users.find(x => x.email === r.assignee) || { name: r.assignee, role: '' };
  return '<div class="rv"><div class="rvh">' + av(u.name, 44) + '<div class="rvm"><b>' + esc(u.name) + '</b><small>' + esc(u.role) + '</small></div><div class="rvs">' + stars(n) + '<small>' + RLAB[n] + '</small></div></div>' +
    (p.text ? '<blockquote>' + esc(p.text) + '</blockquote>' : '') +
    (p.tags.length || t ? '<div class="rvt">' + p.tags.map(x => '<span class="tag ' + (/^(Needs|Missed)/.test(x) ? 'bad' : 'good') + '">' + esc(x) + '</span>').join('') + (t ? '<span class="tag task">Task: ' + esc(t.title.slice(0, 40)) + '</span>' : '') + '</div>' : '') +
    '<div class="rvf2"><span>By ' + esc(nm(r.reviewer)) + ', ' + esc(String(r.createdAt).slice(0, 10)) + '</span>' + (del ? '<button class="s d" onclick="delRev(\'' + r.id + '\')">Delete</button>' : '') + '</div></div>';
}
/* Review form: only people you are allowed to review are listed (decided by the server) */
function revForm(email, tid) {
  const list = users.filter(u => reviewable.indexOf(u.email) > -1);
  if (!list.length) { toast('You cannot review anyone.', 'err'); return; }
  email = email || list[0].email;
  let rate = 0; const tags = [];
  modal('<div class="rvp"><span id="rvAv"></span><div class="rvm"><b id="rvN"></b><small id="rvR"></small></div><div class="rvavg" id="rvA"></div></div>' +
    (list.length > 1 ? '<label>Who are you reviewing?</label><select id="r1">' + list.map(u => '<option value="' + esc(u.email) + '" ' + (u.email === email ? 'selected' : '') + '>' + esc(u.name) + ' (' + esc(u.role) + ')</option>').join('') + '</select>' : '<input type="hidden" id="r1" value="' + esc(email) + '">') +
    '<label>Your rating</label><div class="rstars" id="rst">' + [1, 2, 3, 4, 5].map(n => '<button type="button" data-v="' + n + '" aria-label="' + n + ' star">\u2605</button>').join('') + '</div><div class="rlab" id="rlab">' + RLAB[0] + '</div>' +
    '<label>What stood out? (optional)</label><div class="rtags" id="rtg">' + RTAGS.map(t => '<button type="button" class="tg2 ' + (/^(Needs|Missed)/.test(t) ? 'bad' : '') + '" data-t="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
    '<label>Related task (optional)</label><select id="r2"></select>' +
    '<label>Your feedback</label><textarea id="r4" maxlength="500" placeholder="What went well, and what could be better?"></textarea><div class="cnt" id="cnt">0 / 500</div>' +
    '<div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Submit review</button></div>');
  const person = () => { const u = users.find(x => x.email === val('r1')) || {}, a = avg(u.email); $('#rvAv').innerHTML = av(u.name, 52); $('#rvN').textContent = u.name || ''; $('#rvR').textContent = u.role || ''; $('#rvA').innerHTML = a ? stars(a) + '<small>' + a.toFixed(1) + ' average</small>' : '<small>No reviews yet</small>'; };
  const fill = () => { $('#r2').innerHTML = '<option value="">General review</option>' + tasks.filter(t => t.assignee === val('r1')).map(t => '<option value="' + t.id + '">' + esc(t.title.slice(0, 60)) + '</option>').join(''); };
  const paint = h => { document.querySelectorAll('#rst button').forEach(b => b.classList.toggle('on', +b.dataset.v <= (h || rate))); $('#rlab').textContent = RLAB[h || rate]; $('#rlab').className = 'rlab' + (h || rate ? ' v' + (h || rate) : ''); };
  $('#r1').onchange = () => { person(); fill(); }; person(); fill(); if (tid) $('#r2').value = tid;
  document.querySelectorAll('#rst button').forEach(b => { b.onmouseenter = () => paint(+b.dataset.v); b.onfocus = () => paint(+b.dataset.v); b.onclick = () => { rate = +b.dataset.v; paint(); }; });
  $('#rst').onmouseleave = () => paint();
  document.querySelectorAll('#rtg button').forEach(b => b.onclick = () => { const i = tags.indexOf(b.dataset.t); if (i < 0) tags.push(b.dataset.t); else tags.splice(i, 1); b.classList.toggle('on', i < 0); });
  $('#r4').oninput = e => { $('#cnt').textContent = e.target.value.length + ' / 500'; };
  $('#sv').onclick = () => {
    if (!rate) { $('#me').textContent = 'Please choose a star rating.'; return; }
    submit('saveReview', { assignee: val('r1'), taskId: val('r2'), rating: rate, comment: (tags.length ? '[' + tags.join(', ') + '] ' : '') + val('r4').trim() }, 'Review submitted');
  };
}

/* ---- report document (same layout as the PDF) ---- */
function fmtDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); if (!m) return d || '';
  const n = +m[3], s = (n % 10 === 1 && n !== 11) ? 'st' : (n % 10 === 2 && n !== 12) ? 'nd' : (n % 10 === 3 && n !== 13) ? 'rd' : 'th';
  return n + s + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m[2] - 1] + ' ' + m[1];
}
/* The info box + title rule exactly like the PDF. New reports are saved as a full document (wrapped in .rdoc); older ones get this header added. */
function infoTable(u) {
  const c = (a, b) => '<td><strong>' + esc(a) + '</strong></td><td>' + esc(b || '-') + '</td>';
  return '<table class="info"><tbody><tr>' + c('Name', u.name) + c('Employee ID', u.empId) + '</tr><tr>' + c('Designation', u.designation) + c('Joining Date', fmtDate(u.joiningDate)) + '</tr></tbody></table>';
}
const isFullDoc = b => /^\s*<div class="rdoc"/i.test(b || '');
function docHTML(r, u) {
  if (isFullDoc(r.body)) return safeHTML(r.body);
  return '<h1>' + esc(r.title) + '</h1><hr class="thick">' + infoTable(u) + bodyHTML(r.body);
}
/* Imports plain text (e.g. copied from a PDF): a line before "1." is a heading, numbered lines are items, other lines continue the previous item */
function parseLoose(t) {
  const lines = String(t || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.some(l => l.indexOf('## ') === 0)) return parseBody(t).filter(s => s.items.length);
  const secs = []; let cur = null;
  lines.forEach((l, i) => {
    if (/^page\s*\d+$/i.test(l)) return;
    const m = /^(\d+)[.)]\s+(.*)$/.exec(l) || /^[-*\u2022]\s+(.*)$/.exec(l);
    if (m) { if (!cur) { cur = { h: 'Summary', items: [] }; secs.push(cur); } cur.items.push(m[m.length - 1]); return; }
    const nextIsOne = lines[i + 1] && /^1[.)]\s+/.test(lines[i + 1]);
    if (cur && cur.items.length && !nextIsOne) cur.items[cur.items.length - 1] += ' ' + l;
    else { cur = { h: l, items: [] }; secs.push(cur); }
  });
  return secs.filter(s => s.items.length);
}

/* ---- rich text: stored as HTML, always sanitised before it is shown ---- */
function safeHTML(h) {
  if (typeof DOMPurify === 'undefined') return esc(h);
  if (!safeHTML.ready) {
    safeHTML.ready = 1;
    const okStyle = x => /^(color|background-color)\s*:\s*[#\w(),.%\s-]+$/i.test(x) || /^text-align\s*:\s*(left|right|center|justify)$/i.test(x) || /^(width|min-width)\s*:\s*\d+(\.\d+)?(px|%)$/i.test(x);
    DOMPurify.addHook('afterSanitizeAttributes', n => {
      if (!n.getAttribute) return;
      if (n.hasAttribute('class')) { const k = n.getAttribute('class').split(/\s+/).filter(c => /^(rdoc|rbar|rbox|thick|thin|info|ql-(align|indent)-\w+)$/.test(c)); if (k.length) n.setAttribute('class', k.join(' ')); else n.removeAttribute('class'); }
      if (n.hasAttribute('style')) { const k = n.getAttribute('style').split(';').map(x => x.trim()).filter(okStyle); if (k.length) n.setAttribute('style', k.join(';')); else n.removeAttribute('style'); }
      if (n.hasAttribute('data-tone') && !/^(black|blue|green|gray|plain|tint)$/.test(n.getAttribute('data-tone'))) n.removeAttribute('data-tone');
      if (n.tagName === 'A') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); }
    });
  }
  return DOMPurify.sanitize(h, {
    ALLOWED_TAGS: ['p', 'br', 'h1', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'mark', 'ol', 'ul', 'li', 'blockquote', 'a', 'span', 'div', 'pre', 'code', 'sub', 'sup', 'hr', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'colgroup', 'col'],
    ALLOWED_ATTR: ['href', 'class', 'style', 'target', 'rel', 'colspan', 'rowspan', 'data-tone', 'data-color']
  });
}
const isHTML = b => /^\s*<(p|h[1-6]|ol|ul|div|blockquote|pre|br|table|hr)[\s>\/]/i.test(b || '');
/* a section = black bar with the heading + numbered list, like the PDF */
const secsHTML = secs => secs.map(s => '<div class="rbar" data-tone="black">' + esc(s.h) + '</div><ol>' + s.items.map(i => '<li><p>' + esc(i) + '</p></li>').join('') + '</ol>').join('');
/* old reports were saved as "## heading + lines"; they are converted on the fly */
function bodyHTML(b) { return isHTML(b) ? safeHTML(b) : secsHTML(parseBody(b)); }


/* ===================== premium dropdown =====================
   Every <select> is upgraded automatically: a styled button + a floating menu (search for long lists, avatars for people,
   keyboard control). The real <select> stays in the page, so value / onchange / oninput keep working everywhere. */
(function () {
  const protoVal = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  let openDD = null;
  const ICH = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  const ICK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
  const split = t => { const m = /^(.*?)\s*\(([^()]+)\)$/.exec(t); return m ? { main: m[1], sub: m[2] } : { main: t, sub: '' }; };
  function closeDD() { if (openDD) { openDD.close(); openDD = null; } }
  function upgrade(sel) {
    if (sel.dataset.dd || sel.multiple) return; sel.dataset.dd = '1';
    const people = sel.hasAttribute('data-people'), w = document.createElement('div'), btn = document.createElement('button');
    w.className = 'dd'; btn.type = 'button'; btn.className = 'ddb'; btn.setAttribute('aria-haspopup', 'listbox');
    sel.parentNode.insertBefore(w, sel); w.appendChild(btn); w.appendChild(sel); sel.classList.add('ddn');
    let menu = null, items = [], act = -1, q = '';
    const opts = () => Array.from(sel.options);
    const paint = () => {
      const o = sel.options[sel.selectedIndex], t = o ? o.textContent : '', p = split(t);
      btn.innerHTML = (people && o && o.value ? av(p.main, 22) : '') + '<span class="ddl">' + esc(p.main || 'Select') + (p.sub ? '<small>' + esc(p.sub) + '</small>' : '') + '</span>' + ICH;
      btn.disabled = sel.disabled; btn.className = 'ddb' + (o && o.value === '' ? ' ph' : '') + (/^(To Do|In Progress|Review|Done|Blocked|Low|Medium|High|Urgent)$/.test(t) ? ' ' + cls(t) : '');
    };
    Object.defineProperty(sel, 'value', { get() { return protoVal.get.call(this); }, set(v) { protoVal.set.call(this, v); paint(); } });
    new MutationObserver(paint).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
    const choose = v => { protoVal.set.call(sel, v); paint(); sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); };
    const draw = () => {
      const list = opts().filter(o => !q || o.textContent.toLowerCase().indexOf(q) > -1); items = list;
      menu.querySelector('.ddo').innerHTML = list.length ? list.map((o, i) => { const p = split(o.textContent), on = o.value === sel.value;
        return '<div class="ddi' + (on ? ' on' : '') + (i === act ? ' hot' : '') + (o.disabled ? ' dis' : '') + '" role="option" data-i="' + i + '">' + (people && o.value ? av(p.main, 26) : '') + '<span class="ddt">' + esc(p.main || o.textContent) + (p.sub ? '<small>' + esc(p.sub) + '</small>' : '') + '</span>' + (on ? ICK : '') + '</div>'; }).join('') : '<div class="ddx">Nothing found</div>';
    };
    const place = () => { const r = btn.getBoundingClientRect(), h = menu.offsetHeight, up = r.bottom + h + 12 > innerHeight && r.top > h; menu.style.minWidth = Math.max(r.width, 190) + 'px'; menu.style.left = Math.min(r.left, innerWidth - menu.offsetWidth - 8) + 'px'; menu.style.top = (up ? r.top - h - 6 : r.bottom + 6) + 'px'; menu.classList.toggle('up', up); };
    const open = () => {
      if (sel.disabled || openDD && openDD.sel === sel) return; closeDD();
      menu = document.createElement('div'); menu.className = 'ddm'; menu.setAttribute('role', 'listbox');
      menu.innerHTML = (opts().length > 7 ? '<div class="dds"><input type="text" placeholder="Search..." aria-label="Search"></div>' : '') + '<div class="ddo"></div>';
      document.body.appendChild(menu); q = ''; act = Math.max(0, opts().findIndex(o => o.value === sel.value)); draw(); place(); btn.classList.add('open');
      const so = menu.querySelector('.ddo'), hot = so.querySelector('.hot') || so.querySelector('.on'); if (hot) hot.scrollIntoView({ block: 'nearest' });
      const inp = menu.querySelector('input'); if (inp) { inp.focus(); inp.oninput = () => { q = inp.value.toLowerCase(); act = 0; draw(); place(); }; }
      menu.onmousedown = e => e.preventDefault();
      menu.onclick = e => { const it = e.target.closest('.ddi'); if (!it || it.classList.contains('dis')) return; const o = items[+it.dataset.i]; closeDD(); choose(o.value); btn.focus(); };
      menu.onmousemove = e => { const it = e.target.closest('.ddi'); if (it) { const i = +it.dataset.i; if (i !== act) { act = i; menu.querySelectorAll('.ddi').forEach((n, k) => n.classList.toggle('hot', k === i)); } } };
      openDD = { sel: sel, menu: menu, close() { btn.classList.remove('open'); menu.classList.add('out'); const m = menu; setTimeout(() => m.remove(), 120); } };
    };
    const key = e => {
      if (!openDD || openDD.sel !== sel) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) > -1) { e.preventDefault(); open(); } return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDD(); btn.focus(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!items.length) return; act = (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; menu.querySelectorAll('.ddi').forEach((n, k) => n.classList.toggle('hot', k === act)); const h = menu.querySelector('.ddi.hot'); if (h) h.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); const o = items[act]; if (o && !o.disabled) { closeDD(); choose(o.value); btn.focus(); } }
      else if (e.key === 'Tab') closeDD();
    };
    btn.onclick = () => (openDD && openDD.sel === sel ? closeDD() : open()); btn.onkeydown = key;
    w.addEventListener('keydown', e => { if (e.target !== btn) key(e); }); document.addEventListener('keydown', e => { if (openDD && openDD.sel === sel && e.target.closest && e.target.closest('.ddm')) key(e); });
    paint();
  }
  const scan = root => (root.querySelectorAll ? root.querySelectorAll('select:not([data-dd])') : []).forEach(upgrade);
  document.addEventListener('mousedown', e => { if (openDD && !(e.target.closest && (e.target.closest('.ddm') || e.target.closest('.dd')))) closeDD(); });
  addEventListener('resize', closeDD); addEventListener('scroll', e => { if (openDD && !(e.target.closest && e.target.closest('.ddm'))) closeDD(); }, true);
  new MutationObserver(ms => { let go = false; ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && (n.tagName === 'SELECT' || n.querySelector('select'))) go = true; })); if (go) scan(document); }).observe(document, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => scan(document)); if (document.readyState !== 'loading') scan(document);
  window.upgradeSelects = () => scan(document);
})();

/* ---- small helpers used by the Tasks Panel ---- */
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const longDate = d => { d = d || new Date(); return String(d.getDate()).padStart(2, '0') + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() + ', ' + DAY[d.getDay()]; };
const stamp = iso => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; const h = d.getHours() % 12 || 12; return String(d.getDate()).padStart(2, '0') + ' ' + MON[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear() + ' ' + String(h).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (d.getHours() < 12 ? 'am' : 'pm'); };
const spentSecs = t => (Number(t.spent) || 0) + (t.startedAt ? Math.max(0, Math.round((Date.now() - new Date(t.startedAt).getTime()) / 1000)) : 0);
const hms = n => String(Math.floor(n / 3600)).padStart(2, '0') + ':' + String(Math.floor(n % 3600 / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
const human = n => { const d = Math.floor(n / 86400), h = Math.floor(n % 86400 / 3600), m = Math.floor(n % 3600 / 60); return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m ? m + 'm' : n ? n + 's' : '0m'; };


/* ---- downloads for QR codes and barcodes (the image is drawn in the browser from the saved data) ---- */
const safeName = n => (String(n || 'code').replace(/[^\w .-]+/g, '').trim() || 'code').slice(0, 60);
function dlBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
function dlSvg(svg, name) { dlBlob(new Blob([svg], { type: 'image/svg+xml' }), safeName(name) + '.svg'); }
function dlPng(svg, name, target) {
  const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg) || [0, 300, 120], vw = +m[1], vh = +m[2], sc = Math.max(1, Math.round((target || 1000) / Math.max(vw, vh))), w = Math.round(vw * sc), h = Math.round(vh * sc);
  const s2 = svg.replace(/^<svg[^>]*>/, tag => tag.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', '<svg width="' + w + '" height="' + h + '"'));
  const img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); c.toBlob(b => { if (b) dlBlob(b, safeName(name) + '.png'); else toast('Could not create the PNG. Try the SVG download.', 'err'); }); };
  img.onerror = () => toast('Could not create the PNG. Try the SVG download.', 'err');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s2);
}
function copyText(t) { const done = () => toast('Copied'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => toast('Could not copy', 'err')); else { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Could not copy', 'err'); } a.remove(); } }