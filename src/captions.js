import { easeOutBack, clamp, drawRoundRect } from './math.js';
import { COPY } from './i18n.js';

export function drawMinimalistCaptions(ctx, captionsData, time, lang = 'en') {
  if (!captionsData || !Array.isArray(captionsData.phrases)) return;

  const phrases = captionsData.phrases;
  let activePhrase = null;
  for (let i = 0; i < phrases.length; i++) {
    const p = phrases[i];
    const nextP = phrases[i + 1];
    const endBound = nextP && (nextP.start - p.end < 0.65)
      ? Math.max(p.end, nextP.start - 0.06)
      : p.end + 0.16;
    if (time >= p.start - 0.04 && time <= endBound) {
      activePhrase = p;
      break;
    }
  }
  if (!activePhrase || !activePhrase.words || activePhrase.words.length === 0) return;

  const emphasisSet = new Set((COPY[lang]?.emphasisWords || []).map((s) => s.toLowerCase()));

  ctx.save();
  const centerX = 540;
  const centerY = 240;
  const fontSize = 54;
  ctx.font = `700 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'middle';

  const gap = 18;
  const widths = activePhrase.words.map((w) => ctx.measureText(w.word).width);
  const rawTotal = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  const scale = rawTotal > 900 ? 900 / rawTotal : 1;

  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);

  // Subtle dark ambient feather behind caption line (no clunky pill box)
  const bg = ctx.createRadialGradient(0, 0, 40, 0, 0, Math.max(360, rawTotal * 0.65));
  bg.addColorStop(0, 'rgba(12, 10, 9, 0.52)');
  bg.addColorStop(1, 'rgba(12, 10, 9, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(-rawTotal / 2 - 120, -85, rawTotal + 240, 170);

  let cursorX = -rawTotal / 2;
  activePhrase.words.forEach((w, idx) => {
    const ww = widths[idx];
    const wx = cursorX + ww / 2;
    const isActive = time >= w.start - 0.03 && time <= w.end + 0.06;
    const isPast = time > w.end + 0.06;
    const clean = w.word.toLowerCase().replace(/[^a-z0-9áéíóúüñ%-]/gi, '');
    const isKey = emphasisSet.has(clean);

    ctx.save();
    ctx.translate(wx, 0);

    if (isActive) {
      const pop = easeOutBack(clamp((time - (w.start - 0.03)) / 0.11, 0, 1));
      ctx.scale(1 + 0.05 * pop, 1 + 0.05 * pop);

      if (isKey) {
        // Subtle editorial selection-box highlight on key concepts
        ctx.fillStyle = 'rgba(246, 196, 83, 0.18)';
        ctx.strokeStyle = 'rgba(246, 196, 83, 0.85)';
        ctx.lineWidth = 2.5;
        drawRoundRect(ctx, -ww / 2 - 14, -fontSize / 2 - 8, ww + 28, fontSize + 16, 10);
        ctx.fill();
        ctx.stroke();
      }
      ctx.font = `900 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = isKey ? '#ffd778' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(w.word, 0, 2);
    } else {
      ctx.font = `600 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = isPast ? 'rgba(246, 241, 233, 0.86)' : 'rgba(246, 241, 233, 0.48)';
      ctx.textAlign = 'center';
      ctx.fillText(w.word, 0, 2);
    }
    ctx.restore();

    cursorX += ww + gap;
  });

  ctx.restore();
}
