// Calm 3D background for the home page: a slowly breathing contour field (like water or terrain)
// drawn in thin ink lines. It follows the mouse; pulse() sends a gentle ripple. Fails silently without WebGL.
let api = { setProgress() {}, pulse() {}, setTheme() {} };

export async function initBackground(canvas) {
  let THREE;
  try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); }
  catch { return api; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return api; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 9, 22);

  const COLS = 120, ROWS = 46, W = 70, D = 40;
  const lines = [];
  const mat = new THREE.LineBasicMaterial({ color: 0x1f1e1b, transparent: true, opacity: 0.16 });
  const group = new THREE.Group(); scene.add(group);
  for (let r = 0; r < ROWS; r++) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(COLS * 3);
    for (let c = 0; c < COLS; c++) { pos[c * 3] = (c / (COLS - 1) - 0.5) * W; pos[c * 3 + 2] = (r / (ROWS - 1) - 0.5) * D; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const l = new THREE.Line(g, mat); group.add(l); lines.push(l);
  }
  group.rotation.x = -0.12;

  let mx = 0, my = 0, ripple = 0, rippleT = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  const resize = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  new ResizeObserver(resize).observe(canvas);

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (document.body.classList.contains('exam') || !canvas.closest('.cine') || document.hidden) return;
    const t = clock.getElapsedTime();
    ripple *= 0.985;
    for (const l of lines) {
      const p = l.geometry.attributes.position.array;
      for (let c = 0; c < COLS; c++) {
        const x = p[c * 3], z = p[c * 3 + 2];
        const d = Math.hypot(x - mx * 30, z + my * 18);
        p[c * 3 + 1] = Math.sin(x * 0.16 + t * 0.5) * 0.7 + Math.cos(z * 0.22 + t * 0.35) * 0.6
          + Math.sin(d * 0.5 - t * 2.2) * Math.exp(-d * 0.08) * 0.9
          + Math.sin(d * 0.35 - (t - rippleT) * 6) * ripple * Math.exp(-d * 0.04) * 2;
      }
      l.geometry.attributes.position.needsUpdate = true;
    }
    camera.position.x += (mx * 4 - camera.position.x) * 0.03;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  })();

  const applyTheme = () => {
    const onHero = !!canvas.closest('.cine');
    const dark = onHero || document.body.classList.contains('dark');
    mat.color.set(dark ? 0xf4f2ec : 0x1f1e1b); mat.opacity = onHero ? 0.22 : dark ? 0.12 : 0.16;
  };
  applyTheme();
  api = { setTheme: applyTheme, setProgress() {}, pulse() { ripple = 1; rippleT = clock.getElapsedTime(); } };
  return api;
}
export const bg = () => api;
