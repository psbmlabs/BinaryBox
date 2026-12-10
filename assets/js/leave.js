/* Leave pages: Apply for a leave, Leave Application List, manage leave types. Needs core.js and attendance.js (date helpers). */
let LT = [];
const LS = { Pending: 'r-ac', Approved: '', Rejected: 'r-er', Cancelled: 'r-mu' };
const lRange = x => x.fromDate === x.toDate ? fDay(x.fromDate) : fDay(x.fromDate) + '<small>to ' + fDay(x.toDate) + '</small>';
const typeOpts = sel => '<option value="">Select Leave Type</option>' + LT.map(t => '<option' + (t === sel ? ' selected' : '') + '>' + esc(t) + '</option>').join('');

const connHint = (c, st) => !c || !c.configured ? senderHint(st) : c.connected ? '\u2713 Connected: <b>' + esc(c.connected) + '</b>. Leave emails go out from your own Gmail. <a href="' + esc(c.url) + '" target="_blank" rel="noopener" onclick="watchConn()">Reconnect</a>' : 'Your Gmail is not connected yet. <a class="btn s" href="' + esc(c.url) + '" target="_blank" rel="noopener" onclick="watchConn()">Connect my Gmail</a> One click, then press Allow, and emails go out from your own Gmail.';
function watchConn() { window.onfocus = async () => { window.onfocus = null; try { const d = await call('leaveData'), h = $('#l9h'), i = $('#l9'); if (h) h.innerHTML = connHint(d.connect, d.senderStatus); if (i && d.connect && d.connect.connected) { i.value = d.connect.connected; i.readOnly = true; } } catch (e) {} }; }
const senderHint = st => st === 'ready' || st === 'owner' ? '\u2713 Leave emails will go out from this address.' : st === 'pending' ? 'Waiting: open the verification email Google sent to this address and click Accept. Until then replies still come to you.' : 'When you submit, Google sends a verification link to this address. Click Accept in it so emails go out from your address.';
const LA = { ed: null, dirty: false };
const LTB = '<div class="etb" id="letb" style="position:static;margin-bottom:0;border-radius:12px 12px 0 0;box-shadow:none">' +
  '<div class="tg"><button data-c="undo" title="Undo">\u21b6</button><button data-c="redo" title="Redo">\u21b7</button></div>' +
  '<div class="tg"><select id="lblk" title="Text style"><option value="p">Normal text</option><option value="1">Title</option><option value="2">Heading</option><option value="3">Subheading</option></select></div>' +
  '<div class="tg"><button data-c="bold" title="Bold"><b>B</b></button><button data-c="italic" title="Italic"><i>I</i></button><button data-c="underline" title="Underline"><u>U</u></button><button data-c="strike" title="Strikethrough"><s>S</s></button></div>' +
  '<div class="tg"><button data-c="orderedList" title="Numbered list">1.</button><button data-c="bulletList" title="Bullet list">\u2022</button></div>' +
  '<div class="tg"><button data-c="left" title="Align left">\u21e4</button><button data-c="center" title="Center">\u2194</button><button data-c="right" title="Align right">\u21e5</button></div>' +
  '<div class="tg"><button data-c="link" title="Link">Link</button><button data-c="clear" title="Clear formatting">Clear</button></div></div>';
