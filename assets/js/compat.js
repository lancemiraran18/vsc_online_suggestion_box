/* ============================================================
   Compatibility
   Small fallbacks for browsers that lack <dialog> and similar features.
   ============================================================ */

/* Compatibility helper: makes <dialog> work on older phones.
   iPhones on iOS 15.3 or older (and some old Android WebViews) have no <dialog> support, so the
   message-detail popup never opened there. This adds a small fallback. Modern browsers skip it. */
(function () {
    if (window.HTMLDialogElement && typeof HTMLDialogElement.prototype.showModal === 'function')
        return;
    var root = document.documentElement;
    root.classList.add('no-dialog');
    function patch(d) {
        if (d.__fb)
            return;
        d.__fb = true;
        var bd = null;
        try {
            Object.defineProperty(d, 'open', {
                configurable: true,
                get: function () { return d.hasAttribute('open'); },
                set: function (v) { if (v)
                    d.setAttribute('open', '');
                else
                    d.removeAttribute('open'); }
            });
        }
        catch (e) { }
        d.showModal = d.show = function () {
            if (d.hasAttribute('open'))
                return;
            bd = document.createElement('div');
            bd.className = 'dlg-bd';
            bd.addEventListener('click', function () { d.click(); }); // same path as a click on a native ::backdrop
            d.parentNode.insertBefore(bd, d);
            d.setAttribute('open', '');
        };
        d.close = function () {
            if (!d.hasAttribute('open'))
                return;
            d.removeAttribute('open');
            if (bd && bd.parentNode)
                bd.parentNode.removeChild(bd);
            bd = null;
            d.dispatchEvent(new Event('close'));
        };
    }
    function patchAll() { var l = document.getElementsByTagName('dialog'); for (var i = 0; i < l.length; i++)
        patch(l[i]); }
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', patchAll);
    else
        patchAll();
    // Esc closes the top-most open dialog, like the native one does
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape')
            return;
        var open = document.querySelectorAll('dialog[open]');
        var d = open[open.length - 1];
        if (!d || !d.__fb)
            return;
        var ev = new Event('cancel', { cancelable: true });
        d.dispatchEvent(ev);
        if (!ev.defaultPrevented)
            d.close();
    });
})();
