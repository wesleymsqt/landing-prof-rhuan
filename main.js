/* =========================================================
   Prof. Rhuan Nunes · orquestração da página
   Three.js (cena) + GSAP/ScrollTrigger (timelines) + Lenis (scroll)
   ========================================================= */
import { createMathScene, FUNCTIONS } from './scene.js';

/* ---------- Configuração (troque aqui) ---------- */
const CONFIG = {
  instagram: 'https://www.instagram.com/profrhuannunes/',
  // Abre o Direct do Instagram direto na conversa
  instagramDM: 'https://ig.me/m/profrhuannunes',
  linkedin: 'https://www.linkedin.com/in/rhuannunes/',
  lattes: 'http://lattes.cnpq.br/8152582560077299',
  scholar: 'https://scholar.google.com.br/citations?user=hkxFYg4AAAAJ&hl=pt-BR',
  linktree: 'https://linktr.ee/profrhuannunes',
  // Mesmo link com cupom que está no Linktree do professor
  udemyKicad: 'https://www.udemy.com/course/kicad-simulacao-esquematicos-e-pcbs/?couponCode=CUPOM25',
  udemyArduino: 'https://www.udemy.com/course/cebsimulide/?referralCode=8232C1D1E4D3E08EE5BF',
  // Opcional: WhatsApp com DDI + DDD, só dígitos (ex.: '5588999999999').
  // Preenchido, o formulário passa a abrir o WhatsApp com a mensagem pronta.
  whatsapp: '',
  // true depois de colocar a foto em assets/fotos/rhuan.jpg
  photo: false,
};

const { gsap, ScrollTrigger, Lenis } = window;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 768px)').matches;
const lowPower = (navigator.hardwareConcurrency || 8) <= 4;

const cleanups = [];
const on = (target, type, fn, opts) => {
  target.addEventListener(type, fn, opts);
  cleanups.push(() => target.removeEventListener(type, fn, opts));
};

/* ---------- Links externos ---------- */
const external = (a, href) => { a.href = href; a.target = '_blank'; a.rel = 'noopener'; };
document.querySelectorAll('[data-link]').forEach((a) => {
  const href = CONFIG[a.dataset.link];
  if (href) external(a, href);
});

/* ---------- Foto (opcional) por cima do monograma ---------- */
if (CONFIG.photo) {
  document.querySelectorAll('[data-photo]').forEach((box) => {
    const img = new Image();
    img.decoding = 'async';
    img.loading = 'lazy';
    img.alt = box.dataset.alt || '';
    img.onload = () => box.querySelector('.portrait__art')?.remove();
    img.onerror = () => img.remove();
    img.src = box.dataset.photo;
    box.prepend(img);
  });
}

/* ---------- Cena 3D ---------- */
let scene3d = null;
const canvas = document.getElementById('scene');
try {
  scene3d = createMathScene(canvas, { isMobile, lowPower, reducedMotion });
} catch (err) {
  console.warn('WebGL indisponível, usando as fórmulas estáticas.', err);
  document.body.classList.add('no-webgl');
  canvas.remove();
}

/* ---------- Lenis + ScrollTrigger (um único loop: ticker do GSAP) ---------- */
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
}

const hero = document.getElementById('hero');
let heroVisible = true;
let pageVisible = !document.hidden;
let needsRender = true;

// Legenda: mostra a equação da superfície que está na tela
const eqCard = document.querySelector('.eq-card');
const eqText = eqCard.querySelector('[data-eq]');
const eqName = eqCard.querySelector('[data-eq-name]');
const eqDots = [...eqCard.querySelectorAll('.eq-card__dots i')];
let shownEq = 0;
const updateCaption = () => {
  if (!scene3d) return;
  const i = scene3d.currentIndex();
  if (i === shownEq) return;
  shownEq = i;
  eqText.textContent = FUNCTIONS[i].eq;
  eqName.textContent = FUNCTIONS[i].name;
  eqDots.forEach((d, k) => d.classList.toggle('is-on', k === i));
  eqCard.classList.remove('is-swap');
  void eqCard.offsetWidth; // reinicia a animação
  eqCard.classList.add('is-swap');
};

