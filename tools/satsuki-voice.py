"""Render Satsuki with VOICEVOX:暁記ミタマ (24.vvm). See cast-voices.py for runtime."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,sys
from voicevox_core.blocking import Synthesizer,Onnxruntime,OpenJtalk,VoiceModelFile
root=Path(sys.argv[1]).resolve()
s=Synthesizer(Onnxruntime.load_once(filename=str(next(root.rglob('libvoicevox_onnxruntime.so*')))),
              OpenJtalk(root/'open_jtalk_dic_utf_8-1.11'),acceleration_mode='CPU',cpu_num_threads=3)
with VoiceModelFile.open(root/'24.vvm') as model:s.load_voice_model(model)
# Cut limit, performance, pace, inflection, breath lengths, spoken text.
takes={
 'protect':(2.22,123,1.06,1.07,[.10],'ゆうた、返事しないで！'),
 'brother':(3.44,124,.89,1.03,[.39,.16],'お願い。弟を、助けて。'),
 'me':(3.62,124,.94,1.05,[.23,.38],'返事をしたら、手が、勝手に……'),
 'departed':(3.86,124,.91,.93,[.43,.19],'お母さん、三年前に、死んだのに……')
}
for name,(cut,style,speed,emotion,pauses,text) in takes.items():
    if sys.argv[2:] and name not in sys.argv[2:]:continue
    q=s.create_audio_query(text,style)
    q.pre_phoneme_length=.045
    q.post_phoneme_length=.10
    q.speed_scale=speed
    q.intonation_scale=emotion
    q.pitch_scale=-.045
    breath=iter(pauses)
    for phrase in q.accent_phrases:
        if phrase.pause_mora:
            phrase.pause_mora['vowel_length']=next(breath,.19)
    if name!='protect':
        # Let the last few syllables slow and trail away after the initial plea.
        last=q.accent_phrases[-1].moras
        for i,m in enumerate(last,1):
            m.vowel_length*=1+.21*i/len(last)
            if m.pitch:m.pitch-=.08*i/len(last)
    with TemporaryDirectory() as tmp:
        wav=Path(tmp)/'take.wav'
        wav.write_bytes(s.synthesis(q,style))
        duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',wav]))
        rate=max(1,duration/(cut-.19))
        fx=['highpass=f=88',f'atempo={rate}','loudnorm=I=-19:TP=-2:LRA=9','aresample=48000']
        if name!='protect':fx.append(f'afade=t=out:st={duration/rate-.43}:d=0.43')
        out=Path('docs/voice')/(name+'.mp3')
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',wav,'-af',','.join(fx),'-b:a','112k',out],check=True)
        print(name,q.kana,duration,rate,flush=True)
        assert out.stat().st_size/14000<cut
