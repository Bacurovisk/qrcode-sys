import { createHmac, timingSafeEqual } from "crypto";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Para qual limite o desafio foi resolvido: cada um tem seu cookie e sua assinatura. */
export type BypassScope = "scan" | "create";

/** Cookie que marca "resolveu o desafio recentemente", escopado por IP. */
export function bypassCookieName(scope: BypassScope): string {
  return `ts_ok_${scope}`;
}
const BYPASS_TTL_MS = 10 * 60 * 1000;

export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export async function verifyTurnstileToken(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return false;

  const body = new URLSearchParams({ secret, response: token, remoteip: ip });
  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body });
    if (!res.ok) {
      console.warn(`turnstile: siteverify respondeu HTTP ${res.status}`);
      return false;
    }
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[]; hostname?: string };
    // Sem isto a recusa é muda: os códigos dizem se foi token vencido, repetido, chave trocada etc.
    if (data.success !== true) console.warn("turnstile: token recusado", data["error-codes"], data.hostname);
    return data.success === true;
  } catch (err) {
    console.warn("turnstile: falha ao consultar siteverify", err);
    return false;
  }
}

// Assinado com o próprio TURNSTILE_SECRET_KEY (já é um segredo só do
// servidor) em vez de introduzir mais uma env var só pra isso.
function sign(payload: string): string {
  const secret = process.env.TURNSTILE_SECRET_KEY ?? "";
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function bypassCookieValue(ip: string, scope: BypassScope): string {
  const expires = Date.now() + BYPASS_TTL_MS;
  const payload = `${ip}.${expires}`;
  // O escopo entra só na assinatura: um cookie de scan copiado para o de criação não vale.
  return `${payload}.${sign(`${scope}:${payload}`)}`;
}

export function isBypassCookieValid(cookieValue: string | undefined, ip: string, scope: BypassScope): boolean {
  if (!cookieValue) return false;
  // Lê de trás para frente: o IPv4 também tem pontos ("1.2.3.4.<expira>.<assinatura>").
  const parts = cookieValue.split(".");
  const sig = parts.pop();
  const expiresStr = parts.pop();
  const cookieIp = parts.join(".");
  if (!cookieIp || !expiresStr || !sig) return false;
  if (cookieIp !== ip) return false;

  const expires = Number(expiresStr);
  if (!Number.isFinite(expires) || expires < Date.now()) return false;

  const expected = sign(`${scope}:${cookieIp}.${expiresStr}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function getCookie(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const match = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}
