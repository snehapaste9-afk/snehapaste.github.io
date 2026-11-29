#!/usr/bin/env python3
"""Cuts the ORIGINAL hero animation into a lightweight pose sequence for the scrub interaction
(originals are never modified).

Your file has a solid black background (no alpha), so this script:
  1. crops to the figure and scales to 1280x1080,
  2. keys out the black background (only black connected to the frame edge, so black ink lines are kept),
  3. trims the long identical hold at the end, saves each DISTINCT pose once as WebP-with-alpha,
  4. writes assets/hero/frames.js (the timeline that js/hero.js scrubs through; a .js file so the site also works when opened by double-click).

Usage:  python3 tools/build_hero.py "path/to/animation.mkv"
Needs:  ffmpeg, python3, numpy, pillow, scipy
"""
import sys, json, subprocess, shutil, pathlib, numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = sys.argv[1] if len(sys.argv) > 1 else "assets/original/landing-page-animation/animation selftransparentbg.mkv"
CROP = "crop=2048:1728:1792:432"       # w:h:x:y of the figure inside the 3840x2160 frame
SIZE = (1280, 1080)
TRIM_THRESHOLD = 0.10                  # last frame that still changes by more than this ends the animation
DEDUPE_THRESHOLD = 0.12                # new image only when a frame differs from the last kept pose by more than this
OUT = pathlib.Path("assets/hero"); TMP = pathlib.Path("/tmp/hero_frames")
shutil.rmtree(TMP, ignore_errors=True); TMP.mkdir(parents=True)
for old in OUT.glob("pose_*.webp"): old.unlink()

subprocess.run(["ffmpeg","-v","error","-i",SRC,"-vf",f"{CROP},scale={SIZE[0]}:{SIZE[1]}:flags=lanczos",str(TMP/"%03d.png")],check=True)

def key(path):
    a = np.array(Image.open(path).convert("RGB")).astype(np.float32); mx = a.max(axis=2)
    lab, _ = ndi.label(mx <= 8)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    band = ndi.binary_dilation(bg, iterations=3) & ~bg
    alpha = np.ones(mx.shape, np.float32); alpha[bg] = 0
    alpha[band] = np.clip((mx[band] - 6) / 22, 0, 1)
    return Image.fromarray(np.dstack([a, alpha*255]).astype(np.uint8), "RGBA")

frames = [key(p) for p in sorted(TMP.glob("*.png"))]
small = [np.array(f.resize((320, 270))).astype(np.int16) for f in frames]
diffs = [0] + [np.abs(small[i] - small[i-1]).mean() for i in range(1, len(frames))]
last = max(i for i, d in enumerate(diffs) if d > TRIM_THRESHOLD)          # end of the real animation

files, timeline, kept = [], [], None
for i in range(last + 1):
    if kept is None or np.abs(small[i] - small[kept]).mean() > DEDUPE_THRESHOLD:
        name = f"pose_{len(files):02d}.webp"; frames[i].save(OUT/name, quality=90, method=6); files.append(name); kept = i
    timeline.append(len(files) - 1)
open(OUT/"frames.js","w").write("window.HERO_FRAMES = " + json.dumps({"w": SIZE[0], "h": SIZE[1], "fps": 24, "files": files, "timeline": timeline}) + ";\n")
print(f"{len(frames)} source frames -> animation ends at frame {last}; {len(files)} distinct poses; timeline length {len(timeline)}")
print("timeline:", timeline)
