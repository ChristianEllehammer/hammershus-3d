const EDITIONS = [
  // =========================================================================
  // TRACK 1: AI EVOLUTION (4 Renamed Versions with Explainers!)
  // =========================================================================
  {
    id: 'v1',
    section: 'evolution',
    href: './v1/',
    thumb: './thumbs/v1.jpg',
    icon: '🛩️',
    era: 'EDITION 01',
    nameDa: 'First Shot — Første udkast',
    nameEn: 'First Shot — Prototype',
    promptDa: '"Lav en version af Bornholm i 3D uden minimumshøjde, hvor Hammershus eksploderer når man rammer den."',
    promptEn: '"Make a version of Bornholm in 3D with no minimum height where Hammershus explodes on impact."',
    descDa:
      'Den allerførste 1-shot prototype bygget fra bunden: flat-shaded Østersø, enkelt sportsfly, 280 ødelæggelige blokke og nul minimumshøjde.',
    descEn:
      'The original 1-shot prototype built from scratch: flat-shaded Baltic Sea, single prop plane, 280 destructible blocks, and zero altitude floor.',
    chipsDa: ['1-Shot Prototype', 'Sportsfly', '280 blokke'],
    chipsEn: ['1-Shot Prototype', 'Prop Plane', '280 Blocks'],
  },
  {
    id: 'v2',
    section: 'evolution',
    href: './v2/',
    thumb: './thumbs/v2.jpg',
    icon: '🌊',
    era: 'EDITION 02',
    nameDa: '100x Opgradering',
    nameEn: '100x Upgrade',
    promptDa: '"Gør den 100 gange bedre."',
    promptEn: '"Make it 100 times better."',
    descDa:
      'Egen GLSL hav-shader med bølger og skum langs klipperne, 3 forskellige fly (Sportsfly, F-16 Jet, Tungt Fly), cockpit-kamera, 3 vejrtyper, Dannebrog og Hammerodde Fyr.',
    descEn:
      'Custom GLSL ocean shader with waves & coastal foam, 3 aircraft (Prop, F-16 Jet, Heavy Cargo), cockpit camera, 3 weather modes, Dannebrog flag & Hammerodde Lighthouse.',
    chipsDa: ['GLSL Hav', '3 Fly + Cockpit', 'Sol / Solnedgang / Storm'],
    chipsEn: ['GLSL Ocean', '3 Aircraft + Cockpit', '3 Weather Modes'],
  },
  {
    id: 'v3',
    section: 'evolution',
    href: './v3/',
    thumb: './thumbs/v3.jpg',
    icon: '✨',
    era: 'EDITION 03',
    nameDa: 'Realisme & PBR-pas',
    nameEn: 'Realism & PBR Pass',
    promptDa: '"GTA 6-grafik."',
    promptEn: '"GTA 6 graphics."',
    descDa:
      'Tilføjede HDR UnrealBloom-efterbehandling, Sobel normal-maps på sten og terræn, live himmel-refleksioner på flyene, bløde malede skyer og filmisk farvegradering.',
    descEn:
      'Added HDR UnrealBloom post-processing, Sobel normal-mapped stone & terrain, live sky reflections on aircraft clearcoat, soft painted clouds & cinematic grading.',
    chipsDa: ['HDR Bloom', 'Normal-maps', 'Live refleksioner'],
    chipsEn: ['HDR Bloom', 'Normal Maps', 'Live Reflections'],
  },
  {
    id: 'v4',
    section: 'evolution',
    href: './v4/',
    thumb: './thumbs/v4.jpg',
    icon: '🔥',
    era: 'EDITION 04',
    tagDa: 'ANBEFALET',
    tagEn: 'BEST',
    featured: true,
    nameDa: 'Ultimativ Sandkasse',
    nameEn: 'Ultimate Sandbox',
    promptDa: '"Få det til at føles som det bedste spil nogensinde."',
    promptEn: '"Make it feel like the best game ever."',
    descDa:
      'Runde bastionstårne, buede stenbuer du kan flyve under, triplanar granitklipper, Hammerhavn havneby & færge, F-22 Mach 1, vinge-missiler, GTA Eject med faldskærm, Slow-Mo & skadespulje i kr.',
    descEn:
      'Cylindrical bastion towers, curved viaduct arches you can fly under, triplanar granite cliffs, Hammerhavn harbor & ferry, F-22 Mach 1 cone, wing missiles, GTA Eject & Bullet-Time.',
    chipsDa: ['Missiler + Eject', 'Mach 1', 'Flyv under broen'],
    chipsEn: ['Missiles + Eject', 'Mach 1', 'Fly Under Bridge'],
  },

  // =========================================================================
  // TRACK 2: ICONIC SHOOTER GAME STYLES (Wolf3D, Quake, CS 1.6, CS2, CoD)
  // =========================================================================
  {
    id: 'wolf3d',
    section: 'shooters',
    href: './v4/?style=wolf3d',
    thumb: './thumbs/wolf3d.jpg',
    icon: '🏛️',
    era: '1992 · RETRO',
    nameDa: 'Wolfenstein 3D-udgave',
    nameEn: 'Wolfenstein 3D Edition',
    promptDa: 'Klassisk 1992 DOS-stemning: 256 farver, grove pixels & blå bund-HUD.',
    promptEn: 'Classic 1992 DOS era: 256-color quantization, chunky pixels & blue VGA status bar.',
    descDa:
      'Spil Hammershus som et 1992 DOS-spil med kraftig pixelering, 256-farvers VGA-palet og det ikoniske blå statuspanel i bunden med animeret pilot-ansigt.',
    descEn:
      'Play Hammershus like a 1992 DOS shooter with chunky pixelation, 256-color VGA palette quantization, and the iconic blue bottom status bar with a reactive pilot face.',
    chipsDa: ['256-farvers VGA', 'Pilot-ansigt HUD', 'Pixel-shader'],
    chipsEn: ['256-Color VGA', 'Pilot Face HUD', 'Pixel Shader'],
  },
  {
    id: 'quake',
    section: 'shooters',
    href: './v4/?style=quake',
    thumb: './thumbs/quake.jpg',
    icon: '👹',
    era: '1996 · ID TECH',
    nameDa: 'Quake-udgave',
    nameEn: 'Quake Edition',
    promptDa: 'Mørk gotisk 1996-palet, lynhurtigt arena-tempo & enorme raket-eksplosioner.',
    promptEn: 'Dark gothic 1996 brown/olive palette, hyper-fast arena speed & massive rocket blasts.',
    descDa:
      'Tung brun/oliven gotisk stemning, tæt tåge over klipperne, 32% hurtigere arena-hastighed, forstærkede eksplosioner og klassisk Quake armor/health-bjælke.',
    descEn:
      'Gritty brown-and-olive gothic atmosphere, thick cliff fog, 32% faster arena flight speed, amplified rocket blasts, and the classic Quake status bar.',
    chipsDa: ['Gotisk palet', '+32% Arena-fart', 'Ekstra sprængkraft'],
    chipsEn: ['Gothic Palette', '+32% Arena Speed', 'Heavy Blasts'],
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
    promptDa: 'Map: de_hammershus · Klassisk grønt sigtekorn, $16000 & killfeed.',
    promptEn: 'Map: de_hammershus · Classic green crosshair, $16000 & live killfeed.',
    descDa:
      'Ren år-2000 GoldSrc-stemning med let pixelerede teksturer, klassisk grønt sigtekorn, $16000 på kontoen, rundetimer og live CS-killfeed øverst til højre når du rammer borgen.',
    descEn:
      'Crisp year-2000 GoldSrc vibes with subtly pixelated rendering, classic green crosshair, $16000 cash, round timer, and a live top-right CS killfeed on every hit.',
    chipsDa: ['de_hammershus', 'Live Killfeed', '$16000 HUD'],
    chipsEn: ['de_hammershus', 'Live Killfeed', '$16000 HUD'],
  },
  {
    id: 'cs2',
    section: 'shooters',
    href: './v4/?style=cs2',
    thumb: './thumbs/cs2.jpg',
    icon: '⚡',
    era: 'SOURCE 2',
    tagDa: 'NYESTE CS',
    tagEn: 'NEWEST CS',
    nameDa: 'Counter-Strike 2',
    nameEn: 'Counter-Strike 2',
    promptDa: 'Knivskarpt Source 2 HDR-dagslys, rent moderne HUD & taktisk killfeed.',
    promptEn: 'Razor-sharp Source 2 HDR daylight, clean modern bottom HUD & tactical killfeed.',
    descDa:
      'Ultra-lyst og krystalklart Source 2 dagslys over Østersøen, skarp kontrast, stilrent gennemsigtigt CS2 bund-HUD og præcis raket-respons.',
    descEn:
      'Ultra-bright, razor-sharp Source 2 daylight over the Baltic Sea, crisp contrast, sleek translucent CS2 bottom-center HUD, and snappy rocket feedback.',
    chipsDa: ['Source 2 HDR', 'Moderne CS2 HUD', 'Skarpt dagslys'],
    chipsEn: ['Source 2 HDR', 'Modern CS2 HUD', 'Crisp Daylight'],
  },
  {
    id: 'cod',
    section: 'shooters',
    href: './v4/?style=cod',
    thumb: './thumbs/cod.jpg',
    icon: '🎖️',
    era: 'MODERN WARFARE',
    tagDa: 'KILLSTREAK',
    tagEn: 'KILLSTREAK',
    nameDa: 'Call of Duty',
    nameEn: 'Call of Duty',
    promptDa: 'Hitmarkers (✕) med lyd, gyldne XP-popups, taktisk kompas & Overlord-radio.',
    promptEn: 'Crisp hitmarkers (✕) with SFX, golden XP popups, tactical compass & Overlord radio.',
    descDa:
      'Rå filmisk militær-gradering, taktisk kompas øverst, tilfredsstillende CoD-hitmarker (✕) og klik-lyd på hvert eneste missiltræf, +1000 XP-popups og radio-besked ved fuldtræffer.',
    descEn:
      'Gritty Modern Warfare grading, top tactical compass, crisp hitmarker (✕) & tick SFX on every rocket hit, golden +1000 XP popups, and Overlord radio callouts.',
    chipsDa: ['Hitmarker ✕ + lyd', '+1000 XP', 'Taktisk kompas'],
    chipsEn: ['Hitmarker ✕ + SFX', '+1000 XP', 'Tactical Compass'],
  },

  // =========================================================================
  // TRACK 3: CREATIVE & RETRO BONUS STYLES
  // =========================================================================
  {
    id: 'minecraft',
    section: 'creative',
    href: './v4/?style=minecraft',
    thumb: './thumbs/minecraft.jpg',
    icon: '🧱',
    era: 'VOXEL SANDBOX',
    nameDa: 'Minecraft Voxel',
    nameEn: 'Minecraft Voxel',
    promptDa: 'Firkantet sol, blå himmel, livs-hjerter & 5-pladsers hotbar.',
    promptEn: 'Square yellow sun, bright voxel sky, hearts row & 5-slot hotbar.',
    descDa:
      'Skarp blok-pixelering, knaldblå Minecraft-himmel, gigantisk firkantet sol over horisonten, hjerterække og klassisk hotbar med fly, TNT og raketter.',
    descEn:
      'Crisp blocky pixelation, bright blue sky, giant square yellow sun on the horizon, heart row, and classic hotbar stocked with plane, TNT & rockets.',
    chipsDa: ['Firkantet sol', 'Hjerter & Hotbar', 'Blok-look'],
    chipsEn: ['Square Sun', 'Hearts & Hotbar', 'Blocky Look'],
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
    promptDa: 'Neon-lilla solnedgang, lasergitter over Østersøen & VHS-scanlines.',
    promptEn: 'Outrun magenta sunset, glowing neon laser-grid sea & VHS scanlines.',
    descDa:
      '80\'er Miami/Bornholm feberdrøm med stribet neon-sol på horisonten, glødende cyan/magenta lasergitter hen over havet, ekstra HDR-bloom og ægte VHS-scanlines.',
    descEn:
      '80s neon fever dream with a giant sliced retro sun on the horizon, glowing cyan/magenta laser grid over the sea, heavy HDR bloom & VHS scanlines.',
    chipsDa: ['Neon-lasergitter', 'Stribet 80\'er sol', 'VHS-scanlines'],
    chipsEn: ['Neon Laser Grid', 'Sliced 80s Sun', 'VHS Scanlines'],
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
    promptDa: 'Ægte 4-farvers olivengrøn LCD dot-matrix shader.',
    promptEn: 'Authentic 4-shade olive-green LCD dot-matrix shader.',
    descDa:
      'Komplet 4-nuancers Game Boy DMG-01 farvekvantisering (#0f380f til #9bbc0f), grove dot-matrix pixels og klassisk Game Boy-ramme rundt om hele Bornholm.',
    descEn:
      'True 4-shade Game Boy DMG-01 palette quantization (#0f380f to #9bbc0f), chunky dot-matrix pixels, and the classic DMG bezel wrapping all of Bornholm.',
    chipsDa: ['4-farvers LCD', 'Dot-matrix', '1989 DMG-01'],
    chipsEn: ['4-Shade LCD', 'Dot Matrix', '1989 DMG-01'],
  },
];

