import math
from lib import *


def edge(cx, cy, rx, ry, px, py):
    """Ponto na borda da elipse (cx,cy,rx,ry) na direção de (px,py)."""
    dx, dy = px - cx, py - cy
    t = math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2) or 1
    return cx + dx / t, cy + dy / t


class UC:
    def __init__(self, svg, ident, cx, cy, lines, rx=118, ry=36):
        self.svg, self.id, self.cx, self.cy, self.rx, self.ry = svg, ident, cx, cy, rx, ry
        svg.ellipse(cx, cy, rx, ry, fill="#fff")
        n = len(lines)
        total = 14 + n * 17
        top = cy - total / 2
        svg.text(cx, top + 10, ident, 11, "middle", fill="#555")
        for i, l in enumerate(lines):
            svg.text(cx, top + 14 + (i + 1) * 17 - 4, l, 14, "middle")

    def pt(self, px, py):
        return edge(self.cx, self.cy, self.rx, self.ry, px, py)


def link(svg, a, b, kind=None, label=None, lab_dx=0, lab_dy=0):
    """Liga dois elementos (UC ou ponto). kind: None | include | extend."""
    ax, ay = (a.cx, a.cy) if isinstance(a, UC) else a
    bx, by = (b.cx, b.cy) if isinstance(b, UC) else b
    p1 = a.pt(bx, by) if isinstance(a, UC) else a
    p2 = b.pt(ax, ay) if isinstance(b, UC) else b
    if kind:
        svg.line(*p1, *p2, dash="6 5", marker_end="open")
        mx, my = (p1[0] + p2[0]) / 2 + lab_dx, (p1[1] + p2[1]) / 2 + lab_dy
        svg.label(mx, my, "«include»" if kind == "include" else "«extend»", 12.5, style="italic")
    else:
        svg.line(*p1, *p2)


def fig_usuario():
    W, H = 1500, 1160
    s = Svg(W, H, "Diagrama de casos de uso — Paciente e Familiar")
    s.rect(200, 190, 1100, 930, sw=1.8)
    s.text(224, 222, "ProHealth", 17, weight="bold")

    # atores
    s.actor(750, 46, [], italic=True)
    s.text(782, 84, "Usuário", 15, weight="bold", style="italic")
    s.actor(100, 720, "Paciente")
    s.actor(1400, 720, ["Familiar /", "Cuidador"])
    # generalizações (Paciente e Familiar especializam Usuário)
    s.poly([(100, 714), (100, 20), (750, 20), (750, 45)], marker_end="tri")
    s.poly([(1400, 714), (1400, 20), (750, 20)])

    row_y = 390
    xs = [294, 446, 598, 750, 902, 1054, 1206]
    names = [
        ("UC01", ["Cadastrar conta"]),
        ("UC02", ["Autenticar-se"]),
        ("UC03", ["Recuperar acesso"]),
        ("UC04", ["Editar perfil"]),
        ("UC05", ["Configurar", "privacidade"]),
        ("UC06", ["Gerenciar remédios", "e lembretes"]),
        ("UC24", ["Ativar notificações", "no navegador"]),
    ]
    shared = [UC(s, i, x, row_y, l, rx=74, ry=44) for x, (i, l) in zip(xs, names)]
    termos = UC(s, "UC07", 294, 505, ["Aceitar termos", "de uso"], rx=82, ry=40)
    link(s, shared[0], termos, "include")
    # barramento do ator abstrato até os casos de uso compartilhados
    s.line(750, 122, 750, 305)
    s.line(xs[0], 305, xs[-1], 305)
    for x in xs:
        s.line(x, 305, x, row_y - 44)

    lx, rx_ = 430, 1070
    paciente_ucs = [
        ("UC08", ["Registrar glicemia"]),
        ("UC09", ["Registrar pressão arterial"]),
        ("UC10", ["Consultar histórico", "e gráficos"]),
        ("UC11", ["Receber lembretes"]),
        ("UC12", ["Acionar contato", "de emergência"]),
        ("UC13", ["Consultar código", "de vínculo"]),
    ]
    familiar_ucs = [
        ("UC14", ["Vincular paciente", "por código"]),
        ("UC15", ["Selecionar paciente", "acompanhado"]),
        ("UC16", ["Acompanhar painel", "do paciente"]),
        ("UC17", ["Definir metas", "de saúde"]),
        ("UC18", ["Gerar relatório", "em PDF"]),
        ("UC19", ["Visualizar alertas"]),
    ]
    ys = [615, 705, 795, 885, 975, 1065]
    pac = [UC(s, i, lx, y, l, rx=128, ry=40) for y, (i, l) in zip(ys, paciente_ucs)]
    fam = [UC(s, i, rx_, y, l, rx=128, ry=40) for y, (i, l) in zip(ys, familiar_ucs)]
    # barramentos ortogonais (evitam que as linhas atravessem outros casos de uso)
    s.poly([(122, 752), (250, 752)])
    s.line(250, ys[0], 250, ys[-1])
    for y in ys:
        s.line(250, y, lx - 128, y)
    s.poly([(1378, 752), (1250, 752)])
    s.line(1250, ys[0], 1250, ys[-1])
    for y in ys:
        s.line(1250, y, rx_ + 128, y)

    lg_x, lg_y = 640, 760
    s.rect(lg_x, lg_y, 220, 250, fill=FILL_SOFT, stroke="#9a9a9a", sw=1)
    s.text(lg_x + 14, lg_y + 26, "Legenda", 13.5, weight="bold")
    s.ellipse(lg_x + 36, lg_y + 62, 24, 15)
    s.text(lg_x + 72, lg_y + 67, "Caso de uso", 13)
    s.line(lg_x + 12, lg_y + 105, lg_x + 60, lg_y + 105)
    s.text(lg_x + 72, lg_y + 110, "Associação", 13)
    s.line(lg_x + 12, lg_y + 142, lg_x + 60, lg_y + 142, dash="6 5", marker_end="open")
    s.text(lg_x + 72, lg_y + 147, "«include»", 13)
    s.line(lg_x + 12, lg_y + 180, lg_x + 60, lg_y + 180, marker_end="tri")
    s.text(lg_x + 72, lg_y + 185, "Generalização", 13)
    s.text(lg_x + 14, lg_y + 224, "UCnn = identificador", 12, fill="#555")
    s.save("/home/kennedy/prohealth/docs/diagramas/01-casos-de-uso-usuarios.svg")


