/* ============================================================
   Branding
   School name, short name and logo from the settings table; also sets the page title.
   ============================================================ */

(() => {
    const K = 'vciBrand', D = { school_name: 'Veritas College of Irosin', short_name: 'VCI', council_name: 'Student Council', logo: null, theme: 'classic', theme_fx: true };
    const get = () => { try {
        return { ...D, ...JSON.parse(localStorage.getItem(K) || '{}') };
    }
    catch (e) {
        return { ...D };
    } };
    function title(b) { b = { ...D, ...b }; const adm = document.body.classList.contains('adm'); document.title = (window.TPFX ? window.TPFX() : '') + (adm ? b.short_name + ' Staff Desk' : b.short_name + ' Suggestion Box · ' + b.school_name); }
    function apply(b) {
        b = { ...D, ...b };
        const adm = document.body.classList.contains('adm'), m = { nav: b.short_name + ' Suggestion Box', badge: b.school_name + ' · ' + b.council_name, foot: '© ' + new Date().getFullYear() + ' ' + b.school_name + ' · Made for students, with students.', school: b.school_name + ' · Suggestion Box', desk: b.short_name + ' Staff Desk' };
        document.querySelectorAll('[data-b]').forEach(e => e.textContent = m[e.dataset.b] || '');
        title(b);
        if (window.THEME)
            THEME.apply(b.theme, b.theme_fx);
        const ok = !!b.logo && /^data:image\//.test(b.logo);
        document.querySelectorAll('.logo i,.mk').forEach(e => { if (e.dataset.o === undefined)
            e.dataset.o = e.innerHTML; e.classList.toggle('has', ok); if (ok) {
            const i = new Image();
            i.alt = '';
            i.src = b.logo;
            e.replaceChildren(i);
        }
        else if (e.classList.contains('mk'))
            e.innerHTML = e.dataset.o;
        else
            e.textContent = (b.short_name[0] || 'V').toUpperCase(); });
        if (ok) {
            let l = document.querySelector('link[rel=icon]');
            if (!l) {
                l = document.createElement('link');
                l.rel = 'icon';
                document.head.append(l);
            }
            l.href = b.logo;
        }
    }
    const set = b => { try {
        localStorage.setItem(K, JSON.stringify(b));
    }
    catch (e) { } apply(b); };
    window.BRAND = { D, get, set, apply, title: () => title(get()), async load(sb) { try {
            const { data } = await sb.from('settings').select('id,school_name,short_name,council_name,logo,theme,theme_fx').limit(1), s = data && data[0];
            if (s)
                set({ school_name: s.school_name, short_name: s.short_name, council_name: s.council_name, logo: s.logo, theme: s.theme || 'classic', theme_fx: s.theme_fx !== false });
        }
        catch (e) { } } };
    document.addEventListener('DOMContentLoaded', () => apply(get()));
})();
