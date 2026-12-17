import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useRepos } from "@/lib/di";
import { cancelarPush, inscreverPush, inscricaoAtual, pushDisponivel } from "@/lib/push";
import { ativarNotificacoesWeb, estadoNotificacaoWeb, showWebNotification, type EstadoNotificacaoWeb } from "@/lib/reminders";
import { s } from "@/lib/styles";

const TEXTO: Record<EstadoNotificacaoWeb, string> = {
  indisponivel: "Este navegador não mostra notificações.",
  "precisa-https": "As notificações só funcionam quando o app é aberto por um endereço seguro (https).",
  "instalar-na-tela": "No iPhone, toque em Compartilhar e depois em \"Adicionar à Tela de Início\". Abra o ProHealth pelo ícone e volte aqui para ativar.",
  pedir: "Ative para receber lembretes e alertas como notificação neste aparelho.",
  ativa: "Notificações ativas neste aparelho.",
  bloqueada: "As notificações foram bloqueadas. Libere nos ajustes do aparelho para o ProHealth.",
};
const COM_APP_FECHADO = {
  familiar: "Os alertas dos seus pacientes chegam mesmo com o ProHealth fechado.",
  idoso: "Os lembretes tocam enquanto o ProHealth estiver aberto.",
};
const SO_ABERTO = "Por enquanto elas só aparecem com o ProHealth aberto.";

/** Cartão do perfil (só na versão web) para ativar, testar e desativar as notificações deste aparelho. */
export default function NotificacoesWeb({ fs = 17, perfil = "idoso" }: { fs?: number; perfil?: "idoso" | "familiar" }) {
  const { notificacoes } = useRepos();
  const [estado, setEstado] = useState<EstadoNotificacaoWeb>(() => estadoNotificacaoWeb());
  const [inscrito, setInscrito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (Platform.OS !== "web") return;
    inscricaoAtual().then((i) => setInscrito(!!i)).catch(() => undefined);
  }, []);

  if (Platform.OS !== "web") return null;

  // Só os alertas do familiar são enviados pelo servidor. Os lembretes do idoso tocam no próprio aparelho.
  const usaPush = perfil === "familiar" && pushDisponivel();

  async function ativar() {
    setOcupado(true);
    setErro("");
    const novo = await ativarNotificacoesWeb();
    if (novo === "ativa" && usaPush) {
      try {
        const inscricao = await inscreverPush();
        if (!inscricao) throw new Error("sem inscrição");
        await notificacoes.salvar(inscricao);
        setInscrito(true);
      } catch {
        await cancelarPush().catch(() => null);
        setInscrito(false);
        setErro("Não foi possível ativar os avisos com o app fechado. Tente de novo mais tarde.");
      }
    }
    setEstado(novo);
    setOcupado(false);
  }

  async function desativar() {
    setOcupado(true);
    setErro("");
    try {
      const inscricao = await inscricaoAtual();
      if (inscricao) await notificacoes.remover(inscricao.endpoint);
      await cancelarPush();
      setInscrito(false);
    } catch {
      setErro("Não foi possível desativar agora. Tente de novo.");
    }
    setOcupado(false);
  }

  const complemento = estado !== "ativa" ? "" : perfil === "idoso" ? COM_APP_FECHADO.idoso : inscrito ? COM_APP_FECHADO.familiar : SO_ABERTO;
  const faltaInscrever = estado === "ativa" && usaPush && !inscrito;

  return (
    <View style={[s.card, { gap: 10 }]}>
      <Text style={s.h2}>Notificações</Text>
      <Text style={{ fontSize: fs, color: "#333" }} accessibilityLiveRegion="polite">{`${TEXTO[estado]} ${complemento}`.trim()}</Text>
      {erro !== "" && <Text style={{ fontSize: fs, color: "#A91E1F" }} accessibilityLiveRegion="polite">{erro}</Text>}
      {(estado === "pedir" || faltaInscrever) && (
        <Pressable accessibilityRole="button" style={s.button} disabled={ocupado} onPress={ativar}>
          <Text style={s.buttonText}>{ocupado ? "Ativando..." : faltaInscrever ? "Receber com o app fechado" : "Ativar notificações"}</Text>
        </Pressable>
      )}
      {estado === "ativa" && (
        <Pressable accessibilityRole="button" style={s.buttonGhost}
          onPress={async () => { await showWebNotification("ProHealth", "Teste: as notificações estão funcionando."); setEnviado(true); }}>
          <Text style={[s.buttonGhostText, { fontSize: fs }]}>{enviado ? "Enviar outro teste" : "Enviar notificação de teste"}</Text>
        </Pressable>
      )}
      {inscrito && (
        <Pressable accessibilityRole="button" style={[s.link, { alignItems: "center" }]} disabled={ocupado} onPress={desativar}>
          <Text style={{ color: "#A91E1F", fontSize: fs, fontWeight: "700" }}>Desativar neste aparelho</Text>
        </Pressable>
      )}
    </View>
  );
}
