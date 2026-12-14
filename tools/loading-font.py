"""Update existing web subsets with loading copy. Pass Iansui and LXGW WenKai regular TTFs."""
import json,subprocess,sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

docs=Path(__file__).resolve().parents[1]/'docs'
messages=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {strings} from './locale.js'; console.log(JSON.stringify(strings))"],cwd=docs))
keys='language breather surrounded overrun callBack caller odaWhere uenoNow odaWho seekAbbot divert heardBell trainMother lostMother oldBell masterWhisper whoNow borrowed soundtrack scene0 story0 loading blackout third fourth fifth prepare againLoad rotate rotateHint short'.split()
needed={ord(c) for key in keys for line in messages[key] for c in line}
for name,path in zip(['Iansui','WenKai-extra'],sys.argv[1:],strict=True):
    target=docs/'fonts'/(name+'.woff2')
    font=TTFont(path)
    existing=set(TTFont(target).getBestCmap())
    assert existing<=font.getBestCmap().keys()
    options=subset.Options()
    options.name_IDs.extend([13,14])
    part=subset.Subsetter(options=options)
    part.populate(unicodes=existing|needed)
    part.subset(font)
    needed.difference_update(font.getBestCmap())
    font.flavor='woff2'
    font.save(target)
    print(name,len(font.getBestCmap()),'remaining',''.join(map(chr,sorted(needed))))
assert not needed
