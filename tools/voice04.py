"""Offline Kokoro inference. Supply a folder containing model_quantized.onnx, conf.json and jm_kumo.bin."""
import numpy as np, onnxruntime as ort,json,sys
from pathlib import Path
from misaki.cutlet import Cutlet
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
import subprocess
root=Path(sys.argv[1]); out=Path('docs/voice'); C=Cutlet()
opt=ort.SessionOptions();opt.intra_op_num_threads=3;opt.enable_cpu_mem_arena=False;opt.enable_mem_pattern=False
net=ort.InferenceSession(str(root/'model_quantized.onnx'),opt)
vocab=json.loads((root/'conf.json').read_text())['vocab']
lines={
 'masterCall':('jm_kumo',1.04,.87,'十二年ぶりだな。','この声を覚えているか。'),
 'masterPhone':('jm_kumo',1.03,.87,'あの電話で、私が言えたのは、','ひとことだけだ。'),
 'masterWhisper':('jm_kumo',.84,.87,'返事をするな。'),
 'masterTrap':('jm_kumo',.94,.87,'渋谷へ来いと、ささやいたのは。'),
 'masterReveal':('jm_kumo',.74,.77,'わたしだ。'),
 'airlift':('jm_kumo',1.07,.90,'ななごうきだ！','ついてこい！'),
 'odaAsk':('jm_kumo',1.03,.90,'おい。','あの声に、返事したのか？'),
 'heroReply':('jm_kumo',.95,1.0,'してない。','あんたは？'),
 'odaRadio':('jm_kumo',1.0,.90,'おかしい。','無線は、切ったはずだ。'),
 'radioEcho':('jm_kumo',.91,1.0,'きこえてるよ。')
}
for name,(voice,speed,pitch,*phrases) in lines.items():
 if len(sys.argv)>2 and name not in sys.argv[2:]: continue
 y=np.zeros(960)
 for k,text in enumerate(phrases):
  ps=C(text)[0].replace('oaɲi','oɲiː').replace('ɕiɾɯɕi','iɴ').replace('oɲii','oɲiː')
  print(name,text,ps,flush=True)
  tok=[vocab[c] for c in ps if c in vocab]
  feats=np.fromfile(root/(voice+'.bin'),np.float32).reshape(-1,256)[len(tok)]
  a=net.run(None,dict(input_ids=np.array([[0]+tok+[0]],np.int64),style=feats[None,:],speed=np.array([speed],np.float32)))[0].reshape(-1)
  sel=np.where(abs(a)>.01)[0];a=a[max(0,sel[0]-1350):sel[-1]+2200]
  a*=np.clip(np.minimum(np.arange(len(a)),np.arange(len(a))[::-1])/530,0,1)
  if k:y=np.r_[y,np.zeros(int(24000*(.50 if name=='masterCall' else .18)))]
  y=np.r_[y,a]
 y=np.r_[y,np.zeros(6100)]
 y=sosfilt(butter(2,82,fs=24000,btype='highpass',output='sos'),y)
 if name=='radioEcho':
  y=sosfilt(butter(2,[300,3800],fs=24000,btype='bandpass',output='sos'),y)
  y=np.tanh(3.5*y)
 if name.startswith('master') or name=='radioEcho':
  original=y.copy()
  for t,a in [(.044,.145),(.078,.081),(.121,.064),(.17,.069),(.259,.056),(.337,.041),(.454,.026)]:
   v=int(24000*t);y[v:]+=a*original[:-v]
  if name in {'masterReveal','radioEcho'}:
   for ratio,shift,level in [(.94,.056,.119),(1.02,.082,.102)]:
    y+=np.interp((np.arange(len(y))-int(24000*shift))*ratio,np.arange(len(y)),original,left=0,right=0)*level
 y=np.tanh(y*(.14/np.sqrt(np.mean(y**2))))*.92
 write(str(root/(name+'.wav')),round(24000*pitch),np.int16(y*32767))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(root/(name+'.wav')),'-ar','48000','-c:a','libmp3lame','-b:a','112k',str(out/(name+'.mp3'))],check=True)
 print(name,round(len(y)/24000/pitch,2),flush=True)
