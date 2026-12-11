from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

JADE = (47, 107, 95, 255)
JADE_DARK = (36, 84, 75, 255)
CREAM = (255, 253, 249, 255)
CLAY = (201, 90, 61, 255)
FONT_PATH = r"C:\Windows\Fonts\msyhbd.ttc"


def make_icon(size: int, glyph_ratio: float, with_underline: bool) -> Image.Image:
    scale = size / 512
    img = Image.new("RGBA", (size, size), JADE)
    draw = ImageDraw.Draw(img)
    draw.ellipse(
        (
            int(300 * scale),
            int(-120 * scale),
            int(640 * scale),
            int(220 * scale),
        ),
        fill=(255, 255, 255, 16),
    )
    draw.ellipse(
        (
            int(360 * scale),
            int(-60 * scale),
            int(560 * scale),
            int(140 * scale),
        ),
        fill=(255, 255, 255, 14),
    )

    font = ImageFont.truetype(FONT_PATH, int(300 * glyph_ratio * scale))
    text = "错"
    left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
    width = right - left
    height = bottom - top
    x = (size - width) / 2 - left
    y = (size - height) / 2 - top - int(16 * scale)
    draw.text((x, y), text, font=font, fill=CREAM)

    if with_underline:
        bar_w = int(150 * scale)
        bar_h = int(20 * scale)
        bx = (size - bar_w) // 2
        by = int(392 * scale)
        draw.rounded_rectangle(
            (bx, by, bx + bar_w, by + bar_h),
            radius=bar_h // 2,
            fill=CLAY,
        )
    return img


make_icon(512, 1.0, True).save(OUT / "icon-512.png")
make_icon(192, 1.0, True).save(OUT / "icon-192.png")
make_icon(180, 1.0, True).save(OUT / "apple-touch-icon.png")
make_icon(512, 0.72, False).save(OUT / "icon-maskable-512.png")

print("icons written to", OUT)
