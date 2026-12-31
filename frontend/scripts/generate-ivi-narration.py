#!/usr/bin/env python3
"""Render first-party Ivi onboarding prompts with Kelvin's documented local Kokoro voice.

Requires locally installed kokoro-onnx and soundfile, licensed v1.0 model and
voices bundle, and macOS afconvert. Model files are not committed to Console.
No provider calls, user data, music, or sound effects. The welcome is clean voice.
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


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--model',required=True);parser.add_argument('--voices',required=True);parser.add_argument('--output',required=True);parser.add_argument('--clip');parser.add_argument('--welcome-speed',type=float,default=.84);args=parser.parse_args()
    manifest=json.loads((pathlib.Path(__file__).resolve().parent.parent/'src/components/entry/iviOnboardingNarration.json').read_text())
    out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
    k=Kokoro(args.model,args.voices)
    with tempfile.TemporaryDirectory() as temp:
        for prompt,clip in manifest.items():
            if args.clip and clip != args.clip: continue
            if clip=='welcome':
                # “Ivy” in the phonetic input yields the spoken pronunciation Ivi.
                speed=args.welcome_speed
                hi,sr=k.create('Hi.',voice='af_heart',speed=speed,lang='en-us')
                name,sr2=k.create('I’m Ivy.',voice='af_heart',speed=speed,lang='en-us')
                question,sr3=k.create('What’s your name?',voice='af_heart',speed=speed,lang='en-us');assert sr==sr2==sr3==24000
                # Quiet intentional cadence, explicit natural pauses; no audio effects.
                data=np.concatenate((np.zeros(int(sr*.20),dtype=np.float32),trim(hi),np.zeros(int(sr*.30),dtype=np.float32),trim(name),np.zeros(int(sr*.53),dtype=np.float32),trim(question),np.zeros(int(sr*.22),dtype=np.float32)))
            else:
                samples,sr=k.create(prompt,voice='af_heart',speed=.94,lang='en-us');assert sr==24000
                data=np.concatenate((np.zeros(int(sr*.09),dtype=np.float32),trim(samples),np.zeros(int(sr*.12),dtype=np.float32)))
            wave=pathlib.Path(temp)/(clip+'.wav');target=out/(clip+'.m4a')
            assert not target.exists(),f'Refusing to overwrite {target}'
            sf.write(wave,np.clip(data,-.95,.95),sr,subtype='PCM_16')
            subprocess.run(['afconvert','-f','m4af','-d','aac','-b','48000',str(wave),str(target)],check=True)
            print(f'{clip}: {len(data)/sr:.2f}s ({target.stat().st_size} bytes)',flush=True)

if __name__=='__main__':main()
