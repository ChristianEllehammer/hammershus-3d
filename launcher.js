const EDITIONS = [
  {
    id: 'v1',
    section: 'evolution',
    href: './v1/',
    thumb: './thumbs/v1.jpg',
    icon: '🛩️',
    era: '01 · FIRST SHOT',
    nameDa: 'First Shot — Første udkast',
    nameEn: 'First Shot — Prototype',
    metaDa: '1-shot · Sportsfly · 280 blokke',
    metaEn: '1-shot · Prop Plane · 280 blocks',
    descDa: 'Den allerførste 1-shot prototype: flat-shaded Østersø, ét sportsfly, ødelæggelig borgruin og nul minimumshøjde.',
    descEn: 'The original 1-shot prototype: flat-shaded Baltic Sea, single prop plane, destructible ruin & zero altitude floor.',
  },
  {
    id: 'v2',
    section: 'evolution',
    href: './v2/',
    thumb: './thumbs/v2.jpg',
    icon: '🌊',
    era: '02 · 100X',
    nameDa: '100x Opgradering',
    nameEn: '100x Upgrade',
    metaDa: 'GLSL-hav · 3 fly · 3 vejrtyper',
    metaEn: 'GLSL sea · 3 planes · 3 weathers',
    descDa: 'Egen GLSL hav-shader med bølger og skum, 3 fly (Sportsfly, F-16 Jet, Tungt Fly), cockpit-kamera, Dannebrog & Hammerodde Fyr.',
    descEn: 'Custom GLSL ocean shader with waves & foam, 3 aircraft, cockpit cam, 3 weather presets, Dannebrog & Hammerodde Lighthouse.',
  },
  {
    id: 'v3',
    section: 'evolution',
    href: './v3/',
    thumb: './thumbs/v3.jpg',
    icon: '✨',
    era: '03 · REALISM',
    nameDa: 'Realisme & PBR-pas',
    nameEn: 'Realism & PBR Pass',
    metaDa: 'HDR Bloom · Normal-maps · Refleksioner',
    metaEn: 'HDR Bloom · Normal maps · Reflections',
    descDa: 'HDR UnrealBloom-efterbehandling, Sobel normal-maps på sten og terræn, live himmel-refleksioner og filmisk farvegradering.',
    descEn: 'HDR UnrealBloom post-processing, Sobel normal-mapped stone & terrain, live sky reflections & cinematic color grading.',
  },
  {
    id: 'v4',
    section: 'evolution',
    href: './v4/',
    thumb: './thumbs/v4.jpg',
    icon: '🔥',
    era: '04 · ULTIMATE',
    featured: true,
    nameDa: 'Ultimativ Sandkasse',
    nameEn: 'Ultimate Sandbox',
    metaDa: 'Missiler · Mach 1 · GTA Eject',
    metaEn: 'Missiles · Mach 1 · GTA Eject',
    descDa: 'Runde tårne, stenbuer du kan flyve under, Hammerhavn havn & færge, F-22 Mach 1, missiler, GTA Eject med faldskærm & Slow-Mo.',
    descEn: 'Round bastion towers, viaduct arches to fly under, Hammerhavn harbor & ferry, F-22 Mach 1, wing missiles, GTA Eject & Slow-Mo.',
  },
  {
    id: 'wolf3d',
    section: 'shooters',
    href: './v4/?style=wolf3d',
    thumb: './thumbs/wolf3d.jpg',
    icon: '🏛️',
    era: '1992 · DOS',
    nameDa: 'Wolfenstein 3D',
    nameEn: 'Wolfenstein 3D',
    metaDa: '256-farvers VGA · Pilot-HUD',
    metaEn: '256-color VGA · Pilot face HUD',
    descDa: '1992 DOS-retro med grove pixels, 256-farvers kvantisering og klassisk blåt VGA-statuspanel med animeret pilot-ansigt.',
    descEn: '1992 DOS retro with chunky pixels, 256-color quantization & classic blue VGA bottom bar with reactive pilot face.',
  },
  {
    id: 'quake',
    section: 'shooters',
    href: './v4/?style=quake',
    thumb: './thumbs/quake.jpg',
    icon: '👹',
    era: '1996 · ID TECH',
    nameDa: 'Quake',
    nameEn: 'Quake',
    metaDa: 'Gotisk palet · +32% arena-fart',
    metaEn: 'Gothic palette · +32% speed',
    descDa: 'Mørk oliven-brun gotisk 1996-stemning, tæt tåge over klipperne, lynhurtigt arena-tempo og forstærkede raket-eksplosioner.',
    descEn: 'Dark brown-and-olive 1996 gothic atmosphere, thick cliff fog, +32% faster arena speed & amplified rocket blasts.',
  },
  {
    id: 'cs16',
    section: 'shooters',
    href: './v4/?style=cs16',
    thumb: './thumbs/cs16.jpg',
    icon: '💣',
    era: '2000 · GOLDSRC',
    nameDa: 'Counter-Strike 1.6',
    nameEn: 'Counter-Strike 1.6',
    metaDa: 'de_hammershus · $16000 · Killfeed',
    metaEn: 'de_hammershus · $16000 · Killfeed',
    descDa: 'GoldSrc-dagslys på de_hammershus med klassisk grønt sigtekorn, $16000 på kontoen og live CS-killfeed ved hvert træf.',
    descEn: 'Year-2000 GoldSrc daylight on de_hammershus with classic green crosshair, $16000 cash & live top-right killfeed.',
  },
  {
    id: 'cs2',
    section: 'shooters',
    href: './v4/?style=cs2',
    thumb: './thumbs/cs2.jpg',
    icon: '⚡',
    era: 'SOURCE 2',
    nameDa: 'Counter-Strike 2',
    nameEn: 'Counter-Strike 2',
    metaDa: 'Source 2 HDR · Moderne HUD',
    metaEn: 'Source 2 HDR · Modern HUD',
    descDa: 'Ultra-lyst, knivskarpt Source 2 dagslys over Østersøen, moderne gennemsigtigt bund-HUD og skarp taktisk killfeed.',
    descEn: 'Ultra-bright, razor-sharp Source 2 daylight over the Baltic Sea, sleek translucent bottom HUD & crisp killfeed.',
  },
  {
    id: 'cod',
    section: 'shooters',
    href: './v4/?style=cod',
    thumb: './thumbs/cod.jpg',
    icon: '🎖️',
    era: 'MODERN WARFARE',
    nameDa: 'Call of Duty',
    nameEn: 'Call of Duty',
    metaDa: 'Hitmarkers ✕ · +1000 XP · Radio',
    metaEn: 'Hitmarkers ✕ · +1000 XP · Radio',
    descDa: 'Rå militær-gradering, taktisk kompas, CoD-hitmarker (✕) med klik-lyd på hvert missiltræf, gyldne XP-popups og Overlord-radio.',
    descEn: 'Gritty tactical grading, top compass, crisp hitmarker (✕) + tick SFX on every hit, golden XP popups & Overlord radio.',
  },
  {
    id: 'minecraft',
    section: 'creative',
    href: './v4/?style=minecraft',
    thumb: './thumbs/minecraft.jpg',
    icon: '🧱',
    era: 'VOXEL',
    nameDa: 'Minecraft Voxel',
    nameEn: 'Minecraft Voxel',
    metaDa: 'Firkantet sol · Hjerter · Hotbar',
    metaEn: 'Square sun · Hearts · Hotbar',
    descDa: 'Skarp blok-pixelering, knaldblå himmel, gigantisk firkantet gul sol på horisonten, livs-hjerter og 5-pladsers hotbar.',
    descEn: 'Blocky pixel world, bright blue sky, giant square yellow sun, hearts row & 5-slot hotbar.',
  },
  {
    id: 'synthwave',
    section: 'creative',
    href: './v4/?style=synthwave',
    thumb: './thumbs/synthwave.jpg',
    icon: '🌴',
    era: '1986 · OUTRUN',
    nameDa: 'Vice City / Synthwave',
    nameEn: 'Vice City / Synthwave',
    metaDa: 'Lasergitter · Neon-sol · VHS',
    metaEn: 'Laser grid · Neon sun · VHS',
    descDa: '80\'er neon-solnedgang med stribet Outrun-sol, glødende cyan/magenta lasergitter hen over havet, tung bloom og VHS-scanlines.',
    descEn: '80s Outrun magenta sunset, giant sliced neon sun, glowing cyan/magenta wireframe sea, heavy bloom & VHS scanlines.',
  },
  {
    id: 'gameboy',
    section: 'creative',
    href: './v4/?style=gameboy',
    thumb: './thumbs/gameboy.jpg',
    icon: '🎮',
    era: '1989 · DMG-01',
    nameDa: 'Game Boy (1989)',
    nameEn: 'Game Boy (1989)',
    metaDa: '4-farvers LCD · Dot-matrix',
    metaEn: '4-shade LCD · Dot-matrix',
    descDa: 'Ægte 4-nuancers olivengrøn Game Boy DMG-01 LCD-kvantisering, grove dot-matrix pixels og klassisk Game Boy-ramme.',
    descEn: 'Authentic 4-shade olive-green Game Boy DMG-01 LCD quantization, chunky dot-matrix pixels & classic DMG bezel.',
  },
];

