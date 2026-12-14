/* ============================================================
   Photo helper (student site and staff desk)
   - MEDIA.ok(src)                          true only for a safe photo source
   - MEDIA.img(src, alt, extra)             safe <img> markup (private proofs are filled in afterwards)
   - MEDIA.upload / MEDIA.uploadPrivate     put photos in Supabase Storage
   - MEDIA.resolveStaff / resolveStudent    turn private photo references into viewable images

   Private proof photos are saved as  proof:<submission>/<file>  and are never public:
   staff get a short-lived signed link; students get the image from /api/proof,
   which first checks that the student's code really owns that photo.
   ============================================================ */
(() => {
    const DATA = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
    const PROOF = /^proof:[A-Za-z0-9-]{1,64}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
    let URLRE = null;
    const urlre = () => {
        if (URLRE)
            return URLRE;
        const base = ((window.CFG && CFG.url) || '').replace(/\/+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return URLRE = new RegExp('^' + base + '/storage/v1/object/public/media/[A-Za-z0-9_./-]+$');
    };
    const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const gone = () => Object.assign(document.createElement('span'), { className: 'mute', textContent: 'Photo unavailable' });
    const cache = new Map();

    /* looks at the first bytes of the file, so a renamed document cannot pass as a picture */
    async function sniff(blob) {
        const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
        const at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
        if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
            return 'image/jpeg';
        if (b[0] === 0x89 && at(1, 'PNG') && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a)
            return 'image/png';
        if (at(0, 'RIFF') && at(8, 'WEBP'))
            return 'image/webp';
        return null;
    }

    async function toBlob(dataUrl) {
        const blob = await (await fetch(dataUrl)).blob();
        const type = await sniff(blob);
        if (!type)
            throw new Error('Not a supported image');
        return { blob, type, ext: type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg' };
    }

    window.MEDIA = {
        sniff,
        ok(s) {
            if (typeof s !== 'string' || s.length > 3e6)
                return false;
            if (s.startsWith('proof:'))
                return PROOF.test(s);
            return s.startsWith('data:') ? DATA.test(s) : urlre().test(s);
        },
        img(src, alt, extra) {
            if (!this.ok(src))
                return '';
            const a = `alt="${esc(alt)}" loading="lazy" decoding="async" ${extra || ''}`;
            return src.startsWith('proof:') ? `<img data-proof="${esc(src.slice(6))}" ${a}>` : `<img src="${esc(src)}" ${a}>`;
        },
        /* public photos (announcement images) */
        async upload(sb, dataUrl, folder) {
            try {
                const { blob, type, ext } = await toBlob(dataUrl);
                const path = folder + '/' + uid() + '.' + ext, bucket = sb.storage.from('media');
                const { error } = await bucket.upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false });
                if (error)
                    throw error;
                return { url: bucket.getPublicUrl(path).data.publicUrl, stored: true };
            }
            catch (e) {
                return { url: dataUrl, stored: false, error: e };
            }
        },
        /* private proof photos: never given a public link */
        async uploadPrivate(sb, dataUrl, folder) {
            try {
                const { blob, type, ext } = await toBlob(dataUrl);
                const path = folder + '/' + uid() + '.' + ext;
                const { error } = await sb.storage.from('proofs').upload(path, blob, { contentType: type, cacheControl: '3600', upsert: false });
                if (error)
                    throw error;
                return { url: 'proof:' + path, stored: true };
            }
            catch (e) {
                return { url: dataUrl, stored: false, error: e };
            }
        },
        /* staff: a signed link that stops working after 5 minutes */
        async resolveStaff(sb, root) {
            for (const img of root.querySelectorAll('img[data-proof]:not([src])')) {
                try {
                    const { data, error } = await sb.storage.from('proofs').createSignedUrl(img.dataset.proof, 300);
                    if (error || !data)
                        throw error;
                    img.src = data.signedUrl;
                }
                catch (e) {
                    img.replaceWith(gone());
                }
            }
        },
        /* students: fetched through /api/proof, which checks the code owns the photo */
        async resolveStudent(root, ref) {
            for (const img of root.querySelectorAll('img[data-proof]:not([src])')) {
                const path = img.dataset.proof, key = ref + '|' + path;
                try {
                    if (!cache.has(key))
                        cache.set(key, fetch('/api/proof', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, path }) }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)));
                    img.src = await cache.get(key);
                }
                catch (e) {
                    cache.delete(key);
                    img.replaceWith(gone());
                }
            }
        }
    };
})();
