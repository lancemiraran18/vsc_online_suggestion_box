/* ============================================================
   Staff desk logic
   Sign-in, inbox, realtime updates, message dialog, updates editor, account settings.
   ============================================================ */

const RH = (() => { const p = new URLSearchParams(location.hash.replace(/^#/, '')), q = new URLSearchParams(location.search), g = k => p.get(k) || q.get(k) || ''; return { type: g('type'), err: g('error_description') || g('error'), msg: g('message') }; })();
let sb;

try {
    sb = supabase.createClient(CFG.url, CFG.key);
}
catch (e) { }

const READY = !!sb && !/YOUR_/.test(CFG.url);

if (!READY)
    sb = { rpc: async () => ({ error: { message: 'setup' } }), auth: { getSession: async () => ({ data: { session: null } }), signInWithPassword: async () => ({ error: { message: 'setup' } }), signOut: async () => { }, onAuthStateChange: () => ({}), resetPasswordForEmail: async () => ({ error: {} }), getUser: async () => ({ data: { user: null } }), updateUser: async () => ({ error: { message: 'setup' } }) }, from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: async () => ({ data: [] }) }; return q; } };

BRAND.load(sb);

const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
const ST = ['Received', 'Under Review', 'In Progress', 'Resolved', 'Declined'], CATS = ['Academics', 'School Facilities', 'Canteen', 'Student Services', 'School Events', 'Student Council', 'Other Concerns'], KINDS = ['Suggestion', 'Concern', 'Feedback'], PRI = ['Low', 'Normal', 'High'];
const COL = { 'Received': '#e9b44c', 'Under Review': '#4f7cff', 'In Progress': '#8b5cf6', 'Resolved': '#16a06b', 'Declined': '#e5484d' }, TITLES = { overview: 'Overview', inbox: 'Inbox', updates: 'Public updates', themes: 'Themes', account: 'Account' };
const TPL = { 'Thank you': 'Thank you for sharing this with us. We have received it and will review it shortly.', 'Under review': 'Your submission is now being reviewed by the Student Council. We will post an update here as soon as there is progress.', 'Resolved': 'Thank you for your patience. This has been addressed. We appreciate you speaking up.', 'Not feasible': 'We carefully considered your suggestion. Unfortunately we cannot put it in place right now, but we have noted it for future planning.', 'Need more info': 'Thank you for reaching out. Could you send a new message with more details and mention this reference code so we can follow up?' };
const IMG = { test: s => MEDIA.ok(s) };
let U = [], uedit = null, uimg, pimg, pend, rows = [], me = {}, view = 'overview', F = { q: '', s: '', c: '', k: '', o: 'new' }, cur = null, tt;
const ago = d => { const s = (Date.now() - new Date(d)) / 1e3; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : s < 604800 ? Math.floor(s / 86400) + 'd ago' : new Date(d).toLocaleDateString(); };
const bd = s => `<span class="badge ${esc(String(s)).replace(/ /g, '')}">${esc(String(s))}</span>`, toast = (m, ms = 3000) => { clearTimeout(tt); document.querySelectorAll('.toast').forEach(t => t.remove()); const l = $('live'); if (l) {
    l.textContent = '';
    setTimeout(() => { l.textContent = m; }, 40);
} const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('aria-hidden', 'true'); t.textContent = m; document.body.append(t); tt = setTimeout(() => t.remove(), ms); };
const show = on => { $('login').hidden = on; $('app').hidden = !on; if (on)
    $('who').innerHTML = `<b>${esc(me.name || 'Staff')}</b><br>${esc(me.email)}<br>${bd(me.role)}`; };

async function boot() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
        show(false);
        return flash();
    }
    const { data: m } = await sb.from('staff').select('id,name,role').maybeSingle();
    if (!m) {
        await sb.auth.signOut();
        $('lerr').textContent = 'This account is not authorized for the staff desk.';
        return show(false);
    }
    me = { ...m, email: session.user.email, pending: session.user.new_email || null };
    show(true);
    await load();
    go(view);
    flash();
    refreshMe();
    startLive();
}

$('lf').onsubmit = async (e) => { e.preventDefault(); $('lerr').textContent = ''; const { error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('pw').value }); if (error)
    return $('lerr').textContent = error.message == 'setup' ? 'Not connected to Supabase yet — add your keys in assets/config.js.' : 'Invalid email or password.'; boot(); };
$('fp').onclick = async (e) => { e.preventDefault(); const m = $('em').value.trim(); if (!m)
    return $('lerr').textContent = 'Enter your email above first.'; const { error } = await sb.auth.resetPasswordForEmail(m, { redirectTo: redir() }); $('lerr').textContent = error ? niceErr(error, 'Could not send the reset email.') : 'If that account exists, a reset link is on its way.'; };

let recovery = RH.type == 'recovery';

sb.auth.onAuthStateChange(ev => setTimeout(() => { if (ev == 'PASSWORD_RECOVERY') {
    recovery = true;
    view = 'account';
    boot();
}
else if (ev == 'USER_UPDATED' && me.id)
    refreshMe(); }, 0));
$('out').onclick = async () => { await sb.auth.signOut(); location.reload(); };
$('rf').onclick = async () => { await load(); if (view == 'updates')
    upd(); toast('Refreshed'); };

/* the exact columns this desk needs: it never asks for "everything", so private columns are never sent to the browser */
const COLS = {
    submissions: 'id,ref,kind,category,title,body,status,priority,sensitive,response,notes,decline_reason,replies_open,unread_staff,created_at,updated_at,resolved_at',
    messages: 'id,submission_id,sender,body,image,created_at',
    events: 'submission_id,kind,detail,actor,created_at',
    updates: 'id,title,body,category,outcome,action_date,image,published,pinned,created_at,updated_at'
};

async function fetchAll() { const out = [], step = 1000; for (let from = 0;; from += step) {
    const { data, error } = await sb.from('submissions').select(COLS.submissions).order('created_at', { ascending: false }).order('id').range(from, from + step - 1);
    if (error)
        return null;
    out.push(...(data || []));
    if (!data || data.length < step)
        break;
} return out; }

let lastLoad = 0;

async function load() { lastLoad = Date.now(); const d = await fetchAll(); if (d)
    rows = d; nav(); if (view == 'overview')
    render();
else if (view == 'inbox')
    refreshList(); }

function refreshList() { const il = $('il'); if (!il)
    return; if ($('tabs'))
    $('tabs').innerHTML = tabs(); il.innerHTML = lst(); }

/* ---- live updates (Supabase Realtime). Falls back to a slow refresh if realtime is not switched on. ---- */
let rt = null, live = false, liveWas = false;

