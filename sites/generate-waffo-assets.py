"""Render the Waffo upload PNGs with Pillow and the DejaVu/Liberation Sans fonts.

Run python sites/generate-waffo-assets.py from the repository root.
On Debian/Ubuntu the font packages are fonts-dejavu-core and fonts-liberation.
"""

from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageFont


SITES = Path(__file__).resolve().parent
SCALE = 2
WHITE = "#ffffff"
INK = "#0f172a"
INDIGO = "#4f46e5"
VIOLET = "#7c3aed"
NAVY = "#0b2545"
TEAL = "#12b5a5"
MINT = "#7fe6da"


def scaled(values):
    return tuple(round(value * SCALE) for value in values)


@lru_cache
def font(family, size, bold):
    name = family + ("-Bold" if bold else "-Regular" if family == "LiberationSans" else "")
    return ImageFont.truetype(f"{name}.ttf", size * SCALE)


def gradient(size, start, end):
    first, last = (ImageColor.getrgb(color) for color in (start, end))
    width, height = size
    small = Image.new("RGB", (160, 100))
    small.putdata([
        tuple(round(a + (b - a) * (x / 159 * 0.72 + y / 99 * 0.28))
              for a, b in zip(first, last))
        for y in range(100) for x in range(160)
    ])
    return small.resize(scaled((width, height)), Image.Resampling.BICUBIC)


class Artwork:
    def __init__(self, size, start, end, family):
        self.size = size
        self.image = gradient(size, start, end)
        self.draw = ImageDraw.Draw(self.image)
        self.family = family

    def box(self, bounds, radius, fill, outline=None):
        self.draw.rounded_rectangle(scaled(bounds), radius * SCALE, fill,
                                    outline, width=SCALE)

    def line(self, points, fill, width=1):
        self.draw.line(scaled(points), fill, width=width * SCALE, joint="curve")

    def circle(self, bounds, fill=None, outline=None, width=1):
        self.draw.ellipse(scaled(bounds), fill, outline, width=width * SCALE)

    def text(self, x, y, value, size, color, bold=False, anchor="lt"):
        face = font(self.family, size, bold)
        point = scaled((x, y))
        bounds = self.draw.textbbox(point, value, font=face, anchor=anchor)
        assert (0 <= bounds[0] <= bounds[2] <= self.image.width
                and 0 <= bounds[1] <= bounds[3] <= self.image.height), value
        self.draw.text(point, value, fill=color, font=face, anchor=anchor)
        return self.draw.textlength(value, font=face) / SCALE

    def shadow(self, bounds, radius, opacity):
        mask = Image.new("L", self.image.size)
        x, y, right, bottom = bounds
        ImageDraw.Draw(mask).rounded_rectangle(
            scaled((x, y + 14, right, bottom + 14)), radius * SCALE, fill=opacity
        )
        self.image.paste(INK, mask=mask.filter(ImageFilter.GaussianBlur(22 * SCALE)))

    def photo_mark(self, x, y, size):
        tile = gradient((size, size), INDIGO, VIOLET)
        mask = Image.new("L", tile.size)
        ImageDraw.Draw(mask).rounded_rectangle(
            (0, 0, tile.width - 1, tile.height - 1), radius=size * SCALE // 4, fill=255
        )
        self.image.paste(tile, scaled((x, y)), mask)
        self.text(x + size / 2, y + size / 2, "P", round(size * .54), WHITE, True, "mm")

    def save(self, site, filename):
        path = SITES / site / "assets" / "waffo" / filename
        self.image.resize(self.size, Image.Resampling.LANCZOS).save(path, optimize=True)


def form_mark(art, x, y):
    art.box((x, y, x + 148, y + 148), 36, TEAL)
    art.box((x + 42, y + 30, x + 106, y + 118), 9, WHITE)
    art.line((x + 57, y + 53, x + 91, y + 53), "#a7ded9", 5)
    art.line((x + 57, y + 66, x + 83, y + 66), "#a7ded9", 5)
    art.line((x + 61, y + 90, x + 70, y + 99, x + 90, y + 80), "#0a8f83", 5)


def logos():
    art = Artwork((512, 512), WHITE, "#eef2ff", "DejaVuSans")
    art.photo_mark(182, 126, 148)
    art.text(256, 328, "PhotoAnim", 51, INK, True, "mt")
    art.save("photoanim", "logo-512.png")

    art = Artwork((512, 512), "#071a33", "#134b82", "LiberationSans")
    form_mark(art, 182, 126)
    art.text(256, 328, "MyForm413", 58, WHITE, True, "mt")
    art.save("myform413", "logo-512.png")


