/* ============================================================
   Hammershus 3D — Motion layer
   - Scroll-driven flight HUD (altitude, speed, route, waypoints)
   - Hero flyby jet + pointer/scroll parallax
   - Scroll reveals, card tilt + pointer spotlight
   ============================================================ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);

const SECTIONS = [
  { id: 'engines', name: 'ENGINES' },
  { id: 'campaign', name: 'CAMPAIGN' },
  { id: 'leaderboard', name: 'HIGH SCORES' },
  { id: 'bonus', name: 'BONUS MODES' },
  { id: 'evolution', name: 'ARCHIVE' },
  { id: 'changelog', name: 'CHANGELOG' },
];

const hero = document.querySelector('.hero');
const sections = SECTIONS
  .map((s) => {
    const el = document.getElementById(s.id);
    return el ? { ...s, el } : null;
  })
  .filter(Boolean);

if (hero && sections.length) {
  document.documentElement.classList.add('has-flight');
  initFlight();
}
initReveals();
initCardTilt();

/* ============================================================
   Flight HUD + hero motion
   ============================================================ */
function initFlight() {
  const docEl = document.documentElement;
  const header = document.querySelector('.site-header');

  /* ---------- Build HUD ---------- */
  const jetSvg = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M30.5 16 21 13.4 14 4.2h-4.1l3.2 9.2-7.6-.5L2.6 9.3H.4L2.5 16 .4 22.7h2.2l2.9-3.6 7.6-.5-3.2 9.2H14l7-9.2 9.5-2.6Z"/><path fill="var(--accent-bright)" d="M17.8 16 21 14.6 19.9 16l1.1 1.4L17.8 16Z"/></svg>`;

  const hud = document.createElement('aside');
  hud.className = 'flight-hud';
  hud.setAttribute('aria-label', 'Flight progress');
  hud.innerHTML = `
    <div class="fh-telemetry">
      <div class="fh-cell">
        <span class="fh-lbl">ALT</span>
        <span class="fh-val"><b id="fh-alt">10,000</b><i>m</i></span>
      </div>
      <div class="fh-cell">
        <span class="fh-lbl">SPD</span>
        <span class="fh-val"><b id="fh-spd">420</b><i>kt</i></span>
      </div>
      <div class="fh-cell fh-hdg">
        <span class="fh-lbl">HDG</span>
        <span class="fh-val"><b id="fh-hdg">312</b><i>°</i></span>
      </div>
    </div>
    <div class="fh-route">
      <div class="fh-caption">
        <span class="fh-cap-left">
          <span class="fh-wp" id="fh-wp">WP 01</span>
          <span class="fh-name" id="fh-name">ENGINES</span>
        </span>
        <span class="fh-badge" id="fh-badge">MACH 1</span>
      </div>
      <div class="fh-track" id="fh-track">
        <div class="fh-fill" id="fh-fill"></div>
        <div class="fh-plane" id="fh-plane">${jetSvg}</div>
      </div>
    </div>
  `;
  document.body.appendChild(hud);

  const speedlines = document.createElement('div');
  speedlines.className = 'speedlines';
  speedlines.setAttribute('aria-hidden', 'true');
  document.body.appendChild(speedlines);

  const track = hud.querySelector('#fh-track');
  const plane = hud.querySelector('#fh-plane');
  const fill = hud.querySelector('#fh-fill');
  const altEl = hud.querySelector('#fh-alt');
  const spdEl = hud.querySelector('#fh-spd');
  const hdgEl = hud.querySelector('#fh-hdg');
  const wpEl = hud.querySelector('#fh-wp');
  const nameEl = hud.querySelector('#fh-name');
  const badgeEl = hud.querySelector('#fh-badge');

  /* ---------- Waypoint ticks ---------- */
  const ticks = sections.map((sec) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fh-tick';
    b.setAttribute('aria-label', `Jump to ${sec.name}`);
    b.title = sec.name;
    b.addEventListener('click', () => {
      const top = sec.el.getBoundingClientRect().top + window.scrollY - headerHeight() + 2;
      window.scrollTo({ top, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
    track.insertBefore(b, plane);
    return b;
  });

  function headerHeight() {
    return header ? header.offsetHeight : 72;
  }

  /* ---------- Geometry ---------- */
  let maxScroll = 1;
  let heroH = 600;
  let heroTop = 0;
  let geo = { ts: [] };

  function measure() {
    maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
    const vh = window.innerHeight;
    heroTop = hero.getBoundingClientRect().top + window.scrollY;
    heroH = hero.offsetHeight || 600;
    geo.ts = sections.map((sec) => {
      const top = sec.el.getBoundingClientRect().top + window.scrollY;
      return clamp((top - vh * 0.44) / maxScroll, 0, 1);
    });
    ticks.forEach((tick, i) => {
      tick.style.left = `${(geo.ts[i] * 100).toFixed(3)}%`;
    });
  }

  measure();
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) {
    new ResizeObserver(measure).observe(document.body);
  }

  /* ---------- Hero scroll cue ---------- */
  const cue = document.createElement('div');
  cue.className = 'hero-scroll-cue';
  cue.setAttribute('aria-hidden', 'true');
  cue.innerHTML = '<span>SCROLL TO FLY</span><i></i>';
  hero.appendChild(cue);

  /* ---------- State ---------- */
  const state = {
    pCur: 0,
    alt: 10000,
    spd: 420,
    hdg: 312,
    tilt: 0,
    vel: 0,
    lastY: window.scrollY,
    lastTs: 0,
    hx: 0,
    hy: 0,
    hxT: 0,
    hyT: 0,
    boostUntil: 0,
    boosting: false,
    hudOn: false,
    landed: false,
    activeIdx: -1,
    lastPct: -1,
    lastTilt: 0,
    raf: 0,
  };
  state.pCur = clamp(window.scrollY / maxScroll, 0, 1);

  /* ---------- Hero pointer parallax ---------- */
  if (finePointer.matches && !reduceMotion.matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      state.hxT = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      state.hyT = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      state.hxT = 0;
      state.hyT = 0;
    });
  }

  const lastText = { alt: '', spd: '', hdg: '' };

  function setText(key, el, text) {
    if (lastText[key] === text) return;
    lastText[key] = text;
    el.textContent = text;
  }

  function frame(ts) {
    if (document.hidden) {
      state.raf = 0;
      return;
    }
    state.raf = requestAnimationFrame(frame);

    const reduced = reduceMotion.matches;
    const dt = state.lastTs ? Math.min(80, Math.max(1, ts - state.lastTs)) : 16.7;
    state.lastTs = ts;

    const y = window.scrollY;
    const dy = y - state.lastY;
    state.lastY = y;

    const v = reduced ? 0 : state.vel + (dy * (16.7 / dt) - state.vel) * ease(dt, 90);
    state.vel = v;

    const pTarget = clamp(y / maxScroll, 0, 1);
    state.pCur = reduced ? pTarget : lerp(state.pCur, pTarget, ease(dt, 90));

    /* --- hero parallax (only while hero can be on screen) --- */
    if (y < heroTop + heroH + 120) {
      const sy = clamp(y * 0.2, 0, 30);
      const kPtr = ease(dt, 130);
      state.hx = lerp(state.hx, state.hxT, kPtr);
      state.hy = lerp(state.hy, state.hyT, kPtr);
      hero.style.setProperty('--hx', state.hx.toFixed(3));
      hero.style.setProperty('--hy', state.hy.toFixed(3));
      hero.style.setProperty('--sy', sy.toFixed(1));
    }

    /* --- HUD show/hide --- */
    const showHud = y > heroH * 0.78;
    if (showHud !== state.hudOn) {
      state.hudOn = showHud;
      hud.classList.toggle('is-visible', showHud);
      if (!showHud) {
        if (state.boosting) {
          state.boosting = false;
          hud.classList.remove('is-boosting');
          document.body.classList.remove('is-boosting');
        }
      }
    }

    if (!state.hudOn) return;

    /* --- boost detection (fast scroll = afterburner) --- */
    if (!reduced && Math.abs(v) > 26) state.boostUntil = ts + 160;
    const boosting = !reduced && ts < state.boostUntil;
    if (boosting !== state.boosting) {
      state.boosting = boosting;
      hud.classList.toggle('is-boosting', boosting);
      document.body.classList.toggle('is-boosting', boosting);
    }

    /* --- readouts --- */
    const altTarget = Math.round((1 - state.pCur) * 10000);
    const spdTarget = 420 + clamp(Math.abs(v) * 10, 0, 640);
    const hdgTarget = 312 + state.pCur * 40;
    const kVal = ease(dt, 110);
    state.alt = reduced ? altTarget : lerp(state.alt, altTarget, kVal);
    state.spd = reduced ? spdTarget : lerp(state.spd, spdTarget, kVal);
    state.hdg = reduced ? hdgTarget : lerp(state.hdg, hdgTarget, kVal);

    setText('alt', altEl, Math.round(state.alt).toLocaleString('en-US'));
    setText('spd', spdEl, Math.round(state.spd).toLocaleString('en-US'));
    setText('hdg', hdgEl, String(Math.round(state.hdg) % 360).padStart(3, '0'));

    /* --- route marker + ticks --- */
    const pct = state.pCur * 100;
    if (Math.abs(pct - state.lastPct) > 0.001) {
      state.lastPct = pct;
      fill.style.width = `${pct.toFixed(2)}%`;
      plane.style.left = `${pct.toFixed(2)}%`;
    }

    const tiltTarget = clamp(-v * 0.16, -14, 14);
    state.tilt = reduced ? 0 : lerp(state.tilt, tiltTarget, ease(dt, 80));
    if (Math.abs(state.tilt - state.lastTilt) > 0.02) {
      state.lastTilt = state.tilt;
      plane.style.setProperty('--tilt', `${state.tilt.toFixed(2)}deg`);
    }

    let active = 0;
    for (let i = 0; i < sections.length; i += 1) {
      if (state.pCur >= geo.ts[i] - 0.0005) active = i;
    }
    const landed = state.pCur >= 0.994;

    if (active !== state.activeIdx || landed !== state.landed) {
      state.activeIdx = active;
      state.landed = landed;
      ticks.forEach((tick, i) => {
        tick.classList.toggle('is-active', !landed && i === active);
        tick.classList.toggle('is-passed', landed || i < active);
      });
      wpEl.textContent = landed ? 'LANDED' : `WP 0${active + 1}`;
      nameEl.textContent = landed ? 'ZERO ALTITUDE FLOOR' : sections[active].name;
      hud.classList.toggle('is-landed', landed);
      if (landed) badgeEl.textContent = 'LANDED';
    }

    if (!landed && badgeEl.textContent !== 'MACH 1') badgeEl.textContent = 'MACH 1';
  }

  function startLoop() {
    if (!state.raf) {
      state.lastTs = 0;
      state.raf = requestAnimationFrame(frame);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      state.lastY = window.scrollY;
      state.lastTs = 0;
      startLoop();
    }
  });

  startLoop();

  /* ---------- Hero flyby jet ---------- */
  startFlyby();
}

