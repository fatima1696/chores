import { getOrganicBlink, lerp, drawRoundRect } from './math.js';

let knitPatternCache = null;
function getKnitPattern(ctx, baseHex, ribHex) {
  const key = `${baseHex}_${ribHex}`;
  if (knitPatternCache && knitPatternCache.key === key) return knitPatternCache.pat;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 24, 24);
  g.fillStyle = ribHex;
  g.fillRect(0, 0, 4, 24);
  g.fillRect(12, 0, 4, 24);
  g.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 24; y += 6) g.fillRect(0, y, 24, 2);
  const pat = ctx.createPattern(c, 'repeat');
  knitPatternCache = { key, pat };
  return pat;
}

/**
 * Reusable lineless side-profile vector puppet (zero black cartoon outlines).
 * Faces RIGHT by default; pass facing: -1 to mirror cleanly.
 */
export function drawSideProfilePuppet(ctx, opts = {}) {
  const {
    x = 540,
    y = 1220,
    scale = 1.0,
    facing = 1,
    time = 0,
    mood = 'calm',           // 'calm' | 'tired' | 'focused' | 'smiling' | 'scrolling'
    sweaterColor = '#4f6b5e',
    sweaterRib = '#425b50',
    hairColor = '#2b2421',
    hairHighlight = '#6e6660',
    skinLight = '#e8b694',
    skinMid = '#cf9674',
    skinShadow = '#a66e50',
    armAngle = 0.25,         // shoulder angle in radians
    forearmAngle = -0.75,    // elbow bend
    showBrainXray = 0,       // 0..1 translucent cranium window
    headNod = 0,
  } = opts;

  const breath = Math.sin(time * 2.0) * 3.5;
  const blink = getOrganicBlink(time, x * 0.01);

  ctx.save();
  ctx.translate(x, y + breath * 0.6);
  ctx.scale(scale * facing, scale);

  // Soft shoulder & torso (lineless ribbed knit sweater)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-105, 290);
  ctx.bezierCurveTo(-112, 110, -96, -28, -42, -74);
  ctx.quadraticCurveTo(18, -96, 78, -58);
  ctx.bezierCurveTo(118, -16, 114, 130, 102, 290);
  ctx.closePath();
  ctx.fillStyle = getKnitPattern(ctx, sweaterColor, sweaterRib);
  ctx.fill();

  // Soft cylindrical body shading overlay (gives 3D volume without outlines)
  const bodyShade = ctx.createLinearGradient(-105, 0, 115, 0);
  bodyShade.addColorStop(0, 'rgba(10, 12, 14, 0.42)');
  bodyShade.addColorStop(0.55, 'rgba(255, 238, 210, 0.06)');
  bodyShade.addColorStop(1, 'rgba(255, 224, 175, 0.16)');
  ctx.fillStyle = bodyShade;
  ctx.fill();

  // Ribbed collar cuff
  ctx.fillStyle = sweaterRib;
  ctx.beginPath();
  ctx.ellipse(6, -74, 46, 18, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck (anatomical taper with chin shadow)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-30, -68);
  ctx.lineTo(-26, -158);
  ctx.lineTo(36, -152);
  ctx.quadraticCurveTo(32, -98, 42, -68);
  ctx.closePath();
  const neckG = ctx.createLinearGradient(-26, -155, 40, -70);
  neckG.addColorStop(0, skinShadow);
  neckG.addColorStop(0.55, skinMid);
  neckG.addColorStop(1, skinLight);
  ctx.fillStyle = neckG;
  ctx.fill();
  ctx.restore();

  // Head group (realistic side-profile contour: forehead -> brow -> nose -> lips -> chin -> jaw)
  ctx.save();
  const tilt = (mood === 'scrolling' || mood === 'tired' ? 0.16 : 0) + Math.sin(time * 1.1) * 0.02 + headNod;
  ctx.translate(4, -154);
  ctx.rotate(tilt);

  // Cranium & Face profile path
  ctx.beginPath();
  ctx.moveTo(-26, 2);                         // back of neck base
  ctx.bezierCurveTo(-84, -18, -104, -84, -92, -148);  // occiput
  ctx.bezierCurveTo(-78, -222, 18, -242, 74, -196);   // crown to forehead
  ctx.bezierCurveTo(88, -176, 90, -152, 86, -134);    // brow ridge
  ctx.lineTo(106, -98);                       // nose bridge to tip
  ctx.quadraticCurveTo(108, -88, 92, -85);    // underside of nose
  ctx.lineTo(94, -74);                        // upper lip
  ctx.quadraticCurveTo(84, -68, 93, -62);     // mouth cleft to lower lip
  ctx.quadraticCurveTo(92, -46, 86, -34);     // chin curve
  ctx.quadraticCurveTo(64, -14, 18, -8);      // jawline
  ctx.closePath();

  const faceG = ctx.createRadialGradient(48, -110, 12, 0, -105, 138);
  faceG.addColorStop(0, skinLight);
  faceG.addColorStop(0.65, skinMid);
  faceG.addColorStop(1, skinShadow);
  ctx.fillStyle = faceG;
  ctx.fill();

  // Soft airbrush cheek warmth
  const cheekG = ctx.createRadialGradient(54, -82, 4, 54, -82, 34);
  cheekG.addColorStop(0, 'rgba(218, 112, 92, 0.24)');
  cheekG.addColorStop(1, 'rgba(218, 112, 92, 0)');
  ctx.fillStyle = cheekG;
  ctx.beginPath();
  ctx.arc(54, -82, 34, 0, Math.PI * 2);
  ctx.fill();

  // Side-profile eye & subtle eyelid
  const ex = 72;
  const ey = -124;
  ctx.save();
  if (blink > 0.45) {
    ctx.strokeStyle = '#3a241a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 10, ey);
    ctx.quadraticCurveTo(ex, ey + 4, ex + 8, ey);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f6f1eb';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 9.5, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241a15';
    ctx.beginPath();
    ctx.arc(ex + 3.5, ey, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Upper lash shadow
    ctx.strokeStyle = '#2a1c16';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(ex - 10, ey - 1);
    ctx.quadraticCurveTo(ex + 1, ey - 7, ex + 10, ey - 1);
    ctx.stroke();
  }
  // Brow
  ctx.strokeStyle = hairColor;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  const browDrop = mood === 'tired' ? 4 : mood === 'smiling' ? -3 : 0;
  ctx.beginPath();
  ctx.moveTo(ex - 14, ey - 16 + browDrop);
  ctx.quadraticCurveTo(ex + 2, ey - 22 + browDrop * 0.4, ex + 13, ey - 16);
  ctx.stroke();
  ctx.restore();

  // Subtle mouth expression line
  ctx.strokeStyle = 'rgba(92, 46, 36, 0.72)';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'smiling') {
    ctx.moveTo(68, -68);
    ctx.quadraticCurveTo(80, -61, 92, -68);
  } else if (mood === 'tired') {
    ctx.moveTo(70, -64);
    ctx.quadraticCurveTo(80, -69, 91, -66);
  } else {
    ctx.moveTo(70, -67);
    ctx.lineTo(91, -67);
  }
  ctx.stroke();

  // Sculpted hair mass + layered salt-and-pepper strands (lineless)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-36, -24);
  ctx.bezierCurveTo(-98, -36, -112, -115, -96, -168);
  ctx.bezierCurveTo(-76, -238, 28, -252, 84, -196);
  ctx.quadraticCurveTo(56, -172, 16, -172);
  ctx.quadraticCurveTo(-18, -164, -22, -118);
  ctx.quadraticCurveTo(-12, -78, -36, -24);
  ctx.closePath();
  ctx.fillStyle = hairColor;
  ctx.fill();

  // Parallel brushed hair highlights (editorial vector sheen)
  ctx.strokeStyle = hairHighlight;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-78 + i * 16, -168 - i * 4);
    ctx.quadraticCurveTo(-24 + i * 15, -214 + i * 3, 48 + i * 5, -194 + i * 4);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle Ear
  ctx.fillStyle = skinMid;
  ctx.beginPath();
  ctx.ellipse(-10, -96, 14, 22, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 68, 48, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-9, -96, 8, -1.2, 1.5);
  ctx.stroke();

  ctx.restore(); // end head

  // Articulated foreground arm (lineless segmented sleeve + hand)
  ctx.save();
  ctx.translate(-4, -12);
  ctx.rotate(armAngle);
  // Upper sleeve
  ctx.fillStyle = sweaterColor;
  drawRoundRect(ctx, -28, -24, 56, 170, 26);
  ctx.fill();

  // Forearm pivot
  ctx.translate(0, 142);
  ctx.rotate(forearmAngle);
  ctx.fillStyle = sweaterRib;
  drawRoundRect(ctx, -23, -18, 46, 86, 20);
  ctx.fill();
  ctx.fillStyle = skinLight;
  drawRoundRect(ctx, -18, 56, 36, 86, 16);
  ctx.fill();
  // Rounded palm & fingers
  ctx.beginPath();
  ctx.ellipse(2, 148, 22, 18, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Reusable macro close-up hands (lineless soft-shaded segmented fingers — for folding/scrubbing/tapping)
 */
export function drawCloseUpHands(ctx, cx, cy, scale, time, action = 'folding') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const drawSingleHand = (hx, hy, rot, flip = 1) => {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(rot);
    ctx.scale(flip, 1);

    // Forearm & wrist
    const armG = ctx.createLinearGradient(-40, 120, 40, -10);
    armG.addColorStop(0, '#b57b5a');
    armG.addColorStop(1, '#e8b694');
    ctx.fillStyle = armG;
    drawRoundRect(ctx, -38, 12, 76, 220, 28);
    ctx.fill();

    // Palm
    ctx.beginPath();
    ctx.ellipse(0, -10, 48, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 segmented fingers
    for (let f = 0; f < 4; f++) {
      const fx = -34 + f * 22;
      const fl = [68, 82, 76, 58][f];
      ctx.fillStyle = f % 2 === 0 ? '#e8b694' : '#dfa985';
      drawRoundRect(ctx, fx - 9, -46 - fl, 19, fl + 12, 9);
      ctx.fill();
      // Subtle nail highlight
      ctx.fillStyle = 'rgba(255, 240, 228, 0.55)';
      drawRoundRect(ctx, fx - 5, -42 - fl, 11, 13, 4);
      ctx.fill();
    }
    // Thumb
    ctx.save();
    ctx.translate(42, -12);
    ctx.rotate(0.55);
    ctx.fillStyle = '#e5b08d';
    drawRoundRect(ctx, -10, -56, 22, 62, 11);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };

  if (action === 'folding') {
    const glide = Math.sin(time * 2.6) * 28;
    drawSingleHand(-145 + glide * 0.5, 45 - glide * 0.3, 0.42, 1);
    drawSingleHand(145 - glide * 0.5, 35 + glide * 0.3, -0.42, -1);
  } else {
    const scrubX = Math.cos(time * 7.5) * 34;
    const scrubY = Math.sin(time * 7.5) * 24;
    drawSingleHand(-165, 65, 0.3, 1);
    drawSingleHand(95 + scrubX, 20 + scrubY, -0.35, -1);
  }
  ctx.restore();
}
