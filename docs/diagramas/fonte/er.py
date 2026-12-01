from lib import *

RH = 22


class Table:
    def __init__(self, s, x, y, w, name, rows, footers=(), external=False):
        self.s, self.x, self.y, self.w, self.name = s, x, y, w, name
        self.rows = rows
        self.h = 30 + len(rows) * RH + (len(footers) * 20 + 8 if footers else 0)
        self.ry = {}
        s.rect(x, y, w, self.h, fill="#fff", sw=1.6, dash="7 4" if external else None)
        s.rect(x, y, w, 30, fill=FILL_HEAD, sw=1.6, dash="7 4" if external else None)
        s.text(x + w / 2, y + 20.5, name, 15, "middle", weight="bold")
        for i, (col, typ, tag, nn) in enumerate(rows):
            cy = y + 30 + i * RH
            self.ry[col] = cy + RH / 2
            if i:
                s.line(x, cy, x + w, cy, sw=0.5, stroke="#c9c9c9")
            if tag:
                s.text(x + 9, cy + 15.5, tag, 11, "start", weight="bold", fill="#444")
            s.text(x + 52, cy + 15.5, col, 13.5, "start", weight="bold" if "PK" in tag else "normal")
            s.text(x + w - 40, cy + 15.5, typ, 12.5, "end", fill="#555")
            if nn:
                s.text(x + w - 9, cy + 15.5, "NN", 11, "end", fill="#555", weight="bold")
        if footers:
            fy = y + 30 + len(rows) * RH
            s.line(x, fy, x + w, fy, sw=1.0)
            for i, f in enumerate(footers):
                s.text(x + 9, fy + 18 + i * 20, f, 12, "start", style="italic", fill="#333")

    def right(self):
        return self.x + self.w

    def bottom(self):
        return self.y + self.h


def sym_many(s, px, py, ux, uy):
    """Pé-de-galinha + círculo (zero ou muitos). (ux,uy): direção afastando-se da entidade."""
    qx, qy = -uy, ux
    s.line(px + ux * 15 + 0, py + uy * 15, px + qx * 8, py + qy * 8, sw=1.4)
    s.line(px + ux * 15, py + uy * 15, px - qx * 8, py - qy * 8, sw=1.4)
    s.line(px + ux * 15, py + uy * 15, px, py, sw=1.4)
    s.circle(px + ux * 23, py + uy * 23, 5)


def sym_one(s, px, py, ux, uy):
    qx, qy = -uy, ux
    for d in (11, 17):
        s.line(px + ux * d + qx * 7, py + uy * d + qy * 7, px + ux * d - qx * 7, py + uy * d - qy * 7, sw=1.6)


def sym_zero_one(s, px, py, ux, uy):
    qx, qy = -uy, ux
    d = 11
    s.line(px + ux * d + qx * 7, py + uy * d + qy * 7, px + ux * d - qx * 7, py + uy * d - qy * 7, sw=1.6)
    s.circle(px + ux * 21, py + uy * 21, 5)


def rel(s, p1, p2, u1, kind1, kind2, label=None, lpos=None):
    """p1/p2: pontos nas bordas; u1: vetor unitário de p1 para fora da entidade 1 (p2 ao contrário)."""
    s.line(*p1, *p2, sw=1.5)
    kinds = {"one": sym_one, "zero_one": sym_zero_one, "many": sym_many}
    kinds[kind1](s, p1[0], p1[1], *u1)
    kinds[kind2](s, p2[0], p2[1], -u1[0], -u1[1])
    if label and lpos:
        s.label(lpos[0], lpos[1], label, 12.5, style="italic")