function setLive() { const e = $('lv'); if (!e)
    return; e.className = 'live ' + (live ? 'on' : 'off'); e.title = live ? 'Live: new messages appear instantly' : 'Reconnecting… the list still refreshes automatically'; e.lastElementChild.textContent = live ? 'Live' : 'Syncing'; }

const bump = () => { const n = $('nb'); if (!n)
    return; n.classList.remove('pulse'); void n.offsetWidth; n.classList.add('pulse'); };

function onSub(p) {
    const t = p.eventType;
    if (t == 'DELETE') {
        const id = p.old && p.old.id;
        rows = rows.filter(x => x.id != id);
    }
    else {
        const n = p.new;
        if (!n)
            return;
        const i = rows.findIndex(x => x.id == n.id);
        if (i < 0) {
            rows.unshift(n);
            if (t == 'INSERT') {
                toast('New ' + String(n.kind || 'message').toLowerCase() + ': ' + String(n.title || '').slice(0, 70), 5000);
                bump();
            }
        }
        else {
            const was = rows[i];
            rows[i] = Object.assign({}, was, n);
            if (n.unread_staff && !was.unread_staff) {
                if (cur && cur.id == n.id && $('dlg').open) {
                    try {
                        sb.from('submissions').update({ unread_staff: false }).eq('id', n.id).then(() => { }, () => { });
                    }
                    catch (e) { }
                    rows[i].unread_staff = false;
                    toast('The student just replied', 3500);
                }
                else {
                    toast('New reply on “' + String(rows[i].title || '').slice(0, 50) + '”', 5000);
                    bump();
                }
            }
        }
    }
    nav();
    if (view == 'overview')
        render();
    else if (view == 'inbox')
        refreshList();
}

function onMsg(p) { const m = p.new; if (m && cur && cur.id == m.submission_id && $('dlg').open)
    loadThread(cur.id); }

function startLive() {
    if (!READY || rt || !sb.channel)
        return;
    rt = sb.channel('staff-live').on('postgres_changes', { event: '*', schema: 'public', table: 'submissions' }, onSub).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, onMsg).subscribe(st => { live = st == 'SUBSCRIBED'; setLive(); if (live && liveWas)
        load(); if (live)
        liveWas = true; });
}

let PEND = 0;

window.TPFX = () => PEND ? '(' + PEND + ') ' : '';

function nav() { document.querySelectorAll('.nv').forEach(b => { const on = b.dataset.v == view; b.classList.toggle('on', on); if (on)
    b.setAttribute('aria-current', 'page');
else
    b.removeAttribute('aria-current'); }); const n = rows.filter(r => r.status == 'Received' || r.unread_staff).length; $('nb').textContent = n; $('nb').hidden = !n; if (PEND != n) {
    PEND = n;
    BRAND.title();
} }

document.querySelectorAll('.nv').forEach(b => b.onclick = () => go(b.dataset.v));

function go(v) { if (v != view)
    MSG = {}; SHOWN = 30; window.TREND && TREND.reset(); view = v; uedit = null; uimg = undefined; $('vt').textContent = TITLES[v]; $('xp').hidden = v != 'inbox'; render(); nav(); scrollTo(0, 0); }

function render() { if (view == 'updates')
    return upd(); $('view').innerHTML = ({ overview: ovw, inbox, themes: themesView, account: acct })[view]();
    if (view == 'overview' && window.TREND)
        TREND.mount($('trend'), rows, { open: openD2 }); }

const kpi = (l, v, s = '') => `<div class="card kpi"><small>${l}</small><b>${v}</b><small>${s || '&nbsp;'}</small></div>`;
const od = r => r.status == 'Received' && Date.now() - new Date(r.created_at) > 3 * 864e5;
const li = r => `<div class="li" role="button" tabindex="0" data-id="${esc(r.id)}"><span class="dot ${r.priority || 'Normal'}" title="${r.priority || 'Normal'} priority"></span><div><h4>${esc(r.title)}${r.sensitive ? I('lock') : ''}</h4><small>${esc(r.kind)} · <span class="cin">${esc(r.category)} · </span>${ago(r.created_at)}${od(r) ? ' · <span class="late">Overdue</span>' : ''}${r.unread_staff ? ' · <span class="late" style="color:var(--pri)">New reply</span>' : ''}</small></div><span class="c-cat mute">${esc(r.category)}</span><span>${bd(r.status)}</span><code class="c-ref">${esc(r.ref)}</code></div>`;

function ovw() {
    const n = rows.length, by = s => rows.filter(r => r.status == s).length, res = by('Resolved'), done = rows.filter(r => r.resolved_at), avg = done.length ? done.reduce((a, r) => a + (new Date(r.resolved_at) - new Date(r.created_at)), 0) / done.length / 864e5 : null;
    const cats = CATS.map(c => [c, rows.filter(r => r.category == c).length]).sort((a, b) => b[1] - a[1]), att = rows.filter(r => r.status == 'Received').sort((a, b) => (b.priority == 'High') - (a.priority == 'High') || new Date(a.created_at) - new Date(b.created_at)).slice(0, 5);
    return `<div class="kpis">${kpi('Total received', n, 'all time')}${kpi('Awaiting review', by('Received'), rows.filter(od).length + ' overdue (3+ days)')}${kpi('In progress', by('Under Review') + by('In Progress'))}${kpi('Resolution rate', n ? Math.round(res / n * 100) + '%' : '—', avg == null ? '' : 'avg ' + avg.toFixed(1) + ' days to resolve')}</div>
<div class="card panel trend" id="trend"></div>
<div class="g2" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
<div class="card panel"><h3>By status</h3><div class="seg">${ST.map(s => by(s) ? `<i style="flex:${by(s)};background:${COL[s]}"></i>` : '').join('') || '<i style="flex:1;background:var(--line)"></i>'}</div><div class="lg2">${ST.map(s => `<span><b style="background:${COL[s]}"></b>${s} · ${by(s)}</span>`).join('')}</div></div>
<div class="card panel"><h3>By category</h3>${cats.map(([c, k]) => `<div class="hb"><em>${c}</em><span><i style="width:${k / (cats[0][1] || 1) * 100}%"></i></span><b>${k}</b></div>`).join('')}</div>
<div class="card panel"><h3>Needs attention</h3>${att.length ? att.map(li).join('') : '<div class="empty">Nothing waiting. Nice work.</div>'}</div></div>`;
}

