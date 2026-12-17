import { isIPv6 } from "node:net";

/**
 * IP de quem fez a requisição, para rate limit e Turnstile.
 *
 * Em produção vem do CF-Connecting-IP, que a Cloudflare sempre sobrescreve.
 * Não use o primeiro valor do X-Forwarded-For: Cloudflare e NPM só acrescentam
 * IPs ao fim dele, então o primeiro é o que o próprio cliente mandou, e dava
 * para trocar a cada requisição e escapar do limite. X-Real-IP (posto pelo
 * NPM) só vale como reserva para acesso sem Cloudflare; essa reserva só é
 * confiável se a origem aceitar conexões apenas da Cloudflare.
 */
export function clientIp(headers: Headers): string {
  return headers.get("cf-connecting-ip")?.trim() || headers.get("x-real-ip")?.trim() || "";
}

/**
 * IP para usar como chave de limite: IPv6 vira o /64, porque uma conexão comum
 * recebe o /64 inteiro e trocaria de endereço (e de contador) à vontade.
 * shortcut: quem tem um /56 ou /48 ainda dispõe de vários /64; agrupar mais se houver abuso.
 */
export function rateLimitIp(ip: string): string {
  if (!isIPv6(ip)) return ip;
  // O URL devolve a forma canônica: minúsculas, sem zeros à esquerda, IPv4 embutido em hexadecimal.
  const canonical = new URL(`http://[${ip.split("%")[0]}]`).hostname.slice(1, -1);
  // IPv4 mapeado: o /64 seria o mesmo para todo mundo.
  if (canonical.startsWith("::ffff:")) return canonical;

  const [left, right] = canonical.split("::").map((part) => (part ? part.split(":") : []));
  const groups = right ? [...left, ...Array(8 - left.length - right.length).fill("0"), ...right] : left;
  return `${groups.slice(0, 4).join(":")}::/64`;
}
