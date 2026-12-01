process.env.EXPO_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = "chave-de-teste";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

jest.mock("@react-native-community/netinfo", () => ({
  addEventListener: jest.fn(() => () => undefined),
}));

jest.mock("@sentry/react-native", () => ({
  init: jest.fn(),
  close: jest.fn(async () => undefined),
  startSpan: (_o, f) => f(),
  wrap: (c) => c,
}));
