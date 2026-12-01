import { dataBrParaIso, mascaraData, validarGlicemia, validarMedicamento, validarPressao } from "@/lib/domain/medicao";
import { isValidTime } from "@/lib/health";

describe("validarGlicemia", () => {
  it("aceita valor com virgula", () => {
    expect(validarGlicemia("110,5").valor).toBe(110.5);
  });
  it("recusa vazio, texto e fora da faixa", () => {
    expect(validarGlicemia("").erro).toBeDefined();
    expect(validarGlicemia("abc").erro).toBeDefined();
    expect(validarGlicemia("10").erro).toBeDefined();
    expect(validarGlicemia("900").erro).toBeDefined();
  });
});

describe("validarPressao", () => {
  it("aceita valores normais", () => {
    expect(validarPressao("120", "80")).toEqual({ sis: 120, dia: 80 });
  });
  it("recusa sistolica fora da faixa", () => {
    expect(validarPressao("20", "80").erro).toMatch(/SISTÓLICA/);
  });
  it("recusa diastolica fora da faixa", () => {
    expect(validarPressao("120", "250").erro).toMatch(/DIASTÓLICA/);
  });
  it("recusa diastolica maior ou igual a sistolica", () => {
    expect(validarPressao("100", "100").erro).toMatch(/maior/);
  });
});

describe("validarMedicamento", () => {
  it("exige nome e horario valido", () => {
    expect(validarMedicamento("", "08:00", isValidTime)).toMatch(/nome/);
    expect(validarMedicamento("Losartana", "25:00", isValidTime)).toMatch(/HH:MM/);
    expect(validarMedicamento("Losartana", "08:00", isValidTime)).toBeNull();
  });
  it("recusa nome muito longo", () => {
    expect(validarMedicamento("a".repeat(121), "08:00", isValidTime)).toMatch(/longo/);
  });
});

describe("datas", () => {
  it("converte data brasileira para ISO", () => {
    expect(dataBrParaIso("05/03/1950")).toBe("1950-03-05");
  });
  it("recusa data invalida ou futura", () => {
    expect(dataBrParaIso("31/02/2020")).toBeNull();
    expect(dataBrParaIso("01/01/2999")).toBeNull();
    expect(dataBrParaIso("1950-03-05")).toBeNull();
  });
  it("aplica a mascara", () => {
    expect(mascaraData("05031950")).toBe("05/03/1950");
    expect(mascaraData("0503")).toBe("05/03");
    expect(mascaraData("05")).toBe("05");
  });
});