function leaveEditor(html) {
  if (typeof TT === 'undefined') { $('#lbody').innerHTML = '<div class="empty">The editor files could not load. Check that assets/js/vendor/tiptap.js was uploaded.</div>'; return null; }
  if (LA.ed) { try { LA.ed.destroy(); } catch (e) {} }
  const { StarterKit, Underline, Link, TextAlign, Placeholder } = TT;
  const E = new TT.Editor({ element: $('#lbody'), content: html || '', extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } }), Underline, Link.configure({ openOnClick: false, autolink: false }), TextAlign.configure({ types: ['heading', 'paragraph'] }), Placeholder.configure({ placeholder: 'Write your leave application here...' })],
    onUpdate: () => { LA.dirty = true; }, onSelectionUpdate: syncTb, onTransaction: syncTb });
  const run = c => {
    const k = () => E.chain().focus();
    const M = {
      undo: () => k().undo().run(), redo: () => k().redo().run(), bold: () => k().toggleBold().run(), italic: () => k().toggleItalic().run(), underline: () => k().toggleUnderline().run(), strike: () => k().toggleStrike().run(),
      orderedList: () => k().toggleOrderedList().run(), bulletList: () => k().toggleBulletList().run(),
      left: () => k().setTextAlign('left').run(), center: () => k().setTextAlign('center').run(), right: () => k().setTextAlign('right').run(), clear: () => k().unsetAllMarks().clearNodes().run(),
      link: () => {
        const cur = E.getAttributes('link').href || 'https://', u = window.prompt('Link address (leave empty to remove the link)', cur);
        if (u === null) return;
        const v = u.trim();
        if (!v || v === 'https://') k().extendMarkRange('link').unsetLink().run();
        else if (/^(https?:\/\/|mailto:)/i.test(v)) k().extendMarkRange('link').setLink({ href: v }).run();
        else toast('A link must start with https:// or mailto:', 'err');
      }
    };
    if (M[c]) M[c]();
  };
  $('#letb').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { run(b.dataset.c); LA.dirty = true; } });
  $('#lblk').onchange = e => { const v = e.target.value, c = E.chain().focus(); if (v === 'p') c.setParagraph().run(); else c.setHeading({ level: +v }).run(); };
  function syncTb() { const A = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strike', orderedList: 'orderedList', bulletList: 'bulletList' };
    Object.keys(A).forEach(k => { const b = document.querySelector('#letb [data-c="' + k + '"]'); if (b) b.classList.toggle('on', E.isActive(A[k])); });
    ['left', 'center', 'right'].forEach(a => { const b = document.querySelector('#letb [data-c="' + a + '"]'); if (b) b.classList.toggle('on', E.isActive({ textAlign: a })); });
    const bl = $('#lblk'); if (bl) bl.value = E.isActive('heading', { level: 1 }) ? '1' : E.isActive('heading', { level: 2 }) ? '2' : E.isActive('heading', { level: 3 }) ? '3' : 'p'; }
  LA.ed = E; return E;
}

