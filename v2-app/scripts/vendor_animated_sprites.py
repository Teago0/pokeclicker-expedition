#!/usr/bin/env python3
"""Vendoriza sprites ANIMADOS Gen V (Black/White) do repositório
PokeAPI/sprites para public/sprites/pokemon/animated/ e gera
src/data/animatedSprites.ts com as dimensões de cada GIF.

Arte oficial Game Freak, sem licença livre — projeto de fã não
comercial, sem hotlink em runtime (ver docs/assets.md).

Uso: python3 scripts/vendor_animated_sprites.py
"""
import concurrent.futures
import os
import struct
import urllib.request

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "sprites", "pokemon", "animated")
BASE = (
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/"
    "sprites/pokemon/versions/generation-v/black-white/animated/"
)
VARIANTS = {"": "", "back/": "back/", "shiny/": "shiny/", "back/shiny/": "back/shiny/"}


def species_ids():
    pokemon_dir = os.path.join(ROOT, "public", "sprites", "pokemon")
    return sorted(
        int(f[:-4])
        for f in os.listdir(pokemon_dir)
        if f.endswith(".png") and f[:-4].isdigit()
    )


def fetch(job):
    variant, species_id = job
    dest = os.path.join(OUT, variant, f"{species_id}.gif")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if not os.path.exists(dest):
        data = urllib.request.urlopen(
            BASE + variant + f"{species_id}.gif", timeout=60
        ).read()
        with open(dest, "wb") as fh:
            fh.write(data)
    with open(dest, "rb") as fh:
        header = fh.read(10)
    width, height = struct.unpack("<HH", header[6:10])
    return variant, species_id, width, height, os.path.getsize(dest)


def main():
    ids = species_ids()
    jobs = [(v, i) for v in VARIANTS for i in ids]
    with concurrent.futures.ThreadPoolExecutor(16) as pool:
        results = list(pool.map(fetch, jobs))
    dims = {"": {}, "back/": {}}
    total = 0
    for variant, species_id, width, height, size in results:
        total += size
        if variant in dims:
            dims[variant][species_id] = (width, height)

    def record(name, table):
        lines = [f"export const {name}: Readonly<Record<number, readonly [number, number]>> = {{"]
        for species_id in sorted(table):
            w, h = table[species_id]
            lines.append(f"  {species_id}: [{w}, {h}],")
        lines.append("};")
        return "\n".join(lines)

    content = f"""/**
 * Dimensões [largura, altura] dos GIFs animados Gen V vendorizados em
 * public/sprites/pokemon/animated/ (frente e costas; shiny tem as
 * mesmas dimensões). GERADO por scripts/vendor_animated_sprites.py.
 * Cobertura: {len(dims[''])}/{len(ids)} frente, {len(dims['back/'])}/{len(ids)} costas
 * (inclui Steelix/Scizor e as 17 formas Mega).
 */
{record("ANIMATED_DIMS_FRONT", dims[""])}

{record("ANIMATED_DIMS_BACK", dims["back/"])}

/** Há GIF animado vendorizado para esta forma/lado? */
export function hasAnimatedSprite(speciesId: number, back: boolean): boolean {{
  return speciesId in (back ? ANIMATED_DIMS_BACK : ANIMATED_DIMS_FRONT);
}}
"""
    with open(os.path.join(ROOT, "src", "data", "animatedSprites.ts"), "w") as fh:
        fh.write(content)
    print(f"{len(results)} GIFs, {total / 1e6:.1f} MB, ids={len(ids)}")


if __name__ == "__main__":
    main()
