/* Attendance pages: Attendance List, Out Time, Lunch Break. Server times are Asia/Dhaka and are the only source of truth. */
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const p2 = n => ('0' + n).slice(-2);
const dh = () => { const o = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(x => o[x.type] = x.value); return { date: o.year + '-' + o.month + '-' + o.day, time: o.hour + ':' + o.minute + ':' + o.second }; };
const tm = t => { const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(t || ''); return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) : null; };
const fT = (t, sec) => { const m = /^(\d{2}):(\d{2}):?(\d{2})?/.exec(t || ''); if (!m) return ''; let h = +m[1]; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return p2(h) + ':' + m[2] + (sec ? ':' + (m[3] || '00') : '') + ' ' + ap; };
const fD = s => { s = Math.max(0, Math.round(s / 60)); const h = Math.floor(s / 60), m = s % 60; return h ? h + 'h ' + p2(m) + 'm' : m + 'm'; };
const fC = s => { s = Math.max(0, Math.round(s)); return p2(Math.floor(s / 3600)) + ':' + p2(Math.floor(s % 3600 / 60)) + ':' + p2(s % 60); };
const dObj = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const fDay = s => { const d = dObj(s); return p2(d.getDate()) + ' ' + MON[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); };
const lunchSec = r => r && r.lunchStart && r.lunchEnd ? Math.max(0, tm(r.lunchEnd) - tm(r.lunchStart)) : null;
const workSec = r => r && r.inTime && r.outTime ? Math.max(0, tm(r.outTime) - tm(r.inTime) - (lunchSec(r) || 0)) : null;
const outOpen = () => dh().time.slice(0, 5) >= (attCfg.end || '00:00');
const startOf = e => { const u = users.find(x => x.email === e) || {}, a = attCfg.trackFrom || '0000-00-00', j = /^\d{4}-\d{2}-\d{2}$/.test(u.joiningDate || '') ? u.joiningDate : ''; return j && j > a ? j : a; };
const myToday = () => att.find(x => x.email === me.email && x.date === dh().date) || null;
const attFrom = () => { const d = dh().date, y = +d.slice(0, 4), m = +d.slice(5, 7); return (m === 1 ? (y - 1) + '-12' : y + '-' + p2(m - 1)) + '-01'; };
const greet = () => { const h = +dh().time.slice(0, 2); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const TICK = [];
function startTick() { clearInterval(window._ct); const f = () => { if (!$('#clk')) { clearInterval(window._ct); return; } const n = dh(); $('#clk').textContent = fT(n.time, true); TICK.forEach(g => g(n)); }; f(); window._ct = setInterval(f, 1000); }

/* what a person's day looks like. Every date of the month is a row. Only what people really recorded is shown; nothing is invented. */
function dayInfo(date, email, recs) {
  const r = recs.find(x => x.date === date && x.email === email), h = recs.find(x => x.date === date && x.email === '*'), t = dh().date;
  const wk = attCfg.weekend.indexOf(dObj(date).getDay()) > -1; let s, rem = '';
  if (r && (r.status === 'Leave' || r.status === 'Absent')) { s = r.status; rem = r.remarks; }
  else if (r && r.inTime) { s = 'Present'; rem = r.remarks || (h ? h.remarks : ''); }
  else if (r && r.status === 'Holiday') { s = 'Holiday'; rem = r.remarks; }
  else if (h) { s = 'Holiday'; rem = h.remarks; }
  else if (wk) { s = 'Weekend'; rem = r ? r.remarks : ''; }
  else if (date === t) s = 'Pending';
  else if (date < t && date >= startOf(email) && ((users.find(x => x.email === email) || {}).att || recs.some(x => x.email === email && (x.inTime || x.status)))) { s = 'Absent'; rem = r ? r.remarks : ''; } // not ticked = absent
  else { s = 'None'; rem = r ? r.remarks : ''; }
  return { date: date, email: email, s: s, rem: rem || '', r: r || null, late: r && r.inTime ? Number(r.late) || 0 : 0, fut: date > t };
}
const SC = { Present: 'ok', Weekend: 'mu', Leave: 'er', Holiday: 'wn', Absent: 'er', Pending: 'ac', None: 'no' };
const lab = x => x.s === 'Pending' ? 'Today' : x.s === 'None' ? '' : x.s;
async function monthRecs(m) {
  if (m + '-01' >= attFrom()) return att.filter(x => x.date.slice(0, 7) === m);
  if (!MC[m]) { const stop = loading('Loading month'); try { MC[m] = (await call('attMonth', { month: m })).records; } finally { stop(); } }
  return MC[m];
}
let MC = {}, CUR = [];

/* ---------- Attendance List ---------- */
const AF = { m: '', who: '', s: 'all', n: 150, open: false, focus: '', scroll: false };
function hero() {
  const r = myToday(), canIn = can('att_checkin'); if (!canIn && !r) return '';
  const r0 = r || {}, lt = Number(r0.late) || 0, lu = lunchSec(r0), run = r0.lunchStart && !r0.lunchEnd, tile = (l, v, x, id) => '<div class="ht"><span>' + l + '</span><b' + (id ? ' id="' + id + '"' : '') + '>' + (v || '--:--') + '</b>' + (x ? '<em>' + x + '</em>' : '') + '</div>';
  let btn = '', note = '';
  if (!r0.inTime) { if (canIn) btn = '<button class="p big" id="ci">Check in</button>'; }
  else if (r0.outTime) note = '<div class="msg">You are done for today. See you tomorrow.</div>';
  else {
    if (run && can('att_lunch')) btn += '<button class="p big" id="le">End lunch</button>';
    else if (!r0.lunchStart && can('att_lunch')) btn += '<button class="big" id="ls">Start lunch</button>';
    if (!run && can('att_out') && outOpen()) btn += '<button class="out big" id="co">Check out</button>';
    if (!run && can('att_out') && !outOpen()) note = '<div class="msg">Out time opens at ' + fT(attCfg.end) + '.</div>';
    if (run && can('att_out')) note = '<div class="msg">End your lunch to check out.</div>';
  }
  return '<div class="hero"><div><small>' + greet() + ', ' + esc(me.name.split(' ')[0]) + '</small><div class="clk" id="clk"></div><div class="hd">' + DOW[dObj(dh().date).getDay()] + ', ' + fDay(dh().date) + ' &middot; Dhaka time</div>' + note + '</div>' +
    '<div class="hr">' + tile('IN time', fT(r0.inTime), lt ? fD(lt * 60) + ' late' : r0.inTime ? 'On time' : '') + tile('Lunch', run ? '00:00' : lu != null ? fD(lu) : '', run ? 'running' : '', run ? 'lt' : '') + tile('Out time', fT(r0.outTime)) + (btn ? '<div class="hb">' + btn + '</div>' : '') + '</div></div>';
}
function heroBind() {
  const r = myToday() || {};
  TICK.length = 0;
  if (r.lunchStart && !r.lunchEnd) TICK.push(n => { const e = Math.max(0, tm(n.time) - tm(r.lunchStart)); if ($('#lt')) $('#lt').textContent = Math.floor(e / 60) + ':' + p2(e % 60); });
  if (r.inTime && !r.outTime && can('att_out') && !outOpen()) TICK.push(n => { if (outOpen()) window.redraw(); });
  startTick();
  if ($('#ci')) $('#ci').onclick = () => act(() => call('attIn'), 'Checked in. Have a great day!');
  if ($('#ls')) $('#ls').onclick = () => act(() => call('attLunch', { op: 'start' }), 'Lunch break started');
  if ($('#le')) $('#le').onclick = () => act(() => call('attLunch', { op: 'end' }), 'Lunch break ended');
  if ($('#co')) $('#co').onclick = async () => { if (await ask('Record your out time now? You cannot change it afterwards.', 'Check out')) act(() => call('attOut'), 'Checked out. See you tomorrow!'); };
}
async function pgList() {
  const t = dh(), all = can('att_view_all'); if (!AF.m) AF.m = t.date.slice(0, 7); if (!AF.who) AF.who = all ? '*' : me.email; if (!all) AF.who = me.email;
  const recs = await monthRecs(AF.m), y = +AF.m.slice(0, 4), mo = +AF.m.slice(5, 7), days = new Date(y, mo, 0).getDate(), many = AF.who === '*';
  const known = e => recs.some(r => r.email === e && (r.inTime || r.status)), tracked = all ? users.filter(u => u.active && (u.att || known(u.email) || (u.email === me.email && can('att_checkin')))) : users.filter(u => u.email === me.email);
  const ppl = many ? tracked : users.filter(u => u.email === AF.who);
  let list = [];
  ppl.forEach(u => { for (let d = 1; d <= days; d++) { const date = AF.m + '-' + p2(d); if (many && date > t.date) continue; const x = dayInfo(date, u.email, recs); x.name = u.name; list.push(x); } });
  list.sort((a, b) => many ? (a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name)) : (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const isL = x => x.s === 'Present' && x.late > 0, N = f => list.filter(f).length, pr = list.filter(x => x.s === 'Present'), avgIn = pr.length ? pr.reduce((a, x) => a + tm(x.r.inTime), 0) / pr.length : null;
  const chips = [['all', 'All', list.length], ['Present', 'Present', pr.length], ['Late', 'Late', N(isL)], ['Leave', 'Leave', N(x => x.s === 'Leave')], ['Holiday', 'Holiday', N(x => x.s === 'Holiday')], ['Absent', 'Absent', N(x => x.s === 'Absent')]];
  const shown = list.filter(x => AF.s === 'all' || (AF.s === 'Late' ? isL(x) : x.s === AF.s)); CUR = shown;
  const canE = can('att_edit') || can('att_edit_own'), stat = (v, l) => '<div class="stat"><b>' + v + '</b><span>' + l + '</span></div>';
  const lim = new Date(+t.date.slice(0, 4), +t.date.slice(5, 7), 1), limKey = lim.getFullYear() + '-' + p2(lim.getMonth() + 1), nx = new Date(y, mo, 1), nm2 = nx.getFullYear() + '-' + p2(nx.getMonth() + 1), pv = new Date(y, mo - 2, 1), pm2 = pv.getFullYear() + '-' + p2(pv.getMonth() + 1);
  let h = hero() + '<div class="bar"><div style="display:block"><h2>Attendance</h2><div class="mu">' + (many ? 'Everyone' : esc(nm(AF.who))) + ' &middot; ' + MON[mo - 1] + ' ' + y + '</div></div><div>' + (can('att_mark') ? '<button onclick="markForm()">Mark leave / holiday</button>' : '') + (can('att_export') ? '<button onclick="exportCsv()">Download CSV</button>' : '') + '</div></div>' +
    '<div class="stats">' + stat(pr.length, 'Present') + stat(pr.length ? Math.round((pr.length - N(isL)) * 100 / pr.length) + '%' : '-', 'On time') + stat(N(isL), 'Late') + stat(N(x => x.s === 'Leave'), 'Leave') + stat(N(x => x.s === 'Absent'), 'Absent') + stat(avgIn == null ? '-' : fT(p2(Math.floor(avgIn / 3600)) + ':' + p2(Math.floor(avgIn % 3600 / 60))), 'Average IN') + '</div>' +
    '<div class="cal"><div class="atb" style="margin:0 0 14px"><div class="mnav"><button id="mp" aria-label="Previous month">&lsaquo;</button><b>' + MON[mo - 1] + ' ' + y + '</b><button id="mn" aria-label="Next month"' + (nm2 <= limKey ? '' : ' disabled') + '>&rsaquo;</button></div>' + (AF.m !== t.date.slice(0, 7) ? '<button class="s" id="mt">This month</button>' : '') +
    (all ? '<select id="aw"><option value="*">Everyone</option>' + tracked.slice().sort((a, b) => a.name.localeCompare(b.name)).map(u => '<option value="' + esc(u.email) + '"' + (u.email === AF.who ? ' selected' : '') + '>' + esc(u.name) + '</option>').join('') + '</select>' : '') +
    '<button class="p" id="vw" style="margin-left:auto">' + (AF.open ? 'Hide attendance' : 'View attendance') + '</button></div>' + calH(recs, ppl, many, y, mo, days, t) +
    '<div class="lgd"><span class="ok">Present</span><span class="wn2">Late</span><span class="er">Leave / Absent</span><span class="wn">Holiday</span><span class="mu">Weekend</span></div></div>';
  if (AF.open) {
    h += '<div id="sheet" class="sheet"><div class="bar" style="margin-bottom:10px"><div style="display:block"><h3 style="margin:0">Attendance sheet</h3><div class="mu">' + MON[mo - 1] + ' ' + y + (many ? ' &middot; everyone' : ' &middot; ' + esc(nm(AF.who))) + '</div></div><div class="chips">' + chips.map(c => '<button class="chip' + (AF.s === c[0] ? ' on' : '') + '" data-s="' + c[0] + '">' + c[1] + '<b>' + c[2] + '</b></button>').join('') + '</div></div>' +
      (shown.length ? '<div class="aw"><div class="am">' + MON[mo - 1] + '</div><div class="at"><table class="att"><thead><tr><th>Date</th><th>Attend</th><th>Name</th><th>Status</th><th>Remarks</th><th>IN time</th><th>Out time</th><th>Lunch break</th><th>Late</th>' + (canE ? '<th></th>' : '') + '</tr></thead><tbody>' + shown.slice(0, AF.n).map((x, i) => rowH(x, i, canE)).join('') + '</tbody></table></div></div>' +
        (shown.length > AF.n ? '<div style="text-align:center;margin-top:12px"><button id="more">Show more (' + (shown.length - AF.n) + ')</button></div>' : '') : '<div class="box empty">Nothing to show.</div>') + '</div>';
  }
  $('#main').innerHTML = h;
  heroBind();
  $('#mp').onclick = () => { AF.m = pm2; AF.n = 150; window.redraw(); };
  $('#mn').onclick = () => { AF.m = nm2; AF.n = 150; window.redraw(); };
  if ($('#mt')) $('#mt').onclick = () => { AF.m = t.date.slice(0, 7); window.redraw(); };
  if ($('#aw')) $('#aw').onchange = e => { AF.who = e.target.value; AF.n = 150; window.redraw(); };
  $('#vw').onclick = () => { AF.open = !AF.open; AF.focus = ''; AF.scroll = AF.open; window.redraw(); };
  document.querySelectorAll('.cd').forEach(c => { const go = () => { AF.open = true; AF.focus = c.dataset.d; AF.n = 1000; AF.s = 'all'; AF.scroll = true; window.redraw(); }; c.onclick = go; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
  document.querySelectorAll('.chip[data-s]').forEach(c => c.onclick = () => { AF.s = c.dataset.s; AF.n = 150; window.redraw(); });
  if ($('#more')) $('#more').onclick = () => { AF.n += 150; window.redraw(); };
  if (AF.scroll) { AF.scroll = false; const row = AF.focus && document.querySelector('tr[data-d="' + AF.focus + '"]'), el = row || $('#sheet'); if (el && el.scrollIntoView) { el.scrollIntoView({ behavior: 'smooth', block: row ? 'center' : 'start' }); if (row) row.classList.add('fl'); } }
}
/* the month as a calendar: tap a day to open that day in the sheet below */
function calH(recs, ppl, many, y, mo, days, t) {
  const first = new Date(y, mo - 1, 1).getDay(), W = attCfg.weekend; let c = DOW.map((d, i) => '<div class="cw' + (W.indexOf(i) > -1 ? ' wk' : '') + '">' + d + '</div>').join('') + '<div></div>'.repeat(first);
  for (let d = 1; d <= days; d++) {
    const date = AF.m + '-' + p2(d), wk = W.indexOf(new Date(y, mo - 1, d).getDay()) > -1; let cls, sub = '';
    if (many) {
      const h = recs.find(x => x.date === date && x.email === '*'), inn = ppl.filter(u => recs.some(x => x.date === date && x.email === u.email && x.inTime && x.status !== 'Leave')).length, lv = ppl.filter(u => recs.some(x => x.date === date && x.email === u.email && x.status === 'Leave')).length;
      cls = h ? 'wn' : wk ? 'mu' : inn ? 'ok' : 'no'; sub = h ? esc(h.remarks || 'Holiday') : wk && !inn ? 'Weekend' : (inn ? inn + ' in' : '') + (lv ? (inn ? ', ' : '') + lv + ' leave' : '');
    } else {
      const x = ppl[0] ? dayInfo(date, ppl[0].email, recs) : { s: 'None', r: null, rem: '', late: 0 }; cls = x.s === 'Present' && x.late > 0 ? 'wn2' : SC[x.s];
      sub = x.s === 'Present' ? fT(x.r.inTime).replace(' ', '') + (x.late > 0 ? '<i>Late</i>' : '') : x.s === 'Leave' || x.s === 'Absent' || x.s === 'Holiday' ? esc(x.rem || x.s) : x.s === 'Weekend' ? 'Weekend' : '';
    }
    c += '<div class="cd ' + cls + (date === t.date ? ' td' : '') + (date > t.date ? ' fut' : '') + '" data-d="' + date + '" tabindex="0" role="button" aria-label="' + fDay(date) + '"><b>' + d + '</b><span>' + sub + '</span></div>';
  }
  return '<div class="cal7">' + c + '</div>';
}
function rowH(x, i, canE) {
  const c = SC[x.s], r = x.r || {}, lu = lunchSec(r), over = lu != null && lu > attCfg.lunchMin * 60, pre = x.s === 'Present', tick = x.email === me.email && x.date === dh().date && !r.inTime && x.s !== 'Leave' && can('att_checkin');
  const lunch = !r.lunchStart && r.outTime ? '<span class="mu">No lunch break</span>' : r.lunchStart && !r.lunchEnd ? '<span class="pill wn">On lunch</span>' : lu != null ? '<div class="lc' + (over ? ' over' : '') + '"><b>' + fD(lu) + (over ? ' (+' + fD(lu - attCfg.lunchMin * 60) + ')' : '') + '</b><small>' + fT(r.lunchStart) + ' - ' + fT(r.lunchEnd) + '</small></div>' : '';
  const late = pre ? (x.late > 0 ? '<span class="pill wn">' + fD(x.late * 60) + ' late</span>' : '<span class="pill ok">On time</span>') : '';
  return '<tr data-d="' + x.date + '" class="ar r-' + c + (x.s === 'Absent' ? ' ab' : '') + (x.fut ? ' fut' : '') + '"><td style="white-space:nowrap">' + fDay(x.date) + '<small>' + DOW[dObj(x.date).getDay()] + '</small></td><td>' + (tick ? '<span class="ck2 tick" role="checkbox" aria-checked="false" tabindex="0" title="Tick to mark your attendance" onclick="tickIn()" onkeydown="if(event.key===\'Enter\'||event.key===\' \')tickIn()"></span>' : '<span class="ck2' + (pre ? ' on' : '') + '">' + (pre ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '') + '</span>') + '</td><td class="l">' + who(x.name) + '</td><td><span class="sp">' + lab(x) + '</span></td><td>' + esc(x.rem) + '</td><td>' + (pre ? '<b>' + fT(r.inTime) + '</b>' : r.inTime ? fT(r.inTime) : '') + '</td><td>' + fT(r.outTime) + '</td><td>' + lunch + '</td><td>' + late + '</td>' + (canE ? '<td>' + (mayEdit(x) ? '<button class="s" onclick="editRow(' + i + ')">Edit</button>' : '') + '</td>' : '') + '</tr>';
}
const mayEdit = x => can('att_edit') || (can('att_edit_own') && x.email === me.email && x.date <= dh().date && (dObj(dh().date) - dObj(x.date)) / 86400000 <= (attCfg.editDays || 7));
async function tickIn() { if (await ask('Mark your attendance for today? Your IN time is recorded now. You can fix it later from Edit.', 'Yes, mark attendance')) act(() => call('attIn'), 'Attendance marked. Have a great day!'); }
function editRow(i) {
  const x = CUR[i], r = x.r || {}, v = t => esc(String(t || '').slice(0, 5)), full = can('att_edit');
  modal('<h3>Edit attendance</h3><div class="mu">' + esc(x.name) + ' &middot; ' + fDay(x.date) + '</div><div class="row"><div><label>IN time</label><input type="time" id="e1" value="' + v(r.inTime) + '"></div>' + (full ? '<div><label>Out time</label><input type="time" id="e2" value="' + v(r.outTime) + '"></div>' : '') + '</div>' +
    (full ? '<div class="row"><div><label>Lunch start</label><input type="time" id="e3" value="' + v(r.lunchStart) + '"></div><div><label>Lunch end</label><input type="time" id="e4" value="' + v(r.lunchEnd) + '"></div></div>' : '') +
    '<label>Remarks <span class="mu">(optional)</span></label><input id="e5" maxlength="200" value="' + esc(r.remarks) + '">' + (full ? '' : '<div class="mu" style="margin-top:8px">Lunch and out time are recorded from the Lunch Break and Out Time menus.</div>') +
    '<div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Save</button></div>');
  $('#sv').onclick = () => { MC = {}; submit('attEdit', { date: x.date, email: x.email, inTime: val('e1'), outTime: full ? val('e2') : '', lunchStart: full ? val('e3') : '', lunchEnd: full ? val('e4') : '', remarks: val('e5') }, 'Attendance saved'); };
}
function markForm() {
  const t = dh().date;
  modal('<h3>Mark leave or holiday</h3><label>Who</label><select id="k1"><option value="*">Everyone (holiday)</option>' + users.filter(u => u.active).map(u => '<option value="' + esc(u.email) + '">' + esc(u.name) + '</option>').join('') + '</select>' +
    '<label>What</label><select id="k2"><option value="Holiday">Holiday</option><option value="Leave">Leave</option><option value="Absent">Absent</option><option value="">Clear the mark</option></select>' +
    '<div class="row"><div><label>From</label><input type="date" id="k3" value="' + t + '"></div><div><label>To</label><input type="date" id="k4" value="' + t + '"></div></div>' +
    '<label>Remarks <span class="mu">(e.g. Durga Puja, EL-3)</span></label><input id="k5" maxlength="200"><div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Save</button></div>');
  $('#k3').onchange = () => { if (val('k4') < val('k3')) $('#k4').value = val('k3'); };
  $('#sv').onclick = () => { if (val('k1') === '*' && val('k2') && val('k2') !== 'Holiday') { $('#me').textContent = 'Only a holiday can be set for everyone. Pick a person for Leave or Absent.'; return; } MC = {}; submit('attMark', { email: val('k1'), status: val('k2'), from: val('k3'), to: val('k4'), remarks: val('k5') }, 'Saved'); };
}
function exportCsv() {
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', r = ['Date,Name,Status,Remarks,IN time,Out time,Lunch (min),Late (min)'];
  CUR.forEach(x => { const rc = x.r || {}, lu = lunchSec(rc); r.push([x.date, x.name, lab(x), x.rem, fT(rc.inTime), fT(rc.outTime), lu == null ? '' : Math.round(lu / 60), x.s === 'Present' ? x.late : ''].map(q).join(',')); });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + r.join('\n')], { type: 'text/csv' })); a.download = 'attendance-' + AF.m + '.csv'; document.body.appendChild(a); a.click(); a.remove();
}

/* last 7 days of my own record (used by the Out Time and Lunch pages) */
function recent(cols) {
  const out = [], t = dObj(dh().date);
  for (let i = 0; i < 21 && out.length < 7; i++) { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i), s = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), x = dayInfo(s, me.email, att); if (x.s !== 'Weekend' && x.s !== 'Pending' && x.s !== 'None') out.push(x); }
  if (!out.length) return '';
  return '<h3 style="margin:22px 0 10px">Last few days</h3><div class="aw"><div class="at"><table class="att sm"><thead><tr><th>Date</th>' + cols.map(c => '<th>' + c[0] + '</th>').join('') + '</tr></thead><tbody>' +
    out.map(x => '<tr class="ar r-' + SC[x.s] + '"><td style="white-space:nowrap">' + fDay(x.date) + '<small>' + DOW[dObj(x.date).getDay()] + '</small></td>' + cols.map(c => '<td>' + c[1](x) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></div>';
}

/* ---------- Out Time ---------- */
async function pgOut() {
  const r = myToday() || {}, lunchOpen = r.lunchStart && !r.lunchEnd;
  let body;
  if (!r.inTime) body = '<div class="msg">You have not checked in today, so there is no out time to record.</div>' + (can('att_checkin') ? '<button class="p big" id="ci" style="margin-top:14px">Check in now</button>' : '');
  else if (r.outTime) body = '<div class="msg">You have left the office. See you tomorrow.</div>';
  else if (lunchOpen) body = '<div class="msg">Your lunch break is still running. End it before you check out.</div>' + (can('att_lunch') ? '<div class="acts"><a class="btn s" href="lunch.html">Go to lunch break</a></div>' : '');
  else if (!outOpen()) body = '<div class="msg">Out time opens at ' + fT(attCfg.end) + '. Come back after office hours to check out.</div>';
  else body = '<button class="out big" id="co" style="margin-top:14px">Check out and leave office</button>';
  const tile = (l, v, id) => '<div class="ht"><span>' + l + '</span><b' + (id ? ' id="' + id + '"' : '') + '>' + (v || '--:--') + '</b></div>';
  $('#main').innerHTML = '<div class="bar"><div style="display:block"><h2>Out Time</h2><div class="mu">Record the time you leave the office</div></div></div>' +
    '<div class="hero"><div><small>' + greet() + ', ' + esc(me.name.split(' ')[0]) + '</small><div class="clk" id="clk"></div><div class="hd">' + DOW[dObj(dh().date).getDay()] + ', ' + fDay(dh().date) + ' &middot; Dhaka time</div>' + body + '</div>' +
    '<div class="hr">' + tile('IN time', fT(r.inTime)) + tile('Lunch', lunchSec(r) != null ? fD(lunchSec(r)) : '') + tile('Out time', fT(r.outTime)) + tile(r.outTime ? 'Worked' : 'Worked so far', workSec(r) != null ? fD(workSec(r)) : '', 'wk') + '</div></div>' +
    recent([['IN time', x => fT(x.r && x.r.inTime)], ['Out time', x => fT(x.r && x.r.outTime)], ['Worked', x => workSec(x.r) != null ? fD(workSec(x.r)) : '']].map(c => c));
  TICK.length = 0;
  if (r.inTime && !r.outTime) TICK.push(n => { const base = tm(n.time) - tm(r.inTime), ln = r.lunchStart ? (r.lunchEnd ? tm(r.lunchEnd) : tm(n.time)) - tm(r.lunchStart) : 0; if ($('#wk')) $('#wk').textContent = fC(Math.max(0, base - ln)); });
  if (r.inTime && !r.outTime && !lunchOpen && !outOpen()) TICK.push(n => { if (outOpen()) window.redraw(); });
  startTick();
  if ($('#ci')) $('#ci').onclick = () => act(() => call('attIn'), 'Checked in. Have a great day!');
  if ($('#co')) $('#co').onclick = async () => { if (await ask('Record your out time now? You cannot change it afterwards.', 'Check out')) act(() => call('attOut'), 'Checked out. See you tomorrow!'); };
}

/* ---------- Lunch Break ---------- */
async function pgLunch() {
  const r = myToday() || {}, allow = attCfg.lunchMin * 60, run = r.lunchStart && !r.lunchEnd, done = r.lunchStart && r.lunchEnd, lu = lunchSec(r), C = 2 * Math.PI * 52;
  let note, btn = '';
  if (!r.inTime) note = 'Check in first. Lunch can only be recorded during a working day.';
  else if (r.outTime) note = 'You have already checked out for today.';
  else if (done) note = lu > allow ? 'Lunch is over. You were ' + fD(lu - allow) + ' over the ' + fD(allow) + ' allowed.' : 'Lunch is over. Back to work!';
  else if (run) { note = 'Enjoy your meal. ' + fD(allow) + ' is allowed.'; btn = '<button class="out big" id="le" style="margin-top:14px">End lunch break</button>'; }
  else { note = 'You have ' + fD(allow) + ' for lunch. The timer starts when you press the button.'; btn = '<button class="p big" id="ls" style="margin-top:14px">Start lunch break</button>'; }
  const shownSec = run ? 0 : lu || 0, off = C * (1 - Math.min(1, shownSec / allow));
  $('#main').innerHTML = '<div class="bar"><div style="display:block"><h2>Lunch Break</h2><div class="mu">Start and end your lunch break</div></div></div>' +
    '<div class="hero"><div><small>' + greet() + ', ' + esc(me.name.split(' ')[0]) + '</small><div class="clk" id="clk"></div><div class="hd">' + DOW[dObj(dh().date).getDay()] + ', ' + fDay(dh().date) + ' &middot; Dhaka time</div><div class="msg">' + esc(note) + '</div>' + btn + '</div>' +
    '<div class="hr"><div class="ht"><span>Started</span><b>' + (fT(r.lunchStart) || '--:--') + '</b></div><div class="ht"><span>Ended</span><b>' + (fT(r.lunchEnd) || '--:--') + '</b></div>' +
    '<div class="lw"><svg class="lr" viewBox="0 0 120 120"><circle class="t" cx="60" cy="60" r="52"/><circle class="v' + (lu > allow ? ' over' : '') + '" id="lv" cx="60" cy="60" r="52" stroke-dasharray="' + C + '" stroke-dashoffset="' + off + '"/></svg><div class="ct"><b id="lt">' + (run ? '00:00' : lu != null ? fD(lu) : '--') + '</b><span id="ls2">' + (run ? 'elapsed' : done ? 'taken' : 'of ' + fD(allow)) + '</span></div></div></div></div>' +
    recent([['Started', x => fT(x.r && x.r.lunchStart)], ['Ended', x => fT(x.r && x.r.lunchEnd)], ['Duration', x => { const l = lunchSec(x.r); return l == null ? '' : '<b' + (l > allow ? ' style="color:var(--er)"' : '') + '>' + fD(l) + '</b>'; }]]);
  TICK.length = 0;
  if (run) TICK.push(n => { const e = Math.max(0, tm(n.time) - tm(r.lunchStart)); if ($('#lt')) { $('#lt').textContent = Math.floor(e / 60) + ':' + p2(e % 60); $('#ls2').textContent = e > allow ? 'over by ' + fD(e - allow) : fD(allow - e) + ' left'; const v = $('#lv'); v.style.strokeDashoffset = C * (1 - Math.min(1, e / allow)); v.classList.toggle('over', e > allow); } });
  startTick();
  if ($('#ls')) $('#ls').onclick = () => act(() => call('attLunch', { op: 'start' }), 'Lunch break started');
  if ($('#le')) $('#le').onclick = () => act(() => call('attLunch', { op: 'end' }), 'Lunch break ended');
}
