"""Build the Ueno Iansui subset from the supplied OFL font."""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parents[1]/'docs'
text=''.join(p.read_text() for p in (root/'ueno').glob('*.js'))
text+=(root/'locale.js').read_text()
font=TTFont(sys.argv[1])
options=subset.Options()
options.name_IDs.extend([13,14])
filter_glyphs=subset.Subsetter(options=options)
filter_glyphs.populate(text=text)
filter_glyphs.subset(font)
font.flavor='woff2'
font.save(root/'fonts/Iansui-ueno.woff2')
