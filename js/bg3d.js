// Interactive 3D background: a glowing "Superior core", a target ring and four skill orbs
// whose size/glow grows as each skill approaches its Superior target. Fails silently without WebGL.
let api = { setProgress() {}, pulse() {}, setTheme() {} };

export async function initBackground(canvas) {
  let THREE;
  try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); }
  catch { return api; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return api; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xf6f7fb, 0.035);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera.position.set(0, 0, 14);

  scene.add(new THREE.AmbientLight(0x6670aa, 0.6));
  const l1 = new THREE.PointLight(0x7c5cff, 60, 40); l1.position.set(6, 5, 6); scene.add(l1);
  const l2 = new THREE.PointLight(0x22d3ee, 60, 40); l2.position.set(-6, -4, 5); scene.add(l2);

  const group = new THREE.Group(); group.position.x = 4.2; scene.add(group);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 1),
    new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x312e81, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.35, flatShading: true }));
  group.add(core);
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), new THREE.MeshBasicMaterial({ color: 0x0d9488, wireframe: true, transparent: true, opacity: 0.3 }));
  group.add(wire);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.03, 8, 160), new THREE.MeshBasicMaterial({ color: 0x4f46e5, transparent: true, opacity: 0.4 }));
  ring.rotation.x = Math.PI / 2.4; group.add(ring);

  const COLORS = { L: 0x0284c7, R: 0x65a30d, W: 0xc026d3, S: 0x7c3aed };
  const orbs = {};
  Object.entries(COLORS).forEach(([k, c], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8, roughness: 0.3 }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 24), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.18 }));
    m.add(halo);
    m.userData = { a: i * Math.PI / 2, r: 4.2, speed: 0.25 + i * 0.04, target: 1, cur: 0.6, halo };
    group.add(m); orbs[k] = m;
  });

  const N = 1600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = (Math.random() - 0.5) * 50; pos[i * 3 + 2] = (Math.random() - 0.5) * 60 - 10; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.08, color: 0x4f46e5, transparent: true, opacity: 0.35 });
  const stars = new THREE.Points(g, starMat);
  scene.add(stars);

  let mx = 0, my = 0, pulse = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    group.position.x = innerWidth < 900 ? 0 : 4.2; group.position.y = innerWidth < 900 ? -3.5 : 0;
  };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (document.body.classList.contains('exam') || document.hidden) return;
    const t = clock.getElapsedTime(), dt = Math.min(0.05, clock.getDelta() || 0.016);
    core.rotation.y = t * 0.25; core.rotation.x = Math.sin(t * 0.3) * 0.3;
    wire.rotation.y = -t * 0.15; wire.rotation.z = t * 0.1;
    pulse *= 0.96;
    const s = 1 + Math.sin(t * 2) * 0.03 + pulse * 0.3; core.scale.setScalar(s);
    for (const o of Object.values(orbs)) {
      const u = o.userData; u.a += u.speed * 0.016; u.cur += (u.target - u.cur) * 0.03;
      const rr = u.r - (u.cur) * 0.0;
      o.position.set(Math.cos(u.a) * rr, Math.sin(u.a * 1.3) * 0.8, Math.sin(u.a) * rr);
      o.position.applyAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2.4 - Math.PI / 2);
      o.scale.setScalar(0.6 + u.cur * 0.9);
      u.halo.material.opacity = 0.08 + Math.max(0, u.cur - 0.7) * 0.6 + Math.sin(t * 3 + u.a) * 0.03;
    }
    ring.material.opacity = 0.25 + Math.sin(t * 1.5) * 0.12;
    stars.rotation.y = t * 0.01;
    camera.position.x += (mx * 3 - camera.position.x) * 0.04;
    camera.position.y += (-my * 2 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  })();

  const applyTheme = () => {
    const dark = document.body.classList.contains('dark');
    scene.fog.color.set(dark ? 0x0f1222 : 0xf6f7fb);
    starMat.color.set(dark ? 0xc7d2fe : 0x4f46e5); starMat.opacity = dark ? 0.7 : 0.35;
    ring.material.color.set(dark ? 0xffffff : 0x4f46e5);
  };
  applyTheme();
  api = {
    setTheme: applyTheme,
    setProgress(p) { for (const k in orbs) orbs[k].userData.target = Math.max(0.3, Math.min(1.2, p[k] ?? 0.5)); },
    pulse() { pulse = 1; },
  };
  return api;
}
export const bg = () => api;
