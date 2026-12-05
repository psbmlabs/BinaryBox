/* ====== Apps Script Web app URL (must end with /exec) ====== */
const API_URL = 'https://script.google.com/macros/s/AKfycbzaaduDIQ5m4KKRomi1Zf4d7rzq5XrvaUl6IMaTeo9Or8epags-XBZeRJ-0_nTx_cd1xQ/exec';

/* What a role can open and do. The Super Admin ticks these per role on the Roles page. */
const PERM_GROUPS = [
  ['Tabs this role can open', [['tab_tasks', 'Tasks'], ['tab_reviews', 'Reviews'], ['tab_team', 'Employees']]],
  ['Tasks', [['tasks_view_all', 'See all tasks'], ['tasks_create', 'Create and assign tasks'], ['tasks_edit_all', 'Edit any task'], ['tasks_delete', 'Delete tasks']]],
  ['Reviews', [['reviews_view_all', 'See all reviews'], ['reviews_give', 'Give ratings and reviews']]],
  ['Work reports', [['reports_write', 'Write own work reports'], ['reports_view_all', 'View and download everyone\u2019s reports']]]
];
const STATUS = ['To Do', 'In Progress', 'Review', 'Done', 'Blocked'], PRIO = ['Low', 'Medium', 'High', 'Urgent'], TEAMS = ['App', 'Web', 'ERP', 'Security', 'Network', 'Other'];
const IC = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  tasks: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
  reviews: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.3c2.2.6 3.5 2.4 3.5 5.7"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};

let tok = '', me = null, tasks = [], users = [], reviews = [], reports = [], reviewable = [], roles = [], built = false, counted = false;
try { tok = sessionStorage.getItem('tk') || ''; } catch (e) {}

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cls = s => String(s).replace(/ /g, '-');
const ico = n => '<svg viewBox="0 0 24 24">' + IC[n] + '</svg>';
const stars = n => '<span class="star" title="' + n + ' / 5">' + '\u2605'.repeat(Math.round(n)) + '\u2606'.repeat(5 - Math.round(n)) + '</span>';
const today = () => new Date().toISOString().slice(0, 10);
const nm = e => (users.find(u => u.email === e) || { name: e }).name;
const avg = e => { const r = reviews.filter(x => x.assignee === e); return r.length ? r.reduce((a, x) => a + Number(x.rating), 0) / r.length : 0; };
const late = t => t.due && t.due < today() && t.status !== 'Done';
const can = p => me.role === 'Super Admin' || me.perms.indexOf(p) > -1;
const val = id => $('#' + id).value;
const sel = (id, arr, v) => '<select id="' + id + '">' + arr.map(o => '<option ' + (o === v ? 'selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
const usel = (id, v) => '<select id="' + id + '">' + users.filter(u => u.active).map(u => '<option value="' + esc(u.email) + '" ' + (u.email === v ? 'selected' : '') + '>' + esc(u.name) + ' (' + esc(u.role) + ')</option>').join('') + '</select>';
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
    const x = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ token: tok, action: a, payload: p || {} }) }); // no custom headers: avoids CORS preflight
    r = await x.json();
  } catch (e) { throw new Error('Cannot reach the server. Check API_URL in assets/core.js and the Apps Script deployment.'); }
  if (r && r.error) {
    if (r.error === 'SESSION' && a !== 'login') { signOut(); throw new Error('Session expired'); }
    throw new Error(r.error);
  }
  return r;
}
function signOut() { try { sessionStorage.removeItem('tk'); sessionStorage.removeItem('cache'); } catch (e) {} tok = ''; location.href = 'index.html'; }
function apply(r) { me = r.me; users = r.users; tasks = r.tasks; reviews = r.reviews; reports = r.reports; reviewable = r.reviewable; roles = r.roles || []; }
function bar(on) { const b = $('#bar'); if (b) b.className = on ? 'on' : ''; }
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
function busy(b, t) { const o = b.textContent; b.classList.add('load'); b.disabled = true; b.textContent = t; return () => { b.classList.remove('load'); b.disabled = false; b.textContent = o; }; }
async function act(fn, msg) { try { await fn(); if (msg) toast(msg); await refresh(); } catch (e) { toast(e.message, 'err'); } }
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

