/* ============================================================
   Student page logic
   Form, daily limit, tracking, saved submissions panel, live stats, updates feed.
   ============================================================ */

let sb;

try {
    sb = supabase.createClient(CFG.url, CFG.key);
}
catch (e) { }

const READY = !!sb && !/YOUR_/.test(CFG.url);

if (!READY)
    sb = { rpc: async () => ({ error: { message: 'setup' } }), auth: { getSession: async () => ({ data: { session: null } }), signInWithPassword: async () => ({ error: { message: 'setup' } }), signOut: async () => { } }, from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: async () => ({ data: [] }) }; return q; } };

BRAND.load(sb);

const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KINDS = ['Suggestion', 'Concern', 'Feedback'], CATS = ['Academics', 'School Facilities', 'Canteen', 'Student Services', 'School Events', 'Student Council', 'Other Concerns'], ST = ['Received', 'Under Review', 'In Progress', 'Resolved'];
let kind = KINDS[0], last;
const codes = () => { try {
    return JSON.parse(localStorage.vciCodes || '[]');
}
catch (e) {
    return [];
} };
const EM = { Suggestion: '', Concern: '', Feedback: '' }, CE = {};

function chips() { $('kinds').innerHTML = KINDS.map(x => `<button type="button" class="chip ${kind == x ? 'on' : ''}" data-v="${x}" aria-pressed="${kind == x}">${x}</button>`).join(''); }

$('kinds').onclick = e => { const b = e.target.closest('[data-v]'); if (!b)
    return; kind = b.dataset.v; $('kinds').querySelectorAll('[data-v]').forEach(x => { const on = x.dataset.v == kind; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); };
chips();
$('cat').innerHTML = '<option value="" disabled selected>Choose a category…</option>' + CATS.map(c => `<option value="${c}">${c}</option>`).join('');
$('body').oninput = () => $('cnt').textContent = $('body').value.length;

const LIM = 3, day = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }), dev = localStorage.vciDev || (localStorage.vciDev = crypto.randomUUID());
const used = () => { try {
    const q = JSON.parse(localStorage.vciQ || '{}');
    return q.d == day() ? q.n : 0;
}
catch (e) {
    return 0;
} }, setUsed = n => localStorage.vciQ = JSON.stringify({ d: day(), n });

function quota() { const l = Math.max(0, LIM - used()); $('quota').innerHTML = [0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('') + `<span>${l > 0 ? l + ' of ' + LIM + ' messages left today' : 'Daily limit reached — come back tomorrow'}</span>`; $('send').disabled = l <= 0; }

function burst() { const cs = ['#2547c4', '#e9b44c', '#14a38b', '#e5484d', '#8aa0ff']; for (let i = 0; i < 46; i++) {
    const s = document.createElement('i'), a = Math.random() * 6.28, d = 120 + Math.random() * 260;
    s.className = 'bt';
    s.style.cssText = `background:${cs[i % 5]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 80}px;--r:${Math.random() * 720}deg;border-radius:${i % 3 ? '2px' : '50%'}`;
    $('burstBox').append(s);
    setTimeout(() => s.remove(), 1400);
} }

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function mailIn(m, from, done) {
    if (reduce()) {
        done();
        return;
    }
    const o = document.createElement('div');
    o.className = 'dp';
    o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<div class="dp-scrim"></div><div class="dp-stage"><i class="dp-shadow"></i><div class="dp-top"><i class="dp-slot"></i></div><div class="dp-note"><small></small><b></b><p></p></div><div class="dp-front"><span>Suggestion box</span></div><svg class="dp-ck" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M14 27l8 8 16-17"/></svg></div>';
    const n = o.querySelector('.dp-note'), st = o.querySelector('.dp-stage'), ck = o.querySelector('.dp-ck');
    n.children[0].textContent = m.k;
    n.children[1].textContent = m.t;
    n.children[2].textContent = m.b;
    const fr = from.getBoundingClientRect(), vt = Math.max(fr.top, 0), vb = Math.min(fr.bottom, innerHeight), sx = fr.left + fr.width / 2, sy = vb > vt ? (vt + vb) / 2 : innerHeight / 2;
    from.classList.add('fold');
    document.body.append(o);
    const r = n.getBoundingClientRect(), dx = sx - (r.left + r.width / 2), dy = sy - (r.top + r.height / 2), t = (x, y, s, a) => `translate(${x}px,${y}px) rotate(${a}deg) scale(${s})`;
    n.animate([
        { transform: t(dx, dy, .5, -8), opacity: 0, offset: 0, easing: 'cubic-bezier(.2,.9,.3,1.25)' },
        { transform: t(dx, dy, 1, -3), opacity: 1, offset: .17, easing: 'cubic-bezier(.45,0,.2,1)' },
        { transform: t(dx * .35, dy * .35 - 46, 1.04, -7), opacity: 1, offset: .38, easing: 'cubic-bezier(.3,0,.2,1)' },
        { transform: t(0, 0, 1, 0), opacity: 1, offset: .6, easing: 'cubic-bezier(.5,0,.3,1)' },
        { transform: t(0, 0, .55, 0), opacity: 1, offset: .72, easing: 'cubic-bezier(.55,0,.9,.5)' },
        { transform: t(0, 118, .55, 0), opacity: 1, offset: 1 }
    ], { duration: 1500, fill: 'forwards' });
    let fin = false;
    const T = [], later = (f, ms) => T.push(setTimeout(f, ms));
    const thump = () => {
        o.classList.add('ok');
        st.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04,.9)', offset: .3 }, { transform: 'scale(.99,1.04)', offset: .62 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
        ck.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.18)', offset: .6 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    };
    const finish = () => { if (fin)
        return; fin = true; T.forEach(clearTimeout); o.classList.add('out'); from.classList.remove('fold'); done(); setTimeout(() => o.remove(), 340); };
    o.onclick = finish;
    o.addEventListener('wheel', e => e.preventDefault(), { passive: false });
    o.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    later(() => n.style.zIndex = 2, 900);
    later(thump, 1460);
    later(finish, 2200);
}

