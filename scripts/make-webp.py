#!/usr/bin/env python3
"""Generate the responsive WebP variants used by the <picture> tags.

For every JPG in public/images/pans          -> <name>-500.webp and <name>-900.webp
For every JPG in public/images/slideshow/1000x400 and 1000x600workers -> <name>-600.webp and <name>-1000.webp
Run it after adding or replacing a photo (needs Pillow: pip install Pillow).
The team photos also get a tiny <name>-blur.webp (blurred carousel background).
Existing up-to-date files are skipped.
"""
import glob
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'images')
JOBS = [
    ('pans', (500, 900)),
    (os.path.join('slideshow', '1000x400'), (600, 1000)),
    (os.path.join('slideshow', '1000x600workers'), (600, 1000)),
]
QUALITY = 78
BLUR_FOLDER = os.path.join('slideshow', '1000x600workers')  # tiny <name>-blur.webp, used as blurred background
BLUR_WIDTH = 48

for folder, widths in JOBS:
    for src in sorted(glob.glob(os.path.join(ROOT, folder, '*.jpg'))):
        base = src[:-4]
        image = None
        for width in widths:
            dest = f'{base}-{width}.webp'
            if os.path.exists(dest) and os.path.getmtime(dest) >= os.path.getmtime(src):
                continue
            image = image or Image.open(src).convert('RGB')
            resized = image if image.width <= width else image.resize(
                (width, round(image.height * width / image.width)), Image.LANCZOS)
            resized.save(dest, 'WEBP', quality=QUALITY, method=6)
            print('created', os.path.relpath(dest, ROOT))
        if folder == BLUR_FOLDER:
            blur = f'{base}-blur.webp'
            if not (os.path.exists(blur) and os.path.getmtime(blur) >= os.path.getmtime(src)):
                image = image or Image.open(src).convert('RGB')
                tiny = image.resize((BLUR_WIDTH, max(1, round(image.height * BLUR_WIDTH / image.width))), Image.LANCZOS)
                tiny.save(blur, 'WEBP', quality=50, method=6)
                print('created', os.path.relpath(blur, ROOT))
