import argparse
import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_JSON = ROOT / "config" / "scripts.json"
AUDIO_DIR = ROOT / "audio"


async def synth(lang: str, force: bool = False):
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    out_path = AUDIO_DIR / f"voiceover_{lang}.mp3"
    if out_path.exists() and out_path.stat().st_size > 10000 and not force:
        print(f"[tts] Using existing {out_path} ({out_path.stat().st_size} bytes)")
        return

    data = json.loads(SCRIPTS_JSON.read_text(encoding="utf-8"))
    cfg = data[lang]
    voice = cfg["voice"]
    rate = cfg.get("rate", "+0%")
    pitch = cfg.get("pitch", "+0Hz")
    print(f"[tts] Synthesizing {lang} with {voice} (rate={rate}, pitch={pitch}) -> {out_path}")
    comm = edge_tts.Communicate(cfg["text"], voice=voice, rate=rate, pitch=pitch)
    await comm.save(str(out_path))
    print(f"[tts] Saved {out_path}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lang", choices=["en", "es"], required=True)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    asyncio.run(synth(args.lang, args.force))


if __name__ == "__main__":
    main()
