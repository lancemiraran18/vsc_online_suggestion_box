/* ============================================================
   Submissions trend chart (staff desk > Overview)
   - View by days, weeks, months or years; page backwards and forwards or jump to any date.
   - Colour bars by total, status or type.
   - Hover or focus a bar for a tooltip; click it to list that period's submissions.
   Public API: TREND.mount(element, rows, { open(id) }) and TREND.reset().
   ============================================================ */
(() => {
    const SIZE = { day: 14, week: 12, month: 12, year: 6 };
    const UNIT = { day: 'day', week: 'week', month: 'month', year: 'year' };
    const STATUS = ['Received', 'Under Review', 'In Progress', 'Resolved', 'Declined'];
    const SCOL = { 'Received': '#e9b44c', 'Under Review': '#4f7cff', 'In Progress': '#8b5cf6', 'Resolved': '#16a06b', 'Declined': '#e5484d' };
    const KINDS = ['Suggestion', 'Concern', 'Feedback'];
    const KCOL = { Suggestion: 'var(--y)', Concern: 'var(--p)', Feedback: 'var(--m)' };
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (d, o) => d.toLocaleDateString(undefined, o);
    const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

    /* state survives re-renders (realtime updates), so the chart never jumps back */
    const S = { g: 'day', anchor: new Date(), mode: 'total', sel: null, all: false };
    let el, rows = [], opts = {}, win = [], intro = true;

    /* ---------- dates ---------- */
    const startOf = (d, g) => {
        const x = new Date(d);
        x.setHours(0, 0, 0, 0);
        if (g === 'week')
            x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
        if (g === 'month')
            x.setDate(1);
        if (g === 'year')
            x.setMonth(0, 1);
        return x;
    };
    const add = (d, g, k) => {
        const x = new Date(d);
        if (g === 'day')
            x.setDate(x.getDate() + k);
        else if (g === 'week')
            x.setDate(x.getDate() + 7 * k);
        else if (g === 'month')
            x.setMonth(x.getMonth() + k);
        else
            x.setFullYear(x.getFullYear() + k);
        return x;
    };
    const atToday = () => startOf(S.anchor, S.g) >= startOf(new Date(), S.g);

    function buckets() {
        const n = SIZE[S.g], last = startOf(S.anchor, S.g);
        return [...Array(n)].map((_, i) => {
            const s = add(last, S.g, i - n + 1);
            return { s, e: add(s, S.g, 1), rows: [] };
        });
    }

    function label(b, i) {
        const g = S.g;
        if (g === 'day')
            return startOf(new Date(), 'day').getTime() === b.s.getTime() ? 'Today' : (i === 0 || b.s.getDate() === 1 ? fmt(b.s, { month: 'short', day: 'numeric' }) : String(b.s.getDate()));
        if (g === 'week')
            return fmt(b.s, { month: 'short', day: 'numeric' });
        if (g === 'month')
            return fmt(b.s, { month: 'short' }) + (i === 0 || b.s.getMonth() === 0 ? " '" + String(b.s.getFullYear()).slice(2) : '');
        return String(b.s.getFullYear());
    }

    function longLabel(b) {
        const g = S.g;
        if (g === 'day')
            return fmt(b.s, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        if (g === 'week')
            return 'Week of ' + fmt(b.s, { month: 'short', day: 'numeric' }) + ' to ' + fmt(add(b.e, 'day', -1), { month: 'short', day: 'numeric', year: 'numeric' });
        if (g === 'month')
            return fmt(b.s, { month: 'long', year: 'numeric' });
        return String(b.s.getFullYear());
    }

    const short = b => (S.g === 'month' ? fmt(b.s, { month: 'short', year: 'numeric' }) : S.g === 'year' ? String(b.s.getFullYear()) : fmt(b.s, { month: 'short', day: 'numeric' }));

    function rangeText() {
        const a = win[0], z = win[win.length - 1], g = S.g;
        if (g === 'day')
            return fmt(a.s, { month: 'short', day: 'numeric' }) + ' to ' + fmt(z.s, { month: 'short', day: 'numeric', year: 'numeric' });
        if (g === 'week')
            return fmt(a.s, { month: 'short', day: 'numeric' }) + ' to ' + fmt(add(z.e, 'day', -1), { month: 'short', day: 'numeric', year: 'numeric' });
        if (g === 'month')
            return fmt(a.s, { month: 'short', year: 'numeric' }) + ' to ' + fmt(z.s, { month: 'short', year: 'numeric' });
        return a.s.getFullYear() + ' to ' + z.s.getFullYear();
    }

    /* ---------- numbers ---------- */
    function niceMax(m) {
        const step = m <= 20 ? 2 : m <= 50 ? 10 : m <= 100 ? 20 : 10 ** Math.floor(Math.log10(m));
        return Math.max(4, Math.ceil(m / step) * step);
    }

    function segs(b) {
        if (S.mode === 'status')
            return STATUS.map(k => [k, b.rows.filter(r => r.status === k).length, SCOL[k]]).filter(x => x[1]);
        if (S.mode === 'type')
            return KINDS.map(k => [k, b.rows.filter(r => r.kind === k).length, KCOL[k]]).filter(x => x[1]);
        return b.rows.length ? [['Total', b.rows.length, 'var(--pri)']] : [];
    }

    function countUp(node, to, dec) {
        if (reduce() || !to) {
            node.textContent = to.toFixed(dec);
            return;
        }
        const t0 = performance.now();
        const tick = t => {
            const p = Math.min(1, (t - t0) / 800);
            node.textContent = (to * (1 - (1 - p) ** 3)).toFixed(dec);
            if (p < 1)
                requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    /* ---------- markup ---------- */
    const seg2 = (attr, items, cur) => items.map(([v, l]) => `<button type="button" data-${attr}="${v}" aria-pressed="${v === cur}">${l}</button>`).join('');

    function statsHtml(total, mx) {
        const n = win.length, prevStart = add(win[0].s, S.g, -n).getTime(), from = win[0].s.getTime();
        const prev = rows.filter(r => { const t = new Date(r.created_at).getTime(); return t >= prevStart && t < from; }).length;
        const peak = win.reduce((m, b) => (b.rows.length > m.rows.length ? b : m), win[0]);
        let d = '<span class="tr-d flat">Same</span>';
        if (!prev && total)
            d = '<span class="tr-d up">New</span>';
        else if (prev && total !== prev)
            d = `<span class="tr-d ${total > prev ? 'up' : 'down'}">${total > prev ? '+' : ''}${Math.round((total - prev) / prev * 100)}%</span>`;
        return `<div class="tr-stats">
            <div class="tr-st"><small>Total</small><b class="tr-num" data-to="${total}" data-dec="0">0</b></div>
            <div class="tr-st"><small>Average per ${UNIT[S.g]}</small><b class="tr-num" data-to="${total / n}" data-dec="1">0</b></div>
            <div class="tr-st"><small>Busiest ${UNIT[S.g]}</small><b>${peak.rows.length}</b><em>${peak.rows.length ? short(peak) : 'none yet'}</em></div>
            <div class="tr-st"><small>vs previous ${n} ${UNIT[S.g]}s</small><b>${d}</b><em>${plural(prev, 'submission')} before</em></div>
        </div>`;
    }

    function detailHtml() {
        const b = win.find(x => x.s.getTime() === S.sel);
        if (!b)
            return '';
        const n = b.rows.length;
        const list = [...b.rows].sort((a, c) => new Date(c.created_at) - new Date(a.created_at)), shown = S.all ? list : list.slice(0, 6);
        const chips = STATUS.map(k => [k, b.rows.filter(r => r.status === k).length]).filter(x => x[1]).map(([k, c]) => `<span><i style="background:${SCOL[k]}"></i>${k} ${c}</span>`).join('');
        return `<div class="tr-dh"><div><b>${longLabel(b)}</b><small>${plural(n, 'submission')}</small></div><button type="button" class="tr-close" data-a="close" aria-label="Close details">&times;</button></div>
            ${chips ? `<div class="tr-chips">${chips}</div>` : ''}
            ${n ? `<div class="tr-list">${shown.map((r, i) => `<button type="button" class="tr-row" style="--r:${i}" data-id="${esc(r.id)}"><i style="background:${SCOL[r.status] || '#999'}"></i><span><b>${esc(r.title)}</b><small>${esc(r.kind)} / ${esc(r.category)} / ${new Date(r.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small></span><em>${esc(r.status)}</em></button>`).join('')}</div>
            ${list.length > 6 ? `<button type="button" class="tr-more" data-a="more">${S.all ? 'Show fewer' : 'Show all ' + list.length}</button>` : ''}` : '<p class="tr-none">Nothing was submitted in this period.</p>'}`;
    }

    function draw(animate, dir) {
        win = buckets();
        rows.forEach(r => {
            const t = new Date(r.created_at).getTime(), b = win.find(x => t >= x.s.getTime() && t < x.e.getTime());
            if (b)
                b.rows.push(r);
        });
        const total = win.reduce((a, b) => a + b.rows.length, 0), counts = win.map(b => b.rows.length), peak = Math.max(...counts), mx = niceMax(peak);
        const avg = total / win.length, step = el.clientWidth < 560 ? 2 : 1;
        const legend = S.mode === 'status' ? STATUS.map(k => [k, SCOL[k]]) : S.mode === 'type' ? KINDS.map(k => [k, KCOL[k]]) : [];
        el.innerHTML = `
            <div class="tr-head">
                <div class="tr-title"><h3>Submissions</h3><p class="tr-range" aria-live="polite">${rangeText()}</p></div>
                <div class="tr-ctl">
                    <div class="tr-seg2" role="group" aria-label="Group by">${seg2('g', [['day', 'Days'], ['week', 'Weeks'], ['month', 'Months'], ['year', 'Years']], S.g)}</div>
                    <div class="tr-nav">
                        <button type="button" class="ib" data-a="prev" aria-label="Earlier"><svg class="i"><use href="#i-chevl"/></svg></button>
                        <button type="button" class="tr-today" data-a="today" ${atToday() ? 'disabled' : ''}>Today</button>
                        <button type="button" class="ib" data-a="next" aria-label="Later" ${atToday() ? 'disabled' : ''}><svg class="i"><use href="#i-chevr"/></svg></button>
                        <label class="tr-jump"><span class="sr">Jump to date</span><input type="date" value="${S.anchor.toISOString().slice(0, 10)}" max="${new Date().toISOString().slice(0, 10)}"></label>
                    </div>
                </div>
            </div>
            ${statsHtml(total, mx)}
            <div class="tr-area ${animate && !reduce() ? 'anim' : ''}">
                <div class="tr-grid">
                    ${[0, 1, 2].map(i => `<div class="tr-gl" style="bottom:${i * 50}%"><span>${mx * i / 2}</span></div>`).join('')}
                    ${total ? `<div class="tr-avgl" style="bottom:${avg / mx * 100}%"><span>avg ${avg.toFixed(1)}</span></div>` : ''}
                </div>
                <div class="tr-bars ${dir ? 'slide-' + dir : ''}" role="group" aria-label="Submissions per ${UNIT[S.g]}">
                    ${win.map((b, i) => {
                        const n = b.rows.length, on = b.s.getTime() === S.sel;
                        return `<button type="button" class="tr-bar ${on ? 'on' : ''} ${n ? '' : 'zero'}" style="--i:${i};--h:${n / mx * 100}%" data-i="${i}" aria-pressed="${on}" aria-label="${longLabel(b)}: ${plural(n, 'submission')}">
                            <span class="tr-col"><span class="tr-stack">${segs(b).map(([k, c, col]) => `<i class="tr-seg" data-k="${k}" style="flex:${c};background:${col}"></i>`).join('')}</span></span>
                            <span class="tr-x ${(win.length - 1 - i) % step ? 'h' : ''}">${label(b, i)}</span>
                        </button>`;
                    }).join('')}
                </div>
                ${total ? '' : '<div class="tr-empty">No submissions in this period</div>'}
                <div class="tr-tip" role="presentation"></div>
            </div>
            <div class="tr-foot">
                <div class="tr-seg2" role="group" aria-label="Colour bars by">${seg2('mode', [['total', 'Total'], ['status', 'Status'], ['type', 'Type']], S.mode)}</div>
                <div class="tr-legend">${legend.length ? legend.map(([k, c]) => `<span class="tr-lg" data-k="${k}"><i style="background:${c}"></i>${k}</span>`).join('') : '<span class="tr-lg plain"><u></u>Line shows the average</span>'}</div>
            </div>
            <div class="tr-detail" aria-live="polite">${detailHtml()}</div>`;
        el.querySelectorAll('.tr-num').forEach(n => countUp(n, +n.dataset.to, +n.dataset.dec));
        const d = el.querySelector('.tr-detail');
        d.classList.toggle('open', !!d.innerHTML.trim());
    }

    /* ---------- interaction ---------- */
    function showTip(i) {
        const b = win[i], bar = el.querySelectorAll('.tr-bar')[i], tip = el.querySelector('.tr-tip'), area = el.querySelector('.tr-area');
        if (!b || !bar)
            return;
        const n = b.rows.length;
        const lines = STATUS.map(k => [k, b.rows.filter(r => r.status === k).length]).filter(x => x[1]).map(([k, c]) => `<li><i style="background:${SCOL[k]}"></i>${k}<span>${c}</span></li>`).join('');
        tip.innerHTML = `<b>${longLabel(b)}</b><strong>${n}<small> ${n === 1 ? 'submission' : 'submissions'}</small></strong>${lines ? `<ul>${lines}</ul>` : ''}<em>${n ? 'Click to see them' : 'Nothing here'}</em>`;
        const a = area.getBoundingClientRect(), r = bar.getBoundingClientRect(), stack = bar.querySelector('.tr-stack').getBoundingClientRect();
        const w = tip.offsetWidth, h = tip.offsetHeight;
        let left = Math.max(0, Math.min(a.width - w, r.left - a.left + r.width / 2 - w / 2)), top = stack.top - a.top - h - 12;
        if (top < -10) {
            /* the bar is too tall for the tooltip to fit above it, so place it beside the bar */
            const right = r.right - a.left + 12;
            left = right + w <= a.width ? right : Math.max(0, r.left - a.left - w - 12);
            top = Math.max(0, Math.min(a.height - h, stack.top - a.top));
        }
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
        tip.classList.add('on');
    }

    const hideTip = () => el.querySelector('.tr-tip')?.classList.remove('on');

    function select(i) {
        const b = win[i], same = b.s.getTime() === S.sel;
        S.sel = same ? null : b.s.getTime();
        S.all = false;
        el.querySelectorAll('.tr-bar').forEach((x, k) => {
            x.classList.toggle('on', k === i && !same);
            x.setAttribute('aria-pressed', k === i && !same);
        });
        const d = el.querySelector('.tr-detail');
        d.classList.remove('open');
        d.innerHTML = detailHtml();
        void d.offsetWidth;
        d.classList.toggle('open', !!d.innerHTML.trim());
        if (!same)
            d.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'nearest' });
    }

    function go(dir) {
        S.sel = null;
        S.all = false;
        draw(true, dir);
    }

    function bind() {
        el.addEventListener('click', e => {
            const t = e.target;
            const g = t.closest('[data-g]'), mode = t.closest('[data-mode]'), a = t.closest('[data-a]'), bar = t.closest('.tr-bar'), row = t.closest('.tr-row');
            if (g) {
                S.g = g.dataset.g;
                return go('');
            }
            if (mode) {
                S.mode = mode.dataset.mode;
                return draw(true, '');
            }
            if (a) {
                const k = a.dataset.a;
                if (k === 'prev') {
                    S.anchor = add(startOf(S.anchor, S.g), S.g, -SIZE[S.g]);
                    return go('l');
                }
                if (k === 'next') {
                    S.anchor = add(startOf(S.anchor, S.g), S.g, SIZE[S.g]);
                    if (S.anchor > new Date())
                        S.anchor = new Date();
                    return go('r');
                }
                if (k === 'today') {
                    S.anchor = new Date();
                    return go('r');
                }
                if (k === 'close')
                    return select(win.findIndex(b => b.s.getTime() === S.sel));
                if (k === 'more') {
                    S.all = !S.all;
                    const d = el.querySelector('.tr-detail');
                    d.innerHTML = detailHtml();
                    return;
                }
            }
            if (row)
                return opts.open && opts.open(row.dataset.id);
            if (bar)
                select(+bar.dataset.i);
        });
        el.addEventListener('change', e => {
            if (!e.target.matches('.tr-jump input') || !e.target.value)
                return;
            const d = new Date(e.target.value + 'T00:00:00');
            S.anchor = d > new Date() ? new Date() : d;
            go('');
        });
        el.addEventListener('mouseover', e => {
            const bar = e.target.closest('.tr-bar'), lg = e.target.closest('.tr-lg[data-k]');
            if (bar)
                showTip(+bar.dataset.i);
            if (lg) {
                el.querySelector('.tr-area').classList.add('hl-on');
                el.querySelectorAll('.tr-seg').forEach(s => s.classList.toggle('hl', s.dataset.k === lg.dataset.k));
            }
        });
        el.addEventListener('mouseout', e => {
            if (e.target.closest('.tr-bar') && !e.relatedTarget?.closest?.('.tr-bar'))
                hideTip();
            if (e.target.closest('.tr-lg'))
                el.querySelector('.tr-area').classList.remove('hl-on');
        });
        el.addEventListener('focusin', e => {
            const bar = e.target.closest('.tr-bar');
            if (bar)
                showTip(+bar.dataset.i);
        });
        el.addEventListener('focusout', e => {
            if (e.target.closest('.tr-bar'))
                hideTip();
        });
        el.addEventListener('keydown', e => {
            const bar = e.target.closest('.tr-bar');
            if (!bar || !/^Arrow(Left|Right)$/.test(e.key))
                return;
            const all = [...el.querySelectorAll('.tr-bar')], j = all.indexOf(bar) + (e.key === 'ArrowRight' ? 1 : -1);
            if (all[j]) {
                e.preventDefault();
                all[j].focus();
            }
        });
    }

    window.TREND = {
        mount(target, data, o) {
            if (!target)
                return;
            el = target;
            rows = data || [];
            opts = o || {};
            bind();
            const first = intro;
            intro = false;
            draw(first, '');
        },
        reset() { intro = true; }
    };
})();
