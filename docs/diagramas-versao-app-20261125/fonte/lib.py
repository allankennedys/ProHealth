"""Biblioteca mínima para desenhar diagramas UML/ER/fluxograma em SVG."""
import math
from xml.sax.saxutils import escape

FONT = 'Arial, "Liberation Sans", "DejaVu Sans", Helvetica, sans-serif'
INK = "#1a1a1a"
GRID = "#6b6b6b"
FILL_HEAD = "#e9edf1"
FILL_SOFT = "#f6f7f9"


class Svg:
    def __init__(self, w, h, title):
        self.w, self.h, self.title = w, h, title
        self.parts = []

    def add(self, s):
        self.parts.append(s)

    # ---------- primitivas ----------
    def rect(self, x, y, w, h, fill="#fff", stroke=INK, sw=1.4, rx=0, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def line(self, x1, y1, x2, y2, sw=1.4, stroke=INK, dash=None, marker_end=None, marker_start=None):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        me = f' marker-end="url(#{marker_end})"' if marker_end else ""
        ms = f' marker-start="url(#{marker_start})"' if marker_start else ""
        self.add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}"{d}{me}{ms}/>')

    def poly(self, pts, sw=1.4, stroke=INK, dash=None, marker_end=None, marker_start=None, fill="none"):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        me = f' marker-end="url(#{marker_end})"' if marker_end else ""
        ms = f' marker-start="url(#{marker_start})"' if marker_start else ""
        p = " ".join(f"{x},{y}" for x, y in pts)
        self.add(f'<polyline points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"{d}{me}{ms}/>')

    def polygon(self, pts, fill="#fff", stroke=INK, sw=1.4):
        p = " ".join(f"{x},{y}" for x, y in pts)
        self.add(f'<polygon points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>')

    def ellipse(self, cx, cy, rx, ry, fill="#fff", stroke=INK, sw=1.4, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def circle(self, cx, cy, r, fill="#fff", stroke=INK, sw=1.4):
        self.add(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')

    def text(self, x, y, s, size=14, anchor="start", weight="normal", style="normal", fill=INK, family=None, spacing=None):
        fam = f' font-family=\'{family}\'' if family else ""
        sp = f' letter-spacing="{spacing}"' if spacing else ""
        self.add(f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}" font-style="{style}" fill="{fill}"{fam}{sp}>{escape(s)}</text>')

    def lines(self, cx, cy, ls, size=14, lh=None, anchor="middle", weight="normal", style="normal", fill=INK):
        """Texto em várias linhas, verticalmente centrado em cy."""
        lh = lh or size * 1.3
        y0 = cy - (len(ls) - 1) * lh / 2 + size * 0.35
        for i, l in enumerate(ls):
            self.text(cx, y0 + i * lh, l, size, anchor, weight, style, fill)

    def label(self, x, y, s, size=12.5, anchor="middle", style="normal", pad=3, weight="normal"):
        """Rótulo com fundo branco (para ficar legível sobre linhas)."""
        w = len(s) * size * 0.52 + 2 * pad
        if anchor == "middle":
            rx = x - w / 2
        elif anchor == "start":
            rx = x - pad
        else:
            rx = x - w + pad
        self.add(f'<rect x="{rx:.1f}" y="{y - size + 1:.1f}" width="{w:.1f}" height="{size + 3}" fill="#fff" opacity="0.92"/>')
        self.text(x, y, s, size, anchor, weight, style)

    # ---------- símbolos UML ----------
    def actor(self, cx, top, name, italic=False, size=15):
        """Boneco palito; top = y do topo da cabeça. Altura total ~ 92."""
        self.circle(cx, top + 11, 11)
        self.line(cx, top + 22, cx, top + 52)
        self.line(cx - 20, top + 32, cx + 20, top + 32)
        self.line(cx, top + 52, cx - 16, top + 76)
        self.line(cx, top + 52, cx + 16, top + 76)
        ls = name if isinstance(name, list) else [name]
        for i, l in enumerate(ls):
            self.text(cx, top + 98 + i * 18, l, size, "middle", weight="bold", style="italic" if italic else "normal")

    def stick_open(self, ):
        pass

    # ---------- saída ----------
    def defs(self):
        return f"""<defs>
<marker id="open" viewBox="0 0 12 10" refX="11" refY="5" markerWidth="12" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto"><polyline points="1,0.8 11,5 1,9.2" fill="none" stroke="{INK}" stroke-width="1.4"/></marker>
<marker id="filled" viewBox="0 0 12 10" refX="11" refY="5" markerWidth="12" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto"><polygon points="0,0 11,5 0,10" fill="{INK}"/></marker>
<marker id="tri" viewBox="0 0 16 14" refX="15" refY="7" markerWidth="16" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><polygon points="1,1 15,7 1,13" fill="#fff" stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/></marker>
<marker id="dia" viewBox="0 0 22 12" refX="21" refY="6" markerWidth="22" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><polygon points="1,6 11,1 21,6 11,11" fill="{INK}" stroke="{INK}" stroke-width="1.2" stroke-linejoin="round"/></marker>
<marker id="diah" viewBox="0 0 22 12" refX="21" refY="6" markerWidth="22" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><polygon points="1,6 11,1 21,6 11,11" fill="#fff" stroke="{INK}" stroke-width="1.2" stroke-linejoin="round"/></marker>
</defs>"""

    def render(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" '
                f'font-family=\'{FONT}\'>\n<title>{escape(self.title)}</title>\n{self.defs()}\n'
                f'<rect width="{self.w}" height="{self.h}" fill="#ffffff"/>\n' + "\n".join(self.parts) + "\n</svg>\n")

    def save(self, path):
        with open(path, "w", encoding="utf-8") as f:
            f.write(self.render())