const tick = (time, deltaTime) => {
  lenis?.raf(time * 1000);
  if (!scene3d || !heroVisible || !pageVisible) return;
  if (reducedMotion && !needsRender) return; // render sob demanda
  scene3d.render(Math.min(deltaTime / 1000, 0.05));
  updateCaption();
  needsRender = false;
};
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);
cleanups.push(() => gsap.ticker.remove(tick));

on(document, 'visibilitychange', () => { pageVisible = !document.hidden; });

const heroObserver = new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }, { threshold: 0 });
heroObserver.observe(hero);
cleanups.push(() => heroObserver.disconnect());

let resizeRaf;
on(window, 'resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    scene3d?.resize();
    needsRender = true;
  });
});

// A placa inclina com o cursor; clique ou toque no hero manda um pulso pelas trilhas
if (!reducedMotion) {
  const onPointer = (e) => {
    if (!heroVisible) return;
    scene3d?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };
  on(window, 'pointermove', onPointer, { passive: true });
  on(hero, 'pointerdown', (e) => {
    onPointer(e);
    if (!e.target.closest('a, button')) { scene3d?.next(); needsRender = true; }
  }, { passive: true });
  on(document.documentElement, 'pointerleave', () => scene3d?.setPointer(0, 0));
}

/* ---------- Header e botão flutuante ---------- */
const header = document.querySelector('.site-header');
const dmFloat = document.querySelector('.dm-float');
const contato = document.getElementById('contato');
const onScrollHeader = () => {
  header.classList.toggle('is-scrolled', window.scrollY > 40);
  const r = contato.getBoundingClientRect();
  dmFloat.classList.toggle('is-hidden', window.scrollY < window.innerHeight * 0.6 || (r.top < window.innerHeight && r.bottom > 0));
};
on(window, 'scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---------- Âncoras com Lenis (e assunto pré-selecionado no formulário) ---------- */
const form = document.getElementById('contact-form');
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  on(a, 'click', (e) => {
    if (a.target === '_blank') return; // já virou link externo
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (a.dataset.topic) {
      const radio = form.querySelector(`input[name="assunto"][value="${a.dataset.topic}"]`);
      if (radio) radio.checked = true;
    }
    if (lenis) lenis.scrollTo(el, { offset: id === '#topo' ? 0 : -40 });
    else el.scrollIntoView();
    if (id !== '#topo') history.replaceState(null, '', id);
  });
});

/* ---------- Brilho que segue o cursor nos cards da RN Projects ---------- */
document.querySelectorAll('.sv').forEach((card) => {
  on(card, 'pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }, { passive: true });
});

/* ---------- Filtro de publicações ---------- */
const chips = [...document.querySelectorAll('.filters .chip')];
const pubs = [...document.querySelectorAll('.pub')];
chips.forEach((chip) => {
  on(chip, 'click', () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => {
      const active = c === chip;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-pressed', String(active));
    });
    const shown = pubs.filter((p) => f === 'all' || p.dataset.kind === f);
    pubs.forEach((p) => { p.hidden = !shown.includes(p); });
    if (!reducedMotion) {
      gsap.fromTo(shown, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04, overwrite: true });
    }
    ScrollTrigger.refresh();
  });
});

/* ---------- Caminho do curso ---------- */
const pathLive = document.querySelector('.path__live');
const steps = [...document.querySelectorAll('.step')];
const pathLen = pathLive.getTotalLength();
pathLive.style.strokeDasharray = `${pathLen} ${pathLen}`;
pathLive.style.strokeDashoffset = reducedMotion ? 0 : pathLen;

