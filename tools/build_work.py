#!/usr/bin/env python3
"""Turns the ORIGINAL portfolio files into web-friendly assets (originals are never modified).
For every video: a 720p MP4 (lightbox), a tiny silent looping preview (grid + marquee) and a poster.
For every image: a WebP (max 1600px). Also renders the Ugaoo storyboard PDF to images,
copies the resume + case-study PDFs, and writes assets/work/media.js.
Usage: python3 tools/build_work.py "path/to/portfolio website referances"
Needs: ffmpeg, ffprobe, pillow, poppler (pdftoppm)."""
import sys, json, subprocess, pathlib, shutil
from PIL import Image, ImageChops

SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "../portfolio website referances")
OUT = pathlib.Path("assets/work"); D = pathlib.Path("assets/docs"); R = pathlib.Path("assets/resume")
for p in (OUT, D, R): p.mkdir(parents=True, exist_ok=True)
run = lambda *a: subprocess.run([str(x) for x in a], check=True, capture_output=True)

VIDEOS = {  # id: (brand folder, file)
 "ss-batman":("souled store","batman sneaker (2).mp4"), "ss-deadpool":("souled store","deadpool.mp4"),
 "ss-kalyug":("souled store","kalyug_intro.mp4"), "ss-lion":("souled store","lioncharacterrender (2).mp4"),
 "ss-mixed":("souled store","mixed media.mp4"), "ss-prarambh":("souled store","prarambh_tshirt_intro.mp4"),
 "ss-sneakers":("souled store","sneaker_intros.mp4"), "ss-souledstore":("souled store","souledstore.mp4"),
 "ss-membership":("souled store","souledstore_memebership perks.mp4"), "ss-vikings":("souled store","vikings_collection_intro.mp4"),
 "ss-wolverine":("souled store","wolverine edit.mp4"), "ch-folklore":("chumbak",".HANDDRAWNCHUMBAKD6.mkv"),
 "ug-film":("ugaoo","FINAL_UGAOO BRAND FILM.mp4"), "ack-trailer":("Amar Chitra Katha","FINAL_ACK_TRAILER.mp4"),
 "sys-film":("systematics steels","final animation.mp4")}
IMAGES = {"ack-%d" % i: ("Amar Chitra Katha", "%d.jpg" % i) for i in range(1, 7)}
IMAGES.update({"sys-%d" % i: ("systematics steels", "%d.jpg" % i) for i in range(2, 6)})
IMAGES["pp-hands"] = ("Personal Projects & Illustrations", "Handdrawings (1)_1.jpg")
for i, n in enumerate(["172824", "172846", "172900", "173131", "173205", "173224"], 1):
    IMAGES["pp-%d" % i] = ("Personal Projects & Illustrations", "Screenshot 2026-11-28 %s.png" % n)

