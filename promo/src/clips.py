"""Turns frames/<scene>/ (timestamped screencast) into clips/<scene>.mp4 at a constant 60 fps, 1920x1080.
Usage: python3 clips.py [scene ...]"""
import json, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FR, CL = HERE / "frames", HERE / "clips"
CL.mkdir(exist_ok=True)

def build(name):
    d = FR / name
    idx = json.loads((d / "index.json").read_text())
    slow, frames = idx["slow"], idx["frames"]
    lines = []
    for i, (f, ts) in enumerate(frames):
        nxt = frames[i + 1][1] if i + 1 < len(frames) else idx["end"]
        k = next((w for a, b, w in idx.get("warps", []) if a <= ts < b), 1)
        dur = max(0.0002, (nxt - ts) / (slow * k))
        lines += [f"file '{d / f}'", f"duration {dur:.6f}"]
    lines.append(f"file '{d / frames[-1][0]}'")
    lst = d / "list.txt"
    lst.write_text("\n".join(lines) + "\n")
    out = CL / f"{name}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-vf", "fps=60,scale=1920:1080:flags=lanczos,format=yuv420p",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "12", "-r", "60", str(out)], check=True)
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)],
                         capture_output=True, text=True).stdout.strip()
    print(f"{name}: {dur}s")

for n in sys.argv[1:] or sorted(p.name for p in FR.iterdir() if (p / "index.json").exists()):
    build(n)
