"""Edit the original Sound session into the game's loops and one-shots.
Optional rebuild only. Requires NumPy, imageio-ffmpeg and the local source WAVs.
"""
import sys
import wave
from pathlib import Path
import numpy as np
import subprocess
import imageio_ffmpeg

root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'AppData/Local/MasqueOfBlood/recordings'
masters=src.parent/'masters'
masters.mkdir(parents=True,exist_ok=True)
rate=48000
def samples(s): return round(s*rate)
def read(name):
    with wave.open(str(src/(name+'.wav')),'rb') as f:
        assert (f.getframerate(),f.getnchannels(),f.getsampwidth())==(rate,2,2)
        return np.frombuffer(f.readframes(f.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
def export(name,x,bitrate=128):
    out=root/'public/audio'/(name+'.mp3')
    path=masters/(name+'.wav')
    assert np.isfinite(x).all() and abs(x).max()<.99
    with wave.open(str(path),'wb') as w:
        w.setparams((2,2,rate,0,'NONE','NONE'))
        w.writeframes((x*32767).astype('<i2').tobytes())
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-loglevel','error','-i',str(path),'-c:a','libmp3lame','-b:a',str(bitrate)+'k',str(out)],check=True)
    rendered=subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-i',str(out),'-f','f32le','-'])
    decoded=np.frombuffer(rendered,'<f4').reshape(-1,2)
    assert len(decoded)==len(x) and abs(decoded).max()<1
    peak=abs(decoded).max()
    print(name,round(len(x)/rate,2),'s',round(float(20*np.log10(peak)),2),'dB peak',round(float(20*np.log10(decoded.std())),2),'dB rms')
def loop(name,file,start,length,overlap,rotate=0):
    # Crossfade aligned bars at the source, then rotate to the musical pickup.
    raw=read(file)
    w=samples(overlap)
    i=samples(start)
    n=samples(length)
    x=raw[i:i+n].copy()
    u=np.linspace(0,np.pi/2,w)[:,None]
    x[:w]=x[:w]*np.sin(u)+raw[i+n:i+n+w]*np.cos(u)
    x=np.roll(x,-samples(rotate),axis=0)
    x*=min(.113/x.std(),.79/abs(x).max())
    export(name,x)
loop('velvet','VelvetFloor',.12,80/3,.45,9.80)
loop('dance','LastDance',.30,80/3,.45,10.23)
loop('court','BloodCourt',11.73,20,.26,.15)
loop('breath','HeldBreath',.32,7,.52,.63)
def cut(name,file,start,end,tail,level=.76,attack=.002):
    x=read(file)[samples(start):samples(end)].copy()
    x[:samples(attack)]*=np.linspace(0,1,samples(attack))[:,None]
    x[-samples(tail):]*=np.linspace(1,0,samples(tail))[:,None]**1.5
    export(name,x*(level/abs(x).max()),128)
cut('sweep','MasqueFoley',.177,.57,.12)
cut('clasp','MasqueFoley',2.109,2.256,.052)
cut('latch','MasqueFoley',7.987,8.58,.19)
cut('marble','Vault',.143,1.87,.54)
cut('shards','Chandelier',.092,1.55,.42)
cut('organ','Gala',0,4.08,1.28,.61,.012)
cut('coronation','Gala',32.98,37.94,1.14,.73,.04)
cut('vial','VialDrop',.236,.49,.095,.70,.003)
cut('air','Drape',.081,.94,.24,.69,.024)