const UI_TEXT = {
  da: {
    brandSub: 'Bornholm · Ingen minimumshøjde',
    randomBtn: '🎲 Tilfældig',
    langToggle: 'English',
    heroTitle: 'Vælg din udgave af <span>Hammershus 3D</span>',
    heroLead:
      'Startet som én hurtig prototype uden minimumshøjde — bygget videre i 4 trin og genskabt i 8 ikoniske spilstile. Klik på et kort for at flyve direkte ind i borgruinen.',
    heroPlay: 'Spil Ultimativ Sandkasse',
    recommended: '★ ANBEFALET',
    filterAll: 'Alle (12)',
    filterEvo: 'AI-Udvikling (4)',
    filterShooters: 'Skydespil (5)',
    filterCreative: 'Retro & Bonus (3)',
    secEvoTitle: 'AI-Udviklingen',
    secEvoSub: 'Fra første 1-shot prototype til fuld 3D-sandkasse.',
    secShootTitle: 'Ikoniske Skydespil',
    secShootSub: 'Hammershus genskabt i grafik, HUD og tempo fra klassiske FPS-spil.',
    secCreativeTitle: 'Retro & Bonus',
    secCreativeSub: 'Voxel-verden, 80\'er neon-synthwave og 1989 Game Boy LCD.',
    playGo: 'Spil →',
  },
  en: {
    brandSub: 'Bornholm · Zero minimum altitude',
    randomBtn: '🎲 Random',
    langToggle: 'Dansk',
    heroTitle: 'Pick your edition of <span>Hammershus 3D</span>',
    heroLead:
      'Started as one fast prototype with zero altitude floor — evolved across 4 iterations and reimagined in 8 iconic game styles. Click any card to launch straight into the castle ruin.',
    heroPlay: 'Play Ultimate Sandbox',
    recommended: '★ RECOMMENDED',
    filterAll: 'All (12)',
    filterEvo: 'AI Evolution (4)',
    filterShooters: 'Shooters (5)',
    filterCreative: 'Retro & Bonus (3)',
    secEvoTitle: 'AI Evolution',
    secEvoSub: 'From first 1-shot prototype to full 3D sandbox.',
    secShootTitle: 'Iconic Shooters',
    secShootSub: 'Hammershus reimagined with visuals, HUDs & pacing from classic FPS games.',
    secCreativeTitle: 'Retro & Bonus',
    secCreativeSub: 'Voxel world, 80s neon synthwave & 1989 Game Boy LCD.',
    playGo: 'Play →',
  },
};

