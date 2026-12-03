/* ============================================================
   Theme studio (staff desk > Account)
   The picker card: live mini preview, themes grouped by type, each shown in its own font.
   Needs themes.js and seasons.js to be loaded first.
   ============================================================ */
(() => {
    const T = THEME.list, GROUPS = ['Default', 'Holidays', 'Seasons', 'School life', 'Just for fun'];
    let chosen = null, fontsLoaded = false;

    const live = () => (BRAND.get().theme in T ? BRAND.get().theme : 'classic');
    const cur = () => chosen || THEME.applied();
    const fam = t => (t.font ? `'${t.font[0]}',${t.font[2]}` : "'Bricolage Grotesque',sans-serif");
    const img = (src, cls) => (src ? `<img ${cls ? `class="${cls}" ` : ''}src="${src}" alt="" onerror="this.remove()">` : '');

    function loadFonts() {
        if (fontsLoaded)
            return;
        fontsLoaded = true;
        const q = Object.values(T).filter(t => t.font).map(t => 'family=' + t.font[0].replace(/ /g, '+') + (t.font[1] === 400 ? '' : ':wght@' + t.font[1])).join('&');
        document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${q}&display=swap">`);
    }

    /* a miniature of the student page, drawn from the theme's own colours, font and artwork */
    function preview(id) {
        const t = T[id], bits = (t.parts || []).slice(0, 6);
        return `<div class="tprev ${t.mode || ''}" style="--a1:${t.a[0]};--a2:${t.a[1]};--a3:${t.a[2]};--a4:${t.a[3]};--btn:${t.btn};--bg:${t.bg};--f:${fam(t)};--fw:${t.font ? t.font[1] : 800}">
            ${t.banner ? `<div class="tp-rib" style="background:${t.banner};height:${t.bh}px"></div>` : ''}
            <div class="tp-bar"><i>V</i><b>VCI Suggestion Box</b></div>
            ${t.orn ? `<div class="tp-orn">${THEME.ornHtml(t)}</div>` : ''}
            <div class="tp-hero">
                ${t.greet ? `<span class="tp-greet">${img(t.stk)}${t.greet.split(/[.!]/)[0]}</span>` : ''}
                <h4 class="tp-h">Your voice shapes our campus.</h4>
                <div class="tp-notes"><i>128<small>received</small>${img(t.stk, 'tp-stk')}</i><i class="b">96<small>resolved</small></i></div>
                <span class="tp-btn">Send feedback</span>
            </div>
            ${bits.map((p, i) => `<span class="tp-p" style="--i:${i}">${img(p)}</span>`).join('')}
        </div>`;
    }

    const meta = id => `<b style="font-family:${fam(T[id])}">${T[id].name}</b><small>${T[id].tag}</small>${T[id].dates ? `<span class="ts-dates">${T[id].dates}</span>` : ''}`;

    function card(id, sel, lv, dis) {
        const t = T[id];
        return `<button type="button" class="tcard ${id === sel ? 'on' : ''}" data-a="tpick" data-t="${id}" aria-pressed="${id === sel}" ${dis}
            style="--a1:${t.a[0]};--a3:${t.a[2]};--f:${fam(t)}">
            <span class="tc-cover">${t.banner ? `<span class="tc-rib" style="background:${t.banner}"></span>` : ''}${img(t.stk)}</span>
            <span class="tc-body"><b>${t.name}</b><small>${t.tag}</small><em>${t.dates || ''}</em></span>
            ${id === lv ? '<span class="tc-live">Live</span>' : ''}
        </button>`;
    }

    function panel(isAdmin) {
        loadFonts();
        const sel = cur(), lv = live(), dis = isAdmin ? '' : 'disabled';
        const groups = GROUPS.map(g => {
            const ids = Object.keys(T).filter(k => (T[k].cat || 'Default') === g);
            return ids.length ? `<section><h4>${g}</h4><div class="tgrid">${ids.map(k => card(k, sel, lv, dis)).join('')}</div></section>` : '';
        }).join('');
        return `<div class="card panel tstudio" style="grid-column:1/-1">
            <div class="tshead">
                <div><h3>Pick a look</h3><p class="mute">${isAdmin ? 'Pick a theme, check the preview, then publish. It restyles the staff desk and the student site for everyone.' : 'Only an admin can change the theme.'}</p></div>
                <span class="tlive">Live now <b>${T[lv].name}</b></span>
            </div>
            <div class="tsbody">
                <div class="tsprev">
                    <div id="ts_prev">${preview(sel)}</div>
                    <div id="ts_meta" class="tsmeta">${meta(sel)}</div>
                    <label class="tfx"><input type="checkbox" id="t_fx" checked ${dis}> Falling decorations on the student site</label>
                    <div class="tsacts">
                        <button class="btn ghost" data-a="tfull" ${dis}>Try on this page</button>
                        <button class="btn" data-a="tsave" ${dis}>Publish theme</button>
                    </div>
                </div>
                <div class="tscat">${groups}</div>
            </div>
        </div>`;
    }

    /* choosing only updates the preview; "Try on this page" and "Publish" apply it for real */
    function choose(id) {
        if (!T[id])
            return;
        chosen = id;
        const box = document.getElementById('ts_prev');
        if (box) {
            box.innerHTML = preview(id);
            box.classList.remove('swap');
            void box.offsetWidth;
            box.classList.add('swap');
            document.getElementById('ts_meta').innerHTML = meta(id);
        }
        document.querySelectorAll('.tcard').forEach(b => {
            const on = b.dataset.t === id;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', on);
        });
    }

    function select(id) {
        choose(id);
        THEME.apply(id, true, true);
    }

    Object.assign(THEME, { panel, choose, select, picked: cur });
})();
