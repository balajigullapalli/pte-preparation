// Hash router + boot.
import * as V from './views.js';
import { initBackground, bg } from './bg3d.js';
import { TASKS } from './tasks.js';
import { initUI, enhance } from './ui.js';

initUI();

// Theme (light by default, remembered per device)
const themeBtn = document.getElementById('theme');
const setTheme = dark => {
  document.body.classList.toggle('dark', dark);
  themeBtn.setAttribute('aria-checked', String(dark));
  try { localStorage.setItem('pte-theme', dark ? 'dark' : 'light'); } catch {}
  bg().setTheme?.();
};
setTheme((() => { try { return localStorage.getItem('pte-theme') === 'dark'; } catch { return false; } })());
themeBtn.onclick = () => setTheme(!document.body.classList.contains('dark'));
initBackground(document.getElementById('bg3d')).then(() => bg().setTheme?.());

function route() {
  const cv = document.getElementById('bg3d'); if (cv.parentElement !== document.body) document.body.prepend(cv);
  if (window.__exam) { window.__exam.abort(); window.__exam = null; }
  document.body.classList.remove('navopen', 'exam');
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [page, a, b, c] = parts;
  const navKey = { drill: 'coach', history: 'progress', calculator: 'progress', results: 'progress', go: 'practice', skill: 'mock' }[page] || page || '';
  document.querySelectorAll('.links a').forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#/' + navKey));
  document.body.classList.toggle('dim', !!page);
  window.scrollTo(0, 0);
  try {
    switch (page) {
      case undefined: return V.home();
      case 'mock': return a === 'start' ? V.startMock(Math.max(1, +b || 1), c === 'quick' ? 'quick' : 'full') : V.mocks();
      case 'practice': return V.practice();
      case 'go': return TASKS[a] ? V.startPractice(a, Math.min(20, Math.max(1, +b || 3))) : V.practice();
      case 'skill': if (!['L', 'R', 'W', 'S'].includes(a)) return V.mocks();
        return b === 'all' ? V.startSkill(a) : TASKS[b] ? V.startSkillTask(a, b) : V.skillPage(a);
      case 'coach': case 'drill': return V.coach();
      case 'results': return V.results(a);
      case 'plan': return V.plan();
      case 'tricks': return V.tricks(a);
      case 'trainers': return V.trainers(a || 'spelling', b);
      case 'progress': case 'history': case 'calculator': return V.progress();
      default: return V.home();
    }
  } catch (e) {
    console.error(e);
    document.getElementById('app').innerHTML = `<div class="card">Something went wrong: ${e.message}. <a href="#/">Home</a></div>`;
  }
}
function go() {
  route();
  const app = document.getElementById('app');
  if (!document.body.classList.contains('exam')) { app.classList.remove('page-in'); void app.offsetWidth; app.classList.add('page-in'); enhance(app); }
  document.body.classList.toggle('home', !location.hash.replace(/^#\/?/, ''));
}
addEventListener('hashchange', go);
go();
// nav: transparent over the cinematic hero, solid after scrolling
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 40), { passive: true });
