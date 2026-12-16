"""Render English or dispatch either Chinese locale to the shared track."""
from pathlib import Path
import sys, re, json, subprocess
import numpy as np
import onnxruntime as ort
from scipy.signal import butter, sosfilt

ort.disable_telemetry_events()
HERE=Path(__file__).resolve().parent
models=Path(sys.argv[1])
lang=sys.argv[2]
if lang in ('zh-Hans','zh-Hant'):
    keys=sys.argv[3:] or [row.split()[0] for row in (HERE/'takes.txt').read_text().splitlines() if row and not row.startswith('#')]
    subprocess.run([sys.executable,HERE/'mandarin.py',models,*keys],check=True)
    sys.exit(0)
assert lang=='en'
out=HERE.parents[1]/'docs/voice'/lang
out.mkdir(exist_ok=True)
# English voice and per-character sample-rate ratio.
cast={
 'hero':('am_fenrir',.994),
 'oda':('am_michael',.95),
 'abbot':('am_onyx',.88),
 'master':('am_adam',.845),
 'satsuki':('af_heart',.97),
 'yuta':('af_sky',1.108),
 'station':('af_alloy',1.0),
 'runner':('am_puck',1.03),
 'child':('af_bella',1.1),
 'mother':('af_nicole',.935)
}
def phones(phrase):
    phrase=phrase.replace('...','…')
    assert not set(phrase)-vocab.keys(),(phrase,set(phrase)-vocab.keys())
    return [vocab[c] for c in phrase]
def generate(tokens,voice,speed):
    embedding=np.fromfile(base/'voices'/(voice+'.bin'),np.float32).reshape(-1,256)[len(tokens)]
    x=session.run(None,dict(input_ids=np.array([[0]+tokens+[0]],np.int64),style=embedding[None,:],speed=np.array([speed],np.float32)))[0].ravel()
    audible=np.where(abs(x)>.007)[0]
    x=x[max(0,audible[0]-1400):audible[-1]+2200]
    fade=np.arange(len(x))/480
    return x*np.minimum(1,np.minimum(fade,fade[::-1]))
def take(key,actor,cut,pace,text):
    voice,pitch=cast[actor]
    if actor=='master':pitch=.92
    if key=='borrowed':pitch*=.96
    radio=key in ('radioEcho','bell','shop','stop','arrive','last','uPilot','uCall')
    tail=.28 if actor=='master' or key in ('son','ghost','radioEcho') else .14 if actor=='abbot' else .03
    speed=pace/pitch
    rate=round(24000*pitch)
    chunks=[phones(p.strip()) for p in text.split('~')]
    gap=.37 if key in ('brother','uName','uKnock','departed','heroReply','ghost') else .21
    budget=cut-.17-tail
    for attempt in range(2):
        samples=[]
        for i,chunk in enumerate(chunks):
            if i:samples.append(np.zeros(int(gap*rate)))
            samples.append(generate(chunk,voice,speed*(.968 if i and actor=='satsuki' else 1)))
        y=np.concatenate(samples)
        duration=len(y)/rate
        if duration<budget*1.075 or attempt:break
        speed*=min(1.27,duration/budget)
        gap*=.78
    tempo=max(1,duration/budget)
    y=sosfilt(butter(2,225 if radio else 75,fs=rate,btype='highpass',output='sos'),y)
    if radio:y=sosfilt(butter(3,3980,fs=rate,output='sos'),y)
    y=np.r_[y,np.zeros(int(tail*rate))]
    if tail>.1:
        original=y.copy()
        for t,a in [(0.044,.14),(.087,.084),(.127,.052),(.193,.04),(.261,.03)]:
            if t>tail:break
            n=int(rate*t)
            y[n:]+=a*original[:-n]*(1.48 if key in ('son','ghost','masterReveal','radioEcho') else .75)
    y=np.tanh(y*.137/np.sqrt(np.mean(y**2)))
    if actor=='satsuki' and key!='protect':
        n=int(rate*.35)
        y[-n:]*=np.linspace(1,.08,n)
    cmd=['ffmpeg','-nostats','-hide_banner','-threads','1','-f','f32le','-ar',str(rate),'-ac','1','-i','-']
    pcm=y.astype('<f4').tobytes()
    fx=f'atempo={tempo},aresample=44100'
    measure=subprocess.run(cmd+['-af',fx+',ebur128=peak=true','-f','null','-'],input=pcm,capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
    loud=float(re.search(r'I:\s+(-?[\d.]+) LUFS',measure)[1])
    peak=float(re.search(r'Peak:\s+(-?[\d.]+)',measure)[1])
    gain=min(-19-loud,-1.8-peak)
    path=out/(key+'.mp3')
    subprocess.run(cmd+['-loglevel','error','-af',fx+f',volume={gain}dB','-b:a','112k','-y',path],input=pcm,check=True)
    seconds=path.stat().st_size/14000
    print(key,actor,voice,*[round(n,3) for n in [seconds,cut,speed,tempo,loud+gain,peak+gain]],flush=True)
    assert .32<seconds<cut and np.isfinite(gain),key
data=[]
for row in (HERE/'takes.txt').read_text().splitlines():
    if not row or row.startswith('#'):continue
    spec,_,_,text=map(str.strip,row.split('|'))
    key,actor,cut,pace=spec.split()
    if sys.argv[3:] and key not in sys.argv[3:]:continue
    data.append((key,actor,float(cut),float(pace),text))
opt=ort.SessionOptions()
opt.intra_op_num_threads=2
opt.enable_cpu_mem_arena=False
opt.enable_mem_pattern=False
base=models
vocab=json.loads((base/'conf.json').read_text())['vocab']
for *_,text in data:
    for p in text.split('~'):phones(p.strip())
session=ort.InferenceSession(str(base/'model_quantized.onnx'),opt)
for args in data:take(*args)
