{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cfg = window.INOVA || {};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
};

/* menu, sous-menu */
const nav = $('#nav'), menu = $('#menu'), dd = $('.dd'), ddb = $('.ddb');
function setMenu(o) { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); }
function setSub(o) { dd.classList.toggle('open', o); ddb.setAttribute('aria-expanded', o); }
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (dd.classList.contains('open')) { setSub(false); ddb.focus(); }
  else if (nav.classList.contains('open')) { setMenu(false); menu.focus(); }
});
ddb.addEventListener('click', e => { e.stopPropagation(); setSub(!dd.classList.contains('open')); });
document.addEventListener('click', e => { if (!dd.contains(e.target)) setSub(false); if (!nav.contains(e.target) && !menu.contains(e.target)) setMenu(false); });
$$('#nav a').forEach(a => a.addEventListener('click', () => { setMenu(false); setSub(false); }));

/* barre de progression, en-tête, bouton flottant */
const prog = $('#prog'), hd = $('#hd'), fcta = $('#fcta'), devisEl = $('#devis');
let devisVisible = false;
if (devisEl && 'IntersectionObserver' in window) {
  const ioD = new IntersectionObserver(es => { devisVisible = es[0].isIntersecting; onScroll(); }, { threshold: .05 });
  ioD.observe(devisEl);
}
if (devisEl) fcta.setAttribute('href', '#devis');
function onScroll() {
  const h = document.documentElement, max = h.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  hd.classList.toggle('sc', scrollY > 8);
  const hr = document.querySelector('.js-mreveal .hero');
  fcta.classList.toggle('on', scrollY > innerHeight * .8 && !devisVisible && !(hr && hr.getBoundingClientRect().bottom > innerHeight * .3));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* titre animé */
const rot = $$('.rot span');
if (rot.length > 1 && !calm) {
  let i = 0;
  setInterval(() => {
    const a = rot[i]; i = (i + 1) % rot.length; const b = rot[i];
    a.classList.remove('on'); a.classList.add('out');
    b.classList.remove('out'); b.classList.add('on');
    setTimeout(() => a.classList.remove('out'), 700);
  }, 2800);
}

/* héros photo : pictos recalés sur l'image (object-fit: cover) */
const hp = $('#hphoto');
if (hp) {
  const pins = $$('.pin', hp), box = $('.hpins', hp);
  pins.forEach(p => {
    const on = () => { box.classList.add('f'); pins.forEach(q => q.classList.toggle('on', q === p)); };
    const off = () => { box.classList.remove('f'); pins.forEach(q => q.classList.remove('on')); };
    p.addEventListener('pointerenter', on); p.addEventListener('focus', on);
    p.addEventListener('pointerleave', off); p.addEventListener('blur', off);
  });
}

/* parallaxe des équipements */
const stage = $('#stage');
if (stage && !calm && matchMedia('(pointer:fine)').matches) {
  const items = $$('.pr, .mp', stage);
  let raf = 0;
  addEventListener('pointermove', e => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      items.forEach((it, k) => { const d = +(it.dataset.d || 10 + k * 8); it.style.transform = `translate(${-x * d}px,${-y * d}px)`; });
    });
  });
}

/* visite guidée : la zone active suit le défilement */
const vs = $$('.vs'), vlab = $('#vlab');
function zone(id, el) {
  $$('.vpr').forEach(z => z.classList.toggle('on', z.dataset.z === id));
  vs.forEach(s => s.classList.toggle('on', s === el));
  if (vlab && el) vlab.textContent = $('h3', el).textContent;
}
if (vs.length) {
  zone(vs[0].dataset.z, vs[0]);
}

/* apparition des blocs situés plus bas */
if ('IntersectionObserver' in window && !calm) {
  const ioR = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ioR.unobserve(e.target); } }), { threshold: .12 });
  $$('.sh, .mc, .pi, .eng>div, .dp, .plan, .nc, .eq, .nl li, .fql details, .stx, .ctc>*, .oth a, .fg>div').forEach((el, k) => {
    if (el.getBoundingClientRect().top > innerHeight) {
      el.classList.add('rv');
      el.style.transitionDelay = (k % 3) * 80 + 'ms';
      ioR.observe(el);
    }
  });
}

/* onglets secteurs */
const st = $$('.stabs [role=tab]');
function showSect(t, focus) {
  st.forEach(b => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; });
  if (focus) t.focus();
  if (matchMedia('(max-width:900px)').matches) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
}
st.forEach((b, i) => {
  b.addEventListener('click', () => showSect(b));
  b.addEventListener('keydown', e => {
    const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!k) return; e.preventDefault(); showSect(st[(i + k + st.length) % st.length], true);
  });
});