def probe(p):
    j = json.loads(run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", p).stdout)
    return j["streams"][0]["width"], j["streams"][0]["height"], float(j["format"]["duration"])

def video(id, folder, f):
    base = OUT / id
    if (OUT / f"{id}_pv.mp4").exists() and (OUT / f"{id}.webp").exists():
        pass  # already built (lets you re-run the script after an interruption)
    p = SRC / folder / f; w, h, d = probe(p); land = w >= h
    vf = "scale=-2:720" if land else "scale=720:-2"
    has_a = bool(run("ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_name", "-of", "csv=p=0", p).stdout.strip())
    if not (OUT / f"{id}_pv.mp4").exists():
        run("ffmpeg", "-y", "-v", "error", "-i", p, "-vf", vf + ",format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
            "-movflags", "+faststart", *(["-c:a", "aac", "-b:a", "96k"] if has_a else ["-an"]), f"{base}.mp4")
        run("ffmpeg", "-y", "-v", "error", "-i", p, "-t", "6", "-vf", ("scale=-2:360" if land else "scale=360:-2") + ",format=yuv420p", "-an",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "33", "-movflags", "+faststart", f"{base}_pv.mp4")
        run("ffmpeg", "-y", "-v", "error", "-ss", str(min(1.0, d * .3)), "-i", p, "-frames:v", "1", "-vf", vf, f"/tmp/{id}.png")
        Image.open(f"/tmp/{id}.png").convert("RGB").save(f"{base}.webp", quality=80, method=6)
    print("video", id, flush=True)
    return {"type": "video", "w": w, "h": h, "dur": round(d, 1), "src": f"assets/work/{id}.mp4",
            "preview": f"assets/work/{id}_pv.mp4", "poster": f"assets/work/{id}.webp", "audio": has_a}

CROP = {"pp-1": (0, 56, 550, 781)}  # web copy only: removes a "Save" button that was captured in the screenshot's top-left corner

def image(id, folder, f, out=None):
    im = Image.open(SRC / folder / f).convert("RGB")
    if id in CROP: im = im.crop(CROP[id])
    w, h = im.size
    im.thumbnail((1600, 1600), Image.LANCZOS); im.save(OUT / f"{id}.webp", quality=82, method=6)
    return {"type": "image", "w": w, "h": h, "src": f"assets/work/{id}.webp"}

media = {}
for id, (folder, f) in IMAGES.items(): media[id] = image(id, folder, f)
print("images done", flush=True)

# Ugaoo storyboards (PDF -> images)
run("pdftoppm", "-r", "200", "-png", SRC / "ugaoo" / "Thumbails & Storyboards Ugaoo.pdf", "/tmp/ugsb")
for i, f in enumerate(sorted(pathlib.Path("/tmp").glob("ugsb-*.png")), 1):
    im = Image.open(f).convert("RGB"); w, h = im.size; im.thumbnail((1600, 1600)); id = f"ug-sb-{i}"
    im.save(OUT / f"{id}.webp", quality=82, method=6); media[id] = {"type": "image", "w": w, "h": h, "src": f"assets/work/{id}.webp"}

# Souled Store storyboard pages (PDF pages 7, 9, 10, 12, 14, 16 -> cropped to the drawing)
SS_PDF = SRC / "souled store" / "The_SouledStore_Sneha_Paste (1).pdf"
for n, pg in enumerate([7, 9, 10, 12, 14, 16], 1):
    run("pdftoppm", "-r", "110", "-f", pg, "-l", pg, "-png", SS_PDF, f"/tmp/ssb{pg}")
    im = Image.open(next(pathlib.Path("/tmp").glob(f"ssb{pg}-*.png"))).convert("RGB")
    im.paste((255, 255, 255), mask=ImageChops.difference(im, Image.new("RGB", im.size, (252, 243, 220))).convert("L").point(lambda v: 255 if v < 8 else 0))  # cream page margins -> white
    r, g, bl = im.split()   # crop to the "ink" (pink/red/blue/grey pencil), dropping the cream/white page margins
    mask = ImageChops.darker(ImageChops.darker(r, g), bl).point(lambda v: 255 if v < 205 else 0).crop((6, 6, im.width - 6, im.height - 6))
    x0, y0, x1, y1 = mask.getbbox(); x0 += 6; x1 += 6; y0 += 6; y1 += 6; pad = 40
    im = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))
    w, h = im.size; id = f"ss-sb-{n}"; im.thumbnail((1600, 1600), Image.LANCZOS); im.save(OUT / f"{id}.webp", quality=82, method=6)
    media[id] = {"type": "image", "w": w, "h": h, "src": f"assets/work/{id}.webp"}

# documents
shutil.copy(SRC / "Resume & Experience" / "SNEHA_PASTE_CV_2026.pdf", R / "Sneha_Paste_CV_2026.pdf")
shutil.copy(SRC / "souled store" / "The_SouledStore_Sneha_Paste (1).pdf", D / "The_Souled_Store_Case_Study.pdf")
shutil.copy(SRC / "ugaoo" / "Brand Selection & Breakdown_SnehaPaste.pdf", D / "Ugaoo_Brand_Breakdown.pdf")

for id, (folder, f) in VIDEOS.items(): media[id] = video(id, folder, f)
open(OUT / "media.js", "w").write("window.MEDIA = " + json.dumps(media, indent=1) + ";\n")
print(len(media), "media entries written")
