# Makes a WebP copy next to every app screenshot and site photo, so pages load faster.
# The build uses the WebP when it exists and the original otherwise; the originals stay for
# social previews and search engines. Run after adding screenshots: python -I scripts/make-webp.py
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDERS = [os.path.join(ROOT, 'public', 'assets', 'apps'), os.path.join(ROOT, 'src', 'restyle-assets')]

made = skipped = before = after = 0
for folder in FOLDERS:
    for base, _, files in os.walk(folder):
        for name in files:
            stem, ext = os.path.splitext(name)
            if ext.lower() not in ('.png', '.jpg', '.jpeg') or stem.startswith('icon'):
                continue
            src = os.path.join(base, name)
            dst = os.path.join(base, stem + '.webp')
            if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
                skipped += 1
                continue
            with Image.open(src) as im:
                im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
                im.save(dst, 'WEBP', quality=88, method=6)
            before += os.path.getsize(src)
            after += os.path.getsize(dst)
            made += 1
print(f'{made} made ({before // 1048576} MB -> {after // 1048576} MB), {skipped} already up to date.', file=sys.stderr)
