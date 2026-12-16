import { lerp, clamp } from './math.js';

export function drawLinelessBrain(ctx, cx, cy, scale, opts = {}) {
  if (scale <= 0.005) return;

  const {
    vitality = 1.0,      // 0 = dim muted slate, 1 = warm luminous peach/gold
    glowPFC = 0.0,       // frontal lobe highlight
    glowStriatum = 0.0,  // deep dopamine reward center
    glowMemory = 0.0,    // hippocampal memory region
    showCranium = false,
    sparks = 0.0,        // 0..1 animated neural dots
    time = 0,
  } = opts;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft ambient halo behind brain
  const halo = ctx.createRadialGradient(15, -25, 20, 15, -25, 260);
  halo.addColorStop(0, `rgba(246, 186, 92, ${0.22 * vitality})`);
  halo.addColorStop(1, 'rgba(246, 186, 92, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(15, -25, 260, 0, Math.PI * 2);
  ctx.fill();

  if (showCranium) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-210, 82);
    ctx.bezierCurveTo(-240, -90, -172, -242, 16, -245);
    ctx.bezierCurveTo(190, -245, 255, -120, 238, 30);
    ctx.bezierCurveTo(228, 108, 185, 166, 118, 204);
    ctx.lineTo(66, 240);
    ctx.lineTo(-98, 240);
    ctx.bezierCurveTo(-165, 196, -200, 144, -210, 82);
    ctx.closePath();
    ctx.fillStyle = 'rgba(245, 238, 228, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 196, 108, 0.22)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  // Brainstem (soft gradient, lineless)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-16, 90);
  ctx.quadraticCurveTo(-26, 168, -8, 228);
  ctx.lineTo(36, 226);
  ctx.quadraticCurveTo(26, 158, 44, 96);
  ctx.closePath();
  const stemG = ctx.createLinearGradient(-15, 90, 42, 228);
  stemG.addColorStop(0, '#c8b39e');
  stemG.addColorStop(1, '#6e5c4f');
  ctx.fillStyle = stemG;
  ctx.fill();
  ctx.restore();

  // Striated Cerebellum (soft sculpted shading, no black border)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-86, 106, 74, 48, -0.16, 0, Math.PI * 2);
  const cerG = ctx.createRadialGradient(-102, 92, 6, -86, 106, 80);
  cerG.addColorStop(0, vitality > 0.5 ? '#d9a98e' : '#857d7b');
  cerG.addColorStop(1, vitality > 0.5 ? '#754e3f' : '#4a4648');
  ctx.fillStyle = cerG;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(54, 34, 24, 0.35)';
  ctx.lineWidth = 2.6;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-155, 108 + i * 9.5);
    ctx.quadraticCurveTo(-86, 94 + i * 9.5, -18, 104 + i * 9);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Main Cerebrum (Frontal on RIGHT, Occipital on LEFT)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-182, 22);
  ctx.bezierCurveTo(-198, -76, -134, -174, -14, -184);
  ctx.bezierCurveTo(106, -194, 198, -118, 196, -8);
  ctx.bezierCurveTo(194, 58, 140, 88, 72, 86);
  ctx.bezierCurveTo(22, 118, -78, 118, -132, 82);
  ctx.bezierCurveTo(-168, 66, -180, 48, -182, 22);
  ctx.closePath();

  const r1 = Math.round(lerp(132, 242, vitality));
  const g1 = Math.round(lerp(134, 196, vitality));
  const b1 = Math.round(lerp(144, 152, vitality));
  const r2 = Math.round(lerp(64, 152, vitality));
  const g2 = Math.round(lerp(66, 98, vitality));
  const b2 = Math.round(lerp(76, 72, vitality));

  const mainG = ctx.createRadialGradient(45, -65, 18, -10, 0, 235);
  mainG.addColorStop(0, `rgb(${r1},${g1},${b1})`);
  mainG.addColorStop(1, `rgb(${r2},${g2},${b2})`);
  ctx.fillStyle = mainG;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Soft sculpted sulci/gyri: dark trough + offset warm ridge highlight (gives 3D relief without cartoon outlines)
  const folds = [
    [[-138, -48], [-90, -110], [-14, -120], [46, -88]],
    [[-150, 12], [-92, -32], [-18, -28], [42, -12]],
    [[24, -162], [46, -104], [96, -92], [150, -68]],
    [[68, -142], [112, -112], [156, -78], [178, -22]],
    [[74, -46], [122, -36], [156, -4], [148, 42]],
    [[-86, 38], [-24, 22], [46, 36], [96, 18]],
    [[-122, -88], [-74, -68], [-46, -128]],
    [[-34, -172], [-16, -108], [-55, -62]],
    [[14, -72], [42, -32], [22, 12]],
    [[-118, 48], [-62, 66], [8, 72]],
    [[102, -4], [132, 18], [110, 56]],
  ];

  ctx.lineCap = 'round';
  folds.forEach((pts) => {
    // Soft highlight ridge
    ctx.save();
    ctx.translate(2, -3);
    ctx.strokeStyle = `rgba(255, 240, 214, ${0.24 * vitality + 0.06})`;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 4) ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
    else ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    ctx.stroke();
    ctx.restore();

    // Soft shadowed sulcus crease
    ctx.strokeStyle = 'rgba(42, 24, 16, 0.42)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 4) ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
    else ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    ctx.stroke();
  });

  const pulse = 0.82 + 0.18 * Math.sin(time * 4.4);

  if (glowPFC > 0.01) {
    const g = ctx.createRadialGradient(132, -42, 8, 122, -30, 125);
    g.addColorStop(0, `rgba(248, 196, 86, ${0.88 * glowPFC * pulse})`);
    g.addColorStop(0.55, `rgba(248, 162, 68, ${0.34 * glowPFC * pulse})`);
    g.addColorStop(1, 'rgba(248, 162, 68, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, -200, 220, 290);
  }

  if (glowStriatum > 0.01) {
    const g = ctx.createRadialGradient(24, -10, 6, 24, -10, 118);
    g.addColorStop(0, `rgba(116, 198, 255, ${0.88 * glowStriatum * pulse})`);
    g.addColorStop(0.55, `rgba(116, 198, 255, ${0.28 * glowStriatum * pulse})`);
    g.addColorStop(1, 'rgba(116, 198, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-100, -140, 250, 250);
  }

  if (glowMemory > 0.01) {
    const g = ctx.createRadialGradient(-24, 42, 6, -24, 42, 108);
    g.addColorStop(0, `rgba(248, 196, 86, ${0.9 * glowMemory * pulse})`);
    g.addColorStop(1, 'rgba(248, 196, 86, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-140, -50, 220, 180);
  }

  // Neural impulse sparks flowing from midbrain -> frontal cortex
  if (sparks > 0.01) {
    for (let i = 0; i < 14; i++) {
      const f = ((time * 0.55 + i / 14) % 1);
      const sx = lerp(-12, 148, f) + Math.sin(i * 2.1 + f * 5) * 26;
      const sy = lerp(35, -75, f) + Math.cos(i * 1.7 + f * 4) * 32;
      const a = Math.sin(f * Math.PI) * sparks;
      ctx.fillStyle = i % 3 === 0 ? `rgba(124, 206, 255, ${a})` : `rgba(255, 226, 138, ${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2 + (i % 3) * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft rim light along top contour
  ctx.strokeStyle = `rgba(255, 232, 188, ${0.32 * vitality})`;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.restore();
  ctx.restore();
  ctx.restore();
}
