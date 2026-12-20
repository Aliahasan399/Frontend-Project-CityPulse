from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

INK = (7, 18, 19, 255)
ACCENT = (245, 181, 68, 255)
ACCENT_INK = (28, 19, 4, 255)


def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    if maskable:
        draw.rectangle((0, 0, s, s), fill=INK)
        box_size = int(s * 0.56)
    else:
        draw.rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.22), fill=INK)
        box_size = int(s * 0.62)

    left = (s - box_size) // 2
    top = (s - box_size) // 2
    draw.rounded_rectangle(
        (left, top, left + box_size, top + box_size),
        radius=int(box_size * 0.29),
        fill=ACCENT,
    )

    # Pulse line mapped into a 32x32 reference grid inside the accent tile.
    ref = [
        (5.5, 17.2),
        (10.7, 17.2),
        (13.0, 9.8),
        (16.8, 22.9),
        (19.7, 13.8),
        (21.6, 17.2),
        (26.5, 17.2),
    ]
    unit = box_size / 32.0
    pts = [(left + x * unit, top + y * unit) for x, y in ref]
    width = max(2, int(2.7 * unit))
    draw.line(pts, fill=ACCENT_INK, width=width, joint="curve")
    for px, py in (pts[0], pts[-1]):
        r = width / 2
        draw.ellipse((px - r, py - r, px + r, py + r), fill=ACCENT_INK)

    return img.resize((size, size), Image.Resampling.LANCZOS)


draw_icon(192).save(OUT / "icon-192.png")
draw_icon(512).save(OUT / "icon-512.png")
draw_icon(512, maskable=True).save(OUT / "icon-512-maskable.png")
draw_icon(180).save(OUT / "apple-touch-icon.png")
print("icons written to", OUT)