let lang = /^da\b/i.test(navigator.language || '') ? 'da' : 'en';

function renderCards() {
  const sections = {
    evolution: document.getElementById('grid-evolution'),
    shooters: document.getElementById('grid-shooters'),
    creative: document.getElementById('grid-creative'),
  };
  Object.values(sections).forEach((el) => (el.innerHTML = ''));

  const isDa = lang === 'da';
  const playGo = UI_TEXT[lang].playGo;

  for (const ed of EDITIONS) {
    const a = document.createElement('a');
    a.href = ed.href;
    a.className = `edition-card${ed.featured ? ' featured' : ''}`;
    a.innerHTML = `
      <div class="thumb-wrap">
        <img src="${ed.thumb}" alt="${isDa ? ed.nameDa : ed.nameEn}" loading="lazy" />
        <span class="card-era">${ed.era}</span>
      </div>
      <div class="card-body">
        <h3><span aria-hidden="true">${ed.icon}</span> ${isDa ? ed.nameDa : ed.nameEn}</h3>
        <p class="card-desc">${isDa ? ed.descDa : ed.descEn}</p>
        <div class="card-footer">
          <span>${isDa ? ed.metaDa : ed.metaEn}</span>
          <span class="card-go">${playGo}</span>
        </div>
      </div>
    `;
    sections[ed.section].appendChild(a);
  }
}

function applyLang() {
  document.documentElement.lang = lang;
  const dict = UI_TEXT[lang];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] !== undefined) el.innerHTML = dict[key];
  });
  document.getElementById('btn-lang').textContent = dict.langToggle;
  renderCards();
}

document.querySelectorAll('.filter-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    const f = pill.dataset.filter;
    document.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
    document.querySelectorAll('.section').forEach((sec) => {
      sec.classList.toggle('hidden', f !== 'all' && sec.dataset.section !== f);
    });
  });
});

document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'da' ? 'en' : 'da';
  applyLang();
});

document.getElementById('btn-random').addEventListener('click', () => {
  const pick = EDITIONS[Math.floor(Math.random() * EDITIONS.length)];
  window.location.href = pick.href;
});

applyLang();
