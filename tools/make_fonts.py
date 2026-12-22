"""Build the site's fonts.

  python tools/make_fonts.py <folder with the Zen Kaku Gothic New .ttf files>

Summit   original capitals drawn for this site from the Love of Powder logo: straight cuts, peaked stems.
Zen Kaku Gothic New (SIL Open Font Licence) is cut down to the characters the site uses.
"""
import sys
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools import subset
from fontTools.ttLib import TTFont

OUT = Path(__file__).resolve().parent.parent / "assets" / "fonts"

# Each glyph: width, then shapes. x runs right, y runs down, capital height is 100.
G = {
 "A": (84, ["42,0 84,100 53,100 48,84 34,84 29,100 0,100", "41,38 36,62 47,62"]),
 "B": (68, ["0,7 18,0 50,4 65,18 65,38 57,48 68,60 68,82 52,100 0,100", "28,24 28,38 36,38 40,34 40,27 37,24", "28,59 28,76 38,76 42,72 42,63 38,59"]),
 "C": (66, ["40,0 66,12 66,36 40,36 40,30 35,25 32,25 27,32 27,69 32,76 36,76 40,70 40,63 66,63 66,82 50,100 19,100 0,82 0,24"]),
 "D": (70, ["0,7 18,0 47,5 70,28 70,74 48,100 0,100", "28,26 28,75 35,75 42,67 42,35 36,27"]),
 "E": (60, ["0,7 18,0 60,8 58,29 28,25 28,39 53,39 53,60 28,60 28,76 60,76 60,100 0,100"]),
 "F": (58, ["0,7 18,0 58,8 56,29 28,25 28,42 52,42 52,64 28,64 28,100 0,100"]),
 "G": (70, ["42,0 68,13 68,34 42,34 42,29 36,25 33,25 27,32 27,69 33,76 37,76 42,71 42,64 34,64 34,46 70,46 70,82 53,100 19,100 0,82 0,24"]),
 "H": (72, ["0,7 14,0 28,8 28,38 44,38 44,8 58,0 72,7 72,100 44,100 44,62 28,62 28,100 0,100"]),
 "I": (28, ["0,7 14,0 28,8 28,100 0,100"]),
 "J": (56, ["28,7 42,0 56,8 56,80 38,100 14,100 0,86 0,62 26,62 26,70 28,72"]),
 "K": (74, ["0,7 14,0 28,8 28,36 45,2 74,8 52,48 74,100 43,100 32,72 28,78 28,100 0,100"]),
 "L": (58, ["0,7 14,0 28,8 28,75 58,75 58,100 0,100"]),
 "M": (94, ["0,8 20,0 47,46 74,0 94,8 94,100 67,100 67,56 54,80 40,80 27,56 27,100 0,100"]),
 "N": (76, ["0,8 20,0 49,50 49,8 62,0 76,8 76,100 56,100 27,50 27,100 0,100"]),
 "O": (74, ["37,0 74,26 74,78 54,100 20,100 0,78 0,26", "37,28 27,37 27,68 33,75 41,75 47,68 47,37"]),
 "P": (68, ["0,7 18,0 50,5 68,22 68,48 50,68 28,68 28,100 0,100", "28,25 28,45 36,45 41,40 41,30 36,26"]),
 "Q": (76, ["37,0 74,26 74,72 68,80 76,92 62,104 53,94 48,100 20,100 0,78 0,26", "37,28 27,37 27,68 33,75 38,75 32,66 44,56 47,60 47,37"]),
 "R": (72, ["0,7 18,0 50,5 68,22 68,44 56,58 72,100 43,100 32,67 28,67 28,100 0,100", "28,25 28,44 36,44 41,39 41,30 36,26"]),
 "S": (64, ["34,0 62,13 60,34 36,27 30,27 27,31 31,37 50,43 64,58 64,80 45,100 20,100 0,88 3,65 26,75 33,75 37,70 33,64 14,57 0,42 0,20"]),
 "T": (68, ["34,0 68,9 68,31 48,28 48,100 20,100 20,28 0,31 0,9"]),
 "U": (72, ["0,7 14,0 28,8 28,68 33,75 39,75 44,68 44,8 58,0 72,7 72,80 54,100 18,100 0,80"]),
 "V": (82, ["0,7 14,0 28,8 41,58 54,8 68,0 82,7 56,100 26,100"]),
 "W": (112, ["0,7 14,0 28,8 37,56 48,18 56,8 64,18 75,56 84,8 98,0 112,7 92,100 67,100 56,64 45,100 20,100"]),
 "X": (80, ["2,8 18,0 32,8 40,28 49,8 62,0 78,8 56,50 80,100 50,100 40,75 30,100 0,100 24,50"]),
 "Y": (78, ["0,7 14,0 28,8 39,38 50,8 64,0 78,7 53,66 53,100 25,100 25,66"]),
 "Z": (62, ["0,8 30,0 62,8 62,28 30,76 62,76 62,100 0,100 0,80 31,31 0,31"]),
 "0": (68, ["34,0 68,24 68,78 49,100 19,100 0,78 0,24", "34,27 26,36 26,68 31,75 37,75 42,68 42,36"]),
 "1": (40, ["0,20 24,0 40,6 40,100 12,100 12,42 0,46"]),
 "2": (64, ["32,0 62,14 62,42 32,76 64,76 64,100 0,100 0,78 34,38 34,30 28,28 24,38 0,36 0,18"]),
 "3": (64, ["32,0 62,12 62,36 52,48 64,60 64,82 46,100 16,100 0,86 0,66 26,68 30,76 36,74 36,64 30,60 20,60 20,40 30,40 35,34 34,27 28,27 25,34 0,32 0,14"]),
 "4": (72, ["40,0 58,6 58,58 72,58 72,80 58,80 58,100 31,100 31,80 0,80 0,60", "31,36 22,58 31,58"]),
 "5": (64, ["2,6 28,0 60,6 58,29 28,26 28,36 48,36 64,50 64,80 46,100 16,100 0,88 2,66 26,75 33,75 37,69 36,60 30,57 2,60"]),
 "6": (66, ["38,0 62,10 60,32 36,28 28,34 28,40 48,38 66,52 66,80 48,100 18,100 0,80 0,28", "28,60 28,72 33,77 38,76 40,70 38,60 33,57"]),
 "7": (60, ["0,8 28,0 60,8 60,28 34,100 4,100 30,31 0,31"]),
 "8": (66, ["33,0 62,14 62,36 54,46 66,58 66,82 48,100 18,100 0,82 0,58 12,46 4,36 4,14", "33,22 27,27 27,33 33,38 39,33 39,27", "33,57 26,63 26,73 31,78 35,78 40,73 40,63"]),
 "9": (66, ["33,0 66,20 66,72 28,100 4,90 6,68 30,72 38,66 38,60 18,62 0,48 0,20", "33,23 27,28 26,36 28,43 33,43 38,40 38,28"]),
 "!": (28, ["0,7 14,0 28,8 24,62 4,62", "3,72 25,72 25,100 3,100"]),
 "?": (60, ["30,0 60,14 60,40 40,56 40,64 14,64 14,46 34,36 34,28 28,27 24,36 0,34 0,16", "14,72 40,72 40,100 14,100"]),
 ".": (26, ["0,74 26,74 26,100 0,100"]),
 ",": (26, ["0,74 26,74 26,96 10,118 2,112 8,100 0,100"]),
 "'": (22, ["0,5 11,0 22,6 17,36 5,36"]),
 "-": (40, ["0,40 40,40 40,62 0,62"]),
 "&": (80, ["36,0 58,12 58,30 46,44 54,54 60,44 78,52 68,70 80,84 62,100 52,90 38,100 16,100 0,84 0,62 14,48 8,34 8,14", "34,20 28,26 32,34 38,28", "30,62 25,68 30,78 38,76"]),
 "/": (48, ["28,0 48,6 20,100 0,100"]),
 "+": (56, ["17,24 39,20 39,40 56,40 56,62 39,62 39,82 17,82 17,62 0,62 0,40 17,40"]),
 "%": (88, ["18,6 36,18 36,40 24,50 10,50 0,40 0,18", "18,20 13,25 13,34 16,38 20,38 23,34 23,25", "62,0 80,6 28,100 10,100", "70,50 88,62 88,84 76,96 62,96 52,84 52,62", "70,64 65,69 65,78 68,82 72,82 75,78 75,69"]),
 ":": (26, ["0,34 26,34 26,58 0,58", "0,76 26,76 26,100 0,100"]),
 "°": (34, ["17,0 34,12 34,24 24,34 10,34 0,24 0,12", "17,10 11,15 11,21 14,24 20,24 23,21 23,15"]),
}
UP, GAP = 7, 9     # units per drawing unit, side space either side of a glyph (drawing units / 2)

