from lib import *

LH = 19


def cls(s, x, y, w, name, attrs, ops=(), stereo=None, abstract=False, enum=False, fill="#fff"):
    """Desenha classe UML. Retorna (x, y, w, h)."""
    head = 30 + (16 if stereo else 0)
    ah = max(8, len(attrs) * LH + 10) if attrs else 8
    oh = (len(ops) * LH + 10) if ops else 0
    h = head + ah + oh
    s.rect(x, y, w, h, fill=fill, sw=1.6)
    cy = y
    if stereo:
        s.text(x + w / 2, y + 17, f"«{stereo}»", 12.5, "middle")
        cy += 16
    s.text(x + w / 2, cy + 21, name, 15, "middle", weight="bold", style="italic" if abstract else "normal")
    s.line(x, y + head, x + w, y + head, sw=1.2)
    for i, a in enumerate(attrs):
        s.text(x + 10, y + head + 19 + i * LH - 1, a, 13)
    if not enum and ops:
        s.line(x, y + head + ah, x + w, y + head + ah, sw=1.2)
        for i, o in enumerate(ops):
            s.text(x + 10, y + head + ah + 19 + i * LH - 1, o, 13)
    return (x, y, w, h)


def mult(s, x, y, t, anchor="middle"):
    s.text(x, y, t, 13, anchor)


