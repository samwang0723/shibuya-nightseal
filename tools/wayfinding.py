"""Backward-compatible entry point for the current vector sign generator."""
from pathlib import Path
import subprocess

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    subprocess.run(['node', 'tools/wayfinding.mjs'], cwd=root, check=True)
