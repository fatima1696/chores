import argparse
import json
import wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SFX_DIR = ROOT / "audio" / "sfx"
SR = 44100


def write_wav(path: Path, samples: np.ndarray):
    clipped = np.clip(samples, -0.98, 0.98)
    stereo = np.stack([clipped, clipped], axis=-1) if clipped.ndim == 1 else clipped
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_ambient(duration: float):
    t = np.linspace(0, duration + 0.5, int((duration + 0.5) * SR), endpoint=False)
    freqs = [146.83, 220.0, 261.63, 329.63]
    sig = sum(
        np.sin(2 * np.pi * f * t) * (0.22 + 0.04 * np.sin(2 * np.pi * (0.08 + i * 0.03) * t))
        for i, f in enumerate(freqs)
    )
    fade_in = np.minimum(1.0, t / 1.2)
    fade_out = np.minimum(1.0, (duration + 0.5 - t) / 1.8)
    return sig * fade_in * fade_out * 0.4


def synth_whoosh(dur=0.42, f0=200.0, f1=880.0):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    env = np.sin(np.pi * t / dur) ** 1.6
    freq = np.linspace(f0, f1, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    noise = np.random.default_rng(42).normal(0, 0.22, len(t))
    return (0.45 * np.sin(phase) + noise) * env * 0.7


def synth_pop():
    dur = 0.16
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    freq = 680.0 + 580.0 * np.exp(-24 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-26 * t) * 0.75


def synth_chime():
    dur = 0.85
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    sig = sum(np.sin(2 * np.pi * f * t) for f in [587.33, 880.0, 1174.66]) / 3.0
    return sig * np.exp(-4.5 * t) * 0.75


def synth_stress_pulse():
    dur = 0.65
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    env = np.sin(np.pi * t / dur) ** 1.4
    return (np.sin(2 * np.pi * 115 * t) * 0.55 + np.sin(2 * np.pi * 172 * t) * 0.25) * env * 0.7


def synth_page_flip():
    dur = 0.28
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    noise = np.random.default_rng(19).normal(0, 0.42, len(t))
    env = np.sin(np.pi * t / dur) ** 1.8
    return noise * env * 0.65


SCENE_CUES = [
    (0.002, "whoosh_in.wav"),
    (0.036, "neural_chime.wav"),
    (0.072, "page_flip.wav"),
    (0.120, "pop_ui.wav"),
    (0.165, "neural_chime.wav"),
    (0.215, "pop_ui.wav"),
    (0.265, "whip_pan.wav"),
    (0.305, "pop_ui.wav"),
    (0.355, "whoosh_in.wav"),
    (0.395, "stress_pulse.wav"),
    (0.455, "whip_pan.wav"),
    (0.500, "pop_ui.wav"),
    (0.540, "whoosh_in.wav"),
    (0.585, "neural_chime.wav"),
    (0.630, "pop_ui.wav"),
    (0.680, "stress_pulse.wav"),
    (0.725, "neural_chime.wav"),
    (0.765, "stress_pulse.wav"),
    (0.815, "whoosh_in.wav"),
    (0.865, "whip_pan.wav"),
    (0.900, "neural_chime.wav"),
    (0.935, "pop_ui.wav"),
    (0.972, "pop_ui.wav"),
]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lang", choices=["en", "es"], required=True)
    args = parser.parse_args()

    SFX_DIR.mkdir(parents=True, exist_ok=True)
    cap_path = ROOT / f"captions_{args.lang}.json"
    cap_data = json.loads(cap_path.read_text(encoding="utf-8"))
    duration = float(cap_data["duration"])

    write_wav(SFX_DIR / f"ambient_pad_{args.lang}.wav", synth_ambient(duration))
    write_wav(SFX_DIR / "whoosh_in.wav", synth_whoosh(0.42, 200, 880))
    write_wav(SFX_DIR / "whip_pan.wav", synth_whoosh(0.26, 360, 1250))
    write_wav(SFX_DIR / "pop_ui.wav", synth_pop())
    write_wav(SFX_DIR / "neural_chime.wav", synth_chime())
    write_wav(SFX_DIR / "stress_pulse.wav", synth_stress_pulse())
    write_wav(SFX_DIR / "page_flip.wav", synth_page_flip())

    cues = [{"file": fname, "time": round(norm * duration, 3)} for norm, fname in SCENE_CUES]
    manifest_path = SFX_DIR / f"sfx_manifest_{args.lang}.json"
    manifest_path.write_text(json.dumps({"duration": duration, "cues": cues}, indent=2), encoding="utf-8")
    print(f"[sfx] Synthesized WAV stems & {len(cues)} cues -> {manifest_path}")


if __name__ == "__main__":
    main()