def area(p): return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2
def inside(pt, poly):
    c, n = False, len(poly)
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        if (y1 > pt[1]) != (y2 > pt[1]) and pt[0] < (x2 - x1) * (pt[1] - y1) / (y2 - y1) + x1: c = not c
    return c

def outline(shapes):
    polys = [[tuple(map(float, q.split(","))) for q in s.split()] for s in shapes]
    pen = TTGlyphPen(None)
    for i, p in enumerate(polys):
        hole = any(j != i and inside(p[0], q) for j, q in enumerate(polys))
        pts = [(round((x + GAP / 2) * UP), round((100 - y) * UP)) for x, y in p]
        if (area(pts) > 0) != hole: pts = pts[::-1]       # solids clockwise, holes the other way
        pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
    return pen.glyph()

def build_summit():
    names, cmap, glyphs, widths = [".notdef", "space"], {32: "space"}, {}, {}
    empty = TTGlyphPen(None).glyph()
    glyphs[".notdef"], glyphs["space"] = empty, TTGlyphPen(None).glyph()
    widths[".notdef"] = widths["space"] = (34 * UP, 0)
    for ch, (w, shapes) in G.items():
        n = f"u{ord(ch):04X}"; names.append(n); cmap[ord(ch)] = n
        if ch.isalpha(): cmap[ord(ch.lower())] = n
        glyphs[n] = outline(shapes); widths[n] = (round((w + GAP) * UP), round(GAP / 2 * UP))
    cmap[0x2019] = cmap[39]; cmap[0x2212] = cmap[45]
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(widths)
    fb.setupHorizontalHeader(ascent=820, descent=-180)
    fb.setupNameTable({"familyName": "Summit LOP", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=820, sTypoDescender=-180, usWinAscent=860, usWinDescent=200, sCapHeight=700, sxHeight=700, usWeightClass=900)
    fb.setupPost()
    fb.font.flavor = "woff"; fb.save(OUT / "summit.woff")

def cut(src, dst, extra=""):
    text = "".join(map(chr, range(32, 127))) + "‘’“”…·–−×°éèêëáàâäåãçñóòôöõøúùûüíìîïßæœÉÈÀÁÄÅÇÑÓÖØÜ↑↓→←↗❄♥©" + extra
    opt = subset.Options(); opt.flavor = "woff"; opt.layout_features = ["kern", "liga", "palt"]; opt.name_IDs = ["*"]; opt.notdef_outline = True
    f = TTFont(src); sub = subset.Subsetter(opt); sub.populate(text=text); sub.subset(f)
    for ch in "°−":     # drawn for full-width Japanese setting, so bring the sides in
        n = f.getBestCmap()[ord(ch)]; g = f["glyf"][n]; g.coordinates.translate((45 - g.xMin, 0)); g.recalcBounds(f["glyf"]); f["hmtx"][n] = (g.xMax + 45, 45)
    f.flavor = "woff"; f.save(OUT / dst)

if __name__ == "__main__":
    src = Path(sys.argv[1])
    build_summit()
    cut(src / "zenkakugothicnew_ZenKakuGothicNew-Medium.ttf", "zen-medium.woff")
    cut(src / "zenkakugothicnew_ZenKakuGothicNew-Black.ttf", "zen-black.woff", "移ろいうつ羊蹄山冬")
    (OUT / "OFL-ZenKakuGothicNew.txt").write_bytes((src / "zenkakugothicnew_OFL.txt").read_bytes())
    for f in sorted(OUT.glob("*.woff")): print(f.name, f.stat().st_size)
