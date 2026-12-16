import argparse
import json
import subprocess
from pathlib import Path
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent


def get_duration(audio_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        text=True,
    ).strip()
    return float(out)


def chunk_words(words, max_words=4, max_chars=28):
    phrases = []
    buf = []
    char_len = 0
    for w in words:
        text = w["word"].strip()
        if not text:
            continue
        buf.append({"word": text, "start": round(w["start"], 3), "end": round(w["end"], 3)})
        char_len += len(text) + 1
        ends_punct = text[-1] in ".?!,;:"
        if len(buf) >= max_words or char_len >= max_chars or ends_punct:
            phrases.append({"start": buf[0]["start"], "end": buf[-1]["end"], "words": buf})
            buf = []
            char_len = 0
    if buf:
        phrases.append({"start": buf[0]["start"], "end": buf[-1]["end"], "words": buf})
    return phrases


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lang", choices=["en", "es"], required=True)
    parser.add_argument("--model", default="small")
    args = parser.parse_args()

    audio_path = ROOT / "audio" / f"voiceover_{args.lang}.mp3"
    if not audio_path.exists():
        raise FileNotFoundError(f"Missing {audio_path}")

    duration = get_duration(audio_path)
    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(
        str(audio_path),
        language=args.lang,
        word_timestamps=True,
        vad_filter=True,
    )

    all_words = []
    for seg in segments:
        if seg.words:
            for w in seg.words:
                all_words.append({"word": w.word, "start": float(w.start), "end": float(w.end)})

    phrases = chunk_words(all_words)
    out_path = ROOT / f"captions_{args.lang}.json"
    out_path.write_text(
        json.dumps({"language": args.lang, "duration": round(duration, 4), "phrases": phrases}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"[captions] Extracted {len(phrases)} phrases ({duration:.2f}s) -> {out_path}")


if __name__ == "__main__":
    main()
