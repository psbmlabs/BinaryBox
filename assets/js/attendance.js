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
const cfg = d => Object.assign({ start: '09:00', end: '18:00', lunchMin: 60, grace: 0 }, attCfg, (attCfg.months || {})[(d || dh().date).slice(0, 7)] || {}); // office hours that apply on a date
// extra time (seconds) = time before office start + time after office end + the part of the lunch allowance that was not used
const extraSec = r => {
  if (!r || !r.inTime || !r.outTime) return null;
  const c = cfg(r.date), S = tm(c.start), E = tm(c.end), a = tm(r.inTime), o = tm(r.outTime), lu = lunchSec(r);
  return Math.max(0, Math.min(S, o) - a) + Math.max(0, o - Math.max(E, a)) + (lu != null ? Math.max(0, c.lunchMin * 60 - lu) : 0);
};
const liveExtra = (r, now) => !r || !r.inTime ? null : extraSec(Object.assign({}, r, { outTime: r.outTime || now }));
const outOpen = () => dh().time.slice(0, 5) >= cfg().end;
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
  else if (r && r.status === 'Weekend') { s = 'Weekend'; rem = r.remarks; }
  else if (h) { s = 'Holiday'; rem = h.remarks; }
  else if (wk) { s = 'Weekend'; rem = r ? r.remarks : ''; }
  else if (date === t) s = 'Pending';
  else if (date < t && date >= startOf(email) && ((users.find(x => x.email === email) || {}).att || recs.some(x => x.email === email && (x.inTime || x.status)))) { s = 'Absent'; rem = r ? r.remarks : ''; } // not ticked = absent
  else { s = 'None'; rem = r ? r.remarks : ''; }
  return { date: date, email: email, s: s, rem: rem || '', r: r || null, late: r && r.inTime ? Math.max(0, Math.floor(tm(r.inTime) / 60) - Math.floor(tm(cfg(date).start) / 60) - (cfg(date).grace || 0)) : 0, fut: date > t };
}
const SC = { Present: 'ok', Weekend: 'mu', Leave: 'er', Holiday: 'wn', Absent: 'er', Pending: 'ac', None: 'no' };
const isOpen = x => !!(x.r && x.r.status === 'Open' && !x.r.inTime && x.date < dh().date);
const lab = x => x.s === 'Pending' ? 'Today' : x.s === 'None' ? '' : x.s + (isOpen(x) ? ' (unlocked)' : '');
/* One month of attendance. Without "see everyone" the init data already has my days. With it, the month is fetched once, kept in the browser
   and later only the days that changed are fetched (or nothing when nothing changed). A closed month is re-checked every 10 minutes, this month every 20 seconds, and at once after you change something. */
async function monthRecs(m) {
  if (!can('att_view_all') && m + '-01' >= attFrom()) return att.filter(x => x.date.slice(0, 7) === m);
  let c = MC[m] || ((pgGet('att:' + m, 0, true) || {}).d || null);
  const closed = m < dh().date.slice(0, 7);
  if (c && MCT[m] && MCT[m] > bustT() && Date.now() - MCT[m] < (closed ? 600000 : 20000)) return c.records;
  const stop = c ? () => {} : loading('Loading month');
  try {
    const r = await call('attMonth', c ? { month: m, ver: c.ver, since: c.stamp } : { month: m });
    if (r.same) c.ver = r.ver;
    else if (r.delta) {
      const map = {}; c.records.forEach(x => map[x.date + '|' + x.email] = x); r.records.forEach(x => map[x.date + '|' + x.email] = x);
      const recs = Object.keys(map).map(k => map[k]);
      if (recs.length === r.total) c = { ver: r.ver, stamp: r.stamp || c.stamp, records: recs };
      else { const f = await call('attMonth', { month: m }); c = { ver: f.ver, stamp: f.stamp, records: f.records }; } // a day was removed: load the month again
    } else c = { ver: r.ver, stamp: r.stamp, records: r.records };
    MC[m] = c; MCT[m] = Date.now(); pgSet('att:' + m, c);
  } finally { stop(); }
  return c.records;
}
let MC = {}, MCT = {}, CUR = [];

