/* ============================================================
   Theme
   Light/dark mode toggle, remembered on this device.
   ============================================================ */

(() => {
    const r = document.documentElement, k = 'vciTheme', get = () => localStorage.getItem(k) || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'), set = t => { r.dataset.theme = t; document.querySelectorAll('.tg').forEach(b => b.innerHTML = `<svg class="i"><use href="#i-${t == 'dark' ? 'sun' : 'moon'}"/></svg>`); };
    set(get());
    addEventListener('DOMContentLoaded', () => { set(get()); document.querySelectorAll('.tg').forEach(b => b.onclick = () => { const t = r.dataset.theme == 'dark' ? 'light' : 'dark'; try {
        localStorage.setItem(k, t);
    }
    catch (e) { } set(t); }); });
})();
