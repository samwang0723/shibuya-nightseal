"""Generate Oda and abbot dialogue. Run from repo root with VOICEVOX Core 0.17.1.
Pass the directory with Nemo n0.vvm, Open JTalk 1.11 dictionary, and VOICEVOX
ONNX Runtime 1.23.2. Optional remaining arguments select individual clips.
"""
import sys,subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from voicevox_core.blocking import Synthesizer,Onnxruntime,OpenJtalk,VoiceModelFile

# Original shot limits in seconds. Leave room for the cut and the next speaker.
oda={
 'odaAsk':(3.13,'おい。あの声に、返事したのか？'),
 'odaRadio':(3.53,'おかしい。無線は切ったはずだ。'),
 'airlift':(2.85,'ななごうきだ！ついてこい！'),
 'rescue':(4.71,'警察のオダです！二人とも息があります！'),
 'rest':(4.03,'もう大丈夫。ここで少し休もう。'),
 'check':(3.16,'君は？けがはないか？'),
 'follow':(4.55,'二人は駅員に任せよう。こっちだ！'),
 'hide':(3.24,'下がれ！まだ来るぞ！'),
 'knees':(3.97,'ちょっと待ってくれ。足が動かない。'),
 'keepup':(2.62,'もういい。行こう。')
}
jobs={k:('oda',d,t) for k,(d,t) in oda.items()}
limits={'uPilot': 4.46, 'uKnock': 5.59, 'uVoice': 3.67, 'uScar': 6.26, 'uGate': 6.11, 'uWord': 7.25, 'uBind': 7.54, 'uSound': 5.62, 'uPalm': 6.51, 'uReturn': 7.03, 'uCall': 3.55}
for row in Path('production/05/lines.tsv').read_text().splitlines():
    key,actor,_,_,ja,_=row.split('\t')
    if actor=='hero':continue
    text=ja.replace('七号機','ななごうき').replace('木人','もくじん').replace('一文字','ひともじ').replace('印を','いんを').replace('四本','よんほん').replace('押し出せ','おしだせ').replace('門を','もんを').replace('もの間','ものあいだ').replace('　','')
    jobs[key]=(actor,limits[key],text)
root=Path(sys.argv[1]).resolve()
runtime=next(root.rglob('libvoicevox_onnxruntime.so*'))
s=Synthesizer(Onnxruntime.load_once(filename=str(runtime)),OpenJtalk(root/'open_jtalk_dic_utf_8-1.11'),acceleration_mode='CPU',cpu_num_threads=3)
with VoiceModelFile.open(root/'n0.vvm') as f:s.load_voice_model(f)
for key,(actor,limit,text) in jobs.items():
    if sys.argv[2:] and key not in sys.argv[2:]:continue
    officer=actor=='oda'
    style=10002 if officer else 10000
    q=s.create_audio_query(text,style)
    q.pre_phoneme_length=.06
    q.post_phoneme_length=.09
    q.intonation_scale=1.09 if officer else .81
    q.pitch_scale=0 if officer else -.145
    urgent=key in ('rescue','follow','airlift','hide')
    pace=1.09 if urgent else (.94 if key in ('knees','rest') else 1.01) if officer else .88
    for phrase in q.accent_phrases:
        if phrase.pause_mora:
            phrase.pause_mora['vowel_length']=.17 if urgent else .26 if officer else .35
    duration=sum(m.vowel_length+(m.consonant_length or 0) for p in q.accent_phrases for m in p.moras)+sum(p.pause_mora['vowel_length'] for p in q.accent_phrases if p.pause_mora)
    q.speed_scale=max(pace,duration/(limit-(.57 if key.startswith('u') else .36)))
    print(key,style,round(q.speed_scale,2),q.kana,flush=True)
    with TemporaryDirectory() as tmp:
        wav=Path(tmp)/'speech.wav'
        wav.write_bytes(s.synthesis(q,style,enable_interrogative_upspeak=False))
        seconds=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',wav]))
        fx=['highpass=f=75']
        if key in ('uPilot','uCall'):fx+=['highpass=f=270','lowpass=f=3900','equalizer=f=1800:t=q:w=1:g=2']
        if not officer:fx+=['aecho=0.82:0.85:46|87|139:0.105|0.061|0.031']
        if seconds>limit-.25:fx.append(f'atempo={seconds/(limit-.28)}')
        fx+=['loudnorm=I=-19:TP=-2:LRA=8','aresample=48000']
        out=Path('docs/voice')/(key+'.mp3')
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',wav,'-af',','.join(fx),'-b:a','112k',out],check=True)
        length=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out]))
        print('duration',length,limit,flush=True)
        assert length<limit,key