/* ---------- Attendance List ---------- */
const AF = { m: '', who: '', s: 'all', n: 150, open: false, focus: '', scroll: false };
function hero() {
  const r = myToday(), canIn = can('att_checkin'); if (!canIn && !r) return '';
  const r0 = r || {}, ex = liveExtra(r0, dh().time), lt = Number(r0.late) || 0, lu = lunchSec(r0), run = r0.lunchStart && !r0.lunchEnd, tile = (l, v, x, id) => '<div class="ht"><span>' + l + '</span><b' + (id ? ' id="' + id + '"' : '') + '>' + (v || '--:--') + '</b>' + (x ? '<em>' + x + '</em>' : '') + '</div>';
  let btn = '', note = '';
  if (!r0.inTime) { if (canIn) btn = '<button class="p big" id="ci">Check in</button>'; }
  else if (r0.outTime) note = '<div class="msg">You are done for today. See you tomorrow.</div>';
  else {
    if (run && can('att_lunch')) btn += '<button class="p big" id="le">End lunch</button>';
    else if (!r0.lunchStart && can('att_lunch')) btn += '<button class="big" id="ls">Start lunch</button>';
    if (!run && can('att_out') && outOpen()) btn += '<button class="out big" id="co">Check out</button>';
    if (!run && can('att_out') && !outOpen()) note = '<div class="msg">Out time opens at ' + fT(cfg().end) + '.</div>';
    if (run && can('att_out')) note = '<div class="msg">End your lunch to check out.</div>';
  }
  return '<div class="hero"><div><small>' + greet() + ', ' + esc(me.name.split(' ')[0]) + '</small><div class="clk" id="clk"></div><div class="hd">' + DOW[dObj(dh().date).getDay()] + ', ' + fDay(dh().date) + ' &middot; Dhaka time</div>' + note + '</div>' +
    '<div class="hr">' + tile('IN time', fT(r0.inTime), lt ? fD(lt * 60) + ' late' : r0.inTime ? 'On time' : '') + tile('Lunch', run ? '00:00' : lu != null ? fD(lu) : '', run ? 'running' : '', run ? 'lt' : '') + tile('Out time', fT(r0.outTime)) + tile('Extra time', ex == null ? '' : fD(ex), '', 'xt') + (btn ? '<div class="hb">' + btn + '</div>' : '') + '</div></div>';
}
function heroBind() {
  const r = myToday() || {};
  TICK.length = 0;
  if (r.lunchStart && !r.lunchEnd) TICK.push(n => { const e = Math.max(0, tm(n.time) - tm(r.lunchStart)); if ($('#lt')) $('#lt').textContent = Math.floor(e / 60) + ':' + p2(e % 60); });
  if (r.inTime && !r.outTime && can('att_out') && !outOpen()) TICK.push(n => { if (outOpen()) window.redraw(); });
  if (r.inTime && !r.outTime) TICK.push(n => { if ($('#xt')) $('#xt').textContent = fD(liveExtra(r, n.time)); });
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
  if (AF.focus) { const k = shown.findIndex(x => x.date === AF.focus); if (k > -1) (PGS.att || (PGS.att = { p: 1, sig: '' })).p = Math.floor(k / PAGE_SIZE) + 1; }
  const pg = pgSlice('att', shown, AF.m + '|' + AF.who + '|' + AF.s + '|' + (AF.focus ? 'f' + AF.focus : ''));
  const canE = can('att_edit') || can('att_edit_own'), stat = (v, l) => '<div class="stat"><b>' + v + '</b><span>' + l + '</span></div>';
  const lim = new Date(+t.date.slice(0, 4), +t.date.slice(5, 7), 1), limKey = lim.getFullYear() + '-' + p2(lim.getMonth() + 1), nx = new Date(y, mo, 1), nm2 = nx.getFullYear() + '-' + p2(nx.getMonth() + 1), pv = new Date(y, mo - 2, 1), pm2 = pv.getFullYear() + '-' + p2(pv.getMonth() + 1);
  let h = hero() + '<div class="bar"><div style="display:block"><h2>Attendance</h2><div class="mu">' + (many ? 'Everyone' : esc(nm(AF.who))) + ' &middot; ' + MON[mo - 1] + ' ' + y + '</div></div><div>' + (can('att_settings') ? '<button onclick="cfgForm()">Office hours</button>' : '') + (can('att_mark') ? '<button onclick="markForm()">Mark leave / holiday</button>' : '') + (can('att_export') ? '<button onclick="exportCsv()">Download CSV</button>' : '') + '</div></div>' +
    '<div class="stats">' + stat(pr.length, 'Present') + stat(pr.length ? Math.round((pr.length - N(isL)) * 100 / pr.length) + '%' : '-', 'On time') + stat(N(isL), 'Late') + stat(N(x => x.s === 'Leave'), 'Leave') + stat(N(x => x.s === 'Absent'), 'Absent') + stat(avgIn == null ? '-' : fT(p2(Math.floor(avgIn / 3600)) + ':' + p2(Math.floor(avgIn % 3600 / 60))), 'Average IN') + '</div>' +
    '<div class="cal"><div class="atb" style="margin:0 0 14px"><div class="mnav"><button id="mp" aria-label="Previous month">&lsaquo;</button><b>' + MON[mo - 1] + ' ' + y + '</b><button id="mn" aria-label="Next month"' + (nm2 <= limKey ? '' : ' disabled') + '>&rsaquo;</button></div>' + (AF.m !== t.date.slice(0, 7) ? '<button class="s" id="mt">This month</button>' : '') +
    (all ? '<select id="aw"><option value="*">Everyone</option>' + tracked.slice().sort((a, b) => a.name.localeCompare(b.name)).map(u => '<option value="' + esc(u.email) + '"' + (u.email === AF.who ? ' selected' : '') + '>' + esc(u.name) + '</option>').join('') + '</select>' : '') +
    '<button class="p" id="vw" style="margin-left:auto">' + (AF.open ? 'Hide attendance' : 'View attendance') + '</button></div>' + calH(recs, ppl, many, y, mo, days, t) +
    '<div class="lgd"><span class="ok">Present</span><span class="wn2">Late</span><span class="er">Leave / Absent</span><span class="wn">Holiday</span><span class="mu">Weekend</span></div></div>';
  if (AF.open) {
    h += '<div id="sheet" class="sheet"><div class="bar" style="margin-bottom:10px"><div style="display:block"><h3 style="margin:0">Attendance sheet</h3><div class="mu">' + MON[mo - 1] + ' ' + y + (many ? ' &middot; everyone' : ' &middot; ' + esc(nm(AF.who))) + '</div></div><div class="chips">' + chips.map(c => '<button class="chip' + (AF.s === c[0] ? ' on' : '') + '" data-s="' + c[0] + '">' + c[1] + '<b>' + c[2] + '</b></button>').join('') + '</div></div>' +
      (shown.length ? '<div class="aw"><div class="am">' + MON[mo - 1] + '</div><div class="at"><table class="att"><thead><tr><th>Date</th><th>Attend</th><th>Name</th><th>Status</th><th>Remarks</th><th>IN time</th><th>Out time</th><th>Lunch break</th><th>Late</th><th>Extra time</th>' + (canE ? '<th></th>' : '') + '</tr></thead><tbody>' + pg.items.map((x, i) => rowH(x, pg.start + i, canE)).join('') + '</tbody></table></div></div>' +
        pgHTML(pg) : '<div class="box empty">Nothing to show.</div>') + '</div>';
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
  const c = SC[x.s], r = x.r || {}, lu = lunchSec(r), over = lu != null && lu > cfg(x.date).lunchMin * 60, pre = x.s === 'Present', tick = x.email === me.email && x.date === dh().date && !r.inTime && x.s !== 'Leave' && can('att_checkin'), tickP = x.email === me.email && isOpen(x) && can('att_checkin');
  const lunch = !r.lunchStart && r.outTime ? '<span class="mu">No lunch break</span>' : r.lunchStart && !r.lunchEnd ? '<span class="pill wn">On lunch</span>' : lu != null ? '<div class="lc' + (over ? ' over' : '') + '"><b>' + fD(lu) + (over ? ' (+' + fD(lu - cfg(x.date).lunchMin * 60) + ')' : '') + '</b><small>' + fT(r.lunchStart) + ' - ' + fT(r.lunchEnd) + '</small></div>' : '';
  const late = pre ? (x.late > 0 ? '<span class="pill wn">' + fD(x.late * 60) + ' late</span>' : '<span class="pill ok">On time</span>') : '';
  return '<tr data-d="' + x.date + '" class="ar r-' + c + (x.s === 'Absent' ? ' ab' : '') + (x.fut ? ' fut' : '') + '"><td style="white-space:nowrap">' + fDay(x.date) + '<small>' + DOW[dObj(x.date).getDay()] + '</small></td><td>' + (tickP ? '<span class="ck2 tick" role="checkbox" aria-checked="false" tabindex="0" title="Unlocked by admin: tick to add your attendance" onclick="tickPast(' + i + ')" onkeydown="if(event.key===\'Enter\'||event.key===\' \')tickPast(' + i + ')"></span>' : tick ? '<span class="ck2 tick" role="checkbox" aria-checked="false" tabindex="0" title="Tick to mark your attendance" onclick="tickIn()" onkeydown="if(event.key===\'Enter\'||event.key===\' \')tickIn()"></span>' : '<span class="ck2' + (pre ? ' on' : '') + '">' + (pre ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '') + '</span>') + '</td><td class="l">' + who(x.name) + '</td><td><span class="sp">' + lab(x) + '</span></td><td>' + esc(x.rem) + '</td><td>' + (pre ? '<b>' + fT(r.inTime) + '</b>' : r.inTime ? fT(r.inTime) : '') + '</td><td>' + fT(r.outTime) + '</td><td>' + lunch + '</td><td>' + late + '</td><td>' + (pre && extraSec(r) ? '<span class="pill ok">' + fD(extraSec(r)) + '</span>' : '') + '</td>' + (canE ? '<td>' + (mayEdit(x) ? '<button class="s" onclick="editRow(' + i + ')">Edit</button>' : '') + '</td>' : '') + '</tr>';
}
const mayEdit = x => can('att_edit') || (can('att_edit_own') && x.email === me.email && x.date <= dh().date && (dObj(dh().date) - dObj(x.date)) / 86400000 <= (attCfg.editDays || 7));
async function tickIn() { if (await ask('Mark your attendance for today? Your IN time is recorded now. You can fix it later from Edit.', 'Yes, mark attendance')) act(() => call('attIn'), 'Attendance marked. Have a great day!'); }
function tickPast(i) {
  const x = CUR[i]; if (!x || !isOpen(x)) return;
  modal('<h3>Add attendance</h3><div class="mu">' + esc(x.name) + ' &middot; ' + fDay(x.date) + '</div><div class="msg" style="margin:8px 0">Your admin unlocked this day. Enter the time you really came.</div><div class="row"><div><label>IN time</label><input type="time" id="p1" value="' + esc(cfg(x.date).start) + '"></div><div><label>Out time <span class="mu">(optional)</span></label><input type="time" id="p2"></div></div>' +
    '<label>Remarks <span class="rq">(required)</span></label><input id="p3" maxlength="200" placeholder="Why was it missed?">' +
    '<div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Save attendance</button></div>');
  $('#sv').onclick = () => {
    if (!val('p1')) { $('#me').textContent = 'Add your IN time.'; return; }
    if (!val('p3').trim()) { $('#me').textContent = 'Remarks are required.'; $('#p3').focus(); return; }
    MC = {}; submit('attSelf', { date: x.date, inTime: val('p1'), outTime: val('p2'), remarks: val('p3') }, 'Attendance added');
  };
}
function editRow(i) {
  const x = CUR[i], r = x.r || {}, v = t => esc(String(t || '').slice(0, 5)), full = can('att_edit'), st0 = ['Leave', 'Weekend', 'Holiday'].indexOf(r.status) > -1 ? r.status : '';
  modal('<h3>Edit attendance</h3><div class="mu">' + esc(x.name) + ' &middot; ' + fDay(x.date) + '</div><div class="row"><div><label>IN time</label><input type="time" id="e1" value="' + v(r.inTime) + '"></div>' + (full ? '<div><label>Out time</label><input type="time" id="e2" value="' + v(r.outTime) + '"></div>' : '') + '</div>' +
    (full ? '<div class="row"><div><label>Lunch start</label><input type="time" id="e3" value="' + v(r.lunchStart) + '"></div><div><label>Lunch end</label><input type="time" id="e4" value="' + v(r.lunchEnd) + '"></div></div>' : '') +
    '<label>Total extra time <span class="mu">(before IN time, after OUT time, unused lunch)</span></label><input id="e6" disabled placeholder="--">' +
    (full ? '<label>Status</label><div id="e7w" class="stw"><select id="e7"><option value="">Normal day (no status)</option><option value="Leave">Leave</option><option value="Weekend">Weekend</option><option value="Holiday">Holiday</option></select></div>' : '') +
    '<label id="e5l">Remarks <span class="mu">(optional)</span></label><input id="e5" maxlength="200" value="' + esc(r.remarks) + '">' + (full ? '' : '<div class="mu" style="margin-top:8px">Lunch and out time are recorded from the Lunch Break and Out Time menus.</div>') +
    '<div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Save</button></div>');
  const sel = $('#e7'), T4 = ['e1', 'e2', 'e3', 'e4'];
  const calcX = () => { const a = val('e1'), b = full ? val('e2') : String(r.outTime || '').slice(0, 5); if (!a || !b) return ''; return fD(extraSec({ date: x.date, inTime: a, outTime: b, lunchStart: full ? val('e3') : r.lunchStart, lunchEnd: full ? val('e4') : r.lunchEnd })); };
  const apply = () => {
    const s = sel ? sel.value : '', off = !!s;
    // a status (Leave / Weekend / Holiday) means the person did not work: times are switched off and cleared, remarks become required
    T4.forEach(id => { const el = $('#' + id); if (!el) return; if (off) { if (!el.disabled) el.dataset.v = el.value; el.value = ''; el.disabled = true; } else if (el.disabled) { el.value = el.dataset.v || ''; el.disabled = false; } });
    if (sel) { $('#e7w').className = 'stw' + (s ? ' s-' + s.toLowerCase() : ''); $('#e5l').innerHTML = off ? 'Remarks <span class="rq">(required)</span>' : 'Remarks <span class="mu">(optional)</span>'; }
    $('#e6').value = off ? '' : calcX();
  };
  if (sel) { sel.value = st0; sel.onchange = apply; }
  ['e1', 'e2', 'e3', 'e4'].forEach(id => { if ($('#' + id)) $('#' + id).oninput = apply; });
  apply();
  $('#sv').onclick = () => {
    const s = sel ? sel.value : '';
    if (s && !val('e5').trim()) { $('#me').textContent = 'Remarks are required when you choose ' + s + '.'; $('#e5').focus(); return; }
    MC = {}; submit('attEdit', { date: x.date, email: x.email, status: s, inTime: val('e1'), outTime: full ? val('e2') : '', lunchStart: full ? val('e3') : '', lunchEnd: full ? val('e4') : '', remarks: val('e5') }, 'Attendance saved');
  };
}
function cfgForm() {
  modal('<h3>Office hours</h3><div class="mu">Set the office time for one month. A month without a setting uses 09:00 AM to 06:00 PM and a 60 minute lunch.</div><label>Month</label><input type="month" id="c0" value="' + (AF.m || dh().date.slice(0, 7)) + '">' +
    '<div class="row"><div><label>Office IN time</label><input type="time" id="c1"></div><div><label>Office OUT time</label><input type="time" id="c2"></div></div><label>Lunch break (minutes)</label><input type="number" id="c3" min="0" max="240" step="5"><div class="mu" id="c4" style="margin-top:6px"></div>' +
    '<div class="end"><button onclick="closeM()">Cancel</button><button id="cr">Back to default</button><button class="p" id="sv">Save</button></div>');
  const fill = () => { const m = val('c0'), c = cfg(m + '-01'); $('#c1').value = String(c.start).slice(0, 5); $('#c2').value = String(c.end).slice(0, 5); $('#c3').value = c.lunchMin; $('#c4').textContent = (attCfg.months || {})[m] ? 'This month has its own office hours.' : 'This month uses the default office hours.'; };
  $('#c0').onchange = fill; fill();
  $('#sv').onclick = () => { if (!val('c0') || !val('c1') || !val('c2') || val('c3') === '') { $('#me').textContent = 'Fill in the month, both times and the lunch minutes.'; return; } MC = {}; submit('attCfgSave', { month: val('c0'), start: val('c1'), end: val('c2'), lunchMin: val('c3') }, 'Office hours saved'); };
  $('#cr').onclick = () => { if (!val('c0')) return; MC = {}; submit('attCfgSave', { month: val('c0'), reset: true }, 'Back to default office hours'); };
}
function markForm() {
  const t = dh().date;
  modal('<h3>Mark leave or holiday</h3><label>Who</label><select id="k1"><option value="*">Everyone (holiday)</option>' + users.filter(u => u.active).map(u => '<option value="' + esc(u.email) + '">' + esc(u.name) + '</option>').join('') + '</select>' +
    '<label>What</label><select id="k2"><option value="Holiday">Holiday</option><option value="Leave">Leave</option><option value="Absent">Absent</option><option value="Present">Present (admin marks present)</option><option value="Open">Unlock (person adds own attendance)</option><option value="">Clear the mark / lock again</option></select>' +
    '<div class="row"><div><label>From</label><input type="date" id="k3" value="' + t + '"></div><div><label>To</label><input type="date" id="k4" value="' + t + '"></div></div>' +
    '<label>IN time <span class="mu">(only for Present)</span></label><input type="time" id="k6" value="' + esc(cfg(t).start) + '"><label id="k5l">Remarks <span class="rq">(required)</span></label><input id="k5" maxlength="200" placeholder="e.g. Durga Puja, EL-3"><div class="end"><button onclick="closeM()">Cancel</button><button class="p" id="sv">Save</button></div>');
  $('#k3').onchange = () => { if (val('k4') < val('k3')) $('#k4').value = val('k3'); };
  $('#k2').onchange = () => { $('#k5l').innerHTML = val('k2') ? 'Remarks <span class="rq">(required)</span>' : 'Remarks <span class="mu">(optional)</span>'; };
  $('#sv').onclick = () => { if (val('k1') === '*' && val('k2') && val('k2') !== 'Holiday') { $('#me').textContent = 'Only a holiday can be set for everyone. Pick a person for the other options.'; return; } if (val('k2') && !val('k5').trim()) { $('#me').textContent = 'Remarks are required.'; $('#k5').focus(); return; } MC = {}; submit('attMark', { email: val('k1'), status: val('k2'), from: val('k3'), to: val('k4'), inTime: val('k6'), remarks: val('k5') }, 'Saved'); };
}
function exportCsv() {
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', r = ['Date,Name,Status,Remarks,IN time,Out time,Lunch (min),Late (min),Extra (min)'];
  CUR.forEach(x => { const rc = x.r || {}, lu = lunchSec(rc); r.push([x.date, x.name, lab(x), x.rem, fT(rc.inTime), fT(rc.outTime), lu == null ? '' : Math.round(lu / 60), x.s === 'Present' ? x.late : '', extraSec(rc) ? Math.round(extraSec(rc) / 60) : ''].map(q).join(',')); });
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
  else if (!outOpen()) body = '<div class="msg">Out time opens at ' + fT(cfg().end) + '. Come back after office hours to check out.</div>';
  else body = '<button class="out big" id="co" style="margin-top:14px">Check out and leave office</button>';
  const tile = (l, v, id) => '<div class="ht"><span>' + l + '</span><b' + (id ? ' id="' + id + '"' : '') + '>' + (v || '--:--') + '</b></div>';
  $('#main').innerHTML = '<div class="bar"><div style="display:block"><h2>Out Time</h2><div class="mu">Record the time you leave the office</div></div></div>' +
    '<div class="hero"><div><small>' + greet() + ', ' + esc(me.name.split(' ')[0]) + '</small><div class="clk" id="clk"></div><div class="hd">' + DOW[dObj(dh().date).getDay()] + ', ' + fDay(dh().date) + ' &middot; Dhaka time</div>' + body + '</div>' +
    '<div class="hr">' + tile('IN time', fT(r.inTime)) + tile('Lunch', lunchSec(r) != null ? fD(lunchSec(r)) : '') + tile('Out time', fT(r.outTime)) + tile(r.outTime ? 'Worked' : 'Worked so far', workSec(r) != null ? fD(workSec(r)) : '', 'wk') + tile('Extra time', r.inTime ? fD(liveExtra(r, dh().time)) : '', 'xt') + '</div></div>' +
    recent([['IN time', x => fT(x.r && x.r.inTime)], ['Out time', x => fT(x.r && x.r.outTime)], ['Worked', x => workSec(x.r) != null ? fD(workSec(x.r)) : '']].map(c => c));
  TICK.length = 0;
  if (r.inTime && !r.outTime) TICK.push(n => { const base = tm(n.time) - tm(r.inTime), ln = r.lunchStart ? (r.lunchEnd ? tm(r.lunchEnd) : tm(n.time)) - tm(r.lunchStart) : 0; if ($('#wk')) $('#wk').textContent = fC(Math.max(0, base - ln)); if ($('#xt')) $('#xt').textContent = fD(liveExtra(r, n.time)); });
  if (r.inTime && !r.outTime && !lunchOpen && !outOpen()) TICK.push(n => { if (outOpen()) window.redraw(); });
  startTick();
  if ($('#ci')) $('#ci').onclick = () => act(() => call('attIn'), 'Checked in. Have a great day!');
  if ($('#co')) $('#co').onclick = async () => { if (await ask('Record your out time now? You cannot change it afterwards.', 'Check out')) act(() => call('attOut'), 'Checked out. See you tomorrow!'); };
}

/* ---------- Lunch Break ---------- */
async function pgLunch() {
  const r = myToday() || {}, allow = cfg().lunchMin * 60, run = r.lunchStart && !r.lunchEnd, done = r.lunchStart && r.lunchEnd, lu = lunchSec(r), C = 2 * Math.PI * 52;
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

/* ---------- Holidays: Add Holiday + Holiday List ---------- */
async function pgHolidayAdd() {
  const t = dh().date;
  $('#main').innerHTML = '<div class="bar"><div style="display:block"><h2>Add Holiday</h2><div class="mu">Add a holiday in advance. On those dates everyone\u2019s attendance becomes Holiday automatically.</div></div></div>' +
    '<div class="box" style="padding:22px;max-width:560px"><div class="row"><div><label>From</label><input type="date" id="h1" value="' + t + '"></div><div><label>To</label><input type="date" id="h2" value="' + t + '"></div></div>' +
    '<label>Description <span class="rq">(required)</span></label><input id="h3" maxlength="200" placeholder="e.g. Eid-ul-Fitr, Victory Day"><div class="mu" style="margin-top:8px">This text becomes the remarks in everyone\u2019s attendance on those dates. Weekends (Friday) inside the range are counted as holiday too, so the list stays one row.</div>' +
    '<div id="me" class="err" style="margin-top:10px"></div><div class="end"><button class="p" id="hs">Add holiday</button></div></div>';
  $('#h1').onchange = () => { if (val('h2') < val('h1')) $('#h2').value = val('h1'); };
  $('#hs').onclick = async () => {
    if (!val('h1') || !val('h2') || val('h2') < val('h1')) { $('#me').textContent = 'Choose a valid date range.'; return; }
    if (!val('h3').trim()) { $('#me').textContent = 'Description is required.'; $('#h3').focus(); return; }
    $('#me').textContent = ''; const back = busy($('#hs'), 'Saving...');
    try { const r = await call('holidayAdd', { from: val('h1'), to: val('h2'), remarks: val('h3').trim() }); MC = {}; toast('Holiday added'); if (r && r.state) await adopt(r.state); else await refresh(); }
    catch (e) { $('#me').textContent = e.message; back(); }
  };
}
const HL = { y: '' };
async function pgHolidayList() {
  const t = dh().date; if (!HL.y) HL.y = t.slice(0, 4);
  const stop = loading('Loading holidays'); let list;
  try { list = (await ccall('hol:' + HL.y, 'holidayList', { year: HL.y }, 300000)).holidays; } finally { stop(); }
  const g = []; // join consecutive days with the same description into one row
  list.forEach(x => { const l = g[g.length - 1]; if (l && l.remarks === x.remarks && (dObj(x.date) - dObj(l.to)) / 86400000 === 1) { l.to = x.date; l.n++; } else g.push({ from: x.date, to: x.date, remarks: x.remarks, n: 1 }); });
  const can2 = can('att_holiday_add'), y = +HL.y;
  $('#main').innerHTML = '<div class="bar"><div style="display:block"><h2>Holiday List</h2><div class="mu">' + list.length + ' holiday day' + (list.length === 1 ? '' : 's') + ' in ' + HL.y + '</div></div>' +
    '<div><div class="mnav"><button id="hp" aria-label="Previous year">&lsaquo;</button><b>' + HL.y + '</b><button id="hn" aria-label="Next year">&rsaquo;</button></div>' + (can2 ? '<a class="btn p" href="holiday-add.html">Add holiday</a>' : '') + '</div></div>' +
    (g.length ? '<div class="aw"><div class="at"><table class="att sm"><thead><tr><th>Date</th><th>Day</th><th>Days</th><th>Description</th><th>Status</th>' + (can2 ? '<th></th>' : '') + '</tr></thead><tbody>' +
      g.map((x, i) => { const one = x.from === x.to, st = x.to < t ? 'Past' : x.from > t ? 'Upcoming' : 'Now';
        return '<tr class="ar r-wn"><td style="white-space:nowrap">' + fDay(x.from) + (one ? '' : '<small>to ' + fDay(x.to) + '</small>') + '</td><td>' + DOW[dObj(x.from).getDay()] + (one ? '' : ' - ' + DOW[dObj(x.to).getDay()]) + '</td><td>' + x.n + '</td><td class="l">' + esc(x.remarks) + '</td><td><span class="pill">' + st + '</span></td>' + (can2 ? '<td><button class="s d" data-i="' + i + '">Delete</button></td>' : '') + '</tr>'; }).join('') + '</tbody></table></div></div>'
      : '<div class="box empty">No holidays added for ' + HL.y + '.</div>');
  $('#hp').onclick = () => { HL.y = String(y - 1); window.redraw(); };
  $('#hn').onclick = () => { HL.y = String(y + 1); window.redraw(); };
  document.querySelectorAll('button[data-i]').forEach(b => b.onclick = async () => { const x = g[+b.dataset.i]; if (await ask('Delete the holiday "' + x.remarks + '" (' + fDay(x.from) + (x.from === x.to ? '' : ' to ' + fDay(x.to)) + ')? Attendance on those days goes back to normal.', 'Delete', true)) act(() => call('holidayDel', { from: x.from, to: x.to }), 'Holiday deleted'); });
}