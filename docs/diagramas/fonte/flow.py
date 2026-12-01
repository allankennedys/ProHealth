from lib import *

OUT = "/home/kennedy/prohealth/docs/diagramas/"


def term(s, cx, cy, text, w=200, h=46):
    s.rect(cx - w / 2, cy - h / 2, w, h, rx=23, fill="#fff", sw=1.6)
    s.lines(cx, cy, text if isinstance(text, list) else [text], 13.5, lh=16)


def proc(s, cx, cy, lines, w=240, h=54, fill="#fff"):
    s.rect(cx - w / 2, cy - h / 2, w, h, fill=fill, sw=1.5)
    s.lines(cx, cy, lines, 13.5, lh=17)


def dec(s, cx, cy, lines, w=230, h=96):
    s.polygon([(cx, cy - h / 2), (cx + w / 2, cy), (cx, cy + h / 2), (cx - w / 2, cy)], fill="#fff", sw=1.5)
    s.lines(cx, cy, lines, 13, lh=16)


def arrow(s, pts, label=None, lpos=None):
    s.poly(pts, marker_end="filled")
    if label:
        s.label(lpos[0], lpos[1], label, 12.5, weight="bold")


def fig_acesso():
    W, H = 1500, 1355
    s = Svg(W, H, "Fluxograma de acesso e navegação — ProHealth")
    cx = 750
    term(s, cx, 40, ["Início: acessar o ProHealth", "(endereço no navegador ou ícone instalado)"], w=340, h=52)
    proc(s, cx, 125, ["Carregar a interface", "(rede ou cache do service worker)"], w=270)
    arrow(s, [(cx, 66), (cx, 98)])
    arrow(s, [(cx, 152), (cx, 193)])
    # o restante do fluxo desce 95 px
    s.add('<g transform="translate(0,95)">')
    proc(s, cx, 125, ["Restaurar sessão salva", "(Supabase Auth)"])
    dec(s, cx, 235, ["Existe sessão", "válida?"], w=240)
    arrow(s, [(cx, 152), (cx, 187)])

    # ---- sem sessão: login
    lx = 300
    arrow(s, [(cx - 120, 235), (lx, 235), (lx, 303)], "Não", (560, 227))
    proc(s, lx, 330, ["Exibir tela de login", "(e-mail + PIN ou senha)"], w=250)
    dec(s, lx, 450, ["Já possui", "conta?"], w=210, h=92)
    arrow(s, [(lx, 357), (lx, 404)])
    proc(s, lx, 570, ["Informar credenciais", "e autenticar"], w=250)
    arrow(s, [(lx, 496), (lx, 543)], "Sim", (lx + 22, 520))
    dec(s, lx, 690, ["Credenciais", "válidas?"], w=210, h=92)
    arrow(s, [(lx, 597), (lx, 644)])
    # credenciais inválidas: volta ao login
    s.poly([(lx - 105, 690), (90, 690), (90, 330), (lx - 125, 330)], marker_end="filled")
    s.label(150, 682, "Não", 12.5, weight="bold")
    s.text(100, 520, "exibe erro", 12, "start", style="italic", fill="#444")

    # ---- cadastro
    cx2 = 640
    arrow(s, [(lx + 105, 450), (cx2 - 120, 450)], "Não", (lx + 140, 442))
    proc(s, cx2, 450, ["Escolher perfil:", "paciente ou familiar"], w=240)
    proc(s, cx2, 545, ["Preencher dados pessoais", "e contato de emergência"], w=240)
    dec(s, cx2, 650, ["Aceitou os", "termos de uso?"], w=210, h=92)
    proc(s, cx2, 765, ["Criar conta", "(o banco gera o perfil e o código)"], w=250)
    arrow(s, [(cx2, 477), (cx2, 518)])
    arrow(s, [(cx2, 572), (cx2, 604)])
    arrow(s, [(cx2, 696), (cx2, 738)], "Sim", (cx2 + 22, 718))
    s.poly([(cx2 - 105, 650), (478, 650), (478, 545), (cx2 - 120, 545)], marker_end="filled")
    s.label(492, 642, "Não", 12.5, weight="bold")

    # ---- carregar perfil (junção)
    px, py = 820, 900
    proc(s, px, py, ["Carregar perfil do usuário", "(tabela profiles)"], w=260)
    # sessão válida: sobe pela direita
    arrow(s, [(cx + 120, 235), (1300, 235), (1300, py), (px + 130, py)], "Sim", (900, 227))
    # login válido
    s.poly([(lx, 736), (lx, py), (px - 130, py)], marker_end="filled")
    s.label(lx + 22, 760, "Sim", 12.5, weight="bold")
    # conta criada
    s.line(cx2, 792, cx2, py)

    # papel
    dec(s, px, 1020, ["Papel do", "usuário?"], w=220, h=96)
    arrow(s, [(px, py + 27), (px, 1020 - 48)])
    term(s, 480, 1170, ["Área do paciente", "Início · Histórico · Remédios · Eu"], w=290, h=62)
    term(s, 1160, 1170, ["Área do familiar", "Painel · Metas · Remédios · Relatório · Eu"], w=340, h=62)
    arrow(s, [(px - 110, 1020), (480, 1020), (480, 1139)], "Paciente", (600, 1012))
    arrow(s, [(px + 110, 1020), (1160, 1020), (1160, 1139)], "Familiar", (1040, 1012))
    s.add('</g>')
    s.save(OUT + "05-fluxo-acesso.svg")


