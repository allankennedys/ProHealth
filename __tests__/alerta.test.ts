import { alertasNovos, contarPendentes, proximoEstado, validarTransicao, type Alerta } from "@/lib/domain/alerta";

const alerta = (estado: Alerta["estado"]): Alerta => ({ id: estado, tipo: "glicemia_alta", mensagem: "m", lido: estado !== "pendente", estado, created_at: "2026-01-01T00:00:00Z" });

describe("ciclo de vida do alerta", () => {
  it("permite pendente para visto e visto para resolvido", () => {
    expect(validarTransicao("pendente", "visto")).toBeNull();
    expect(validarTransicao("visto", "resolvido")).toBeNull();
  });

  it("nao pula direto de pendente para resolvido", () => {
    expect(validarTransicao("pendente", "resolvido")).toMatch(/visto antes/);
  });

  it("nao reabre alerta resolvido", () => {
    expect(validarTransicao("resolvido", "pendente")).toMatch(/não pode ser reaberto/);
    expect(validarTransicao("resolvido", "visto")).toMatch(/não pode ser reaberto/);
  });

  it("nao volta de visto para pendente", () => {
    expect(validarTransicao("visto", "pendente")).toMatch(/pendente/);
  });

  it("repetir o mesmo estado nao e erro", () => {
    expect(validarTransicao("visto", "visto")).toBeNull();
  });

  it("calcula o proximo estado", () => {
    expect(proximoEstado("pendente")).toBe("visto");
    expect(proximoEstado("visto")).toBe("resolvido");
    expect(proximoEstado("resolvido")).toBeNull();
  });

  it("conta somente os pendentes", () => {
    expect(contarPendentes([alerta("pendente"), alerta("visto"), alerta("pendente"), alerta("resolvido")])).toBe(2);
  });
});

describe("alertasNovos", () => {
  const a = (id: string, estado: Alerta["estado"] = "pendente"): Alerta =>
    ({ id, tipo: "glicemia", mensagem: "m", lido: false, estado, created_at: "2026-12-03T00:00:00Z" });

  it("devolve só os pendentes que ainda não eram conhecidos", () => {
    const r = alertasNovos(new Set(["1"]), [a("1"), a("2"), a("3", "visto")]);
    expect(r.map((x) => x.id)).toEqual(["2"]);
  });

  it("não repete alerta já conhecido", () => {
    expect(alertasNovos(new Set(["1", "2"]), [a("1"), a("2")])).toEqual([]);
  });
});
