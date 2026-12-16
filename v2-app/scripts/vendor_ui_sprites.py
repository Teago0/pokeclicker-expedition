#!/usr/bin/env python3
"""Vendoriza sprites reais de UI (Gen III) para public/sprites/ui/.

Origem: decompilação pública pret/pokeemerald (graphics/*), arte oficial
Game Freak sem licença livre — projeto de fã não comercial, sem hotlink.
Os PNGs da decompilação são indexados e o índice 0 é o transparente do
jogo; aqui ele vira alpha 0 e cada sprite é recortado no conteúdo.
Requer Pillow (pip install pillow). Uso: python3 scripts/vendor_ui_sprites.py
"""
import io
import urllib.request
from pathlib import Path

from PIL import Image

BASE = "https://raw.githubusercontent.com/pret/pokeemerald/master/graphics"
OUT = Path(__file__).resolve().parent.parent / "public" / "sprites" / "ui"

# destino -> (caminho na decompilação, recorte opcional (l, t, r, b))
ASSETS = {
    "databox-foe.png": ("battle_interface/healthbox_singles_opponent.png", None),
    "databox-partner.png": ("battle_interface/healthbox_singles_player.png", None),
    "hp-bar.png": ("battle_interface/hpbar.png", None),
    "exp-bar.png": ("battle_interface/expbar.png", None),
    "caught-indicator.png": ("battle_interface/ball_caught_indicator.png", None),
    "arrow-cursor.png": ("interface/arrow_cursor.png", None),
    "scroll-indicator.png": ("interface/scroll_indicator.png", None),
    "party-ball.png": ("party_menu/pokeball.png", (0, 0, 32, 32)),
    "bag.png": ("bag/bag_male.png", (0, 0, 64, 64)),
    "dex-caught-ball.png": ("pokedex/caught_ball.png", None),
    "window-frame.png": ("text_window/1.png", None),
    "message-box.png": ("text_window/message_box.png", None),
}


def fetch(path: str) -> Image.Image:
    req = urllib.request.Request(f"{BASE}/{path}", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return Image.open(io.BytesIO(resp.read()))


def key_out_index0(im: Image.Image) -> Image.Image:
    """Índice 0 da paleta = transparente no GBA; vira alpha 0."""
    if im.mode != "P":
        return im.convert("RGBA")
    rgba = im.convert("RGBA")
    alpha = Image.frombytes("L", im.size, bytes(0 if i == 0 else 255 for i in im.tobytes()))
    rgba.putalpha(alpha)
    return rgba


# Recorte pós-bbox: o databox Gen III traz uma cunha de sombra
# cinza-esverdeada deslocada embaixo/à direita da placa. Em escala
# ~3x ela lê como um ")" solto flutuando (feedback do Thiago,
# revisão 4). Fica só o corpo da placa; a sombra é do CSS, abraçando.
POST_CROP = {
    "databox-foe.png": (0, 0, 92, 24),
    "databox-partner.png": (8, 0, 100, 32),
}

# Espelho da borda direita (revisão 5): o canto inferior direito do
# sprite Gen III tem um notch/escadinha pixelada que lê como ")" sob
# os números de HP (print ampliado do Thiago). A borda esquerda é
# limpa; espelhá-la sobre os 6px da direita fecha o canto sem forma
# de parêntese/pontinhos, mantendo a identidade da placa.
POST_MIRROR_RIGHT_EDGE = {"databox-foe.png", "databox-partner.png"}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for dest, (src, crop) in ASSETS.items():
        im = key_out_index0(fetch(src))
        if crop:
            im = im.crop(crop)
        bbox = im.getchannel("A").getbbox()
        if bbox:
            im = im.crop(bbox)
        if dest in POST_CROP:
            im = im.crop(POST_CROP[dest])
        if dest in POST_MIRROR_RIGHT_EDGE:
            im = im.convert("RGBA")
            w, h = im.size
            for y in range(h):
                for dx in range(6):
                    im.putpixel((w - 1 - dx, y), im.getpixel((dx, y)))
        im.save(OUT / dest)
        print(f"{dest}: {im.size[0]}x{im.size[1]} <- {src}")


if __name__ == "__main__":
    main()