def lane(s, x0, x1, title):
    s.rect(x0, 20, x1 - x0, 1040, fill="#fff", sw=1.4)
    s.rect(x0, 20, x1 - x0, 38, fill=FILL_HEAD, sw=1.4)
    s.text((x0 + x1) / 2, 45, title, 15, "middle", weight="bold")


def fig_alertas():
    W, H = 1530, 1090
    s = Svg(W, H, "Fluxo de monitoramento e alertas — ProHealth")
    lane(s, 30, 390, "Paciente")
    lane(s, 390, 780, "Banco de dados (Supabase)")
    lane(s, 780, 1170, "Função process-alerts (Edge Function)")
    lane(s, 1170, 1500, "Familiar / Cuidador")
    PX, DX, FX, AX = 210, 585, 975, 1335

    # --- Paciente
    term(s, PX, 96, "Início", w=130, h=36)
    proc(s, PX, 150, ["Registrar glicemia ou", "pressão no ProHealth"])
    arrow(s, [(PX, 114), (PX, 123)])
    term(s, PX, 350, ["Fim:", "medição apenas registrada"], w=210, h=52)

    # --- Banco
    proc(s, DX, 150, ["Inserir medição na tabela", "de registros"])
    proc(s, DX, 235, ["Gatilho compara o valor", "com as metas do paciente"])
    dec(s, DX, 350, ["Valor fora", "da faixa?"], w=210, h=96)
    proc(s, DX, 465, ["Inserir alerta", "(tabela alertas)"])
    proc(s, DX, 565, ["Realtime publica", "o novo alerta"])
    arrow(s, [(PX + 120, 150), (DX - 120, 150)])
    arrow(s, [(DX, 177), (DX, 208)])
    arrow(s, [(DX, 262), (DX, 302)])
    arrow(s, [(DX - 105, 350), (PX + 105, 350)], "Não", (330, 342))
    arrow(s, [(DX, 398), (DX, 438)], "Sim", (DX + 24, 420))
    arrow(s, [(DX, 492), (DX, 538)])

    # --- Função
    term(s, FX, 120, ["A cada 5 minutos", "(agendador pg_cron)"], w=210, h=52)
    proc(s, FX, 205, ["Ler horários de medição", "dos pacientes"])
    dec(s, FX, 330, ["Passou 60 min do horário", "sem medição registrada?"], w=270, h=104)
    proc(s, FX, 465, ["Inserir alerta de medição", "atrasada (chave única)"], h=58)
    proc(s, FX, 650, ["Buscar alertas ainda não enviados", "(inclusive os criados pelo gatilho)"], w=270, h=58)
    proc(s, FX, 745, ["Obter inscrições Web Push", "dos familiares vinculados"], w=250)
    proc(s, FX, 840, ["Enviar ao serviço de push", "(Web Push, assinado com VAPID)"], w=270)
    proc(s, FX, 935, ["Marcar alerta como", "enviado"])
    term(s, FX, 1017, "Fim", w=120, h=40)
    arrow(s, [(FX, 146), (FX, 178)])
    arrow(s, [(FX, 232), (FX, 278)])
    arrow(s, [(FX, 382), (FX, 436)], "Sim", (FX + 24, 410))
    arrow(s, [(FX + 135, 330), (1145, 330), (1145, 650), (FX + 135, 650)], "Não", (1140, 322))
    arrow(s, [(FX, 494), (FX, 623)])
    arrow(s, [(FX, 677), (FX, 718)])
    arrow(s, [(FX, 772), (FX, 813)])
    arrow(s, [(FX, 867), (FX, 908)])
    arrow(s, [(FX, 962), (FX, 997)])
    # alerta atrasado entra na mesma tabela
    arrow(s, [(FX - 120, 465), (DX + 120, 465)])

    # --- Familiar
    proc(s, AX, 565, ["Painel aberto exibe o novo", "alerta em tempo real"], w=250)
    proc(s, AX, 670, ["Marcar alertas", "como lidos"])
    term(s, AX, 765, "Fim", w=120, h=40)
    proc(s, AX, 840, ["Service worker recebe o push", "e exibe a notificação"], w=270)
    proc(s, AX, 935, ["Toca na notificação e abre", "o painel de alertas"], w=250)
    term(s, AX, 1017, "Fim", w=120, h=40)
    arrow(s, [(DX + 120, 565), (AX - 125, 565)])
    arrow(s, [(AX, 592), (AX, 643)])
    arrow(s, [(AX, 697), (AX, 745)])
    arrow(s, [(FX + 135, 840), (AX - 135, 840)])
    arrow(s, [(AX, 867), (AX, 908)])
    arrow(s, [(AX, 962), (AX, 997)])
    s.save(OUT + "06-fluxo-monitoramento-alertas.svg")


if __name__ == "__main__":
    fig_acesso()
    fig_alertas()
