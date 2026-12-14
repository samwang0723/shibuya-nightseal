"""Three original looping cues. Requires numpy and ffmpeg. No sampled instruments."""
import numpy as np, subprocess as sp
from pathlib import Path
rate=32000
tau=2*np.pi
rng=np.random.default_rng(61023)
out=Path('docs/music')
for name,bpm,bars in [('signal',80,16),('onyx',128,24),('reprieve',72,12)]:
 beat=60/bpm
 n=round(bars*4*beat*rate)
 mix=np.zeros((n,2))
 def add(start,x,pan):
  idx=round(start*beat*rate)
  sig=x[:,None]*np.sqrt([[.5-pan/2,.5+pan/2]])
  end=min(n-idx,len(x))
  mix[idx:idx+end]+=sig[:end]
  if len(x)>end:mix[:len(x)-end]+=sig[end:]
 def play(start,key,d,amp,kind='bow',pan=0):
  t=np.arange(int(rate*d*beat))/rate
  f=440*2**((key-69)/12)
  a=tau*f*t
  env=np.clip((t[-1]-t)*10,0,1)*np.clip(t*98,0,1)
  if kind=='bell':
   z=sum(np.sin(a*h)*np.exp(-t*r)*w for h,r,w in [(1,1.36,.92),(2.004,2.8,.29),(2.99,4,.186),(5.18,9,.144)])
  elif kind=='bow':
   z=0
   for cents in (-.003,.003):
    b=a*(1+cents)+.042*np.sin(33*t+cents*90)
    z+=.5*(np.sin(b)+.31*np.sin(2*b)+.158*np.sin(3*b)+.095*np.sin(4*b))
   z*=np.maximum(0,np.sin(np.pi*t/t[-1]))**.69
  elif kind=='pluck':
   z=(np.sin(a)+np.sin(a*2.01)*.4+np.sin(a*3.02)*.27)*np.exp(-t*6.42)
  elif kind=='pulse':
   z=np.sin(a+.3*np.sin(2*a))*np.exp(-t*10)
  elif kind=='drum':
   z=(np.sin(a+16*(1-np.exp(-t*24)))+.085*rng.normal(size=len(t))*np.exp(-35*t))*np.exp(-t*5.34)
  add(start,z*env*amp,pan)
 for bar in range(bars):
  t=bar*4
  if name=='signal':
   root=[38,38,34,33,38,38,41,36][bar%8]
   for j,p in enumerate([0,7,14,19]):play(t,root+p,5.92,.19/(1+.37*j),pan=.36*(-1)**j)
   for v in range(4):
    play(t+v,root-12,.75,.46,'pulse')
    play(t+v+.28,root,.48,.17,'drum',-.21)
   if bar%2==0:
    for j,key in enumerate([[74,76,69],[72,69,65],[74,77,81],[79,76,69]][bar//2%4]):
     play(t+[0,1.5,3.5][j],key,4,.127,'bell',(-1)**j*.38)
  elif name=='onyx':
   root=[38,38,34,36,38,41,31,33][bar%8]
   for j,key in enumerate([root-12,root+7,root+12,root+(16 if bar%8==7 else 15)]):
    play(t,key,4.89,.24/(1+.48*j),pan=.28*(-1)**j)
   for j in range(8):
    play(t+j*.5,root+[0,12,7,0,12,7,0,19][j],.74,.44 if j in [0,3,6] else .18,'pluck',.27*(-1)**j)
    if j in [0,3,6] or bar%4==3 and j>4:play(t+j*.5,29,1.64,.71,'drum')
    if bar>=6:play(t+j*.5+.25,88, .31,.06,'pulse',-.54)
   if bar%2==0:
    play(t,root+24,7.26,.19)
    play(t+3,root+31,4,.12,'bell',.42)
  else:
   chord=[[38,57,62,65,76],[34,53,57,62,72],[41,57,60,64,69],[36,55,60,64,74],
          [38,53,57,62,69],[34,53,57,62,65],[31,50,55,58,69],[36,55,62,64,67],
          [34,53,57,62,77],[36,52,55,60,76],[38,54,57,62,74],[38,54,57,62,69]][bar]
   for j,key in enumerate(chord):
    play(t,key,6.5,.24/(1+.39*j),pan=.39*(-1)**j)
    play(t+j*.24,key+12 if j<4 else key,5.32,.13 if j<4 else .24,'bell',.19*(-1)**j)
   if bar%2:play(t+2.6,chord[3]+12,5.02,.133,'bell',.3)
 dry=mix.copy()
 for j in range(1,16):
  mix+=np.roll(dry[:,::(-1)**j],round(rate*(.159*j+.03*np.sin(j))),axis=0)*.23*np.exp(-.211*j)
 mix=np.tanh(mix/np.std(mix)*.174)*.735
 guard=rate//5
 data=np.concatenate((mix[-guard:],mix,mix[:guard])).astype('<f4')
 assert np.isfinite(data).all()
 sp.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','pipe:0','-b:a','160k',str(out/(name+'.mp3'))],input=data.tobytes(),check=True)
 print(name,round(n/rate,2))