def fig():
    W, H = 1520, 1760
    s = Svg(W, H, "Diagrama de classes — ProHealth")

    U = cls(s, 560, 30, 380, "Usuario",
            ["- id: UUID", "- nomeCompleto: String", "- email: String", "- dataNascimento: Date",
             "- telefone: String", "- perfil: PerfilAcesso", "- aceitouTermos: Boolean", "- aceitouUsoIA: Boolean"],
            ["+ cadastrar(): void", "+ autenticar(): void", "+ recuperarAcesso(): void",
             "+ editarPerfil(): void", "+ configurarPrivacidade(): void", "+ gerenciarMedicamentos(): void",
             "+ ativarNotificacoes(): void"],
            abstract=True)
    # inscrição Web Push: uma por navegador/dispositivo em que o usuário ativou as notificações
    IP = cls(s, 1100, 60, 380, "InscricaoPush",
             ["- id: UUID", "- endpoint: String", "- chaveP256dh: String", "- chaveAuth: String",
              "- navegador: String [0..1]", "- criadoEm: DateTime"], [])
    s.line(940, 130, 1100, 130)
    s.label(1020, 120, "é notificado em", 12.5)
    mult(s, 946, 148, "1", "start")
    mult(s, 1094, 148, "0..*", "end")
    P = cls(s, 560, 440, 380, "Paciente",
            ["- codigoVinculo: String", "- contatoEmergencia: ContatoEmergencia [0..1]",
             "- horariosGlicemia: Time [0..*]", "- horariosPressao: Time [0..*]"],
            ["+ registrarGlicemia(valor, contexto): void", "+ registrarPressao(sis, dia): void",
             "+ consultarHistorico(dias): Medicao[]", "+ acionarEmergencia(): void"])
    F = cls(s, 1100, 440, 380, "Familiar", [],
            ["+ vincularPaciente(codigo): void", "+ definirMetas(m: MetasSaude): void",
             "+ acompanharPaciente(): void", "+ gerarRelatorio(dias): PDF", "+ marcarAlertaComoLido(): void"])
    M = cls(s, 40, 440, 340, "MetasSaude",
            ["- glicemiaMin: Decimal = 70", "- glicemiaMax: Decimal = 140", "- sistolicaMin: Decimal = 90",
             "- sistolicaMax: Decimal = 140", "- diastolicaMin: Decimal = 60", "- diastolicaMax: Decimal = 90"],
            ["+ classificarGlicemia(v): StatusMedicao", "+ classificarPressao(s, d): StatusMedicao"],
            stereo="dataType")

    # generalização Usuario <|-- Paciente, Familiar
    s.poly([(750, 440), (750, U[1] + U[3])], marker_end="tri")
    s.poly([(1290, 440), (1290, 400), (750, 400)])

    # composição Paciente <>-- MetasSaude
    s.poly([(380, 520), (560, 520)], marker_end=None, marker_start="dia")
    mult(s, 392, 512, "1", "start")
    mult(s, 548, 512, "1", "end")
    s.label(470, 540, "define limites", 12.5)

    # associação Familiar *--* Paciente (classe de associação)
    s.line(940, 500, 1100, 500)
    s.label(1020, 490, "acompanha", 12.5)
    mult(s, 946, 518, "0..*", "start")
    mult(s, 1094, 518, "0..*", "end")
    V = cls(s, 930, 700, 200, "VinculoCuidado", ["- id: UUID", "- criadoEm: DateTime"], [])
    s.line(1020, 500, 1020, 700, dash="5 4")
    s.text(930, V[1] + V[3] + 18, "{único (familiar, paciente)}", 12, "start", style="italic", fill="#444")

    # Paciente 1 -- 0..* Medicao
    MED = cls(s, 480, 760, 340, "Medicao", ["- id: Long", "- medidoEm: DateTime"],
              ["+ classificar(m: MetasSaude): StatusMedicao"], abstract=True)
    s.line(650, 642, 650, 760)
    s.label(658, 705, "registra", 12.5, anchor="start")
    mult(s, 658, 660, "1", "start")
    mult(s, 658, 752, "0..*", "start")
    G = cls(s, 380, 980, 330, "MedicaoGlicemia",
            ["- valorMgDl: Decimal", "- contexto: ContextoGlicemia [0..1]"], [])
    PR = cls(s, 740, 980, 240, "MedicaoPressao", ["- sistolica: Decimal", "- diastolica: Decimal"], [])
    s.poly([(545, 980), (545, 923), (650, 923), (650, 867)], marker_end="tri")
    s.poly([(860, 980), (860, 923), (650, 923)])

    # Paciente 1 -- 0..* Medicamento
    MD = cls(s, 40, 760, 300, "Medicamento",
             ["- id: UUID", "- nome: String", "- dosagem: String [0..1]", "- criadoEm: DateTime"],
             ["+ adicionarLembrete(h: Time): void", "+ removerLembrete(l: Lembrete): void"])
    s.poly([(560, 610), (440, 610), (440, 800), (340, 800)])
    s.label(448, 700, "possui", 12.5, anchor="start")
    mult(s, 548, 602, "1", "end")
    mult(s, 346, 792, "0..*", "start")
    # Medicamento <>-- Lembrete
    LB = cls(s, 40, 990, 300, "Lembrete",
             ["- id: UUID", "- horario: Time", "- repetir: Boolean", "- criadoEm: DateTime"], [])
    s.line(190, 990, 190, MD[1] + MD[3], marker_end="dia")
    mult(s, 198, MD[1] + MD[3] + 18, "1", "start")
    mult(s, 198, 982, "0..*", "start")

    # Alerta
    A = cls(s, 1100, 860, 380, "Alerta",
            ["- id: UUID", "- tipo: TipoAlerta", "- mensagem: String", "- chave: String [0..1]",
             "- estado: EstadoAlerta", "- vistoEm: DateTime [0..1]", "- resolvidoEm: DateTime [0..1]",
             "- resolvidoPor: UUID [0..1]", "- enviadoPush: Boolean", "- criadoEm: DateTime"],
            ["+ marcarComoVisto(): void", "+ resolver(): void"])
    s.poly([(900, 642), (900, 895), (1100, 895)])
    s.label(892, 770, "gera", 12.5, anchor="end")
    mult(s, 908, 660, "1", "start")
    mult(s, 1092, 887, "0..*", "end")
    SV = cls(s, 1100, 1190, 380, "ServicoAlertas", [],
             ["+ detectarAtrasos(): void", "+ enviarWebPush(a: Alerta): void"], stereo="service")
    s.line(1290, 1190, 1290, A[1] + A[3], dash="6 5", marker_end="open")
    s.label(1290, 1168, "«use»", 12.5, style="italic")

    # enumerações
    cls(s, 40, 1190, 220, "ContextoGlicemia", ["jejum", "posRefeicao", "antesDeDormir"], stereo="enumeration", enum=True)
    cls(s, 280, 1190, 200, "StatusMedicao", ["normal", "atencao", "foraDaFaixa"], stereo="enumeration", enum=True)
    cls(s, 500, 1190, 240, "TipoAlerta", ["glicemiaAlta", "glicemiaBaixa", "pressaoAlta", "pressaoBaixa", "medicaoAtrasada"], stereo="enumeration", enum=True)

    cls(s, 760, 1190, 250, "ContatoEmergencia", ["nome: String", "telefone: String", "email: String"], stereo="dataType", enum=True)

    # governança: perfil admin, consentimento e auditoria
    cls(s, 40, 1400, 300, "Administrador",
        ["- perfil = admin"],
        ["+ listarUsuarios(limite, deslocamento): Usuario[]", "+ definirPerfil(u: Usuario, p: PerfilAcesso): void"],
        stereo="especializa Usuario")
    cls(s, 380, 1400, 330, "Consentimento",
        ["- id: UUID", "- usuarioId: UUID", "- tipo: TipoConsentimento", "- versao: String", "- aceito: Boolean",
         "- registradoEm: DateTime (servidor)"],
        ["+ registrar(tipo, aceito): void"], stereo="append-only")
    cls(s, 750, 1400, 330, "RegistroAuditoria",
        ["- id: Long", "- ocorridoEm: DateTime (servidor)", "- usuarioId: UUID [0..1]", "- acao: String",
         "- entidade: String", "- entidadeId: String [0..1]", "- detalhes: JSON"],
        [], stereo="imutável")
    cls(s, 1110, 1400, 250, "EstadoAlerta", ["pendente", "visto", "resolvido"], stereo="enumeration", enum=True)
    cls(s, 1110, 1540, 250, "PerfilAcesso", ["idoso", "familiar", "admin"], stereo="enumeration", enum=True)
    cls(s, 40, 1580, 250, "TipoConsentimento", ["termosUso", "usoIA"], stereo="enumeration", enum=True)
    s.text(380, 1380, "Usuario 1 — 0..* Consentimento.", 12.5, style="italic")
    s.text(750, 1385, "Sem FK: sobrevive à exclusão da conta.", 12.5, style="italic")

    s.save("/home/kennedy/prohealth/docs/diagramas/03-diagrama-de-classes.svg")


if __name__ == "__main__":
    fig()
