import { act, render, screen } from "@testing-library/react-native";
import React from "react";
import AvisoDeRede from "@/components/AvisoDeRede";
import { atualizarRede } from "@/lib/rede";

beforeEach(() => atualizarRede({ online: true, lenta: false, pendentes: 0, doCache: false }));

describe("AvisoDeRede", () => {
  it("nao mostra nada com conexao normal", () => {
    render(<AvisoDeRede />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("avisa quando esta offline", () => {
    render(<AvisoDeRede />);
    act(() => atualizarRede({ online: false }));
    expect(screen.getByText(/Sem conexão/)).toBeTruthy();
  });

  it("avisa lentidao e registros pendentes", () => {
    render(<AvisoDeRede />);
    act(() => atualizarRede({ lenta: true, pendentes: 2 }));
    expect(screen.getByText(/Conexão lenta/)).toBeTruthy();
    expect(screen.getByText(/2 registros aguardando envio/)).toBeTruthy();
  });

  it("indica dados vindos do cache", () => {
    render(<AvisoDeRede />);
    act(() => atualizarRede({ doCache: true }));
    expect(screen.getByText(/dados salvos/)).toBeTruthy();
  });
});
