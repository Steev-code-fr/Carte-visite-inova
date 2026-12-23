/* Accueil INOVA : la caméra voyage dans l'immeuble, une petite histoire par métier.
   Ordinateur : scène plein écran pilotée par le défilement.
   Mobile et tablette : la scène reste en haut, chaque histoire se joue quand son texte arrive. */
(function () {
  const hero = document.querySelector('.hero'), ph = document.getElementById('hphoto');
  if (!hero || !ph || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = hero) => r.querySelector(s), $$ = (s, r = hero) => [...r.querySelectorAll(s)];
  const root = document.documentElement, cam = $('#cam'), svg = $('.hsc'), monde = $('.monde');
  const IW = 2000, IH = 1333, ORDRE = ['incendie', 'video', 'acces', 'interphonie', 'intrusion'];
  const sc = k => $('.scn[data-s="' + k + '"]');
  const POINTS = { incendie: [1006, 107], video: [1200, 630], acces: [268, 780], interphonie: [390, 687], intrusion: [1650, 740] };
  const PAGES = { incendie: 'incendie.html', video: 'videosurveillance.html', acces: 'controle-acces.html', interphonie: 'interphonie.html', intrusion: 'anti-intrusion.html' };
  const pins = ORDRE.map(k => ({ el: $('.pin[href="' + PAGES[k] + '"]'), p: POINTS[k] }));

  /* cadrages : centre visé (photo 2000 x 1333) et largeur de photo visible */
  const PLANS = {
    large: { incendie: [905, 330, 1480], video: [1035, 800, 1180], acces: [285, 768, 900], interphonie: [470, 742, 940], intrusion: [1130, 735, 1180], fin: [900, 560, 2600] },
    mobile: { incendie: [930, 330, 860], video: [1030, 850, 640], acces: [285, 790, 430], interphonie: [480, 735, 470], intrusion: [1100, 740, 640], fin: [960, 480, 1700] }
  };

  /* ---------- préparation du dessin ---------- */
  $$('.tr', svg).forEach(p => {
    const g = p.cloneNode(true); g.classList.add('lueur'); p.before(g);
    [g, p].forEach(e => { e.setAttribute('pathLength', 1); e.style.strokeDasharray = 1; e.style.strokeDashoffset = 1; });
  });
  const tags = $$('.tag', svg).map(el => ({ el, x: +el.dataset.x, y: +el.dataset.y, a: el.dataset.a, fixe: !el.closest('.marcheur'), s: el.closest('.scn'), ti: $('.ti', el) }));
  function mesure() {
    tags.forEach(t => {
      if (t.a === 'v') { t.w = 0; t.h = 190; return; }
      const w = Math.ceil($('text', t.ti).getComputedTextLength()) + 44; $('rect', t.ti).setAttribute('width', w); t.w = w; t.h = 34;
    });
  }

  /* ---------- caméra ---------- */
  const pose = { cx: 1000, cy: 600, z: 0 };           // z = logarithme de l'échelle : zoom régulier à l'œil
  let K = 1, ax = 0, ay = 0, VW = 1, VH = 1, mob = false;
  function cadre(c) {                                   // la photo couvre toujours la vue quand elle le peut
    const s = Math.exp(c.z); let x = ax - c.cx * s, y = ay - c.cy * s;
    if (mob) { x = Math.min(0, Math.max(VW - IW * s, x)); y = Math.min(0, Math.max(VH - IH * s, y)); }
    return { s, x, y };
  }
  let pinsLoin = false;                                 // pictos masqués : inutile de les déplacer
  function applique() {
    const { s, x, y } = cadre(pose);
    cam.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(s / K).toFixed(5)})`;
    monde.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(5)})`);
    if (mob || !hero.classList.contains('scene') || !pinsLoin) pins.forEach(o => { o.el.style.left = (x + o.p[0] * s).toFixed(1) + 'px'; o.el.style.top = (y + o.p[1] * s).toFixed(1) + 'px'; });
    tags.forEach(t => {
      if (t.s.style.visibility !== 'inherit' && !t.s.classList.contains('vu')) return;   // seule la scène visible est recalculée
      const k = (t.a === 'v' && mob ? .84 : 1) / s, dy = t.a === 'v' ? -t.h / 2 : -17; let dx = t.a === 'c' ? -t.w / 2 : 0;
      if (mob && t.fixe) { const g = x + t.x * s + dx, l = (t.a === 'v' ? 193 : t.w); dx += Math.max(8, Math.min(VW - l - 8, g)) - g; }
      else if (t.fixe) { const g = x + t.x * s + dx, l = (t.a === 'v' ? 193 : t.w); if (g < VW - 60) dx += Math.min(0, VW - l - 72 - g); }   // laisse la place aux repères
      t.el.setAttribute('transform', `translate(${t.x} ${t.y}) scale(${k.toFixed(4)}) translate(${dx} ${dy})`);
    });
  }
  const plan = k => { const [cx, cy, l] = PLANS[mob ? 'mobile' : 'large'][k]; return { cx, cy, z: Math.log(Math.max(VW / l, VH / (l * (mob ? .8 : .66)))) }; };
  function taille(m) {
    mob = m; const v = $('.hview').getBoundingClientRect(); VW = v.width; VH = v.height;
    K = m ? Math.min(1, VW / 620) : (devicePixelRatio > 1.4 ? 1 : 1.3);   // les images seules sont agrandies ; le dessin reste vectoriel
    cam.style.width = IW * K + 'px'; cam.style.height = IH * K + 'px';
    ax = m ? VW / 2 : VW * .665; ay = m ? VH / 2 : VH * .53;
  }
  function depart() {
    if (mob) return { cx: 1000, cy: 560, z: Math.log(Math.max(VW / IW, VH / IH)) };
    const h = hero.getBoundingClientRect(), r = ph.getBoundingClientRect(), s = Math.max(r.width / IW, r.height / IH);
    return { cx: (ax - (r.right - h.left - IW * s)) / s, cy: (ay - (r.top - h.top)) / s, z: Math.log(s) };
  }

  /* ---------- les cinq histoires (durée ~1) ---------- */
  const trace = (t, el, d, at) => t.to(el, { strokeDashoffset: 0, duration: d, ease: 'power1.inOut' }, at);
  const parait = (t, el, at, d = .12, y = 0) => t.fromTo(el, { opacity: 0, y }, { opacity: 1, y: 0, duration: d, ease: 'power2.out' }, at);
  const etiq = (t, k, at) => t.fromTo($('[data-t="' + k + '"] > .ti'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .14, ease: 'power2.out' }, at);
  const HIST = {
    incendie(t, g, o) {
      t.fromTo($('.feu', g), { opacity: 0, scale: .3, transformOrigin: '50% 100%' }, { opacity: 1, scale: 1, duration: .3 }, o)
        .fromTo($$('.fumee', g), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: .3, stagger: .05 }, o + .05);
      parait(t, $('.det', g), o + .02); parait(t, $('.cadre', g), o + .22); etiq(t, 'i1', o + .24);
      trace(t, $$('.bus', g), .3, o + .36);
      t.fromTo($$('.etage', g), { opacity: 0 }, { opacity: .24, duration: .16, stagger: .09 }, o + .44);
      trace(t, $$('.bus2', g), .24, o + .52); parait(t, $('.sir', g), o + .64); etiq(t, 'i2', o + .7);
    },
    video(t, g, o) {
      const m = $('.marcheur', g), c = $('.cone', g);
      parait(t, $('.cam-r', g), o);
      t.fromTo(c, { opacity: 0 }, { opacity: 1, duration: .18 }, o + .04)
        .fromTo(m, { opacity: 0 }, { opacity: 1, duration: .1 }, o + .06)
        .fromTo(m, { x: 872, y: 992, scale: 1.12, transformOrigin: '0 0' }, { x: 1052, y: 948, scale: .96, duration: .94, ease: 'none' }, o + .04)
        .fromTo(c, { attr: { points: '1200,634 520,950 880,1090' } }, { attr: { points: '1200,634 790,985 1180,1050' }, duration: .94, ease: 'none' }, o + .04);
      const pas = (el, a) => t.fromTo(el, { rotation: a, svgOrigin: '0 -86' }, { rotation: -a, duration: .1175, repeat: 7, yoyo: true, ease: 'sine.inOut' }, o + .04);
      pas($('.j1', g), 24); pas($('.j2', g), -24);
      const bras = (el, a) => t.fromTo(el, { rotation: a, svgOrigin: '0 -136' }, { rotation: -a, duration: .1175, repeat: 7, yoyo: true, ease: 'sine.inOut' }, o + .04);
      bras($('.b1', g), -26); bras($('.b2', g), 26);
      trace(t, $$('.visee', g), .22, o + .34); etiq(t, 'v1', o + .46);
    },
    acces(t, g, o) {
      parait(t, $('.lect', g), o); t.fromTo($$('.vant', g), { opacity: 0 }, { opacity: .92, duration: .14 }, o);
      t.fromTo($('.led', g), { fill: '#FF3F6E' }, { fill: '#4ADE9A', duration: .04 }, o + .46)
        .fromTo($('.badge', g), { x: 440, y: 868, rotation: 24, opacity: 0 }, { x: 352, y: 764, rotation: -6, opacity: 1, duration: .4, ease: 'power2.inOut' }, o + .06)
        .to($('.badge', g), { x: 372, y: 786, opacity: 0, duration: .2 }, o + .6)
        .fromTo($('.vert', g), { opacity: 0 }, { opacity: 1, duration: .06 }, o + .46);
      trace(t, $$('.porte', g), .24, o + .48); etiq(t, 'a1', o + .56);
      t.fromTo($('.jour', g), { opacity: 0 }, { opacity: .85, duration: .2 }, o + .6)
        .fromTo($('.spill', g), { opacity: 0 }, { opacity: 1, duration: .3 }, o + .66)
        .fromTo($('.v1', g), { scaleX: 1, transformOrigin: '0% 50%' }, { scaleX: .1, duration: .32, ease: 'power2.inOut' }, o + .6)
        .fromTo($('.v2', g), { scaleX: 1, transformOrigin: '100% 50%' }, { scaleX: .1, duration: .32, ease: 'power2.inOut' }, o + .6);
    },
    interphonie(t, g, o) {
      parait(t, $('.lect', g), o); parait(t, $('.ondes', g), o + .04);
      trace(t, $$('.lien', g), .24, o + .16);
      t.fromTo($('.vign > .ti', g), { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: .2, ease: 'power2.out' }, o + .34)
        .fromTo($('.buste', g), { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: .24, ease: 'power2.out' }, o + .44)
        .fromTo($('.b-ok rect', g), { fill: '#1C8A5B' }, { fill: '#38C98A', duration: .08, repeat: 1, yoyo: true }, o + .78)
        .fromTo($('.led', g), { fill: '#FF3F6E' }, { fill: '#4ADE9A', duration: .04 }, o + .82);
    },
    intrusion(t, g, o) {
      t.fromTo($$('.capt', g), { opacity: 0 }, { opacity: 1, duration: .05, stagger: .02 }, o)
        .fromTo($$('.fen', g), { opacity: 0 }, { opacity: 1, duration: .1, stagger: .03 }, o + .02);
      trace(t, $$('.bris .tr', g), .1, o + .34); t.fromTo($('.cible', g), { opacity: 0 }, { opacity: 1, duration: .06 }, o + .36);
      parait(t, $('.vif', g), o + .36, .05); etiq(t, 'n1', o + .44);
      trace(t, $$('.sig', g), .3, o + .56); etiq(t, 'n2', o + .74);
    }
  };
  const montre = (t, k, at) => t.fromTo(sc(k), { autoAlpha: 0 }, { autoAlpha: 1, duration: .1 }, at);
  const cache = (t, k, at) => t.to(sc(k), { autoAlpha: 0, duration: .14 }, at);
  function final(t, o) {
    t.to('.hjum', { opacity: .3, duration: .5 }, o);
    trace(t, $$('.res', sc('fin')), .6, o + .1);
  }

  /* ---------- repères ---------- */
  const btns = $$('.hnav button');
  const repere = k => btns.forEach(b => b.dataset.go === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));

  const mm = gsap.matchMedia();
  const net = () => { $$('.vu', svg).forEach(g => g.classList.remove('vu')); gsap.set([cam, ...pins.map(p => p.el)], { clearProps: 'all' }); hero.classList.remove('scene'); repere(''); };

  /* images décodées d'avance : pas d'accroc au premier défilement */
  $$('img', cam).forEach(i => i.decode && i.decode().catch(() => {}));

  /* ---------- ordinateur ---------- */
  mm.add('(min-width: 901px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)', () => {
    root.classList.add('js-reveal'); mesure(); taille(false); Object.assign(pose, depart()); applique();
    const intro = $('.rintro span');
    if (!intro.dataset.split) { intro.innerHTML = intro.textContent.trim().split(/\s+/).map(w => '<b class="w">' + w + '</b>').join(' '); intro.dataset.split = 1; }
    const etapes = {};
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: '+=430%', pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true,
        onRefreshInit: () => { taille(false); mesure(); }
      },
      onUpdate() {
        const n = tl.time(); pinsLoin = n > .8 && n < fin;
        hero.classList.toggle('scene', n > .12 && n < fin + .5); applique(); if (n > .12) hero.classList.add('vue');
        let c = ''; if (n < fin) ORDRE.forEach(k => { if (n >= etapes[k] - .3) c = k; }); repere(c);
      }
    });
    const va = (k, d, at) => tl.to(pose, { cx: () => plan(k).cx, cy: () => plan(k).cy, z: () => plan(k).z, duration: d, ease: 'power2.inOut' }, at);
    /* ouverture : le bâtiment devient son double numérique */
    tl.fromTo(pose, { cx: () => depart().cx, cy: () => depart().cy, z: () => depart().z }, { cx: () => depart().cx, cy: () => depart().cy, z: () => depart().z, duration: .01 }, 0)
      .to([$('h1'), $('.lead')], { opacity: 0, y: -40, duration: .4, stagger: .05 }, 0).to('.hintro', { autoAlpha: 0, y: -40, duration: .35 }, .08)
      .fromTo('.hjum', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .8 }, .2)
      .fromTo('.hline', { left: '0%', opacity: 1 }, { left: '100%', duration: .8, immediateRender: false }, .2).to('.hline', { opacity: 0, duration: .06 }, .98)
      .to('.rintro', { autoAlpha: 1, duration: .05 }, .5)
      .fromTo('.rintro .w', { opacity: 0, y: 18, color: '#FF6FAE' }, { opacity: 1, y: 0, stagger: .035, duration: .16, ease: 'power2.out' }, .5)
      .to('.rintro .w', { color: '#fff', stagger: .035, duration: .16 }, .62)
      .to('.rintro', { autoAlpha: 0, y: -30, duration: .2 }, 1.4)
      .to('.hbord', { opacity: 0, duration: .4 }, 1.3).to('.s1', { opacity: 1, duration: .4 }, 1.2);
    let o = 1.3;
    ORDRE.forEach((k, n) => {
      const cap = $('.rcap[data-ly="' + k + '"]');
      va(k, n ? .5 : .6, o);
      const d = o + (n ? .24 : .3); etapes[k] = d + .3;
      montre(tl, k, d); HIST[k](tl, sc(k), d + .04);
      tl.fromTo(cap, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .22, ease: 'power2.out' }, d);
      o = d + 1.22;
      tl.to(cap, { autoAlpha: 0, y: -26, duration: .18 }, o); cache(tl, k, o);
      tl.addLabel(k, d + 1.1);
    });
    va('fin', .6, o); const fin = o + .1;
    tl.to('.hbord', { opacity: .8, duration: .4 }, o + .1);
    montre(tl, 'fin', o + .3); final(tl, o + .3);
    tl.fromTo('.rend', { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .3, ease: 'power2.out' }, o + .4).to({}, { duration: .35 });

    const st = tl.scrollTrigger, saute = e => { scrollTo({ top: st.labelToScroll(e.currentTarget.dataset.go), behavior: 'smooth' }); };
    btns.forEach(b => b.addEventListener('click', saute));
    return () => { btns.forEach(b => b.removeEventListener('click', saute)); root.classList.remove('js-reveal'); net(); };
  });

  /* ---------- mobile et tablette ---------- */
  mm.add('(max-width: 900px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)', () => {
    root.classList.add('js-mreveal');
    const hd = document.getElementById('hd'), caps = $$('.rcap');
    const regle = () => { root.style.setProperty('--hh', hd.offsetHeight + 'px'); mesure(); taille(true); };
    regle(); Object.assign(pose, depart()); applique();
    const jeux = {}; ORDRE.forEach(k => { const t = gsap.timeline({ paused: true }); HIST[k](t, sc(k), .02); t.timeScale(.42); jeux[k] = t; });
    const jf = gsap.timeline({ paused: true }); final(jf, 0); jf.timeScale(.6);
    let cur = -2, raf = 0, vol, attente;
    const vu = k => { $$('.scn', svg).forEach(g => g.classList.toggle('vu', g.dataset.s === k)); applique(); };
    function va(p, d) { if (vol) vol.kill(); vol = gsap.to(pose, { ...p, duration: d, ease: 'power2.inOut', onUpdate: applique }); }
    function etape(i) {
      if (i === cur) return; const avant = cur; cur = i;
      caps.forEach((c, n) => c.classList.toggle('cur', n === i));
      hero.classList.toggle('scene', i >= 0 && i < 6); if (i >= 0) hero.classList.add('vue');
      const vite = avant === -2 ? .01 : 1;
      gsap.to('.hjum', { clipPath: i >= 0 ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)', duration: 1.1 * vite, ease: 'power1.inOut', overwrite: 'auto' });
      if (avant === -1 && i >= 0) gsap.fromTo('.hline', { left: '0%', opacity: 1 }, { left: '100%', opacity: .2, duration: 1.1, ease: 'power1.inOut', onComplete: () => gsap.set('.hline', { opacity: 0 }) });
      gsap.to('.hbord', { opacity: i > 0 && i < 6 ? 0 : 1, duration: .5 });
      const k = ORDRE[i - 1];
      vu(''); ORDRE.forEach(x => jeux[x].pause()); jf.pause(); if (attente) attente.kill();
      if (i < 6) gsap.to('.hjum', { opacity: 1, duration: .4 });
      va(k ? plan(k) : i === 6 ? plan('fin') : depart(), .95 * vite);
      if (k) attente = gsap.delayedCall(.5, () => { jeux[k].play(0); vu(k); });
      if (i === 6) attente = gsap.delayedCall(.6, () => { jf.play(0); vu('fin'); });
    }
    function lit() { raf = 0; const l = innerHeight * .66; let i = -1; caps.forEach((c, n) => { if (c.getBoundingClientRect().top < l) i = n; }); etape(i); }
    const defile = () => { if (!raf) raf = requestAnimationFrame(lit); };
    let large = innerWidth;
    const retaille = () => { if (innerWidth === large) return; large = innerWidth; regle(); Object.assign(pose, cur > 0 ? plan(ORDRE[cur - 1] || 'fin') : depart()); applique(); };
    addEventListener('scroll', defile, { passive: true }); addEventListener('resize', retaille); lit();
    return () => { removeEventListener('scroll', defile); removeEventListener('resize', retaille); if (vol) vol.kill(); caps.forEach(c => c.classList.remove('cur')); root.classList.remove('js-mreveal'); net(); };
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { mesure(); if (root.matches('.js-reveal,.js-mreveal')) applique(); });
})();
