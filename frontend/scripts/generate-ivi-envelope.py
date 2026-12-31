#!/usr/bin/env python3
"""Extract normalized RMS amplitudes from the actual shipped narration clips.
50-ms centered windows at 25-ms intervals. No speech or audio is generated.
"""
import json, pathlib, subprocess, tempfile, wave, math, struct

ROOT = pathlib.Path(__file__).resolve().parent.parent
STEP = .025
result = {}
with tempfile.TemporaryDirectory() as tmp:
    for clip in sorted((ROOT / "public/ivi-narration").glob("*.m4a")):
        if clip.stem == "arrival": continue
        wav = pathlib.Path(tmp) / (clip.stem + ".wav")
        subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16", str(clip), str(wav)], check=True)
        with wave.open(str(wav), "rb") as audio:
            assert audio.getnchannels() == 1 and audio.getsampwidth() == 2
            rate = audio.getframerate()
            frames = audio.readframes(audio.getnframes())
        samples = struct.unpack("<%dh" % (len(frames)//2), frames)
        stride = round(STEP * rate)
        values = []
        for i in range(0, len(samples), stride):
            window = samples[max(0, i-stride):i+stride]
            values.append(math.sqrt(sum(s*s for s in window)/max(1,len(window))))
        # Fixed reference level, preserving intensity differences among clips.
        result[clip.stem] = [round(100 * min(1, max(0, math.sqrt(max(0, v-85)/6800)))) for v in values]
(ROOT / "src/components/entry/iviNarrationEnvelopes.json").write_text(json.dumps({"step":STEP, "clips":result},separators=(",",":"))+"\n")
