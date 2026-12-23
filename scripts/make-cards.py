"""Close-up pictures for the homepage app cards: a 16:10 crop of each app's screenshot, light and dark.
Usage: python scripts/make-cards.py [folder with stage-dark.png, rally-dark.png, rally-light.png]"""
import json, sys
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent
data = json.loads((root / 'content/apps.json').read_text(encoding='utf8'))
# app: left, top, width in the screenshot (height follows from 16:10)
CROPS = {'Timing': (245, 600, 1400), 'Grid': (45, 540, 1600), 'Paddock': (1090, 130, 1360), 'Circuit': (575, 430, 1305), 'Telemetry': (1160, 860, 1088),
         'Livery': (627, 380, 1285), 'Decals': (932, 225, 755), 'Foundry': (640, 440, 1300), 'Anvil': (130, 350, 1700), 'Frame': (300, 540, 1340)}
# Another screenshot than the first one
SHOTS = {'Grid': 'Second screen'}
out = root / 'public/assets/cards'; out.mkdir(parents=True, exist_ok=True)
def crop(src, box, name):
    x, y, w = box; im = Image.open(src).convert('RGB'); h = round(w / 1.6)
    im.crop((x, y, min(x + w, im.width), min(y + h, im.height))).resize((800, 500), Image.LANCZOS).save(out / name, quality=86)
for app, box in CROPS.items():
    shots = data['galleries'][app]; shot = next((s for s in shots if s['label'] == SHOTS.get(app)), shots[0])
    for theme in ('light', 'dark'): crop(root / 'public/assets/apps' / app.lower() / shot[theme], box, f'{app.lower()}-{theme}.webp')
if len(sys.argv) > 1:
    d = Path(sys.argv[1])
    for theme in ('light', 'dark'):
        crop(d / 'stage-dark.png', (88, 625, 1290), f'stage-{theme}.webp')  # dark in both themes: Stage 0.10.0's Match race screen is hard to read in light
        crop(d / f'rally-{theme}.png', (655, 786, 670), f'rally-{theme}.webp')