def prompt_preview(art):
    art.circle((737, 76, 1157, 496), None, "#e0e7ff")
    art.circle((713, 52, 1181, 520), None, "#e0e7ff")
    art.shadow((706, 150, 1114, 461), 24, 40)
    art.box((706, 150, 1114, 461), 24, WHITE, "#c7d2fe")
    art.text(738, 183, "Source image", 20, INK, True)
    art.box((738, 216, 1082, 314), 12, "#eef2ff")
    art.circle((941, 235, 973, 267), "#c7d2fe")
    art.draw.polygon(scaled((754, 300, 812, 258, 846, 286, 899, 241, 980, 300)),
                     fill="#c7d2fe")
    art.draw.polygon(scaled((845, 300, 910, 263, 945, 284, 1002, 253, 1066, 300)),
                     fill="#a5b4fc")
    art.circle((891, 296, 929, 334), INDIGO)
    art.line((910, 305, 910, 324), WHITE, 2)
    art.line((904, 318, 910, 324, 916, 318), WHITE, 2)
    art.text(738, 349, "Text prompt", 20, INDIGO, True)
    art.text(738, 384, "Layered mountains under a", 19, "#334155")
    art.text(738, 411, "soft lavender sky.", 19, "#334155")


def photo_product(pro):
    art = Artwork((1200, 630), WHITE, "#eef2ff", "DejaVuSans")
    prompt_preview(art)
    art.photo_mark(76, 62, 38)
    art.text(126, 70, "PhotoAnim", 26, INK, True)
    art.text(76, 190, "MONTHLY PLAN" if pro else "ONE-TIME PACK", 19, INDIGO, True)
    art.text(74, 230, "Pro Monthly" if pro else "Credits (200)", 67, INK, True)
    art.text(76, 320, "Up to 1,000 conversions per month" if pro
             else "200 image-to-prompt conversions", 27, "#334155")
    price_width = art.text(75, 392, "$9.99" if pro else "$4.99", 61, INDIGO, True)
    art.text(75 + price_width + 14, 414, "/ month" if pro else "one-time", 24, "#334155")
    art.line((76, 526, 1124, 526), "#c7d2fe")
    art.text(76, 551, "Image to prompt generator", 20, "#334155")
    art.text(1124, 551, "IMAGE IN  /  TEXT OUT", 17, INDIGO, True, "rt")
    art.save("photoanim", "pro-monthly.png" if pro else "credits-200.png")


def statement_preview(art):
    art.box((797, 152, 1116, 476), 22, "#123a66", "#37658b")
    art.shadow((748, 119, 1074, 460), 22, 95)
    art.box((748, 119, 1074, 460), 22, WHITE)
    art.text(776, 151, "FORM 413", 16, "#0a6f66", True)
    art.text(776, 182, "Personal Financial", 26, NAVY, True)
    art.text(776, 213, "Statement", 26, NAVY, True)
    art.line((776, 255, 1046, 255), "#d3deea", 2)
    for y, label in ((275, "Assets"), (319, "Liabilities")):
        art.text(776, y + 4, label, 18, "#55667e")
        art.box((980, y + 1, 1046, y + 18), 4, "#eaf1f8")
    art.box((775, 365, 1047, 429), 10, "#e3f7f4")
    art.text(791, 387, "Net worth", 19, NAVY, True)
    art.line((1003, 395, 1011, 403, 1025, 386), "#0a8f83", 3)


def form_product(first):
    art = Artwork((1200, 630), "#071a33", "#134b82", "LiberationSans")
    art.circle((727, 82, 1159, 514), None, "#315f86")
    art.circle((706, 61, 1180, 535), None, "#315f86")
    statement_preview(art)
    art.text(76, 69, "MyForm413", 35, WHITE, True)
    art.text(76, 166, "FIRST STATEMENT" if first else "DIGITAL DOWNLOAD", 20, MINT, True)
    art.text(74, 201, "SBA Form 413", 68, WHITE, True)
    art.text(74, 276, "Download (First)" if first else "Download", 68, WHITE, True)
    art.text(76, 369, "Completed personal financial statement PDF", 25, "#dceafb")
    price_width = art.text(74, 423, "$19" if first else "$29", 65, MINT, True)
    art.text(74 + price_width + 15, 443, "one-time", 24, "#dceafb")
    art.line((76, 526, 1124, 526), "#49759a")
    art.text(76, 551, "Independent tool · Not affiliated with the SBA", 21, "#dceafb")
    art.text(1124, 551, "DIGITAL PDF", 18, MINT, True, "rt")
    art.save("myform413", "form-413-download-first.png" if first else "form-413-download.png")


if __name__ == "__main__":
    logos()
    for variant in (False, True):
        photo_product(variant)
        form_product(variant)
