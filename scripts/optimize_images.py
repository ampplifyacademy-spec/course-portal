"""Create .webp copies of the site's large raster images (idempotent).

Usage (from the repo root):
    py -3.12 scripts/optimize_images.py            # default target list below
    py -3.12 scripts/optimize_images.py path ...   # specific files or folders

For every .png/.jpg/.jpeg target a .webp with the same name and the same
pixel dimensions is written next to it. A .webp that is already newer than its
source is left alone, so running the script again changes nothing. The source
file is never modified or deleted (pages may still link to it, and social /
OS consumers such as og-image.png and the icons need PNG).

Requires Pillow (pip install pillow).
"""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Raster images that public pages actually show. Icons, og-image.png and the
# favicon stay PNG on purpose and are not listed here.
DEFAULT_TARGETS = [
    'images/cases',
    'assets/company-seal.png',
]

# Per-file quality overrides (default 80). The seal is printed on agreements,
# so it keeps a little more detail.
QUALITY = {
    'assets/company-seal.png': 90,
}
DEFAULT_QUALITY = 80
EXTS = ('.png', '.jpg', '.jpeg')


def iter_sources(targets):
    for t in targets:
        path = os.path.join(ROOT, t)
        if os.path.isdir(path):
            for name in sorted(os.listdir(path)):
                if name.lower().endswith(EXTS):
                    yield os.path.join(path, name)
        elif path.lower().endswith(EXTS) and os.path.isfile(path):
            yield path
        else:
            print('skip (not found or not png/jpg):', t)


def convert(src):
    rel = os.path.relpath(src, ROOT).replace(os.sep, '/')
    dst = os.path.splitext(src)[0] + '.webp'
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        print(f'up to date  {rel}')
        return os.path.getsize(src), os.path.getsize(dst)
    q = QUALITY.get(rel, DEFAULT_QUALITY)
    with Image.open(src) as im:
        has_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
        im = im.convert('RGBA' if has_alpha else 'RGB')
        im.save(dst, 'WEBP', quality=q, method=6)
    a, b = os.path.getsize(src), os.path.getsize(dst)
    print(f'wrote       {rel} -> .webp  {a:,} -> {b:,} bytes (q={q})')
    return a, b


def main():
    targets = sys.argv[1:] or DEFAULT_TARGETS
    before = after = 0
    for src in iter_sources(targets):
        a, b = convert(src)
        before += a
        after += b
    print(f'total {before:,} -> {after:,} bytes')


if __name__ == '__main__':
    main()
