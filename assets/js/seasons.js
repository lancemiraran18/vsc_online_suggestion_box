/* ============================================================
   Seasonal themes + effects
   - THEMES: every theme is just data. To add a new one, copy an entry and change the values.
   - THEME.apply(id, fx): recolours the page, loads the theme's font and adds the banner, ornament and falling decorations.
   - Theme data is in themes.js and the staff picker is in theme-studio.js.
   - FX: small animation helpers (burst, paper plane, crumple) used by the staff desk.
   ============================================================ */
(() => {
    const THEMES = window.THEME_DATA || { classic: { name: 'Classic Notebook', a: [], btn: '', pri: '', prid: '', bg: '' } };
    const IC = (name, color) => `https://api.iconify.design/ph/${name}.svg?color=${encodeURIComponent(color)}`;
    const ORN = {
        parol: '<svg viewBox="0 0 64 100" width="58" aria-hidden="true"><polygon points="32,4 40,26 63,26 45,40 52,62 32,49 12,62 19,40 1,26 24,26" fill="#ffc83d" stroke="#c4202f" stroke-width="3" stroke-linejoin="round"/><path d="M32 62v10M25 72l7 24 7-24" stroke="#c4202f" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
        sun: '<svg viewBox="0 0 64 64" width="58" aria-hidden="true"><circle cx="32" cy="32" r="11" fill="#fcd116"/><path d="M32 4v12M32 48v12M4 32h12M48 32h12M12 12l8 8M44 44l8 8M52 12l-8 8M20 44l-8 8" stroke="#fcd116" stroke-width="5" stroke-linecap="round"/></svg>'
    };
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rnd = Math.random;

    /* a picture that cannot load (offline, blocked network) is simply removed.
       Done here, not with inline onerror attributes, because the Content-Security-Policy blocks inline handlers. */
    document.addEventListener('error', e => {
        const t = e.target;
        if (t && t.tagName === 'IMG' && t.dataset.fallback)
            (t.dataset.fallback === 'parent' ? t.parentNode : t).remove();
    }, true);
    let picked = 'classic', lastKey = '';

    function clear() {
        ['fx-layer', 'season-banner', 'season-orn', 'season-wall'].forEach(id => document.getElementById(id)?.remove());
        document.querySelectorAll('.sgreet,.scredit').forEach(e => e.remove());
    }

    function particles(t) {
        if (reduce() || !t.parts) return;
        const layer = document.createElement('div');
        layer.id = 'fx-layer';
        layer.className = t.mode;
        layer.setAttribute('aria-hidden', 'true');
        const count = Math.round(t.n * (innerWidth < 700 ? .55 : 1));
        for (let i = 0; i < count; i++) {
            const p = new Image();
            p.alt = '';
            p.decoding = 'async';
            p.src = t.parts[i % t.parts.length];
            p.onerror = () => p.remove();
            p.style.cssText = `left:${rnd() * 100}%;width:${16 + rnd() * 18}px;animation-duration:${(10 + rnd() * 10) * (t.fast || 1)}s;animation-delay:${-rnd() * 20}s;--dx:${(rnd() * 2 - 1) * 70}px;opacity:${.6 + rnd() * .35}`;
            layer.append(p);
        }
        document.body.append(layer);
    }

    function loadFont(t) {
        const id = 'font-' + t.font[0].replace(/ /g, '-');
        if (document.getElementById(id))
            return;
        const l = document.createElement('link');
        l.id = id;
        l.rel = 'stylesheet';
        l.href = `https://fonts.googleapis.com/css2?family=${t.font[0].replace(/ /g, '+')}${t.font[1] === 400 ? '' : ':wght@' + t.font[1]}&display=swap`;
        document.head.append(l);
    }

    function apply(id, fx, preview) {
        const t = THEMES[id] || THEMES.classic, root = document.documentElement, admin = document.body.classList.contains('adm');
        picked = THEMES[id] ? id : 'classic';
        const key = [picked, fx !== false, !!preview].join();
        if (key === lastKey) return;
        lastKey = key;
        clear();
        if (picked === 'classic') return root.removeAttribute('data-season');
        root.dataset.season = picked;
        const vars = { sp: t.pri, spd: t.prid, sb: t.btn, sbg: t.bg, a1: t.a[0], a2: t.a[1], a3: t.a[2], a4: t.a[3], stk: `url("${t.stk}")`, sfont: `'${t.font[0]}'`, sfw: t.font[1] };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty('--' + k, v));
        loadFont(t);
        const bar = document.createElement('div');
        bar.id = 'season-banner';
        bar.className = t.bclass || '';
        bar.style.cssText = `--banner:${t.banner};--bh:${t.bh}px`;
        document.body.prepend(bar);
        if (!admin) {
            const wall = document.createElement('div');
            wall.id = 'season-wall';
            wall.setAttribute('aria-hidden', 'true');
            document.body.prepend(wall);
            if (t.orn) {
                const o = document.createElement('div');
                o.id = 'season-orn';
                o.setAttribute('aria-hidden', 'true');
                o.innerHTML = ORN[t.orn] || `<img src="${t.orn}" alt="" data-fallback="parent">`;
                document.body.append(o);
            }
            document.querySelector('.hero .badge')?.insertAdjacentHTML('afterend', `<span class="sgreet"><img src="${t.stk}" alt="" data-fallback="self">${t.greet}</span>`);
            document.querySelector('footer')?.insertAdjacentHTML('afterend', '<p class="scredit">Seasonal artwork: Twemoji (CC-BY 4.0) and Phosphor Icons (MIT), loaded from jsDelivr and Iconify.</p>');
        }
        if (fx !== false && (!admin || preview)) particles(t);
    }

    /* ---------- animation helpers ---------- */
    const host = () => {
        const d = [...document.querySelectorAll('dialog[open]')].pop();
        return d ? { el: d, r: d.getBoundingClientRect(), pos: 'absolute' } : { el: document.body, r: { left: 0, top: 0 }, pos: 'fixed' };
    };

    function pop(x, y, glyphs, n = 14) {
        if (reduce()) return;
        const h = host();
        for (let i = 0; i < n; i++) {
            const s = document.createElement('i'), a = rnd() * Math.PI * 2, d = 60 + rnd() * 110;
            const g = glyphs[i % glyphs.length];
            if (/^https?:/.test(g))
                s.innerHTML = `<img src="${g}" alt="" width="${18 + Math.round(rnd() * 14)}" data-fallback="self">`;
            else
                s.textContent = g;
            s.style.cssText = `position:${h.pos};left:${x - h.r.left}px;top:${y - h.r.top}px;z-index:9999;pointer-events:none;font-style:normal;font-size:${14 + rnd() * 14}px`;
            h.el.append(s);
            s.animate([
                { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
                { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + 40}px)) rotate(${rnd() * 540 - 270}deg) scale(1)`, opacity: 0 }
            ], { duration: 700 + rnd() * 500, easing: 'cubic-bezier(.15,.8,.3,1)' }).onfinish = () => s.remove();
        }
    }

    function plane(btn) {
        if (reduce() || !btn) return;
        const h = host(), b = btn.getBoundingClientRect();
        const s = document.createElement('i');
        s.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M2 12l20-9-6 18-4-7z" fill="#fff" stroke="#151a3d" stroke-width="1.6" stroke-linejoin="round"/></svg>';
        s.style.cssText = `position:${h.pos};left:${b.left + b.width / 2 - h.r.left}px;top:${b.top + b.height / 2 - h.r.top}px;z-index:9999;pointer-events:none;margin:-15px 0 0 -15px`;
        h.el.append(s);
        s.animate([
            { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 },
            { transform: 'translate(120px,-60px) rotate(-14deg) scale(1.1)', opacity: 1, offset: .4 },
            { transform: 'translate(300px,-200px) rotate(-28deg) scale(.4)', opacity: 0 }
        ], { duration: 850, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => s.remove();
    }

    function crumple(el) {
        if (reduce()) return Promise.resolve();
        el.classList.add('fx-crumple');
        return new Promise(done => setTimeout(done, 540));
    }

    window.THEME = { list: THEMES, apply, applied: () => picked, ornHtml: t => (t.orn ? ORN[t.orn] || `<img src="${t.orn}" alt="" data-fallback="self">` : ''), art: () => THEMES[picked].parts || [IC('star-fill', '#f5c542'), IC('circle-fill', '#2a3dff'), IC('triangle-fill', '#ff6b9a')] };
    window.FX = { pop, plane, crumple };
})();
