"""Generate the lead, Yuta, Oda and abbot dialogue. Run from repo root with VOICEVOX Core 0.17.1.
Pass the directory with 4.vvm, Nemo n0.vvm, Open JTalk 1.11 dictionary, and VOICEVOX
ONNX Runtime 1.23.2. Optional remaining arguments select individual clips.
"""
import sys,subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from voicevox_core.blocking import Synthesizer,Onnxruntime,OpenJtalk,VoiceModelFile

# Original shot limits in seconds. Leave room for the cut and the next speaker.
oda={
 'odaWhere':(4.02,'今の、お前の声だぞ。どこへ向かえばいい？'),
 'odaWho':(2.32,'誰に会いに行くんだ？'),
 'divert':(3.26,'ななごうき、上野とうしょうぐうへ、進路変更！'),
 'odaAsk':(3.13,'おい。あの声に、返事したのか？'),
 'odaRadio':(3.53,'おかしい。無線は切ったはずだ。'),
 'airlift':(2.85,'ななごうきだ！ついてこい！'),
 'rescue':(4.71,'警察のオダです！二人とも息があります！'),
 'rest':(4.03,'もう大丈夫。ここで少し休もう。'),
 'check':(3.16,'君は？けがはないか？'),
 'follow':(4.55,'二人は駅員に任せよう。こっちだ！'),
 'hide':(3.24,'下がれ！まだ来るぞ！'),
 'knees':(3.97,'ちょっと待ってくれ。足が動かない。'),
 'breather':(3.16,'待ってくれ。少し、息を整えさせてくれ。'),
 'surrounded':(4.33,'ゾンビが、いきなり、四方八方から湧いてきたんだ。'),
 'overrun':(4.52,'振り向く暇もなかった。あの数じゃ、とても間に合わない。'),
 'keepup':(2.62,'もういい。行こう。')
}
jobs={k:('oda',d,t) for k,(d,t) in oda.items()}
limits={'uPilot': 4.46, 'uKnock': 5.59, 'uVoice': 3.67, 'uScar': 6.26, 'uGate': 6.11, 'uWord': 7.25, 'uBind': 7.54, 'uSound': 5.62, 'uPalm': 6.51, 'uReturn': 7.03, 'uCall': 3.55}
jobs.update({
 'reply':('yuta',1.34,'かあさん？'),
 'sister':('yuta',1.74,'さつきねえちゃん？'),
 'callBack':('hero',4.3,'師匠？渋谷へ来いって電話したのは、あんただろ？'),
 'heardBell':('hero',3.66,'あの鈴の音も、あんたの声も、聞いたんだ。'),
 'lostMother':('hero',3.61,'いや、三年前に、亡くなってる。'),
 'whoNow':('hero',3.87,'じゃあ今、俺と話してるのは、誰だ？'),
 'uenoNow':('hero',4.3,'上野とうしょうぐうだ。また俺の声を使われる前に。'),
 'seekAbbot':('hero',5.11,'住職だ。偽の声の見分け方を、師匠に教えた人だ。'),
 'heroReply':('hero',2.38,'してない。あんたは？'),
 'knuckles':('hero',4.12,'ゆうた。聞こえたら、指で二回たたけ。'),
 'light':('hero',2.02,'前の車両だ。'),
 'close':('hero',2.65,'まだ、息がある。'),
 'strange':('hero',4.15,'じゃあ、この電車は……誰を迎えに来たんだ？'),
 'radioEcho':('hero',2.42,'聞こえてるよ。'),
})
limits.update(uWhich=4.46,uMine=4.85,uFind=4.87,uPulse=3.14,uName=4.48,uReply=4.14)
for row in Path('production/05/lines.tsv').read_text().splitlines():
    key,actor,_,_,ja,_=row.split('\t')
    text=ja.replace("小田、","オダ、").replace("木魚","もくぎょ").replace('七号機','ななごうき').replace('木人','もくじん').replace('一文字','ひともじ').replace('印を','いんを').replace('四本','よんほん').replace('押し出せ','おしだせ').replace('門を','もんを').replace('もの間','ものあいだ').replace('　','')
    jobs[key]=(actor,limits[key],text)
root=Path(sys.argv[1]).resolve()
runtime=next(root.rglob('libvoicevox_onnxruntime.so*'))
s=Synthesizer(Onnxruntime.load_once(filename=str(runtime)),OpenJtalk(root/'open_jtalk_dic_utf_8-1.11'),acceleration_mode='CPU',cpu_num_threads=3)
with VoiceModelFile.open(root/'n0.vvm') as f:s.load_voice_model(f)
with VoiceModelFile.open(root/'4.vvm') as f:s.load_voice_model(f)
for key,(actor,limit,text) in jobs.items():
    if sys.argv[2:] and key not in sys.argv[2:]:continue
    officer=actor=='oda'
    style={'oda':10002,'abbot':10000,'hero':11,'yuta':10001}[actor]
    q=s.create_audio_query(text,style)
    q.pre_phoneme_length=.06
    q.post_phoneme_length=.09
    q.intonation_scale=1.09 if officer else .81
    q.pitch_scale=0 if officer else -.145
    urgent=key in ('rescue','follow','airlift','hide')
    pace=1.09 if urgent else (.94 if key in ('knees','rest','breather','surrounded','overrun') else 1.01) if officer else .88
    if actor=='hero':
        q.intonation_scale=1.02
        q.pitch_scale=-.025
        pace=.94 if key!='radioEcho' else .84
    if actor=='yuta':
        q.intonation_scale=1.12
        q.pitch_scale=.07
        pace=.91
    for phrase in q.accent_phrases:
        if phrase.pause_mora:
            phrase.pause_mora['vowel_length']=.17 if urgent else .26 if officer else .35
    duration=sum(m.vowel_length+(m.consonant_length or 0) for p in q.accent_phrases for m in p.moras)+sum(p.pause_mora['vowel_length'] for p in q.accent_phrases if p.pause_mora)
    margin=.57 if key.startswith('u') else .51 if key=='radioEcho' else .36
    q.speed_scale=max(pace,duration/(limit-margin))
    print(key,style,round(q.speed_scale,2),q.kana,flush=True)
    with TemporaryDirectory() as tmp:
        wav=Path(tmp)/'speech.wav'
        wav.write_bytes(s.synthesis(q,style,enable_interrogative_upspeak=False))
        seconds=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',wav]))
        fx=['highpass=f=75']
        if key in ('uPilot','uCall'):fx+=['highpass=f=270','lowpass=f=3900','equalizer=f=1800:t=q:w=1:g=2']
        if key=='radioEcho':fx+=['highpass=f=300','lowpass=f=3700','aecho=0.8:0.85:60|113|207:0.19|0.12|0.08']
        if actor=='abbot':fx+=['aecho=0.82:0.85:46|87|139:0.105|0.061|0.031']
        if seconds>limit-.25:fx.append(f'atempo={seconds/(limit-.28)}')
        fx+=['loudnorm=I=-19:TP=-2:LRA=8','aresample=48000']
        out=Path('docs/voice')/(key+'.mp3')
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',wav,'-af',','.join(fx),'-b:a','112k',out],check=True)
        length=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out]))
        print('duration',length,limit,flush=True)
        assert length<limit,key
