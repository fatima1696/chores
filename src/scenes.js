import { clamp, lerp, easeInOutCubic, easeOutCubic, easeOutBack, posMod, drawRoundRect } from './math.js';
import { COPY } from './i18n.js';
import { drawLinelessBrain } from './brain.js';
import { drawSideProfilePuppet, drawCloseUpHands } from './puppet.js';

// 23-scene storyboard with bilingual spoken anchor cues for drift-free word-locked timing
const SCENE_BLUEPRINT = [
  { id: 's01_kitchen_hook',         fallbackNorm: 0.000, en: ['brain science'],              es: ['neurociencia'] },
  { id: 's02_brain_protect_lens',   fallbackNorm: 0.036, en: ['protecting'],                 es: ['protegen'] },
  { id: 's03_half_million_papers',  fallbackNorm: 0.072, en: ['half a million', 'eleven'],   es: ['medio millón', 'once'] },
  { id: 's04_dementia_drop',        fallbackNorm: 0.120, en: ['twenty-one', 'dementia'],     es: ['veintiuno', 'demencia'] },
  { id: 's05_dopamine_pathway',     fallbackNorm: 0.165, en: ['dopamine', 'pleasure'],       es: ['dopamina', 'placer'] },
  { id: 's06_effort_reward_lever',  fallbackNorm: 0.215, en: ['effort in', 'simple deal'],   es: ['regla clara', 'primero el esfuerzo'] },
  { id: 's07_couch_scroll',         fallbackNorm: 0.265, en: ['cheap rewards', 'skip'],      es: ['recompensas fáciles', 'saltan'] },
  { id: 's08_cheap_hits_trio',      fallbackNorm: 0.305, en: ['scrolling', 'streaming'],     es: ['deslizar', 'series'] },
  { id: 's09_brain_adapts_lens',    fallbackNorm: 0.355, en: ['brain adapts', 'train it'],   es: ['acostumbra'] },
  { id: 's10_bar_creeps_up',        fallbackNorm: 0.395, en: ['bar for', 'creeps higher'],   es: ['sube el listón'] },
  { id: 's11_heavy_laundry_basket', fallbackNorm: 0.455, en: ['basket of laundry', 'heavier'], es: ['cesta de ropa', 'pesa más'] },
  { id: 's12_comparison_split',     fallbackNorm: 0.500, en: ['did not change', 'comparison'], es: ['no cambió', 'comparación'] },
  { id: 's13_chores_pull_bar',      fallbackNorm: 0.540, en: ['pull that bar', 'back down'], es: ['bajan ese listón'] },
  { id: 's14_effort_synapse_spark', fallbackNorm: 0.585, en: ['push through', 'relearns'],   es: ['avanzas', 'terminas'] },
  { id: 's15_harder_tasks_study',   fallbackNorm: 0.630, en: ['rewarded for effort', 'harder'], es: ['recompensas por esforzarse', 'retos'] },
  { id: 's16_open_loops_mind',      fallbackNorm: 0.680, en: ['open loop', 'dishes'],        es: ['ciclo abierto', 'platos'] },
  { id: 's17_closing_the_loop',     fallbackNorm: 0.725, en: ['stop humming', 'background'], es: ['dejan de sonar', 'fondo'] },
  { id: 's18_cluttered_cortisol',   fallbackNorm: 0.765, en: ['cluttered', 'stress hormone'], es: ['desordenada', 'hormona'] },
  { id: 's19_mri_grey_matter',      fallbackNorm: 0.815, en: ['brain scans', 'grey matter'], es: ['resonancias', 'materia gris'] },
  { id: 's20_not_stealing_time',    fallbackNorm: 0.865, en: ['stealing time', 'real life'], es: ['roban tiempo', 'vida real'] },
  { id: 's21_reps_tuning_dial',     fallbackNorm: 0.900, en: ['reps', 'reward system'],      es: ['repeticiones', 'afinado'] },
  { id: 's22_loved_moments',        fallbackNorm: 0.935, en: ['grandkids', 'garden'],        es: ['nietos', 'jardín'] },
  { id: 's23_follow_outro',         fallbackNorm: 0.972, en: ['follow for', 'practical'],    es: ['síguenos', 'protegen'] },
];

