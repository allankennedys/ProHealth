import { fireEvent, render, screen } from "@testing-library/react-native";
import React, { useState } from "react";
import CampoSenha from "@/components/CampoSenha";
import Interruptor from "@/components/Interruptor";
import { rotuloCabeNaAba } from "@/lib/ui";

function Controlado({ inicial = false }: { inicial?: boolean }) {
  const [v, setV] = useState(inicial);
  return <Interruptor accessibilityLabel="Enviar dados de uso" value={v} onValueChange={setV} />;
}

describe("Interruptor", () => {
  it("e anunciado como interruptor com nome e estado", () => {
    render(<Controlado />);
    const el = screen.getByRole("switch", { name: "Enviar dados de uso" });
    expect(el.props.accessibilityState).toMatchObject({ checked: false });
  });

  it("alterna o estado ao tocar", () => {
    render(<Controlado />);
    fireEvent.press(screen.getByRole("switch"));
    expect(screen.getByRole("switch").props.accessibilityState).toMatchObject({ checked: true });
  });

  it("nao muda quando desabilitado", () => {
    const fn = jest.fn();
    render(<Interruptor accessibilityLabel="x" value={false} onValueChange={fn} disabled />);
    fireEvent.press(screen.getByRole("switch"));
    expect(fn).not.toHaveBeenCalled();
  });

  it("tem area de toque de pelo menos 48x48", () => {
    render(<Controlado />);
    const estilo = screen.getByRole("switch").props.style;
    expect(estilo.minWidth).toBeGreaterThanOrEqual(48);
    expect(estilo.minHeight).toBeGreaterThanOrEqual(48);
  });
});

describe("rotuloCabeNaAba", () => {
  it("mostra o rotulo com fonte normal no celular de 390 px", () => {
    expect(rotuloCabeNaAba(390, 4, 1, "Histórico".length, 15)).toBe(true);
    expect(rotuloCabeNaAba(390, 5, 1, "Relatório".length, 12)).toBe(true);
  });

  it("esconde o rotulo com fonte do sistema a 200%", () => {
    expect(rotuloCabeNaAba(390, 4, 2, "Histórico".length, 15)).toBe(false);
    expect(rotuloCabeNaAba(390, 5, 2, "Relatório".length, 12)).toBe(false);
  });

  it("esconde o rotulo com zoom de 200% na pagina (largura cai para 195 px)", () => {
    expect(rotuloCabeNaAba(195, 4, 1, "Histórico".length, 15)).toBe(false);
  });
});

describe("CampoSenha", () => {
  it("comeca escondido e mostra/oculta pelo olhinho", () => {
    render(<CampoSenha tipo="pin" accessibilityLabel="PIN de 4 números" value="1234" onChangeText={() => {}} />);
    expect(screen.getByLabelText("PIN de 4 números").props.secureTextEntry).toBe(true);
    fireEvent.press(screen.getByRole("button", { name: "Mostrar PIN" }));
    expect(screen.getByLabelText("PIN de 4 números").props.secureTextEntry).toBe(false);
    fireEvent.press(screen.getByRole("button", { name: "Ocultar PIN" }));
    expect(screen.getByLabelText("PIN de 4 números").props.secureTextEntry).toBe(true);
  });

  it("olhinho tem area de toque de pelo menos 48x48", () => {
    render(<CampoSenha accessibilityLabel="Senha" value="" onChangeText={() => {}} />);
    const estilo = screen.getByRole("button", { name: "Mostrar senha" }).props.style;
    expect(estilo.minWidth).toBeGreaterThanOrEqual(48);
    expect(estilo.minHeight).toBeGreaterThanOrEqual(48);
  });
});
