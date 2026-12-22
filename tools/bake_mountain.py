"""Turn the Mt. Yotei elevation grid into the two small files the page loads.

  python tools/bake_mountain.py <folder holding yotei_dem_u16.bin and yotei_dem_meta.json>

Writes assets/yotei.bin   heights on a polar grid centred on the crater (uint16, decimetres)
       assets/yotei.webp  three stacked greyscale maps: slope east, slope north, ridge/gully
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / "assets"
CX, CY = 1096, 1032          # crater centre, in grid pixels
RMAX = 6500.0                # metres
RINGS, SPOKES, POW = 160, 400, 1.6
STRETCH = 1.5                # vertical stretch, must match js/scene.js
TEX, WARP = 960, 0.65

meta = json.loads((SRC / "yotei_dem_meta.json").read_text())
n, mpp = meta["size"], meta["m_per_px"]
h = np.fromfile(SRC / "yotei_dem_u16.bin", dtype="<u2").reshape(n, n).astype(np.float32) / 10

def at(field, east, north):
    return map_coordinates(field, [CY - north / mpp, CX + east / mpp], order=1, mode="nearest")

r = RMAX * (np.arange(RINGS) / (RINGS - 1)) ** POW
a = np.arange(SPOKES) / SPOKES * 2 * np.pi
R, A = np.meshgrid(r, a, indexing="ij")
heights = at(gaussian_filter(h, 0.8), R * np.sin(A), R * np.cos(A))
(np.round(heights * 10)).astype("<u2").tofile(OUT / "yotei.bin")

hs = gaussian_filter(h, 1.1) * STRETCH
gy, gx = np.gradient(hs, mpp)            # gy runs south
nx, ny, nz = -gx, gy, np.ones_like(gx)   # east, north, up
ln = np.sqrt(nx * nx + ny * ny + 1)
nx, ny = nx / ln, ny / ln
relief = np.tanh((gaussian_filter(h, 1.2) - gaussian_filter(h, 11)) / 16)

t = (np.arange(TEX) + 0.5) / TEX * 2 - 1
U, V = np.meshgrid(t, -t)                # row 0 is north
rho = np.hypot(U, V)
rr = RMAX * np.clip(rho, 0, 1.02) ** (1 / WARP)
E, N = U / np.maximum(rho, 1e-6) * rr, V / np.maximum(rho, 1e-6) * rr
maps = [np.clip(127.5 + 127.5 * at(f, E, N), 0, 255) for f in (nx, ny, relief)]
Image.fromarray(np.vstack(maps).astype(np.uint8)).save(OUT / "yotei.webp", quality=80, method=6)
print("heights", heights.min(), heights.max(), "| crater floor", heights[0].mean())
for f in ("yotei.bin", "yotei.webp"):
    print(f, (OUT / f).stat().st_size)
