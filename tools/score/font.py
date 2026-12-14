"""Use the same Iansui Regular as the game to typeset the listening page."""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
out=Path(__file__).resolve().parents[2]/'docs/music'
text=''.join(p.read_text() for p in [out/'player.js',out/'index.html',out.parent/'score.js'])+'夜行'
for path,name in zip(sys.argv[1:],['iansui','extra'],strict=True):
    face=TTFont(path)
    opt=subset.Options()
    opt.name_IDs.extend([13,14])
    sub=subset.Subsetter(options=opt)
    sub.populate(text=text)
    sub.subset(face)
    face.flavor='woff2'
    face.save(out/(name+'.woff2'))
    text=''.join(set(text)-set(map(chr,face.getBestCmap())))
