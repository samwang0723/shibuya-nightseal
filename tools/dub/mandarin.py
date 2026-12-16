"""Direct the shared Mandarin cast at the phoneme level, before waveform synthesis.
Run from the repository with the full precision Kokoro 1.0 ONNX export.
"""
import argparse
from pathlib import Path
import json
import re
import subprocess
from functools import lru_cache

import numpy as np
import onnx
import onnxruntime as ort
from misaki.zh import ZHG2P
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter,sosfilt

ort.disable_telemetry_events()
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
CAST={'hero':('zm_yunxi',.994),'oda':('zm_yunjian',.95),'abbot':('zm_yunyang',.88),
      'master':('zm_yunxia',.845),'satsuki':('zf_xiaoni',.97),'yuta':('zf_xiaobei',1.108),
      'station':('zf_xiaoxiao',1.),'runner':('zm_yunxia',1.03),
      'child':('zf_xiaoyi',1.1),'mother':('zf_xiaoyi',.935)}
# Relative pace, pitch contour (semitones), stress level, phrase-end level (dB).
# The original Mandarin lexical tones are underneath these much slower curves.
STYLE={
 'watch':(.99,[-.6,.1,.45,-.9],1.1,-1.6),
 'calm':(.98,[.2,-.25,.3,-.85],.85,-1.6),
 'announce':(1.,[.3,0,.2,-.65],.55,-.4),
 'teach':(.98,[.15,.7,-.3,.25,-.95],1.05,-1.3),
 'question':(.99,[.4,1.,-.6,-.1,1.5],1.3,-.5),
 'doubt':(.94,[.4,-.5,-1.,.65],1.05,-2.4),
 'demand':(1.,[-.1,.8,-.3,1.4,.15],1.6,-.5),
 'resolve':(1.,[-.5,.35,.65,-1.0],1.45,-.7),
 'shaken':(1.02,[.6,1.2,-.4,.5,-.65],1.05,-2.8),
 'tired':(.975,[.15,.65,-.2,-1.25],1.05,-3.7),
 'relief':(.965,[-.55,.9,1.2,-.8],1.3,-2.6),
 'soft':(.946,[.15,.5,-.5,-1.15],.8,-3.1),
 'plea':(.98,[1.15,1.95,.2,.9,-.9],1.55,-3.6),
 'grief':(.95,[.15,.65,-.55,-1.25],.84,-3.7),
 'grave':(.967,[-.35,.15,-.5,-1.15],1.1,-2.),
 'threat':(.963,[-.95,.1,-.65,-1.55],1.27,-1.8),
 'hush':(.97,[-.65,-.1,-.65,-1.45],.84,-3.2),
 'distant':(.95,[-.8,.1,-.15,-1.05],.7,-2.9),
 'warn':(.968,[.55,.2,-.65,.5,-1.25],1.35,-1.6),
 'evasive':(1.09,[1.25,.35,-.5,.2,-.95],1.25,-.8),
 'order':(1.045,[.45,1.1,.1,1.,-.6],1.55,-.45),
 'urgent':(1.06,[.8,1.45,.4,1.55,.05],1.55,-.8),
 'shout':(1.07,[1.4,2.,.45,1.6,.2],1.7,-.5)
}
RADIO={'bell','shop','last','stop','arrive','radioEcho','uPilot','uCall','hCall','hRoute'}

def script():
    cues={}
    for line in (HERE/'takes.txt').read_text().splitlines():
        if not line or line.startswith('#'):continue
        head,tw,cn,_=map(str.strip,line.split('|'))
        key,role,limit,speed=head.split()
        cues[key]=(role,float(limit),float(speed),cn or tw)
    for line in (ROOT/'production/06/lines.txt').read_text().splitlines():
        key,role,limit,*row=line.split('|')
        cues[key]=(role,float(limit),.97,row[4].replace('bing4yuan4','yi1yuan4'))
    # Direct address, a pointed question, then a softer hand-off. Split the
    # actor's sentences without changing the localized script or the edit.
    for key,pace,split in [
        ('hShow',.925,'lai2.'),('hFirst',.925,'qi3 zou3.'),('hAsk',.915,'tian2,'),
        ('overrun',.94,'mei2you3,'),('departed',.938,'ke3shi4,'),('me',.937,'hui2da2,'),
        ('hide',1.,'tui4hou4!'),('run',1.,'tao2!'),('master',.87,'sheng1.'),
        ('hHide',1.,'mei2shi4.'),('hRoute',.965,'ceng2.')]:
        role,limit,_,text=cues[key]
        assert split in text
        cues[key]=(role,limit,pace,text.replace(split,split.rstrip(',')+' ~',1))
    notes={}
    for line in (HERE/'direction.txt').read_text().splitlines():
        if not line or line.startswith('#'):continue
        key,delivery,ms,*accents=line.split()
        phrases=cues[key][-1].split('~')
        assert len(phrases)==len(delivery.split('/')),key
        assert all(item in cues[key][-1] for item in accents),key
        notes[key]=(delivery.split('/'),float(ms)/1000,accents)
    assert notes.keys()==cues.keys()
    return {key:cues[key]+notes[key] for key in cues}