const flt = () => {
    const q = F.q.toLowerCase(), P = { High: 0, Normal: 1, Low: 2 }, t = r => +new Date(r.created_at);
    let l = rows.filter(r => (!F.s || r.status == F.s) && (!F.c || r.category == F.c) && (!F.k || r.kind == F.k) && (!q || (r.title + ' ' + r.body + ' ' + r.ref).toLowerCase().includes(q)));
    return l.sort(F.o == 'old' ? (a, b) => t(a) - t(b) : F.o == 'pri' ? (a, b) => P[a.priority || 'Normal'] - P[b.priority || 'Normal'] || t(b) - t(a) : (a, b) => t(b) - t(a));
};
let SHOWN = 30;
const lst = () => { const l = flt(); if (!l.length)
    return '<div class="empty">No submissions match your filters.</div>'; const v = l.slice(0, SHOWN); return v.map(li).join('') + (l.length > v.length ? `<div class="morebar"><span class="mute">Showing ${v.length} of ${l.length}</span><button class="btn ghost sm" data-a="more">Show ${Math.min(30, l.length - v.length)} more</button></div>` : ''); };
const tabs = () => ['All', ...ST].map(s => { const v = s == 'All' ? '' : s; return `<button class="chip ${F.s == v ? 'on' : ''}" data-s="${v}">${s}<small>${rows.filter(r => !v || r.status == v).length}</small></button>`; }).join('');
const opt = (l, a, v) => `<option value="">${l}</option>` + a.map(x => `<option ${v == x ? 'selected' : ''}>${x}</option>`).join('');

function inbox() { return `<div class="tool"><input id="q" aria-label="Search submissions" placeholder="Search title, message or code…" value="${esc(F.q)}"><select id="fc" aria-label="Filter by category">${opt('All categories', CATS, F.c)}</select><select id="fk" aria-label="Filter by type">${opt('All types', KINDS, F.k)}</select><select id="fo" aria-label="Sort order"><option value="new">Newest first</option><option value="old" ${F.o == 'old' ? 'selected' : ''}>Oldest first</option><option value="pri" ${F.o == 'pri' ? 'selected' : ''}>Priority first</option></select></div><div class="tabs" id="tabs">${tabs()}</div><div class="card" id="il" style="padding:0;overflow:hidden">${lst()}</div>`; }

$('view').addEventListener('input', e => { if (e.target.id == 'q') {
    F.q = e.target.value;
    SHOWN = 30;
    $('il').innerHTML = lst();
} });

const rsz = (f, max = 256, ty = 'image/png', q = .85) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * s)); c.height = Math.max(1, Math.round(i.height * s)); const x = c.getContext('2d'); if (ty == 'image/jpeg') {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
} x.drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL(ty, q)); }; i.onerror = no; i.src = r.result; }; r.onerror = no; r.readAsDataURL(f); });

