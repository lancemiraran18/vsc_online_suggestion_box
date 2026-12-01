/* ============================================================
   Photo helper
   Validates photo sources and uploads photos to Supabase Storage.
   ============================================================ */

/* Photo helper shared by the student page and the staff desk.
   - MEDIA.ok(src)   : true only for a safe photo source (an inline image, or a file in THIS project's "media" bucket)
   - MEDIA.upload()  : puts a photo in Supabase Storage and returns its public URL.
                       If Storage is not set up yet it quietly falls back to the old inline format, so nothing breaks. */
(() => {
    const DATA = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
    let URLRE = null;
    const urlre = () => {
        if (URLRE)
            return URLRE;
        const base = ((window.CFG && CFG.url) || '').replace(/\/+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return URLRE = new RegExp('^' + base + '/storage/v1/object/public/media/[A-Za-z0-9_./-]+$');
    };
    const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    window.MEDIA = {
        ok(s) {
            if (typeof s !== 'string' || s.length > 3e6)
                return false;
            return s.startsWith('data:') ? DATA.test(s) : urlre().test(s);
        },
        async upload(sb, dataUrl, folder) {
            try {
                const blob = await (await fetch(dataUrl)).blob();
                const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
                const path = folder + '/' + uid() + '.' + ext;
                const bucket = sb.storage.from('media');
                const { error } = await bucket.upload(path, blob, { contentType: blob.type || 'image/jpeg', cacheControl: '31536000', upsert: false });
                if (error)
                    throw error;
                return { url: bucket.getPublicUrl(path).data.publicUrl, stored: true };
            }
            catch (e) {
                return { url: dataUrl, stored: false, error: e };
            }
        }
    };
})();
