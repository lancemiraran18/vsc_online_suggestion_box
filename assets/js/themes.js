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
        }
    };
})();