def engine(path):
    # Keep a lightweight duration predictor to fit each beat to the film cut.
    # Vary pitch at the 80 Hz source inside the vocoder, before synthesis.
    model=onnx.load(path/'model.onnx')
    g=model.graph
    assert g.input[2].name=='speed'
    g.input[2].type.tensor_type.shape.dim[0].dim_param='tokens'
    duration='/encoder/predictor/ReduceSum_output_0'
    g.output.append(onnx.helper.make_tensor_value_info(duration,1,[1,None]))
    pred=onnx.utils.Extractor(model).extract_model(['input_ids','style'],[duration])
    del g.output[-1]
    p='/encoder/F0_proj/Conv_output_0'
    index=next(i for i,n in enumerate(g.node) if p in n.output)
    g.node[index].output[0]='original_pitch'
    g.input.append(onnx.helper.make_tensor_value_info('contour',1,[1,1,'frames']))
    g.node.insert(index+1,onnx.helper.make_node('Mul',['original_pitch','contour'],[p]))
    op=ort.SessionOptions()
    op.intra_op_num_threads=2
    op.inter_op_num_threads=1
    op.enable_cpu_mem_arena=False
    op.enable_mem_pattern=False
    op.log_severity_level=3
    def session(net):
        return ort.InferenceSession(net.SerializeToString(),op,providers=['CPUExecutionProvider'])
    return session(pred),session(model),json.loads((path/'conf.json').read_text())['vocab']

@lru_cache(None)
def phones(word):
    return ZHG2P.py2ipa(word).replace(chr(815),'')

def plan(nets,voice,text,delivery,pace,focus):
    predictor,_,vocab=nets
    rate,curve,emphasis,fade=STYLE[delivery]
    chunks=list(re.finditer('[a-zü]+[1-5]|.',text.replace('...','…')))
    tokens=[0]
    syllables=[]
    spans=[m.span() for item in focus for m in re.finditer(item,text)]
    for match in chunks:
        word=match.group()
        value=word if len(word)==1 else phones(word)
        i=len(tokens)
        tokens.extend(vocab[c] for c in value)
        if len(word)>1:
            stressed=any(a<=match.start()<b for a,b in spans)
            syllables.append((i,len(tokens),word,stressed))
    style=voice[len(tokens)-1][None,:]
    tokens.append(0)
    feed=dict(input_ids=np.array([tokens],np.int64),style=style)
    raw=predictor.run(None,feed)[0].ravel()
    assert len(raw)==len(tokens)
    speed=np.full(len(tokens),rate*pace,dtype='f')
    for a,b,_,stressed in syllables:
        if stressed:speed[a:b]*=.905
        elif a>1:speed[a:b]*=1.055
    # Let phrases settle on their final vowel. Keep the model's onset context.
    a,b,_,_=syllables[-1]
    speed[a:b]*=.931
    speed[0]=1.
    d=np.maximum(1,np.rint(raw/speed)).astype(int)
    frames=np.r_[0,np.cumsum(d)]*2
    start=frames[1]
    stop=frames[b-1]+min(frames[b]-frames[b-1],10)
    t=np.arange(frames[-1])
    phase=(t-start)/max(1,stop-start)
    key=np.interp(phase,np.linspace(0,1,len(curve)),curve)
    weight=np.zeros_like(phase)
    marks=[]
    for a,b,word,accent in syllables:
        end=frames[b-1]+min(frames[b]-frames[b-1],10)
        mid=(frames[a]+end)*.5
        if accent:weight=np.maximum(weight,np.exp(-.5*((t-mid)/6.2)**2))
        marks.append((int(frames[a]),int(end),word))
    contour=key+weight*emphasis*.82
    gain=weight*emphasis+fade*np.clip((phase-.68)/.32,0,1)
    feed.update(speed=speed,contour=np.exp2(gaussian_filter1d(contour,2.4)/12).astype('f')[None,None,:])
    return feed,gain,marks

def breath(length,rate,volume):
    # Quiet unvoiced intake during a mid-line pause, through three
    # overlapping vocal-tract bands. The bands open then settle.
    air=np.random.default_rng(length).standard_normal(length)
    u=np.linspace(0,1,length)
    def band(lo,hi):
        result=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos'),air)
        return result/np.std(result)
    arc=np.sin(np.pi*u)**.78
    texture=band(435,765)*(1-.7*u)+band(930,1430)*(.3+.55*u)+.40*band(2240,2860)
    return volume*arc*texture*(.7+.55*u)

