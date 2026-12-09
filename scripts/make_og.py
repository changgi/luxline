#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Luxline 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (238, 241, 244)
CARD = (251, 252, 254)
INK = (17, 24, 32)
INK2 = (27, 37, 48)
MUT = (70, 82, 94)
FAINT = (86, 99, 112)
RULE = (203, 213, 222)
GREEN = (35, 69, 60)
GREEN_2 = (53, 96, 79)
RUST = (139, 63, 42)
AMBER = (122, 90, 18)
OK = (43, 90, 69)
TRACK = (224, 231, 238)
CREAM = (240, 245, 240)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Luxline">\n'
    '<rect width="64" height="64" rx="13" fill="#23453c"/>\n'
    '<path d="M32 9l13 25H19L32 9z" fill="#f0f5f0" opacity="0.30"/>\n'
    '<rect x="17" y="36" width="30" height="18" rx="3" fill="#f0f5f0"/>\n'
    '<path d="M22 43h20M22 48h13" stroke="#23453c" stroke-width="2.2" stroke-linecap="round"/>\n'
    '<circle cx="45" cy="20" r="6.5" fill="#8b3f2a"/>\n'
    '</svg>\n'
)


def lamp(d, s, cx, cy, paper, beam):
    """조명 원뿔 — (cx, cy) 꼭짓점, s 배율."""
    d.polygon([(cx - 5 * s, cy), (cx + 5 * s, cy), (cx + 15 * s, cy + 24 * s), (cx - 15 * s, cy + 24 * s)], fill=beam)
    d.rounded_rectangle([cx - 7 * s, cy - 4 * s, cx + 7 * s, cy + 2 * s], radius=max(1, int(2 * s)), fill=paper)


def plinth(d, s, cx, cy, paper, ink):
    """전시품 자리 — 받침과 작은 액자."""
    d.rounded_rectangle([cx - 12 * s, cy + 20 * s, cx + 12 * s, cy + 24 * s], radius=max(1, int(1.5 * s)), fill=paper)
    d.rounded_rectangle([cx - 8 * s, cy + 6 * s, cx + 8 * s, cy + 20 * s], radius=max(1, int(1.5 * s)), fill=paper)
    for i in range(2):
        y = cy + 11 * s + i * 4 * s
        d.line([cx - 5 * s, y, cx + 5 * s, y], fill=ink, width=max(1, int(1.3 * s)))


def icons() -> None:
    (ASSETS / "favicon.svg").write_text(SVG, encoding="utf-8")
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        s = size / 64
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=GREEN)
        lamp(d, s * 0.95, 32 * s, 10 * s, CREAM, (58, 96, 84))
        plinth(d, s * 0.95, 32 * s, 17 * s, CREAM, GREEN)
        r = 5.5 * s
        d.ellipse([45 * s - r, 20 * s - r, 45 * s + r, 20 * s + r], fill=RUST)
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(228, 233, 238), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(228, 233, 238), width=1)
    d.rectangle([0, 0, W, 10], fill=GREEN)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=GREEN)
    lamp(d, 1.15, 91, 66, CREAM, (58, 96, 84))
    plinth(d, 1.15, 91, 74, CREAM, GREEN)
    d.ellipse([106 - 5, 62 - 5, 106 + 5, 62 + 5], fill=RUST)
    d.text((136, 50), "Luxline", font=serif_b(40), fill=INK)
    d.text((138, 106), "전시환경 점검 · display light check", font=sans(17), fill=MUT)

    d.text((64, 172), "이 전시품,", font=serif_b(52), fill=INK)
    d.text((64, 238), "3개월을 버티는가", font=serif_b(50), fill=INK)
    d.text((64, 334), "조도·적산조도·온습도·공기질·자외선 차단을", font=sans(21), fill=INK2)
    d.text((64, 370), "여덟 신호로 전시품마다 짚습니다.", font=sans(21), fill=INK2)

    d.rounded_rectangle([742, 122, 1146, 520], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((770, 146), "표본 · 한빛기록관 2026 겨울 특별전", font=sans_b(17), fill=INK)
    d.rounded_rectangle([770, 182, 846, 260], radius=12, fill=(245, 227, 220), outline=RUST, width=2)
    d.text((798, 198), "C", font=serif_b(40), fill=RUST)
    d.text((866, 190), "61.1", font=serif_b(50), fill=GREEN)
    d.text((1006, 218), "/ 100", font=mono(21), fill=FAINT)

    bars = [("식별·전시실", 0.84), ("재질·한도", 1.00), ("조도", 0.42), ("적산조도", 0.10),
            ("온·습도", 0.66), ("공기질", 0.84), ("차단·진열장", 0.58), ("측정·기록", 0.66)]
    y = 292
    for name, ratio in bars:
        d.text((770, y - 2), name, font=sans(12), fill=MUT)
        L, R = 856, 1112
        d.rounded_rectangle([L, y, R, y + 8], radius=4, fill=TRACK)
        col = RUST if ratio < 0.7 else (OK if ratio >= 0.9 else (96, 112, 128))
        d.rounded_rectangle([L, y, L + int((R - L) * ratio), y + 8], radius=4, fill=col)
        y += 23
    d.text((770, 482), "전시품 12건 · 지적 20건 · 전송 0", font=sans(15), fill=MUT)
    d.text((64, 540), "changgi.github.io/luxline · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