/* formulaire de devis */
const f = $('#f');
if (f) {
  const sets = $$('fieldset', f), steps = $$('#stl li');
  const prev = $('#prev'), next = $('#next'), send = $('#send'), msg = $('#msg');
  let cur = 1;
  const DRAFT = 'inova-devis';
  const pick = id => { const c = $('#s-' + id); if (c) c.checked = true; };
  const syncPlan = () => {};

  function go(n) {
    cur = n;
    sets.forEach(s => s.hidden = +s.dataset.s !== n);
    steps.forEach((l, i) => { l.classList.toggle('on', i + 1 === n); l.classList.toggle('ok', i + 1 < n); });
    $('#bar').style.width = (n / 3 * 100) + '%';
    prev.hidden = n === 1; next.hidden = n === 3; send.hidden = n !== 3; msg.hidden = true;
    const t = sets.find(s => +s.dataset.s === n)?.querySelector('h3,legend'); if (t && go.ready) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    go.ready = true;
  }
  function err(el, t) {
    const box = el.closest('.f'); if (!box) return;
    box.classList.toggle('bad', !!t);
    if (t) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    const e = $('.err', box); if (e) e.textContent = t || '';
  }
  function check(n) {
    let ok = true, first;
    const fail = (el, t) => { ok = false; first = first || el; err(el, t); };
    const say = t => { msg.textContent = t; msg.hidden = false; ok = false; };
    if (n === 1) {
      if (!$$('[name=systemes]:checked').length) say('Choisissez au moins un système.');
      else if (!$('[name=prestation]:checked')) say('Précisez le type de prestation.');
    }
    if (n === 2) { const cp = $('#cp'); err(cp); if (cp.value && !/^\d{5}$/.test(cp.value.trim())) fail(cp, 'Code postal à 5 chiffres.'); }
    if (n === 3) {
      ['#nom', '#mail', '#tel'].forEach(s => err($(s)));
      if ($('#nom').value.trim().length < 2) fail($('#nom'), 'Indiquez votre nom.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('#mail').value.trim())) fail($('#mail'), 'Adresse e-mail invalide.');
      if ($('#tel').value.replace(/\D/g, '').length < 10) fail($('#tel'), 'Numéro à 10 chiffres.');
      if (ok && !$('#rgpd').checked) say('Merci de cocher la case sur la politique de confidentialité.');
    }
    if (first) first.focus();
    return ok;
  }
  function data() {
    const d = Object.fromEntries(new FormData(f));
    d.systemes = $$('[name=systemes]:checked').map(c => c.value);
    delete d.botcheck;
    return d;
  }
  function save() { try { const d = data(); delete d.consentement; localStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) {} }

  f.addEventListener('change', e => { if (e.target.name === 'prestation') syncPlan(); err(e.target); save(); msg.hidden = true; });
  f.addEventListener('input', save);
  next.addEventListener('click', () => { if (check(cur)) { go(cur + 1); f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  prev.addEventListener('click', () => go(cur - 1));

  try {
    const d = JSON.parse(localStorage.getItem(DRAFT) || '{}');
    (d.systemes || []).forEach(v => { const c = $$('[name=systemes]').find(x => x.value === v); if (c) c.checked = true; });
    if (d.prestation) { const r = $$('[name=prestation]').find(x => x.value === d.prestation); if (r) r.checked = true; }
    ['type_site', 'code_postal', 'surface', 'delai', 'message', 'nom', 'societe', 'email', 'telephone', 'niveau_contrat'].forEach(k => { const el = f.elements[k]; if (el && d[k]) el.value = d[k]; });
  } catch (e) {}
  const pk = store.get('inova-pick'); if (pk) { pick(pk); store.del('inova-pick'); save(); }
  syncPlan();

  /* raccourcis qui pré-remplissent le devis */
  $$('[data-site]').forEach(a => a.addEventListener('click', () => {
    a.dataset.sys.split(',').forEach(pick);
    const s = $('#site'); if (s) s.value = a.dataset.site;
    save();
  }));
  $$('[data-maint]').forEach(a => a.addEventListener('click', () => { $('#pr-maint').checked = true; save(); }));

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (cur < 3) { next.click(); return; } // touche Entrée avant la dernière étape
    if (!check(3) || $('#botcheck').checked) return;
    const d = data(), sys = d.systemes.join(', ');
    const ta = $('[name=prestation]:checked').dataset.ta;
    // Champs pensés pour l'ERP : origine « Site web », type d'affaire TN / CM / D.
    const payload = {
      access_key: cfg.WEB3FORMS_KEY, subject: `[Site web] Demande de devis · ${d.prestation} · ${sys}`,
      from_name: 'Site INOVA Sécurité', replyto: d.email, origine: 'Site web', type_affaire: ta,
      systemes: sys, prestation: d.prestation, niveau_contrat: d.niveau_contrat || '', type_site: d.type_site || '',
      code_postal: d.code_postal || '', surface: d.surface || '', delai: d.delai || '', message: d.message || '',
      nom: d.nom, societe: d.societe || '', email: d.email, telephone: d.telephone, consentement: 'oui'
    };
    send.disabled = true; send.textContent = 'Envoi…';
    const preview = !cfg.WEB3FORMS_KEY;
    if (!preview) {
      try {
        const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        const j = await r.json();
        if (!j.success) throw new Error(j.message || 'Envoi refusé');
      } catch (x) {
        send.disabled = false; send.textContent = 'Envoyer ma demande';
        msg.textContent = `L'envoi n'a pas abouti. Réessayez, ou écrivez-nous à ${cfg.DESTINATAIRE || 'contact@inova-securite.fr'}.`;
        msg.hidden = false; return;
      }
    }
    const rows = [['Systèmes', sys], ['Prestation', d.prestation + (d.niveau_contrat ? ' · ' + d.niveau_contrat : '')], ['Site', [d.type_site, d.code_postal, d.surface].filter(Boolean).join(' · ')], ['Délai', d.delai], ['Contact', [d.nom, d.societe, d.email, d.telephone].filter(Boolean).join(' · ')]];
    $('#recap').innerHTML = rows.filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    sets.forEach(s => s.hidden = true);
    $('#navf').hidden = true; $('.bar', f).hidden = true; msg.hidden = true;
    if (preview) $('#done-t').textContent = 'Aperçu : votre demande n\'a pas été envoyée.';
    $('#done').hidden = false; $('#prev-note').hidden = !preview; $('#done-t').focus({ preventScroll: true }); $('#devis').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    steps.forEach(l => { l.classList.remove('on'); l.classList.add('ok'); });
    try { localStorage.removeItem(DRAFT); } catch (x) {}
  });
}

/* depuis une page métier : retenir le métier pour le devis */
$$('[data-pick]').forEach(a => a.addEventListener('click', () => {
  store.set('inova-pick', a.dataset.pick);
  if (f) { const c = $('#s-' + a.dataset.pick); if (c) c.checked = true; }
}));

$$('.yr').forEach(y => y.textContent = new Date().getFullYear());
}

/* Défilements immersifs (GSAP + ScrollTrigger, licence gratuite) */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)', () => {
    const sec = document.getElementById('parcours'); if (!sec) return;
    const track = sec.querySelector('.ptrack'), vp = sec.querySelector('.pviewport'), bar = sec.querySelector('.pbar i');
    sec.classList.add('js-pin');
    const dist = () => Math.max(0, track.scrollWidth - vp.clientWidth + parseFloat(getComputedStyle(vp).paddingLeft) * 2);
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1 } });
    tl.to(track, { x: () => -dist(), ease: 'none' }, 0).to(bar, { scaleX: 1, ease: 'none' }, 0);
    return () => { sec.classList.remove('js-pin'); };
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();

/* Carrousels tactiles : points de position */
(function () {
  const mq = matchMedia('(max-width: 900px)');
  [['#metiers .mg', '.mc'], ['#parcours .pviewport', '.pstep']].forEach(([sel, it]) => {
    const box = document.querySelector(sel); if (!box) return;
    const items = [...box.querySelectorAll(it)]; if (items.length < 2) return;
    const dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = items.map(() => '<i></i>').join('');
    box.after(dots);
    const ds = [...dots.children];
    const upd = () => {
      const scrollable = box.scrollWidth > box.clientWidth + 4;
      dots.style.display = scrollable ? '' : 'none'; if (!scrollable) return;
      const x = box.getBoundingClientRect().left + box.clientWidth * .35; let k = 0;
      items.forEach((el, n) => { if (el.getBoundingClientRect().left <= x) k = n; });
      ds.forEach((d, n) => d.classList.toggle('on', n === k));
    };
    box.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    addEventListener('resize', upd); mq.addEventListener && mq.addEventListener('change', upd); upd();
  });
})();
