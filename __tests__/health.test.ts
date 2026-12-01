import {
  ageFrom,
  glucoseStatus,
  isValidPin,
  isValidTime,
  pinToPassword,
  pressureStatus,
  DEFAULT_LIMITS,
} from "@/lib/health";

describe("glucoseStatus", () => {
  it("dentro da faixa é ok", () => {
    expect(glucoseStatus(70)).toBe("ok");
    expect(glucoseStatus(100)).toBe("ok");
    expect(glucoseStatus(140)).toBe("ok");
  });
  it("até 10% da faixa além do limite é atenção", () => {
    // faixa 70-140 => margem 7
    expect(glucoseStatus(147)).toBe("atencao");
    expect(glucoseStatus(63)).toBe("atencao");
  });
  it("além da margem é alerta", () => {
    expect(glucoseStatus(148)).toBe("alerta");
    expect(glucoseStatus(62)).toBe("alerta");
  });
  it("respeita limites personalizados", () => {
    const l = { ...DEFAULT_LIMITS, glucose_min: 80, glucose_max: 110 };
    expect(glucoseStatus(120, l)).toBe("alerta");
    expect(glucoseStatus(112, l)).toBe("atencao");
  });
});

describe("pressureStatus", () => {
  it("normal", () => expect(pressureStatus(120, 80)).toBe("ok"));
  it("usa o pior entre sistólica e diastólica", () => {
    expect(pressureStatus(120, 100)).toBe("alerta");
    expect(pressureStatus(145, 80)).toBe("atencao");
  });
});

describe("isValidTime", () => {
  it.each(["00:00", "07:30", "23:59"])("aceita %s", (t) => expect(isValidTime(t)).toBe(true));
  it.each(["24:00", "7:30", "12:60", "abc", ""])("rejeita %s", (t) => expect(isValidTime(t)).toBe(false));
});

describe("PIN", () => {
  it("aceita só 4 dígitos", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("123")).toBe(false);
    expect(isValidPin("12345")).toBe(false);
    expect(isValidPin("12a4")).toBe(false);
  });
  it("gera senha com pelo menos 6 caracteres", () => {
    expect(pinToPassword("1234").length).toBeGreaterThanOrEqual(6);
  });
});

describe("ageFrom", () => {
  afterEach(() => jest.useRealTimers());
  it("retorna null para vazio ou inválido", () => {
    expect(ageFrom(null)).toBeNull();
    expect(ageFrom("não é data")).toBeNull();
  });
  it("não conta o ano se o aniversário ainda não chegou", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 5, 10));
    expect(ageFrom("1950-06-11")).toBe(75);
    expect(ageFrom("1950-06-10")).toBe(76);
  });
});
