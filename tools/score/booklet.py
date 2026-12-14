"""Make the soundtrack player's derivatives from existing UHD captures and its amplitude bars from the masters."""
from pathlib import Path
import subprocess,json
import numpy as np

root=Path(__file__).resolve().parents[2]
out=root/'docs/music'
sources={
 'shibuya':'docs/hero/entrance', 'seals':'docs/hero/throw',
 'blackout':'production/proof/emergency4k','crimson':'docs/cast/stills/glare-after',
 'mercy':'docs/cast/stills/rest-after','avenue':'production/proof/keyaki4k',
 'horde':'docs/omote/horde','tower':'docs/flight/roppongi4k','duel':'docs/flight/master4k',
 'flight':'docs/flight/aerial4k','shrine':'docs/ueno/landing4k','practice':'docs/ueno/ink4k',
 'signal':'docs/film/C6-stairs-2-0','onyx':'docs/film/C6-hSee-1','reprieve':'docs/film/C6-landing-5.5'
}
peaks={}
for id,path in sources.items():
    photo=root/(path+'.jpg')
    w,h=map(int,subprocess.check_output(['magick','identify','-format','%w %h',photo]).split())
    assert w>=3840 and h>=2160,path
    subprocess.run(['magick',photo,'-resize','1440x810>','-quality','84',out/(id+'.webp')],check=True)
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',out/(id+'.mp3'),'-ac','1','-ar','12000','-f','f32le','-'])
    mono=np.frombuffer(pcm,np.float32)
    level=np.array([np.mean(y*y)**.32 for y in np.array_split(mono,112)])
    peaks[id]=np.rint(level*100/level.max()).astype(int).tolist()
(out/'wave.js').write_text('export const waves='+json.dumps(peaks,separators=(',',':'))+'\n')