$('view').addEventListener('change', e => {
    if (e.target.id == 'upf' && e.target.files[0]) {
        const f = e.target.files[0];
        if (f.size > 12e6)
            return toast('Photo is too large');
        rsz(f, 1100, 'image/jpeg', .78).then(u => { if (u.length > 800000)
            return toast('Photo is still too large, try another'); uimg = u; $('upv').innerHTML = `<div class="pvw"><img src="${u}" alt=""><button class="ib sm" data-a="urph" aria-label="Remove photo">${I('x')}</button></div>`; }).catch(() => toast('Could not read that image'));
        e.target.value = '';
    }
    if (e.target.id == 'lgf' && e.target.files[0]) {
        const f = e.target.files[0];
        if (f.size > 8e6)
            return toast('Image is too large (max 8 MB)');
        rsz(f).then(u => { pend = u; $('lp').innerHTML = `<img src="${esc(u)}" alt="">`; }).catch(() => toast('Could not read that image'));
    }
    const m = { fc: 'c', fk: 'k', fo: 'o' }[e.target.id];
    if (m) {
        F[m] = e.target.value;
        SHOWN = 30;
        $('il').innerHTML = lst();
    }
});
$('view').addEventListener('click', async (e) => {
    const c = e.target.closest('.chip[data-s]');
    if (c) {
        F.s = c.dataset.s;
        SHOWN = 30;
        $('tabs').innerHTML = tabs();
        return $('il').innerHTML = lst();
    }
    const l = e.target.closest('.li');
    if (l)
        return openD(l.dataset.id);
    const a = e.target.closest('[data-a]');
    if (a)
        act(a.dataset.a, a);
});
$('xp').onclick = () => { const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, t = [['ref', 'type', 'category', 'title', 'message', 'status', 'priority', 'received', 'reply'].join(',')].concat(flt().map(r => [r.ref, r.kind, r.category, r.title, r.body, r.status, r.priority || 'Normal', r.created_at, r.response].map(q).join(','))).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = 'suggestions-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); toast('Exported ' + flt().length + ' rows'); };

async function openD(id) { try {
    await openD2(id);
}
catch (err) {
    console.error(err);
    toast('Could not open this message (' + ((err && err.message) || 'unknown error') + '). Refresh the page and try again.', 6000);
} }

function openDlg(d) { try {
    d.showModal();
}
catch (e) {
    d.setAttribute('open', '');
} document.documentElement.classList.add('dlg-lock'); }

const unlock = () => { if (!document.querySelector('dialog[open]'))
    document.documentElement.classList.remove('dlg-lock'); };
let base = '';
const snap = () => JSON.stringify([cur && cur.status, ['dr', 'dp', 'ds', 'rp', 'nt', 'mb'].map(i => $(i) ? $(i).value : ''), !!pimg]), dirty = () => !!base && $('dlg').open && snap() !== base, markDirty = () => { const u = $('ud'); if (u)
    u.hidden = !dirty(); };

function tryClose() { if (dirty())
    return openDlg($('dc')); $('dlg').close(); }

async function openD2(id) {
    const r = rows.find(x => x.id == id);
    if (!r)
        return;
    cur = { ...r };
    pimg = null;
    $('dbody').innerHTML = `<div class="dgh"><div style="display:flex;align-items:center;gap:8px"><code>${esc(r.ref)}</code><button class="ib sm" data-a="copy" aria-label="Copy code">${I('copy')}</button><span class="ud" id="ud" hidden>Unsaved changes</span></div><button class="ib" data-a="close" aria-label="Close">${I('x')}</button></div>
<div class="dgb"><div style="display:flex;gap:6px;flex-wrap:wrap">${bd(r.status)}<span class="badge">${esc(r.kind)}</span><span class="badge">${esc(r.category)}</span></div>
<h2 style="margin:12px 0 4px;font-size:1.55rem">${esc(r.title)}</h2><p class="mute" style="font-size:.84rem">Received ${new Date(r.created_at).toLocaleString()} · Updated ${ago(r.updated_at || r.created_at)}</p><blockquote>${esc(r.body)}</blockquote>
<label id="stl">Status</label><div class="pills" id="pl" role="group" aria-labelledby="stl">${ST.map(s => `<button type="button" data-st="${s}" class="${s == r.status ? 'on' : ''}" aria-pressed="${s == r.status}">${s}</button>`).join('')}</div>
<div id="drb" ${r.status == 'Declined' ? '' : 'hidden'}><label for="dr">Reason for declining <small style="color:#e5484d">· required, shown to the student</small></label><textarea id="dr" placeholder="Explain clearly why this cannot be acted on, e.g. outside school policy, a duplicate, or not feasible this term.">${esc(r.decline_reason)}</textarea></div>
<div class="two"><div><label for="dp">Priority</label><select id="dp">${PRI.map(p => `<option ${p == (r.priority || 'Normal') ? 'selected' : ''}>${p}</option>`).join('')}</select></div><div><label for="ds">Visibility</label><select id="ds"><option value="0" ${r.sensitive ? '' : 'selected'}>Normal</option><option value="1" ${r.sensitive ? 'selected' : ''}>Sensitive (restricted staff)</option></select></div></div>
<div class="rowl" style="margin:18px 0 6px"><label for="rp" style="margin:0">Official reply shown with the status</label> <select id="tp" class="mini" aria-label="Insert reply template"><option value="">Insert template…</option>${Object.keys(TPL).map(k => `<option>${k}</option>`).join('')}</select></div><textarea id="rp" placeholder="Short official reply shown on the student's tracking page">${esc(r.response)}</textarea>
<label for="nt">Internal notes <small class="mute">· staff only</small></label><textarea id="nt">${esc(r.notes)}</textarea>
<div class="rowl" style="margin-top:26px"><h4 class="sub" style="margin:0">Conversation with the student</h4><select id="ro" class="mini" aria-label="Student replies"><option value="0">Replies off</option><option value="1" ${r.replies_open ? 'selected' : ''}>Replies on</option></select></div>
<div class="chat" id="cht" style="margin-top:10px"><p class="mute">Loading…</p></div>
<div class="cmp"><textarea id="mb" maxlength="1000" aria-label="Message to the student" placeholder="Message the student, e.g. “We inspected the area today. Repairs start Monday.”"></textarea><div id="pv"></div><input type="file" id="pf" accept="image/*" hidden><div class="cbar"><button class="btn ghost sm" data-a="photo">${I('image')} Attach photo proof</button><button class="btn sm" data-a="msg">${I('send')} Send message</button></div></div>
<details class="tl"><summary class="sub" style="cursor:pointer">Activity log</summary><ul id="act" style="padding:0"></ul></details></div>
<div class="dgf">${me.role == 'admin' ? `<button class="btn ghost danger" data-a="del">${I('trash')} Delete</button>` : '<span></span>'}<div style="display:flex;gap:8px"><button class="btn ghost" data-a="close">Cancel</button><button class="btn" data-a="save">Save changes</button></div></div>`;
    openDlg($('dlg'));
    base = snap();
    if (r.unread_staff) {
        r.unread_staff = false;
        try {
            sb.from('submissions').update({ unread_staff: false }).eq('id', id).then(() => { }, () => { });
        }
        catch (e) { }
        render();
        nav();
    }
    loadThread(id);
}

async function loadThread(id) {
    const [m, e] = await Promise.all([sb.from('messages').select(COLS.messages).eq('submission_id', id).order('created_at', { ascending: true }), sb.from('events').select(COLS.events).eq('submission_id', id).order('created_at', { ascending: false })]);
    if (!cur || cur.id != id || !$('cht'))
        return;
    const L = { received: 'Received', status: 'Status', photo: 'Photo sent', message: 'Message sent', student_reply: 'Student replied' };
    $('cht').innerHTML = (m.data || []).map(x => `<div class="b ${x.sender == 'staff' ? 'me' : ''}"><span>${x.sender == 'staff' ? 'Council' : 'Student'} · ${new Date(x.created_at).toLocaleString()}</span>${x.body ? `<p>${esc(x.body)}</p>` : ''}${MEDIA.img(x.image, 'Photo proof')}</div>`).join('') || '<p class="mute">No messages yet. Send an update or photo proof; the student sees it when they track their code.</p>';
    $('cht').scrollTop = $('cht').scrollHeight;
    MEDIA.resolveStaff(sb, $('cht'));
    $('act').innerHTML = (e.data || []).map(x => `<li><b>${esc(L[x.kind] || x.kind)}${x.kind == 'status' ? ' → ' + esc(x.detail) : ''}</b>${x.actor ? ' · ' + esc(x.actor) : ''} · ${ago(x.created_at)}</li>`).join('') || '<li>No activity yet.</li>';
}

$('dlg').addEventListener('change', async (e) => {
    if (e.target.id == 'ro') {
        const on = e.target.value == '1', { error } = await sb.from('submissions').update({ replies_open: on }).eq('id', cur.id);
        if (error) {
            e.target.value = on ? '0' : '1';
            return toast('Run the latest SQL update first');
        }
        cur.replies_open = on;
        rows.find(x => x.id == cur.id).replies_open = on;
        toast(on ? 'The student can now reply' : 'Student replies turned off');
    }
    if (e.target.id == 'pf' && e.target.files[0]) {
        const f = e.target.files[0];
        if (f.size > 12e6)
            return toast('Photo is too large');
        rsz(f, 1100, 'image/jpeg', .8).then(u => { if (u.length > 850000)
            return toast('Photo is still too large, try another'); pimg = u; setTimeout(markDirty, 0); $('pv').innerHTML = `<div class="pvw"><img src="${u}" alt=""><button class="ib sm" data-a="rph" aria-label="Remove photo">${I('x')}</button></div>`; }).catch(() => toast('Could not read that image'));
        e.target.value = '';
    }
});
$('dlg').addEventListener('click', e => { if (e.target == $('dlg'))
    return tryClose(); const p = e.target.closest('[data-st]'); if (p) {
    cur.status = p.dataset.st;
    $('drb').hidden = cur.status != 'Declined';
    document.querySelectorAll('#pl button').forEach(b => { b.classList.toggle('on', b == p); b.setAttribute('aria-pressed', b == p); });
} const a = e.target.closest('[data-a]'); if (a)
    act(a.dataset.a, a); });
$('dlg').addEventListener('change', e => { if (e.target.id == 'tp' && e.target.value) {
    $('rp').value = TPL[e.target.value];
    e.target.value = '';
} });
$('cf').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a)
    act(a.dataset.a); });
$('dlg').addEventListener('close', () => { base = ''; unlock(); });
$('cf').addEventListener('close', unlock);
$('dc').addEventListener('close', unlock);
$('dc').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a)
    act(a.dataset.a); });
