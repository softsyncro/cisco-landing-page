(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gs = window.gsap, ST = window.ScrollTrigger;

  // idade da empresa sempre atualizada
  const anos = $('[data-conta="37"]');
  if (anos) anos.dataset.conta = anos.textContent = new Date().getFullYear() - 1989;

  $$('.fx').forEach(f => { f.innerHTML += '<i></i>' + f.innerHTML; });

  // rolagem suave
  let lenis = null;
  if (window.Lenis && !calmo) {
    lenis = new Lenis({ lerp: 0.1 });
    if (gs && ST) {
      lenis.on('scroll', ST.update);
      gs.ticker.add(t => lenis.raf(t * 1000));
      gs.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const irPara = (y) => lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: calmo ? 'auto' : 'smooth' });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const alvo = document.getElementById(a.getAttribute('href').slice(1));
    if (!alvo) return;
    e.preventDefault();
    irPara(alvo.getBoundingClientRect().top + scrollY);
  }));

  // cabeçalho: só esconde ou mostra depois de um deslocamento claro, para não piscar
  const topo = $('.topo');
  let ref = scrollY;
  const cabecalho = () => {
    const y = scrollY;
    topo.classList.toggle('solido', y > innerHeight * 0.7);
    if (y < innerHeight) { topo.classList.remove('some'); ref = y; }
    else if (y - ref > 24) { topo.classList.add('some'); ref = y; }
    else if (ref - y > 24) { topo.classList.remove('some'); ref = y; }
    else if (topo.classList.contains('some')) ref = Math.max(ref, y);
    else ref = Math.min(ref, y);
  };
  addEventListener('scroll', cabecalho, { passive: true });
  cabecalho();

  // carrossel de produtos
  const sec = $('.produtos'), janela = $('.janela'), trilho = $('.trilho'), itens = $$('.trilho li');
  const atual = $('#atual'), ant = $('#ant'), prox = $('#prox');
  let idx = -1, fixo = null, posicao = null;
  const marca = i => {
    i = Math.max(0, Math.min(itens.length - 1, i));
    if (i === idx) return;
    idx = i;
    itens.forEach((li, n) => li.classList.toggle('on', n === i));
    atual.textContent = String(i + 1).padStart(2, '0');
    ant.disabled = i === 0;
    prox.disabled = i === itens.length - 1;
  };
  marca(0);
  const passo = () => itens[1].offsetLeft - itens[0].offsetLeft;
  const vai = i => {
    i = Math.max(0, Math.min(itens.length - 1, i));
    if (fixo) irPara(fixo.start + (fixo.end - fixo.start) * posicao(i));
    else janela.scrollTo({ left: i * passo(), behavior: 'smooth' });
  };
  ant.onclick = () => vai(idx - 1);
  prox.onclick = () => vai(idx + 1);
  janela.addEventListener('scroll', () => { if (!fixo) marca(Math.round(janela.scrollLeft / passo())); }, { passive: true });
  // teclado: ao focar um botão dentro de um slide, leva até ele
  itens.forEach((li, i) => li.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { janela.scrollLeft = fixo ? 0 : janela.scrollLeft; vai(i); } }));

  if (!gs || !ST || calmo) return;
  gs.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });
  // com a rolagem suave do mouse, um segundo amortecimento só faz as peças "boiarem"
  const liso = lenis && matchMedia('(pointer: fine)').matches ? true : 0.3;

  // abertura
  gs.from('.hero .linha>span', { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.12, delay: 0.15 });
  gs.from('.hero-base', { opacity: 0, y: 24, duration: 1, delay: 0.7, ease: 'power3.out', clearProps: 'all' });
  gs.to('.hero-txt', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '35% top', end: 'bottom top', scrub: liso } });

  // textos que acendem palavra por palavra
  $$('.acende').forEach(el => {
    const quebra = no => [...no.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(p => {
          if (!p.trim()) return f.append(p);
          const s = document.createElement('span'); s.className = 'w'; s.textContent = p; f.append(s);
        });
        c.replaceWith(f);
      } else quebra(c);
    });
    quebra(el);
    gs.to($$('.w', el), { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true } });
  });

  // números
  $$('[data-conta]').forEach(el => {
    const fim = +el.dataset.conta, o = { v: fim > 1000 ? fim - 60 : 0 };
    el.textContent = Math.round(o.v);
    gs.to(o, { v: fim, duration: 1.8, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v), scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  // órbitas
  $$('.orbita').forEach((o, i) => gs.fromTo(o, { rotate: -70 - i * 30 }, { rotate: 150 + i * 40, ease: 'none', scrollTrigger: { trigger: o.parentElement, start: 'top bottom', end: 'bottom top', scrub: liso } }));

  // faixas de categorias: deslocamento curto e amortecido, para um movimento discreto
  const curso = () => Math.min(140, innerWidth * 0.16);
  $$('.fx').forEach(f => {
    const d = +f.dataset.dir;
    gs.fromTo(f, { x: () => d < 0 ? 0 : -260 - curso() }, { x: () => d < 0 ? -curso() : -260, ease: 'none', scrollTrigger: { trigger: '.faixas', start: 'top bottom', end: 'bottom top', scrub: 1.4, invalidateOnRefresh: true } });
  });

  const mm = gs.matchMedia();
  // produtos: a seção trava e a rolagem passa os slides, com uma pausa em cada um
  const pausa = 0.6, ciclo = 1 + pausa;
  mm.add('(min-width: 861px) and (min-height: 600px)', () => {
    const n = itens.length, total = (n - 1) * ciclo + pausa;
    const medir = () => { sec.style.height = innerHeight + passo() * (n - 1) + 'px'; };
    sec.classList.add('trava'); medir();
    ST.addEventListener('refreshInit', medir);
    const tl = gs.timeline({
      onUpdate: () => marca(Math.round((tl.time() - pausa / 2) / ciclo)),
      scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: liso, invalidateOnRefresh: true }
    });
    for (let i = 1; i < n; i++) tl.to(trilho, { x: () => -passo() * i, duration: 1, ease: 'sine.inOut' }, (i - 1) * ciclo + pausa);
    tl.to({}, { duration: pausa }, (n - 1) * ciclo);
    fixo = tl.scrollTrigger;
    posicao = i => (i * ciclo + pausa / 2) / total;
    return () => { fixo = null; ST.removeEventListener('refreshInit', medir); sec.classList.remove('trava'); sec.style.height = ''; };
  });

  // história: um marco por vez
  mm.add('(min-height: 560px)', () => {
    const h = $('.historia'), marcos = $$('.marcos li');
    h.classList.add('fixado');
    const poe = i => marcos.forEach((m, n) => { m.classList.toggle('on', n === i); m.classList.toggle('passou', n < i); });
    poe(0);
    const tl = gs.timeline({ scrollTrigger: { trigger: h, start: 'top top', end: 'bottom bottom', scrub: liso, onUpdate: s => poe(Math.min(marcos.length - 1, Math.floor(s.progress * marcos.length))) } });
    tl.to('.gira', { rotate: 320, svgOrigin: '300 300', ease: 'none' }, 0).to('.hx', { rotate: i => 30 + i * 22, svgOrigin: '300 300', ease: 'none' }, 0).to('.regua i', { scaleX: 1, ease: 'none' }, 0);
    return () => h.classList.remove('fixado');
  });

  // showroom: colunas em velocidades diferentes
  $$('.colunas figure').forEach(f => {
    gs.fromTo(f, { y: () => innerHeight * +f.dataset.vel }, { y: () => -innerHeight * +f.dataset.vel, ease: 'none', scrollTrigger: { trigger: '.colunas', start: 'top bottom', end: 'bottom top', scrub: liso, invalidateOnRefresh: true } });
    gs.fromTo($('.rev', f), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.colunas', start: 'top 75%', once: true } });
    gs.fromTo($('img', f), { scale: 1.3 }, { scale: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: '.colunas', start: 'top 75%', once: true } });
  });

  // imagens que abrem até a tela inteira
  [['.moldura', '.janelao', '14% 12% 14% 12%'], ['.time img', '.time', '4% 8% 4% 8%']].forEach(([alvo, gatilho, borda]) =>
    gs.fromTo(alvo, { clipPath: `inset(${borda} round 40px)` }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: gatilho, start: 'top 85%', end: 'top 10%', scrub: liso } }));
  gs.fromTo('.moldura img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.janelao', start: 'top bottom', end: 'bottom top', scrub: liso } });

  // valores: o nome CISCO vai sendo preenchido de baixo para cima, letra por letra
  const letra = (li, tl, t) => tl
    .fromTo($('.cheia', li), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', duration: 1 }, t)
    .fromTo($('div', li), { '--p': 0 }, { '--p': 1, ease: 'none', duration: 1 }, t)
    .fromTo([$('h3', li), $('p', li)], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.15 }, t + 0.35);
  mm.add('(min-width: 861px)', () => {
    const tl = gs.timeline({ scrollTrigger: { trigger: '.cisco', start: 'top 85%', end: 'bottom 72%', scrub: liso } });
    $$('.cisco li').forEach((li, i) => letra(li, tl, i * 0.75));
  });
  mm.add('(max-width: 860px)', () => {
    $$('.cisco li').forEach(li => letra(li, gs.timeline({ scrollTrigger: { trigger: li, start: 'top 90%', end: 'top 55%', scrub: liso } }), 0));
  });

  gs.from('.contato .linha>span', { yPercent: 110, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.contato h2', start: 'top 85%', once: true } });
  ST.refresh();
  addEventListener('load', () => ST.refresh());
})();
