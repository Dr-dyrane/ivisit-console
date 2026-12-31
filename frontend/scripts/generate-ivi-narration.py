#!/usr/bin/env python3
"""Render first-party Ivi onboarding prompts with Kelvin's documented local Kokoro voice.

Requires locally installed kokoro-onnx and soundfile, licensed v1.0 model and
voices bundle, and macOS afconvert. Model files are not committed to Console.
No provider calls, user data, or third-party music. The ambient welcome cue is
original procedural filtered noise, deliberately non-musical and never looped.
"""
import argparse,json,pathlib,subprocess,tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro


def trim(samples):
    samples=np.asarray(samples,dtype=np.float32).reshape(-1)
    good=np.flatnonzero(np.abs(samples)>0.004)
    if good.size: return samples[max(0,good[0]-720):min(len(samples),good[-1]+1800)]
    return samples


def air_bloom(length,sr):
    # A single quiet airy swell: filtered seeded noise, not notes or melody.
    rng=np.random.default_rng(4129)
    t=np.arange(length)/sr
    white=rng.normal(0,1,length)
    freq=np.fft.rfftfreq(length,1/sr)
    taper=np.exp(-.5*((np.log(np.maximum(freq,1)/420))/.92)**2)
    hue=np.fft.irfft(np.fft.rfft(white)*taper,n=length)
    hue=hue/(np.std(hue)+1e-9)
    env=np.sin(np.pi*np.clip(t/2.5,0,1))**2
    return (hue*env*.0038).astype(np.float32)


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--model',required=True);parser.add_argument('--voices',required=True);parser.add_argument('--output',required=True);args=parser.parse_args()
    manifest=json.loads((pathlib.Path(__file__).resolve().parent.parent/'src/components/entry/iviOnboardingNarration.json').read_text())
    out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
    k=Kokoro(args.model,args.voices)
    with tempfile.TemporaryDirectory() as temp:
        for prompt,clip in manifest.items():
            if clip=='welcome':
                # “Ivy” in the phonetic input yields the spoken pronunciation Ivi.
                first,sr=k.create('Hi, I’m Ivy.',voice='af_heart',speed=.93,lang='en-us')
                second,sr2=k.create('What’s your name?',voice='af_heart',speed=.93,lang='en-us');assert sr==sr2==24000
                data=np.concatenate((np.zeros(int(sr*.23),dtype=np.float32),trim(first),np.zeros(int(sr*.25),dtype=np.float32),trim(second),np.zeros(int(sr*.2),dtype=np.float32)))
                data=data+air_bloom(len(data),sr)
            else:
                samples,sr=k.create(prompt,voice='af_heart',speed=.94,lang='en-us');assert sr==24000
                data=np.concatenate((np.zeros(int(sr*.09),dtype=np.float32),trim(samples),np.zeros(int(sr*.12),dtype=np.float32)))
            wave=pathlib.Path(temp)/(clip+'.wav');target=out/(clip+'.m4a')
            assert not target.exists(),f'Refusing to overwrite {target}'
            sf.write(wave,np.clip(data,-.95,.95),sr,subtype='PCM_16')
            subprocess.run(['afconvert','-f','m4af','-d','aac','-b','48000',str(wave),str(target)],check=True)
            print(f'{clip}: {len(data)/sr:.2f}s ({target.stat().st_size} bytes)',flush=True)

if __name__=='__main__':main()