const UI_TEXT = {
  da: {
    brandSub: 'Bornholm · Ingen minimumshøjde · 12 spilbare versioner',
    randomBtn: 'Tilfældig',
    langToggle: 'English',
    heroTitle: 'Vælg din version af <span>Hammershus 3D</span>',
    heroLead:
      'Startet som én hurtig prototype uden minimumshøjde — bygget videre i 4 trin og genskabt i 8 ikoniske spilstile fra 1989 til i dag. Klik på et kort for at flyve direkte ind i borgruinen.',
    heroPlay: 'Spil Ultimativ Sandkasse',
    heroStartV1: 'Start fra Version 1',
    filterAll: 'Alle (12)',
    filterEvo: 'AI-Udvikling (4)',
    filterShooters: 'Skydespil-stile (5)',
    filterCreative: 'Retro & Kreativ (3)',
    secEvoTitle: 'AI-Udviklingen · Fra 1. prompt til færdigt spil',
    secEvoSub: 'Sammenlign præcis hvordan spillet voksede fra én enkelt prompt til fuld 3D-sandkasse.',
    secShootTitle: 'Ikoniske Skydespil-udgaver',
    secShootSub: 'Samme Bornholm-ødelæggelse genfortolket med grafik, HUD, tempo og stemning fra klassiske FPS-spil.',
    secCreativeTitle: 'Retro & Kreative Bonus-stile',
    secCreativeSub: 'Voxel-blokke, 80\'er neon-synthwave og ægte 1989 Game Boy LCD-skærm.',
    footerText: 'Hammershus 3D · Bygget i WebGL / Three.js + Web Audio · Virker på både computer og telefon',
    playCard: 'Spil denne version',
  },
  en: {
    brandSub: 'Bornholm · Zero minimum altitude · 12 playable editions',
    randomBtn: 'Surprise Me',
    langToggle: 'Dansk',
    heroTitle: 'Pick your edition of <span>Hammershus 3D</span>',
    heroLead:
      'Started as one fast prototype with zero altitude floor — evolved across 4 iterations and reimagined in 8 iconic game styles from 1989 to today. Click any card to dive straight into the castle ruin.',
    heroPlay: 'Play Ultimate Sandbox',
    heroStartV1: 'Start from Version 1',
    filterAll: 'All (12)',
    filterEvo: 'AI Evolution (4)',
    filterShooters: 'Shooter Styles (5)',
    filterCreative: 'Retro & Creative (3)',
    secEvoTitle: 'AI Evolution · From First Prompt to Full Sandbox',
    secEvoSub: 'Compare step-by-step how the game grew across each prompt.',
    secShootTitle: 'Iconic Shooter Editions',
    secShootSub: 'The same Bornholm castle demolition reimagined with visuals, HUDs & pacing from legendary FPS games.',
    secCreativeTitle: 'Retro & Creative Bonus Editions',
    secCreativeSub: 'Blocky voxel sandbox, 80s neon synthwave, and authentic 1989 Game Boy LCD.',
    footerText: 'Hammershus 3D · Built with WebGL / Three.js + Web Audio · Works on desktop & mobile',
    playCard: 'Play Edition',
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
  const playLabel = UI_TEXT[lang].playCard;

  for (const ed of EDITIONS) {
    const card = document.createElement('article');
    card.className = `edition-card${ed.featured ? ' featured' : ''}`;
    const name = isDa ? ed.nameDa : ed.nameEn;
    const prompt = isDa ? ed.promptDa : ed.promptEn;
    const desc = isDa ? ed.descDa : ed.descEn;
    const chips = isDa ? ed.chipsDa : ed.chipsEn;
    const tag = isDa ? ed.tagDa : ed.tagEn;

    card.innerHTML = `
      <a class="thumb-wrap" href="${ed.href}" aria-label="${name}">
        <img src="${ed.thumb}" alt="${name}" loading="lazy" />
        <span class="card-era">${ed.era}</span>
        ${tag ? `<span class="card-tag">${tag}</span>` : ''}
      </a>
      <div class="card-body">
        <div class="card-title-row">
          <span class="card-icon" aria-hidden="true">${ed.icon}</span>
          <h3>${name}</h3>
        </div>
        <p class="card-prompt">${prompt}</p>
        <p class="card-desc">${desc}</p>
        <div class="card-highlights">
          ${chips.map((c) => `<span class="chip">${c}</span>`).join('')}
        </div>
        <a class="btn ${ed.featured ? 'btn-primary' : 'btn-secondary'} card-play" href="${ed.href}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/></svg>
          <span>${playLabel}</span>
        </a>
      </div>
    `;
    sections[ed.section].appendChild(card);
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

// Filters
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
