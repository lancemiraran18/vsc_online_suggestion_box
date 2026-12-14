# VSC Online Suggestion Box

Static site (HTML + CSS + JavaScript) backed by Supabase. Deploys on Vercel as-is.

```
index.html                  Student page (markup only)
staff-9x4k/index.html       Staff desk + login (markup only)
vercel.json                 Keeps the staff page out of search engines
assets/
  css/
    base.css                Shared tokens, layout, buttons, forms, cards
    student.css             Student page styles
    student-skin.css        Student look: notebook + sticky notes
    admin.css               Staff desk layout and components
    staff-skin.css          Staff look: notebook + sticky notes
  js/
    config.js               Supabase URL + anon key (edit this)
    compat.js, theme.js,    Small shared helpers (dialog fallback, dark mode,
    icons.js, brand.js,     icon sprite, school branding, photo upload)
    media.js
    student-boot.js         Runs first on the student page
    student.js              Student page logic
    staff.js                Staff desk logic
```

Load order matters: on each page `config.js` loads before `student.js` / `staff.js`.
To undo a redesign, delete the matching `*-skin.css` `<link>` from the page.
Database setup lives in the `supabase_update_*.sql` files (keep them out of this folder).

## Seasonal themes
Themes are plain data in `assets/js/themes.js` (colours, font, artwork, ribbon). To add one, copy an entry and change the values.
`assets/js/seasons.js` applies a theme; `assets/js/theme-studio.js` is the admin picker with live preview. Admins pick a theme under
Staff desk > Account > Seasonal theme; it is saved in the `settings` table (run `supabase_update_8.sql` once)
and applied to both the staff desk and the student site. `assets/css/seasons.css` styles the effects.

Theme artwork is loaded from public CDNs when a page opens: Twemoji (CC-BY 4.0, via jsDelivr) and Phosphor Icons (MIT, via Iconify). If a network blocks them, the decorations are skipped and the site still works.

## Security
- `vercel.json` sets the security headers (Content-Security-Policy, HSTS, frame blocking and more).
  The page may only load scripts from itself and from jsDelivr (the pinned Supabase library).
- Private proof photos are served through `api/proof.js`. In Vercel > Settings > Environment Variables set
  `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (the SECRET key; it must never appear in the website files).
- Database hardening lives in three SQL files that are kept OUT of this folder:
  `supabase_update_9_access_control.sql`, `supabase_update_10_limits_and_audit.sql`, `supabase_update_11_private_proofs.sql`.
  Deploy the website first, then run them in that order.
- The site never asks the database for "all columns"; each query lists exactly what it needs.
