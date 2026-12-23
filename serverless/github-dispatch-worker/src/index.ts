export interface Env {
  GITHUB_TOKEN: string;
  GITHUB_OWNER?: string;
  GITHUB_REPOSITORY?: string;
  ALLOWED_ORIGIN?: string;
}

type BuildInput = {
  version_name: string;
  app_name: string;
  package_name: string;
  source_url: string;
  orientation: "user" | "portrait" | "landscape";
  fullscreen: boolean;
  cache: boolean;
  offline_page: boolean;
  primary_color: string;
};

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "*";
    const corsHeaders = {
      "access-control-allow-origin": allowedOrigin === "*" ? "*" : origin === allowedOrigin ? origin : allowedOrigin,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "vary": "Origin",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method !== "POST") {
      return response({ error: "Método não suportado." }, 405, corsHeaders);
    }

    try {
      const input = await request.json<BuildInput>();
      validateInput(input);
      if (!env.GITHUB_TOKEN) return response({ error: "GITHUB_TOKEN não configurado no Worker." }, 500, corsHeaders);

      const owner = env.GITHUB_OWNER || "Carnoblox";
      const repository = env.GITHUB_REPOSITORY || "appforge";
      const githubResponse = await fetch(`https://api.github.com/repos/${owner}/${repository}/actions/workflows/build-apk.yml/dispatches`, {
        method: "POST",
        headers: {
          accept: "application/vnd.github+json",
          authorization: `Bearer ${env.GITHUB_TOKEN}`,
          "content-type": "application/json",
          "user-agent": "AppForge-Cloudflare-Worker",
          "x-github-api-version": "2022-11-28",
        },
        body: JSON.stringify({
          ref: "main",
          inputs: Object.fromEntries(Object.entries(input).map(([key, value]) => [key, String(value)])),
        }),
      });

      if (!githubResponse.ok) {
        const details = await githubResponse.text();
        console.error("GitHub dispatch failed", githubResponse.status, details);
        return response({ error: "O GitHub recusou o disparo do build.", status: githubResponse.status }, 502, corsHeaders);
      }

      return response({ ok: true, message: "Build Android iniciado.", repository: `${owner}/${repository}` }, 202, corsHeaders);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível iniciar o build.";
      return response({ error: message }, 400, corsHeaders);
    }
  },
} satisfies ExportedHandler<Env>;

function validateInput(input: BuildInput) {
  if (!input || typeof input !== "object") throw new Error("Configuração inválida.");
  if (!input.app_name?.trim() || input.app_name.length > 50) throw new Error("Nome do aplicativo inválido.");
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(input.package_name)) throw new Error("Identificador Android inválido.");
  try {
    const url = new URL(input.source_url);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
  } catch {
    throw new Error("A URL precisa usar http ou https.");
  }
  if (!["user", "portrait", "landscape"].includes(input.orientation)) throw new Error("Orientação inválida.");
  if (!/^#[0-9a-fA-F]{6}$/.test(input.primary_color)) throw new Error("Cor principal inválida.");
  if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(input.version_name)) throw new Error("Versão inválida.");
}

function response(payload: unknown, status: number, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(payload), { status, headers: { ...jsonHeaders, ...corsHeaders } });
}