function typeCode(c) { const el = $('ref'), ch = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let n = 0; const t = setInterval(() => { n++; el.textContent = c.split('').map((x, i) => x == '-' || i < n / 2 ? x : ch[Math.random() * ch.length | 0]).join(''); if (n >= c.length * 2) {
    clearInterval(t);
    el.textContent = c;
} }, 40); }

const tabs = [...document.querySelectorAll('.tabbar a')], spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && tabs.forEach(a => a.classList.toggle('on', a.getAttribute('href') == '#' + e.target.id))), { rootMargin: '-35% 0px -55% 0px' });

['share', 'track', 'updates', 'faq'].forEach(i => spy.observe($(i)));

const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .1 });

document.querySelectorAll('.rv').forEach(el => io.observe(el));

const toast = m => { const l = $('live'); if (l) {
    l.textContent = '';
    setTimeout(() => { l.textContent = m; }, 40);
} const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('aria-hidden', 'true'); t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2600); };

$('f').onsubmit = async (e) => {
    e.preventDefault();
    if ($('hp').value || used() >= LIM)
        return;
    const b = $('send');
    b.disabled = true;
    b.innerHTML = '<span class="sp"></span> Sending…';
    const { data, error } = await sb.rpc('submit_suggestion', { p_kind: kind, p_category: $('cat').value, p_title: $('title').value.trim(), p_body: $('body').value.trim(), p_device: dev });
    b.textContent = 'Submit';
    /* never trust the reply blindly: accept a plain code or {ref}, treat {error} as a failure, and use only a code that looks like one */
    const ref = typeof data === 'string' ? data : data && data.ref;
    const fail = error || (data && data.error ? { message: String(data.error) } : null) || (/^[A-Z0-9-]{6,32}$/.test(String(ref || '')) ? null : { message: 'failed' });
    if (fail) {
        const error = fail;
        if (/limit/.test(error.message))
            setUsed(LIM);
        quota();
        return toast(error.message == 'setup' ? 'Not connected to Supabase yet — see assets/config.js' : /too_many/.test(error.message) ? 'Too many messages are coming from this network right now. Please try again in a little while.' : /limit/.test(error.message) ? "You've reached today's limit of 3 messages." : 'Could not send. Please check your entries and try again.');
    }
    last = { c: ref, t: $('title').value.trim() };
    $('rem').checked = false;
    setUsed(used() + 1);
    quota();
    const note = { k: kind, t: last.t, b: $('body').value.trim() };
    mailIn(note, $('formBox'), () => { $('formBox').classList.add('hide'); $('done').classList.remove('hide'); $('done').classList.add('pop'); typeCode(ref); $('done').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('f').reset(); $('cnt').textContent = '0'; setTimeout(burst, 180); });
};

