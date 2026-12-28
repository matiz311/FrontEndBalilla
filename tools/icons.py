"""Generates every logo file of the project (original artwork): the B of Balilla, made of a rod with its bearing and two
players seen from above, one per team. Needs Pillow. Run from the repository root: python3 tools/icons.py

One drawing, three levels of detail on a 512 grid: full (app icons), bold (up to 48 px and the website header) and a
16 px version aligned to the pixel grid. Colours are the ones of DESIGN.md."""
from pathlib import Path
from PIL import Image, ImageDraw

FELT, CHALK, STEEL, TEAM_A, TEAM_B = '#0f5132', '#e9efe6', '#c9ced1', '#7db7f5', '#f59a7b'
RES = Path('android/app/src/main/res')
DENSITIES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}

# rod (x0, x1), spine (x0, y0, x1, y1, radius), lobes (x0, y0, x1, y1), holes (cx, cy, r)
FULL = dict(rod=(157, 183), spine=(140, 108, 200, 404, 14), lobes=((206, 108, 366, 244), (206, 260, 386, 404)),
            holes=((290, 176, 26), (304, 332, 28)))
BOLD = dict(rod=None, spine=(96, 32, 192, 480, 18), lobes=((192, 32, 400, 240), (192, 256, 416, 480)),
            holes=((292, 136, 38), (300, 368, 42)))
TINY = dict(rod=None, spine=(96, 32, 192, 480, 0), lobes=((192, 32, 384, 224), (192, 256, 416, 480)),
            holes=((288, 128, 32), (304, 368, 46)))


def logo(size, art=FULL, *, scale=1.0, tile=None, shape='square', rod='bleed', mono=None):
    """The logo on a size x size canvas; scale 1 maps the 512 grid to the whole canvas, around its centre."""
    k = 16 if size <= 64 else 8 if size <= 256 else 4  # supersampling
    n = size * k
    u = n / 512 * scale
    p = lambda v: n / 2 + (v - 256) * u
    img = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if tile:
        if shape == 'round': d.ellipse([0, 0, n - 1, n - 1], fill=tile)
        else: d.rounded_rectangle([0, 0, n - 1, n - 1], radius={'square': 0, 'soft': n * 96 / 512}[shape], fill=tile)
    def box(x0, y0, x1, y1, fill, radius=0):
        d.rounded_rectangle([round(p(x0)), round(p(y0)), round(p(x1)) - 1, round(p(y1)) - 1], radius=radius * u, fill=fill)
    if art['rod']:
        x0, x1 = art['rod']
        if rod == 'bleed': d.rectangle([round(p(x0)), 0, round(p(x1)) - 1, n], fill=mono or STEEL)
        else: box(x0, 50, x1, 462, mono or STEEL)
    for (x0, y0, x1, y1), colour in zip(art['lobes'], (TEAM_A, TEAM_B)):
        r = (y1 - y0) / 2
        box(x0, y0, x1 - r, y1, mono or colour)
        box(x1 - 2 * r, y0, x1, y1, mono or colour, r)
    for cx, cy, r in art['holes']:
        d.ellipse([p(cx - r), p(cy - r), p(cx + r) - 1, p(cy + r) - 1], fill=tile or (0, 0, 0, 0))
    x0, y0, x1, y1, r = art['spine']
    box(x0, y0, x1, y1, mono or CHALK, r)
    if tile and shape != 'square':  # the rod stays inside the tile
        mask = Image.new('L', (n, n), 0)
        m = ImageDraw.Draw(mask)
        if shape == 'round': m.ellipse([0, 0, n - 1, n - 1], fill=255)
        else: m.rounded_rectangle([0, 0, n - 1, n - 1], radius=n * 96 / 512, fill=255)
        img.putalpha(mask)
    # Premultiplied while shrinking, so that the transparent edges do not darken.
    return img.convert('RGBa').reduce(k).convert('RGBA')


def save(img, path, opaque=False):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    (img.convert('RGB') if opaque else img).save(path, optimize=True)


def favicon(path):
    frames = [logo(s, TINY if s == 16 else BOLD, tile=FELT, shape='soft') for s in (48, 32, 16)]
    frames[0].save(path, format='ICO', sizes=[f.size for f in frames], append_images=frames[1:])


def main():
    # PWA: the players stay inside the circle of radius 40% that maskable icons keep.
    for name, size in (('icon-192', 192), ('icon-512', 512), ('icon-maskable-512', 512), ('apple-touch-icon', 180)):
        save(logo(size, tile=FELT), f'public/icons/{name}.png', opaque=True)
    # Website: its icon-192 is the brand of the header, drawn at 36-40 px, hence the bold version.
    save(logo(192, BOLD, tile=FELT), 'site/icon-192.png', opaque=True)
    save(logo(180, tile=FELT), 'site/apple-touch-icon.png', opaque=True)
    for path in ('public/favicon.ico', 'site/favicon.ico'): favicon(path)
    # Android: the adaptive layers are 108 dp and the launcher shows the central 72; monochrome is for themed icons.
    for density, k in DENSITIES.items():
        folder = RES / f'mipmap-{density}'
        save(logo(round(48 * k), tile=FELT, shape='soft'), folder / 'ic_launcher.png')
        save(logo(round(48 * k), tile=FELT, shape='round'), folder / 'ic_launcher_round.png')
        save(logo(round(108 * k), scale=72 / 108), folder / 'ic_launcher_foreground.png')
        save(logo(round(108 * k), scale=72 / 108, rod='short', mono='#ffffff'), folder / 'ic_launcher_monochrome.png')
    for path in sorted(RES.glob('drawable*/splash.png')):
        with Image.open(path) as old: width, height = old.size
        side = round(min(width, height) * 0.36)
        mark = logo(side, rod='short')
        splash = Image.new('RGB', (width, height), FELT)
        splash.paste(mark, ((width - side) // 2, (height - side) // 2), mark)
        save(splash, path)


if __name__ == '__main__':
    main()
