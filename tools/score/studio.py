"""Small offline sample player/mixer. No instrument downloads at game runtime."""
from pathlib import Path
import subprocess, hashlib, math, re, warnings
from functools import lru_cache
import numpy as np
from scipy.io import wavfile
from scipy import signal

HOME=Path(__file__).resolve().parent
OUT=HOME.parents[1]/'docs'/'music'
RATE=44100
TAU=math.tau
BANK={}
DRUMS={'boom':'BDrumNewhit_v6','low':'BDrumNewhit_v4','snare':'Snare2','iron':'BrakeDrum','wood':'LogDrumLo','stick':'LogDrumHi','tom':'Timpani3'}
VOICES={'pno':'UR1','hp':'KSHarp','vc':'susvib','vn':'VlnEns_susVib','fl':'LDFlute','hn':'MOHorn','pz':'pizzT','sp':'spic','vs':'VlnEns_Spic','tr':'trem','gl':'glock'}
BOW=('vc','vn','fl','hn','tr')
def bank(folder):
    for record in (HOME/'samples.tsv').read_text().splitlines():
        sha,path=record.split('\t')
        p=folder/Path(path).name
        if hashlib.sha256(p.read_bytes()).hexdigest()!=sha:raise ValueError(p)
        for name,prefix in {**DRUMS,**VOICES}.items():
            if not p.name.startswith(prefix):continue
            note=60
            if name in VOICES:
                letter,sharp,octave=re.search(r'_([A-G])(#?)(\d)',p.name).groups()
                note=12*(int(octave)+(1 if name in ('pno','hp') else 2))+'C D EF G A B'.index(letter)+len(sharp)
            BANK.setdefault(name,{}).setdefault(note,[]).append(p)

def filt(y,edge,mode='lowpass',n=2):
    return signal.sosfilt(signal.butter(n,edge,btype=mode,fs=RATE,output='sos'),y).astype('f')