['input', 'change', 'click'].forEach(t => $('dlg').addEventListener(t, () => setTimeout(markDirty, 0)));
$('dlg').addEventListener('cancel', e => { if (dirty()) {
    e.preventDefault();
    tryClose();
} });
addEventListener('beforeunload', e => { if (dirty()) {
    e.preventDefault();
    e.returnValue = '';
} });

async function act(a, el) {
    const v = id => ($(id)?.value || '').trim();
    if (a == 'close')
        return tryClose();
    if (a == 'dkeep')
        return $('dc').close();
    if (a == 'dyes') {
        $('dc').close();
        return $('dlg').close();
    }
    if (a == 'more') {
        SHOWN += 30;
        return $('il').innerHTML = lst();
    }
    if (a == 'mig')
        return guard(el, doMigrate);
    if (a == 'copy') {
        navigator.clipboard.writeText(cur.ref);
        return toast('Code copied');
    }
    if (a == 'del')
        return openDlg($('cf'));
    if (a == 'cno')
        return $('cf').close();
    if (a == 'cyes') {
        const { data, error } = await sb.from('submissions').delete().eq('id', cur.id).select();
        $('cf').close();
        if (error || !data?.length)
            return toast('Delete failed. Run supabase_update_3.sql first.');
        rows = rows.filter(x => x.id != cur.id);
        const box = $('dlg').getBoundingClientRect();
        await FX.crumple($('dlg'));
        $('dlg').close();
        $('dlg').classList.remove('fx-crumple');
        FX.pop(box.left + box.width / 2, box.top + box.height / 2, ['▪', '▫', '✕', '▪'], 18);
        render();
        nav();
        return toast('Submission deleted');
    }
    if (a == 'save') {
        const dec = cur.status == 'Declined', dr = v('dr');
        if (dec && dr.length < 10) {
            $('drb').hidden = false;
            $('dr').focus();
            return toast('Please write a reason (at least 10 characters) for declining');
        }
        const p = { status: cur.status, response: v('rp') || null, notes: v('nt') || null, priority: $('dp').value, sensitive: $('ds').value == '1', decline_reason: dec ? dr : null }, { error } = await sb.from('submissions').update(p).eq('id', cur.id);
        if (error)
            return toast(/decline_needs/.test(error.message) ? 'A reason is required to decline a message' : /priority|column|decline_reason/.test(error.message) ? 'Run the latest SQL update in Supabase first' : 'Could not save changes');
        Object.assign(rows.find(x => x.id == cur.id), p, { updated_at: new Date().toISOString() });
        $('dlg').close();
        render();
        nav();
        return toast('Changes saved');
    }
    if (a == 'photo')
        return $('pf').click();
    if (a == 'rph') {
        pimg = null;
        return $('pv').innerHTML = '';
    }
    if (a == 'msg') {
        if (el && el.disabled)
            return;
        const b = v('mb');
        if (!b && !pimg)
            return toast('Write a message or attach a photo');
        if (el)
            el.disabled = true;
        try {
            let img = null, fell = false;
            if (pimg) {
                const up = await MEDIA.uploadPrivate(sb, pimg, String(cur.id));
                img = up.url;
                fell = !up.stored;
            }
            const { error } = await sb.from('messages').insert({ submission_id: cur.id, sender: 'staff', body: b || null, image: img });
            if (error)
                return toast(/messages|relation/.test(error.message) ? 'Run supabase_update_5.sql in Supabase first' : 'Could not send the message');
            pimg = null;
            if ($('mb')) {
                $('mb').value = '';
                $('pv').innerHTML = '';
                markDirty();
            }
            toast(fell ? 'Message sent. The photo was saved inside the message because the private bucket is not ready; run supabase_update_11_private_proofs.sql.' : 'Message sent', fell ? 6500 : 3000);
            FX.plane(el);
            await loadThread(cur.id);
            const last = $('cht') && $('cht').lastElementChild;
            if (last)
                last.classList.add('fx-pop');
            return;
        }
        finally {
            if (el)
                el.disabled = false;
        }
    }
    if (a == 'pub')
        return guard(el, async () => {
            const t = v('ut'), b = v('ub');
            if (!t || !b)
                return toast('Add a title and details');
            let img = uimg === undefined ? (uedit ? (U.find(x => x.id == uedit) || {}).image : null) : uimg, fell = false;
            if (uimg && uimg.startsWith('data:')) {
                const up = await MEDIA.upload(sb, uimg, 'updates');
                img = up.url;
                fell = !up.stored;
            }
            const p = { title: t, body: b, category: $('ucat').value || null, outcome: $('uo').value, action_date: $('ud').value || null, image: img || null, published: $('up').checked, pinned: $('upn').checked, updated_at: new Date().toISOString() }, { error } = uedit ? await sb.from('updates').update(p).eq('id', uedit) : await sb.from('updates').insert(p);
            if (error)
                return toast(/column|image|outcome|category|pinned/.test(error.message) ? 'Run supabase_update_6.sql in Supabase first' : 'Could not save the update');
            toast(fell ? (uedit ? 'Update saved' : 'Update published') + '. The photo was kept inline; run supabase_update_7.sql for faster photo storage.' : (uedit ? 'Update saved' : 'Update published'), fell ? 6500 : 3000);
            uedit = null;
            uimg = undefined;
            return upd();
        });
    if (a == 'uedit') {
        uedit = el.dataset.id;
        uimg = undefined;
        renderUpd();
        return scrollTo(0, 0);
    }
    if (a == 'ucancel') {
        uedit = null;
        uimg = undefined;
        return renderUpd();
    }
    if (a == 'uph')
        return $('upf').click();
    if (a == 'urph') {
        uimg = null;
        return $('upv').innerHTML = '';
    }
    if (a == 'tgl') {
        await sb.from('updates').update({ published: el.dataset.p != 'true' }).eq('id', el.dataset.id);
        return upd();
    }
    if (a == 'udel') {
        if (!confirm('Delete this update permanently?'))
            return;
        await sb.from('updates').delete().eq('id', el.dataset.id);
        toast('Update removed');
        return upd();
    }
    if (a == 'chem')
        return guard(el, doEmail);
    if (a == 'chpw')
        return guard(el, doPw);
    if (a == 'rsem')
        return guard(el, doResend);
    if (a == 'logo')
        return $('lgf').click();
    if (a == 'rlogo') {
        pend = null;
        return $('lp').innerHTML = '<span>' + esc((v('b_short')[0] || 'V').toUpperCase()) + '</span>';
    }
    if (a == 'sec_proofs')
        return guard(el, secureProofs);
    if (a == 'sec_log')
        return guard(el, showLog);
    if (a == 'tpick')
        return THEME.choose(el.dataset.t);
    if (a == 'tfull')
        return THEME.select(THEME.picked());
    if (a == 'tsave')
        return guard(el, async () => {
            const t = THEME.picked(), fx = $('t_fx').checked;
            const { data, error } = await sb.from('settings').update({ theme: t, theme_fx: fx, updated_at: new Date().toISOString() }).eq('id', 1).select();
            if (error) {
                console.error('Theme save failed:', error);
                const missing = /theme|column|schema cache/i.test(error.message || '');
                return toast(missing ? 'The database is missing the theme settings. Run supabase_update_8.sql in Supabase, then try again.' : 'Could not save the theme: ' + error.message, 8000);
            }
            if (!data?.length)
                return toast('Nothing was saved. Your account may not be allowed to change settings, or the settings row is missing. Run supabase_update_4.sql and sign in as an admin.', 8000);
            BRAND.set({ ...BRAND.get(), theme: t, theme_fx: fx });
            const r = el.getBoundingClientRect();
            FX.pop(r.left + r.width / 2, r.top, THEME.art(), 22);
            toast('Theme published. Students will see it now.');
            if (view == 'themes')
                render();
        });
    if (a == 'sbrand') {
        const b = { school_name: v('b_school') || BRAND.D.school_name, short_name: v('b_short') || BRAND.D.short_name, council_name: v('b_council') || BRAND.D.council_name }, p = { ...b, updated_at: new Date().toISOString() };
        if (pend !== undefined)
            p.logo = pend;
        const { data, error } = await sb.from('settings').update(p).eq('id', 1).select();
        if (error || !data?.length)
            return toast('Could not save. Run supabase_update_4.sql and sign in as an admin.');
        BRAND.set({ ...BRAND.get(), ...b, logo: pend === undefined ? BRAND.get().logo : pend });
        pend = undefined;
        toast('Branding saved');
        return render();
    }
    if (a == 'outall') {
        await sb.auth.signOut({ scope: 'global' });
        location.reload();
    }
}