def fig_alertas():
    W, H = 1340, 720
    s = Svg(W, H, "Diagrama de casos de uso — Alertas e notificações")
    s.rect(190, 40, 940, 600, sw=1.8)
    s.text(214, 72, "ProHealth — alertas e notificações", 17, weight="bold")

    s.actor(95, 120, "Paciente")
    s.actor(95, 470, ["Agendador", "(pg_cron)"])
    s.actor(1235, 110, ["Familiar /", "Cuidador"])
    s.actor(1235, 440, ["Serviço de push", "do navegador", "(Web Push)"])

    glic = UC(s, "UC08", 400, 150, ["Registrar glicemia"], rx=118, ry=40)
    pres = UC(s, "UC09", 400, 290, ["Registrar pressão", "arterial"], rx=118, ry=40)
    gera = UC(s, "UC21", 700, 220, ["Gerar alerta"], rx=118, ry=40)
    det = UC(s, "UC22", 400, 540, ["Detectar medição", "atrasada"], rx=118, ry=40)
    env = UC(s, "UC23", 700, 520, ["Enviar notificação", "(Web Push)"], rx=125, ry=40)
    atv = UC(s, "UC24", 960, 410, ["Ativar notificações", "no navegador"], rx=118, ry=40)
    vis = UC(s, "UC19", 960, 150, ["Visualizar alertas"], rx=118, ry=40)
    lido = UC(s, "UC20", 930, 285, ["Marcar alerta", "como lido"], rx=118, ry=40)

    link(s, (117, 150), glic)
    link(s, (117, 150), pres)
    link(s, (117, 500), det)
    link(s, (1213, 150), vis)
    link(s, (1213, 480), env)
    # o familiar ativa as notificações; o navegador cria a inscrição no serviço de push
    link(s, (1213, 150), atv)
    link(s, (1213, 472), atv)
    link(s, gera, glic, "extend", lab_dx=-4, lab_dy=-8)
    link(s, gera, pres, "extend", lab_dx=0, lab_dy=10)
    link(s, det, gera, "include", lab_dx=-10, lab_dy=-6)
    link(s, gera, env, "include", lab_dx=0, lab_dy=0)
    link(s, lido, vis, "extend", lab_dx=0, lab_dy=0)

    # condições das extensões
    s.text(700, 166, "[valor fora das metas]", 12, "middle", style="italic", fill="#444")
    s.save("/home/kennedy/prohealth/docs/diagramas/02-casos-de-uso-alertas.svg")


if __name__ == "__main__":
    import os
    os.makedirs("/home/kennedy/prohealth/docs/diagramas", exist_ok=True)
    fig_usuario()
    fig_alertas()