def rms(a):return float(np.sqrt(np.mean(a*a)))
def normalize(a):
    # Reference level of an active 90 ms window, keeping transient differences.
    energy=np.convolve(np.mean(a[:len(a)//441*441].reshape(-1,441)**2,axis=1),np.ones(9)/9)
    return a/max(np.max(abs(a))*.155,np.sqrt(energy.max()),1e-10)
@lru_cache(96)
def load(path):
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',wavfile.WavFileWarning)
        sr,w=wavfile.read(path)
    w=w.astype('f')
    if w.ndim>1:w=w.mean(axis=1)
    w=w[max(0,np.argmax(abs(w)>.04*np.max(abs(w)))-int(.011*sr)):]
    w=w/np.max(abs(w))
    return sr,w

@lru_cache(192)
def sample(name,pitch,take):
    choices=BANK[name]
    key=min(choices,key=lambda n:abs(n-pitch))
    sr,a=load(choices[key][take%len(choices[key])])
    ratio=2**((pitch-key)/12)*sr/RATE
    # Slightly sharpen the old harp, tuned around 438 Hz.
    if name=='hp':ratio*=1.004
    if ratio>1.07:a=signal.sosfilt(signal.butter(5,.92/ratio,output='sos'),a)
    w=np.interp(np.arange(0,len(a)-1,ratio),np.arange(len(a)),a).astype('f')
    w=filt(w,31,'highpass')
    if name in ('pno','vn','sp','vs','gl','tr','hp','wood','stick','snare'):
        w=filt(w,{'pno':3900,'gl':4800,'hp':6300,'snare':6200,'tr':3700}.get(name,7400))
    return normalize(w).astype('f')

@lru_cache(100)
def synth(name,midi):
    length={'pulse':.88,'sub':5,'mist':6,'kick':.7,'skin':1.3,'dust':.16,'wash':3.8,'mallet':3.5,'spark':2.6}[name]
    t=np.arange(int(RATE*length))/RATE
    z=TAU*440*2**((midi-69)/12)*t
    noise=np.random.default_rng(1024+int(midi)).normal(size=len(t))
    if name=='sub':y=np.sin(z)+.28*np.sin(2*z)+.13*np.sin(3*z+.1)
    if name=='pulse':
        y=sum(np.sin(z*i)*np.exp(-t*3.9*i)/i**.78 for i in range(1,9))
    if name=='mist':
        y=sum(np.sin(z*r+.8*np.sin(t*(i+1))+.7*i)/(i+1)**.82 for i,r in enumerate([1,1.002,2,.998,3.002,2.005]))
    if name=='mallet' or name=='spark':
        y=sum(np.sin(z*r)*np.exp(-t*k)*w for r,k,w in [(1,1.78,1),(2.002,3,.43),(3.02,4.4,.28 if name=='mallet' else .69),(5.47,11,.24),(7,27,.24)])
    if name=='wash':
        y=filt(noise,3400)*np.sin(np.pi*t/length)**2
    if name=='dust':
        y=filt(noise,5500,'highpass')*np.exp(-t*47)
    if name in ('kick','skin'):
        y=np.sin(z+TAU*2.4*(1-np.exp(-t*42))) * np.exp(-t*6.5)
        y+=.3*np.sin(z*1.51+3*(1-np.exp(-t*25)))*np.exp(-t*9.8)
        y+=.18*noise*np.exp(-t*118)
        if name=='skin':
            y+=.61*np.sin(z*2.21)*np.exp(-t*8)+.41*np.sin(z*2.98)*np.exp(-t*11)
            y+=filt(noise,[160,1500],'bandpass')*np.exp(-t*18)*2.4
        y=np.tanh(1.32*y)
    return normalize(y).astype('f')

def busadd(dest,a,i,pan):
    i%=len(dest)
    left,right=np.sqrt([1-pan,1+pan])
    for part,at in [(a[:len(dest)-i],i),(a[len(dest)-i:],0)]:
        dest[at:at+len(part),0]+=part*left
        dest[at:at+len(part),1]+=part*right

class Song:
    def __init__(self,name,bpm,meter,bars,room=3):
        self.name=name
        self.bpm=bpm
        self.unit=60/bpm
        self.bars=bars
        self.meter=meter
        self.room=room
        self.rng=np.random.default_rng(sum(name.encode()))
        self.main=np.zeros((round(bars*meter*self.unit*RATE),2),'f')
        self.send=np.zeros_like(self.main)
        self.take={}
    def play(self,name,beat,note,length,level,pan=None,wet=None,*,echo=0,reverse=False):
        if level<=0 or note is None:return
        tag=(name,note)
        take=self.take.get(tag,0);self.take[tag]=take+1
        a=sample(name,note,take) if name in BANK else synth(name,note)
        if pan is None:pan={'vc':.24,'vn':-.33,'fl':-.1,'sp':.24,'vs':-.29,'hn':.12,'hp':.16,'pno':-.14}.get(name,0)
        soft=name in BOW or name=='mist'
        strike=name in ('kick','skin','sub','pulse','dust')
        if wet is None:wet=.06 if strike else .35 if name in DRUMS else .59 if soft else .48
        dur=length*self.unit
        att=min(dur*.34,{'sub':.041,'mist':.63,'vc':.29,'vn':.32,'tr':.15,'hn':.16,'fl':.083,'gl':.007,'pno':.006}.get(name,.0018))
        rel=min(dur*.52,.47 if soft else .11 if strike else .36)
        u=a[:round((dur+rel)*RATE)].copy()
        for n,view in [(att,u),(rel,u[::-1])]:
            k=min(len(u),max(2,round(n*RATE)))
            view[:k]*=np.sin(np.linspace(0,np.pi/2,k))**2
        if reverse:u=u[::-1]
        v=self.rng.uniform(.945,1.045)
        u*=level*v
        if not strike:pan+=self.rng.uniform(-.07,.07)
        i=round((beat*self.unit+self.rng.uniform(-.009,.009)*(not strike)-att*.39)*RATE)
        busadd(self.main,u,i,pan)
        if wet:busadd(self.send,u*wet,i,pan)
        if echo:
            for j in (1,2,3):
                busadd(self.main,u*(echo*.46**(j-1)),i+round(self.unit*.75*RATE*j),(.48 if j%2 else -.5))
    def line(self,name,beat,events,level,shift=0,**kw):
        for t,key,d,*accent in events:
            self.play(name,beat+t,key+shift,d,level*(accent or [1])[0],**kw)
    def chords(self,beat,pitches,dur,gain):
        for j,n in enumerate(pitches):
            self.play('vc' if n<58 else 'vn',beat+j*.039,n,dur,gain/(1+j*.15),pan=[.24,-.29,-.04,.45][j%4])
    def mix(self):
        s=self.main
        # Circular hall response, wrapping both early reflections and the diffuse tail.
        for i in [0,1]:
            t=np.arange(int(RATE*self.room))/RATE
            ir=filt(self.rng.normal(size=len(t)),[165,5700],'bandpass')*np.exp(-t*6.7/self.room)
            ir[:1350]=0
            ir*=.88/np.linalg.norm(ir)
            for k in range(8):
                ir[self.rng.integers(1090,5300)]+=(.26-.018*k)*(-1)**k
            r=signal.oaconvolve(self.send[:,i]*.7+self.send[:,1-i]*.3,ir.astype('f'))
            s[:,i]+=r[:len(s)]
            s[:len(r)-len(s),i]+=r[len(s):]
            # Run the high pass from the previous bar to avoid a filter-start bump.
            x=filt(np.r_[s[-RATE:,i],s[:,i]],29,'highpass')
            # First-order low and high shelves retain the attack on small speakers.
            x-=.26*filt(x,97,n=1)
            x+=.38*filt(x,3200,'highpass',n=1)
            s[:,i]=x[RATE:]
        s/=rms(s)
        s=np.tanh(s*.19).astype('f')
        return s
    def write(self):
        # MP3 gets identical periodic context on both sides of the loop.
        audio=np.roll(self.mix(),int(.252*RATE),axis=0)
        dur=len(audio)/RATE
        guard=RATE//5
        pcm=np.concatenate((audio[-guard:],audio,audio[:guard])).tobytes()
        cmd=['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(RATE),'-ac','2','-i','-']
        read=subprocess.run(cmd+['-af','ebur128=peak=true','-f','null','-'],input=pcm,capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
        lufs=float(re.search(r'I:\s+([\d.-]+)',read)[1])
        peak=float(re.search(r'Peak:\s+([\d.-]+)',read)[1])
        gain=min(-18.8-lufs,-1.8-peak)
        subprocess.run(cmd+['-loglevel','error','-af',f'volume={gain}dB','-c:a','libmp3lame','-b:a','160k','-metadata','artist=夜行｜澀谷封魔錄','-y',str(OUT/(self.name+'.mp3'))],input=pcm,check=True)
        print(self.name,round(dur,3),'s',round(lufs+gain,1),'LUFS',round(peak+gain,1),'dBTP',flush=True)
