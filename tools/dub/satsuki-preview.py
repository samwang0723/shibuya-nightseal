"""Join Satsuki's released zh-Hant lines in story order with a short pause."""
from pathlib import Path
import subprocess

docs=Path(__file__).resolve().parents[2]/'docs'
files=[docs/'voice'/'zh-Hant'/(key+'.mp3') for key in ('protect','brother','me','departed')]
inputs=[arg for f in files for arg in ('-i',f)]
chain=''.join(f'[{i}:a]apad=pad_dur=0.45[s{i}];' for i in range(3))
chain+='[s0][s1][s2][3:a]concat=n=4:v=0:a=1'
subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',chain,
                '-metadata','title=紗月・停電車廂','-metadata','album=夜行｜澀谷封魔錄',
                '-b:a','160k',docs/'review'/'Satsuki-zh-Hant.mp3'],check=True)
