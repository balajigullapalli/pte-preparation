// Small interaction helpers: button ripple, segmented controls with a sliding thumb, range sliders with filled track.
export function initUI() {
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn'); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
    const s = document.createElement('span'); s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.appendChild(s); setTimeout(() => s.remove(), 600);
  });
}

// <div class="seg" data-seg> <button data-v="a" class="on">A</button> … </div>
export function segmented(el, onChange) {
  if (!el) return;
  let thumb = el.querySelector('.thumb');
  if (!thumb) { thumb = document.createElement('span'); thumb.className = 'thumb'; el.prepend(thumb); }
  const move = (btn, animate = true) => {
    if (!btn) return;
    thumb.style.transition = animate ? '' : 'none';
    thumb.style.width = btn.offsetWidth + 'px';
    thumb.style.transform = `translateX(${btn.offsetLeft}px)`;
  };
  const buttons = [...el.querySelectorAll('button')];
  buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(x => x.classList.toggle('on', x === b));
    move(b); onChange?.(b.dataset.v);
  }));
  requestAnimationFrame(() => move(el.querySelector('button.on') || buttons[0], false));
  addEventListener('resize', () => move(el.querySelector('button.on'), false));
}

// Keeps the filled part of every .slider range track in sync with its value.
export function sliders(root = document) {
  root.querySelectorAll('.slider input[type=range]').forEach(inp => {
    const out = inp.parentElement.querySelector('output');
    const sync = () => {
      const p = (inp.value - inp.min) / (inp.max - inp.min) * 100;
      inp.style.setProperty('--p', p + '%');
      if (out) out.textContent = inp.value;
    };
    inp.addEventListener('input', sync); sync();
  });
}

// Minimal line icons (stroke = currentColor).
const P = {
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1"/><path d="M12 18v4"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',
  head: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24">${P[n] || ''}</svg>`;

// ---------- cinematic interactions ----------
const finePointer = matchMedia('(pointer: fine)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 3D tilt + moving glare on cards (used on action cards and anything with .tilt)
function tilt(root) {
  if (!finePointer || reduce) return;
  root.querySelectorAll('.card.action, .tilt').forEach(el => {
    if (el.dataset.tilt) return; el.dataset.tilt = 1;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 9}deg) translateY(-3px)`;
      el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

// Primary buttons lean towards the cursor
function magnetic(root) {
  if (!finePointer || reduce) return;
  root.querySelectorAll('.btn.big, .btn.mag').forEach(b => {
    if (b.dataset.mag) return; b.dataset.mag = 1;
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

// Scroll-reveal: fade, rise and un-blur as sections enter the viewport
let io;
function reveal(root) {
  if (reduce || !('IntersectionObserver' in window)) return;
  io ??= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  root.querySelectorAll(':scope > .card, :scope > .grid > .card, :scope > .grid > a.card, :scope > h2, :scope > .roadmap, :scope > .sec-head, :scope > section:not(.cine)').forEach((el, i) => {
    if (el.classList.contains('rv')) return;
    el.classList.add('rv'); el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el);
  });
}

// Animate numbers marked data-count from 0
function countUp(root) {
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, suffix = el.dataset.suffix || ''; const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 1200), v = Math.round(to * (1 - Math.pow(1 - p, 3))); el.textContent = v + suffix; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

export function enhance(root = document.getElementById('app')) { tilt(root); magnetic(root); reveal(root); countUp(root); }
