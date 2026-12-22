"""Generates the PWA icons (original artwork: a ball between two foosball rods). Run: python3 tools/icons.py"""
from PIL import Image, ImageDraw

GREEN, WHITE, LINE = (15, 81, 50), (255, 255, 255), (198, 228, 210)


def icon(size: int, safe: float) -> Image.Image:
    img = Image.new("RGB", (size, size), GREEN)
    d = ImageDraw.Draw(img)
    c, r = size / 2, size * safe / 2  # drawable radius (maskable icons keep content in the 80% safe zone)
    w = max(2, int(size * 0.035))
    for x in (c - r * 0.62, c + r * 0.62):  # rods
        d.rounded_rectangle([x - w, c - r * 0.9, x + w, c + r * 0.9], radius=w, fill=LINE)
        for y in (c - r * 0.45, c + r * 0.45):  # players
            d.rounded_rectangle([x - w * 2.6, y - w * 3.2, x + w * 2.6, y + w * 3.2], radius=w * 1.5, fill=WHITE)
    br = r * 0.26
    d.ellipse([c - br, c - br, c + br, c + br], fill=WHITE, outline=LINE, width=max(1, w // 2))
    return img


for name, size, safe in [("icon-192", 192, 0.9), ("icon-512", 512, 0.9), ("icon-maskable-512", 512, 0.7), ("apple-touch-icon", 180, 0.85)]:
    icon(size, safe).save(f"public/icons/{name}.png", optimize=True)
