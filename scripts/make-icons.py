# Generates the app icons into public/. Run: npm run icons
from PIL import Image, ImageDraw

BG, ACC = (10, 11, 13), (212, 255, 58)

def draw(size, pad=0.0):
    s = size * 4  # supersample for smooth edges
    im = Image.new('RGB', (s, s), BG)
    d = ImageDraw.Draw(im)
    inner = s * (1 - 2 * pad)
    o = s * pad
    def R(x0, y0, x1, y1, r):
        d.rounded_rectangle([o + inner * x0, o + inner * y0, o + inner * x1, o + inner * y1], radius=inner * r, fill=ACC)
    cy = 0.5
    R(0.26, cy - 0.03, 0.74, cy + 0.03, 0.02)          # bar
    R(0.17, cy - 0.20, 0.26, cy + 0.20, 0.035)          # inner plates
    R(0.74, cy - 0.20, 0.83, cy + 0.20, 0.035)
    R(0.10, cy - 0.13, 0.17, cy + 0.13, 0.03)           # outer plates
    R(0.83, cy - 0.13, 0.90, cy + 0.13, 0.03)
    return im.resize((size, size), Image.LANCZOS)

draw(512).save('public/icon-512.png')
draw(192).save('public/icon-192.png')
draw(180).save('public/apple-touch-icon.png')
draw(64).save('public/favicon.png')
draw(512, pad=0.12).save('public/icon-maskable-512.png')
print('icons written')