/* ============================================================
   Hero flyby jet (SVG plane + condensation trail)
   ============================================================ */
function startFlyby() {
  if (reduceMotion.matches) return;

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'hero-flyby');
  svg.setAttribute('viewBox', '0 0 1200 600');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs>
      <linearGradient id="hff-trail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1200" y2="0">
        <stop offset="0" stop-color="#ff8c5b" stop-opacity="0"/>
        <stop offset="0.55" stop-color="#ffb08a" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#ffffff" stop-opacity="0.95"/>
      </linearGradient>
    </defs>
    <path class="hff-trail" d="M -100 540 C 200 470 420 400 640 300 S 980 120 1300 40" fill="none" stroke="url(#hff-trail)" stroke-width="2.2" stroke-linecap="round"/>
    <g class="hff-jet">
      <path d="M30 16 21 13.5 14 4h-4l3 9-8-0.5L2 9H0l2 7-2 7h2l3-3.5 8-0.5-3 9h4l7-9.5 9-2.5Z" fill="#ffffff"/>
      <path d="M18 16l4-1.6-1.4 1.6 1.4 1.6L18 16Z" fill="#ff8c5b"/>
    </g>
  `;

  const content = hero.querySelector('.hero-content');
  hero.insertBefore(svg, content);

  const trail = svg.querySelector('.hff-trail');
  const jet = svg.querySelector('.hff-jet');
  const L = trail.getTotalLength();
  trail.style.strokeDasharray = String(L);
  trail.style.strokeDashoffset = String(L);

  function place(t) {
    const pos = trail.getPointAtLength(t * L);
    const ahead = trail.getPointAtLength(Math.min(L, t * L + 2.5));
    const ang = (Math.atan2(ahead.y - pos.y, ahead.x - pos.x) * 180) / Math.PI;
    jet.setAttribute('transform', `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(1.35)`);
    trail.style.strokeDashoffset = String(L * (1 - t));
  }

  place(0);
  svg.style.opacity = '1';

  const startAt = performance.now() + 650;
  const duration = 2700;

  function step(now) {
    const t = clamp((now - startAt) / duration, 0, 1);
    const e = 0.5 - 0.5 * Math.cos(Math.PI * t);
    place(e);
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      svg.style.transition = 'opacity 0.9s ease';
      svg.style.opacity = '0';
      window.setTimeout(() => svg.remove(), 950);
    }
  }

  requestAnimationFrame(step);
}

/* ============================================================
   Scroll reveals (IntersectionObserver + WAAPI)
   ============================================================ */
function initReveals() {
  if (reduceMotion.matches || !('IntersectionObserver' in window)) return;

  const els = Array.from(
    document.querySelectorAll('.section-head, .game-card, .lb-card, .cl-entry, .home-pilot-bar, .engine-lab, .controls-strip')
  );
  if (!els.length) return;

  const vh = window.innerHeight;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        play(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
  );

  function play(el) {
    const parent = el.parentElement;
    const idx = parent ? Array.from(parent.children).indexOf(el) : 0;
    const delay = el.classList.contains('section-head') ? 0 : clamp(idx, 0, 6) * 70;
    el.animate(
      [
        { opacity: 0, transform: 'translateY(26px) scale(0.985)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ],
      { duration: 760, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }
    );
  }

  els.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh * 0.92) return; // already in view at load — leave it be
    io.observe(el);
  });
}

/* ============================================================
   Card tilt + pointer spotlight
   ============================================================ */
function initCardTilt() {
  if (!finePointer.matches || reduceMotion.matches) return;

  document.querySelectorAll('.game-card').forEach((card) => {
    let raf = 0;

    card.addEventListener(
      'pointermove',
      (e) => {
        const r = card.getBoundingClientRect();
        const px = clamp((e.clientX - r.left) / r.width, 0, 1);
        const py = clamp((e.clientY - r.top) / r.height, 0, 1);
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          card.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`);
          card.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
        });
      },
      { passive: true }
    );

    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--mx', '50%');
      card.style.setProperty('--my', '50%');
    });
  });
}
