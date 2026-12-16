#!/usr/bin/env python3
"""Vendoriza plataformas reais de batalha Gen III para public/sprites/battle/.

Origem: decompilação pública pret/pokeemerald
(graphics/battle_environment/<ambiente>/tiles.png), arte oficial Game
Freak sem licença livre — projeto de fã não comercial, sem hotlink.
A elipse do inimigo ocupa os tiles (0,0)-(128,32); o fundo ao redor
(índices 0/1/15 da paleta) vira alpha por flood fill a partir da borda,
preservando os pontinhos internos da textura da plataforma.
Requer Pillow. Uso: python3 scripts/vendor_battle_platforms.py
"""
import io
import urllib.request
from collections import deque
from pathlib import Path

from PIL import Image

BASE = "https://raw.githubusercontent.com/pret/pokeemerald/master/graphics/battle_environment"
OUT = Path(__file__).resolve().parent.parent / "public" / "sprites" / "battle"

# destino -> ambiente na decompilação
PLATFORMS = {
    "platform-grass.png": "long_grass",
    "platform-forest.png": "tall_grass",
    "platform-cave.png": "cave",
    "platform-water.png": "water",
    "platform-pond.png": "pond_water",
    "platform-gym.png": "building",
    "platform-city.png": "rock",
    "platform-tower.png": "cave",
    "platform-elite.png": "stadium",
    "platform-sand.png": "sand",
    "platform-sky.png": "sky",
}

BACKGROUND_INDICES = {0, 1, 15}


def fetch(env: str) -> Image.Image:
    req = urllib.request.Request(f"{BASE}/{env}/tiles.png", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return Image.open(io.BytesIO(resp.read()))


def extract_platform(tiles: Image.Image) -> Image.Image:
    """Recorta a elipse (128x32) e apaga o fundo conectado à borda."""
    im = tiles.crop((0, 0, 128, 32))
    w, h = im.size
    px = im.load()
    seen = [[False] * w for _ in range(h)]
    queue: deque[tuple[int, int]] = deque()
    for x in range(w):
        queue += [(x, 0), (x, h - 1)]
    for y in range(h):
        queue += [(0, y), (w - 1, y)]
    while queue:
        x, y = queue.popleft()
        if seen[y][x] or px[x, y] not in BACKGROUND_INDICES:
            continue
        seen[y][x] = True
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx]:
                queue.append((nx, ny))
    rgba = im.convert("RGBA")
    alpha = Image.frombytes(
        "L", im.size, bytes(0 if seen[y][x] else 255 for y in range(h) for x in range(w))
    )
    rgba.putalpha(alpha)
    bbox = rgba.getchannel("A").getbbox()
    return rgba.crop(bbox) if bbox else rgba


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    cache: dict[str, Image.Image] = {}
    for dest, env in PLATFORMS.items():
        if env not in cache:
            cache[env] = extract_platform(fetch(env))
        cache[env].save(OUT / dest)
        print(f"{dest}: {cache[env].size[0]}x{cache[env].size[1]} <- battle_environment/{env}")


if __name__ == "__main__":
    main()
