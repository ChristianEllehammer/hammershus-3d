const EDITIONS = [
  {
    id: 'v4',
    group: 'evolution',
    href: './v4/',
    clip: './clips/v4.mp4',
    poster: './thumbs/v4.jpg',
    code: '04 · ULTIMATE',
    nameDa: 'Ultimate Sandbox',
    nameEn: 'Ultimate Sandbox',
    descDa: 'Runde bastionstårne, stenbuer du kan flyve under, Hammerhavn havn, F-22 Mach 1, vinge-missiler, GTA Eject og Slow-Mo.',
    descEn: 'Cylindrical towers, viaduct arches to fly under, Hammerhavn harbor, F-22 Mach 1, wing missiles, GTA Eject and Slow-Mo.',
  },
  {
    id: 'v1',
    group: 'evolution',
    href: './v1/',
    clip: './clips/v1.mp4',
    poster: './thumbs/v1.jpg',
    code: '01 · FIRST SHOT',
    nameDa: 'First Shot',
    nameEn: 'First Shot',
    descDa: 'Det første udkast på én prompt: enkel Østersø, ét sportsfly, 280 ødelæggelige blokke og nul minimumshøjde.',
    descEn: 'The initial 1-shot prototype: simple Baltic Sea, single prop plane, 280 destructible blocks and zero altitude floor.',
  },
  {
    id: 'v2',
    group: 'evolution',
    href: './v2/',
    clip: './clips/v2.mp4',
    poster: './thumbs/v2.jpg',
    code: '02 · 100X',
    nameDa: '100x Upgrade',
    nameEn: '100x Upgrade',
    descDa: 'Egen GLSL hav-shader med bølger og kystskum, tre fly, cockpit-kamera, tre vejrtyper, Dannebrog og Hammerodde Fyr.',
    descEn: 'Custom GLSL ocean shader with waves and foam, three aircraft, cockpit view, three weather modes, Dannebrog and lighthouse.',
  },
  {
    id: 'v3',
    group: 'evolution',
    href: './v3/',
    clip: './clips/v3.mp4',
    poster: './thumbs/v3.jpg',
    code: '03 · REALISM',
    nameDa: 'Realism Pass',
    nameEn: 'Realism Pass',
    descDa: 'HDR UnrealBloom, Sobel normal-maps på sten og klipper, live himmel-refleksioner og filmisk farvegradering.',
    descEn: 'HDR UnrealBloom, Sobel normal-mapped stone and cliffs, live sky reflections and cinematic color grading.',
  },
  {
    id: 'wolf3d',
    group: 'shooters',
    href: './v4/?style=wolf3d',
    clip: './clips/wolf3d.mp4',
    poster: './thumbs/wolf3d.jpg',
    code: '1992 · DOS',
    nameDa: 'Wolfenstein 3D',
    nameEn: 'Wolfenstein 3D',
    descDa: '256-farvers VGA-palet i fuld opløsning og det klassiske blå statuspanel med animeret pilot-ansigt.',
    descEn: 'Full-resolution 256-color VGA palette and the classic blue bottom status bar with a reactive pilot face.',
  },
  {
    id: 'quake',
    group: 'shooters',
    href: './v4/?style=quake',
    clip: './clips/quake.mp4',
    poster: './thumbs/quake.jpg',
    code: '1996 · ID TECH',
    nameDa: 'Quake',
    nameEn: 'Quake',
    descDa: 'Gotisk oliven-brun 1996-stemning, tæt tåge, 32% hurtigere arena-fart og forstærkede raket-eksplosioner.',
    descEn: 'Gothic olive-brown 1996 atmosphere, dense cliff fog, 32% faster arena speed and amplified rocket blasts.',
  },
  {
    id: 'cs16',
    group: 'shooters',
    href: './v4/?style=cs16',
    clip: './clips/cs16.mp4',
    poster: './thumbs/cs16.jpg',
    code: '2000 · GOLDSRC',
    nameDa: 'Counter-Strike 1.6',
    nameEn: 'Counter-Strike 1.6',
    descDa: 'Map: de_hammershus i klassisk GoldSrc-dagslys med grønt sigtekorn, $16000 og live killfeed.',
    descEn: 'Map: de_hammershus in crisp GoldSrc daylight with green crosshair, $16000 cash and live killfeed.',
  },
  {
    id: 'cs2',
    group: 'shooters',
    href: './v4/?style=cs2',
    clip: './clips/cs2.mp4',
    poster: './thumbs/cs2.jpg',
    code: 'SOURCE 2',
    nameDa: 'Counter-Strike 2',
    nameEn: 'Counter-Strike 2',
    descDa: 'Knivskarpt Source 2 HDR-dagslys over Østersøen og rent moderne CS2-HUD med taktisk killfeed.',
    descEn: 'Crisp Source 2 HDR daylight over the Baltic Sea with a clean modern CS2 HUD and tactical killfeed.',
  },
  {
    id: 'cod',
    group: 'shooters',
    href: './v4/?style=cod',
    clip: './clips/cod.mp4',
    poster: './thumbs/cod.jpg',
    code: 'MODERN WARFARE',
    nameDa: 'Call of Duty',
    nameEn: 'Call of Duty',
    descDa: 'Taktisk kompas, hitmarkers (✕) med klik-lyd ved hvert træf, gyldne XP-popups og Overlord-radio.',
    descEn: 'Tactical compass, crisp hitmarkers (✕) with tick audio on every impact, golden XP popups and Overlord radio.',
  },
  {
    id: 'minecraft',
    group: 'creative',
    href: './v4/?style=minecraft',
    clip: './clips/minecraft.mp4',
    poster: './thumbs/minecraft.jpg',
    code: 'VOXEL',
    nameDa: 'Minecraft',
    nameEn: 'Minecraft',
    descDa: 'Knaldblå himmel, stor firkantet gul sol på horisonten, hjerterække og klassisk 5-pladsers hotbar.',
    descEn: 'Bright blue sky, giant square yellow sun on the horizon, hearts row and a classic 5-slot hotbar.',
  },
  {
    id: 'synthwave',
    group: 'creative',
    href: './v4/?style=synthwave',
    clip: './clips/synthwave.mp4',
    poster: './thumbs/synthwave.jpg',
    code: '1986 · OUTRUN',
    nameDa: 'Vice City / Synthwave',
    nameEn: 'Vice City / Synthwave',
    descDa: '80\'er neon-solnedgang, stribet Outrun-sol, glødende lasergitter over havet og VHS-scanlines.',
    descEn: '80s Outrun magenta sunset, sliced retro sun, glowing laser grid over the sea and VHS scanlines.',
  },
  {
    id: 'gameboy',
    group: 'creative',
    href: './v4/?style=gameboy',
    clip: './clips/gameboy.mp4',
    poster: './thumbs/gameboy.jpg',
    code: '1989 · DMG-01',
    nameDa: 'Game Boy',
    nameEn: 'Game Boy',
    descDa: 'Ægte 4-farvers olivengrøn LCD-palet i fuld skarp opløsning med klassisk DMG-01 ramme.',
    descEn: 'Authentic 4-shade olive-green LCD palette rendered at crisp full resolution inside a DMG-01 bezel.',
  },
];

