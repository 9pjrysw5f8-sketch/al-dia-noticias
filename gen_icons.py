from PIL import Image, ImageDraw, ImageFont

BG = (15, 17, 21)
ACCENT = (79, 140, 255)
SIZES = [180, 192, 512]

def make_icon(size: int) -> Image.Image:
    img = Image.new("RGB", (size, size), BG)
    draw = ImageDraw.Draw(img)

    pad = int(size * 0.14)
    draw.rounded_rectangle([pad, pad, size - pad, size - pad], radius=int(size * 0.12), outline=ACCENT, width=max(2, size // 40))

    text = "AD"
    font = None
    for fname in ("/System/Library/Fonts/SFNSDisplay.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/System/Library/Fonts/Helvetica.ttc"):
        try:
            font = ImageFont.truetype(fname, int(size * 0.38))
            break
        except Exception:
            continue
    if font is None:
        font = ImageFont.load_default()

    bbox = draw.textbbox((0, 0), text, font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(((size - w) / 2 - bbox[0], (size - h) / 2 - bbox[1]), text, fill=(242, 243, 245), font=font)

    return img

for s in SIZES:
    make_icon(s).save(f"frontend/icons/icon-{s}.png")
    print(f"icon-{s}.png ok")