async function pgLeaveApply() {
  if (LA.dirty && $('#l3') && LA.ed) return; // do not wipe a half-written application when the page data refreshes in the background
  const t = dh().date, stop = loading('Loading'); let d;
  try { d = await call('leaveData'); } finally { stop(); }
  LT = d.types; LA.dirty = false;
  $('#main').innerHTML = '<div class="bar"><div style="display:block"><h2>Apply for a leave</h2><div class="mu">' + (d.mailOn ? 'When you submit, an email goes to the leave approvers automatically. ' : '') + 'Once approved, those days show as Leave in attendance.</div></div><div>' + (can('leave_mail') ? '<button onclick="mailForm()">Mail settings</button>' : '') + (can('leave_types') ? '<button onclick="typesForm()">Manage leave types</button>' : '') + (can('leave_view') ? '<a class="btn" href="leave-list.html">My applications</a>' : '') + '</div></div>' +
    '<div class="box" style="padding:22px;max-width:820px;overflow:visible"><div class="row"><div><label>Employee Name</label><input id="l1" readonly value="' + esc(me.name) + '"></div><div><label>Employee ID</label><input id="l2" readonly value="' + esc(me.empId || '') + '"></div></div>' +
    '<label>Send email from <span class="mu">(your address; replies come here)</span></label><input type="email" id="l9" maxlength="100" value="' + esc((d.connect && d.connect.connected) || d.sender || me.email) + '"' + (d.connect && d.connect.connected ? ' readonly' : '') + ' placeholder="you@example.com"><div class="mu" id="l9h" style="margin:4px 0 0;font-size:12px">' + connHint(d.connect, d.senderStatus) + '</div>' +
    '<label>Leave Type</label><select id="l3">' + typeOpts('') + '</select>' +
    '<div class="row"><div><label>From Date</label><input type="date" id="l4" value="' + t + '"></div><div><label>To Date</label><input type="date" id="l5" value="' + t + '"></div></div>' +
    '<label>Subject <span class="rq">(required)</span></label><input id="l8" maxlength="150" placeholder="e.g. Application for sick leave (10-12 Dec)">' +
    '<label>Description <span class="rq">(required)</span></label>' + LTB + '<div class="lmail" id="lbody"></div>' +
    '<label>Contact During Leave <span class="mu">(optional)</span></label><input id="l7" maxlength="100" placeholder="Phone number or email">' +
    '<div id="me" class="err" style="margin-top:10px"></div><div class="end"><button id="lr">Reset</button><button class="p" id="ls">Submit Application</button></div></div>';
  leaveEditor('');
  $('#l4').onchange = () => { if (val('l5') < val('l4')) $('#l5').value = val('l4'); };
  ['l3', 'l4', 'l5', 'l7', 'l8', 'l9'].forEach(i => $('#' + i).addEventListener('input', () => { LA.dirty = true; }));
  $('#lr').onclick = () => { $('#l3').value = ''; $('#l4').value = t; $('#l5').value = t; $('#l7').value = ''; $('#l8').value = ''; $('#l9').value = d.sender || me.email; if (LA.ed) LA.ed.commands.clearContent(); $('#me').textContent = ''; LA.dirty = false; };
  window.onTypes = () => { const s = $('#l3'); if (s) s.innerHTML = typeOpts(val('l3')); };
  $('#ls').onclick = async () => {
    if (!val('l3')) { $('#me').textContent = 'Select a leave type.'; return; }
    if (!val('l4') || !val('l5') || val('l5') < val('l4')) { $('#me').textContent = 'Choose a valid date range.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('l9').trim())) { $('#me').textContent = 'Enter a valid email in Send email from.'; $('#l9').focus(); return; }
    if (!val('l8').trim()) { $('#me').textContent = 'Write the subject.'; $('#l8').focus(); return; }
    if (!LA.ed || !LA.ed.getText().trim()) { $('#me').textContent = 'Write the description of your leave.'; if (LA.ed) LA.ed.commands.focus(); return; }
    $('#me').textContent = ''; const back = busy($('#ls'), 'Submitting...');
    try {
      const r = await call('leaveApply', { type: val('l3'), fromDate: val('l4'), toDate: val('l5'), subject: val('l8').trim(), body: LA.ed.getHTML(), contact: val('l7').trim(), sender: val('l9').trim() });
      if (r && r.state) { merge(r.state); apply(DB); persist(); }
      const sn = r.senderStatus && r.senderStatus.indexOf('failed') === 0 ? ' Sender could not be added: ' + r.senderStatus : r.senderStatus === 'pending' ? ' Check ' + r.sender + ' and click Accept in the verification email.' : '';
      const failed = r.mail && r.mail.indexOf('Failed') === 0, msg = (r.mail === 'Sent' ? 'Leave application submitted and email sent.' : failed ? 'Application saved, but the email could not be sent. ' + r.mail : 'Leave application submitted.') + sn;
      LA.dirty = false;
      if (can('leave_view')) { try { sessionStorage.setItem('flash', msg); } catch (e) {} location.href = 'leave-list.html'; }
      else { toast(msg, failed ? 'err' : undefined); back(); $('#lr').click(); }
    } catch (e) { $('#me').textContent = e.message; back(); }
  };
}

const LF = { s: 'all', p: 1 };
PGHOOK.leave = n => { LF.p = n; };
/* the server sends ONE page (30 applications) at a time; every page is kept in the browser for 2 minutes and dropped as soon as you change anything */
async function pgLeaveList() {
  let d = await ccall('leave:' + LF.s + ':' + LF.p, 'leaveData', { page: LF.p, size: PAGE_SIZE, status: LF.s }, 120000, 'Loading leaves');
  LT = d.types; LF.p = d.page;
  const apps = d.apps, many = d.many || apps.some(x => x.email !== me.email), ap = can('leave_approve'), pgn = { key: 'leave', total: d.total, page: d.page, pages: d.pages, start: (d.page - 1) * d.size, size: d.size };
  const N = s => d.counts[s] || 0, shown = apps;
  $('#main').innerHTML = '<div class="bar"><div style="display:block"><h2>Leave Application List</h2><div class="mu">' + (many ? 'Everyone\u2019s leave applications' : 'Your leave applications') + '</div></div><div>' + (can('leave_mail') ? '<button onclick="mailForm()">Mail settings</button>' : '') + (can('leave_types') ? '<button onclick="typesForm()">Manage leave types</button>' : '') + (can('leave_apply') ? '<a class="btn p" href="leave-apply.html">Apply for a leave</a>' : '') + '</div></div>' +
    '<div class="chips" style="margin-bottom:12px">' + ['all', 'Pending', 'Approved', 'Rejected', 'Cancelled'].map(s => '<button class="chip' + (LF.s === s ? ' on' : '') + '" data-s="' + s + '">' + (s === 'all' ? 'All' : s) + '<b>' + N(s) + '</b></button>').join('') + '</div>' +
    (shown.length ? '<div class="aw"><div class="at"><table class="att"><thead><tr><th>Applied</th>' + (many ? '<th>Employee</th>' : '') + '<th>Leave type</th><th>Dates</th><th>Days</th><th>Subject / Description</th><th>Contact</th><th>Status</th><th></th></tr></thead><tbody>' +
      shown.map((x, i) => {
        const mine = x.email === me.email, pend = x.status === 'Pending'; let act = '';
        if (pend && ap && (!mine || isSA())) act += '<button class="s p" data-a="Approved" data-i="' + i + '">Approve</button> <button class="s d" data-a="Rejected" data-i="' + i + '">Reject</button> ';
        if (pend && (mine || ap)) act += '<button class="s" data-a="cancel" data-i="' + i + '">Cancel</button>';
        const by = x.decidedBy && x.status !== 'Pending' ? '<small>' + esc((users.find(u => u.email === x.decidedBy) || {}).name || x.decidedBy) + (x.note ? ': ' + esc(x.note) : '') + '</small>' : '';
        return '<tr class="ar ' + LS[x.status] + '"><td style="white-space:nowrap">' + fDay(String(x.createdAt).slice(0, 10)) + '</td>' + (many ? '<td class="l">' + esc(x.name) + '<small>' + esc(x.empId) + '</small></td>' : '') + '<td><b>' + esc(x.type) + '</b></td><td style="white-space:nowrap">' + lRange(x) + '</td><td>' + x.days + '</td><td class="l">' + esc(x.reason) + '</td><td>' + esc(x.contact) + '</td><td><span class="sp">' + x.status + '</span>' + by + '</td><td style="white-space:nowrap">' + act + '</td></tr>'; }).join('') + '</tbody></table></div></div>' + pgHTML(pgn)
      : '<div class="box empty">No leave applications.</div>');
  document.querySelectorAll('.chip[data-s]').forEach(c => c.onclick = () => { LF.s = c.dataset.s; LF.p = 1; window.redraw(); });
  document.querySelectorAll('button[data-a]').forEach(b => b.onclick = async () => {
    const x = shown[+b.dataset.i], k = b.dataset.a;
    if (k === 'cancel') { if (await ask('Cancel this leave application?', 'Cancel application', true)) act(() => call('leaveCancel', { id: x.id }), 'Application cancelled'); return; }
    if (await ask((k === 'Approved' ? 'Approve ' : 'Reject ') + x.name + '\u2019s ' + x.type + (k === 'Approved' ? '? Those days become Leave in attendance.' : '?'), k === 'Approved' ? 'Approve' : 'Reject', k === 'Rejected')) act(() => call('leaveDecide', { id: x.id, decision: k }), 'Application ' + k.toLowerCase());
  });
}

/* add / delete leave types from the website */
function typesForm() {
  const draw = () => {
    $('#mb').innerHTML = '<h3>Leave types</h3><div class="mu" style="margin-bottom:10px">Add a new type or remove one. Applications that already used a type keep it.</div>' +
      '<div style="max-height:260px;overflow:auto">' + LT.map((t, i) => '<div class="bar" style="margin:0;padding:8px 0;border-bottom:1px solid var(--bd)"><span>' + esc(t) + '</span><button class="s d" data-i="' + i + '">Delete</button></div>').join('') + '</div>' +
      '<label>New leave type</label><input id="t1" maxlength="40" placeholder="e.g. Compensatory Leave"><div id="me" class="err" style="margin-top:8px"></div><div class="end"><button onclick="closeM()">Close</button><button class="p" id="ta">Add type</button></div>';
    $('#ta').onclick = () => run('leaveTypeAdd', { name: val('t1') });
    document.querySelectorAll('#mb button[data-i]').forEach(b => b.onclick = async () => { if (await ask('Delete the leave type "' + LT[+b.dataset.i] + '"?', 'Delete', true)) run('leaveTypeDel', { name: LT[+b.dataset.i] }); });
  };
  const run = async (a, p) => {
    try { await call(a, p); LT = (await call('leaveData')).types; draw(); if (window.onTypes) window.onTypes(); toast(a === 'leaveTypeAdd' ? 'Leave type added' : 'Leave type deleted'); }
    catch (e) { const m = $('#me'); if (m) m.textContent = e.message; else toast(e.message, 'err'); }
  };
  modal(''); draw();
}


/* who receives the leave email: To, CC, on/off, test mail */
async function mailForm() {
  const stop = loading('Loading'); let m;
  try { m = (await call('leaveData')).mail || {}; } finally { stop(); }
  modal('<h3>Leave email settings</h3><div class="mu" style="margin-bottom:6px">Every leave application is emailed automatically to the people below. Separate emails with a comma.</div>' +
    '<label class="ck"><input type="checkbox" id="m0"' + (m.enabled === false ? '' : ' checked') + '> Send the email automatically when someone applies</label>' +
    '<label>To</label><textarea id="m1" rows="2" placeholder="hr@company.com, manager@company.com">' + esc(m.to || '') + '</textarea>' +
    '<label>CC</label><textarea id="m2" rows="2" placeholder="boss@company.com">' + esc(m.cc || '') + '</textarea>' +
    '<label class="ck"><input type="checkbox" id="m3"' + (m.ccSelf ? ' checked' : '') + '> Also CC the person who applies</label>' +
    '<div class="mu" style="margin-top:6px">Replies go to the person who applied. The email is sent from the Google account that owns the Apps Script.</div>' +
    '<div class="end"><button onclick="closeM()">Cancel</button><button id="mt">Send test to me</button><button class="p" id="sv">Save</button></div>');
  const body = () => ({ enabled: $('#m0').checked, to: val('m1'), cc: val('m2'), ccSelf: $('#m3').checked });
  $('#sv').onclick = () => submit('leaveMailSave', body(), 'Email settings saved');
  $('#mt').onclick = async () => { const back = busy($('#mt'), 'Sending...'); try { const r = await call('leaveMailTest'); toast('Test email sent to ' + r.sentTo); } catch (e) { $('#me').textContent = e.message; } back(); };
}