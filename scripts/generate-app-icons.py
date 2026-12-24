#!/usr/bin/env python3
"""
Generates every CamPlus app icon from the logo drawn as vectors, so it stays
sharp at any size and always has room around it.

    python3 -m venv /tmp/icons && /tmp/icons/bin/pip install pillow
    /tmp/icons/bin/python scripts/generate-app-icons.py

Writes:
  iOS      ios/especonnectFront/Images.xcassets/AppIcon.appiconset (all sizes + Contents.json)
  Android  mipmap-*/ic_launcher.png, ic_launcher_round.png  (Android 7 and older)
           mipmap-*/ic_launcher_foreground.png + mipmap-anydpi-v26/*.xml (adaptive, Android 8+)

The logo coordinates come from src/assets/images/logoGreen.png (192 px),
centered on (0, 0). Every slanted edge has the same slope as the cap, and
the gaps between pieces are the same ~16 px, as in the original.
"""
import json
import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREEN = (16, 90, 57)       # #105A39 colors.primary
YELLOW = (247, 182, 52)    # #F7B634 colors.accent
WHITE = (255, 252, 249)

# Logo height in source units (from the cap's top to the U's bottom).
LOGO_HEIGHT = 193.0
# How much of the icon's height the logo takes. Apple's grid and Material
# keylines put the main shape around 55-62%; this leaves clear room around it.
SQUARE_RATIO = 0.56
# Adaptive icons: 108 dp canvas, only a 66 dp circle is always visible.
# The logo's farthest point is ~97 units from its center: fit it in ~60 dp.
ADAPTIVE_RATIO = (60 / 108)
SUPERSAMPLE = 4


def ellipse_arc(cx, cy, rx, ry, start_deg, end_deg, steps=96):
    pts = []
    for i in range(steps + 1):
        a = math.radians(start_deg + (end_deg - start_deg) * i / steps)
        pts.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
    return pts


def logo_shapes():
    """(color, polygon) in source units, logo centered on (0, 0)."""
    cap = [(0, -96.5), (70, -61), (0, -25.5), (-70, -61)]

    out_half, in_half = 62.0, 26.75
    arm_top_outer, arm_top_inner = -41.0, -23.5
    outer_straight, outer_ry = 41.2, 55.2
    inner_straight, inner_ry = 35.0, 31.6
    u = [(-out_half, arm_top_outer), (-out_half, outer_straight)]
    u += ellipse_arc(0, outer_straight, out_half, outer_ry, 180, 0)  # bottom, left to right
    u += [(out_half, outer_straight), (out_half, arm_top_outer),
          (in_half, arm_top_inner), (in_half, inner_straight)]
    u += ellipse_arc(0, inner_straight, in_half, inner_ry, 0, 180)  # inner bottom, right to left
    u += [(-in_half, inner_straight), (-in_half, arm_top_inner)]

    tie = [(-13.5, -15.75), (0, -9), (13.5, -15.75), (13.5, 33.25), (0, 40), (-13.5, 33.25)]
    return [(WHITE, cap), (YELLOW, u), (WHITE, tie)]


def render(size, logo_ratio, background=GREEN, shape='square'):
    """RGBA icon. shape: 'square' (full bleed), 'circle', or None (transparent, logo only)."""
    big = size * SUPERSAMPLE
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    if shape == 'square':
        draw.rectangle([0, 0, big, big], fill=background)
    elif shape == 'circle':
        draw.ellipse([0, 0, big - 1, big - 1], fill=background)
    scale = big * logo_ratio / LOGO_HEIGHT
    c = big / 2
    for color, poly in logo_shapes():
        draw.polygon([(c + x * scale, c + y * scale) for x, y in poly], fill=color)
    return img.resize((size, size), Image.LANCZOS)


def ios():
    folder = os.path.join(ROOT, 'ios/especonnectFront/Images.xcassets/AppIcon.appiconset')
    slots = [('iphone', 20, 2), ('iphone', 20, 3), ('iphone', 29, 2), ('iphone', 29, 3),
             ('iphone', 40, 2), ('iphone', 40, 3), ('iphone', 60, 2), ('iphone', 60, 3),
             ('ios-marketing', 1024, 1)]
    images = []
    for idiom, pt, scale in slots:
        px = pt * scale
        name = f'AppIcon-{pt}@{scale}x.png'
        # Apple rejects icons with transparency: flatten to RGB.
        render(px, SQUARE_RATIO).convert('RGB').save(os.path.join(folder, name))
        images.append({'filename': name, 'idiom': idiom, 'scale': f'{scale}x', 'size': f'{pt}x{pt}'})
    with open(os.path.join(folder, 'Contents.json'), 'w') as f:
        json.dump({'images': images, 'info': {'author': 'xcode', 'version': 1}}, f, indent=2)
        f.write('\n')


def android():
    res = os.path.join(ROOT, 'android/app/src/main/res')
    densities = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for name, k in densities.items():
        folder = os.path.join(res, f'mipmap-{name}')
        legacy = round(48 * k)
        render(legacy, SQUARE_RATIO).save(os.path.join(folder, 'ic_launcher.png'))
        render(legacy, SQUARE_RATIO, shape='circle').save(os.path.join(folder, 'ic_launcher_round.png'))
        render(round(108 * k), ADAPTIVE_RATIO, shape=None).save(os.path.join(folder, 'ic_launcher_foreground.png'))

    anydpi = os.path.join(res, 'mipmap-anydpi-v26')
    os.makedirs(anydpi, exist_ok=True)
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
           '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@color/ic_launcher_background" />\n'
           '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
           '</adaptive-icon>\n')
    for name in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        with open(os.path.join(anydpi, name), 'w') as f:
            f.write(xml)

    values = os.path.join(res, 'values')
    with open(os.path.join(values, 'ic_launcher_background.xml'), 'w') as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                '    <color name="ic_launcher_background">#105A39</color>\n</resources>\n')


if __name__ == '__main__':
    ios()
    android()
    preview = os.environ.get('ICON_PREVIEW')
    if preview:
        render(512, SQUARE_RATIO).save(os.path.join(preview, 'preview_square.png'))
        render(512, SQUARE_RATIO, shape='circle').save(os.path.join(preview, 'preview_round.png'))
        fg = render(432, ADAPTIVE_RATIO, shape=None)
        bg = Image.new('RGBA', (432, 432), GREEN + (255,))
        bg.alpha_composite(fg)
        mask = Image.new('L', (432, 432), 0)
        ImageDraw.Draw(mask).ellipse([54, 54, 378, 378], fill=255)  # 72 dp visible circle
        out = Image.new('RGBA', (432, 432), (255, 255, 255, 255))
        out.paste(bg, (0, 0), mask)
        out.save(os.path.join(preview, 'preview_adaptive_circle.png'))
    print('icons written')