def fig():
    W, H = 1580, 1330
    s = Svg(W, H, "Modelo entidade-relacionamento — ProHealth")

    USERS = Table(s, 40, 40, 340, "auth.users", [
        ("id", "uuid", "PK", True),
        ("email", "text", "", False),
        ("(demais colunas do Supabase Auth)", "", "", False),
    ], external=True)

    PROF = Table(s, 560, 40, 380, "profiles", [
        ("id", "uuid", "PK, FK", True),
        ("full_name", "text", "", False),
        ("birth_date", "date", "", False),
        ("role", "text", "", True),
        ("role_confirmed", "boolean", "", True),
        ("phone", "text", "", False),
        ("codigo_vinculo", "text", "UQ", False),
        ("emergency_name", "text", "", False),
        ("emergency_phone", "text", "", False),
        ("emergency_email", "text", "", False),
        ("glucose_min", "numeric", "", True),
        ("glucose_max", "numeric", "", True),
        ("sys_min", "numeric", "", True),
        ("sys_max", "numeric", "", True),
        ("dia_min", "numeric", "", True),
        ("dia_max", "numeric", "", True),
        ("horarios_glicemia", "text[]", "", True),
        ("horarios_pressao", "text[]", "", True),
        ("aceitou_termos", "boolean", "", True),
        ("aceitou_uso_ia", "boolean", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
    ], footers=["CHECK (role IN ('idoso', 'familiar', 'admin'))", "Metas de saúde = colunas *_min / *_max"])

    CL = Table(s, 1160, 40, 380, "care_links", [
        ("id", "uuid", "PK", True),
        ("familiar_id", "uuid", "FK", True),
        ("idoso_id", "uuid", "FK", True),
        ("created_at", "timestamptz", "", True),
    ], footers=["UNIQUE (familiar_id, idoso_id)"])
    GL = Table(s, 1160, 215, 380, "glucose_logs", [
        ("id", "bigint", "PK", True),
        ("user_id", "uuid", "FK", False),
        ("glucose_mgdl", "numeric", "", True),
        ("context", "text", "", False),
        ("measured_at", "timestamptz", "", False),
        ("created_at", "timestamptz", "", True),
    ], footers=["CHECK (context IN ('jejum','pos_refeicao','antes_dormir'))"])
    BP = Table(s, 1160, GL.bottom() + 30, 380, "blood_pressure_logs", [
        ("id", "bigint", "PK", True),
        ("user_id", "uuid", "FK", False),
        ("systolic", "numeric", "", True),
        ("diastolic", "numeric", "", True),
        ("measured_at", "timestamptz", "", False),
        ("created_at", "timestamptz", "", True),
    ])
    AL = Table(s, 1160, BP.bottom() + 30, 380, "alertas", [
        ("id", "uuid", "PK", True),
        ("paciente_id", "uuid", "FK", True),
        ("tipo", "text", "", True),
        ("mensagem", "text", "", True),
        ("chave", "text", "UQ", False),
        ("estado", "text", "", True),
        ("lido", "boolean", "", True),
        ("visto_em", "timestamptz", "", False),
        ("resolvido_em", "timestamptz", "", False),
        ("resolvido_por", "uuid", "", False),
        ("enviado_push", "boolean", "", True),
        ("created_at", "timestamptz", "", True),
    ], footers=["CHECK (estado IN ('pendente','visto','resolvido'))", "pendente → visto → resolvido (sem reabrir)"])

    MD = Table(s, 40, 230, 340, "medicamentos", [
        ("id", "uuid", "PK", True),
        ("usuario", "uuid", "FK", False),
        ("nome", "text", "", True),
        ("dosagem", "text", "", False),
        ("created_at", "timestamp", "", False),
    ])
    LB = Table(s, 40, 440, 340, "lembretes", [
        ("id", "uuid", "PK", True),
        ("medicamento_id", "uuid", "FK", False),
        ("horario", "time", "", True),
        ("repetir", "boolean", "", False),
        ("criado_em", "timestamp", "", False),
    ])

    # inscrições Web Push (uma por navegador/dispositivo)
    PS = Table(s, 560, PROF.bottom() + 70, 380, "push_subscriptions", [
        ("id", "uuid", "PK", True),
        ("user_id", "uuid", "FK", True),
        ("endpoint", "text", "UQ", True),
        ("p256dh", "text", "", True),
        ("auth", "text", "", True),
        ("user_agent", "text", "", False),
        ("created_at", "timestamptz", "", True),
    ])
    rel(s, (750, PROF.bottom()), (750, PS.y), (0, 1), "one", "many", "recebe em", (790, (PROF.bottom() + PS.y) / 2 + 4))

    # auth.users 1 --- 1 profiles
    y = USERS.ry["id"]
    rel(s, (USERS.right(), y), (PROF.x, y), (1, 0), "one", "one", "1 : 1", (470, y - 8))
    # profiles -> filhas
    px = PROF.right()
    yf, yi = CL.ry["familiar_id"], CL.ry["idoso_id"]
    rel(s, (px, yf), (CL.x, yf), (1, 0), "one", "many", "é familiar em", (1050, yf - 8))
    rel(s, (px, yi), (CL.x, yi), (1, 0), "one", "many", "é paciente em", (1050, yi + 20))
    yg = GL.ry["user_id"]
    rel(s, (px, yg), (GL.x, yg), (1, 0), "zero_one", "many", "registra", (1050, yg - 8))
    yb = BP.ry["user_id"]
    rel(s, (px, yb), (BP.x, yb), (1, 0), "zero_one", "many", "registra", (1050, yb - 8))
    ya = AL.ry["paciente_id"]
    # alertas fica abaixo do fim de profiles: ligação em L
    yp = PROF.bottom() - 30
    s.poly([(px, yp), (1050, yp), (1050, ya), (AL.x, ya)], sw=1.5)
    sym_one(s, px, yp, 1, 0)
    sym_many(s, AL.x, ya, -1, 0)
    s.label(1095, ya - 8, "gera", 12.5, style="italic")

    # auth.users -> medicamentos -> lembretes (verticais)
    cx = 210
    rel(s, (cx, USERS.bottom()), (cx, MD.y), (0, 1), "zero_one", "many", "possui", (cx + 38, (USERS.bottom() + MD.y) / 2 + 4))
    rel(s, (cx, MD.bottom()), (cx, LB.y), (0, 1), "zero_one", "many", "agenda", (cx + 38, (MD.bottom() + LB.y) / 2 + 4))

    # consentimentos (histórico append-only) -> auth.users
    CO = Table(s, 560, PS.bottom() + 60, 380, "consentimentos", [
        ("id", "uuid", "PK", True),
        ("usuario_id", "uuid", "FK", True),
        ("tipo", "text", "", True),
        ("versao", "text", "", True),
        ("aceito", "boolean", "", True),
        ("registrado_em", "timestamptz", "", True),
    ], footers=["CHECK (tipo IN ('termos_uso','uso_ia'))", "somente INSERT (via RPC); hora do servidor"])
    cy = CO.ry["usuario_id"]
    s.poly([(CO.x, cy), (22, cy), (22, USERS.ry["email"]), (USERS.x, USERS.ry["email"])], sw=1.5)
    sym_many(s, CO.x, cy, -1, 0)
    sym_one(s, USERS.x, USERS.ry["email"], -1, 0)
    s.label(300, cy - 8, "consente", 12.5, style="italic")

    # auditoria imutável (sem FK: sobrevive à exclusão da conta)
    AU = Table(s, 1160, AL.bottom() + 60, 380, "audit_log", [
        ("id", "bigint", "PK", True),
        ("ocorrido_em", "timestamptz", "", True),
        ("usuario_id", "uuid", "", False),
        ("acao", "text", "", True),
        ("entidade", "text", "", True),
        ("entidade_id", "text", "", False),
        ("detalhes", "jsonb", "", True),
    ], footers=["sem FK; UPDATE/DELETE/TRUNCATE bloqueados", "login · cadastro · alteração · remoção · estado"])

    # legenda
    lx, ly = 40, 1100
    s.rect(lx, ly, 500, 168, fill=FILL_SOFT, stroke="#9a9a9a", sw=1)
    s.text(lx + 14, ly + 24, "Legenda", 13.5, weight="bold")
    s.text(lx + 14, ly + 48, "PK chave primária · FK chave estrangeira · UQ valor único · NN não nulo", 12.5)
    s.text(lx + 14, ly + 70, "Todas as chaves estrangeiras usam ON DELETE CASCADE.", 12.5)
    s.text(lx + 14, ly + 92, "Notação pé-de-galinha: | um e somente um · O| zero ou um", 12.5)
    s.text(lx + 14, ly + 112, "· O< zero ou muitos.", 12.5)
    s.text(lx + 14, ly + 136, "auth.users pertence ao Supabase Auth (esquema auth), fora do", 12.5)
    s.text(lx + 14, ly + 156, "esquema public.", 12.5)
    s.save("/home/kennedy/prohealth/docs/diagramas/04-modelo-entidade-relacionamento.svg")


if __name__ == "__main__":
    fig()