const ago = d => { const t = (Date.now() - new Date(d)) / 1e3; return t < 60 ? 'just now' : t < 3600 ? Math.floor(t / 60) + 'm ago' : t < 86400 ? Math.floor(t / 3600) + 'h ago' : t < 604800 ? Math.floor(t / 86400) + 'd ago' : new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const seenGet = () => { try {
    return JSON.parse(localStorage.vciSeen || '{}');
}
catch (e) {
    return {};
} }, seenSet = m => { try {
    localStorage.vciSeen = JSON.stringify(m);
}
catch (e) { } }, staffN = d => ((d && d.messages) || []).filter(x => x.from == 'staff').length;

function markSeen(c, d) { if (!codes().some(x => x.c == c))
    return; const m = seenGet(); m[c] = { n: staffN(d), s: d.status, r: d.response || '' }; seenSet(m); }

const flag = (c, d) => { const sn = seenGet()[c] || { n: 0, s: 'Received', r: '' }; if (staffN(d) > sn.n || (d.response && d.response !== sn.r))
    return 'reply'; return d.status !== sn.s ? 'status' : ''; };
let MINE = {}, toldNew = false;

function setNotif(n) { window.TPFX = () => n ? '(' + n + ') ' : ''; BRAND.title(); document.querySelectorAll('a[href="#track"]').forEach(a => a.classList.toggle('dotn', n > 0)); }

function drawMine() {
    const l = codes(), box = $('mine');
    if (!l.length) {
        box.innerHTML = '';
        return setNotif(0);
    }
    let n = 0;
    box.innerHTML = '<div class="mh"><h4 class="sub" style="margin:0">Your submissions on this device</h4><small class="mute">Only visible here</small><button type="button" class="mclear" data-clear="1">Clear all</button></div><div class="ml">' + l.map(x => {
        const d = MINE[x.c], f = d ? flag(x.c, d) : '';
        if (f)
            n++;
        const st = d ? `<span class="badge ${esc(d.status).replace(/ /g, '')}">${esc(d.status)}</span>` : (MINE[x.c] === null ? '<span class="badge">Not found</span>' : '');
        const meta = d ? 'Updated ' + ago(d.updated_at || d.created_at) : (READY && MINE[x.c] !== null ? 'Checking…' : '');
        return `<div class="mw"><button type="button" class="mc ${f ? 'new' : ''}" data-c="${esc(x.c)}"><span class="mt"><b>${esc((d && d.title) || x.t || 'Untitled')}</b>${st}</span><span class="ms"><code>${esc(x.c)}</code>${meta ? ' · ' + meta : ''}${f ? `<span class="np">${f == 'reply' ? 'New reply' : 'Status updated'}</span>` : ''}</span></button><button type="button" class="mx" data-rm="${esc(x.c)}" aria-label="Forget ${esc(x.c)} on this device"><svg class="i"><use href="#i-x"/></svg></button></div>`;
    }).join('') + '</div>';
    setNotif(n);
}

async function refreshMine() {
    const l = codes();
    if (!l.length || !READY)
        return;
    await Promise.all(l.map(async (x) => { try {
        const { data, error } = await sb.rpc('track_thread', { p_ref: x.c });
        if (!error)
            MINE[x.c] = data || null;
    }
    catch (e) { } }));
    drawMine();
    if (!toldNew) {
        const n = l.filter(x => MINE[x.c] && flag(x.c, MINE[x.c])).length;
        if (n) {
            toldNew = true;
            toast(n == 1 ? 'You have a new update on one of your messages' : 'You have new updates on ' + n + ' of your messages');
        }
    }
}

function saveCode() { let l = codes().filter(x => x.c != last.c); if ($('rem').checked) {
    l.unshift(last);
    const m = seenGet();
    if (!m[last.c]) {
        m[last.c] = { n: 0, s: 'Received', r: '' };
        seenSet(m);
    }
} try {
    localStorage.vciCodes = JSON.stringify(l.slice(0, 8));
}
catch (e) { } drawMine(); refreshMine(); }

$('rem').onchange = saveCode;

function openCode(c) { $('tcode').value = c; track(c).then(() => $('tres').scrollIntoView({ behavior: 'smooth', block: 'start' })); }

$('mine').onclick = e => {
    if (e.target.closest('[data-clear]')) {
        try {
            localStorage.removeItem('vciCodes');
            localStorage.removeItem('vciSeen');
        }
        catch (x) { }
        MINE = {};
        return drawMine();
    } const x = e.target.closest('[data-rm]'); if (x) {
    const c = x.dataset.rm;
    try {
        localStorage.vciCodes = JSON.stringify(codes().filter(y => y.c != c));
    }
    catch (e) { }
    const m = seenGet();
    delete m[c];
    seenSet(m);
    delete MINE[c];
    return drawMine();
} const b = e.target.closest('[data-c]'); if (b)
    openCode(b.dataset.c); };
drawMine();
refreshMine();
setInterval(() => { if (!document.hidden)
    refreshMine(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden)
    refreshMine(); });
quota();

if (!READY)
    $('setup').classList.remove('hide');

$('copy').onclick = () => { navigator.clipboard.writeText($('ref').textContent); const c = $('copy'); c.textContent = 'Copied'; setTimeout(() => c.textContent = 'Copy code', 1800); };
$('again').onclick = () => { $('done').classList.add('hide'); $('done').classList.remove('pop'); $('formBox').classList.remove('hide'); };

let tcur = '', tmr;
const IMG = { test: s => MEDIA.ok(s) }, ft = d => new Date(d).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

async function track(code, quiet) {
    const r = $('tres');
    if (!quiet)
        r.innerHTML = '<p class="mute" style="margin-top:14px">Looking…</p>';
    const { data: s, error } = await sb.rpc('track_thread', { p_ref: code });
    if (error && /too_many/.test(error.message)) {
        r.innerHTML = '<p class="mute" style="margin-top:14px">Too many attempts. Please wait a few minutes and try again.</p>';
        return;
    }
    if (error || !s) {
        clearInterval(tmr);
        return r.innerHTML = `<p style="margin-top:16px">${error && error.message == 'setup' ? 'Not connected to Supabase yet.' : 'No submission found for that code. Double-check and try again.'}</p>`;
    }
    tcur = code;
    markSeen(code, s);
    if (codes().some(x => x.c == code)) {
        MINE[code] = s;
        drawMine();
    }
    const i = ST.indexOf(s.status), typed = ($('rbody') || {}).value || '', ms = s.messages || [];
    r.innerHTML = `<div style="margin-top:20px" class="row"><h3>${esc(s.title)}</h3><span class="badge ${esc(s.status).replace(/ /g, '')}">${esc(s.status)}</span></div><p class="mute">${esc(s.kind)} · ${esc(s.category)} · sent ${new Date(s.created_at).toLocaleDateString()}${s.updated_at ? ' · last update ' + new Date(s.updated_at).toLocaleDateString() : ''}</p>` +
        (s.status == 'Declined' ? `<div class="why"><b>Why this was declined</b><p>${esc(s.decline_reason || 'No reason was recorded.')}</p></div>` : `<div class="steps">${ST.map((x, k) => `<div class="${k <= i ? 'done' : ''}" style="--i:${k}">${x}</div>`).join('')}</div>`) +
        (s.response ? `<div class="card note"><b>Official reply</b><p>${esc(s.response)}</p></div>` : '') +
        `<h4 class="sub">Conversation</h4><div class="chat" id="chat">${ms.length ? ms.map(m => `<div class="b ${m.from == 'student' ? 'me' : ''}"><span>${m.from == 'staff' ? 'Student Council' : 'You'} · ${ft(m.at)}</span>${m.body ? `<p>${esc(m.body)}</p>` : ''}${MEDIA.img(m.image, 'Photo from the council', 'data-lb="1" tabindex="0" role="button" aria-label="View photo larger"')}</div>`).join('') : '<p class="mute" style="font-size:.9rem">No messages yet. The council may post updates or photo proof here.</p>'}</div>` +
        (s.replies_open ? `<form id="rf" class="rf"><textarea id="rbody" maxlength="1000" required placeholder="Write a reply to the council…"></textarea><button class="btn" id="rsend">Send</button></form>` : `<p class="mute" style="font-size:.85rem;margin-top:12px">Replies are off for this message. The council can turn them on if they need more details from you.</p>`) +
        `<details class="tl"><summary class="sub" style="cursor:pointer">Progress history</summary><ul style="padding:0">${(s.events || []).map(e => `<li><b>${e.detail == 'Received' ? 'Received' : 'Status changed to ' + esc(e.detail)}</b> · ${ft(e.at)}</li>`).join('')}</ul></details>`;
    if ($('rbody'))
        $('rbody').value = typed;
    const c = $('chat');
    c.scrollTop = c.scrollHeight;
    MEDIA.resolveStudent(r, code).then(() => { c.scrollTop = c.scrollHeight; });
    clearInterval(tmr);
    tmr = setInterval(() => { if (!document.hidden && !(($('rbody') || {}).value))
        track(tcur, true); }, 30000);
}

$('tf').onsubmit = e => { e.preventDefault(); const c = $('tcode').value.trim().toUpperCase(); if (c)
    track(c); };
$('tres').addEventListener('submit', async (e) => {
    if (e.target.id != 'rf')
        return;
    e.preventDefault();
    const b = $('rsend');
    b.disabled = true;
    const { data: rr, error: e0 } = await sb.rpc('student_reply', { p_ref: tcur, p_body: $('rbody').value.trim() });
    const error = e0 || (rr && rr.ok === false ? { message: rr.error || 'failed' } : null);
    b.disabled = false;
    if (error)
        return toast(/too_many/.test(error.message) ? 'Too many attempts. Please wait a few minutes.' : /limit/.test(error.message) ? 'Daily reply limit reached for this message.' : /closed/.test(error.message) ? 'Replies are closed for this message.' : 'Could not send your reply.');
    $('rbody').value = '';
    await track(tcur, true);
    toast('Reply sent');
});
$('tres').addEventListener('click', e => { if (e.target.dataset.lb)
    openLb(e.target); });

const lb = $('lb'), lbi = $('lbi');
let lbFrom = null;
const lbMove = f => { const to = lbi.getBoundingClientRect(); return { x: f.left + f.width / 2 - (to.left + to.width / 2), y: f.top + f.height / 2 - (to.top + to.height / 2), s: Math.max(.05, Math.min(f.width / to.width, f.height / to.height)) }; };

function openLb(t) {
    lbFrom = t;
    lbi.getAnimations().forEach(a => a.cancel());
    const h = t.closest('.up') && t.closest('.up').querySelector('h3');
    lbi.alt = t.getAttribute('alt') || (h ? h.textContent : '') || 'Image preview';
    lbi.style.visibility = 'hidden';
    lbi.src = t.src;
    document.documentElement.classList.add('lb-open');
    if (!lb.open)
        lb.showModal();
    const go = () => {
        lbi.style.visibility = '';
        if (reduce() || !lb.open)
            return;
        const f = t.getBoundingClientRect();
        if (!f.width || !lbi.getBoundingClientRect().width)
            return;
        const k = lbMove(f);
        lbi.animate([{ transform: `translate(${k.x}px,${k.y}px) scale(${k.s})`, opacity: .15 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.85,.25,1)' });
    };
    lbi.decode ? lbi.decode().then(go, go) : go();
}

function closeLb() {
    if (!lb.open || lb.classList.contains('closing'))
        return;
    const end = () => { lbi.getAnimations().forEach(a => a.cancel()); lb.close(); lb.classList.remove('closing'); document.documentElement.classList.remove('lb-open'); lbi.removeAttribute('src'); };
    if (reduce())
        return end();
    lb.classList.add('closing');
    let kf = [{ transform: 'none', opacity: 1 }, { transform: 'scale(.9)', opacity: 0 }];
    if (lbFrom && lbFrom.isConnected) {
        const f = lbFrom.getBoundingClientRect();
        if (f.width && f.bottom > 0 && f.top < innerHeight) {
            const k = lbMove(f);
            kf = [{ transform: 'none', opacity: 1 }, { transform: `translate(${k.x}px,${k.y}px) scale(${k.s})`, opacity: 0 }];
        }
    }
    lbi.animate(kf, { duration: 240, easing: 'cubic-bezier(.5,0,.75,.3)', fill: 'forwards' });
    setTimeout(end, 240);
}

lb.addEventListener('cancel', e => { e.preventDefault(); closeLb(); });
lb.addEventListener('click', e => { if (e.target !== lbi)
    closeLb(); });
lb.addEventListener('close', () => document.documentElement.classList.remove('lb-open'));

const kopen = e => { if ((e.key == 'Enter' || e.key == ' ') && e.target.dataset && e.target.dataset.lb) {
    e.preventDefault();
    openLb(e.target);
} };

$('tres').addEventListener('keydown', kopen);
$('ulist').addEventListener('keydown', kopen);

let UP = [], UCAT = '';

function drawUp() {
    const cats = [...new Set(UP.map(u => u.category).filter(Boolean))];
    $('ufil').innerHTML = cats.length ? ['All', ...cats].map(c => `<button type="button" class="chip ${(UCAT || 'All') == c ? 'on' : ''}" data-c="${esc(c)}" aria-pressed="${(UCAT || 'All') == c}">${esc(c)}</button>`).join('') : '';
    const l = UP.filter(u => !UCAT || u.category == UCAT).sort((a, b) => (!!b.pinned - !!a.pinned) || (new Date(b.action_date || b.created_at) - new Date(a.action_date || a.created_at)));
    $('ulist').innerHTML = l.length ? l.map(u => `<article class="card up">${u.image && IMG.test(u.image) ? `<img class="cv" src="${u.image}" alt="" loading="lazy" decoding="async" data-lb="1" tabindex="0" role="button" aria-label="View image larger">` : ''}<div class="ubody"><div class="meta">${u.pinned ? '<span class="badge">Pinned</span>' : ''}${u.category ? `<span class="badge">${esc(u.category)}</span>` : ''}<span class="badge ${(u.outcome || 'Implemented').replace(/ /g, '')}">${esc(u.outcome || 'Implemented')}</span></div><h3>${esc(u.title)}</h3><p class="mute clamp">${esc(u.body)}</p>${u.body.length > 170 ? '<button class="more" data-more="1">Read more</button>' : ''}<small class="mute">${new Date(u.action_date || u.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</small></div></article>`).join('') : '<p class="mute">No updates yet. They will appear here as ideas become action.</p>';
}

$('ufil').onclick = e => { const b = e.target.closest('[data-c]'); if (!b)
    return; const v = b.dataset.c; UCAT = v == 'All' ? '' : v; drawUp(); const n = [...$('ufil').children].find(x => x.dataset.c === v); if (n)
    n.focus(); };
$('ulist').onclick = e => { if (e.target.dataset.lb)
    openLb(e.target); if (e.target.dataset.more) {
    const p = e.target.previousElementSibling;
    p.classList.toggle('clamp');
    e.target.textContent = p.classList.contains('clamp') ? 'Read more' : 'Show less';
} };

function countUp(el) { const to = +el.dataset.n; if (reduce() || to < 2) {
    el.textContent = to;
    return;
} const t0 = performance.now(), d = 900; el.textContent = 0; const f = t => { const p = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1)
    requestAnimationFrame(f); }; requestAnimationFrame(f); }

async function loadStats() {
    try {
        const { data, error } = await sb.rpc('public_stats');
        if (error || !data || !(+data.total > 0))
            return;
        const t = +data.total, r = +data.resolved || 0, mo = +data.month || 0, pct = Math.round(r / t * 100), avg = data.avg_days;
        $('fcA').innerHTML = `<div class="sx"><b class="sn" data-n="${t}">${t}</b><span>${t == 1 ? 'message' : 'messages'} received</span></div><span class="badge">${mo} this month</span>`;
        $('fcB').innerHTML = `<div class="sx"><b class="sn" data-n="${r}">${r}</b><span>resolved</span></div><span class="badge Resolved">${avg != null && r > 0 ? 'Avg ' + avg + ' days to resolve' : pct + '% resolution rate'}</span>`;
        document.querySelectorAll('.sn').forEach(countUp);
    }
    catch (e) { }
}

loadStats();
(async () => { const { data } = await sb.from('updates').select('id,title,body,category,outcome,action_date,image,pinned,created_at').eq('published', true).order('created_at', { ascending: false }).limit(12); UP = data || []; drawUp(); })();
