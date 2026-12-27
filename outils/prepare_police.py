"""Fabrique assets/polices/ligne-pixel.woff2 à partir de Monocraft (OFL 1.1, Idrees Hassan).
Monocraft donne la même largeur à toutes les lettres ; ici chacune reprend sa largeur propre, plus un pixel.
Usage : python3 outils/prepare_police.py Monocraft.ttf   (version 3.0, https://github.com/IdreesInc/Monocraft/releases)
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

PX = 120
LETTRES = "".join(map(chr, range(0x20, 0x7F))) + "".join(map(chr, range(0xA0, 0x100))) + "ŒœŸ–—‘’“”•…€™−×\u202f\u2009"
# lettres redessinées, du haut vers le bas (rangée 7 = haut des capitales, 1 = ligne de base)
FINES = {
    "i": {7: "#", 5: "#", 4: "#", 3: "#", 2: "#", 1: "#"},
    "l": {7: "#.", 6: "#.", 5: "#.", 4: "#.", 3: "#.", 2: "#.", 1: ".#"},
    "î": {8: ".#.", 7: "#.#", 5: ".#.", 4: ".#.", 3: ".#.", 2: ".#.", 1: ".#."},
    # un Q qui ne se confond pas avec un O (ZQSD)
    "Q": {7: ".###.", 6: "#...#", 5: "#...#", 4: "#...#", 3: "#.#.#", 2: "#..#.", 1: ".##.#"},
    "ï": {7: "#.#", 5: ".#.", 4: ".#.", 3: ".#.", 2: ".#.", 1: ".#."},
}
f = TTFont(sys.argv[1])
for t in ("GSUB", "GPOS", "GDEF", "kern"):
    if t in f:
        del f[t]
cm = f.getBestCmap()
o = Options()
o.layout_features, o.hinting, o.name_IDs, o.notdef_outline = [], False, ["*"], True
s = Subsetter(o)
s.populate(unicodes=[ord(c) for c in LETTRES if ord(c) in cm])
s.subset(f)
cm, gs, glyf, hmtx = f.getBestCmap(), f.getGlyphSet(), f["glyf"], f["hmtx"]
neufs = {}
for code, nom in cm.items():
    c = chr(code)
    p = TTGlyphPen(None)
    if c in FINES:
        for y, l in FINES[c].items():
            for x, v in enumerate(l):
                if v == "#":
                    a, b = x * PX, (y - 1) * PX
                    p.moveTo((a, b)); p.lineTo((a, b + PX)); p.lineTo((a + PX, b + PX)); p.lineTo((a + PX, b)); p.closePath()
        larg = max(map(len, FINES[c].values())) * PX + PX
    else:
        b = BoundsPen(gs)
        gs[nom].draw(b)
        if not b.bounds:
            neufs[nom] = (None, 2 * PX if c in "\u202f\u2009" else 4 * PX)
            continue
        gs[nom].draw(TransformPen(p, (1, 0, 0, 1, -b.bounds[0], 0)))
        larg = round(b.bounds[2] - b.bounds[0]) + PX
    neufs[nom] = (p, larg)
for nom, (p, larg) in neufs.items():
    if p:
        glyf[nom] = p.glyph()
    hmtx[nom] = (larg, 0)
f["post"].isFixedPitch = 0
f["OS/2"].panose.bProportion = 0
for r in f["name"].names:
    if r.nameID in (1, 3, 4, 16):
        r.string = "Ligne Pixel"
    elif r.nameID == 6:
        r.string = "LignePixel"
f.flavor = "woff2"
f.save("assets/polices/ligne-pixel.woff2")
print(len(cm), "caractères")
