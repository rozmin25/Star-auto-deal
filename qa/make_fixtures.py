"""Creates the sample photos and deliberately hostile files the QA suites upload (into /tmp/fx)."""
import os, random
from PIL import Image, ImageDraw
os.makedirs("/tmp/fx", exist_ok=True); random.seed(1)
Image.effect_noise((3600, 2400), 90).convert("RGB").save("/tmp/fx/big.jpg", quality=95)       # >8 MB: forces browser-side resizing
g = Image.new("RGB", (4000, 3000)); d = ImageDraw.Draw(g)
for x in range(0, 4000, 4): d.line([(x, 0), (x, 3000)], fill=(x // 16 % 256, 120, 200 - x // 24 % 200), width=4)
g.save("/tmp/fx/wide.png")
Image.new("RGB", (800, 600), (30, 130, 90)).save("/tmp/fx/small.webp")
Image.new("RGB", (800, 600), (180, 32, 42)).save("/tmp/fx/a.jpg"); Image.new("RGB", (800, 600), (40, 90, 160)).save("/tmp/fx/b.jpg")
open("/tmp/fx/shell.jpg", "wb").write(b"<?php system($_GET['c']); ?>")                       # script disguised as an image
open("/tmp/fx/x.svg", "w").write("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'></svg>")
Image.new("RGB", (50, 50)).save("/tmp/fx/anim.gif")
Image.open("/tmp/fx/a.jpg").save("/tmp/fx/lies.png", format="JPEG")                          # JPEG bytes with a .png name
open("/tmp/fx/huge.jpg", "wb").write(b"\xff\xd8\xff\xe0" + os.urandom(5 * 1024 * 1024))     # over the 4 MB limit
print("fixtures written to /tmp/fx")