const TEXT = {
  da: {
    metaLoc: 'BORNHOLM / INGEN MINIMUMSHØJDE',
    langBtn: 'English',
    heroTitle: 'Flyv direkte ind i Hammershus.',
    heroLead: 'Tolv spilbare 3D-udgaver bygget i browseren — fra det første udkast uden minimumshøjde til klassiske og moderne spilstile.',
    heroPlay: 'Spil Ultimate Sandbox →',
    filterAll: 'Alle',
    filterEvo: 'Udvikling',
    filterShooters: 'Skydespil',
    filterCreative: 'Retro & Bonus',
    countWord: 'udgaver',
    play: 'Spil →',
  },
  en: {
    metaLoc: 'BORNHOLM / ZERO MINIMUM ALTITUDE',
    langBtn: 'Dansk',
    heroTitle: 'Fly straight into Hammershus.',
    heroLead: 'Twelve playable 3D browser editions — from the first prototype with no minimum height to classic and modern game styles.',
    heroPlay: 'Play Ultimate Sandbox →',
    filterAll: 'All',
    filterEvo: 'Evolution',
    filterShooters: 'Shooters',
    filterCreative: 'Retro & Bonus',
    countWord: 'editions',
    play: 'Play →',
  },
};

let lang = /^da\b/i.test(navigator.language || '') ? 'da' : 'en';
let activeFilter = 'all';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const videoObserver =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const v = entry.target;
            if (entry.isIntersecting && !reducedMotion) {
              v.play().catch(() => {});
            } else {
              v.pause();
            }
          }
        },
        { rootMargin: '120px 0px' }
      )
    : null;

function render() {
  const grid = document.getElementById('edition-grid');
  grid.innerHTML = '';

  const list = activeFilter === 'all' ? EDITIONS : EDITIONS.filter((e) => e.group === activeFilter);
  const isDa = lang === 'da';
  const playLabel = TEXT[lang].play;

  document.getElementById('edition-count').textContent = `${list.length} ${TEXT[lang].countWord}`;

  for (const ed of list) {
    const name = isDa ? ed.nameDa : ed.nameEn;
    const desc = isDa ? ed.descDa : ed.descEn;

    const art = document.createElement('article');
    art.className = 'edition';
    art.innerHTML = `
      <div class="edition-head">
        <span class="edition-meta">${ed.code}</span>
        <a class="edition-play" href="${ed.href}">${playLabel}</a>
      </div>
      <a class="media-link" href="${ed.href}" aria-label="${name}">
        ${
          reducedMotion
            ? `<img src="${ed.poster}" alt="${name}" loading="lazy" />`
            : `<video muted loop playsinline preload="metadata" poster="${ed.poster}">
                 <source src="${ed.clip}" type="video/mp4" />
               </video>`
        }
      </a>
      <h2><a href="${ed.href}">${name}</a></h2>
      <p>${desc}</p>
    `;
    grid.appendChild(art);

    const vid = art.querySelector('video');
    if (vid && videoObserver) videoObserver.observe(vid);
  }
}

function applyLang() {
  document.documentElement.lang = lang;
  const d = TEXT[lang];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    if (d[k] !== undefined) el.textContent = d[k];
  });
  document.getElementById('btn-lang').textContent = d.langBtn;
  render();
}

document.querySelectorAll('.filter-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    document.querySelectorAll('.filter-tab').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    render();
  });
});

document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'da' ? 'en' : 'da';
  applyLang();
});

applyLang();
