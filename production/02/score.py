"""Stereo sound design for the 9.5 s blackout previs. Run from repo root."""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
rate=48000
t=np.arange(int(9.5*rate))/rate
mix=np.zeros((len(t),2))
rng=np.random.default_rng(265)
def S(x):return np.clip(x,0,1)
def win(a,b,attack=.1,decay=.12):return S((t-a)/attack)*S((b-t)/decay)
def sine(h):return np.sin(np.cumsum(h+np.zeros_like(t))*2*np.pi/rate)
def noise(lo,hi):
 a=sosfilt(butter(3,[lo,hi],fs=rate,btype='bandpass',output='sos'),rng.normal(size=len(t)))
 return a/(np.std(a)+1e-10)
def layer(a,pan=0):mix[:]+=np.stack([a*(1-pan)**.5,a*(1+pan)**.5],axis=1)
def zap(a,h,g,tau,pan=0):layer(sine(h)*g*np.exp(-np.maximum(t-a,0)/tau)*S((t-a)/.004),pan)
def clip(name,start,dur,amp):
 v=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i','docs/voice/'+name+'.mp3','-f','f32le','-ar','48000','-ac','1','-']),np.float32)
 z=np.zeros_like(t);a=int(rate*start);n=min(len(v),len(t)-a);z[a:a+n]=v[:n]
 layer(z*win(start,start+dur,.012,.035)*amp)
 for shift,f,pan in [(.058,.1,.53),(.137,.07,-.45),(.247,.044,.36)]:layer(np.roll(z,int(rate*shift))*f*amp,pan)
layer(noise(29,95)*.061*win(0,3.62,.17,1.4))
for d in [-1,1]:
 layer(noise(115,1300)*.014*win(0,3.51,.12,.75),d*.78)
 layer(noise(100,420)*.009*win(3.8,9.5,.85,.57),d*.85)
 layer(sine(121+d*.63)*.009*win(0,3.51,.17,.03),d*.5)
for a in [.21,.34,.99,1.12,1.82,1.95,2.76,2.94]:
 zap(a,94,.123,.08,.28)
 layer(noise(96,940)*.046*win(a,a+.19,.013,.179),-.16)
b=S((t-2.02)/1.37)
layer((sine(676-350*b+6*np.sin(32*t))*.042+sine(2078-1190*b)*.017+noise(1220,3030)*.031)*win(2.04,3.52,.3,.27))
layer(sine(141-113*b)*win(2.03,3.69,.08,.32)*.088)
for a in [2.1,2.83,3.37]:
 layer(noise(370,8700)*win(a,a+.18,.007,.17)*.039,.5)
zap(2.07,57,.35,.33);zap(3.49,47,.28,.24)
layer(noise(560,4300)*win(3.43,3.574,.01,.091)*.116)
clip('stop',.62,2.87,1.31)
for a in [4.52,4.797]:
 zap(a,222,.16,.079,-.65);layer(noise(440,2130)*win(a,a+.112,.005,.111)*.044,-.68)
layer(noise(1220,7200)*.05*win(6.19,6.33,.003,.12),.58)
zap(6.23,913,.05,.04,.55)
for k in [39.2,40.0,58.73,117.62,176.27]:layer(sine(k)*win(3.84,9.5,2.3,.82)*.038)
clip('light',6.94,2.21,1.6)
mix*=win(0,9.5,.06,.45)[:,None]
write(sys.argv[1],rate,(np.tanh(mix*1.58)*30300).astype('int16'))
