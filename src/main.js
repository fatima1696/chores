import { buildWordLockedTimeline, renderTimelineScene } from './scenes.js';
import { drawMinimalistCaptions } from './captions.js';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'es' ? 'es' : 'en';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let captionsData = null;
let duration = 84.0;
let timeline = [];

async function init() {
  try {
    const res = await fetch(`./captions_${lang}.json`);
    if (res.ok) {
      captionsData = await res.json();
      if (captionsData.duration && Number.isFinite(captionsData.duration)) {
        duration = captionsData.duration;
      }
    }
  } catch (_) {}

  timeline = buildWordLockedTimeline(captionsData, duration, lang);

  window.setTime = (t) => {
    ctx.clearRect(0, 0, 1080, 1920);
    renderTimelineScene(ctx, t, duration, lang, timeline);
    drawMinimalistCaptions(ctx, captionsData, t, lang);
  };

  window.setTime(0);
  window.__READY__ = true;
}

init().catch((err) => console.error('[main] Init error:', err));
