"""Build the gallery's Iansui subset from the supplied OFL font."""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parents[1]/'docs'
pages=['hero','omote','cast','models','yuta']
text=''.join((root/name/'index.html').read_text() for name in pages)
text+=(root/'folio.css').read_text()
font=TTFont(sys.argv[1])
options=subset.Options()
options.name_IDs.extend([13,14])
filter_glyphs=subset.Subsetter(options=options)
filter_glyphs.populate(text=text)
filter_glyphs.subset(font)
font.flavor='woff2'
font.save(root/'fonts/Iansui-folio.woff2')
