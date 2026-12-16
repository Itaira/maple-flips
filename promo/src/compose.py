"""Edits clips/*.mp4 into the final promo: trims, sliding captions, xfade transitions, chiptune bed.
Usage: python3 compose.py [out.mp4]"""
import subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CL, CAP, SEG = HERE / "clips", HERE / "captions", HERE / "segs"
SEG.mkdir(exist_ok=True)
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "maple-flips-promo.mp4"

# (clip, trim in, trim out or None for the end, caption?, transition INTO the next segment, its length)
PLAN = [
    ("intro",     0.0, None, False, "pixelize",  0.9),
    ("hero",      0.3, 9.4, True,  "fade",      0.5),
    ("tabs",      0.0, None, True,  "slideup",   0.6),
    ("steals",    0.0, None, True,  "slideup",   0.6),
    ("flips",     0.0, None, True,  "fade",      0.45),
    ("workbench", 0.0, None, True,  "slideup",   0.6),
    ("more",      0.0, None, True,  "slidedown", 0.6),
    ("search",    0.0, None, True,  "pixelize",  0.9),
    ("outro",     0.0, None, False, None,        0),
]

def run(cmd):
    subprocess.run(cmd, check=True)

def duration(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                                capture_output=True, text=True).stdout)

ENC = ["-c:v", "libx264", "-preset", "slow", "-crf", "12", "-pix_fmt", "yuv420p", "-r", "60"]

segs = []
for i, (name, a, b, cap, _, _) in enumerate(PLAN):
    src = CL / f"{name}.mp4"
    end = b if b is not None else duration(src)
    d = end - a
    out = SEG / f"{i:02d}-{name}.mp4"
    if cap:
        # Caption slides in from the left with an alpha fade, and fades out before the cut.
        ci, co = 0.55, d - 1.0
        fc = (f"[0:v]trim={a}:{end},setpts=PTS-STARTPTS,fps=60[v];"
              f"[1:v]format=rgba,fade=in:st={ci}:d=0.4:alpha=1,fade=out:st={co}:d=0.4:alpha=1[c];"
              f"[v][c]overlay=x='-90*pow(1-min(1\\,max(0\\,(t-{ci})/0.45))\\,3)':y=0:shortest=1,format=yuv420p[o]")
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-loop", "1", "-framerate", "60", "-t", f"{d:.3f}",
             "-i", str(CAP / f"{name}.png"), "-filter_complex", fc, "-map", "[o]", *ENC, str(out)])
    else:
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-vf", f"trim={a}:{end},setpts=PTS-STARTPTS,fps=60,format=yuv420p",
             *ENC, str(out)])
    segs.append((out, duration(out)))
    print(f"{name}: {segs[-1][1]:.2f}s")

# Chain the segments with xfade.
inputs, fc, prev, t = [], [], "0:v", segs[0][1]
for i, (p, d) in enumerate(segs):
    inputs += ["-i", str(p)]
for i in range(1, len(segs)):
    kind, td = PLAN[i - 1][4], PLAN[i - 1][5]
    off = t - td
    fc.append(f"[{prev}][{i}:v]xfade=transition={kind}:duration={td}:offset={off:.3f}[x{i}]")
    prev, t = f"x{i}", off + segs[i][1]
total = t
print(f"total {total:.2f}s")

music = HERE / "music.wav"
run(["python3", str(HERE / "music.py"), f"{total + 0.5:.2f}", str(music)])
ai = len(segs)
fc.append(f"[{prev}]format=yuv420p,fade=out:st={total - 0.5:.3f}:d=0.5:color=0x15101d[vout]")
fc.append(f"[{ai}:a]atrim=0:{total:.3f},highpass=f=40,lowpass=f=8500,"
          f"loudnorm=I=-17:TP=-1.5:LRA=7,afade=t=out:st={total - 2.8:.3f}:d=2.8[aout]")
run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-i", str(music), "-filter_complex", ";".join(fc),
     "-map", "[vout]", "-map", "[aout]",
     "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p", "-r", "60",
     "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(OUT)])
silent = OUT.with_name(OUT.stem + "-no-music.mp4")
run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(OUT), "-map", "0:v", "-c", "copy", "-movflags", "+faststart", str(silent)])
print(f"wrote {OUT} and {silent}")
