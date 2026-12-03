/* ============================================================
   Theme data
   Every theme is plain data. To add one, copy an entry and change the values.
     a        four sticky-note colours       btn / pri / prid   button, link (light) and link (dark) colours
     bg       page tint                      font               [Google Font name, weight, generic family]
     parts    falling or rising artwork      mode               'fall' or 'rise'      n  how many pieces
     orn      hanging ornament               stk                sticker used on notes, greeting and wallpaper
     banner   top ribbon (CSS background)    cat / dates        group and date hint in the picker
   Artwork loads from public CDNs: Twemoji (CC-BY 4.0) and Phosphor Icons (MIT, recoloured).
   If an image cannot load it is simply skipped.
   ============================================================ */
(() => {
    const TW = cp => `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/${cp}.svg`;
    const IC = (name, color) => `https://api.iconify.design/ph/${name}.svg?color=${encodeURIComponent(color)}`;
    window.THEME_DATA = {
        classic: {
            name: 'Classic Notebook', tag: 'Ruled paper and sticky notes', cat: 'Default', dates: 'Always on',
            a: ['#ffe45e', '#ffb3d1', '#a6efc5', '#a8d4ff'], btn: '#2a3dff', pri: '#2a3dff', prid: '#9fb0ff', bg: '#f3f7ff',
            stk: TW('1f4d3')
        },
        christmas: {
            name: 'Christmas', tag: 'Parol, lights and snow', cat: 'Holidays', dates: 'Dec - Jan', greet: 'Maligayang Pasko from the Student Council!',
            a: ['#ffd966', '#ffb3b3', '#a9e8bd', '#cfe9ff'], btn: '#c4202f', pri: '#b3202f', prid: '#ff9a9a', bg: '#f2f8f4',
            font: ['Mountains of Christmas', 700, 'cursive'],
            parts: [TW('2744'), IC('snowflake-fill', '#7fb6f5'), IC('star-fill', '#ffc83d')], mode: 'fall', n: 26,
            orn: 'parol', stk: TW('1f385'), bh: 16, bclass: 'twinkle',
            banner: 'radial-gradient(circle at 10px 8px,#ff5a5f 4px,transparent 5px) 0 0/60px 16px,radial-gradient(circle at 30px 8px,#ffd23f 4px,transparent 5px) 0 0/60px 16px,radial-gradient(circle at 50px 8px,#3ddc84 4px,transparent 5px) 0 0/60px 16px,linear-gradient(#3b3b3b,#3b3b3b) 0 3px/100% 2px no-repeat'
        },
        newyear: {
            name: 'New Year', tag: 'Gold sparkle', cat: 'Holidays', dates: 'Jan 1', greet: 'A new year, new ideas. What should we improve?',
            a: ['#ffe08a', '#ffd1a0', '#e6d3ff', '#cfe9ff'], btn: '#8a6508', pri: '#8a6508', prid: '#f2cf70', bg: '#f7f7fb',
            font: ['Cinzel', 700, 'serif'],
            parts: [IC('star-four-fill', '#f5c542'), IC('sparkle-fill', '#ffd66b'), TW('1f389')], mode: 'fall', n: 26,
            orn: TW('1f386'), stk: TW('1f386'), bh: 6,
            banner: 'linear-gradient(90deg,#f5c542,#fff3b0,#f5c542)'
        },
        valentine: {
            name: "Valentine's Day", tag: 'Hearts and pink skies', cat: 'Holidays', dates: 'Feb 14', greet: 'Spread a little kindness this Valentine season.',
            a: ['#ffc2d9', '#ff9db8', '#ffd6a5', '#e4c1ff'], btn: '#d6336c', pri: '#c2255c', prid: '#ff8fb3', bg: '#fff4f8',
            font: ['Pacifico', 400, 'cursive'],
            parts: [IC('heart-fill', '#ff6b9a'), IC('heart-fill', '#e0457b'), TW('1f497')], mode: 'rise', n: 18,
            orn: TW('1f49d'), stk: TW('1f48c'), bh: 8,
            banner: 'repeating-linear-gradient(90deg,#ff8fb3 0 14px,#ffd0df 14px 28px)'
        },
        independence: {
            name: 'Independence Day', tag: 'Araw ng Kalayaan', cat: 'Holidays', dates: 'Jun 12', greet: 'Maligayang Araw ng Kalayaan!',
            a: ['#fcd116', '#ff9aa5', '#d6e3ff', '#9ec1ff'], btn: '#0038a8', pri: '#0038a8', prid: '#8fb0ff', bg: '#f4f7ff',
            font: ['Bebas Neue', 400, 'sans-serif'],
            parts: [IC('star-fill', '#fcd116'), IC('circle-fill', '#0038a8'), IC('triangle-fill', '#ce1126'), IC('sun-fill', '#fcd116')], mode: 'fall', n: 26,
            orn: TW('1f1f5-1f1ed'), stk: TW('1f1f5-1f1ed'), bh: 8,
            banner: 'linear-gradient(90deg,#0038a8 33.3%,#fcd116 33.3% 66.6%,#ce1126 66.6%)'
        },
        halloween: {
            name: 'Halloween', tag: 'Spooky season', cat: 'Holidays', dates: 'Oct 31', greet: 'Spooky season is here. Share your ideas, if you dare.',
            a: ['#ffb347', '#d9a7ff', '#b8f0a0', '#ffd9a0'], btn: '#c2410c', pri: '#c2410c', prid: '#ffa94d', bg: '#fff6ec',
            font: ['Creepster', 400, 'cursive'],
            parts: [TW('1f987'), TW('1f47b'), TW('1f383')], mode: 'rise', n: 14,
            orn: TW('1f577'), stk: TW('1f383'), bh: 8,
            banner: 'repeating-linear-gradient(45deg,#ff7a00 0 10px,#2b1b3a 10px 20px)'
        },
        summer: {
            name: 'Summer Vibes', tag: 'Sun, sea and bubbles', cat: 'Seasons', dates: 'Mar - May', greet: "Sun's out, ideas out!",
            a: ['#ffe66d', '#ffb88c', '#9ff3e0', '#8fd3ff'], btn: '#007f8c', pri: '#00707c', prid: '#6fe0e8', bg: '#f0fbfc',
            font: ['Fredoka', 600, 'sans-serif'],
            parts: [IC('circle', '#38bdf8'), IC('circle', '#2dd4bf'), TW('1f41a')], mode: 'rise', n: 20,
            orn: TW('1f31e'), stk: TW('1f334'), bh: 10,
            banner: 'radial-gradient(circle at 10px -2px,transparent 8px,#38bdf8 9px) 0 0/20px 10px'
        },
        rainy: {
            name: 'Rainy Season', tag: 'Cozy rain, tag-ulan vibes', cat: 'Seasons', dates: 'Jun - Nov', greet: 'Tag-ulan na! Stay dry and keep the ideas coming.',
            a: ['#cfe3ff', '#c3d4ee', '#d9e8f5', '#b8e0ff'], btn: '#2f5d8a', pri: '#2f5d8a', prid: '#8ec1f0', bg: '#f1f5fa',
            font: ['Quicksand', 700, 'sans-serif'],
            parts: [IC('drop-fill', '#5b9bd5'), IC('drop-fill', '#8ec1f0'), IC('cloud-fill', '#b6c6d8')], mode: 'fall', n: 30, fast: .45,
            orn: TW('2614'), stk: TW('1f327'), bh: 10,
            banner: 'repeating-linear-gradient(90deg,#5b9bd5 0 3px,transparent 3px 14px)'
        },
        earth: {
            name: 'Earth Month', tag: 'Green and growing', cat: 'Seasons', dates: 'April', greet: 'Small ideas grow into big change.',
            a: ['#d9f2a6', '#ffe08a', '#a6efc5', '#a8d4ff'], btn: '#2f7d32', pri: '#2f7d32', prid: '#8fe08f', bg: '#f2faf0',
            font: ['Sniglet', 800, 'sans-serif'],
            parts: [IC('leaf-fill', '#4caf50'), IC('leaf-fill', '#8bc34a'), IC('plant-fill', '#2f7d32')], mode: 'fall', n: 18,
            orn: TW('1f333'), stk: TW('1f30d'), bh: 8,
            banner: 'repeating-linear-gradient(90deg,#2f7d32 0 20px,#8bc34a 20px 40px)'
        },
        graduation: {
            name: 'Graduation', tag: 'Maroon and gold', cat: 'School life', dates: 'Mar - Apr', greet: 'Congratulations, graduates!',
            a: ['#ffd54f', '#ffab91', '#c5e1a5', '#b3c7ff'], btn: '#7a1f3d', pri: '#7a1f3d', prid: '#f0a3bd', bg: '#fbf6f8',
            font: ['Playfair Display', 700, 'serif'],
            parts: [IC('star-fill', '#f5c542'), IC('diamond-fill', '#7a1f3d'), TW('1f4dc')], mode: 'fall', n: 20,
            orn: TW('1f393'), stk: TW('1f393'), bh: 8,
            banner: 'repeating-linear-gradient(90deg,#7a1f3d 0 24px,#f5c542 24px 48px)'
        },
        wika: {
            name: 'Buwan ng Wika', tag: 'Woven colours of August', cat: 'School life', dates: 'August', greet: 'Mabuhay ang Wikang Filipino!',
            a: ['#ffd166', '#ef8f6e', '#7fd1ae', '#8ecae6'], btn: '#0f766e', pri: '#0f766e', prid: '#5eead4', bg: '#f1faf8',
            font: ['Baloo 2', 700, 'sans-serif'],
            parts: [IC('diamond-fill', '#e63946'), IC('diamond-fill', '#ffd166'), IC('diamond-fill', '#0f766e')], mode: 'fall', n: 20,
            orn: TW('1f4da'), stk: TW('1f4da'), bh: 8,
            banner: 'repeating-linear-gradient(90deg,#e63946 0 12px,#ffd166 12px 24px,#0f766e 24px 36px)'
        },
        teachers: {
            name: "Teachers' Month", tag: 'Chalkboard green', cat: 'School life', dates: 'Sep 5 - Oct 5', greet: 'Salamat, mga guro! Thank you for everything.',
            a: ['#ffe58a', '#ffc6a8', '#bfe8b5', '#bcd7ff'], btn: '#2f6f3e', pri: '#2f6f3e', prid: '#8fe0a0', bg: '#f2f8f2',
            font: ['Patrick Hand', 400, 'cursive'],
            parts: [IC('pencil-simple-fill', '#f7c948'), IC('star-fill', '#2f6f3e'), IC('music-notes-fill', '#e8884a')], mode: 'fall', n: 16,
            orn: TW('1f34e'), stk: TW('270f'), bh: 8,
            banner: 'repeating-linear-gradient(90deg,#f7c948 0 28px,#e8884a 28px 34px,#f7c948 34px 62px)'
        },
        lunar: {
            name: 'Lunar New Year', tag: 'Red envelopes and lanterns', cat: 'Holidays', dates: 'Jan - Feb', greet: 'Gung hei fat choi! Wishing you luck and good fortune.',
            a: ['#ffd24d', '#ff9a9a', '#ffe8a3', '#ffc3a0'], btn: '#b3121f', pri: '#b3121f', prid: '#ff8a8a', bg: '#fff5f3',
            font: ['Cinzel Decorative', 700, 'serif'],
            parts: [TW('1f9e7'), IC('star-fill', '#ffc83d'), TW('1f3ee')], mode: 'fall', n: 18,
            orn: TW('1f3ee'), stk: TW('1f409'), bh: 10,
            banner: 'repeating-linear-gradient(90deg,#c8102e 0 18px,#ffc83d 18px 22px)'
        },
        undas: {
            name: "All Saints' Day", tag: 'Candles and quiet remembrance', cat: 'Holidays', dates: 'Nov 1 - 2', greet: 'Remembering those who came before us.',
            a: ['#e8defa', '#f6d9e4', '#dfe9d6', '#d6e4f5'], btn: '#5b3f8c', pri: '#5b3f8c', prid: '#c4aaf0', bg: '#f6f3fb',
            font: ['Cormorant Garamond', 700, 'serif'],
            orn: TW('1f56f'), stk: TW('1f56f'), bh: 6,
            banner: 'linear-gradient(90deg,#b9a3e3,#f3e8ff,#b9a3e3)'
        },
        sakura: {
            name: 'Sakura Spring', tag: 'Soft petals in the breeze', cat: 'Seasons', dates: 'Feb - Mar', greet: 'Spring is here. Let new ideas bloom.',
            a: ['#ffd6e4', '#ffc2d9', '#e8d5ff', '#d3ecff'], btn: '#c2477a', pri: '#b83c70', prid: '#ffa9c9', bg: '#fff6fa',
            font: ['Dancing Script', 700, 'cursive'],
            parts: [TW('1f338'), IC('flower-lotus-fill', '#ffb3cf'), TW('1f338')], mode: 'fall', n: 22, fast: .8,
            orn: TW('1f338'), stk: TW('1f338'), bh: 8,
            banner: 'repeating-linear-gradient(90deg,#ffc2d9 0 16px,#ffe3ee 16px 32px)'
        },
        science: {
            name: 'Science & Space', tag: 'Rockets, planets and stars', cat: 'School life', dates: 'Science month', greet: 'Curious minds change the world. Share your idea!',
            a: ['#c9b8ff', '#9be7ff', '#ffe29a', '#b6f0d0'], btn: '#5a3fd0', pri: '#5a3fd0', prid: '#b4a4ff', bg: '#f5f3ff',
            font: ['Orbitron', 700, 'sans-serif'],
            parts: [IC('star-fill', '#7c5cff'), TW('1fa90'), IC('sparkle-fill', '#22b8cf')], mode: 'rise', n: 18,
            orn: TW('1f680'), stk: TW('1f680'), bh: 8,
            banner: 'linear-gradient(90deg,#5a3fd0,#22b8cf,#5a3fd0)'
        },
        sports: {
            name: 'Sports Fest', tag: 'Intramurals and school spirit', cat: 'School life', dates: 'Intramurals', greet: 'Go team! Share your ideas for a better campus.',
            a: ['#ffd24d', '#ffab76', '#a6ecc2', '#a8d4ff'], btn: '#c63d0e', pri: '#c63d0e', prid: '#ffa074', bg: '#fff7f2',
            font: ['Anton', 400, 'sans-serif'],
            parts: [TW('1f3c0'), TW('26bd'), TW('1f3d0')], mode: 'fall', n: 14,
            orn: TW('1f3c6'), stk: TW('1f3c0'), bh: 14,
            banner: 'repeating-conic-gradient(#151a3d 0 25%,#ffffff 0 50%) 0 0/14px 14px'
        },
        fiesta: {
            name: 'Fiesta', tag: 'Banderitas and confetti', cat: 'School life', dates: 'Foundation week', greet: 'Happy Foundation Week! Join the celebration.',
            a: ['#ffd166', '#ff8fa3', '#7bdcb5', '#74c0fc'], btn: '#c92a4a', pri: '#c92a4a', prid: '#ff8fa3', bg: '#fdf7ff',
            font: ['Lilita One', 400, 'sans-serif'],
            parts: [IC('flag-pennant-fill', '#e63946'), IC('flag-pennant-fill', '#ffd166'), IC('flag-pennant-fill', '#06d6a0'), IC('flag-pennant-fill', '#118ab2')], mode: 'fall', n: 24,
            orn: TW('1f38a'), stk: TW('1f38a'), bh: 10,
            banner: 'repeating-linear-gradient(90deg,#e63946 0 16px,#ffd166 16px 32px,#06d6a0 32px 48px,#118ab2 48px 64px)'
        },
        pastel: {
            name: 'Pastel Dreams', tag: 'Clouds, stars and soft colours', cat: 'Just for fun', dates: 'Anytime', greet: 'Soft vibes, big ideas.',
            a: ['#ffe3f1', '#e1d5ff', '#d3f5ea', '#d7ecff'], btn: '#7c5cd6', pri: '#7050c8', prid: '#c7b6ff', bg: '#fbf8ff',
            font: ['Chewy', 400, 'cursive'],
            parts: [IC('cloud-fill', '#cfe3ff'), IC('star-fill', '#ffd6e8'), IC('moon-stars-fill', '#d6c7ff')], mode: 'rise', n: 16, fast: 1.2,
            orn: TW('1f308'), stk: TW('2601'), bh: 8,
            banner: 'linear-gradient(90deg,#ffc2e2,#d6c7ff,#b9e7ff,#c8f7dc,#fff1b8)'
        }
    };
})();
