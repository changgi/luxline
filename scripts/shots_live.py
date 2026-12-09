#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""대표 스크린샷 — 라이브 KO/EN 1920(첫 화면·전체)·390. deliverables 폴더에 남긴다.

사용법: python3 scripts/shots_live.py <slug> <base-url> <out-dir>
"""
from __future__ import annotations

import os
import pathlib
import sys

for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402


def main() -> int:
    slug = sys.argv[1]
    base = sys.argv[2].rstrip("/") + "/"
    out = pathlib.Path(sys.argv[3])
    out.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        b = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        for lang in ("ko", "en"):
            url = base if lang == "ko" else base + "?lang=en"
            for w, h, tag in ((1920, 1080, "1920"), (390, 844, "390")):
                ctx = b.new_context(
                    viewport={"width": w, "height": h},
                    is_mobile=(w == 390),
                    has_touch=(w == 390),
                    device_scale_factor=1,
                )
                page = ctx.new_page()
                page.goto(url, wait_until="load")
                page.wait_for_timeout(1800)
                page.screenshot(path=str(out / f"{slug}-{lang}-{tag}.png"), full_page=True)
                if w == 1920:
                    page.screenshot(path=str(out / f"{slug}-{lang}-{tag}-first.png"))
                ctx.close()
                print(out / f"{slug}-{lang}-{tag}.png")
        b.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