const legacy = () => U.filter(u => typeof u.image === 'string' && u.image.startsWith('data:')), legacyBanner = () => { const n = legacy().length; return n ? `<div class="ntc warn" style="margin:0 0 14px"><b>${n} photo${n > 1 ? 's are' : ' is'} stored inside the database.</b> That makes the student page slower to load.<br><button class="btn ghost sm" data-a="mig" style="margin-top:8px">Move to fast storage</button></div>` : ''; };

async function doMigrate() {
    let n = 0;
    for (const u of legacy()) {
        const up = await MEDIA.upload(sb, u.image, 'updates');
        if (!up.stored)
            return toast('Photo storage is not set up yet. Run supabase_update_7.sql in Supabase first.', 6500);
        const { data } = await sb.from('updates').update({ image: up.url }).eq('id', u.id).select('id');
        if (data && data.length) {
            u.image = up.url;
            n++;
        }
    }
    try {
        const { data } = await sb.from('messages').select('id,image').like('image', 'data:%').limit(200);
        for (const m of data || []) {
            const up = await MEDIA.uploadPrivate(sb, m.image, 'migrated');
            if (!up.stored)
                break;
            const r = await sb.from('messages').update({ image: up.url }).eq('id', m.id).select('id');
            if (r.data && r.data.length)
                n++;
        }
    }
    catch (e) { }
    toast(n ? 'Moved ' + n + ' photo' + (n > 1 ? 's' : '') + ' to fast storage' : 'Nothing could be moved. Check supabase_update_7.sql was run.', 4500);
    renderUpd();
}

async function upd() { $('view').innerHTML = '<div class="card panel"><div class="empty">Loading…</div></div>'; const { data } = await sb.from('updates').select(COLS.updates).order('created_at', { ascending: false }); if (view != 'updates')
    return; U = data || []; renderUpd(); }

function renderUpd() {
    const e = uedit && U.find(x => x.id == uedit), g = k => e ? (e[k] ?? '') : '', pic = uimg === undefined ? g('image') : uimg;
    $('view').innerHTML = `<div class="g2 upd-grid"><div class="card panel"><h3>${e ? 'Edit update' : 'Post an update'}</h3><p class="mute" style="font-size:.9rem">Shown to students under “You spoke. We acted.”</p>
<label>Title</label><input id="ut" maxlength="100" value="${esc(g('title'))}"><label>What was done <small class="mute">· details</small></label><textarea id="ub" maxlength="1200" style="min-height:120px">${esc(g('body'))}</textarea>
<div class="two"><div><label>Category</label><select id="ucat">${opt('General', CATS, g('category'))}</select></div><div><label>Outcome</label><select id="uo">${['Implemented', 'In progress', 'Planned'].map(o => `<option ${(g('outcome') || 'Implemented') == o ? 'selected' : ''}>${o}</option>`).join('')}</select></div></div>
<div class="two"><div><label>Date of action</label><input id="ud" type="date" value="${esc(g('action_date') || new Date().toISOString().slice(0, 10))}"></div><div><label>Photo <small class="mute">· optional</small></label><input type="file" id="upf" accept="image/*" hidden><button class="btn ghost" data-a="uph" type="button" style="width:100%">${I('image')} Choose photo</button></div></div>
<div id="upv">${pic && IMG.test(pic) ? `<div class="pvw"><img src="${esc(pic)}" alt=""><button class="ib sm" data-a="urph" aria-label="Remove photo">${I('x')}</button></div>` : ''}</div>
<div class="checks"><label class="chk"><input type="checkbox" id="up" ${!e || e.published ? 'checked' : ''}> Visible to students</label><label class="chk"><input type="checkbox" id="upn" ${e && e.pinned ? 'checked' : ''}> Pin to top</label></div>
<div class="formact"><button class="btn" data-a="pub">${e ? 'Save changes' : 'Publish update'}</button>${e ? '<button class="btn ghost" data-a="ucancel">Cancel</button>' : ''}</div></div>
<div class="card panel"><h3>All updates</h3>${legacyBanner()}${U.map(u => `<div class="ur">${u.image && IMG.test(u.image) ? `<img class="th" src="${u.image}" alt="">` : ''}<div style="flex:1;min-width:0"><b>${esc(u.title)}</b>${u.pinned ? ' <span class="badge">Pinned</span>' : ''}<p class="mute">${esc(u.body.slice(0, 110))}${u.body.length > 110 ? '…' : ''}</p><small class="mute">${esc(u.category || 'General')} · ${esc(u.outcome || 'Implemented')} · ${u.published ? 'Visible' : 'Hidden'} · ${ago(u.created_at)}</small></div><div class="ua"><button class="ib sm" data-a="uedit" data-id="${u.id}" aria-label="Edit">${I('pen')}</button><button class="btn ghost sm" data-a="tgl" data-id="${u.id}" data-p="${u.published}">${u.published ? 'Hide' : 'Show'}</button><button class="ib sm" data-a="udel" data-id="${u.id}" aria-label="Delete">${I('trash')}</button></div></div>`).join('') || '<div class="empty">No updates yet.</div>'}</div></div>`;
}