function build(page) {
  const nav = [['dashboard', 'Dashboard', 'dashboard']];
  if (can('tab_tasks')) nav.push(['tasks', can('tasks_view_all') ? 'All tasks' : 'My tasks', 'tasks']);
  if (can('tab_reviews')) nav.push(['reviews', can('reviews_view_all') ? 'Reviews' : 'My reviews', 'reviews']);
  if (can('tab_team')) nav.push(['team', 'Employees', 'team']);
  if (me.role === 'Super Admin') nav.push(['roles', 'Roles and access', 'shield']);
  document.body.innerHTML = '<div id="bar"></div><div class="app"><aside><div class="brand">' + logo(38) + '<div><b>Binary Box</b><small>Engineers</small></div></div>' +
    '<nav>' + nav.map(n => (n[0] === 'roles' ? '<div class="ng">Admin</div>' : '') + '<a href="' + n[0] + '.html" class="' + (n[0] === page ? 'on' : '') + '">' + ico(n[2]) + n[1] + '</a>').join('') + '</nav>' +
    '<div class="me"><a class="mecard" href="profile.html?e=' + encodeURIComponent(me.email) + '">' + av(me.name, 34) + '<span>' + esc(me.name) + '<small>' + esc(me.role) + '</small></span></a>' +
    '<div class="mb"><button onclick="pwForm()">Password</button><button onclick="signOut()">Sign out</button></div></div></aside><div class="scrim" onclick="toggleNav()"></div>' +
    '<div class="content"><div class="mtop"><button onclick="toggleNav()" aria-label="Menu">' + ico('menu') + '</button>' + logo(26) + 'Binary Box Engineers</div><main id="main"></main></div></div>' +
    '<div id="m"><div id="mb"></div></div>';
  $('#m').onclick = e => { if (e.target.id === 'm') closeM(); };
  built = true;
}

/* Shows cached data instantly (if any), then refreshes from the server in the background */
async function boot(page, render) {
  if (!tok) { location.href = 'index.html'; return; }
  const draw = async () => {
    const need = window.NEED;
    if (need && !(need === 'sa' ? me.role === 'Super Admin' : can(need))) { $('#main').innerHTML = '<div class="box empty">You do not have access to this page. Ask the Super Admin if you need it.</div>'; return; }
    try { await render(); } catch (e) { $('#main').innerHTML = '<div class="box empty">' + esc(e.message) + '</div>'; }
  };
  window.refresh = async () => {
    bar(true);
    try { const r = await call('init'); apply(r); try { sessionStorage.setItem('cache', JSON.stringify({ t: tok, d: r })); } catch (e) {} }
    catch (e) {
      bar(false);
      if (!built) document.body.innerHTML = '<div class="login"><h2>Could not load</h2><p class="err">' + esc(e.message) + '</p><div class="end"><button class="p" onclick="location.reload()">Try again</button></div></div>';
      else toast(e.message, 'err');
      return;
    }
    if (!built) build(page);
    bar(false); await draw();
    try { const f = sessionStorage.getItem('flash'); if (f) { sessionStorage.removeItem('flash'); toast(f); } } catch (e) {}
  };
  let c = null; try { c = JSON.parse(sessionStorage.getItem('cache') || 'null'); } catch (e) {}
  if (c && c.t === tok && c.d && c.d.me) { apply(c.d); build(page); await draw(); }
  else document.body.innerHTML = '<div id="bar" class="on"></div><div class="splash"><span class="pulse">' + logo(56) + '</span><div class="mu">Loading your workspace</div><div class="track"><i></i></div></div>';
  await refresh();
}

function modal(h) {
  $('#mb').innerHTML = h + '<div class="err" id="me"></div>'; $('#m').classList.add('on');
  const i = $('#mb input:not([disabled]):not([type=checkbox]),#mb textarea'); if (i && matchMedia('(pointer:fine)').matches) i.focus();
}
function closeM() { $('#m').classList.remove('on'); }
async function submit(a, p, msg) {
  const b = $('#sv'), back = b ? busy(b, 'Saving...') : () => {};
  try { await call(a, p); closeM(); toast(msg || 'Saved'); await refresh(); } catch (e) { $('#me').textContent = e.message; back(); }
}
function pwForm() {
  modal('<h3>Change password</h3><label>Current password</label><input id="w1" type="password"><label>New password (8+ characters)</label><input id="w2" type="password">' +
    '<div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Change password</button></div>');
  $('#sv').onclick = () => submit('changePw', { oldPassword: val('w1'), newPassword: val('w2') }, 'Password changed');
}

/* Review form: only people you are allowed to review are listed (decided by the server) */
function revForm(email, tid) {
  const list = users.filter(u => reviewable.indexOf(u.email) > -1);
  if (!list.length) { toast('You cannot review anyone.', 'err'); return; }
  email = email || list[0].email;
  modal('<h3>Add review</h3><label>Person</label><select id="r1">' + list.map(u => '<option value="' + esc(u.email) + '" ' + (u.email === email ? 'selected' : '') + '>' + esc(u.name) + ' (' + esc(u.role) + ')</option>').join('') + '</select>' +
    '<label>Related task (optional)</label><select id="r2"></select><label>Rating</label><select id="r3">' + [5, 4, 3, 2, 1].map(n => '<option value="' + n + '">' + n + ' - ' + '\u2605'.repeat(n) + '</option>').join('') + '</select>' +
    '<label>Comment</label><textarea id="r4"></textarea><div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Save review</button></div>');
  const fill = () => { $('#r2').innerHTML = '<option value="">General review</option>' + tasks.filter(t => t.assignee === val('r1')).map(t => '<option value="' + t.id + '">' + esc(t.title.slice(0, 60)) + '</option>').join(''); };
  $('#r1').onchange = fill; fill(); if (tid) $('#r2').value = tid;
  $('#sv').onclick = () => submit('saveReview', { assignee: val('r1'), taskId: val('r2'), rating: val('r3'), comment: val('r4') }, 'Review saved');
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
