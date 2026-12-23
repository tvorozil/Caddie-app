"""Builds full-bleed Caddie home-screen icons from the approved mockup (removes white studio backdrop + squircle edge).
Usage: python3 make_icons.py  (run from anywhere)"""
from PIL import Image, ImageFilter
import numpy as np, os
SRC = "/workspace/caddie_icon_final_exact_wordmark.png"
HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "..", "assets")
src = Image.open(SRC).convert("RGB"); a = np.array(src).astype(np.float32)
S = 1024
# 1. felt vertical gradient from clean felt strip
strip = a[200:790, 190:285]
prof = np.median(strip, axis=1).mean(axis=0) if False else np.median(strip, axis=(1)) # (rows,3)
rows = np.arange(200, 790)
# smooth profile
k = 41; ker = np.ones(k)/k
sm = np.stack([np.convolve(np.pad(prof[:,c],(k//2,k//2),mode="edge"), ker, mode="valid") for c in range(3)], axis=1)
grad = np.zeros((S,3), np.float32)
for y in range(S):
    yy = min(max(y,200),789) - 200
    grad[y] = sm[yy]
bg = np.repeat(grad[:,None,:], S, axis=1)
# 2. felt texture residual, mirror-tiled
patch = a[300:640, 170:290]
resid = patch - patch.mean(axis=1, keepdims=True)
ph, pw = resid.shape[:2]
tile = np.zeros((ph*2, pw*2, 3), np.float32)
tile[:ph,:pw]=resid; tile[:ph,pw:]=resid[:,::-1]; tile[ph:,:pw]=resid[::-1]; tile[ph:,pw:]=resid[::-1,::-1]
reps = (S//tile.shape[0]+1, S//tile.shape[1]+1, 1)
tex = np.tile(tile, reps)[:S,:S]
bg = np.clip(bg + tex, 0, 255)
canvas = Image.fromarray(bg.astype(np.uint8))
# 3. content box with feathered mask, upscaled slightly and centred
box = (290, 118, 770, 842)
crop = src.crop(box)
scale = 1.10
cw, ch = int(crop.width*scale), int(crop.height*scale)
crop = crop.resize((cw, ch), Image.LANCZOS)
mask = Image.new("L", crop.size, 0)
m = np.zeros((ch, cw), np.float32); f = 40
yy, xx = np.mgrid[0:ch, 0:cw]
edge = np.minimum.reduce([xx, cw-1-xx, yy, ch-1-yy]).astype(np.float32)
mask = Image.fromarray((np.clip(edge/f,0,1)*255).astype(np.uint8))
# content centre (bag+clubs+wordmark) approx y 135..820 in source => centre 478 -> box-relative
cy_src = (135+820)/2 - box[1]
px = (S - cw)//2
py = int(S/2 - cy_src*scale)
canvas.paste(crop, (px, py), mask)
canvas = canvas.convert("RGB")
out = os.path.join(HERE, "icons"); os.makedirs(out, exist_ok=True)
canvas.save(os.path.join(ASSETS, "caddie_icon_1024.png"))
canvas.save(os.path.join(out, "icon-1024.png"))
for name, sz in (("apple-touch-icon.png",180),("icon-192.png",192),("icon-512.png",512)):
    canvas.resize((sz,sz), Image.LANCZOS).save(os.path.join(out,name), optimize=True)
canvas.resize((32,32), Image.LANCZOS).save(os.path.join(out,"favicon-32.png"))
print("ok", px, py, cw, ch)
