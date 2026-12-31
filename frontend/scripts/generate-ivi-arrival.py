#!/usr/bin/env python3
"""Original two-note restrained electric-piano UI cue. No samples or borrowed melody."""
import math, pathlib, struct, subprocess, tempfile, wave, sys
out=pathlib.Path(sys.argv[1]);assert not out.exists()
sr=24000;duration=.8;frames=bytearray();peak=0
def fade(x):return .5-.5*math.cos(math.pi*max(0,min(1,x)))
def tone(t,f):
    if t<0:return 0
    return fade(t/.045)*math.exp(-t/.25)*(math.sin(2*math.pi*f*t+.16*math.exp(-t/.13)*math.sin(2*math.pi*f*2*t))+.13*math.exp(-t/.16)*math.sin(2*math.pi*2*f*t)+.04*math.exp(-t/.095)*math.sin(2*math.pi*3*f*t))
for i in range(round(sr*duration)):
    t=i/sr
    # Quiet ascending major-third, middle register. One short gesture.
    x=(tone(t,293.6648)*.88+tone(t-.23,369.9944)*.76)*fade((duration-t)/.19)*.06
    peak=max(peak,abs(x));frames.extend(struct.pack('<h',round(x*32767)))
with tempfile.TemporaryDirectory() as temp:
    src=pathlib.Path(temp)/'cue.wav'
    with wave.open(str(src),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(frames)
    subprocess.run(['afconvert','-f','m4af','-d','aac','-b','48000',str(src),str(out)],check=True)
print(f'{out}: {duration:.2f}s, peak {20*math.log10(peak):.1f} dBFS')