/* ---------- Animações ---------- */
if (reducedMotion) {
  steps.forEach((s) => s.classList.add('is-on'));
} else {
  // Intro: a superfície sobe do plano e as fórmulas aparecem
  if (scene3d) {
    scene3d.rig.intro = 1;
    gsap.to(scene3d.rig, { intro: 0, duration: 2.2, ease: 'power3.out', delay: 0.15 });
  }
  gsap.from('.hero__content > *', { y: 36, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, delay: 0.2 });
  gsap.from('.hero__perks li, .eq-card', { y: 20, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.9 });

  // Scroll do hero: a superfície passa pelas 4 funções enquanto o hero fica fixo
  ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => scene3d?.setScroll(self.progress),
  });
  gsap.to('.hero__inner', {
    yPercent: -16, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: hero, start: '2% top', end: '30% top', scrub: true },
  });

  // Revelação em lote
  gsap.set('[data-reveal]', { opacity: 0, y: 34 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });

  // Cards entram em cascata
  const cascade = (sel, trigger) => gsap.from(sel, {
    y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, clearProps: 'transform,opacity',
    scrollTrigger: { trigger, start: 'top 85%', once: true },
  });
  cascade('.sv', '.sv-grid');
  cascade('.pub', '.pub-list');

  // Linha laranja correndo pelas etapas
  gsap.to(pathLive, {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: {
      trigger: '.path__track', start: 'top 80%', end: 'bottom 55%', scrub: true,
      onUpdate: (self) => {
        steps.forEach((s, i) => s.classList.toggle('is-on', self.progress >= i / steps.length + 0.02 || (i === 0 && self.progress > 0.01)));
      },
    },
  });

  // Contadores
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const o = { v: 0 };
    gsap.to(o, {
      v: end, duration: 1.4, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(o.v); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  // Parallax leve nas capas dos cursos e no retrato
  gsap.utils.toArray('.portrait__art svg, .method__formulas span').forEach((art) => {
    gsap.fromTo(art, { yPercent: 6 }, {
      yPercent: -6, ease: 'none',
      scrollTrigger: { trigger: art.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

/* ---------- Formulário → Instagram (ou WhatsApp, se configurado) ---------- */
const hasWhats = /^\d{12,13}$/.test(CONFIG.whatsapp);
on(form, 'submit', (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const nome = String(fd.get('nome') || '').trim();
  const input = form.elements.nome;
  const note = form.querySelector('.form-note');
  const valid = nome.length > 1;
  input.setAttribute('aria-invalid', String(!valid));
  if (!valid) {
    input.focus();
    note.textContent = 'Informe seu nome para continuar.';
    return;
  }
  const lines = [`Olá, professor! Meu nome é ${nome}.`, `Preciso de: ${fd.get('assunto')}`, `Nível: ${fd.get('nivel')}`];
  const msg = String(fd.get('mensagem') || '').trim();
  if (msg) lines.push(msg);
  const text = lines.join('\n');

  if (hasWhats) {
    window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    note.textContent = 'Abrimos o WhatsApp em uma nova aba. É só enviar.';
    return;
  }
  // O Direct não aceita texto pronto: copiamos a mensagem para o visitante colar
  const copied = navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('sem clipboard'));
  window.open(CONFIG.instagramDM, '_blank', 'noopener');
  copied
    .then(() => { note.textContent = 'Mensagem copiada! No Direct, é só colar e enviar.'; })
    .catch(() => { note.textContent = 'Abrimos o Direct. Conte lá o assunto e o que você precisa.'; });
});

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Limpeza ao sair da página ---------- */
function destroy() {
  ScrollTrigger.getAll().forEach((t) => t.kill());
  gsap.killTweensOf('*');
  lenis?.destroy();
  cleanups.forEach((fn) => fn());
  scene3d?.dispose();
  scene3d = null;
}
on(window, 'pagehide', (e) => { if (!e.persisted) destroy(); });

// Exposto para depuração no console
window.__rhuan = { destroy };
