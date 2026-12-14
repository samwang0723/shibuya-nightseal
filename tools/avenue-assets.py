"""Rebuild the Omotesando scene materials from source scans.
The local working directory must have room for the full-size sources.
Usage from the checkout: python3 tools/avenue-assets.py /path/to/build-cache
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

root=Path(__file__).resolve().parents[1]
work=Path(sys.argv[1]).resolve()
work.mkdir(exist_ok=True,parents=True)
out=root/'docs/art/chapter03'
plates=root/'docs/omote/assets'
plates.mkdir(exist_ok=True,parents=True)
def run(*args,**kwargs):
    return subprocess.run(args,check=True,cwd=work,**kwargs)
def get(url,filename):
    file=work/filename
    if not file.exists():
        tmp=file.with_suffix('.part')
        run('curl','-fsSL','--retry','2',url,'-o',tmp)
        tmp.replace(file)
    return file

sources={
    'comfy_cafe':(), 'decor_shop':(), 'warm_restaurant_night':(), 'newman_lobby':(),
    'japanese_zelkova_bark':('Diffuse','nor_gl','arm'),
    'concrete_pavement_03':('Diffuse','nor_gl','Rough'),
    'shrub_01':('Diffuse','Alpha')
}
for tag,maps in sources.items():
    spec=json.loads(get('https://api.polyhaven.com/files/'+tag,tag+'.json').read_text())
    if not maps:
        get(spec['tonemapped']['url'],tag+'.jpg')
    for layer in maps:
        get(spec[layer]['4k']['jpg']['url'],tag+'-'+layer+'.jpg')

run('inkscape',root/'tools/banner.svg','--export-filename=banner.png','--export-width=4096')
run('magick','banner.png','-quality','96',plates/'banner.webp')
run('g++','-O3','-std=c++17',root/'tools/avenue-materials.cpp','-o','materials')
for mode in ('tree','shop','pave'):
    run('./materials',mode)
for stem in ('azalea','bark','bough',*(f'interior-{i}' for i in range(4))):
    shutil.copy2(work/(stem+'.webp'),plates)
for stem in ('grove','paving','showcase'):
    shutil.copy2(work/(stem+'.webp'),out)
run('g++','-O3','-std=c++17',root/'tools/rain-metal.cpp','-o','lacquer')
with (work/'metal.rgb').open('wb') as file:
    run('./lacquer',stdout=file)
run('magick','-size','4096x2160','-depth','8','rgb:metal.rgb','-quality','96',out/'lacquer.webp')
for stem in ('grove','paving','showcase','lacquer'):
    run('magick',out/(stem+'.webp'),'-resize','768x768','-quality','94',out.parent/(stem+'.webp'))
subprocess.run(['node','tools/avenue-plates.mjs'],cwd=root,check=True)
