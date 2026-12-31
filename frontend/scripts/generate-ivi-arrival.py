#!/usr/bin/env python3
"""Original gentle bowl and harp-like harmonic, no samples or melodic hook.
A separate 1.2s cue with a clean fade. No provider calls or noise."""
import argparse, math, pathlib, struct, subprocess, tempfile, wave
p=argparse.ArgumentParser();p.add_argument('output');args=p.parse_args()
output=pathlib.Path(args.output);assert not output.exists()
sr=24000; duration=1.2
frames=bytearray();peak=0
for i in range(round(sr*duration)):
    t=i/sr
    def fade(length):return .5-.5*math.cos(math.pi*min(1,max(0,length)))
    # A softly struck bowl's slightly inharmonic partials decay independently.
    bowl=fade(t/.045)*sum(a*math.exp(-t/d)*math.sin(2*math.pi*f*t) for f,a,d in [(293.66,.49,.8),(807.4,.11,.30),(1351.0,.035,.18),(440.0,.15,.60)])
    # A muted harp harmonic, a single consonant pitch, no motif or melody.
    h=max(0,t-.10)
    harp=fade(h/.022)*sum(a*math.exp(-h/d)*math.sin(2*math.pi*f*h) for f,a,d in [(587.32,.23,.28),(1174.64,.075,.14),(1761.96,.015,.09)])
    sample=(bowl+harp)*fade((duration-t)/.35)*.115
    peak=max(peak,abs(sample));frames.extend(struct.pack('<h',round(sample*32767)))
with tempfile.TemporaryDirectory() as temp:
    src=pathlib.Path(temp)/'arrival.wav'
    with wave.open(str(src),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(frames)
    subprocess.run(['afconvert','-f','m4af','-d','aac','-b','48000',str(src),str(output)],check=True)
print(f'{output.name}: {duration:.2f}s, peak {20*math.log10(peak):.1f} dBFS, {output.stat().st_size} bytes')