def take(nets,path,out,key,cue):
    actor,cut,pace,text,styles,gap,accents=cue
    ident,pitch=CAST[actor]
    if key=='borrowed':pitch*=.96
    rate=round(24000*pitch)
    voice=np.fromfile(path/'voices'/(ident+'.bin'),np.float32).reshape(-1,256)
    radio=key in RADIO
    tail=.28 if actor=='master' or key in ('son','ghost','radioEcho') else .14 if actor=='abbot' else .03
    budget=cut-.17-tail
    speed=pace/pitch
    for attempt in range(2):
        plans=[plan(nets,voice,p.strip(),s,speed,accents) for p,s in zip(text.split('~'),styles)]
        estimate=sum(((m[-1][1]-m[0][0])/80+.085)/pitch for _,_,m in plans)
        room=budget-(len(plans)-1)*gap
        if estimate<=room*1.055 or attempt:break
        speed*=min(1.22,estimate/room)
    parts=[]
    for feed,gain,_ in plans:
        if parts:
            level={'breather':.078,'surrounded':.026,'overrun':.036,'departed':.017,'me':.02}.get(key)
            n=round(gap*rate)
            if level:
                ref=np.sqrt(np.mean(parts[0]**2))
                parts.append(breath(n,rate,ref*level))
            else:parts.append(np.zeros(n))
        y=nets[1].run(['waveform'],feed)[0].ravel()
        audible=np.flatnonzero(abs(y)>.007)
        y*=10**(np.interp(np.arange(len(y))/300,np.arange(len(gain)),gain)/20)
        y=y[max(0,audible[0]-1400):audible[-1]+2100]
        edge=np.arange(len(y))/480
        parts.append(y*np.minimum(1,np.minimum(edge,edge[::-1])))
    y=np.concatenate(parts)
    tempo=max(1,len(y)/rate/budget)
    y=sosfilt(butter(2,225 if radio else 75,fs=rate,btype='highpass',output='sos'),y)
    if radio:y=sosfilt(butter(3,4250,fs=rate,output='sos'),y)
    y=np.r_[y,np.zeros(round(tail*rate))]
    if tail>.1:
        dry=y.copy()
        for t,a in [(.044,.14),(.087,.08),(.127,.052),(.193,.04),(.261,.03)]:
            if t>tail:break
            n=round(rate*t)
            y[n:]+=a*dry[:-n]*(1.48 if key in ('son','ghost','radioEcho') else .75)
    y=np.tanh(y*.132/np.sqrt(np.mean(y**2)))
    pcm=y.astype('<f4').tobytes()
    cmd=['ffmpeg','-nostats','-hide_banner','-threads','1','-f','f32le','-ar',str(rate),'-ac','1','-i','-']
    fx=(f'atempo={tempo},' if tempo>1 else '')+'aresample=44100'
    stat=subprocess.run(cmd+['-af',fx+',ebur128=peak=true','-f','null','-'],input=pcm,capture_output=True,check=True)
    measure=stat.stderr.decode().split('Summary:')[-1]
    loud=float(re.search(r'I:\s+(-?[\d.]+) LUFS',measure)[1])
    peak=float(re.search(r'Peak:\s+(-?[\d.]+)',measure)[1])
    gain=min(-19-loud,-1.8-peak)
    target=out/(key+'.mp3')
    draft=target.with_suffix('.tmp.mp3')
    subprocess.run(cmd+['-loglevel','error','-af',fx+f',volume={gain}dB','-b:a','160k','-y',draft],input=pcm,check=True)
    seconds=draft.stat().st_size/20000
    print(key,actor,ident,*[round(n,3) for n in [seconds,cut,speed,tempo,loud+gain,peak+gain]],flush=True)
    assert .32<seconds<cut and np.isfinite(gain),key
    draft.replace(target)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('models',type=Path)
    parser.add_argument('cues',nargs='*')
    parser.add_argument('--out',default=ROOT/'docs/voice'/'zh-Hans',type=Path)
    args=parser.parse_args()
    data=script()
    keys=args.cues or list(data)
    if args.out.resolve()==(ROOT/'docs/voice/zh-Hans').resolve():
        # These performances are the directed Qwen takes in the shipped game.
        # Keep the legacy synthesizer available for isolated comparisons.
        protected={'hero','oda','master','abbot','satsuki'}
        keys=[key for key in keys if data[key][0] not in protected]
        if not keys:
            parser.error('Use --out with a preview directory for the principal cast.')
        print('Keeping the five principal Mandarin performances. Rendering',len(keys),'supporting cues.')
    args.out.mkdir(exist_ok=True,parents=True)
    nets=engine(args.models)
    for key in keys:
        take(nets,args.models,args.out,key,data[key])
