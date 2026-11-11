"""Cut decorative scenery from Paul's tile sheets (kept in pocket-tactics/tiles-src)
and copy the ball sprites from PokéMAPs. Run with: python3 -I pipeline/cut-scene.py"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT.parent
SRC = ASSETS / "pocket-tactics" / "tiles-src"
OUT = ROOT / "public" / "scene"
OUT.mkdir(parents=True, exist_ok=True)

seasons = Image.open(SRC / "seasons.png").convert("RGBA")
CUTS = {
    "grass": (0, 0, 128, 128),
    "tree": (31, 258, 99, 419),
    "pine": (29, 450, 97, 608),
    "flowers-red": (36, 194, 94, 222),
    "flowers-mixed": (162, 194, 222, 222),
    "field-pink": (238, 627, 392, 759),
    "field-yellow": (102, 772, 256, 908),
    "reeds": (0, 631, 155, 768),
    "sapling": (100, 230, 126, 252),
}
for name, box in CUTS.items():
    seasons.crop(box).save(OUT / f"{name}.png")

gen4 = Image.open(SRC / "gen4.png").convert("RGBA")
gen4.crop((182, 146, 198, 162)).save(OUT / "water.png")
gen4.crop((182, 162, 198, 178)).save(OUT / "lily.png")

# Balls are cropped to their pixels (the source canvas is mostly empty) so they can be drawn large.
for ball in ["poke-ball", "great-ball", "ultra-ball", "master-ball"]:
    im = Image.open(ASSETS / "wheremon" / "public" / "content" / "balls" / f"{ball}.png").convert("RGBA")
    im.crop(im.getbbox()).save(ROOT / "public" / "balls" / f"{ball}.png")
print("scene + balls written")
