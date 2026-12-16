# Chores, Dopamine & The Brain — 23-Scene Lineless 2.5D Documentary Reel (EN + ES)

Built on a **Lineless Soft-Gradient Vector + Side-Profile Puppet** architecture (zero Three.js, zero watercolor plates, zero thick black cartoon outlines) with word-locked EN/ES scene timing for fast, repeatable GitHub Actions rendering.

## Key Features
- **Lineless Editorial Visuals:** Soft gradients, sunlit windowpane wall shadows, ribbed-knit sweater patterns, multi-plane parallax (`0.35x` bg / `1.0x` mid / `1.35x` fg), and circular magnifying-lens cutaways.
- **23 Word-Locked Scenes (`src/scenes.js`):** Automatically locks each cut to spoken cues in `captions_en.json` and `captions_es.json` so neither language drifts.
- **Minimalist Captions (`src/captions.js`):** Muted warm-white phrases popping to bold white on the active word with a subtle architectural highlight box on key emphasis words.
- **Bilingual Auto-TTS & SFX (`scripts/`):** Auto-synthesizes `en-US-BrianNeural` and `es-ES-AlvaroNeural`, extracts word timestamps with `faster-whisper`, and mixes 23 procedural SFX cues + `-26 dB` ambient pad.

## Run on GitHub
1. Unzip `chores-dopamine-lineless-reel.zip` and push all files (including `.github/workflows/render.yml`) to GitHub.
2. Open **Actions → Render 23-Scene Lineless 2.5D Reel (EN + ES) → Run workflow**.
3. Download **`chores-dopamine-lineless-en`** and **`chores-dopamine-lineless-es`** from Artifacts.