export function buildWordLockedTimeline(captionsData, duration, lang = 'en') {
  const words = [];
  if (captionsData && Array.isArray(captionsData.phrases)) {
    captionsData.phrases.forEach((p) => {
      (p.words || []).forEach((w) => {
        words.push({ text: (w.word || '').toLowerCase(), start: Number(w.start) || 0 });
      });
    });
  }

  const joined = words.map((w) => w.text);
  const starts = [];
  let lastT = 0;

  SCENE_BLUEPRINT.forEach((sc, idx) => {
    if (idx === 0) {
      starts.push(0);
      return;
    }
    const cues = sc[lang] || sc.en || [];
    let matched = null;
    for (const cue of cues) {
      const tokens = cue.toLowerCase().split(/\s+/);
      for (let i = 0; i <= joined.length - tokens.length; i++) {
        let ok = true;
        for (let k = 0; k < tokens.length; k++) {
          if (!joined[i + k].includes(tokens[k])) { ok = false; break; }
        }
        if (ok) {
          const t = Math.max(0, words[i].start - 0.14);
          if (t > lastT + 1.1) {
            matched = t;
            break;
          }
        }
      }
      if (matched !== null) break;
    }
    const fallbackT = sc.fallbackNorm * duration;
    const chosen = matched !== null ? matched : Math.max(lastT + 1.2, fallbackT);
    const clampedT = clamp(chosen, lastT + 0.9, duration - (SCENE_BLUEPRINT.length - idx) * 0.6);
    starts.push(clampedT);
    lastT = clampedT;
  });

  return SCENE_BLUEPRINT.map((sc, idx) => ({
    id: sc.id,
    start: starts[idx],
    end: idx < SCENE_BLUEPRINT.length - 1 ? starts[idx + 1] : duration,
  }));
}

function drawWarmStudioBg(ctx, tone = 'warm') {
  const g = ctx.createRadialGradient(540, 880, 110, 540, 960, 1220);
  if (tone === 'cool') {
    g.addColorStop(0, '#1b2230');
    g.addColorStop(1, '#0d1016');
  } else if (tone === 'sunlit') {
    g.addColorStop(0, '#36291e');
    g.addColorStop(1, '#14100d');
  } else {
    g.addColorStop(0, '#251d17');
    g.addColorStop(1, '#120f0d');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
}

// Multi-plane parallax helper (layerFactor: 0.35 bg, 1.0 mid, 1.35 fg)
function withParallax(ctx, time, zoom, panX, panY, layerFactor = 1.0, vibeAmp = 0, fn) {
  ctx.save();
  const s = 1 + (Math.max(1.01, zoom) - 1) * (0.45 + 0.55 * layerFactor);
  const driftX = Math.sin(time * 0.75) * 9 * layerFactor + (vibeAmp > 0 ? Math.sin(time * 58) * vibeAmp : 0);
  const driftY = Math.cos(time * 0.6) * 6 * layerFactor + (vibeAmp > 0 ? Math.cos(time * 67) * vibeAmp * 0.75 : 0);
  ctx.translate(540 + (panX * layerFactor) + driftX, 960 + (panY * layerFactor) + driftY);
  ctx.scale(s, s);
  ctx.translate(-540, -960);
  fn();
  ctx.restore();
}

// Soft sunlight windowpane shadow cast across a warm wall (lineless editorial depth)
function drawSunlitWallShadows(ctx, time, warmAlpha = 0.22) {
  ctx.save();
  ctx.fillStyle = `rgba(255, 214, 145, ${warmAlpha})`;
  const shift = Math.sin(time * 0.3) * 14;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.beginPath();
      const bx = 130 + col * 390 + shift;
      const by = 460 + row * 340;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 340, by - 45);
      ctx.lineTo(bx + 300, by + 260);
      ctx.lineTo(bx - 40, by + 305);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawEditorialLabel(ctx, cx, y, text, accent = '#f6c453', sub = null) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 34;
  ctx.font = `800 ${size}px Inter, -apple-system, sans-serif`;
  let tw = ctx.measureText(text).width;
  if (tw > 880) {
    size = Math.floor(size * (880 / tw));
    ctx.font = `800 ${size}px Inter, -apple-system, sans-serif`;
    tw = ctx.measureText(text).width;
  }

  ctx.fillStyle = 'rgba(18, 14, 12, 0.78)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 22;
  drawRoundRect(ctx, cx - tw / 2 - 34, y - 34, tw + 68, sub ? 104 : 68, 16);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.fillText(text, cx, y);
  if (sub) {
    ctx.fillStyle = 'rgba(246, 241, 233, 0.78)';
    ctx.font = '600 24px Inter, -apple-system, sans-serif';
    ctx.fillText(sub, cx, y + 40);
  }
  ctx.restore();
}

