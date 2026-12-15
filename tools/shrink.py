import sys
from PIL import Image
src, dst, cap = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src)
im.load()
if max(im.size) > cap:
    s = cap / max(im.size)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
im.save(dst, 'WEBP', quality=86, method=6, lossless=False)
