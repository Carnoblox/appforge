export type Orientation = "user" | "portrait" | "landscape";
export type UpdateMode = "live" | "frozen";

export type AppConfig = {
  sourceUrl: string;
  appName: string;
  updateMode: UpdateMode;
  orientation: Orientation;
  fullscreen: boolean;
  immersive: boolean;
  navStyle: "bottom" | "top" | "none";
  backButton: boolean;
  externalLinks: "browser" | "app";
  keepSession: boolean;
  progressBar: boolean;
  offlinePage: boolean;
  cache: boolean;
  primaryColor: string;
  theme: "system" | "light" | "dark";
  packageName: string;
  version: string;
  platform: "android" | "ios" | "both";
};

export const defaultAppConfig: AppConfig = {
  sourceUrl: "https://minhaloja.com.br",
  appName: "Minha Loja",
  updateMode: "live",
  orientation: "user",
  fullscreen: false,
  immersive: false,
  navStyle: "bottom",
  backButton: true,
  externalLinks: "browser",
  keepSession: true,
  progressBar: true,
  offlinePage: true,
  cache: true,
  primaryColor: "#5d5cf6",
  theme: "system",
  packageName: "br.com.minhaloja.app",
  version: "1.0.0",
  platform: "both",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Preenche campos ausentes de documentos antigos ou incompletos do Firestore. */
export function normalizeAppConfig(value: unknown): AppConfig {
  return {
    ...defaultAppConfig,
    ...(isRecord(value) ? value : {}),
  } as AppConfig;
}
