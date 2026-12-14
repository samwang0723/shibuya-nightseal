"""Fetch the CC0 VSCO 2 CE samples used by the offline score renderer."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import sys
from urllib.parse import quote
from urllib.request import urlopen

REV='440300901dfe9275fd84e0b7763af1f8443ae62e'
ROOT=f'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/{REV}/'
folder=Path(sys.argv[1])
folder.mkdir(parents=True,exist_ok=True)
def fetch(row):
    digest,relative=row.split('\t')
    dest=folder/Path(relative).name
    if dest.is_file() and sha256(dest.read_bytes()).hexdigest()==digest:return
    with urlopen(ROOT+quote(relative),timeout=60) as stream:
        data=stream.read()
    if sha256(data).hexdigest()!=digest:raise ValueError(relative)
    dest.write_bytes(data)
rows=Path(__file__).with_name('samples.tsv').read_text().splitlines()
with ThreadPoolExecutor(max_workers=5) as pool:
    list(pool.map(fetch,rows))
print(len(rows),'samples verified')
