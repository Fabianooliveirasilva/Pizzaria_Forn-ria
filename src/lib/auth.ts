import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { parseAuthEnv } from "./env";
import { prisma } from "./prisma";

export const COOKIE_PREFIX = "forneria";

function createAuth() {
  const env = parseAuthEnv(process.env);
  return betterAuth({
    appName: "Fornéria",
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: prismaAdapter(prisma(), { provider: "postgresql" }),
    telemetry: { enabled: false },
    emailAndPassword: { enabled: true, minPasswordLength: 10, maxPasswordLength: 128, autoSignIn: true },
    user: {
      additionalFields: {
        // input: false impede o cliente de escolher o próprio papel
        role: { type: "string", input: false, defaultValue: "customer" },
        phone: { type: "string", input: false, required: false },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 300, max: 5 },
      },
    },
    advanced: {
      cookiePrefix: COOKIE_PREFIX,
      useSecureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
      // sem proxy confiável nenhum cabeçalho de IP é aceito: o limite vira um só por rota
      ipAddress: { ipAddressHeaders: env.TRUST_PROXY ? ["x-forwarded-for"] : [] },
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
    },
    plugins: [nextCookies()],
  });
}

const store = globalThis as unknown as { auth?: ReturnType<typeof createAuth> };

/** Criado no primeiro uso: o build não precisa de banco nem de segredos. */
export const auth = () => (store.auth ??= createAuth());

export const sessionFrom = (request: Request) => auth().api.getSession({ headers: request.headers });
