// Hash router + boot.
import * as V from './views.js';
import { initBackground } from './bg3d.js';
import { TASKS } from './tasks.js';

initBackground(document.getElementById('bg3d'));

function route() {
  if (window.__exam) { window.__exam.abort(); window.__exam = null; }
  document.body.classList.remove('navopen', 'exam');
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [page, a, b, c] = parts;
  document.querySelectorAll('.links a').forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#/' + (page || '')));
  document.body.classList.toggle('dim', !!page);
  window.scrollTo(0, 0);
  try {
    switch (page) {
      case undefined: return V.home();
      case 'mock': return a === 'start' ? V.startMock(Math.max(1, +b || 1), c === 'quick' ? 'quick' : 'full') : V.mocks();
      case 'practice': return V.practice();
      case 'go': return TASKS[a] ? V.startPractice(a, Math.min(20, Math.max(1, +b || 3))) : V.practice();
      case 'skill': return ['L', 'R', 'W', 'S'].includes(a) ? V.startSkill(a) : V.mocks();
      case 'drill': return V.drill();
      case 'results': return V.results(a);
      case 'plan': return V.plan();
      case 'tricks': return V.tricks(a);
      case 'trainers': return V.trainers(a);
      case 'history': return V.history();
      case 'calculator': return V.calculator();
      default: return V.home();
    }
  } catch (e) {
    console.error(e);
    document.getElementById('app').innerHTML = `<div class="card">Something went wrong: ${e.message}. <a href="#/">Home</a></div>`;
  }
}
addEventListener('hashchange', route);
route();