const securityCard = isAdmin => !isAdmin ? '' : `<div class="card panel" style="grid-column:1/-1"><h3>Security</h3>
    <p class="mute" style="margin:6px 0 12px">Admin tools. Old proof photos that were saved in a public place can be moved to the private bucket, and the log lists recent changes to messages, announcements, settings and accounts.</p>
    <div style="display:flex;flex-wrap:wrap;gap:10px"><button class="btn ghost" data-a="sec_proofs">Make old proof photos private</button><button class="btn ghost" data-a="sec_log">Show recent activity</button></div>
    <div id="seclog"></div></div>`;

async function secureProofs() {
    let moved = 0, failed = 0;
    for (const kind of ['data', 'public']) {
        const { data, error } = await sb.from('messages').select('id,image').like('image', kind == 'data' ? 'data:%' : '%/storage/v1/object/public/media/proofs/%').limit(500);
        if (error)
            return toast('Could not read the messages: ' + error.message, 6000);
        for (const m of data || []) {
            try {
                const blob = await (await fetch(m.image)).blob();
                const dataUrl = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); });
                const up = await MEDIA.uploadPrivate(sb, dataUrl, 'migrated');
                if (!up.stored)
                    return toast('The private bucket is not ready. Run supabase_update_11_private_proofs.sql first.', 7000);
                const r = await sb.from('messages').update({ image: up.url }).eq('id', m.id).select('id');
                if (!r.data || !r.data.length) {
                    failed++;
                    continue;
                }
                moved++;
                if (kind == 'public') {
                    const path = m.image.split('/object/public/media/')[1];
                    if (path)
                        await sb.storage.from('media').remove([path]);
                }
            }
            catch (e) {
                failed++;
            }
        }
    }
    toast(moved ? 'Moved ' + moved + ' photo' + (moved > 1 ? 's' : '') + ' to private storage' + (failed ? ', ' + failed + ' could not be moved' : '') : (failed ? failed + ' photos could not be moved' : 'No public proof photos were found.'), 6000);
}

async function showLog() {
    const { data, error } = await sb.from('audit_log').select('at,actor_email,action,target,detail').order('at', { ascending: false }).limit(40);
    if (error)
        return toast('The audit log is not set up yet. Run supabase_update_10_limits_and_audit.sql.', 6000);
    $('seclog').innerHTML = (data || []).length ? '<div class="seclist">' + data.map(x => `<div class="secrow"><b>${esc(x.action)}</b><span>${esc(x.target || '')}</span><small>${esc(x.actor_email || 'system')} / ${esc(x.detail ? JSON.stringify(x.detail).slice(0, 110) : '')} / ${new Date(x.at).toLocaleString()}</small></div>`).join('') + '</div>' : '<p class="mute">Nothing has been recorded yet.</p>';
}

const themesView = () => THEME.panel
    ? `<div class="g2" style="grid-template-columns:1fr">${THEME.panel(me.role == 'admin')}</div>`
    : '<div class="card panel"><div class="empty">The theme scripts are missing. Upload themes.js, seasons.js and theme-studio.js.</div></div>';
const acct = () => {
    pend = undefined;
    const br = BRAND.get(), ad = me.role == 'admin', dis = ad ? '' : 'disabled';
    return `<div class="g2" style="grid-template-columns:1fr 1fr">${securityCard(ad)}<div class="card panel" style="grid-column:1/-1"><h3>School branding</h3><div class="brand"><div><div class="lp" id="lp">${br.logo ? `<img src="${esc(br.logo)}" alt="">` : `<span>${esc((br.short_name[0] || 'V').toUpperCase())}</span>`}</div>${ad ? `<input type="file" id="lgf" accept="image/*" hidden><div style="margin-top:12px;display:flex;gap:6px"><button class="btn ghost sm" data-a="logo">Upload logo</button><button class="btn ghost sm" data-a="rlogo">Remove</button></div>` : ''}</div>
<div style="flex:1;width:100%"><div class="two3"><div><label>School name</label><input id="b_school" maxlength="80" value="${esc(br.school_name)}" ${dis}></div><div><label>Short name <small class="mute">· top bar</small></label><input id="b_short" maxlength="12" value="${esc(br.short_name)}" ${dis}></div><div><label>Council or office</label><input id="b_council" maxlength="60" value="${esc(br.council_name)}" ${dis}></div></div>${ad ? '<br><button class="btn" data-a="sbrand">Save branding</button> <small class="mute" style="margin-left:8px">PNG, JPG, SVG or WebP. Resized automatically.</small>' : '<p class="mute" style="margin-top:12px">Only admins can change branding.</p>'}</div></div></div><div class="card panel"><h3>Your account</h3><div class="kv"><span>Name</span><b>${esc(me.name || '—')}</b></div><div class="kv"><span>Email</span><b>${esc(me.email)}</b></div><div class="kv"><span>Role</span><b>${esc(me.role)}</b></div>${me.pending ? `<div class="kv"><span>Pending email</span><b>${esc(me.pending)}</b></div>` : ''}<br><button class="btn ghost" data-a="outall">${I('logout')} Sign out of all devices</button></div>
<div class="card panel"><h3>Change email</h3>${me.pending ? `<div class="ntc warn" style="margin:0 0 14px"><b>Waiting for confirmation</b><br>A link was sent to ${esc(me.pending)}. Your sign-in email stays ${esc(me.email)} until you open it. If a link also reached your current inbox, open that one too.<br><button class="btn ghost sm" data-a="rsem">Resend email</button></div>` : ''}<p class="mute" style="font-size:.9rem">We email a confirmation link. Your sign-in email only changes after you open it, so use an address you can read.</p><label>New email</label><input id="ne" type="email" autocomplete="email">${recovery ? '' : '<label>Current password</label><input id="ec" type="password" autocomplete="current-password">'}<br><button class="btn" data-a="chem">Update email</button>${mbox('em')}</div>
<div class="card panel" style="grid-column:1/-1"><h3>Change password</h3>${recovery ? '<div class="ntc warn" style="margin:0 0 14px">You opened a password-reset link, so you can choose a new password without entering the old one.</div>' : ''}<div class="two3">${recovery ? '' : '<div><label>Current password</label><input id="cp" type="password" autocomplete="current-password"></div>'}<div><label>New password <small class="mute">&middot; 8+ characters</small></label><input id="np" type="password" autocomplete="new-password"></div><div><label>Confirm new password</label><input id="np2" type="password" autocomplete="new-password"></div></div><br><button class="btn" data-a="chpw">Update password</button>${mbox('pw')}</div></div>`;
};
let MSG = {};
const redir = () => location.origin + location.pathname, mbox = k => { const m = MSG[k]; return `<p class="ntc ${m ? m.k : ''}" id="m_${k}" role="status" ${m ? '' : 'hidden'}>${esc(m ? m.t : '')}</p>`; };

