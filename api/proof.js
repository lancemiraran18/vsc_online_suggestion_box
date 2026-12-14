/* ============================================================
   Private proof photos for students  (Vercel serverless function)

   POST /api/proof   { "ref": "VCI-XXXX-XXXX", "path": "<submission>/<file>.jpg" }

   The photo is returned only if that code really owns that photo.
   Set these in Vercel > Project > Settings > Environment Variables:
     SUPABASE_URL                 your project URL
     SUPABASE_SERVICE_ROLE_KEY    the SECRET key. Never put it in the website files.
   ============================================================ */
const PATH = /^[A-Za-z0-9-]{1,64}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
const REF = /^[A-Z0-9-]{6,32}$/;

const kind = b => {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
        return 'image/jpeg';
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
        return 'image/png';
    if (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP')
        return 'image/webp';
    return null;
};

module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).end();
    }
    const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key)
        return res.status(500).json({ error: 'not configured' });
    let body = req.body;
    if (typeof body === 'string') {
        try { body = JSON.parse(body); }
        catch (e) { body = {}; }
    }
    const ref = String((body && body.ref) || '').trim().toUpperCase(), path = String((body && body.path) || '');
    if (!REF.test(ref) || !PATH.test(path))
        return res.status(400).json({ error: 'bad request' });
    const auth = key.startsWith('eyJ') ? { apikey: key, Authorization: 'Bearer ' + key } : { apikey: key };
    try {
        /* 1. does this code own this photo? (wrong code and wrong photo look the same on purpose) */
        const check = await fetch(url + '/rest/v1/rpc/proof_allowed', { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ p_ref: ref, p_path: path }) });
        if (!check.ok || (await check.json()) !== true)
            return res.status(404).json({ error: 'not found' });
        /* 2. fetch it from the private bucket and make sure it really is an image */
        const file = await fetch(url + '/storage/v1/object/proofs/' + path, { headers: auth });
        if (!file.ok)
            return res.status(404).json({ error: 'not found' });
        const buf = Buffer.from(await file.arrayBuffer()), type = kind(buf);
        if (!type)
            return res.status(415).json({ error: 'unsupported' });
        res.setHeader('Content-Type', type);
        res.setHeader('Content-Length', buf.length);
        return res.status(200).send(buf);
    }
    catch (e) {
        return res.status(502).json({ error: 'unavailable' });
    }
};
