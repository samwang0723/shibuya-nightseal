"""Compile the hospital cue sheet and run one existing dubbing pipeline per language."""
from pathlib import Path
import sys,json,subprocess
rows=[s.split('|') for s in Path('production/06/lines.txt').read_text().splitlines()]
if len(sys.argv)==1:
 out={key:dict(actor=who,duration=float(d),text=text[:4]) for key,who,d,*text in rows}
 Path('docs/hospital/lines.js').write_text('// Generated from production/06/lines.txt\nexport const lines='+json.dumps(out,ensure_ascii=False,indent=1)+'\n')
 quit()
lang=sys.argv[2]
keys=sys.argv[3:]
if lang=='ja':
 src=Path('tools/cast-voices.py').read_text()
 jobs={k:(a,float(d),t[2]) for k,a,d,*t in rows if not keys or k in keys}
 src=src[:src.index('oda={')]+src[src.index('root=Path'):]
 src=src.replace("next(root.rglob('libvoicevox_onnxruntime.so*'))","next((root/'voicevox_onnxruntime-linux-x64-1.23.2').rglob('libvoicevox_onnxruntime.so*'))").replace("'yuta':10001","'yuta':10001,'runner':10001,'station':10004").replace("('uPilot','uCall')","('hCall','hRoute')").replace("if actor=='yuta':","if actor in ['runner','station']:")
 sys.argv=sys.argv[:2]
 exec(src)
else:
 f=Path('tools/dub/render.py').resolve()
 src=f.read_text().replace("(HERE/'takes.txt').read_text().splitlines()","sheet").replace("'uPilot','uCall'","'uPilot','uCall','hCall','hRoute'")
 sheet=[f"{k} {a} {d} .97 | {t[4]} | {t[4].replace('bing4yuan4','yi1yuan4')} | {t[5]}" for k,a,d,*t in rows]
 globals()['__file__']=str(f)
 exec(src)