function setMsg(k, t, kind, re) { MSG[k] = { t, k: kind }; if (re)
    return view == 'account' && render(); const e = $('m_' + k); if (e) {
    e.textContent = t;
    e.className = 'ntc ' + kind;
    e.hidden = false;
} }

function niceErr(e, f) {
    const s = ((e && e.code) || '') + ' ' + ((e && e.message) || '');
    if (/rate.?limit|only request this|too many/i.test(s))
        return 'Too many requests. Wait a few minutes, then try again.';
    if (/not.?authorized/i.test(s))
        return 'Supabase cannot email this address yet. Its built-in sender only reaches your own team members. Add this address to your Supabase team, or set up a custom SMTP sender.';
    if (/email_exists|already (been )?registered|already exists/i.test(s))
        return 'That email address is already used by another account.';
    if (/same_password|different from the old/i.test(s))
        return 'Your new password must be different from your current one.';
    if (/weak_password/i.test(s))
        return e.message;
    if (/reauth|recent login/i.test(s))
        return 'For security, sign out, sign in again, then retry.';
    if (/session_not_found|jwt|not authenticated|session/i.test(s))
        return 'Your session has expired. Sign in again, then retry.';
    return (e && e.message) || f || 'Something went wrong. Try again.';
}

async function guard(b, fn) { if (!b || b.disabled)
    return; b.disabled = true; const t = b.textContent; b.textContent = 'Please wait\u2026'; try {
    await fn();
}
catch (e) {
    toast('Something went wrong. Check your connection and try again.', 5000);
}
finally {
    if (b.isConnected) {
        b.disabled = false;
        b.textContent = t;
    }
} }

async function reauth(pw) { const { error } = await sb.auth.signInWithPassword({ email: me.email, password: pw }); if (!error)
    return true; return /invalid_credentials|invalid login/i.test((error.code || '') + ' ' + error.message) ? 'Your current password is incorrect.' : niceErr(error); }

async function refreshMe() { if (refreshMe.b)
    return; refreshMe.b = 1; try {
    const { data: { user } } = await sb.auth.getUser();
    if (user) {
        me.email = user.email;
        me.pending = user.new_email || null;
        show(true);
        if (view == 'account')
            render();
    }
}
catch (e) { }
finally {
    refreshMe.b = 0;
} }

function flash() { if (flash.d)
    return; flash.d = 1; const m = RH.err ? 'That link did not work (' + RH.err + '). Request a new one from the Account page or Forgot password.' : RH.msg || (RH.type == 'email_change' ? 'Your new email address is confirmed.' : ''); if (!m)
    return; try {
    history.replaceState(null, '', location.pathname);
}
catch (e) { } $('app').hidden ? ($('lerr').textContent = m) : toast(m, 9000); }

async function doEmail() {
    const m = $('ne').value.trim().toLowerCase(), c = $('ec') ? $('ec').value : '';
    if (!/^\S+@\S+\.\S+$/.test(m))
        return setMsg('em', 'Enter a valid email address.', 'err');
    if (m == String(me.email || '').toLowerCase())
        return setMsg('em', 'That is already your sign-in email.', 'err');
    if (me.pending && m == me.pending.toLowerCase())
        return setMsg('em', 'A link was already sent to that address. Use Resend email above.', 'err');
    if (!recovery) {
        if (!c)
            return setMsg('em', 'Enter your current password to continue.', 'err');
        const ok = await reauth(c);
        if (ok !== true)
            return setMsg('em', ok, 'err');
    }
    const { data, error } = await sb.auth.updateUser({ email: m }, { emailRedirectTo: redir() });
    if (error)
        return setMsg('em', niceErr(error), 'err');
    me.pending = (data && data.user && data.user.new_email) || m;
    setMsg('em', 'Confirmation email sent to ' + m + '. Open the link in it to finish. You may also get one at your current address; open that one too if so. Check spam if nothing arrives.', 'ok', true);
}

async function doResend() { if (!me.pending)
    return; const { error } = await sb.auth.updateUser({ email: me.pending }, { emailRedirectTo: redir() }); setMsg('em', error ? niceErr(error) : 'Sent again to ' + me.pending + '. Check the inbox and spam folder.', error ? 'err' : 'ok', true); }

async function doPw() {
    const c = $('cp') ? $('cp').value : '', n = $('np').value, n2 = $('np2').value;
    if (n.length < 8)
        return setMsg('pw', 'Use at least 8 characters for the new password.', 'err');
    if (n != n2)
        return setMsg('pw', 'The new passwords do not match.', 'err');
    if (!recovery) {
        if (!c)
            return setMsg('pw', 'Enter your current password.', 'err');
        if (c == n)
            return setMsg('pw', 'Your new password must be different from your current one.', 'err');
        const ok = await reauth(c);
        if (ok !== true)
            return setMsg('pw', ok, 'err');
    }
    const { error } = await sb.auth.updateUser({ password: n });
    if (error)
        return setMsg('pw', niceErr(error), 'err');
    recovery = false;
    setMsg('pw', 'Password updated. Use it the next time you sign in.', 'ok', true);
    toast('Password updated');
}

$('view').addEventListener('keydown', e => { if (e.key == 'Enter' && e.target.matches && e.target.matches('#ne,#ec,#cp,#np,#np2')) {
    e.preventDefault();
    const b = e.target.closest('.panel').querySelector('[data-a=chem],[data-a=chpw]');
    b && b.click();
} });
$('view').addEventListener('keydown', e => { const l = e.target.classList && e.target.classList.contains('li') ? e.target : null; if (l && (e.key == 'Enter' || e.key == ' ')) {
    e.preventDefault();
    openD(l.dataset.id);
} });
setInterval(() => { if (!document.hidden && me.id && Date.now() - lastLoad > (live ? 300000 : 90000))
    load(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && me.id)
    load(); });

if (recovery)
    view = 'account';

boot();
