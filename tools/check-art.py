"""Check delivered master dimensions. Check provenance separately in review."""
from pathlib import Path
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
IMAGES = {'.jpg','.jpeg','.webp','.png','.avif','.tif','.tiff'}
MOVIES = {'.mov','.mp4','.webm','.m4v'}

def verify(path):
    suffix = path.suffix.lower()
    if suffix in IMAGES:
        result = subprocess.check_output(['magick','identify','-ping','-format','%w %h',str(path)], text=True)
        w,h = map(int, result.split())
    elif suffix in MOVIES:
        media = subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)], text=True)
        streams = json.loads(media)['streams']
        video = next(s for s in streams if s['codec_type']=='video')
        w,h = video['width'],video['height']
        if path.name=='blackout.mp4':
            if not any(s['codec_type']=='audio' and s['channels']==2 for s in streams):
                raise ValueError('missing stereo soundtrack')
            if video['avg_frame_rate']!='24/1' or video['nb_frames']!='228':
                raise ValueError('unexpected film edit')
    else:
        raise ValueError('unrecognised master format')
    if min(w,h)<2160 or max(w,h)<3840:
        raise ValueError(f'below UHD minimum ({w} × {h})')
    print(f'{path.name}  {w} × {h}')

def main():
    files = {ROOT/'docs/art/4k/mudra.webp',ROOT/'docs/film/blackout.mp4'}
    for d in [ROOT/'docs/film',*(ROOT/'docs/art').glob('chapter*')]:
        files.update(p for p in d.rglob('*') if p.is_file() and p.suffix.lower() in IMAGES|MOVIES)
    if sys.argv[1:]:
        files = {Path(f) for f in sys.argv[1:]}
    failed = False
    for f in sorted(files):
        try:
            verify(f)
        except (OSError,ValueError,KeyError,StopIteration,subprocess.CalledProcessError) as err:
            print(f'{f.name} failed: {err}', file=sys.stderr)
            failed = True
    return int(failed)

if __name__ == '__main__':
    sys.exit(main())
