{
  // GitHub Pages deja que el navegador guarde las páginas 10 minutos: si hay una versión más nueva, se carga
  const mia = document.documentElement.dataset.version;
  fetch(location.pathname, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(h => {
    const nueva = (h.match(/data-version="(\w+)"/) || [])[1];
    if (!nueva || nueva === mia || sessionStorage.getItem('version') === nueva) return;
    sessionStorage.setItem('version', nueva); // una sola recarga por versión
    location.reload();
  }).catch(() => {});

  // Parallax suave: solo transform, y nada si se pide menos movimiento
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const capas = [...document.querySelectorAll('[data-paralaje],[data-sube]')].map(caja => ({
    caja, img: caja.dataset.paralaje ? caja.querySelector('img') : caja,
    f: +(caja.dataset.paralaje || 0), sube: +(caja.dataset.sube || 0),
  }));
  // En los proyectos se usa la propiedad "translate" para combinarse con la animación de entrada
  const entrada = document.querySelector('.entrada');
  const fotos = [...document.querySelectorAll('.proyecto > .llena img, .proyecto .mitad img')];
  let espera = false;
  const mover = () => {
    espera = false;
    const vh = innerHeight, q = quieto.matches;
    if (entrada) {
      const s = Math.max(0, Math.min(scrollY, entrada.offsetHeight)), ficha = entrada.querySelector('.ficha');
      entrada.querySelector('figure').style.translate = q ? '' : `0 ${(s * .38).toFixed(1)}px`;
      ficha.style.opacity = q ? '' : Math.max(0, 1 - s / (entrada.offsetHeight * .4)).toFixed(2);
      ficha.style.translate = q ? '' : `0 ${(-s * .12).toFixed(1)}px`;
    }
    for (const im of fotos) {
      const r = im.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const d = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / ((vh + r.height) / 2)));
      im.style.translate = q ? '' : `0 ${(-d * r.height * .1).toFixed(1)}px`;
    }
    for (const c of capas) {
      if (quieto.matches) { c.img.style.transform = ''; continue; }
      const ref = c.sube ? c.caja.parentElement : c.caja, r = ref.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const d = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / ((vh + r.height) / 2)));
      // la imagen sobra un 14 % por arriba y por abajo: no pasar de ahí
      const y = c.sube ? d * vh * c.sube : -d * r.height * Math.min(c.f, .14);
      c.img.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    }
  };
  const pedir = () => { if (!espera) { espera = true; requestAnimationFrame(mover); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  quieto.addEventListener('change', pedir);
  mover();

  // Menú en móvil
  const menu = document.querySelector('.menu'), burger = menu.querySelector('.burger');
  const abrir = si => {
    menu.classList.toggle('abierto', si);
    burger.setAttribute('aria-expanded', si);
    document.documentElement.style.overflow = si ? 'hidden' : '';
  };
  const abierto = () => burger.getAttribute('aria-expanded') === 'true';
  burger.addEventListener('click', () => abrir(!abierto()));
  addEventListener('keydown', e => { if (e.key === 'Escape' && abierto()) { abrir(false); burger.focus(); } });
  matchMedia('(max-width:760px)').addEventListener('change', () => { if (abierto()) abrir(false); });
  addEventListener('pageshow', e => { if (e.persisted) abrir(false); });

  // Filtro del índice
  const filtro = document.querySelector('.filtro');
  if (filtro) {
    filtro.hidden = false;
    const tarjetas = [...document.querySelectorAll('.reja a')];
    filtro.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      for (const o of filtro.children) o.setAttribute('aria-pressed', o === b);
      for (const a of tarjetas) {
        a.hidden = !!b.dataset.grupo && a.dataset.grupo !== b.dataset.grupo;
        a.classList.remove('entra'); void a.offsetWidth; a.classList.add('entra');
      }
    });
  }

  // Galería: se abre al hacer clic en una foto del proyecto; el zoom está dentro
  const g = document.querySelector('.galeria');
  if (g) {
    const botones = [...document.querySelectorAll('.abrir')], fotosG = botones.map(b => b.parentElement.querySelector('img'));
    const escena = g.querySelector('.escena'), im = escena.querySelector('img'), cuenta = g.querySelector('.cuenta');
    let n = 0, x = 50, y = 50, ini = null, arrastre = false;
    const zoom = () => escena.getAttribute('aria-pressed') === 'true';
    const origen = (a, b) => { x = Math.max(0, Math.min(100, a)); y = Math.max(0, Math.min(100, b)); im.style.transformOrigin = `${x}% ${y}%`; };
    const punto = e => { const r = escena.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; };
    const ampliar = si => { escena.setAttribute('aria-pressed', si); im.style.transform = si ? 'scale(2.6)' : ''; };
    const ver = i => {
      n = (i + fotosG.length) % fotosG.length;
      ampliar(false);
      im.classList.remove('entra'); void im.offsetWidth; im.classList.add('entra');
      im.src = fotosG[n].dataset.grande; im.alt = fotosG[n].alt;
      cuenta.textContent = `${n + 1} / ${fotosG.length}`;
      for (const j of [n + 1, n - 1]) new Image().src = fotosG[(j + fotosG.length) % fotosG.length].dataset.grande;
    };
    botones.forEach((b, i) => b.addEventListener('click', () => {
      document.documentElement.style.overflow = 'hidden';
      g.showModal(); ver(i); g.querySelector('.sig').focus({ preventScroll: true });
    }));
    g.addEventListener('close', () => { document.documentElement.style.overflow = ''; ampliar(false); });
    g.querySelector('.cerrar').onclick = () => g.close();
    g.querySelector('.ant').onclick = () => ver(n - 1);
    g.querySelector('.sig').onclick = () => ver(n + 1);

    escena.addEventListener('click', e => {
      if (arrastre) { arrastre = false; return; }
      if (!zoom()) { if (e.detail) origen(...punto(e)); else origen(50, 50); }
      ampliar(!zoom());
    });
    escena.addEventListener('pointerdown', e => { arrastre = false; ini = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY, x, y]; });
    escena.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { if (zoom()) origen(...punto(e)); return; }
      if (!ini) return;
      const dx = e.clientX - ini[0], dy = e.clientY - ini[1];
      if (Math.hypot(dx, dy) > 10) arrastre = true;
      if (zoom()) origen(ini[2] - dx / escena.clientWidth * 62, ini[3] - dy / escena.clientHeight * 62);
    });
    escena.addEventListener('pointerup', e => {
      if (ini && !zoom()) {
        const dx = e.clientX - ini[0];
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - ini[1])) ver(n + (dx < 0 ? 1 : -1));
      }
      ini = null;
    });
    escena.addEventListener('pointercancel', () => { ini = null; });
    g.addEventListener('keydown', e => {
      const m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
      if (!m) return;
      e.preventDefault();
      if (zoom()) origen(x + m[0], y + m[1]); else if (m[0]) ver(n + Math.sign(m[0]));
    });
  }
}
