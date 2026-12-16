import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = cleanUrl === '/' ? '/index.html' : cleanUrl;
      const fullPath = path.normalize(path.join(rootDir, rel));
      if (!fullPath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      fs.readFile(fullPath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

function measureDuration(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  const dur = parseFloat(out);
  if (!Number.isFinite(dur) || dur <= 0) throw new Error(`Invalid duration: ${out}`);
  return dur;
}

function buildMixedAudio(lang, voiceoverPath, duration) {
  const sfxDir = path.join(__dirname, 'audio', 'sfx');
  const manifestPath = path.join(sfxDir, `sfx_manifest_${lang}.json`);
  const ambientPath = path.join(sfxDir, `ambient_pad_${lang}.wav`);
  const outMaster = path.join(__dirname, 'audio', `mixed_master_${lang}.wav`);

  if (!fs.existsSync(manifestPath) || !fs.existsSync(ambientPath)) {
    return voiceoverPath;
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const validCues = (manifest.cues || []).filter(
    (c) => fs.existsSync(path.join(sfxDir, c.file)) && Number(c.time) >= 0 && Number(c.time) < duration
  );

  const inputArgs = ['-y', '-i', voiceoverPath, '-i', ambientPath];
  const filterLines = [
    `[0:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.0[vo]`,
    `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=-26dB[pad]`,
  ];
  const mixLabels = ['[vo]', '[pad]'];

  validCues.forEach((cue, idx) => {
    const inIdx = idx + 2;
    const delayMs = Math.max(0, Math.round(Number(cue.time) * 1000));
    inputArgs.push('-i', path.join(sfxDir, cue.file));
    filterLines.push(
      `[${inIdx}:a]aresample=44100,aformat=channel_layouts=stereo,volume=-15dB,adelay=${delayMs}|${delayMs}[s${idx}]`
    );
    mixLabels.push(`[s${idx}]`);
  });

  const totalInputs = mixLabels.length;
  filterLines.push(
    `${mixLabels.join('')}amix=inputs=${totalInputs}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[outa]`
  );

  execFileSync(
    'ffmpeg',
    [...inputArgs, '-filter_complex', filterLines.join(';'), '-map', '[outa]', '-t', duration.toFixed(4), '-ar', '44100', '-ac', '2', outMaster],
    { stdio: 'inherit' }
  );
  return outMaster;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--serve')) {
    const { url } = await startStaticServer(__dirname);
    console.log(`[dev] Serving at ${url}/index.html?lang=en`);
    return;
  }

  const langIdx = args.indexOf('--lang');
  const lang = langIdx !== -1 && args[langIdx + 1] === 'es' ? 'es' : 'en';
  const isPreview = args.includes('--preview');

  const voiceoverPath = path.join(__dirname, 'audio', `voiceover_${lang}.mp3`);
  const outputMp4 = path.join(__dirname, `output_${lang}.mp4`);
  const duration = measureDuration(voiceoverPath);
  const audioMaster = isPreview ? voiceoverPath : buildMixedAudio(lang, voiceoverPath, duration);

  const { server, url } = await startStaticServer(__dirname);
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--font-render-hinting=none',
      ],
    });
    const context = await browser.newContext({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('[pageerror]', e));

    await page.goto(`${url}/index.html?lang=${lang}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__READY__ === true, null, { timeout: 30000 });

    if (isPreview) {
      const previewDir = path.join(__dirname, 'preview');
      fs.mkdirSync(previewDir, { recursive: true });
      for (const norm of [0.02, 0.18, 0.46, 0.56, 0.84, 0.98]) {
        const t = norm * duration;
        await page.evaluate((sec) => window.setTime(sec), t);
        const outPng = path.join(previewDir, `preview_${lang}_${Math.round(norm * 100)}.png`);
        await page.screenshot({ path: outPng, type: 'png' });
        console.log(`[preview] Saved ${outPng}`);
      }
      return;
    }

    const totalFrames = Math.ceil(duration * FPS);
    console.log(`[render:${lang}] Duration=${duration.toFixed(3)}s -> ${totalFrames} frames @ ${FPS}fps`);

    const ffmpeg = spawn(
      'ffmpeg',
      [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(FPS),
        '-i', '-',
        '-i', audioMaster,
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '16',
        '-pix_fmt', 'yuv420p',
        '-r', String(FPS),
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        '-movflags', '+faststart',
        outputMp4,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] }
    );

    const done = new Promise((resolve, reject) => {
      ffmpeg.on('error', reject);
      ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exit ${code}`))));
    });

    for (let f = 0; f < totalFrames; f++) {
      const t = f / FPS;
      await page.evaluate((sec) => window.setTime(sec), t);
      const jpg = await page.screenshot({ type: 'jpeg', quality: 96 });
      if (!ffmpeg.stdin.write(jpg)) {
        await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
      }
      if (f % 180 === 0 || f === totalFrames - 1) {
        console.log(`[render:${lang}] Frame ${f + 1}/${totalFrames} (t=${t.toFixed(2)}s)`);
      }
    }

    ffmpeg.stdin.end();
    await done;
    console.log(`[render:${lang}] Done -> ${outputMp4}`);
  } finally {
    try { if (browser) await browser.close(); } catch (_) {}
    try { server.close(); } catch (_) {}
  }
}

main().catch((err) => {
  console.error('[render] Fatal:', err);
  process.exit(1);
});