function drawMagnifyingLens(ctx, cx, cy, radius, drawInside) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 32;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#14110f';
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.clip();
  drawInside();
  ctx.restore();

  // Glass rim highlight
  const rim = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  rim.addColorStop(0, 'rgba(255, 224, 156, 0.85)');
  rim.addColorStop(0.5, 'rgba(255, 224, 156, 0.18)');
  rim.addColorStop(1, 'rgba(124, 198, 254, 0.55)');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function renderTimelineScene(ctx, time, duration, lang, timeline) {
  const L = COPY[lang] || COPY.en;
  const norm = clamp(time / (duration || 1), 0, 1);

  let active = timeline[timeline.length - 1];
  for (let i = 0; i < timeline.length; i++) {
    if (time >= timeline[i].start && time < timeline[i].end) {
      active = timeline[i];
      break;
    }
  }
  const u = clamp((time - active.start) / (active.end - active.start || 1), 0, 1);
  const e = easeInOutCubic(u);

  switch (active.id) {
    // 1. Sunlit kitchen sink — multi-plane parallax side-profile puppet washing dishes
    case 's01_kitchen_hook': {
      drawWarmStudioBg(ctx, 'sunlit');
      withParallax(ctx, time, lerp(1.02, 1.16, e), -18 * e, 0, 0.35, 0, () => {
        drawSunlitWallShadows(ctx, time, 0.18);
      });
      withParallax(ctx, time, lerp(1.04, 1.24, e), 0, 0, 1.0, 0, () => {
        drawSideProfilePuppet(ctx, {
          x: 430, y: 1200, scale: 1.32, facing: 1, time, mood: 'tired',
          armAngle: 0.45, forearmAngle: -0.65 + Math.sin(time * 5.2) * 0.12,
        });
      });
      withParallax(ctx, time, lerp(1.06, 1.32, e), 24 * e, 0, 1.35, 0, () => {
        // Warm walnut counter + soap suds foreground
        const cg = ctx.createLinearGradient(0, 1340, 0, 1620);
        cg.addColorStop(0, '#5a3e2b');
        cg.addColorStop(1, '#261911');
        ctx.fillStyle = cg;
        drawRoundRect(ctx, 40, 1350, 1000, 260, 24);
        ctx.fill();
        for (let i = 0; i < 16; i++) {
          const bx = 540 + ((i * 39) % 360);
          const by = 1345 - posMod(i * 42 + time * 85, 190);
          ctx.fillStyle = 'rgba(220, 240, 255, 0.25)';
          ctx.beginPath();
          ctx.arc(bx, by, 7 + (i % 4) * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }

    // 2. Smooth push-in to cranium + circular magnifying lens into glowing brain
    case 's02_brain_protect_lens': {
      drawWarmStudioBg(ctx, 'warm');
      withParallax(ctx, time, lerp(1.08, 1.36, e), 40 * e, 30 * e, 1.0, 0, () => {
        drawSideProfilePuppet(ctx, { x: 460, y: 1240, scale: 1.48, facing: 1, time, mood: 'calm' });
      });
      const r = lerp(40, 290, easeOutBack(clamp(u * 2.2, 0, 1)));
      drawMagnifyingLens(ctx, 560, 920, r, () => {
        drawWarmStudioBg(ctx, 'warm');
        drawLinelessBrain(ctx, 560, 930, 1.12, { vitality: 1.0, glowPFC: 0.9, sparks: 0.9, time });
      });
      drawEditorialLabel(ctx, 540, 1380, L.protect, '#f6c453');
      break;
    }

    // 3. Flying scientific papers + 0 -> 500,000 cohort counter
    case 's03_half_million_papers': {
      drawWarmStudioBg(ctx, 'warm');
      withParallax(ctx, time, lerp(1.02, 1.18, e), 0, 0, 1.0, u < 0.2 ? 3.0 : 0, () => {
        for (let i = 0; i < 10; i++) {
          const p = easeOutCubic(clamp((u - i * 0.04) * 2.8, 0, 1));
          const ang = lerp(-0.52, 0.52, i / 9) * p;
          ctx.save();
          ctx.translate(540, 1290);
          ctx.rotate(ang);
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = 24;
          ctx.fillStyle = '#f4efe6';
          drawRoundRect(ctx, -165, -620 * p, 330, 440, 14);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#2b221c';
          ctx.fillRect(-130, -575 * p, 190, 16);
          ctx.fillStyle = 'rgba(246, 196, 83, 0.65)';
          ctx.fillRect(-130, -520 * p, 240, 22);
          ctx.fillStyle = 'rgba(43, 34, 28, 0.18)';
          for (let l = 0; l < 5; l++) ctx.fillRect(-130, -470 * p + l * 30, 230 - (l % 2) * 45, 10);
          ctx.restore();
        }
      });
      const count = Math.round(lerp(42000, 500000, easeOutCubic(u))).toLocaleString();
      drawEditorialLabel(ctx, 540, 1390, `${count}  ·  ${L.years11}`, '#f6c453');
      break;
    }

    // 4. -21% Dementia Risk visual bar & brain comparison
    case 's04_dementia_drop': {
      drawWarmStudioBg(ctx, 'warm');
      withParallax(ctx, time, lerp(1.04, 1.24, e), 0, 0, 1.0, 0, () => {
        drawLinelessBrain(ctx, 540, 860, 1.45, { vitality: 1.0, glowPFC: 0.85, glowMemory: 0.95, sparks: 0.8, time });
      });
      // Animated downward risk gauge
      const drop = easeOutCubic(u);
      ctx.save();
      ctx.fillStyle = 'rgba(18, 14, 12, 0.82)';
      drawRoundRect(ctx, 180, 1210, 720, 195, 22);
      ctx.fill();
      ctx.fillStyle = '#68c178';
      ctx.font = '900 84px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`-${Math.round(lerp(0, 21, drop))}%`, 540, 1300);
      ctx.fillStyle = 'rgba(246, 241, 233, 0.85)';
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillText(L.dementiaDrop, 540, 1368);
      ctx.restore();
      break;
    }

    // 5. Dopamine Motivation Pathway inside sagittal brain
    case 's05_dopamine_pathway': {
      drawWarmStudioBg(ctx, 'cool');
      withParallax(ctx, time, lerp(1.08, 1.44, e), 0, -20 * e, 1.0, 0, () => {
        drawLinelessBrain(ctx, 540, 940, 1.62, {
          vitality: 0.95, glowStriatum: 1.0, glowPFC: 0.7, sparks: 1.0, showCranium: true, time,
        });
      });
      drawEditorialLabel(ctx, 540, 1445, L.dopamineTitle, '#7cc6fe');
      break;
    }

    // 6. Effort In -> Reward Out minimalist balance beam
    case 's06_effort_reward_lever': {
      drawWarmStudioBg(ctx, 'warm');
      const tilt = lerp(-0.22, 0.16, easeInOutCubic(u));
      withParallax(ctx, time, lerp(1.03, 1.22, e), 0, 0, 1.0, 0, () => {
        ctx.save();
        ctx.translate(540, 1020);
        // Fulcrum
        ctx.fillStyle = '#3b2e26';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-54, 115); ctx.lineTo(54, 115);
        ctx.closePath();
        ctx.fill();
        // Beam
        ctx.rotate(tilt);
        const bg = ctx.createLinearGradient(-340, 0, 340, 0);
        bg.addColorStop(0, '#7cc6fe');
        bg.addColorStop(1, '#f6c453');
        ctx.fillStyle = bg;
        drawRoundRect(ctx, -340, -14, 680, 28, 14);
        ctx.fill();
        // Left weight (Effort)
        ctx.fillStyle = '#7cc6fe';
        drawRoundRect(ctx, -310, -102, 160, 82, 16);
        ctx.fill();
        ctx.fillStyle = '#12100e';
        ctx.font = '800 24px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(L.effortIn, -230, -54);
        // Right glow orb (Reward)
        ctx.fillStyle = '#f6c453';
        ctx.shadowColor = 'rgba(246, 196, 83, 0.7)';
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.arc(230, -68, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#12100e';
        ctx.font = '800 20px Inter, sans-serif';
        ctx.fillText(L.rewardOut, 230, -62);
        ctx.restore();
      });
      drawEditorialLabel(ctx, 540, 1420, `${L.effortIn}  →  ${L.rewardOut}`, '#f6c453');
      break;
    }

    // 7. Cool dim sofa — side-profile puppet slumped scrolling phone in cold blue glow
    case 's07_couch_scroll': {
      drawWarmStudioBg(ctx, 'cool');
      withParallax(ctx, time, lerp(1.04, 1.28, e), -15 * e, 0, 0.4, 0, () => {
        ctx.fillStyle = '#1a202c';
        drawRoundRect(ctx, 80, 1080, 920, 420, 34);
        ctx.fill();
      });
      withParallax(ctx, time, lerp(1.06, 1.32, e), 0, 0, 1.0, 0, () => {
        drawSideProfilePuppet(ctx, {
          x: 420, y: 1210, scale: 1.35, facing: 1, time, mood: 'scrolling',
          armAngle: 0.35, forearmAngle: -0.95 + Math.sin(time * 6) * 0.05,
        });
        // Glowing phone screen in front of face
        const glow = ctx.createRadialGradient(690, 1085, 10, 690, 1085, 340);
        glow.addColorStop(0, 'rgba(116, 198, 255, 0.45)');
        glow.addColorStop(1, 'rgba(116, 198, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(690, 1085, 340, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c1018';
        drawRoundRect(ctx, 665, 1020, 46, 130, 10);
        ctx.fill();
        ctx.fillStyle = '#7cc6fe';
        drawRoundRect(ctx, 669, 1028, 38, 114, 6);
        ctx.fill();
      });
      break;
    }

    // 8. 3-card cheap reward montage (Scrolling, Streaming, Snacking)
    case 's08_cheap_hits_trio': {
      drawWarmStudioBg(ctx, 'cool');
      L.cheapList.forEach((lbl, idx) => {
        const pop = easeOutBack(clamp((u - idx * 0.14) * 3.0, 0, 1));
        const y = 620 + idx * 245;
        ctx.save();
        ctx.translate(540, y);
        ctx.scale(pop, pop);
        ctx.fillStyle = 'rgba(28, 34, 48, 0.92)';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 24;
        drawRoundRect(ctx, -380, -86, 760, 172, 24);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(232, 93, 86, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Fast spiking mini-wave inside each card
        ctx.strokeStyle = '#e85d56';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let k = 0; k <= 36; k++) {
          const px = -320 + k * 7;
          const py = 18 - Math.pow(Math.abs(Math.sin(time * 5 + k * 0.45 + idx)), 3) * 56;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.fillStyle = '#fdf8ef';
        ctx.font = '800 38px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(lbl, -25, -4);
        ctx.fillStyle = '#ff8b85';
        ctx.font = '600 22px Inter, sans-serif';
        ctx.fillText(L.zeroEffort, -25, 36);
        ctx.restore();
      });
      break;
    }

    // 9. Circular magnifying lens into brain adapting (vitality dimming)
    case 's09_brain_adapts_lens': {
      drawWarmStudioBg(ctx, 'cool');
      withParallax(ctx, time, lerp(1.06, 1.48, e), 0, 0, 1.0, 0, () => {
        drawLinelessBrain(ctx, 540, 940, 1.55, {
          vitality: lerp(0.95, 0.25, e), glowStriatum: lerp(0.95, 0.2, e), time,
        });
      });
      drawEditorialLabel(ctx, 540, 1440, L.receptorDim, '#7cc6fe');
      break;
    }

    // 10. Motivation Bar creeping higher above normal life icons
    case 's10_bar_creeps_up': {
      drawWarmStudioBg(ctx, 'warm');
      const barY = lerp(1180, 740, easeInOutCubic(u));
      L.normalLife.forEach((lbl, idx) => {
        const cx = 285 + (idx % 2) * 510;
        const cy = 960 + Math.floor(idx / 2) * 240;
        const below = cy > barY;
        ctx.save();
        ctx.globalAlpha = below ? 0.42 : 0.92;
        ctx.fillStyle = 'rgba(246, 241, 233, 0.08)';
        drawRoundRect(ctx, cx - 210, cy - 72, 420, 144, 22);
        ctx.fill();
        ctx.fillStyle = '#f6f1e9';
        ctx.font = '700 34px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, cx, cy + 10);
        ctx.restore();
      });
      // Glowing red creeping bar
      ctx.save();
      ctx.strokeStyle = '#e85d56';
      ctx.lineWidth = 6;
      ctx.shadowColor = 'rgba(232, 93, 86, 0.7)';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(76, barY); ctx.lineTo(1004, barY);
      ctx.stroke();
      ctx.restore();
      drawEditorialLabel(ctx, 540, barY - 56, L.barLabel, '#e85d56');
      break;
    }

    // 11. Heavy laundry basket casting exaggerated shadow
    case 's11_heavy_laundry_basket': {
      drawWarmStudioBg(ctx, 'warm');
      withParallax(ctx, time, lerp(1.04, 1.32, e), 0, 0, 1.0, u > 0.3 ? 2.2 : 0, () => {
        drawSideProfilePuppet(ctx, { x: 320, y: 1200, scale: 1.18, facing: 1, time, mood: 'tired' });
        // Looming exaggerated shadow behind basket
        const sScale = lerp(0.8, 1.55, e);
        ctx.fillStyle = 'rgba(8, 6, 5, 0.65)';
        ctx.beginPath();
        ctx.ellipse(730, 1340, 175 * sScale, 42 * sScale, 0, 0, Math.PI * 2);
        ctx.fill();
        // Woven wicker basket (lineless warm gradients)
        const bg = ctx.createLinearGradient(580, 1080, 880, 1330);
        bg.addColorStop(0, '#c6935c');
        bg.addColorStop(1, '#6e4927');
        ctx.fillStyle = bg;
        drawRoundRect(ctx, 585, 1110, 290, 220, 28);
        ctx.fill();
        // Soft folded mound of clothes
        ctx.fillStyle = '#c8684b';
        ctx.beginPath();
        ctx.ellipse(675, 1110, 75, 45, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6f8b7d';
        ctx.beginPath();
        ctx.ellipse(775, 1105, 82, 48, 0.15, 0, Math.PI * 2);
        ctx.fill();
      });
      drawEditorialLabel(ctx, 540, 1480, L.sameBasket, '#f6c453');
      break;
    }

    // 12. Split comparison: neon screen spike vs. quiet warm basket
    case 's12_comparison_split': {
      drawWarmStudioBg(ctx, 'cool');
      ctx.fillStyle = 'rgba(116, 198, 255, 0.12)';
      ctx.fillRect(0, 440, 540, 960);
      ctx.fillStyle = 'rgba(246, 196, 83, 0.10)';
      ctx.fillRect(540, 440, 540, 960);
      // Center divider
      ctx.fillStyle = 'rgba(246, 241, 233, 0.25)';
      ctx.fillRect(538, 440, 4, 960);
      // Left tall neon bar
      const lh = lerp(220, 580, e);
      ctx.fillStyle = '#7cc6fe';
      drawRoundRect(ctx, 200, 1280 - lh, 140, lh, 18);
      ctx.fill();
      // Right steady warm bar
      ctx.fillStyle = '#f6c453';
      drawRoundRect(ctx, 740, 1120, 140, 160, 18);
      ctx.fill();
      drawEditorialLabel(ctx, 540, 1475, L.compChanged, '#f6c453');
      break;
    }

    // 13. Macro close-up hands folding shirt — pulling the motivation bar back down
    case 's13_chores_pull_bar': {
      drawWarmStudioBg(ctx, 'sunlit');
      withParallax(ctx, time, lerp(1.04, 1.24, e), 0, 0, 1.0, 0, () => {
        drawSunlitWallShadows(ctx, time, 0.16);
        // Warm terracotta shirt being folded
        const sg = ctx.createLinearGradient(300, 760, 780, 1220);
        sg.addColorStop(0, '#d47457');
        sg.addColorStop(1, '#8c3f2b');
        ctx.fillStyle = sg;
        drawRoundRect(ctx, 310, 810, 460, 390, 28);
        ctx.fill();
        drawCloseUpHands(ctx, 540, 1020, 1.15, time, 'folding');
      });
      // Threshold bar sliding smoothly downward into warm gold
      const barY = lerp(640, 1160, easeInOutCubic(u));
      ctx.strokeStyle = '#68c178';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(90, barY); ctx.lineTo(990, barY);
      ctx.stroke();
      drawEditorialLabel(ctx, 540, 1470, L.barDrops, '#68c178');
      break;
    }

    // 14. Macro dark-field synapse sparks firing as effort pays off
    case 's14_effort_synapse_spark': {
      drawWarmStudioBg(ctx, 'warm');
      withParallax(ctx, time, lerp(1.08, 1.46, e), 0, 0, 1.0, 0, () => {
        // Two smooth lineless branching neuron terminals facing across a glowing cleft
        const drawBranch = (x0, y0, x1, y1, color) => {
          const g = ctx.createLinearGradient(x0, y0, x1, y1);
          g.addColorStop(0, '#3e2d20');
          g.addColorStop(1, color);
          ctx.strokeStyle = g;
          ctx.lineWidth = 26;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 120, x1, y1);
          ctx.stroke();
        };
        drawBranch(140, 560, 490, 910, '#f6c453');
        drawBranch(940, 1340, 590, 990, '#7cc6fe');
        // Golden sparks leaping across cleft
        for (let i = 0; i < 24; i++) {
          const f = posMod(time * 0.8 + i / 24, 1);
          const px = lerp(485, 595, f) + Math.sin(i * 3.1 + f * 6) * 45;
          const py = lerp(905, 995, f) + Math.cos(i * 2.3 + f * 5) * 45;
          ctx.fillStyle = `rgba(255, 220, 128, ${Math.sin(f * Math.PI)})`;
          ctx.beginPath();
          ctx.arc(px, py, 5 + (i % 4) * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      drawEditorialLabel(ctx, 540, 1460, L.effortPays, '#f6c453');
      break;
    }

    // 15. Effort study: choosing harder challenges even without reward
    case 's15_harder_tasks_study': {
      drawWarmStudioBg(ctx, 'warm');
      const grow = easeOutCubic(u);
      ctx.save();
      ctx.fillStyle = 'rgba(246, 241, 233, 0.14)';
      drawRoundRect(ctx, 210, 1020, 220, 220, 22);
      ctx.fill();
      const tallH = lerp(180, 480, grow);
      const hg = ctx.createLinearGradient(0, 1240 - tallH, 0, 1240);
      hg.addColorStop(0, '#f6c453');
      hg.addColorStop(1, '#b87d28');
      ctx.fillStyle = hg;
      drawRoundRect(ctx, 620, 1240 - tallH, 240, tallH, 24);
      ctx.fill();
      ctx.restore();
      drawEditorialLabel(ctx, 540, 1380, L.pickedHarder, '#f6c453', L.studyEffort);
      break;
    }

    // 16. Open mental loops humming behind side-profile head
    case 's16_open_loops_mind': {
      drawWarmStudioBg(ctx, 'cool');
      withParallax(ctx, time, lerp(1.04, 1.28, e), 0, 0, 1.0, 1.8, () => {
        drawSideProfilePuppet(ctx, { x: 470, y: 1260, scale: 1.25, facing: 1, time, mood: 'tired' });
        L.loopItems.forEach((lbl, idx) => {
          const cx = 240 + idx * 300;
          const cy = 660 + (idx % 2) * 75;
          ctx.save();
          ctx.strokeStyle = 'rgba(232, 93, 86, 0.72)';
          ctx.lineWidth = 4;
          ctx.setLineDash([16, 12]);
          ctx.lineDashOffset = -time * 90;
          ctx.beginPath();
          ctx.arc(cx, cy, 88, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#fdf8ef';
          ctx.font = '700 26px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(lbl, cx, cy + 8);
          ctx.restore();
        });
      });
      drawEditorialLabel(ctx, 540, 1480, L.openLoops, '#e85d56');
      break;
    }

    // 17. Closing the loops — solid green checkmarks snapping shut
    case 's17_closing_the_loop': {
      drawWarmStudioBg(ctx, 'sunlit');
      L.loopItems.forEach((lbl, idx) => {
        const pop = easeOutBack(clamp((u - idx * 0.16) * 3.0, 0, 1));
        const y = 660 + idx * 210;
        ctx.save();
        ctx.translate(540, y);
        ctx.scale(pop, pop);
        ctx.fillStyle = 'rgba(104, 193, 120, 0.18)';
        ctx.strokeStyle = '#68c178';
        ctx.lineWidth = 3;
        drawRoundRect(ctx, -340, -68, 680, 136, 22);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#68c178';
        ctx.font = '900 40px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('✓', -290, 14);
        ctx.fillStyle = '#fdf8ef';
        ctx.font = '700 36px Inter, sans-serif';
        ctx.fillText(lbl, -220, 12);
        ctx.restore();
      });
      drawEditorialLabel(ctx, 540, 1380, L.loopsClosed, '#68c178');
      break;
    }

    // 18. Cluttered home daily stress hormone curve
    case 's18_cluttered_cortisol': {
      drawWarmStudioBg(ctx, 'warm');
      ctx.save();
      ctx.fillStyle = 'rgba(18, 14, 12, 0.85)';
      drawRoundRect(ctx, 96, 620, 888, 520, 26);
      ctx.fill();

      // Healthy declining green slope
      ctx.strokeStyle = 'rgba(104, 193, 120, 0.65)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(160, 740);
      ctx.bezierCurveTo(380, 860, 640, 990, 920, 1060);
      ctx.stroke();

      // Cluttered elevated red slope animating left-to-right
      const prog = easeOutCubic(u);
      ctx.strokeStyle = '#e85d56';
      ctx.lineWidth = 7;
      ctx.shadowColor = 'rgba(232, 93, 86, 0.65)';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const f = (i / 40) * prog;
        const px = lerp(160, 920, f);
        const py = lerp(760, 815, f) + Math.sin(f * 10) * 14;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      drawEditorialLabel(ctx, 540, 1340, L.clutteredHome, '#e85d56', L.cortisolCurve);
      break;
    }

    // 19. Brain scan cutaway — grey matter in memory & planning
    case 's19_mri_grey_matter': {
      drawWarmStudioBg(ctx, 'warm');
      withParallax(ctx, time, lerp(1.08, 1.56, e), 24 * e, -20 * e, 1.0, 0, () => {
        drawLinelessBrain(ctx, 540, 940, 1.65, {
          vitality: 1.0, glowPFC: 1.0, glowMemory: 1.0, sparks: 0.9, showCranium: true, time,
        });
      });
      drawEditorialLabel(ctx, 540, 1445, L.greyMatter, '#f6c453', L.memPlan);
      break;
    }

    // 20. Calm sunlit kitchen — not stealing time
    case 's20_not_stealing_time': {
      drawWarmStudioBg(ctx, 'sunlit');
      withParallax(ctx, time, lerp(1.02, 1.18, e), 16 * e, 0, 0.4, 0, () => {
        drawSunlitWallShadows(ctx, time, 0.28);
      });
      withParallax(ctx, time, lerp(1.04, 1.24, e), 0, 0, 1.0, 0, () => {
        drawSideProfilePuppet(ctx, { x: 450, y: 1210, scale: 1.32, facing: 1, time, mood: 'smiling' });
      });
      drawEditorialLabel(ctx, 540, 1480, L.notStealing, '#f6c453');
      break;
    }

    // 21. Reward system dial tuning into sharp focus
    case 's21_reps_tuning_dial': {
      drawWarmStudioBg(ctx, 'warm');
      withParallax(ctx, time, lerp(1.04, 1.28, e), 0, 0, 1.0, 0, () => {
        drawLinelessBrain(ctx, 540, 930, 1.48, {
          vitality: 1.0, glowPFC: 0.9, glowStriatum: 0.9, glowMemory: 0.9, sparks: 1.0, time,
        });
      });
      drawEditorialLabel(ctx, 540, 1440, L.tuningDial, '#f6c453');
      break;
    }

    // 22. Golden-hour loved moments (Grandkids, Garden, Friend)
    case 's22_loved_moments': {
      drawWarmStudioBg(ctx, 'sunlit');
      withParallax(ctx, time, lerp(1.02, 1.18, e), -14 * e, 0, 0.35, 0, () => {
        drawSunlitWallShadows(ctx, time, 0.24);
      });
      withParallax(ctx, time, lerp(1.04, 1.22, e), 0, 0, 1.0, 0, () => {
        drawSideProfilePuppet(ctx, { x: 440, y: 1240, scale: 1.30, facing: 1, time, mood: 'smiling' });
      });
      L.lovedOnes.forEach((lbl, idx) => {
        const pop = easeOutBack(clamp((u - idx * 0.16) * 3.0, 0, 1));
        ctx.save();
        ctx.translate(760, 620 + idx * 140);
        ctx.scale(pop, pop);
        drawEditorialLabel(ctx, 0, 0, lbl, '#f6c453');
        ctx.restore();
      });
      break;
    }

    // 23. Clean dark-mode Follow profile card outro
    case 's23_follow_outro': {
      drawWarmStudioBg(ctx, 'warm');
      const pop = easeOutBack(clamp(u * 2.8, 0, 1));
      const tapped = u > 0.48;
      ctx.save();
      ctx.translate(540, 980);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#181615';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 36;
      drawRoundRect(ctx, -370, -250, 740, 500, 32);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(246, 196, 83, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      drawLinelessBrain(ctx, 0, -95, 0.42, { vitality: 1.0, glowPFC: 0.9, time });

      ctx.fillStyle = '#fdf8ef';
      ctx.font = '800 38px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(L.profileHandle, 0, 42);
      ctx.fillStyle = 'rgba(246, 241, 233, 0.65)';
      ctx.font = '500 24px Inter, sans-serif';
      ctx.fillText(L.profileSub, 0, 86);

      ctx.fillStyle = tapped ? '#68c178' : '#f6c453';
      drawRoundRect(ctx, -165, 130, 330, 76, 38);
      ctx.fill();
      ctx.fillStyle = '#14110f';
      ctx.font = '800 30px Inter, sans-serif';
      ctx.fillText(tapped ? L.followingBtn : L.followBtn, 0, 178);
      ctx.restore();
      break;
    }
  }

  // Global soft vignette + thin progress hairline
  const vig = ctx.createRadialGradient(540, 960, 440, 540, 960, 1220);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8, 6, 4, 0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1080, 1920);

  ctx.fillStyle = 'rgba(246, 238, 224, 0.14)';
  ctx.fillRect(72, 92, 936, 5);
  ctx.fillStyle = '#f6c453';
  ctx.fillRect(72, 92, 936 * norm, 5);
}
